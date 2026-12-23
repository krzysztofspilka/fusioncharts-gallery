/**
 * The FusionMaps catalogue (src/lib/map-catalog.json), arranged as src/lib/map-tree.ts arranges it, for the scripts
 * that build the Map explorer's data.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const MAPS = JSON.parse(readFileSync(fileURLToPath(new URL("../../src/lib/map-catalog.json", import.meta.url)), "utf8"));
export const BY_ALIAS = new Map(MAPS.map((m) => [m[0], m]));
const COUNTRIES = MAPS.filter((m) => m[2] === "country");
const COUNTRY_BY_NAME = new Map(COUNTRIES.map((m) => [m[1], m]));

function rootCountry(row) {
  const base = COUNTRIES.filter((c) => c !== row && c[3] === row[3] && row[1].startsWith(`${c[1]} `)).sort((a, b) => b[1].length - a[1].length)[0];
  return base ? rootCountry(base) : row;
}
/** Each country map's plain country, as an alias: France for France (Departments). */
export const ROOT = new Map(COUNTRIES.map((m) => [m[0], rootCountry(m)[0]]));
export const ROOT_COUNTRIES = COUNTRIES.filter((m) => ROOT.get(m[0]) === m[0]);
export const CONTINENT_MAPS = MAPS.filter((m) => m[2] === "continent");

/** The country a map belongs to, as the alias of its plain map: France for France (Departments) and for Paris. */
export function countryOf(row) {
  if (row[2] === "country") return ROOT.get(row[0]);
  if (row[2] === "region") {
    const owner = COUNTRY_BY_NAME.get(row[3]);
    return owner ? ROOT.get(owner[0]) : undefined;
  }
  return undefined;
}

/** The region maps of each country, by the country's alias. */
export const REGIONS_OF = new Map();
for (const m of MAPS) {
  if (m[2] !== "region") continue;
  const c = countryOf(m);
  if (c) REGIONS_OF.set(c, [...(REGIONS_OF.get(c) ?? []), m]);
}
