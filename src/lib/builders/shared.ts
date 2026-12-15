import type { ChartMeta } from "@/lib/catalog";
import type { Datasets } from "@/lib/data";
import type { FeedSpec } from "@/lib/realtime";
import { DATA_PALETTE, type ChartMode, type Skin } from "@/lib/skins";

export type Attrs = Record<string, unknown>;

export interface TimeSeriesData {
  schema: { name: string; type: string; format?: string }[];
  rows: [string, number][];
  plot: string;
}

export interface ChartConfig {
  type: string;
  dataSource: Attrs;
  timeseries?: TimeSeriesData;
  feed?: FeedSpec;
}

export interface DataTable {
  caption: string;
  head: string[];
  rows: string[][];
}

export interface Demo {
  config: ChartConfig;
  table: DataTable;
}

export interface BuildContext {
  meta: ChartMeta;
  mode: ChartMode;
  skin: Skin;
  d: Datasets;
}

export type Builder = (ctx: BuildContext) => Demo;

export const PALETTE = DATA_PALETTE;

export const str = (n: number): string => String(n);

export const chart = (ctx: BuildContext, extra: Attrs = {}): Attrs => ({ ...ctx.skin, ...extra });

export const categories = (labels: string[]) => [{ category: labels.map((label) => ({ label })) }];

export const values = (list: number[]) => list.map((v) => ({ value: str(v) }));

export const money = (n: number): string => {
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (a >= 1_000) return `${sign}$${Math.round(a / 1_000)}K`;
  return `${sign}$${a}`;
};

export const num = (n: number): string => n.toLocaleString("en-US");

export const pct = (n: number): string => `${n}%`;

export const table = (caption: string, head: string[], rows: string[][]): DataTable => ({ caption, head, rows });

export const multiTable = (
  caption: string,
  axis: string,
  cats: string[],
  series: { name: string; data: number[] }[],
  fmt: (n: number) => string = money,
): DataTable => table(caption, [axis, ...series.map((s) => s.name)], cats.map((c, i) => [c, ...series.map((s) => fmt(s.data[i]))]));

export const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");

export const quiet = (mode: ChartMode) => (mode === "dark" ? "#222634" : "#e9edf5");

export const flat3d = { use3DLighting: "0", showCanvasBg: "0", canvasBgAlpha: "0", showCanvasBase: "0" };

export const bands = [
  { minValue: "0", maxValue: "60", code: PALETTE[7] },
  { minValue: "60", maxValue: "85", code: PALETTE[3] },
  { minValue: "85", maxValue: "100", code: PALETTE[1] },
];
