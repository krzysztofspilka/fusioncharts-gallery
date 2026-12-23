/**
 * Writes src/lib/map-profiles.json: a short, sourced profile of each map in the catalogue and of each area on the
 * country maps, for the Map explorer's side panel. Run it again after the map catalogue changes: `pnpm gen:map-profiles`,
 * with `--cache=<dir>` to keep the answers it reads between runs.
 *
 * - The world and countries: the World Bank's API v2 (CC BY 4.0): population (SP.POP.TOTL) and surface area
 *   (AG.SRF.TOTL.K2), each the latest year reported, with the capital and region from its country list.
 * - Continents, the parts of a country and places the World Bank doesn't list: Wikidata (CC0), matched by name inside
 *   their country: what kind of place it is, its population with the year, its area and its capital or seat.
 * A name with more than one likely place is left out, so a profile never shows another place's numbers.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAreas } from "./lib/map-areas.mjs";
import { CONTINENT_MAPS, MAPS, REGIONS_OF, ROOT_COUNTRIES } from "./lib/map-catalog.mjs";

const OUT = fileURLToPath(new URL("../src/lib/map-profiles.json", import.meta.url));
const DRILL = JSON.parse(readFileSync(fileURLToPath(new URL("../src/lib/map-drill.json", import.meta.url)), "utf8")).drill;
const cacheArg = process.argv.find((a) => a.startsWith("--cache="));
const CACHE = cacheArg ? cacheArg.slice("--cache=".length) : null;
const AGENT = { "User-Agent": "fusioncharts-site-map-profiles/1.0 (build script)", Accept: "application/json" };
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
    // A query that runs too long fails again the same way: one more try, then the caller splits it.
    if (attempt >= (res.status === 429 ? 4 : 1) || (res.status !== 429 && res.status < 500)) throw new Error(`${url}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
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
const KINDS = ["Region", "Province", "District", "State", "County", "Governorate", "Zone", "Department", "Prefecture"];
/** The names a place may go by on Wikidata, such as "Arusha Region" for Arusha or "Amritsar district" for Amritsar. */
const variants = (name) => {
  const base = qualifierless(name);
  return [...new Set([base, ...KINDS.flatMap((k) => [`${base} ${k}`, `${base} ${k.toLowerCase()}`])])];
};
/** Maps that are a way of dividing a place rather than a place: area codes, districts for elections, media markets. */
const NOT_A_PLACE = /Area Code|Congressional|\bDMA\b|\bMSA\b|Time Zones?|Regions$/;
const literal = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"@en`;
const qid = (uri) => uri.slice(uri.lastIndexOf("/") + 1);

/* ---------- Wikidata places ---------- */

const UNITS = { Q712226: 1, Q25343: 1e-6, Q35852: 0.01, Q232291: 2.589988, Q81292: 1e-6 };

/** One place from its result rows: its kinds, latest dated population, area in km², capital and description. */
function placeOf(rows) {
  const r0 = rows[0];
  const types = [...new Set(rows.map((r) => r.typeLabel?.value).filter(Boolean))];
  const pops = rows.filter((r) => r.pop && r.popDate).map((r) => ({ n: Math.round(Number(r.pop.value)), year: r.popDate.value.slice(0, 4) }));
  const pop = pops.sort((a, b) => Number(b.year) - Number(a.year) || b.n - a.n)[0];
  const areas = rows.filter((r) => r.area && UNITS[qid(r.unit?.value ?? "")]).map((r) => Number(r.area.value) * UNITS[qid(r.unit.value)]);
  const capital = rows.map((r) => r.capLabel?.value).find((c) => c && !/^Q\d+$/.test(c));
  return {
    id: qid(r0.item.value),
    types,
    pop: pop?.n ?? null,
    year: pop?.year ?? null,
    area: areas.length ? Math.round(Math.max(...areas)) : null,
    capital: capital ?? null,
    description: r0.desc?.value ?? null,
  };
}

/**
 * Whether a Wikidata item is a place with people and land, rather than a river, a building or a team that shares its
 * name: it has a population or an area, and none of its kinds is one of those things.
 */
const NOT_LAND = /river|lake|mountain|hill|island group|airport|station|university|college|school|hospital|company|club|team|church|mosque|temple|park|film|album|song|human|stadium|dam|bridge|road|railway|bay|cape|reserve/i;
const isPlace = (p) => (p.pop !== null || p.area !== null) && p.types.length > 0 && !p.types.some((t) => NOT_LAND.test(t));

/** The Wikidata rows for places named one of `chunk`, or for a smaller part of it when the service times out. */
async function rowsFor(chunk, country) {
  const asked = new Map(chunk.flatMap((n) => variants(n).map((v) => [v, n])));
  const bases = chunk.map(qualifierless);
  const longer = [...asked.keys()].filter((v) => !bases.includes(v));
  // A name as asked may be any of a place's names; a longer form, such as "Paris Region", only its main one, so
  // Île-de-France, which also goes by that, doesn't pass for the city of Paris.
  const query = `SELECT ?name ?item ?desc ?typeLabel ?pop ?popDate ?area ?unit ?capLabel WHERE {
    { VALUES ?name { ${bases.map(literal).join(" ")} } ?item rdfs:label|skos:altLabel ?name . }
    UNION
    { VALUES ?name { ${longer.map(literal).join(" ")} } ?item rdfs:label ?name . }
    ${country ? `?item wdt:P17 wd:${country} .` : ""}
    OPTIONAL { ?item wdt:P31 ?type . }
    OPTIONAL { ?item schema:description ?desc . FILTER(LANG(?desc) = "en") }
    OPTIONAL { ?item p:P1082 ?ps . ?ps ps:P1082 ?pop . OPTIONAL { ?ps pq:P585 ?popDate . } }
    OPTIONAL { ?item p:P2046/psv:P2046 ?av . ?av wikibase:quantityAmount ?area ; wikibase:quantityUnit ?unit . }
    OPTIONAL { ?item wdt:P36 ?cap . }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". ?type rdfs:label ?typeLabel . ?cap rdfs:label ?capLabel . }
  }`;
  try {
    return (await sparql(query)).map((r) => ({ ...r, asked: asked.get(r.name.value) }));
  } catch (error) {
    if (chunk.length === 1) throw error;
    const half = Math.ceil(chunk.length / 2);
    return [...(await rowsFor(chunk.slice(0, half), country)), ...(await rowsFor(chunk.slice(half), country))];
  }
}

/** Places on Wikidata named one of `names`, inside the country `country` when given, grouped by the name asked for. */
async function placesNamed(names, country) {
  const found = new Map();
  for (let i = 0; i < names.length; i += 20) {
    const rows = await rowsFor(names.slice(i, i + 20), country);
    const byItem = new Map();
    for (const r of rows) {
      const key = `${r.asked}|${r.item.value}`;
      byItem.set(key, [...(byItem.get(key) ?? []), r]);
    }
    for (const [key, list] of byItem) {
      const name = key.slice(0, key.indexOf("|"));
      const place = placeOf(list);
      if (isPlace(place)) found.set(name, [...(found.get(name) ?? []), place]);
    }
  }
  return found;
}

/**
 * Picks one place per name. A name with one candidate takes it. Otherwise the candidate of the kind most of the list
 * shares wins, such as "region of Tanzania" over the city of the same name; a tie leaves the name out.
 */
function pick(found) {
  const freq = new Map();
  for (const list of found.values()) for (const t of new Set(list.flatMap((p) => p.types))) freq.set(t, (freq.get(t) ?? 0) + 1);
  const score = (p) => Math.max(0, ...p.types.map((t) => freq.get(t) ?? 0));
  const out = new Map();
  for (const [name, list] of found) {
    const unique = [...new Map(list.map((p) => [p.id, p])).values()];
    if (unique.length === 1) {
      out.set(name, unique[0]);
      continue;
    }
    const ranked = unique.map((p) => ({ p, s: score(p) })).sort((a, b) => b.s - a.s);
    if (ranked[0].s > ranked[1].s) out.set(name, ranked[0].p);
  }
  return out;
}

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

function fromWikidata(place, common) {
  const kind = kindOf(place, common);
  const context = place.description && gist(place.description) !== gist(kind ?? "") ? place.description : null;
  return profile(kind, place.capital, place.pop, place.year, place.area, "wd", context && context.length <= 90 ? context.charAt(0).toUpperCase() + context.slice(1) : null);
}

/* ---------- Run ---------- */

// The World Bank: its countries, their capitals and regions, and the latest population and area of each.
const [, wbCountries] = await worldBank("country");
const latest = async (indicator) => {
  const [, rows] = await worldBank(`country/all/indicator/${indicator}?mrnev=1`);
  return new Map((rows ?? []).filter((r) => r.value !== null).map((r) => [r.countryiso3code, { value: r.value, year: r.date }]));
};
const [population, surface] = [await latest("SP.POP.TOTL"), await latest("AG.SRF.TOTL.K2")];
const wbByIso2 = new Map(wbCountries.filter((c) => c.region.id !== "NA").map((c) => [c.iso2Code, c]));

// Each country on the map list, matched to Wikidata by name, for its ISO code and for the places inside it.
const countryNames = ROOT_COUNTRIES.map((m) => qualifierless(m[1]));
const countryRows = await sparql(`SELECT ?name ?item ?iso ?in ?typeLabel WHERE {
  VALUES ?name { ${countryNames.map(literal).join(" ")} }
  ?item rdfs:label|skos:altLabel ?name .
  { ?item wdt:P297 ?iso . } UNION { ?item wdt:P31 ?type . VALUES ?type { wd:Q6256 wd:Q3624078 wd:Q3336843 wd:Q15634554 wd:Q46395 wd:Q1763527 wd:Q161243 } }
  OPTIONAL { ?item wdt:P17 ?in . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". ?type rdfs:label ?typeLabel . }
}`);
const countryItem = new Map();
for (const name of countryNames) {
  const rows = countryRows.filter((r) => r.name.value === name);
  const withIso = rows.filter((r) => r.iso);
  const items = [...new Set((withIso.length ? withIso : rows).map((r) => r.item.value))];
  if (items.length !== 1) continue;
  const iso = withIso[0]?.iso.value ?? null;
  // A constituent country, such as England, has no code of its own: the places in it are filed under its state.
  const within = iso ? qid(items[0]) : qid(rows.find((r) => r.in)?.in.value ?? items[0]);
  countryItem.set(name, { id: qid(items[0]), iso, within });
}

const maps = {};
const areas = {};
const stats = { countriesWorldBank: 0, countriesWikidata: 0, mapsWikidata: 0, areasWikidata: 0, areasAsked: 0, mapsAsked: 0 };

const WLD = { pop: population.get("WLD"), area: surface.get("WLD") };
maps.world = profile("The whole world", null, WLD.pop?.value ?? null, WLD.pop?.year ?? null, WLD.area ? Math.round(WLD.area.value) : null, "wb", null);

// Countries: the World Bank where it lists them, else Wikidata.
const leftover = [];
for (const m of ROOT_COUNTRIES) {
  const hit = countryItem.get(qualifierless(m[1]));
  const wb = hit?.iso && wbByIso2.get(hit.iso);
  if (wb) {
    const pop = population.get(wb.id);
    const area = surface.get(wb.id);
    maps[m[0]] = profile("Country", wb.capitalCity || null, pop?.value ?? null, pop?.year ?? null, area ? Math.round(area.value) : null, "wb", null);
    stats.countriesWorldBank++;
  } else leftover.push(m);
}
const leftoverFound = pick(await placesNamed(leftover.map((m) => m[1]), null));
for (const m of leftover) {
  const place = leftoverFound.get(m[1]);
  if (place) {
    maps[m[0]] = fromWikidata(place, new Set());
    stats.countriesWikidata++;
  }
}

// Continents, from Wikidata by their items.
const CONTINENTS = { africa: "Q15", asia: "Q48", europe: "Q46", northamerica: "Q49", southamerica: "Q18", oceania: "Q55643" };
const continentRows = await sparql(`SELECT ?item ?pop ?popDate ?area ?unit WHERE {
  VALUES ?item { ${Object.values(CONTINENTS).map((q) => `wd:${q}`).join(" ")} }
  OPTIONAL { ?item p:P1082 ?ps . ?ps ps:P1082 ?pop . OPTIONAL { ?ps pq:P585 ?popDate . } }
  OPTIONAL { ?item p:P2046/psv:P2046 ?av . ?av wikibase:quantityAmount ?area ; wikibase:quantityUnit ?unit . }
}`);
for (const [alias, q] of Object.entries(CONTINENTS)) {
  const rows = continentRows.filter((r) => qid(r.item.value) === q);
  if (rows.length === 0) continue;
  const place = placeOf(rows);
  maps[alias] = profile("Continent", null, place.pop, place.year, place.area, "wd", null);
}

// The maps inside each country, and the areas of its own map, from Wikidata, within the country.
const countryAreas = await loadAreas(
  ROOT_COUNTRIES.map((m) => m[0]),
  CACHE && join(CACHE, "areas.json"),
);
for (const c of ROOT_COUNTRIES) {
  const country = countryItem.get(qualifierless(c[1]))?.within;
  if (!country) continue;
  const regionMaps = (REGIONS_OF.get(c[0]) ?? []).filter((m) => !NOT_A_PLACE.test(m[1]));
  const own = countryAreas[c[0]] ?? [];
  const drill = DRILL[c[0]] ?? {};
  const plainAreas = own.filter(([id]) => !drill[id]);
  const names = [...new Set([...regionMaps.map((m) => qualifierless(m[1])), ...plainAreas.map(([, n]) => n)])];
  if (names.length === 0) continue;
  stats.mapsAsked += regionMaps.length;
  stats.areasAsked += plainAreas.length;
  const found = await placesNamed(names, country);
  const chosen = pick(found);
  const freq = new Map();
  for (const p of chosen.values()) for (const t of p.types) freq.set(t, (freq.get(t) ?? 0) + 1);
  const common = new Set([...freq].filter(([, n]) => n >= Math.max(2, chosen.size / 4)).map(([t]) => t));
  for (const m of regionMaps) {
    const place = chosen.get(qualifierless(m[1]));
    if (place) {
      maps[m[0]] = fromWikidata(place, common);
      stats.mapsWikidata++;
    }
  }
  for (const [id, name] of plainAreas) {
    const place = chosen.get(name);
    if (place) {
      (areas[c[0]] ??= {})[id] = fromWikidata(place, common);
      stats.areasWikidata++;
    }
  }
  process.stderr.write(`  ${c[1]}: ${chosen.size} of ${names.length} names\n`);
}

const json = {
  sources: {
    wb: { name: "World Bank", licence: "CC BY 4.0", url: "https://data.worldbank.org", read: TODAY },
    wd: { name: "Wikidata", licence: "CC0", url: "https://www.wikidata.org", read: TODAY },
  },
  maps,
  areas,
};
writeFileSync(OUT, `${JSON.stringify(json)}\n`);
console.log(JSON.stringify({ ...stats, maps: Object.keys(maps).length, of: MAPS.length, continents: CONTINENT_MAPS.length, countries: ROOT_COUNTRIES.length }, null, 2));
