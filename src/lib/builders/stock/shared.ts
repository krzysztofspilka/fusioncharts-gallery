import { rng } from "@/lib/data";
import { mix, surface, type BuildContext, type Builder, type ChartConfig, type DataTable } from "@/lib/builders/shared";
import { timeChart } from "@/lib/builders/time";
import { cited } from "@/lib/real-data";
import { STOCK, type StockSlug } from "@/lib/real-data/stock";
import { DAILY, FIRST_DAY, SIMULATED, WEEKS, fxDays, type Bar } from "@/lib/builders/stock-data";

/* What every stock demo shares, and `daily`, which turns an indicator into a FusionTime demo with the code that prints it. */

export type Series = (number | null)[];
type Columns = Record<string, Series>;

/** A demo's real data: its title, source line, note and sources. */
export const realSet = (ctx: BuildContext) => STOCK[ctx.meta.slug as StockSlug];

/** A FusionTime chart's title. Its source line, or why its data is simulated, sits under the chart. */
export const heading = (caption: string) => ({ caption: { text: caption } });
/** Tooltips and the crossline name a weekly candle by its week. */
const WEEK_TIP = { tooltip: { outputtimeformat: { week: "Week of %d %b %Y" } } };
export const realHeading = (ctx: BuildContext) => ({ ...heading(realSet(ctx).copy.caption), ...WEEK_TIP });

export const round = (v: number) => Number(v.toFixed(2));
export const tail = (list: number[], i: number, n: number) => list.slice(Math.max(0, i - n + 1), i + 1);

/** Simulated prices: Shuffle scales the whole history, so every indicator is worked out again from new prices. */
export function simBars(seed: number): Bar[] {
  if (!seed) return DAILY;
  const rand = rng(seed + 101);
  const k = 0.85 + rand() * 0.3;
  const kv = 0.8 + rand() * 0.4;
  return DAILY.map(([date, o, h, l, c, v]) => [date, round(o * k), round(h * k), round(l * k), round(c * k), Math.round(v * kv)]);
}

/** Small day-to-day changes, for series where a constant factor would not change the picture (percentages). */
export const jiggle = (seed: number, list: number[], amount = 0.01) => {
  if (!seed) return list;
  const rand = rng(seed + 211);
  return list.map((v) => round(v * (1 + (rand() - 0.5) * 2 * amount)));
};

export const field = (b: Bar[], k: number) => b.map((row) => Number(row[k]));

const PRICES_CODE = [
  "const close = data.map((row) => Number(row[4]));",
  "const high = data.map((row) => Number(row[2]));",
  "const low = data.map((row) => Number(row[3]));",
].join("\n");

/** Weekly candles, one bar a week. */
export const WEEK_AXIS = { binning: { year: [], month: [], week: [1], day: [], hour: [], minute: [], second: [] } };

/** The time axis of the simulated daily demos: April to October, weekends clipped, one bar a day (tested on 4.3.0). */
export const SIM_AXIS = {
  showclippingcue: "0",
  binning: { year: [], month: [], week: [], day: [1], hour: [], minute: [], second: [] },
  clip: [{ from: "2026-04-11", to: "2026-04-12", format: "%Y-%m-%d", repeat: { unit: "day", multiplier: 7 } }],
};

export const DATE = { name: "Date", type: "date", format: "%Y-%m-%d" };
export const OHLC = ["Open", "High", "Low", "Close"];
export const CANDLES = { type: "candlestick", name: "Price", value: { open: "Open", high: "High", low: "Low", close: "Close" } };
export const lineIn = (value: string) => ({ type: "line", value });
export const columnIn = (value: string) => ({ type: "column", value });
export const bandIn = (name: string, high: string, low: string) => ({ type: "area-range", name, value: { high, low }, style: { area: { "fill-opacity": 0.15 } } });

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
 * The dataSource every stock FusionTime demo starts from: theme, an empty caption and no custom range selector.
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

/** A FusionTime datamarker: a pin (or flag) on one column on one day, with the text its tooltip shows. */
export interface Marker {
  value: string;
  time: string;
  timeformat: string;
  type: string;
  identifier: string;
  tooltext: string;
}

export const mark = (value: string, row: Bar, identifier: string, tooltext: string, type = "pin"): Marker => ({ value, time: row[0], timeformat: "%Y-%m-%d", type, identifier, tooltext });

/** "5 May" for a `2026-05-05` row, as the printed code writes it (`days`). */
export const dayText = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const dayOf = (row: Bar) => dayText(row[0]);
export const DAYS_CODE = 'const days = data.map((row) => new Date(`${row[0]}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }));';
/** "the week of 6 Jan 2025" for a weekly candle, as the printed code writes it (`weeks`). */
export const weekText = (date: string) => `the week of ${new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`;
export const weekOf = (row: Bar) => weekText(row[0]);
export const WEEKS_CODE = 'const weeks = data.map((row) => `the week of ${new Date(`${row[0]}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`);';

/**
 * Turning points of a list: days whose value is beyond the five days either side (`side` 1 for highs, -1 for lows),
 * from the first day shown on.
 */
export const turns = (list: number[], side: number, start: number) =>
  list.flatMap((v, i) => (i >= start && i + 5 < list.length && [1, 2, 3, 4, 5].every((k) => side * v > side * list[i - k] && side * v >= side * list[i + k]) ? [i] : []));

interface DailyDemo {
  /** Names of the added columns, in the order of the schema, each with the variable the code fills. */
  columns: [string, string][];
  /** The added columns, worked out over the whole history; `start` is the first bar shown. */
  compute: (b: Bar[], start: number) => Columns;
  /** The JavaScript that works them out from `data`, after `start`, `close`, `high` and `low` are set. */
  code: string;
  /** Print volume with the prices: for demos that use it. */
  volume?: boolean;
  /**
   * Draw simulated daily prices, with the reason no open source can stand in and the title to show. Every other demo
   * draws the weekly candles of the US dollar in yen, from its real data's first week on.
   */
  simulated?: { why: keyof typeof SIMULATED; caption: string };
  /**
   * Datamarkers found over the whole history from the first day shown on, and the JavaScript that fills `markers` the
   * same way (it runs after `code`); the chart gets them as `datamarker`.
   */
  markers?: { find: (b: Bar[], cols: Columns, start: number) => Marker[]; code: string };
  dataSource: (ctx: BuildContext, shown: Bar[], cols: Columns) => Record<string, unknown>;
  /** Parts of the dataSource the code also works out, printed as the variables that hold them. */
  fields?: (source: Record<string, unknown>) => Record<string, string>;
  summary: (shown: Bar[], cols: Columns) => DataTable;
}

/** A FusionTime demo on daily or weekly prices: the bars from its first day on, plus calculated columns, with the code that makes them. */
export const daily =
  (demo: DailyDemo): Builder =>
  (ctx) => {
    const sim = demo.simulated;
    const set = sim ? undefined : realSet(ctx);
    const all = sim ? simBars(ctx.d.seed) : WEEKS;
    const first = set ? set.data.first : FIRST_DAY;
    const start = all.findIndex((row) => row[0] === first);
    const cols = demo.compute(all, start);
    const width = demo.volume ? 6 : 5;
    const names = demo.columns.map(([name]) => name);
    const shown = all.slice(start);
    const shownCols = Object.fromEntries(Object.entries(cols).map(([k, list]) => [k, list.slice(start)]));
    const markers = demo.markers?.find(all, cols, start);
    const dataSource = {
      ...demo.dataSource(ctx, shown, shownCols),
      ...(sim ? heading(sim.caption) : realHeading(ctx)),
      ...(markers ? { datamarker: markers } : {}),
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
          demo.code,
          ...(demo.markers ? [demo.markers.code] : []),
          demo.columns.length
            ? `const table = data.slice(start).map((row, i) => [...row.slice(0, ${width}), ${demo.columns.map(([, v]) => `${v}[start + i]`).join(", ")}]);`
            : "const table = data.slice(start);",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", ...(markers ? { datamarker: "markers" } : {}), ...demo.fields?.(dataSource) },
      },
    };
    return { config, table: demo.summary(shown, shownCols), ...(set ? cited(set) : {}), ...(sim ? { source: SIMULATED[sim.why] } : {}) };
  };

export const priceCells = (row: Bar) => [String(row[0]), ...row.slice(1, 5).map((v) => Number(v).toFixed(2))];
export const firstRows = <T,>(list: T[]) => list.slice(0, 8);

/** Diverging colours for changes: loss, a neutral middle that is dark on the dark page, gain. */
export const diverging = (ctx: BuildContext) => ({
  low: ctx.mode === "dark" ? mix(surface(ctx.mode), ctx.tone.loss, 0.8) : ctx.tone.loss,
  middle: ctx.mode === "dark" ? mix(surface(ctx.mode), ctx.ink.subtext, 0.22) : "#E4E6EE",
  high: ctx.mode === "dark" ? mix(surface(ctx.mode), ctx.tone.gain, 0.8) : ctx.tone.gain,
});

/** The last non-zero entry of a list of -1, 0 and 1 before `i`, for crossings of lines that can touch. */
export const lastSide = (sides: number[], i: number) => sides.slice(0, i).reverse().find((x) => x !== 0);

/** One currency's daily rates from a demo's first day on. */
export const ratesFrom = (code: string, first: string) => fxDays(code).filter(([date]) => date >= first);
