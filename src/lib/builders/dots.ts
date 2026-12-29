import type { Attrs, ChartConfig } from "@/lib/builders/shared";

/** The most points in view that still leave room for a dot on each. */
export const MOST_DOTS = 16;

/** Types that draw a line, alone or over columns. Live, zoom and spark lines hold too many points or too little room. */
const LINES = /^(?!.*(?:realtime|zoom|spark|gauge|splinearea))(?:.*(?:line|combi)|pareto)/;

/**
 * Marks each value of a line with a dot where the points in view are few, so that a reader sees what was measured and
 * what only joins it. The theme shows the dots on hover alone. A demo that sets its own dots keeps them.
 */
export function withDots(config: ChartConfig): ChartConfig {
  const { type, dataSource } = config;
  const chart = dataSource.chart as Attrs | undefined;
  if (!chart || !LINES.test(type) || chart.anchorAlpha !== undefined || chart.drawAnchors === "0") return config;
  const names = (dataSource.categories as { category: unknown[] }[] | undefined)?.[0]?.category ?? (dataSource.data as unknown[] | undefined) ?? [];
  if (Math.min(names.length, Number(chart.numVisiblePlot ?? Infinity)) > MOST_DOTS) return config;
  // Over stacked areas only the line on the second axis gets them.
  const areas = type.includes("area");
  const dots = { drawAnchors: "1", anchorAlpha: "100", anchorRadius: "5", anchorBorderThickness: "2" };
  if (!areas) return { ...config, dataSource: { ...dataSource, chart: { ...dots, ...chart, drawAnchors: "1" } } };
  const dataset = (dataSource.dataset as Attrs[]).map((set) => (set.parentYAxis === "S" ? { ...dots, ...set } : set));
  return { ...config, dataSource: { ...dataSource, dataset } };
}
