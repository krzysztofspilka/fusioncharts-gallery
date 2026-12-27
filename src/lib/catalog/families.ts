import { getChart } from "@/lib/catalog";
import { chartQuestion } from "@/lib/catalog/question";
import type { ChartMeta } from "@/lib/catalog/types";

/**
 * Charts that start from another chart, by the slug of the one they start from. A parent's page shows its family under
 * "Charts based on the …", and each member's page links back to its parent. A member has one parent, and may be a parent
 * itself. Every demo with a `builtFrom` stands under the chart it names (tests/unit/families.test.ts checks it).
 */
const FAMILIES: Record<string, readonly string[]> = {
  "column-chart": ["column-3d", "data-labels", "rotated-labels", "negative-columns", "column-with-target-line", "highlighted-column", "drill-down-column", "histogram", "scroll-column", "realtime-column", "drag-column", "spark-column"],
  "multi-series-column": ["multi-series-column-3d", "overlapped-column", "patterned-columns", "inverse-column", "log-column"],
  "stacked-column": ["stacked-column-3d", "100-stacked-column", "stacked-grouped-column", "log-stacked-column", "scroll-stacked-column", "scroll-stacked-grouped-column", "realtime-stacked-column", "stacked-waterfall", "renko-chart", "three-line-break"],
  "bar-chart": ["bar-3d", "scroll-bar", "bar-chart-race"],
  "multi-series-bar": ["multi-series-bar-3d", "overlapped-bar", "population-pyramid"],
  "stacked-bar": ["stacked-bar-3d", "100-stacked-bar", "diverging-stacked-bar", "multi-series-stacked-bar", "scroll-stacked-bar", "volume-profile", "order-book", "network-waterfall"],
  pareto: ["pareto-3d"],
  "line-chart": ["spline", "stepped-line", "control-chart", "line-with-missing-data", "scroll-line", "zoom-line", "realtime-line", "drag-line", "sparkline"],
  "multi-series-line": ["multi-series-spline", "multi-axis-line", "log-axis-line", "inverse-line", "trend-zones", "line-with-legend-highlight", "slope-chart", "bump-chart"],
  "multi-series-spline": ["dual-axis-spline", "yield-curve"],
  "zoom-line": ["zoom-line-dual-axis"],
  "realtime-line": ["realtime-line-dual-axis"],
  "area-chart": ["spline-area", "scroll-area", "realtime-area", "drag-area"],
  "multi-series-area": ["multi-series-spline-area", "inverse-area", "positive-negative-area", "depth-chart"],
  "multi-series-spline-area": ["ridgeline-chart"],
  "stacked-area": ["100-stacked-area", "stacked-area-line-dual-axis", "realtime-stacked-area", "streamgraph"],
  "combination-chart": ["combination-3d", "column-line-3d", "scroll-combination", "histogram-with-normal-curve", "lollipop-chart"],
  "dual-axis": ["dual-axis-3d", "column-line-3d-dual-axis", "scroll-dual-axis", "seasonality"],
  "stacked-column-line": ["stacked-column-3d-line", "stacked-column-line-dual-axis", "stacked-column-3d-line-dual-axis", "stacked-grouped-column-line", "stacked-grouped-column-spline", "scroll-stacked-grouped-column-line", "dumbbell-chart"],
  "pie-chart": ["pie-3d", "pie-styling", "multi-level-pie"],
  "donut-chart": ["donut-3d", "semi-circle-donut"],
  "scatter-plot": ["zoom-scatter", "select-scatter", "scatter-with-regression-line", "scatter-with-polynomial-trend", "scatter-with-labels", "quadrant-chart", "connected-scatter", "strip-plot", "beeswarm-plot", "polar-scatter", "spiral-plot", "arc-diagram", "parliament-chart", "serpentine-timeline", "vertical-line-chart", "relative-rotation-graph", "point-and-figure"],
  "bubble-chart": ["animated-bubble-chart", "packed-bubble", "venn-diagram"],
  "error-scatter": ["forest-plot"],
  "box-plot": ["box-plot-with-mean-and-outliers"],
  "heat-map": ["advanced-heat-map", "calendar-heat-map", "correlation-matrix", "confusion-matrix", "risk-matrix", "waffle-chart", "monthly-returns-heat-map"],
  "tree-map": ["market-map"],
  "sankey-diagram": ["advanced-sankey-diagram", "vertical-sankey"],
  radar: ["nightingale-rose"],
  marimekko: ["variable-width-column"],
  "drag-node": ["org-chart", "network-graph", "radial-tree", "honeycomb-tile-map", "pictogram"],
  "angular-gauge": ["multi-needle-gauge", "realtime-angular-gauge", "clock", "compass"],
  "linear-gauge": ["realtime-linear-gauge"],
  thermometer: ["realtime-thermometer"],
  "bullet-graph": ["vertical-bullet"],
  "horizontal-led": ["vertical-led"],
  "time-series": ["multi-panel-time-series", "time-series-with-events", "area-range", "column-range", "large-time-series", "half-a-million-points"],
  candlestick: ["ohlc-chart", "hollow-candlestick", "heikin-ashi", "candlestick-with-moving-average", "stock-chart-with-volume", "real-time-candlestick", "weekly-data-grouping", "candlestick-patterns", "impulse-candles", "mini-chart-grid", "multi-timeframe-view"],
  gantt: ["gantt-with-dependencies", "gantt-with-progress", "gantt-with-baseline", "gantt-with-critical-path", "gantt-with-non-working-days", "gantt-with-task-table", "gantt-with-work-breakdown", "gantt-with-summary-tasks", "scrollable-gantt", "draggable-gantt"],
};

const PARENT = new Map(Object.entries(FAMILIES).flatMap(([parent, members]) => members.map((slug) => [slug, parent])));

/** The charts that start from this one, in the order its page shows them. */
export const chartsBasedOn = (slug: string): ChartMeta[] => (FAMILIES[slug] ?? []).map((member) => getChart(member)!);

/** The chart this one starts from. "Built from" is for a chart FusionCharts has no type for, drawn with the parent's. */
export function parentOf(slug: string): { how: "Built from" | "Based on"; chart: ChartMeta } | undefined {
  const parent = PARENT.get(slug);
  return parent ? { how: getChart(slug)!.builtFrom ? "Built from" : "Based on", chart: getChart(parent)! } : undefined;
}

/** A chart's name as its question has it: "Combination Chart", "Scatter Plot", "Time Series Chart". */
export const chartName = (chart: ChartMeta): string => chartQuestion(chart).replace(/^What (?:is|are) (?:an? |the )?/, "").slice(0, -1);
