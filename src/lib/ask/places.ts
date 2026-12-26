import { COUNTRIES } from "@/lib/ask/countries";
import { MAP_ENTITIES } from "@/lib/map-entities";

/** Finds the map a list of place names belongs on, and each name's area on it. */

const CONTINENTS: readonly (readonly [string, string])[] = [
  ["NA", "North America"],
  ["SA", "South America"],
  ["EU", "Europe"],
  ["AF", "Africa"],
  ["AS", "Asia"],
  ["AU", "Australia"],
];

/** Names people use for places the maps call something else. */
const ALSO: Record<string, string> = {
  us: "united states",
  usa: "united states",
  "united states of america": "united states",
  america: "united states",
  uk: "united kingdom",
  "great britain": "united kingdom",
  britain: "united kingdom",
  england: "united kingdom",
  uae: "united arab emirates",
  "south korea": "korea (south)",
  korea: "korea (south)",
  "north korea": "korea (north)",
  czechia: "czech republic",
  "the netherlands": "netherlands",
  holland: "netherlands",
  turkiye: "turkey",
  türkiye: "turkey",
  myanmar: "burma (myanmar)",
  sudan: "republic of sudan",
  eswatini: "swaziland",
  "north macedonia": "macedonia",
  "cote d'ivoire": "ivory coast",
  "côte d'ivoire": "ivory coast",
  "democratic republic of the congo": "dr congo",
  oceania: "australia",
  "latin america": "south america",
};

export interface MapPlaces {
  /** The map's own name, which is also its chart type. */
  map: "world" | "worldwithcountries" | "usa";
  /** The area of each label, or null where the map has none. */
  ids: (string | null)[];
}

const key = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ").replace(/\./g, "");

const finder = (areas: readonly (readonly [string, string])[]) => {
  const byName = new Map(areas.flatMap(([id, name]) => [[key(name), id], [key(id), id]] as const));
  return (label: string) => byName.get(key(label)) ?? byName.get(ALSO[key(label)] ?? "") ?? null;
};

/** "CA" is a state only when most of the other labels are states too, so a map is chosen by how many names it knows. */
const MAPS = [
  { map: "world" as const, find: finder(CONTINENTS) },
  { map: "usa" as const, find: finder(MAP_ENTITIES.usa) },
  // The country map's ids are numbers, which are never names, so only its names count.
  { map: "worldwithcountries" as const, find: finder(COUNTRIES.map(([, name]) => [name, name] as const)) },
];
const COUNTRY_ID = new Map(COUNTRIES.map(([id, name]) => [name, id]));

/** The map that knows the most of these names, if it knows at least half of them. */
export function placesOf(labels: readonly string[]): MapPlaces | null {
  let best: MapPlaces | null = null;
  let most = 0;
  for (const { map, find } of MAPS) {
    const found = labels.map(find);
    const known = found.filter(Boolean).length;
    if (known <= most || known < labels.length / 2) continue;
    most = known;
    best = { map, ids: map === "worldwithcountries" ? found.map((name) => (name ? (COUNTRY_ID.get(name) ?? null) : null)) : found };
  }
  return best;
}
