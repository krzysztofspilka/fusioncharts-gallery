import type { Pack } from "@/lib/catalog/types";

const PACKS: Record<string, Pack> = { angulargauge: "widgets", heatmap: "powercharts", timeseries: "timeseries" };

/** The FusionCharts pack that draws a chart type the integrations use. */
export const packOf = (type: string): Pack => PACKS[type] ?? "charts";
