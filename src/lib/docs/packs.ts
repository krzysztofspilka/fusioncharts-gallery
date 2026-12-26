import type { Pack } from "@/lib/catalog/types";

/** The chart types of each pack besides `charts`, which holds every type not listed here. `tests/unit/docs.test.ts` checks it against the catalog. */
const TYPES: Partial<Record<Pack, string>> = {
  powercharts:
    "logmscolumn2d logstackedcolumn2d logmsline inversemscolumn2d inversemsline inversemsarea msstepline multiaxisline multilevelpie heatmap boxandwhisker2d errorbar2d errorline errorscatter sunburst sankey chord radar dragnode dragcolumn2d dragline dragarea selectscatter waterfall2d candlestick kagi",
  widgets:
    "funnel pyramid angulargauge hlineargauge thermometer hbullet vbullet hled vled radialbar sparkline sparkcolumn sparkwinloss realtimeline realtimelinedy realtimearea realtimecolumn realtimestackedarea realtimestackedcolumn bulb cylinder",
  zoomline: "zoomline zoomlinedy",
  zoomscatter: "zoomscatter",
  treemap: "treemap",
  timeseries: "timeseries",
  gantt: "gantt",
  overlappedcolumn2d: "overlappedcolumn2d",
  overlappedbar2d: "overlappedbar2d",
  msstackedcolumn2dsplinedy: "msstackedcolumn2dsplinedy",
};

const PACK_OF = new Map(Object.entries(TYPES).flatMap(([pack, types]) => types.split(" ").map((type) => [type, pack as Pack])));

const packOf = (type: string): Pack => PACK_OF.get(type.toLowerCase()) ?? "charts";

/** The types of the charts an example's links open, such as "bar2d" in `link: "newchart:bar2d-json-africa"`. */
export const linkedTypes = (source: string): string[] => [...source.matchAll(/"newchart:(\w+)-|^\s*link:\s*\{\s*type:\s*"(\w+)"/gm)].map(([, named, shared]) => named ?? shared);

/** The packs a chart needs along with the charts it opens, and the map file when it is a map, such as "world" for "maps/world". */
export function needsOf(type: string, linked: readonly string[] = []): { packs: Pack[]; map: string | null } {
  const key = type.toLowerCase();
  const map = key.startsWith("maps/") ? key.slice(5) : null;
  return { packs: [...new Set([map === null ? packOf(key) : "maps", ...linked.map(packOf)])], map };
}
