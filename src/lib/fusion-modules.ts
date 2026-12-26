import type { Pack } from "@/lib/catalog/types";
import { CDN } from "@/lib/cdn";

/** What a snippet imports for each chart pack, theme and map: the name it gives the module and where the module is. */
export const PACK_MODULE: Record<Pack, { name: string; path: string }> = {
  charts: { name: "Charts", path: "fusioncharts/fusioncharts.charts" },
  powercharts: { name: "PowerCharts", path: "fusioncharts/fusioncharts.powercharts" },
  widgets: { name: "Widgets", path: "fusioncharts/fusioncharts.widgets" },
  treemap: { name: "TreeMap", path: "fusioncharts/fusioncharts.treemap" },
  zoomline: { name: "ZoomLine", path: "fusioncharts/fusioncharts.zoomline" },
  zoomscatter: { name: "ZoomScatter", path: "fusioncharts/fusioncharts.zoomscatter" },
  gantt: { name: "Gantt", path: "fusioncharts/fusioncharts.gantt" },
  timeseries: { name: "TimeSeries", path: "fusioncharts/fusioncharts.timeseries" },
  maps: { name: "Maps", path: "fusioncharts/fusioncharts.maps" },
  overlappedbar2d: { name: "OverlappedBar2D", path: "fusioncharts/fusioncharts.overlappedbar2d" },
  overlappedcolumn2d: { name: "OverlappedColumn2D", path: "fusioncharts/fusioncharts.overlappedcolumn2d" },
  msstackedcolumn2dsplinedy: { name: "MSStackedColumn2DSplineDy", path: "fusioncharts/fusioncharts.msstackedcolumn2dsplinedy" },
};

export const THEME_MODULE: Record<string, { name: string; path: string; cdn: string }> = {
  "nova-light": { name: "NovaLightTheme", path: "fusioncharts/themes/fusioncharts.theme.nova-light", cdn: `${CDN}/themes/fusioncharts.theme.nova-light.js` },
  "nova-dark": { name: "NovaDarkTheme", path: "fusioncharts/themes/fusioncharts.theme.nova-dark", cdn: `${CDN}/themes/fusioncharts.theme.nova-dark.js` },
  fusion: { name: "FusionTheme", path: "fusioncharts/themes/fusioncharts.theme.fusion", cdn: `${CDN}/themes/fusioncharts.theme.fusion.js` },
  candy: { name: "CandyTheme", path: "fusioncharts/themes/fusioncharts.theme.candy", cdn: `${CDN}/themes/fusioncharts.theme.candy.js` },
};

const MAP_NAMES: Record<string, string> = {
  usa: "USA",
  uk: "UnitedKingdom",
  worldwithcountries: "WorldWithCountries",
  northamerica: "NorthAmerica",
  southamerica: "SouthAmerica",
};

export function mapModuleName(alias: string): string {
  return MAP_NAMES[alias] ?? alias.charAt(0).toUpperCase() + alias.slice(1).replace(/[^A-Za-z0-9]/g, "");
}
