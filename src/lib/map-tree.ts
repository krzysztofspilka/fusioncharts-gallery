import catalog from "@/lib/map-catalog.json";

/**
 * The 2,000+ FusionMaps arranged for browsing: world maps, then continents, their countries, and each country's
 * other versions and the regions inside it. Shared by the Maps sidebar and the map explorer.
 */
type Kind = "world" | "continent" | "country" | "region";
export type MapRow = [alias: string, name: string, kind: Kind, parent: string];

export const MAPS = catalog as MapRow[];

const CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"] as const;
type Continent = (typeof CONTINENTS)[number];

const sortName = (name: string) => name.replace(/^The /, "");
const byName = (a: MapRow, b: MapRow) => sortName(a[1]).localeCompare(sortName(b[1]));

function continentFromName(name: string): Continent {
  if (/Africa/.test(name)) return "Africa";
  if (/Asia|Middle East/.test(name)) return "Asia";
  if (/Europe/.test(name)) return "Europe";
  if (/South America/.test(name)) return "South America";
  if (/America|Caribbean/.test(name)) return "North America";
  return "Oceania";
}

export const BY_ALIAS = new Map(MAPS.map((m) => [m[0], m]));
const COUNTRIES = MAPS.filter((m) => m[2] === "country");
const COUNTRY_BY_NAME = new Map(COUNTRIES.map((m) => [m[1], m]));

/** The plain country a variant belongs to, such as France for "France (Departments)". */
function rootCountry(row: MapRow): MapRow {
  const base = COUNTRIES.filter((c) => c !== row && c[3] === row[3] && row[1].startsWith(`${c[1]} `)).sort((a, b) => b[1].length - a[1].length)[0];
  return base ? rootCountry(base) : row;
}

const ROOT = new Map(COUNTRIES.map((m) => [m[0], rootCountry(m)]));
export const VERSIONS = new Map<string, MapRow[]>();
for (const m of COUNTRIES) {
  const root = ROOT.get(m[0]);
  if (root && root !== m) VERSIONS.set(root[0], [...(VERSIONS.get(root[0]) ?? []), m]);
}
export const REGIONS = new Map<string, MapRow[]>();
for (const m of MAPS) {
  if (m[2] !== "region") continue;
  const owner = COUNTRY_BY_NAME.get(m[3]);
  const root = owner ? (ROOT.get(owner[0]) ?? owner) : undefined;
  if (root) REGIONS.set(root[0], [...(REGIONS.get(root[0]) ?? []), m]);
}
for (const list of [...VERSIONS.values(), ...REGIONS.values()]) list.sort(byName);

export const WORLD = MAPS.filter((m) => m[2] === "world");
export const TREE = CONTINENTS.map((name) => ({
  name,
  overviews: MAPS.filter((m) => m[2] === "continent" && continentFromName(m[1]) === name).sort((a, b) => (a[1] === name ? -1 : b[1] === name ? 1 : byName(a, b))),
  countries: COUNTRIES.filter((m) => m[3] === name && ROOT.get(m[0]) === m).sort(byName),
}));

/** Where a map sits: its continent and, below country level, the country it belongs to. */
export function pathOf(row: MapRow): { continent: Continent | null; country: MapRow | null } {
  const [, , kind, parent] = row;
  if (kind === "world") return { continent: null, country: null };
  if (kind === "continent") return { continent: continentFromName(row[1]), country: null };
  if (kind === "country") return { continent: parent as Continent, country: ROOT.get(row[0]) ?? row };
  const owner = COUNTRY_BY_NAME.get(parent);
  const country = owner ? (ROOT.get(owner[0]) ?? owner) : null;
  return { continent: (country?.[3] as Continent) ?? null, country };
}

export interface MapSearch {
  total: number;
  groups: { name: string; rows: MapRow[] }[];
}

/** Maps whose name or alias contains the query, grouped by continent. Null for an empty query. */
export function searchMaps(query: string): MapSearch | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const hits = MAPS.filter(([a, name]) => a.includes(q.replace(/\s+/g, "")) || name.toLowerCase().includes(q));
  const groups = new Map<string, MapRow[]>();
  for (const row of hits) {
    const key = pathOf(row).continent ?? "World";
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return {
    total: hits.length,
    groups: ["World", ...CONTINENTS].filter((g) => groups.has(g)).map((g) => ({ name: g, rows: (groups.get(g) ?? []).sort(byName) })),
  };
}
