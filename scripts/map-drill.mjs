/**
 * Writes src/lib/map-drill.json, the Map explorer's drill table: which areas of each FusionMap open a deeper map. Run it
 * again after the map catalogue changes: `pnpm gen:map-drill`, with `--cache=<file>` to keep what it reads between runs.
 *
 * Each map definition on the FusionCharts CDN lists its areas, with an id and a name. An area opens a map when its name
 * matches a map in src/lib/map-catalog.json that sits one level down: a continent on a world map, a country on a
 * continent, a region in a country or in another region of it. Names match exactly first, then without accents and
 * qualifiers, then by a close spelling; OVERRIDES holds the few that differ in other ways, such as Sachsen and Saxony.
 * Only the names are read from the map files: the outlines are skipped and nothing is stored but the table.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CDN = "https://cdn.fusioncharts.com/fusioncharts/4.3.0/maps";
const CATALOG = fileURLToPath(new URL("../src/lib/map-catalog.json", import.meta.url));
const OUT = fileURLToPath(new URL("../src/lib/map-drill.json", import.meta.url));
const cacheArg = process.argv.find((a) => a.startsWith("--cache="));
const CACHE = cacheArg ? cacheArg.slice("--cache=".length) : null;

/** Other names some map files give a country. */
const ALSO_KNOWN_AS = {
  "Korea (north)": "northkorea",
  "Korea (south)": "southkorea",
  "Russian Federation": "russia",
  "Union of Comoros": "comoros",
  "Ivory Coast": "cotedivoire",
  "DR Congo": "democraticrepublicofcongo",
  "Republic of Sudan": "sudan",
  "Timor-Leste": "easttimor",
  "Republic of Palau": "palau",
  "Virgin Islands,U.S.": "usvirginisland",
  "Virgin Islands,British": "britishvirginisland",
  Kosovo: "kosovodistricts",
};

/** Areas whose name differs from their map's in more than spelling, by the map they sit on. */
const OVERRIDES = {
  world: { Australia: "oceania" },
  worldwithantarctica: { Australia: "oceania" },
  worldwithcountries: { "Virgin Islands (UK)": "britishvirginisland" },
  africa: { "Canary Islands": "canaryislands" },
  northamericawcaribbean: { Caribbean: "caribbeansregion" },
  europeregion: {
    "Eastern Region": "easteuropeanregion",
    "Northern Region": "northeuropeanregion",
    "Central Region": "centraleuropeanregion",
    "Western Region": "westeuropeanregion",
    "Southern Region": "southeuropeanregion",
  },
  germany: { Sachsen: "saxony", Thueringen: "thuringia", "Sachsen-Anhalt": "sachsenanhalt" },
  italy: { Sicilia: "sicily", Sardegna: "sardinia", Puglia: "apulia", Toscana: "tuscany" },
  belgium: { "Brabant Wallon": "walloonbrabant", "Vlaams-Brabant": "flemishbrabant", "Oost-Vlaanderen": "eastflanders", "West-Vlaanderen": "westflanders" },
  switzerland: { "Inner-Rhoden": "appenzellinnerrhoden", "Ausser-Rhoden": "appenzellausserrhoden", Luzern: "lucerne", "Sankt Gallen": "saintgallen" },
  kazakhstan: { Qaraghandy: "karaganda", Zhambyl: "jambyl" },
  afghanistan: { Kondoz: "kunduz", Wardak: "maidanwardak", Oruzgan: "urozgan" },
  uzbekistan: { Fargona: "fergana", Jizzax: "jizzakh", Kashkadarya: "qashqadaryo", Buxoro: "bukhara" },
  syria: { "Dayr az Zawr": "deirezzor", Dara: "daraa" },
  egypt: { Qena: "qina", "6th of October": "sixoctober" },
  bulgaria: { "Grad Sofiya": "gradsofia" },
  mexico: { "Distrito Federal": "mexicodistritofederal" },
  nepal: { Kosi: "koshi" },
};

/** Constituent countries, which the catalogue files as countries rather than regions. */
const CONSTITUENTS = {
  uk: ["england", "scotland", "wales", "northernireland"],
  uk7: ["england", "scotland", "wales", "northernireland"],
};

const MAIN_CONTINENTS = { Africa: "africa", Asia: "asia", Europe: "europe", "North America": "northamerica", "South America": "southamerica", Oceania: "oceania" };

/* ---------- The catalogue, arranged as map-tree.ts arranges it ---------- */

const MAPS = JSON.parse(readFileSync(CATALOG, "utf8"));
const BY_ALIAS = new Map(MAPS.map((m) => [m[0], m]));
const COUNTRIES = MAPS.filter((m) => m[2] === "country");
const COUNTRY_BY_NAME = new Map(COUNTRIES.map((m) => [m[1], m]));

function rootCountry(row) {
  const base = COUNTRIES.filter((c) => c !== row && c[3] === row[3] && row[1].startsWith(`${c[1]} `)).sort((a, b) => b[1].length - a[1].length)[0];
  return base ? rootCountry(base) : row;
}
const ROOT = new Map(COUNTRIES.map((m) => [m[0], rootCountry(m)[0]]));
const ROOT_COUNTRIES = COUNTRIES.filter((m) => ROOT.get(m[0]) === m[0]);
const CONTINENT_MAPS = MAPS.filter((m) => m[2] === "continent");

/** The country a map belongs to, as the alias of its plain map: France for France (Departments) and for Paris. */
function countryOf(row) {
  if (row[2] === "country") return ROOT.get(row[0]);
  if (row[2] === "region") {
    const owner = COUNTRY_BY_NAME.get(row[3]);
    return owner ? ROOT.get(owner[0]) : undefined;
  }
  return undefined;
}
const REGIONS_OF = new Map();
for (const m of MAPS) {
  if (m[2] !== "region") continue;
  const c = countryOf(m);
  if (c) REGIONS_OF.set(c, [...(REGIONS_OF.get(c) ?? []), m]);
}

/**
 * The maps an area of `row` may open. Inside a region that leaves out the country's own areas: a county named
 * Washington, or a town named Nagasaki, sits beside those maps rather than above them.
 */
function pool(row, areas) {
  const [alias, , kind] = row;
  if (kind === "world") return [...CONTINENT_MAPS, ...ROOT_COUNTRIES];
  if (kind === "continent") return [...CONTINENT_MAPS.filter((m) => m[0] !== alias), ...ROOT_COUNTRIES];
  const country = countryOf(row);
  const siblings = new Set((areas[country] ?? []).map(([, name]) => bare(name)));
  // A region made of the country's own areas, such as a development region of Nepal's zones, holds them.
  const own = areas[alias] ?? [];
  const grouping = own.filter(([, name]) => siblings.has(bare(name))).length >= own.length / 2;
  // Otherwise a map that shares areas with the country map is a province or a group of them: beside this region.
  const beside = (m) => {
    if (kind !== "region" || grouping) return false;
    if (siblings.has(bare(m[1]))) return true;
    const shared = (areas[m[0]] ?? []).filter(([, name]) => siblings.has(bare(name))).length;
    return shared >= 2 || shared >= (areas[m[0]]?.length ?? 0) / 2;
  };
  const regions = (REGIONS_OF.get(country) ?? []).filter((m) => m[0] !== alias && !beside(m));
  const constituents = (CONSTITUENTS[alias] ?? []).map((a) => BY_ALIAS.get(a)).filter(Boolean);
  return [...regions, ...constituents];
}

/* ---------- Reading the areas of a map definition ---------- */

const decode = (s) => JSON.parse(`"${s}"`);

/** The areas of a map file, as [id, name], read without running it. Most files write `label`, a few `labels[].text`. */
function areasOf(source) {
  const starts = [...source.matchAll(/(?:"((?:[^"\\]|\\.)+)"|([A-Za-z0-9_$.-]+))\s*:\s*\{\s*(?:"?options"?\s*:\s*\{[^{}]*\}\s*,\s*)?"?outlines"?\s*:/g)];
  return starts.map((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
    const body = source.slice(m.index, end);
    const label = body.match(/[,{]\s*"?label"?\s*:\s*"((?:[^"\\]|\\.)*)"/) ?? body.match(/[,{]\s*"?text"?\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const id = m[1] !== undefined ? decode(m[1]) : m[2];
    return [id, label ? decode(label[1]).trim() : id];
  });
}

async function fetchAreas(alias) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${CDN}/fusioncharts.${alias}.js`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`${alias}: HTTP ${res.status}`);
      return areasOf(await res.text());
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

async function loadAreas() {
  const cached = CACHE && existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
  const todo = MAPS.map((m) => m[0]).filter((a) => !cached[a]?.length);
  let done = 0;
  const worker = async () => {
    while (todo.length) {
      const alias = todo.shift();
      cached[alias] = await fetchAreas(alias);
      if (++done % 100 === 0) process.stderr.write(`  read ${done} maps\n`);
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  if (CACHE) writeFileSync(CACHE, JSON.stringify(cached));
  return cached;
}

/* ---------- Matching area names to maps ---------- */

const plain = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]/g, "");
const qualifierless = (s) => s.replace(/\s*\([^)]*\)\s*/g, " ").trim();
const umlautless = (s) => s.replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u");
/** A name without its kind of place, such as Antsiranana for Antsiranana Province. */
const bare = (s) =>
  plain(
    qualifierless(s)
      .replace(/^City of (.+)$/i, "$1 City")
      .replace(/^(Región|Region)\s+(de\s+la|del|de)\s+/i, "")
      .replace(/^(Al|El)[\s-]+/i, "")
      .replace(/\bSt\.\s*/g, "Saint ")
      .replace(/\bRep\.(\s|$)/g, "Republic$1")
      .replace(/\s+(province|region|district|prefecture|county|state|oblast|governorate|department)$/i, ""),
  );

/** The keys a map answers to, strictest first. */
function mapKeys(row) {
  // A region can carry its country's name, as Central Zambia does for the Central province.
  const local = row[2] === "region" ? plain(qualifierless(row[1]).replace(row[3], "")) : "";
  return [[plain(row[1])], [plain(qualifierless(row[1])), row[0]], [umlautless(plain(qualifierless(row[1]))), bare(row[1]), local]];
}
function areaKeys(name) {
  return [[plain(name)], [plain(qualifierless(name))], [umlautless(plain(qualifierless(name))), bare(name)]];
}

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/**
 * Which areas of one map open which maps, one map per area and one area per map. A close spelling counts only on the
 * world, continent and plain country maps, whose areas are few and well known; deeper down, towns too often share
 * most of a name with a province, such as Kawasaki and Nagasaki.
 */
function match(row, areas) {
  const candidates = pool(row, areas);
  const loose = row[2] === "world" || row[2] === "continent" || (row[2] === "country" && ROOT.get(row[0]) === row[0]);
  const overrides = OVERRIDES[row[0]] ?? {};
  const taken = new Set();
  const out = new Map();
  const assign = (id, alias) => {
    out.set(id, alias);
    taken.add(alias);
  };

  const own = areas[row[0]];
  for (const [id, name] of own) if (overrides[name] && BY_ALIAS.has(overrides[name])) assign(id, overrides[name]);
  for (const [id, name] of own) {
    const known = ALSO_KNOWN_AS[name];
    if (!out.has(id) && known && !taken.has(known) && candidates.some((m) => m[0] === known)) assign(id, known);
  }

  // Exact, then looser keys: at each step an area takes the first free map that shares its key.
  for (let tier = 0; tier < 3; tier++) {
    const index = new Map();
    for (const m of candidates) for (let t = 0; t <= tier; t++) for (const k of mapKeys(m)[t]) if (k && !index.has(k)) index.set(k, m[0]);
    for (const [id, name] of own) {
      if (out.has(id)) continue;
      const hit = areaKeys(name)[tier].map((k) => index.get(k)).find((a) => a && !taken.has(a));
      if (hit) assign(id, hit);
    }
  }

  // A close spelling, such as North Ireland for Northern Ireland, when one map is clearly the nearest.
  for (const [id, name] of loose ? own : []) {
    if (out.has(id)) continue;
    const key = plain(qualifierless(name));
    if (key.length < 5) continue;
    const scored = candidates
      .filter((m) => !taken.has(m[0]))
      .map((m) => ({ alias: m[0], d: distance(key, plain(qualifierless(m[1]))) }))
      .sort((a, b) => a.d - b.d);
    const [best, next] = scored;
    if (best && best.d <= Math.floor(key.length / 4) && (!next || next.d > best.d)) assign(id, best.alias);
  }
  return out;
}

/* ---------- The canonical way up, for the explorer's trail ---------- */

function continentOf(row) {
  if (row[2] === "country") return BY_ALIAS.get(ROOT.get(row[0]))?.[3];
  if (row[2] === "region") return BY_ALIAS.get(countryOf(row) ?? "")?.[3];
  return undefined;
}

/**
 * Each map's way up, for the trail above the explorer: of the maps that open it, the one in its own country first, then
 * its continent's main map, then the one nearest the world. Maps that no area opens are left out; the explorer places
 * those by the catalogue instead.
 */
function wayUp(drill) {
  const depth = new Map([["world", 0]]);
  for (let frontier = ["world"]; frontier.length; ) {
    const next = [];
    for (const parent of frontier)
      for (const child of Object.values(drill[parent] ?? {}))
        if (!depth.has(child)) {
          depth.set(child, depth.get(parent) + 1);
          next.push(child);
        }
    frontier = next;
  }
  const parents = new Map();
  for (const [parent, areas] of Object.entries(drill)) for (const child of Object.values(areas)) parents.set(child, [...(parents.get(child) ?? []), parent]);

  const up = {};
  for (const [child, list] of parents) {
    if (child === "world") continue;
    const row = BY_ALIAS.get(child);
    const country = countryOf(row);
    const score = (p) => {
      const parent = BY_ALIAS.get(p);
      if (p === "world") return 6;
      if (p === country) return 5;
      if (parent[2] === "region" && countryOf(parent) === country) return 4;
      if (p === MAIN_CONTINENTS[continentOf(row)]) return 3;
      return depth.has(p) ? 1 : 0;
    };
    const best = list.filter((p) => depth.has(p)).sort((a, b) => score(b) - score(a) || depth.get(a) - depth.get(b))[0];
    if (best) up[child] = best;
  }
  return up;
}

/* ---------- Run ---------- */

const areas = await loadAreas();
const drill = {};
let total = 0;
let drillable = 0;
const missing = [];
for (const row of MAPS) {
  const list = areas[row[0]];
  if (!list) {
    missing.push(row[0]);
    continue;
  }
  total += list.length;
  const found = match(row, areas);
  if (found.size === 0) continue;
  drillable += found.size;
  drill[row[0]] = Object.fromEntries([...found].sort(([a], [b]) => a.localeCompare(b)));
}
const up = wayUp(drill);

const children = new Set(Object.values(drill).flatMap((m) => Object.values(m)));
const report = {
  maps: MAPS.length,
  unreadable: missing.length,
  areas: total,
  drillableAreas: drillable,
  mapsWithDrillableAreas: Object.keys(drill).length,
  mapsOpenedByAnArea: children.size,
  mapsReachableFromTheWorld: Object.keys(up).length + 1,
};
writeFileSync(OUT, `${JSON.stringify({ drill, up })}\n`);
console.log(JSON.stringify(report, null, 2));
if (missing.length) console.log(`No definition on the CDN: ${missing.join(", ")}`);
