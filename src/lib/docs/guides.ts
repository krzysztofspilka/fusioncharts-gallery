import { docHref, settingsHref } from "@/lib/docs/outline";
import { settingsPageOf } from "@/lib/docs/setting-types";

/** Which guide covers each chart type, by the guide's place in the docs. `tests/unit/docs.test.ts` checks every type has one. */
const GUIDES: Record<string, string> = {
  "charts/column-and-bar": "column2d column3d bar2d bar3d",
  "charts/line-and-area": "line area2d msline msarea",
  "charts/spline-and-step": "spline splinearea msspline mssplinearea mssplinedy msstepline",
  "charts/multi-series": "mscolumn2d mscolumn3d msbar2d msbar3d",
  "charts/stacked": "stackedcolumn2d stackedcolumn3d stackedbar2d stackedbar3d stackedarea2d msstackedcolumn2d msstackedbar2d",
  "charts/overlapped": "overlappedcolumn2d overlappedbar2d",
  "charts/combination":
    "mscombi2d mscombi3d mscombidy2d mscombidy3d mscolumnline3d mscolumn3dlinedy stackedcolumn2dline stackedcolumn3dline stackedcolumn2dlinedy stackedcolumn3dlinedy stackedarea2dlinedy msstackedcolumn2dlinedy msstackedcolumn2dsplinedy",
  "charts/pie-and-doughnut": "pie2d pie3d doughnut2d doughnut3d",
  "charts/scatter-and-bubble": "scatter bubble dragnode",
  "charts/scroll": "scrollcolumn2d scrollbar2d scrollline2d scrollarea2d scrollstackedcolumn2d scrollstackedbar2d scrollcombi2d scrollcombidy2d scrollmsstackedcolumn2d scrollmsstackedcolumn2dlinedy",
  "charts/zoom-line": "zoomline zoomlinedy",
  "charts/zoom-scatter": "zoomscatter",
  "charts/select-scatter": "selectscatter",
  "charts/draggable": "dragcolumn2d dragline dragarea",
  "charts/real-time": "realtimeline realtimearea realtimecolumn realtimestackedarea realtimestackedcolumn realtimelinedy",
  "charts/sparklines": "sparkline sparkcolumn sparkwinloss",
  "charts/pareto": "pareto2d pareto3d",
  "charts/marimekko": "marimekko",
  "charts/waterfall": "waterfall2d",
  "charts/funnel-and-pyramid": "funnel pyramid",
  "charts/radar": "radar",
  "charts/heat-map": "heatmap",
  "charts/treemap": "treemap",
  "charts/sunburst": "sunburst multilevelpie",
  "charts/sankey": "sankey",
  "charts/chord": "chord",
  "charts/gantt": "gantt",
  "charts/candlestick": "candlestick",
  "charts/kagi": "kagi",
  "charts/box-and-whisker": "boxandwhisker2d",
  "charts/error-bars": "errorbar2d errorline errorscatter",
  "charts/logarithmic": "logmscolumn2d logmsline logstackedcolumn2d",
  "charts/inverse-axis": "inversemsarea inversemscolumn2d inversemsline",
  "charts/multi-axis": "multiaxisline",
  "gauges/angular": "angulargauge",
  "gauges/linear": "hlineargauge",
  "gauges/bullet": "hbullet vbullet",
  "gauges/radial-bar": "radialbar",
  "gauges/led": "hled vled",
  "gauges/thermometer": "thermometer",
  "gauges/cylinder": "cylinder",
  "gauges/bulb": "bulb",
  "fusionstock/overview": "timeseries",
  "fusionmaps/overview": "map",
};

const BY_TYPE = new Map(Object.entries(GUIDES).flatMap(([guide, types]) => types.split(" ").map((type) => [type, guide] as const)));

/** The chart types a guide covers, by its address. */
export const typesOf = (path: string): string[] => GUIDES[path.split("/").slice(-2).join("/")]?.split(" ") ?? [];

const keyOf = (type: string) => (type.toLowerCase().startsWith("maps/") ? "map" : type.toLowerCase());

/** The guide to a chart type, such as /docs/charts/line-and-area for `msline`. Null for a type the docs don't know. */
export function guideHref(type: string): string | null {
  const [section, slug] = BY_TYPE.get(keyOf(type))?.split("/") ?? [];
  return section ? docHref(section, slug) : null;
}

/** Where a chart type's settings are listed. FusionTime's have a written page of their own. */
export function settingsPageHref(type: string): string {
  return keyOf(type) === "timeseries" ? docHref("api", "fusionstock-settings") : settingsHref(settingsPageOf(type));
}
