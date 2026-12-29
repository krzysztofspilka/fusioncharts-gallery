/**
 * Writes src/lib/map-profiles.json: a short, sourced profile of each map in the catalogue and of each area on the
 * country maps, for the Map explorer's side panel. Run it again after the map catalogue changes: `pnpm gen:map-profiles`,
 * with `--cache=<dir>` to keep the answers it reads between runs, and `--coded-only` for a quick one.
 *
 * - The world and countries: the World Bank's API v2 (CC BY 4.0): population (SP.POP.TOTL) and surface area
 *   (AG.SRF.TOTL.K2), each the latest year reported. The capital is Wikidata's.
 * - Continents, the parts of a country and places the World Bank doesn't list: Wikidata (CC0).
 *
 * A name alone finds the wrong place: "Krasnoyarsk" is a city, and the area on the map is Krasnoyarsk Krai. So a part of
 * a country is found by its HASC code, which most maps use as the area's id, or by its name among the places that have a
 * HASC or an ISO 3166-2 code. Then its area has to fit the size of the shape on the map, beside its neighbors. What
 * doesn't fit is left out, population included, as it may count another place or other borders. A country's area is
 * compared with Wikidata's, and a difference that nobody has looked at stops the script.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAreas } from "./lib/map-areas.mjs";
import { BY_ALIAS, countryOf, MAPS, REGIONS_OF, ROOT_COUNTRIES } from "./lib/map-catalog.mjs";

const OUT = fileURLToPath(new URL("../src/lib/map-profiles.json", import.meta.url));
const DRILL = JSON.parse(readFileSync(fileURLToPath(new URL("../src/lib/map-drill.json", import.meta.url)), "utf8")).drill;
const cacheArg = process.argv.find((a) => a.startsWith("--cache="));
const CACHE = cacheArg ? cacheArg.slice("--cache=".length) : null;
const AGENT = { "User-Agent": "map-profiles-script/2.0", Accept: "application/json" };
/** Skips the slow search for places without a code, which then show no facts. */
const CODED_ONLY = process.argv.includes("--coded-only");
const TODAY = new Date().toISOString().slice(0, 10);

/* ---------- Reading, with an optional cache ---------- */

async function cached(key, read) {
  const file = CACHE && join(CACHE, `${createHash("sha1").update(key).digest("hex")}.json`);
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const value = await read();
  if (file) {
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(file, JSON.stringify(value));
  }
  return value;
}

async function getJson(url, init) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { ...init, headers: { ...AGENT, ...init?.headers } });
    if (res.ok) return res.json();
    // The service is busy or down for a moment now and then, so it gets a few tries.
    if (attempt >= 6 || (res.status !== 429 && res.status < 500)) throw new Error(`${url}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
  }
}

const worldBank = (path) => cached(`wb:${path}`, () => getJson(`https://api.worldbank.org/v2/${path}${path.includes("?") ? "&" : "?"}format=json&per_page=20000`));

function sparql(query) {
  return cached(`wd:${query}`, async () => {
    const body = new URLSearchParams({ query });
    const json = await getJson("https://query.wikidata.org/sparql", { method: "POST", body, headers: { Accept: "application/sparql-results+json" } });
    return json.results.bindings;
  });
}

/* ---------- Names ---------- */

const plain = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
const qualifierless = (s) => s.replace(/\s*\([^)]*\)\s*/g, " ").trim();
/** Maps that are a way of dividing a place rather than a place: area codes, districts for elections, media markets. */
const NOT_A_PLACE = /Area Code|Congressional|\bDMA\b|\bMSA\b|Time Zones?|Regions$/;
const literal = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"@en`;
const qid = (uri) => uri.slice(uri.lastIndexOf("/") + 1);

/* ---------- Wikidata places ---------- */

const UNITS = { Q712226: 1, Q25343: 1e-6, Q35852: 0.01, Q232291: 2.589988, Q81292: 0.0040468564 };

/** What Wikidata knows of a list of items, in batches: names, kinds, capitals, areas in km² and dated populations. */
async function describe(ids) {
  const places = new Map(ids.map((id) => [id, { id, label: null, names: [], types: [], capitals: [], description: null, areas: [], pops: [] }]));
  const ask = async (body, use) => {
    const lists = Array.from({ length: Math.ceil(ids.length / 350) }, (_, i) => ids.slice(i * 350, (i + 1) * 350));
    await Promise.all(
      [0, 1, 2].map(async () => {
        for (let list = lists.shift(); list; list = lists.shift()) {
          for (const row of await sparql(`SELECT * WHERE { VALUES ?item { ${list.map((id) => `wd:${id}`).join(" ")} } ${body} }`)) use(places.get(qid(row.item.value)), row);
        }
      }),
    );
  };
  const english = (path) => `?item ${path} ?text . FILTER(LANG(?text) = "en")`;
  // Of several values, only those that Wikidata ranks best count.
  const best = "BIND(EXISTS { ?s a wikibase:BestRank } AS ?best) FILTER(?best)";
  await ask(english("rdfs:label"), (p, r) => { p.label = r.text.value; p.names.push(r.text.value); });
  await ask(english("skos:altLabel"), (p, r) => p.names.push(r.text.value));
  await ask(english("schema:description"), (p, r) => { p.description = r.text.value; });
  await ask(english("wdt:P31/rdfs:label"), (p, r) => p.types.push(r.text.value));
  await ask(english("wdt:P36/rdfs:label"), (p, r) => p.capitals.push(r.text.value));
  await ask(`?item p:P2046 ?s . ?s psv:P2046 ?v . ?v wikibase:quantityAmount ?area ; wikibase:quantityUnit ?unit . ${best}`, (p, r) => {
    const unit = UNITS[qid(r.unit.value)];
    if (unit && Number(r.area.value) > 0) p.areas.push(Number(r.area.value) * unit);
  });
  await ask(`?item p:P1082 ?s . ?s ps:P1082 ?pop . OPTIONAL { ?s pq:P585 ?date } ${best}`, (p, r) => p.pops.push({ n: Math.round(Number(r.pop.value)), year: r.date?.value.slice(0, 4) ?? null }));
  return places;
}

/** The latest count of a place's people. */
const latestPop = (place) => [...place.pops].sort((a, b) => Number(b.year ?? 0) - Number(a.year ?? 0) || b.n - a.n)[0] ?? { n: null, year: null };

/** Words that say what a place is rather than which one, so "Krasnoyarsk Krai" and "Krasnoyarsk" have the same core. */
const KIND_WORDS =
  /\b(autonomous|administrative|metropolitan|federal|special|capital|the|of|and|de|da|do|la|le|province|provincia|region|state|district|governorate|oblast|krai|kray|republic|okrug|department|departement|county|municipality|municipal|prefecture|division|territory|city|voivodeship|canton|parish|zone|community|emirate|wilayah|wilaya|subregion|muhafazah|island|islands|council|area|local|borough|unitary|authority|regional|unit|rayon|raion|kingdom|principality)\b/g;
const LETTERS = { ø: "o", ł: "l", ı: "i", ß: "ss", æ: "ae", đ: "d", ð: "d" };
const core = (name) => {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’`ʻ.]/g, "")
    .toLowerCase()
    .replace(/[øłıßæđð]/g, (c) => LETTERS[c])
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ");
  return words.replace(KIND_WORDS, " ").replace(/\s+/g, "") || words.replace(/\s+/g, "");
};

/** The parts of every country, by their HASC and ISO 3166-2 codes. Places that no longer exist are left out. */
async function codedPlaces() {
  const codes = new Map();
  const ended = new Set();
  for (const prop of ["P8119", "P300"]) {
    for (const r of await sparql(`SELECT ?item ?code ?end WHERE { ?item wdt:${prop} ?code . OPTIONAL { ?item wdt:P576 ?end } }`)) {
      const id = qid(r.item.value);
      if (!/^Q\d+$/.test(id)) continue;
      if (r.end) ended.add(id);
      codes.set(id, [...(codes.get(id) ?? []), r.code.value]);
    }
  }
  const ids = [...codes.keys()].filter((id) => !ended.has(id));
  const places = await describe(ids);
  const byCode = new Map();
  const byCountry = new Map();
  for (const id of ids) {
    const place = places.get(id);
    for (const code of codes.get(id)) if (code[2] === ".") byCode.set(code, [...(byCode.get(code) ?? []), place]);
    for (const country of new Set(codes.get(id).map((code) => code.slice(0, 2)))) {
      if (!byCountry.has(country)) byCountry.set(country, new Map());
      const names = byCountry.get(country);
      for (const name of new Set(place.names.map(core))) names.set(name, [...(names.get(name) ?? []), place]);
    }
  }
  return { byCode, byCountry };
}

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/** How far a place's area may be from the size of its shape, as a factor. Shapes are simplified, and maps stretch. */
const FIT = 1.65;
/**
 * Places whose area is right although their shape says otherwise: a map draws them larger or smaller than they are, or
 * moves them, as it does Alaska. Each was looked up by hand.
 */
const RIGHT_ANYWAY = new Set(
  "RU.MC RU.SP RU.IN US.AK japan:32 japan:41 india:019 india:027 indonesia:04 italy:014 germany:003 germany:005 spain:005 spain:006 spain:016 switzerland:04 romania:10 CF.BG ML.BA AR.DF UA.KC UZ.QR malaysia:008 malaysia:016 malaysia:017 newzealand:F5 usa:AK KG.GB".split(" "),
);

/**
 * Finds the place each area of a map stands for, among `candidates(id, name)`. The areas with one candidate say how many
 * square kilometers a unit of the drawing is, and how that changes from north to south. `total` is the whole map's area
 * in km², for a map where too few are certain.
 */
function identify(map, drawn, candidates, total) {
  const asked = drawn.map(([id, name, size, down]) => ({ id, name, size, down, list: candidates(id, name) }));
  const sure = asked.filter(({ list, size }) => list.length === 1 && list[0].areas.length && size > 0).map(({ list, size, down }) => ({ down, scale: Math.log(middle(list[0].areas) / size) }));
  const slopes = sure.flatMap((a, i) => sure.slice(i + 1).filter((b) => b.down !== a.down).map((b) => (b.scale - a.scale) / (b.down - a.down)));
  const slope = sure.length >= 8 ? middle(slopes) : 0;
  const whole = drawn.reduce((sum, [, , size]) => sum + size, 0);
  const base = sure.length >= 4 ? middle(sure.map(({ scale, down }) => scale - slope * down)) : total && whole ? Math.log(total / whole) : null;
  const found = new Map();
  for (const { id, name, size, down, list } of asked) {
    const tries = list
      .flatMap((place) => place.areas.map((area) => ({ place, area, gap: base === null || !size ? Infinity : Math.abs(Math.log(area / size) - base - slope * down) })))
      .sort((a, b) => a.gap - b.gap);
    const right = tries[0] && (tries[0].gap <= Math.log(FIT) || (list.length > 0 && (RIGHT_ANYWAY.has(id) || RIGHT_ANYWAY.has(`${map}:${id}`))));
    if (right) found.set(id, { place: tries[0].place, area: tries[0].area, counted: true });
    // One place with that code or name, whose size is unknown or doesn't fit: what it is holds, and its numbers don't.
    else if (list.length === 1) found.set(id, { place: list[0], area: null, counted: false });
    else if (list.length > 1) stats.unclear.push(`${map} ${id} ${name}`);
  }
  return found;
}

/** The places in a country, or anywhere, with exactly one of these names, for the few that have no code. */
async function placesNamed(names, country) {
  const found = new Map();
  for (let i = 0; i < names.length; i += 20) {
    const chunk = names.slice(i, i + 20);
    const rows = await sparql(`SELECT DISTINCT ?name ?item WHERE { VALUES ?name { ${chunk.map((n) => literal(qualifierless(n))).join(" ")} } ?item rdfs:label|skos:altLabel ?name . ${country ? `?item wdt:P17 wd:${country} .` : ""} ?item wdt:P2046 ?area . }`);
    const places = await describe([...new Set(rows.map((r) => qid(r.item.value)))]);
    for (const n of chunk) {
      const list = rows.filter((r) => r.name.value === qualifierless(n)).map((r) => places.get(qid(r.item.value)));
      found.set(n, list.filter((p) => p.types.length > 0 && !p.types.some((t) => NOT_LAND.test(t))));
    }
  }
  return found;
}

/** Kinds of things that share a place's name and are not a part of a country. */
const NOT_LAND = /river|lake|mountain|hill|island group|airport|station|university|college|school|hospital|company|club|team|church|mosque|temple|park|film|album|song|human|stadium|dam|bridge|road|railway|bay|cape|reserve|former|constituency|diocese/i;

/** Kinds that say what a place is, rather than what it was or is known for. */
const DIVISION = /province|state|region|district|county|department|municipality|commune|prefecture|governorate|territory|oblast|canton|parish|emirate|zone|country/i;

/**
 * The kind of place to show: the most common kind among the list's places, if this place is one, else its first kind
 * that names a division, such as "direct-administered municipality" for Beijing rather than "former national capital".
 */
function kindOf(place, common) {
  const current = place.types.filter((t) => !/^former\b/i.test(t));
  const kind = place.types.find((t) => common.has(t)) ?? current.find((t) => DIVISION.test(t)) ?? current.find((t) => /city|island/i.test(t)) ?? current[0] ?? place.types[0] ?? null;
  return kind && kind.charAt(0).toUpperCase() + kind.slice(1);
}

/** [kind, capital, population, year, area km², source, context]: the shape the explorer reads. */
const profile = (kind, capital, pop, year, area, source, context) => [kind, capital, pop, year, area, source, context ?? null];

/** A description that only says the kind again, such as "region in Tanzania" for a region of Tanzania, adds nothing. */
const gist = (s) => plain(s.replace(/\b(of|in|the|a|an)\b/gi, ""));

/** A small area keeps one decimal, as Vatican City would have none otherwise. */
const roundArea = (area) => (area === null ? null : area < 10 ? Math.round(area * 10) / 10 : Math.round(area));

/** A place found on a map. Without `counted`, its numbers may belong to other borders, so only what it is shows. */
function fromPlace({ place, area, counted }, common) {
  const kind = kindOf(place, common);
  const { n, year } = counted ? latestPop(place) : { n: null, year: null };
  const context = place.description && gist(place.description) !== gist(kind ?? "") ? place.description : null;
  return profile(kind, place.capitals[0] ?? null, n, n ? year : null, counted ? roundArea(area) : null, "wd", context && context.length <= 90 ? context.charAt(0).toUpperCase() + context.slice(1) : null);
}

/* ---------- Countries ---------- */

/** Countries whose name on the map list is not one Wikidata lists, or is another country's too. */
const ISO = { capeverde: "CV", cotedivoire: "CI", kosovodistricts: "XK", congo: "CG", democraticrepublicofcongo: "CD", ireland: "IE", asiageorgia: "GE", china: "CN", micronesia: "FM", netherlands: "NL", usvirginisland: "VI", macedonia: "MK", burma: "MM", swaziland: "SZ", easttimor: "TL", hongkong: "HK", taiwan: "TW", palestine: "PS" };
/** Places on the list of countries without a country code of their own, by their Wikidata item. */
const ITEMS = { england: "Q21", scotland: "Q22", wales: "Q25", northernireland: "Q26", bonaire: "Q25396", sainteustatius: "Q26180", saintmartin: "Q25596" };
const CONTINENTS = { africa: "Q15", asia: "Q48", europe: "Q46", northamerica: "Q49", southamerica: "Q18", oceania: "Q55643" };
/** Where the World Bank counts the sea as well, or only the land without ice, so Wikidata's area is the country's. */
const NOT_THE_WORLD_BANK = new Set(["canada", "croatia", "norway", "sweden", "monaco", "dominicanrepublic", "greenland", "uae"]);
/** Where the two differ because they draw another border or count inland water, and the World Bank's is the usual one. */
const LOOKED_AT = new Set(["comoros", "israel", "macau", "pakistan", "philippines", "yemen", "aruba", "nicaragua", "turksandcaicos"]);

/* ---------- Run ---------- */

const stats = { countries: 0, maps: 0, areas: 0, withoutNumbers: 0, unclear: [], notFound: [] };
const [, wbCountries] = await worldBank("country");
const latest = async (indicator) => {
  const [, rows] = await worldBank(`country/all/indicator/${indicator}?mrnev=1`);
  return new Map((rows ?? []).filter((r) => r.value !== null).map((r) => [r.countryiso3code, { value: r.value, year: r.date }]));
};
const [population, surface] = [await latest("SP.POP.TOTL"), await latest("AG.SRF.TOTL.K2")];
const wbByIso2 = new Map(wbCountries.filter((c) => c.region.id !== "NA").map((c) => [c.iso2Code, c]));

const isoRows = await sparql("SELECT ?item ?code WHERE { ?item wdt:P297 ?code . }");
const isoOf = new Map(isoRows.map((r) => [qid(r.item.value), r.code.value]));
const states = await describe([...new Set([...isoOf.keys(), ...Object.values(ITEMS), ...Object.values(CONTINENTS)])]);
const byIso = new Map([...isoOf].map(([id, code]) => [code, states.get(id)]));
const same = (a, b) => plain(a) === plain(b);

/** A country on the map list: its place on Wikidata, and the two letters its parts' codes start with. */
function countryOnList([alias, name]) {
  if (ITEMS[alias]) return { place: states.get(ITEMS[alias]), letters: { bonaire: "BQ", sainteustatius: "BQ", saintmartin: "MF" }[alias] ?? "GB" };
  const own = qualifierless(name);
  const named = [...byIso].filter(([, p]) => p.label && same(p.label, own));
  const hits = ISO[alias] ? [[ISO[alias], byIso.get(ISO[alias])]] : named.length ? named : [...byIso].filter(([, p]) => p.names.some((n) => same(n, own)));
  return hits.length === 1 ? { iso: hits[0][0], place: hits[0][1], letters: hits[0][0] } : null;
}

const maps = {};
const areas = {};
// The World Bank's own area of the world counts some seas, so the world has its people only.
maps.world = profile("The whole world", null, population.get("WLD")?.value ?? null, population.get("WLD")?.year ?? null, null, "wb", null);
for (const [alias, id] of Object.entries(CONTINENTS)) {
  const place = states.get(id);
  const { n, year } = latestPop(place);
  // One of the counts for North America leaves out a part of it.
  const area = alias === "northamerica" ? Math.max(...place.areas) : middle(place.areas);
  maps[alias] = profile("Continent", null, n, year, roundArea(area), "wd", null);
}

const known = new Map();
const problems = [];
for (const row of ROOT_COUNTRIES) {
  const [alias, name] = row;
  const hit = countryOnList(row);
  if (!hit?.place) {
    problems.push(`${alias} (${name}): no country of that name`);
    continue;
  }
  known.set(alias, hit);
  const wb = hit.iso && wbByIso2.get(hit.iso);
  const own = hit.place.areas.length ? middle(hit.place.areas) : null;
  if (!wb) {
    maps[alias] = fromPlace({ place: hit.place, area: own, counted: true }, new Set());
    if (alias === "saintmartin") maps[alias] = profile("Island", null, null, null, roundArea(own), "wd", "Shared by France and the Netherlands");
    continue;
  }
  const bank = surface.get(wb.id)?.value ?? null;
  const agree = bank !== null && hit.place.areas.some((area) => Math.abs(Math.log(area / bank)) < 0.06);
  if (bank !== null && own !== null && !agree && !NOT_THE_WORLD_BANK.has(alias) && !LOOKED_AT.has(alias) && Math.abs(own - bank) > 15) problems.push(`${alias} (${name}): ${bank} km² at the World Bank, ${own} on Wikidata`);
  const fromWikidata = NOT_THE_WORLD_BANK.has(alias) || bank === null;
  // Where a country has more than one capital, the World Bank's is one of them. Where it names none, the capital is disputed.
  const capitals = [...new Set(hit.place.capitals)];
  const capital = !wb.capitalCity ? null : capitals.length === 1 ? capitals[0] : (capitals.find((c) => same(c, wb.capitalCity)) ?? wb.capitalCity);
  maps[alias] = profile("Country", capital, population.get(wb.id)?.value ?? null, population.get(wb.id)?.year ?? null, roundArea(fromWikidata ? own : bank), fromWikidata ? "both" : "wb", null);
  stats.countries++;
}
if (problems.length) throw new Error(`Look at these before you go on:\n${problems.join("\n")}`);

/* ---------- The parts of each country ---------- */

const { byCode, byCountry } = await codedPlaces();
const roots = new Set(ROOT_COUNTRIES.map(([alias]) => alias));
/** Region maps that open areas of their own, such as Bavaria, by the country they are in. */
const inner = Object.keys(DRILL).flatMap((alias) => (roots.has(alias) || !BY_ALIAS.has(alias) ? [] : [[alias, countryOf(BY_ALIAS.get(alias))]])).filter(([, country]) => known.has(country));
const drawn = await loadAreas([...roots, ...inner.map(([alias]) => alias)], CACHE && join(CACHE, "areas-v2.json"));

const commonKinds = (list) => {
  const freq = new Map();
  for (const { place } of list) for (const type of new Set(place.types)) freq.set(type, (freq.get(type) ?? 0) + 1);
  return new Set([...freq].filter(([, n]) => n >= Math.max(2, list.length / 4)).map(([type]) => type));
};

async function partsOf(alias, country) {
  const own = (drawn[alias] ?? []).filter(([, name]) => name);
  if (own.length < 2) return;
  const { letters, place } = known.get(country);
  const names = byCountry.get(letters) ?? new Map();
  const coded = (id, name) => [...new Set([...(byCode.get(id) ?? []), ...(names.get(core(name)) ?? [])])];
  const missing = [...new Set(own.filter(([id, name]) => coded(id, name).length === 0).map(([, name]) => name))];
  const named = missing.length && !CODED_ONLY ? await placesNamed(missing, isoOf.has(place.id) ? place.id : letters === "GB" ? "Q145" : null) : new Map();
  const found = identify(alias, own, (id, name) => { const list = coded(id, name); return list.length ? list : (named.get(name) ?? []); }, maps[alias]?.[4]);
  // A place without a code counts only when its size confirms it.
  for (const [id, hit] of found) if (!hit.counted && !coded(id, own.find((o) => o[0] === id)[1]).includes(hit.place)) found.delete(id);
  const common = commonKinds([...found.values()]);
  const drill = DRILL[alias] ?? {};
  for (const [id, name] of own) {
    const hit = found.get(id);
    if (!hit) {
      stats.notFound.push(`${alias} ${id} ${name}`);
      continue;
    }
    if (!hit.counted) stats.withoutNumbers++;
    const row = fromPlace(hit, common);
    if (drill[id]) {
      if (maps[drill[id]]) continue;
      maps[drill[id]] = row;
      stats.maps++;
    } else if (roots.has(alias)) {
      (areas[alias] ??= {})[id] = row;
      stats.areas++;
    }
  }
}
for (const [alias] of ROOT_COUNTRIES) await partsOf(alias, alias);
for (const [alias, country] of inner) await partsOf(alias, country);

// Region maps that no area opens: another version of one, or a part of a country that its map doesn't draw.
for (const [country, list] of REGIONS_OF) {
  const names = byCountry.get(known.get(country)?.letters);
  if (!names) continue;
  for (const [alias, name] of list) {
    if (maps[alias] || NOT_A_PLACE.test(name)) continue;
    const hits = [...new Set(names.get(core(qualifierless(name))) ?? [])];
    if (hits.length !== 1) continue;
    const [place] = hits;
    maps[alias] = fromPlace({ place, area: place.areas.length ? middle(place.areas) : null, counted: place.areas.length > 0 }, new Set());
    stats.maps++;
  }
}

// The parts of a country can't have many more people than all of it.
for (const [alias] of ROOT_COUNTRIES) {
  const rows = [...Object.values(areas[alias] ?? {}), ...Object.values(DRILL[alias] ?? {}).map((a) => maps[a]).filter(Boolean)];
  const people = rows.reduce((sum, row) => sum + (row[2] ?? 0), 0);
  if (maps[alias]?.[2] && people > 1.2 * maps[alias][2]) console.warn(`${alias}: its parts have ${(people / maps[alias][2]).toFixed(2)} times its people`);
}

const json = {
  sources: {
    wb: { name: "World Bank", licence: "CC BY 4.0", url: "https://data.worldbank.org", read: TODAY },
    wd: { name: "Wikidata", licence: "CC0", url: "https://www.wikidata.org", read: TODAY },
    both: { name: "World Bank, area from Wikidata", licence: "CC BY 4.0, CC0", url: "https://data.worldbank.org", read: TODAY },
  },
  maps,
  areas,
};
writeFileSync(OUT, `${JSON.stringify(json)}\n`);
if (CACHE) writeFileSync(join(CACHE, "left-out.json"), JSON.stringify({ unclear: stats.unclear, notFound: stats.notFound }, null, 1));
console.log(JSON.stringify({ ...stats, unclear: stats.unclear.length, notFound: stats.notFound.length, total: Object.keys(maps).length, of: MAPS.length }, null, 2));
