import type { ChartMeta } from "@/lib/catalog";
import type { Datasets } from "@/lib/data";
import type { Feed } from "@/lib/realtime";
import type { ChartMode, NovaTokens, Skin } from "@/lib/skins";
import type { Source } from "@/lib/real-data/types";

export type Attrs = Record<string, unknown>;

interface TimeSeriesData {
  schema: { name: string; type: string; format?: string }[];
  /** One row per date: the date first, then one value per number column of the schema. */
  rows: (string | number | null)[][];
}

/**
 * Code the Code tab shows in place of plain data: `before` runs first (raw values and the step that shapes
 * them), and `fields` replaces dataSource keys with expressions, for example `{ data: "bins" }`.
 */
interface CodeSteps {
  before: string;
  fields: Record<string, string>;
  /** FusionTime only: rows to print in place of the chart's own, or null when `before` builds `data` itself. */
  rows?: (string | number | null)[][] | null;
  /** FusionTime only: code after the rows, such as a calculated column. */
  after?: string;
  /**
   * Statements that run once the chart has drawn, with `chart` in scope, such as dragging a globe. They end by
   * returning a function that undoes them, which the snippets call when the chart goes away.
   */
  live?: string;
  /** `before` and `live` with the types they need in TypeScript, where the plain steps would not compile. */
  typed?: { before?: string; live?: string };
}

/** A package the demo's own code needs besides FusionCharts, imported under one name in every snippet. */
export interface Package {
  /** The npm package the Install tab lists. */
  name: string;
  /** The import line in module snippets, such as `import * as d3 from "d3-geo";`. */
  module: string;
  /** Scripts the browser snippet loads, in order, to define the same name. */
  scripts: string[];
  /** For data rather than code: the URL the browser snippet fetches, and the name the JSON gets. */
  fetch?: { url: string; as: string };
}

/**
 * One control beside a chart that has live behaviour: a switch, a menu, a slider, a button such as Reset, or a short
 * line that says how to use the chart, with an icon for the gesture.
 */
export type LiveControl =
  | { id: string; kind: "toggle"; label: string; on: boolean; labelOn?: string }
  | { id: string; kind: "select"; label: string; value: string; options: { value: string; label: string }[] }
  | { id: string; kind: "range"; label: string; value: number; min: number; max: number; step: number }
  | { id: string; kind: "action"; label: string }
  | { id: string; kind: "hint"; label: string; gesture: "drag" | "move" | "select" };

/** What `live.attach` returns: how to stop it, and how a control's change reaches it. */
export interface LiveHandle {
  stop: () => void;
  set?: (id: string, value: boolean | string | number) => void;
  /** Lets the controls follow changes the demo makes itself, such as the year moving on while it plays. */
  watch?: (listener: (id: string, value: boolean | string | number) => void) => void;
}

/** Behaviour that runs once the chart has drawn: dragging, spinning, playing or redrawing on a timer. */
export interface Live {
  /** `source` is the chart's data source as the page shows it, with whatever the page changed about it. */
  attach: (chart: LiveChart, box: HTMLElement, source?: Attrs) => LiveHandle;
  controls?: LiveControl[];
}

/** The parts of a FusionCharts instance live behaviour uses. */
export interface LiveChart {
  annotations?: { update: (id: string, attrs: Record<string, string>) => void };
  setJSONData?: (data: unknown) => void;
  /** The data the chart was given, which dragging leaves as it was. */
  getJSONData?: () => unknown;
  /** The chart's inner API, where drag and select charts keep `restoreData`. */
  apiInstance?: { restoreData?: () => void };
}

export interface ChartConfig {
  type: string;
  dataSource: Attrs;
  timeseries?: TimeSeriesData;
  feed?: Feed;
  code?: CodeSteps;
  /** LinkedCharts settings for `chart.configureLink()`, such as the look of the Back button on a drill-down. */
  link?: Record<string, unknown>;
  /** Packages the demo's code needs besides FusionCharts: the Install tab lists them and every snippet loads them. */
  packages?: Package[];
  /** Behaviour after the chart draws, with its controls; the Code tab shows the same steps as `code.live`. */
  live?: Live;
  /** A short description for screen readers, for drawings whose shapes carry no data of their own. */
  alt?: string;
  /**
   * Several small charts of the config's type in a CSS grid, each with its own dataSource and a name for screen
   * readers. `dataSource` then holds the first chart's, for the gallery thumbnail. The Code tab prints `code.before`,
   * which builds the same list as `charts`, or the list itself.
   */
  grid?: ChartGrid;
}

export interface ChartGrid {
  /** The most columns, on wide screens. Narrower boxes get fewer, none of them narrower than `minWidth` pixels. */
  columns: number;
  minWidth: number;
  /** Height of each chart in the Code tab's snippets, in pixels; on the site the charts share the frame's height. */
  height: number;
  charts: { name: string; dataSource: Attrs }[];
}

export interface DataTable {
  caption: string;
  head: string[];
  rows: string[][];
}

export interface Demo {
  config: ChartConfig;
  table: DataTable;
  /** Every page that confirms real data. The demo page lists them under the chart. */
  sources?: readonly Source[];
  /**
   * One line under the chart on where its data comes from: "Source: A and B" for real data, or why it is simulated. It is
   * kept out of the chart's own subtitle, so the title stands alone.
   */
  source?: string;
  /** What a reader needs to know about real data, such as how it was measured. It shows above the sources. */
  note?: string;
}

export interface BuildContext {
  meta: ChartMeta;
  mode: ChartMode;
  skin: Skin;
  d: Datasets;
  /** Theme colours for builders that colour a series, a status or text themselves. */
  palette: NovaTokens["palette"];
  tone: NovaTokens["tone"];
  ink: NovaTokens["ink"];
}

export type Builder = (ctx: BuildContext) => Demo;

export const str = (n: number): string => String(n);

export const chart = (ctx: BuildContext, extra: Attrs = {}): Attrs => ({ ...ctx.skin, ...extra });

export const categories = (labels: readonly string[]) => [{ category: labels.map((label) => ({ label })) }];

/** Data points from values; a missing value becomes a point without one, which FusionCharts leaves out. */
export const values = (list: readonly (number | null)[]) => list.map((v) => (v === null ? {} : { value: str(v) }));

const money = (n: number): string => {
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

/** Mixes two hex colours: 0 gives the first, 1 the second. */
export function mix(from: string, to: string, amount: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * amount));
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}


export const flat3d = { use3DLighting: "0", showCanvasBg: "0", canvasBgAlpha: "0", showCanvasBase: "0" };
