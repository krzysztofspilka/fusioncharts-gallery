import data from "@/lib/map-drill.json";
import { BY_ALIAS, pathOf, TREE, type MapRow } from "@/lib/map-tree";

/**
 * Which areas of each map open a deeper map, for the Map explorer. `map-drill.json` is generated from the FusionCharts
 * map definitions by `pnpm gen:map-drill` (scripts/map-drill.mjs); run it again after the map catalogue changes.
 */
const DRILL: Record<string, Record<string, string>> = data.drill;
const UP: Record<string, string> = data.up;

export interface DrillArea {
  /** The area's id in the map definition, as the chart's data and events use it. */
  id: string;
  /** The map it opens. */
  alias: string;
  name: string;
}

/** The areas of a map that open a map of their own, by name. */
export function drillAreas(alias: string): DrillArea[] {
  return Object.entries(DRILL[alias] ?? {})
    .map(([id, child]) => ({ id, alias: child, name: BY_ALIAS.get(child)?.[1] ?? child }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The main map of a continent, such as Europe for Western Europe. */
const mainOf = (continent: string) => TREE.find((c) => c.name === continent)?.overviews[0]?.[0];

/** The map above one that no area opens: its country's plain map, else its continent's main map, else the world. */
function placedUnder(row: MapRow): string | null {
  if (row[0] === "world") return null;
  const { continent, country } = pathOf(row);
  if (country && country[0] !== row[0]) return country[0];
  const main = continent ? mainOf(continent) : undefined;
  return main && main !== row[0] ? main : "world";
}

/** The maps from the world down to this one, for the explorer's trail: World, Europe, Germany, Bavaria. */
export function trailOf(alias: string): MapRow[] {
  const trail: MapRow[] = [];
  const seen = new Set<string>();
  for (let at: string | null = alias; at && !seen.has(at); ) {
    seen.add(at);
    const row = BY_ALIAS.get(at);
    if (!row) break;
    trail.unshift(row);
    at = UP[at] ?? placedUnder(row);
  }
  return trail;
}
