import { CHARTS, groupsIn } from "@/lib/catalog";
import { DASHBOARDS } from "@/lib/dashboards";
import { MAPS } from "@/lib/map-tree";

/**
 * How many charts and maps the site has, counted from its catalogs when it is built. Read it at build time only: it
 * pulls in the whole map list.
 */
const typesOf = (charts: typeof CHARTS): number => new Set(charts.filter((c) => !c.custom).map((c) => c.type.toLowerCase())).size;
const maps = (kind: (typeof MAPS)[number][2]): number => MAPS.filter((m) => m[2] === kind).length;
const stock = groupsIn("stock").flatMap((g) => g.items);

export const NUMBERS = {
  /** FusionCharts chart types with at least one demo. */
  chartTypes: typesOf(CHARTS),
  demos: CHARTS.length,
  /** Demos of charts FusionCharts has no type for. */
  customDemos: CHARTS.filter((c) => c.custom).length,
  stockDemos: stock.length,
  stockTypes: typesOf(stock),
  maps: MAPS.length,
  worldMaps: maps("world"),
  continentMaps: maps("continent"),
  countryMaps: maps("country"),
  regionMaps: maps("region"),
  dashboards: DASHBOARDS.length,
};

/** A count as text, with a comma in the thousands. */
export const shown = (n: number): string => n.toLocaleString("en-US");
