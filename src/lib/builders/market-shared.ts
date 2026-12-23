import { rng } from "@/lib/data";
import { type BuildContext, type Builder, type ChartConfig, type DataTable } from "@/lib/builders/shared";
import { timeChart } from "@/lib/builders/time";
import { crosshair } from "@/lib/live/crosshair";
import { cited, sourceLine } from "@/lib/real-data";
import { STOCK, type StockSlug } from "@/lib/real-data/stock";
import { DAILY, FIRST_DAY, SIMULATED, WEEKS, type Bar } from "@/lib/builders/stock-data";

/*
 * Helpers the market demos share. They follow the stock demos (`lib/builders/stock.ts`): the same weekly candles of the
 * US dollar in yen, time axis, crossline and crosshair, and the same way of printing each calculation in the Code tab.
 */

export type { Bar } from "@/lib/builders/stock-data";
export type Series = (number | null)[];
type Columns = Record<string, Series>;

export const round = (v: number) => Number(v.toFixed(2));

/** Simulated prices: Shuffle scales the whole history, so every indicator is worked out again from new prices. */
function bars(seed: number): Bar[] {
  if (!seed) return DAILY;
  const rand = rng(seed + 101);
  const k = 0.85 + rand() * 0.3;
  const kv = 0.8 + rand() * 0.4;
  return DAILY.map(([date, o, h, l, c, v]) => [date, round(o * k), round(h * k), round(l * k), round(c * k), Math.round(v * kv)]);
}

export const field = (b: Bar[], k: number) => b.map((row) => Number(row[k]));

const PRICES_CODE = [
  "const close = data.map((row) => Number(row[4]));",
  "const high = data.map((row) => Number(row[2]));",
  "const low = data.map((row) => Number(row[3]));",
].join("\n");

/** Weekly candles, one bar a week. */
export const WEEK_AXIS = { binning: { year: [], month: [], week: [1], day: [], hour: [], minute: [], second: [] } };

/** The time axis of simulated daily prices: April to October, weekends clipped, one bar a day (tested on 4.3.0). */

export const DAILY_AXIS = {
  showclippingcue: "0",
  binning: { year: [], month: [], week: [], day: [1], hour: [], minute: [], second: [] },
  clip: [{ from: "2026-04-11", to: "2026-04-12", format: "%Y-%m-%d", repeat: { unit: "day", multiplier: 7 } }],
};

export const DATE = { name: "Date", type: "date", format: "%Y-%m-%d" };
const OHLC = ["Open", "High", "Low", "Close"];
export const CANDLES = { type: "candlestick", name: "Price", value: { open: "Open", high: "High", low: "Low", close: "Close" } };
export const lineIn = (value: string) => ({ type: "line", value });
export const columnIn = (value: string) => ({ type: "column", value });
/** A level drawn as a dashed line with its own legend entry, which names the level without hovering. */
export const levelIn = (value: string) => ({ type: "line", value, style: { line: { "stroke-dasharray": "5,4", "stroke-width": 1.5 } } });

/** A datamarker on one column at one day: a pin with a letter, and the text its tooltip shows. */
export const pin = (value: string, time: string, identifier: string, tooltext: string, type = "pin") => ({ value, time, timeformat: "%Y-%m-%d", type, identifier, tooltext });

/**
 * FusionTime's crossline as a dotted vertical line with the date tagged on the time axis. Its horizontal line only
 * appears on a data point, so it is hidden: the site draws one that follows the pointer (`lib/live/crosshair`).
 */
const crossline = (ctx: BuildContext) => ({
  style: {
    line: { stroke: ctx.ink.subtext, "stroke-width": 1, "stroke-dasharray": "4,3" },
    tag: { fill: ctx.mode === "dark" ? "#2A2F42" : "#3A3F55" },
    label: { fill: "#FFFFFF" },
    "horizontal-line": { "stroke-opacity": 0 },
    "horizontal-tag": { "fill-opacity": 0 },
    "horizontal-label": { "fill-opacity": 0 },
  },
});

/**
 * The dataSource every market FusionTime demo starts from: theme, an empty caption and no custom range selector.
 * Under the nova theme FusionTime takes plot colours only from `paletteColors`, one for each plot except the candles.
 */
export const stockSource = (ctx: BuildContext, colors: string[], chartExtra: Record<string, unknown>, rest: Record<string, unknown>) => ({
  chart: { ...timeChart(ctx.mode), ...(colors.length ? { paletteColors: colors.join(",") } : {}), ...chartExtra },
  caption: { text: "" },
  crossline: crossline(ctx),
  extensions: { customrangeselector: { enabled: "0" } },
  ...rest,
});

/** Axis minimum a little under the lowest value shown, so a band never pulls the axis down to zero. */
export const floorOf = (...lists: Series[]) => Math.floor(Math.min(...lists.flat().filter((v): v is number => v !== null)) * 0.98);

/** A real demo's title and source line, for a FusionTime chart. */
export const realHeading = (ctx: BuildContext) => {
  const set = STOCK[ctx.meta.slug as StockSlug];
  return { caption: { text: set.copy.caption }, subcaption: { text: sourceLine(set.copy) }, tooltip: { outputtimeformat: { week: "Week of %d %b %Y" } } };
};

interface DailyDemo {
  /** Names of the added columns, in the order of the schema, each with the variable the code fills. */
  columns: [string, string][];
  /** The added columns, worked out over the whole history; `start` is the first bar shown. */
  compute: (b: Bar[], start: number) => Columns;
  /**
   * Draw simulated daily prices, with the reason no open source can stand in and the title to show. Every other demo
   * draws the weekly candles of the US dollar in yen, from its real data's first week on.
   */
  simulated?: { why: keyof typeof SIMULATED; caption: string };
  /** The JavaScript that works them out from `data`, after `start`, `close`, `high` and `low` are set. */
  code: string | ((ctx: BuildContext) => string);
  /** Print volume with the prices: for demos that use it. */
  volume?: boolean;
  dataSource: (ctx: BuildContext, shown: Bar[], cols: Columns) => Record<string, unknown>;
  /** Parts of the dataSource the code also works out, printed as the variables that hold them. */
  fields?: (source: Record<string, unknown>) => Record<string, string>;
  summary: (shown: Bar[], cols: Columns) => DataTable;
}

/** Prints a dataSource value as code, with the parts the code works out swapped for the variables that hold them. */
export const codeWith = (value: unknown, names: Record<string, string>) => {
  let out = JSON.stringify(value, (key, v) => (key in names ? `@${key}` : v), 2).replace(/\n/g, "\n  ");
  for (const [key, name] of Object.entries(names)) out = out.replace(`"@${key}"`, name);
  return out;
};

/** A FusionTime demo on weekly or simulated daily prices: the bars from its first day on, plus calculated columns, with the code that makes them. */
export const daily =
  (demo: DailyDemo): Builder =>
  (ctx) => {
    const sim = demo.simulated;
    const set = sim ? undefined : STOCK[ctx.meta.slug as StockSlug];
    const all = sim ? bars(ctx.d.seed) : WEEKS;
    const first = set ? set.data.first : FIRST_DAY;
    const start = all.findIndex((row) => row[0] === first);
    const cols = demo.compute(all, start);
    const width = demo.volume ? 6 : 5;
    const names = demo.columns.map(([name]) => name);
    const shown = all.slice(start);
    const shownCols = Object.fromEntries(Object.entries(cols).map(([k, list]) => [k, list.slice(start)]));
    const dataSource = {
      ...demo.dataSource(ctx, shown, shownCols),
      ...(sim ? { caption: { text: sim.caption }, subcaption: { text: SIMULATED[sim.why] } } : realHeading(ctx)),
    };
    const config: ChartConfig = {
      type: ctx.meta.type,
      dataSource,
      timeseries: {
        schema: [DATE, ...OHLC.map((name) => ({ name, type: "number" })), ...(demo.volume ? [{ name: "Volume", type: "number" }] : []), ...names.map((name) => ({ name, type: "number" }))],
        rows: shown.map((row, i) => [...row.slice(0, width), ...demo.columns.map(([, v]) => shownCols[v][i])]),
      },
      code: {
        before: "",
        rows: all.map((row) => row.slice(0, width)),
        after: [
          `const start = data.findIndex((row) => row[0] === "${first}");`,
          PRICES_CODE,
          typeof demo.code === "string" ? demo.code : demo.code(ctx),
          demo.columns.length
            ? `const table = data.slice(start).map((row, i) => [...row.slice(0, ${width}), ${demo.columns.map(([, v]) => `${v}[start + i]`).join(", ")}]);`
            : "const table = data.slice(start);",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", ...demo.fields?.(dataSource) },
      },
    };
    return { config, table: demo.summary(shown, shownCols), ...(set ? cited(set) : {}) };
  };

export const fixed = (v: number | null) => (v === null ? "" : Number(v).toFixed(2));
export const firstRows = <T,>(list: T[]) => list.slice(0, 8);

/** Every FusionTime chart gets a crosshair that follows the pointer. */
export const withCrosshair =
  (build: Builder): Builder =>
  (ctx) => {
    const demo = build(ctx);
    return demo.config.type === "timeseries" ? { ...demo, config: { ...demo.config, live: crosshair(ctx) } } : demo;
  };

/** Rows as a JavaScript array literal, a few to a line, the way the Code tab prints data. */
export function rowsCode(rows: unknown[][], perLine = 2): string {
  const lines: string[] = [];
  for (let i = 0; i < rows.length; i += perLine) lines.push(`  ${rows.slice(i, i + perLine).map((r) => JSON.stringify(r)).join(", ")},`);
  return `[\n${lines.join("\n")}\n]`;
}
