import { rng } from "@/lib/data";
import { chart, mix, num, str, surface, table, type BuildContext, type Builder, type ChartConfig, type DataTable } from "@/lib/builders/shared";
import { timeChart } from "@/lib/builders/time";
import { crosshair } from "@/lib/live/crosshair";
import { cited, copyAttrs } from "@/lib/real-data";
import { BRENT_MONTHLY, DOLLAR_WEIGHTS, JPY_MONTH_ENDS } from "@/lib/real-data/markets-shared";
import { STOCK, type StockSlug } from "@/lib/real-data/stock";
import { BOOK, DAILY, DEPTH, FIRST_DAY, INTRADAY, SIMULATED, WEEKS, fxDays, simCaption, weekly as weeklyCandles, type Bar } from "@/lib/builders/stock-data";

/*
 * Stock and trading demos. Most draw the US dollar in Japanese yen as weekly candles built from the Federal Reserve's
 * daily rates; the few that need volume, intraday prices or an order book draw simulated data and say so. FusionCharts
 * draws indicators but does not calculate them, so each FusionTime demo pairs its calculation in TypeScript with the
 * same steps as the JavaScript the Code tab prints (`code`); a check in the test suite runs that JavaScript and
 * compares its rows with the chart's.
 */

type Series = (number | null)[];
type Columns = Record<string, Series>;

/** A demo's real data: its title, source line, note and sources. */
const realSet = (ctx: BuildContext) => STOCK[ctx.meta.slug as StockSlug];

/** A FusionTime chart's title. Its source line, or why its data is simulated, sits under the chart. */
const heading = (caption: string) => ({ caption: { text: caption } });
/** Tooltips and the crossline name a weekly candle by its week. */
const WEEK_TIP = { tooltip: { outputtimeformat: { week: "Week of %d %b %Y" } } };
const realHeading = (ctx: BuildContext) => ({ ...heading(realSet(ctx).copy.caption), ...WEEK_TIP });

const round = (v: number) => Number(v.toFixed(2));
const sum = (list: number[]) => list.reduce((a, v) => a + v, 0);
const tail = (list: number[], i: number, n: number) => list.slice(Math.max(0, i - n + 1), i + 1);

/** Simulated prices: Shuffle scales the whole history, so every indicator is worked out again from new prices. */
function simBars(seed: number): Bar[] {
  if (!seed) return DAILY;
  const rand = rng(seed + 101);
  const k = 0.85 + rand() * 0.3;
  const kv = 0.8 + rand() * 0.4;
  return DAILY.map(([date, o, h, l, c, v]) => [date, round(o * k), round(h * k), round(l * k), round(c * k), Math.round(v * kv)]);
}

/** Small day-to-day changes, for series where a constant factor would not change the picture (percentages). */
const jiggle = (seed: number, list: number[], amount = 0.01) => {
  if (!seed) return list;
  const rand = rng(seed + 211);
  return list.map((v) => round(v * (1 + (rand() - 0.5) * 2 * amount)));
};

const field = (b: Bar[], k: number) => b.map((row) => Number(row[k]));

/* Indicators: the TypeScript the chart runs, next to the JavaScript the Code tab prints. */

const PRICES_CODE = [
  "const close = data.map((row) => Number(row[4]));",
  "const high = data.map((row) => Number(row[2]));",
  "const low = data.map((row) => Number(row[3]));",
].join("\n");

function bollinger(close: number[]) {
  const windows = close.map((_, i) => tail(close, i, 20));
  const average = windows.map((w) => sum(w) / w.length);
  const spread = windows.map((w, i) => Math.sqrt(sum(w.map((v) => (v - average[i]) ** 2)) / w.length));
  return {
    bandUpper: average.map((a, i) => round(a + 2 * spread[i])),
    bandLower: average.map((a, i) => round(a - 2 * spread[i])),
    average: average.map(round),
  };
}
const BOLLINGER_CODE = [
  "const windows = close.map((_, i) => close.slice(Math.max(0, i - 19), i + 1));",
  "const mean = windows.map((w) => w.reduce((a, v) => a + v, 0) / w.length);",
  "const spread = windows.map((w, i) => Math.sqrt(w.reduce((a, v) => a + (v - mean[i]) ** 2, 0) / w.length));",
  "const bandUpper = mean.map((m, i) => Number((m + 2 * spread[i]).toFixed(2)));",
  "const bandLower = mean.map((m, i) => Number((m - 2 * spread[i]).toFixed(2)));",
  "const average = mean.map((m) => Number(m.toFixed(2)));",
].join("\n");

function rsi(close: number[]) {
  let gain = 0;
  let loss = 0;
  return close.map((c, i) => {
    const change = i ? c - close[i - 1] : 0;
    gain = (gain * 13 + Math.max(change, 0)) / 14;
    loss = (loss * 13 + Math.max(-change, 0)) / 14;
    return round(loss ? 100 - 100 / (1 + gain / loss) : 100);
  });
}
const RSI_CODE = [
  "let gain = 0;",
  "let loss = 0;",
  "const rsi = close.map((c, i) => {",
  "  const change = i ? c - close[i - 1] : 0;",
  "  gain = (gain * 13 + Math.max(change, 0)) / 14;",
  "  loss = (loss * 13 + Math.max(-change, 0)) / 14;",
  "  return Number((loss ? 100 - 100 / (1 + gain / loss) : 100).toFixed(2));",
  "});",
].join("\n");

function macd(close: number[]) {
  let fast = close[0];
  let slow = close[0];
  const line = close.map((c) => {
    fast = c * (2 / 13) + fast * (11 / 13);
    slow = c * (2 / 27) + slow * (25 / 27);
    return fast - slow;
  });
  let now = line[0];
  const signal = line.map((m) => (now = m * 0.2 + now * 0.8));
  return { histogram: line.map((m, i) => round(m - signal[i])), macd: line.map(round), signal: signal.map(round) };
}
const MACD_CODE = [
  "let fast = close[0];",
  "let slow = close[0];",
  "const line = close.map((c) => {",
  "  fast = c * (2 / 13) + fast * (11 / 13);",
  "  slow = c * (2 / 27) + slow * (25 / 27);",
  "  return fast - slow;",
  "});",
  "let now = line[0];",
  "const smooth = line.map((m) => (now = m * 0.2 + now * 0.8));",
  "const histogram = line.map((m, i) => Number((m - smooth[i]).toFixed(2)));",
  "const macd = line.map((m) => Number(m.toFixed(2)));",
  "const signal = smooth.map((m) => Number(m.toFixed(2)));",
].join("\n");

/** Weekly candles, one bar a week. */
const WEEK_AXIS = { binning: { year: [], month: [], week: [1], day: [], hour: [], minute: [], second: [] } };

/** The time axis of the simulated daily demos: April to October, weekends clipped, one bar a day (tested on 4.3.0). */
const SIM_AXIS = {
  showclippingcue: "0",
  binning: { year: [], month: [], week: [], day: [1], hour: [], minute: [], second: [] },
  clip: [{ from: "2026-04-11", to: "2026-04-12", format: "%Y-%m-%d", repeat: { unit: "day", multiplier: 7 } }],
};

const DATE = { name: "Date", type: "date", format: "%Y-%m-%d" };
const OHLC = ["Open", "High", "Low", "Close"];
const CANDLES = { type: "candlestick", name: "Price", value: { open: "Open", high: "High", low: "Low", close: "Close" } };
const lineIn = (value: string) => ({ type: "line", value });
const columnIn = (value: string) => ({ type: "column", value });
const bandIn = (name: string, high: string, low: string) => ({ type: "area-range", name, value: { high, low }, style: { area: { "fill-opacity": 0.15 } } });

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
const stockSource = (ctx: BuildContext, colors: string[], chartExtra: Record<string, unknown>, rest: Record<string, unknown>) => ({
  chart: { ...timeChart(ctx.mode), ...(colors.length ? { paletteColors: colors.join(",") } : {}), ...chartExtra },
  caption: { text: "" },
  crossline: crossline(ctx),
  extensions: { customrangeselector: { enabled: "0" } },
  ...rest,
});

/** Axis minimum a little under the lowest value shown, so a band never pulls the axis down to zero. */
const floorOf = (...lists: Series[]) => Math.floor(Math.min(...lists.flat().filter((v): v is number => v !== null)) * 0.98);

/** A FusionTime datamarker: a pin (or flag) on one column on one day, with the text its tooltip shows. */
interface Marker {
  value: string;
  time: string;
  timeformat: string;
  type: string;
  identifier: string;
  tooltext: string;
}

const mark = (value: string, row: Bar, identifier: string, tooltext: string, type = "pin"): Marker => ({ value, time: row[0], timeformat: "%Y-%m-%d", type, identifier, tooltext });

/** "5 May" for a `2026-05-05` row, as the printed code writes it (`days`). */
const dayText = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const dayOf = (row: Bar) => dayText(row[0]);
const DAYS_CODE = 'const days = data.map((row) => new Date(`${row[0]}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }));';
/** "the week of 6 Jan 2025" for a weekly candle, as the printed code writes it (`weeks`). */
const weekText = (date: string) => `the week of ${new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`;
const weekOf = (row: Bar) => weekText(row[0]);
const WEEKS_CODE = 'const weeks = data.map((row) => `the week of ${new Date(`${row[0]}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`);';

/**
 * Turning points of a list: days whose value is beyond the five days either side (`side` 1 for highs, -1 for lows),
 * from the first day shown on.
 */
const turns = (list: number[], side: number, start: number) =>
  list.flatMap((v, i) => (i >= start && i + 5 < list.length && [1, 2, 3, 4, 5].every((k) => side * v > side * list[i - k] && side * v >= side * list[i + k]) ? [i] : []));

/**
 * Divergence between price and an oscillator at the price's turning points: a higher high in price with a lower high
 * in the oscillator (bearish), or a lower low with a higher low (bullish). Markers sit on the oscillator's column.
 */
function divergences(b: Bar[], osc: Series, column: string, name: string, start: number): Marker[] {
  const close = field(b, 4);
  return [1, -1].flatMap((side) => {
    const at = turns(close, side, start);
    return at.slice(1).flatMap((day, k) => {
      const before = at[k];
      if (side * close[day] <= side * close[before] || side * Number(osc[day]) >= side * Number(osc[before])) return [];
      const text = side > 0 ? `Bearish divergence: the rate made a higher high than in ${weekOf(b[before])}, ${name} a lower one` : `Bullish divergence: the rate made a lower low than in ${weekOf(b[before])}, ${name} a higher one`;
      return [mark(column, b[day], "D", text)];
    });
  });
}
const divergenceCode = (osc: string, column: string, name: string) =>
  [
    WEEKS_CODE,
    "const markers = [1, -1].flatMap((side) => {",
    "  const at = close.flatMap((v, i) => (i >= start && i + 5 < close.length && [1, 2, 3, 4, 5].every((k) => side * v > side * close[i - k] && side * v >= side * close[i + k]) ? [i] : []));",
    "  return at.slice(1).flatMap((day, k) => {",
    "    const before = at[k];",
    `    if (side * close[day] <= side * close[before] || side * ${osc}[day] >= side * ${osc}[before]) return [];`,
    "    const text = side > 0",
    `      ? \`Bearish divergence: the rate made a higher high than in \${weeks[before]}, ${name} a lower one\``,
    `      : \`Bullish divergence: the rate made a lower low than in \${weeks[before]}, ${name} a higher one\`;`,
    `    return [{ value: "${column}", time: data[day][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "D", tooltext: text }];`,
    "  });",
    "});",
  ].join("\n");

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
const daily =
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

const priceCells = (row: Bar) => [String(row[0]), ...row.slice(1, 5).map((v) => Number(v).toFixed(2))];
const firstRows = <T,>(list: T[]) => list.slice(0, 8);

/* High priority */

/** The 30 to 70 (or 20 to 80) band of an oscillator: a light neutral fill, so the normal range does not read as a warning. */
const normalZone = (ctx: BuildContext, low: number, high: number) => ({
  label: `Normal range, ${low} to ${high}`,
  valuemin: low,
  valuemax: high,
  style: { marker: { fill: ctx.palette[1], "fill-opacity": 0.08, stroke: ctx.palette[1], "stroke-opacity": 0.3 } },
});

/** Volume split by the day's candle, so up-day and down-day volume take the candle colours (`volume` is set first). */
const VOLUME_SPLIT_CODE = [
  "const upVolume = volume.map((v, i) => (close[i] >= Number(data[i][1]) ? v : null));",
  "const downVolume = volume.map((v, i) => (close[i] >= Number(data[i][1]) ? null : v));",
].join("\n");
const volumeSplit = (b: Bar[]) => {
  const [open, close, volume] = [1, 4, 5].map((k) => field(b, k));
  return { upVolume: volume.map((v, i) => (close[i] >= open[i] ? v : null)), downVolume: volume.map((v, i) => (close[i] >= open[i] ? null : v)) };
};

const bollingerBands = daily({
  columns: [
    ["Upper", "bandUpper"],
    ["Lower", "bandLower"],
    ["Average", "average"],
  ],
  compute: (b) => bollinger(field(b, 4)),
  code: BOLLINGER_CODE,
  markers: {
    // The narrowest band shown (the squeeze), with the first close outside the bands after it (the breakout).
    find: (b, c, start) => {
      const close = field(b, 4);
      const width = c.bandUpper.map((u, i) => (Number(u) - Number(c.bandLower[i])) / Number(c.average[i]));
      const squeeze = width.reduce((best, w, i) => (i >= start && w < width[best] ? i : best), start);
      const breakout = close.findIndex((v, i) => i > squeeze && (v > Number(c.bandUpper[i]) || v < Number(c.bandLower[i])));
      const after = breakout < 0 ? "" : ` The first close outside them comes in ${weekOf(b[breakout])}, ${close[breakout] > Number(c.bandUpper[breakout]) ? "above the upper" : "below the lower"} band.`;
      return [mark("Average", b[squeeze], "S", `Squeeze: the bands are at their narrowest, ${(width[squeeze] * 100).toFixed(1)}% of the price apart.${after}`)];
    },
    code: [
      WEEKS_CODE,
      "const width = bandUpper.map((u, i) => (u - bandLower[i]) / average[i]);",
      "const squeeze = width.reduce((best, w, i) => (i >= start && w < width[best] ? i : best), start);",
      "const breakout = close.findIndex((v, i) => i > squeeze && (v > bandUpper[i] || v < bandLower[i]));",
      'const after = breakout < 0 ? "" : ` The first close outside them comes in ${weeks[breakout]}, ${close[breakout] > bandUpper[breakout] ? "above the upper" : "below the lower"} band.`;',
      "const markers = [",
      '  { value: "Average", time: data[squeeze][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "S", tooltext: `Squeeze: the bands are at their narrowest, ${(width[squeeze] * 100).toFixed(1)}% of the price apart.${after}` },',
      "];",
    ].join("\n"),
  },
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.palette[1], ctx.palette[2]], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        {
          title: "Yen per dollar",
          format: { prefix: "¥" },
          min: floorOf(c.bandLower, shown.map((r) => r[3])),
          plot: [bandIn("Bollinger Bands", "Upper", "Lower"), CANDLES, lineIn("Average")],
        },
      ],
    }),
  summary: (shown, c) =>
    table(
      `Weekly candles with the 20-week average and the bands two standard deviations either side (first 8 of ${shown.length} weeks).`,
      ["Week of", ...OHLC, "Average", "Upper", "Lower"],
      firstRows(shown).map((row, i) => [...priceCells(row), ...[c.average[i], c.bandUpper[i], c.bandLower[i]].map((v) => Number(v).toFixed(2))]),
    ),
});

const rsiChart = daily({
  columns: [["RSI", "rsi"]],
  compute: (b) => ({ rsi: rsi(field(b, 4)) }),
  code: RSI_CODE,
  markers: { find: (b, c, start) => divergences(b, c.rsi, "RSI", "RSI", start), code: divergenceCode("rsi", "RSI", "RSI") },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [ctx.palette[1]], { multiCanvas: true, canvasHeightProportion: "5:2" }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "RSI", min: 0, max: 100, plot: [lineIn("RSI")], referencezone: [normalZone(ctx, 30, 70)] },
      ],
    }),
  summary: (shown, c) =>
    table(`Weekly close and the 14-week RSI (first 8 of ${shown.length} weeks).`, ["Week of", "Close", "RSI"], firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), Number(c.rsi[i]).toFixed(2)])),
});

/** The MACD histogram in four parts, as trading screens colour it: above or below zero, growing or fading. */
const HISTOGRAM_PARTS: [string, string, boolean, boolean][] = [
  ["Growing above zero", "growingAbove", true, true],
  ["Fading above zero", "fadingAbove", true, false],
  ["Growing below zero", "growingBelow", false, true],
  ["Fading below zero", "fadingBelow", false, false],
];
const histogramParts = (histogram: Series) =>
  Object.fromEntries(
    HISTOGRAM_PARTS.map(([, key, above, growing]) => [
      key,
      histogram.map((h, i) => {
        const v = Number(h);
        const prev = Number(histogram[i - 1]);
        return v >= 0 === above && (i > 0 && (above ? v >= prev : v <= prev)) === growing ? v : null;
      }),
    ]),
  );
const HISTOGRAM_PARTS_CODE = [
  `const [${HISTOGRAM_PARTS.map(([, key]) => key).join(", ")}] = ${JSON.stringify(HISTOGRAM_PARTS.map(([, , above, growing]) => [above, growing]))}.map(([above, growing]) =>`,
  "  histogram.map((h, i) => (h >= 0 === above && (i > 0 && (above ? h >= histogram[i - 1] : h <= histogram[i - 1])) === growing ? h : null)),",
  ");",
].join("\n");
const histogramColors = (ctx: BuildContext) => [ctx.tone.gain, mix(surface(ctx.mode), ctx.tone.gain, 0.45), ctx.tone.loss, mix(surface(ctx.mode), ctx.tone.loss, 0.45)];

const macdChart = daily({
  columns: [...HISTOGRAM_PARTS.map(([name, key]): [string, string] => [name, key]), ["MACD", "macd"], ["Signal", "signal"]],
  compute: (b) => {
    const m = macd(field(b, 4));
    return { ...m, ...histogramParts(m.histogram) };
  },
  code: [MACD_CODE, HISTOGRAM_PARTS_CODE].join("\n"),
  markers: {
    // Crossings of the signal line (B and S) and of zero (Z), on the MACD line.
    find: (b, c, start) =>
      b.flatMap((row, i) => {
        if (i <= start) return [];
        const [m, s, pm, ps] = [c.macd[i], c.signal[i], c.macd[i - 1], c.signal[i - 1]].map(Number);
        const above = m >= s;
        return [
          ...(above !== pm >= ps ? [mark("MACD", row, above ? "B" : "S", `MACD crosses ${above ? "above" : "below"} the signal line`)] : []),
          ...(m >= 0 !== pm >= 0 ? [mark("MACD", row, "Z", `MACD crosses ${m >= 0 ? "above" : "below"} zero`)] : []),
        ];
      }),
    code: [
      "const markers = data.flatMap((row, i) => {",
      "  if (i <= start) return [];",
      "  const above = macd[i] >= signal[i];",
      "  return [",
      '    ...(above !== macd[i - 1] >= signal[i - 1] ? [{ value: "MACD", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: above ? "B" : "S", tooltext: `MACD crosses ${above ? "above" : "below"} the signal line` }] : []),',
      '    ...(macd[i] >= 0 !== macd[i - 1] >= 0 ? [{ value: "MACD", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "Z", tooltext: `MACD crosses ${macd[i] >= 0 ? "above" : "below"} zero` }] : []),',
      "  ];",
      "});",
    ].join("\n"),
  },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [...histogramColors(ctx), ctx.palette[3], ctx.palette[2]], { multiCanvas: true, canvasHeightProportion: "5:2" }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "MACD", plot: [...HISTOGRAM_PARTS.map(([name]) => columnIn(name)), lineIn("MACD"), lineIn("Signal")], referenceline: [{ label: "Zero", value: 0 }] },
      ],
    }),
  summary: (shown, c) =>
    table(
      `Weekly close with MACD (12 and 26 weeks), its 9-week signal line and the gap between them (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "MACD", "Signal", "Histogram"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), ...[c.macd[i], c.signal[i], c.histogram[i]].map((v) => Number(v).toFixed(2))]),
    ),
});

const dashboard = daily({
  columns: [
    ["RSI", "rsi"],
    ["Histogram above zero", "histogramUp"],
    ["Histogram below zero", "histogramDown"],
    ["MACD", "macd"],
    ["Signal", "signal"],
    ["Upper", "bandUpper"],
    ["Lower", "bandLower"],
    ["Average", "average"],
  ],
  compute: (b) => {
    const close = field(b, 4);
    const m = macd(close);
    return {
      rsi: rsi(close),
      ...m,
      histogramUp: m.histogram.map((h) => (h >= 0 ? h : null)),
      histogramDown: m.histogram.map((h) => (h >= 0 ? null : h)),
      ...bollinger(close),
    };
  },
  code: [
    BOLLINGER_CODE,
    RSI_CODE,
    MACD_CODE,
    "const histogramUp = histogram.map((h) => (h >= 0 ? h : null));",
    "const histogramDown = histogram.map((h) => (h >= 0 ? null : h));",
  ].join("\n"),
  dataSource: (ctx, shown, c) =>
    stockSource(
      ctx,
      [ctx.palette[1], ctx.palette[2], ctx.palette[8], ctx.tone.gain, ctx.tone.loss, ctx.palette[3], ctx.palette[2]],
      { multiCanvas: true, canvasHeightProportion: "3:1:1" },
      {
        xAxis: WEEK_AXIS,
        yAxis: [
          { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.bandLower, shown.map((r) => r[3])), plot: [bandIn("Bands", "Upper", "Lower"), CANDLES, lineIn("Average")] },
          { title: "RSI", min: 0, max: 100, plot: [lineIn("RSI")], referencezone: [normalZone(ctx, 30, 70)] },
          { title: "MACD", plot: [columnIn("Histogram above zero"), columnIn("Histogram below zero"), lineIn("MACD"), lineIn("Signal")] },
        ],
      },
    ),
  summary: (shown, c) =>
    table(
      `Weekly candles with the bands, RSI and MACD (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "Average", "RSI", "MACD"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), Number(c.average[i]).toFixed(2), Number(c.rsi[i]).toFixed(2), Number(c.macd[i]).toFixed(2)]),
    ),
});

const MONEY_FLOW_CODE = [
  "const volume = data.map((row) => Number(row[5]));",
  "const flow = close.map((c, i) => (high[i] === low[i] ? 0 : (c - low[i] - (high[i] - c)) / (high[i] - low[i])) * volume[i]);",
  "let total = 0;",
  "const ad = flow.map((f) => Number(((total += f) / 1e6).toFixed(2)));",
  "const cmf = flow.map((_, i) => {",
  "  const from = Math.max(0, i - 19);",
  "  const moved = flow.slice(from, i + 1).reduce((a, f) => a + f, 0);",
  "  const traded = volume.slice(from, i + 1).reduce((a, v) => a + v, 0);",
  "  return Number((moved / traded).toFixed(3));",
  "});",
  "const buying = cmf.map((v) => Math.max(v, 0));",
  "const selling = cmf.map((v) => Math.min(v, 0));",
].join("\n");

/**
 * A full-height chart: daily price bars on top, then volume, the accumulation/distribution line and the 20-day Chaikin
 * money flow. Money flow is split at zero into two areas so buying and selling pressure get their own colours.
 */
const moneyFlow = daily({
  volume: true,
  simulated: { why: "volume", caption: "Simulated prices with their money flow" },
  columns: [
    ["Rising days", "upVolume"],
    ["Falling days", "downVolume"],
    ["A/D", "ad"],
    ["Buying", "buying"],
    ["Selling", "selling"],
  ],
  compute: (b) => {
    const [close, high, low, volume] = [4, 2, 3, 5].map((k) => field(b, k));
    const flow = close.map((c, i) => (high[i] === low[i] ? 0 : (c - low[i] - (high[i] - c)) / (high[i] - low[i])) * volume[i]);
    let total = 0;
    const ad = flow.map((f) => round((total += f) / 1e6));
    const cmf = flow.map((_, i) => {
      const from = Math.max(0, i - 19);
      return Number((sum(flow.slice(from, i + 1)) / sum(volume.slice(from, i + 1))).toFixed(3));
    });
    return { ...volumeSplit(b), ad, cmf, buying: cmf.map((v) => Math.max(v, 0)), selling: cmf.map((v) => Math.min(v, 0)) };
  },
  code: [MONEY_FLOW_CODE, VOLUME_SPLIT_CODE].join("\n"),
  markers: {
    // Money flow crossing zero for at least ten days (Z), and divergence from price at its turning points (D).
    find: (b, c, start) => {
      const close = field(b, 4);
      const cmf = c.cmf.map(Number);
      const column = (i: number) => (cmf[i] >= 0 ? "Buying" : "Selling");
      const crosses = cmf.flatMap((v, i) =>
        i > start && v >= 0 !== cmf[i - 1] >= 0 && cmf.slice(i, i + 10).every((x) => x >= 0 === v >= 0)
          ? [mark(column(i), b[i], "Z", `Money flow turns ${v >= 0 ? "positive: buyers lead" : "negative: sellers lead"}, and stays so for at least ten days`)]
          : [],
      );
      const diverging = [1, -1].flatMap((side) => {
        const at = turns(close, side, start);
        return at.slice(1).flatMap((day, k) => {
          const before = at[k];
          if (side * close[day] <= side * close[before] || side * cmf[day] >= side * cmf[before]) return [];
          const text = side > 0 ? `Bearish divergence: price made a higher high than on ${dayOf(b[before])}, money flow a lower one` : `Bullish divergence: price made a lower low than on ${dayOf(b[before])}, money flow a higher one`;
          return [mark(column(day), b[day], "D", text)];
        });
      });
      return [...crosses, ...diverging];
    },
    code: [
      DAYS_CODE,
      "const crosses = cmf.flatMap((v, i) =>",
      "  i > start && v >= 0 !== cmf[i - 1] >= 0 && cmf.slice(i, i + 10).every((x) => x >= 0 === v >= 0)",
      '    ? [{ value: v >= 0 ? "Buying" : "Selling", time: data[i][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "Z", tooltext: `Money flow turns ${v >= 0 ? "positive: buyers lead" : "negative: sellers lead"}, and stays so for at least ten days` }]',
      "    : [],",
      ");",
      "const diverging = [1, -1].flatMap((side) => {",
      "  const at = close.flatMap((v, i) => (i >= start && i + 5 < close.length && [1, 2, 3, 4, 5].every((k) => side * v > side * close[i - k] && side * v >= side * close[i + k]) ? [i] : []));",
      "  return at.slice(1).flatMap((day, k) => {",
      "    const before = at[k];",
      "    if (side * close[day] <= side * close[before] || side * cmf[day] >= side * cmf[before]) return [];",
      "    const text = side > 0",
      "      ? `Bearish divergence: price made a higher high than on ${days[before]}, money flow a lower one`",
      "      : `Bullish divergence: price made a lower low than on ${days[before]}, money flow a higher one`;",
      '    return [{ value: cmf[day] >= 0 ? "Buying" : "Selling", time: data[day][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "D", tooltext: text }];',
      "  });",
      "});",
      "const markers = [...crosses, ...diverging];",
    ].join("\n"),
  },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [ctx.tone.gain, ctx.tone.loss, ctx.palette[1], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "3:1:1:1" }, {
      xAxis: SIM_AXIS,
      yAxis: [
        { title: "Price", format: { prefix: "$" }, min: floorOf(shown.map((r) => r[3])), plot: { type: "ohlc", name: "Price", value: { open: "Open", high: "High", low: "Low", close: "Close" } } },
        { title: "Volume", plot: [columnIn("Rising days"), columnIn("Falling days")] },
        { title: "A/D (M)", plot: [lineIn("A/D")] },
        { title: "CMF", plot: [{ type: "area", name: "Buying", value: "Buying" }, { type: "area", name: "Selling", value: "Selling" }], referenceline: [{ label: "Zero", value: 0 }] },
      ],
    }),
  summary: (shown, c) =>
    table(
      "Simulated daily prices and volume with the accumulation/distribution line in millions and the 20-day money flow (first 8 of 130 days).",
      ["Date", "High", "Low", "Close", "Volume", "A/D (M)", "Money flow"],
      firstRows(shown).map((row, i) => [String(row[0]), ...row.slice(2, 5).map((v) => Number(v).toFixed(2)), num(Number(row[5])), Number(c.ad[i]).toFixed(2), Number(c.cmf[i]).toFixed(3)]),
    ),
});

/** The currencies compared, in the Fed's quote, and whether that quote is US dollars per unit. */
const COMPARED: [string, string, boolean][] = [
  ["Euro", "EUR", true],
  ["Yen", "JPY", false],
  ["Pound", "GBP", true],
  ["Swiss franc", "CHF", false],
  ["Yuan", "CNY", false],
];

/** Weekly closes of several currencies from a first day on, one row a week: the week's Monday, then each last rate. */
const weeklyCloses = (codes: string[], first: string) => {
  const lists = codes.map((code) => new Map(weeklyCandles(fxDays(code).filter(([date]) => date >= first)).map((w) => [w[0], w[4]])));
  return [...lists[0].keys()].map((week) => [week, ...lists.map((list) => list.get(week) ?? null)]);
};

/**
 * Each currency's value in US dollars at each week's close, as the change since the first close, in percent: the yen
 * rising means fewer yen to the dollar.
 */
const performance: Builder = (ctx) => {
  const set = realSet(ctx);
  const names = COMPARED.map(([name]) => name);
  const perUnit = COMPARED.map(([, , unit]) => unit);
  const printed = weeklyCloses(COMPARED.map(([, code]) => code), set.data.first);
  const first = printed[0];
  const change = printed.map((row) => [row[0], ...row.slice(1).map((r, j) => round(((perUnit[j] ? Number(r) / Number(first[j + 1]) : Number(first[j + 1]) / Number(r)) - 1) * 100))]);
  const last = change[change.length - 1];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [3, 2, 1, 4, 5].map((k) => ctx.palette[k]), {}, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [{ title: "Change in value since 2 Jan", format: { suffix: "%" }, plot: names.map((name) => lineIn(name)), referenceline: [{ label: "2 Jan 2026", value: 0 }] }],
      }),
      timeseries: { schema: [DATE, ...names.map((name) => ({ name, type: "number" }))], rows: change },
      code: {
        before: "",
        rows: printed,
        after: [
          `const perUnit = ${JSON.stringify(perUnit)};`,
          "const first = data[0];",
          "const table = data.map((row) => [row[0], ...row.slice(1).map((r, j) => Number((((perUnit[j] ? Number(r) / Number(first[j + 1]) : Number(first[j + 1]) / Number(r)) - 1) * 100).toFixed(2)))]);",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)" },
      },
    },
    table: table(
      `The Federal Reserve's noon rates at the first and last weekly close shown, and each currency's change in value against the dollar over ${printed.length} weeks.`,
      ["Currency", "Fed quote", "2 Jan 2026", `Week of ${printed[printed.length - 1][0]}`, "Change in value"],
      COMPARED.map(([name, code, unit], j) => [name, unit ? `US$ per ${code}` : `${code} per US$`, String(printed[0][j + 1]), String(printed[printed.length - 1][j + 1]), `${Number(last[j + 1]) > 0 ? "+" : ""}${Number(last[j + 1]).toFixed(2)}%`]),
    ),
    ...cited(set),
  };
};

/** The levels the rate turned at more than once: lines across the chart, so the legend names them. */
const LEVELS = { support: 143, resistance: 160 };

/**
 * Flags for the lowest and highest rate shown, and two levels drawn as lines. Pins mark where the rate first closes a
 * week above the resistance and where it first falls back below it.
 */
const eventsAndLevels: Builder = (ctx) => {
  const set = realSet(ctx);
  const shown = WEEKS.slice(WEEKS.findIndex((row) => row[0] === set.data.first)).map((row) => row.slice(0, 5));
  const rows = shown.map((row) => [...row, LEVELS.resistance, LEVELS.support]);
  const close = shown.map((row) => Number(row[4]));
  const lowest = shown.reduce((best, row, i) => (Number(row[3]) < Number(shown[best][3]) ? i : best), 0);
  const highest = shown.reduce((best, row, i) => (Number(row[2]) > Number(shown[best][2]) ? i : best), 0);
  const events: [string, string, string][] = [
    [String(shown[lowest][0]), "L", `The lowest noon rate shown, ¥${Number(shown[lowest][3]).toFixed(2)}, in ${weekText(String(shown[lowest][0]))}`],
    [String(shown[highest][0]), "H", `The highest noon rate shown, ¥${Number(shown[highest][2]).toFixed(2)}, in ${weekText(String(shown[highest][0]))}`],
  ];
  const breakout = close.findIndex((c) => c > LEVELS.resistance);
  const lost = close.findIndex((c, i) => breakout >= 0 && i > breakout && c < LEVELS.resistance);
  const flags = events.map(([time, identifier, tooltext]) => ({ value: "Close", time, timeformat: "%Y-%m-%d", type: "flag", identifier, tooltext }));
  const pins = [
    ...(breakout < 0 ? [] : [{ value: "Resistance", time: String(shown[breakout][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "↑", tooltext: "First weekly close above the resistance" }]),
    ...(lost < 0 ? [] : [{ value: "Resistance", time: String(shown[lost][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "↓", tooltext: "First weekly close back below the old resistance" }]),
  ];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.tone.loss, ctx.tone.gain], { multiCanvas: true }, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => Number(r[3]))), plot: [CANDLES, lineIn("Resistance"), lineIn("Support")] }],
        datamarker: [...flags, ...pins],
      }),
      timeseries: { schema: [DATE, ...[...OHLC, "Resistance", "Support"].map((name) => ({ name, type: "number" }))], rows },
      code: {
        before: "",
        rows: shown,
        after: [
          `const resistance = ${LEVELS.resistance};`,
          `const support = ${LEVELS.support};`,
          "const table = data.map((row) => [...row, resistance, support]);",
          "const close = data.map((row) => Number(row[4]));",
          "const breakout = close.findIndex((c) => c > resistance);",
          "const lost = close.findIndex((c, i) => breakout >= 0 && i > breakout && c < resistance);",
          `const flags = ${JSON.stringify(events)}.map(([time, identifier, tooltext]) => ({ value: "Close", time, timeformat: "%Y-%m-%d", type: "flag", identifier, tooltext }));`,
          "const markers = [",
          "  ...flags,",
          '  ...(breakout < 0 ? [] : [{ value: "Resistance", time: String(data[breakout][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "↑", tooltext: "First weekly close above the resistance" }]),',
          '  ...(lost < 0 ? [] : [{ value: "Resistance", time: String(data[lost][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "↓", tooltext: "First weekly close back below the old resistance" }]),',
          "];",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", datamarker: "markers" },
      },
    },
    table: table(
      "The highs, lows and levels marked on the chart.",
      ["Marker", "Week of", "Note"],
      [
        ...events.map(([time, id, text]) => [`Flag ${id}`, time, text]),
        ...pins.map((p) => [`Pin ${p.identifier}`, p.time, p.tooltext]),
        ["Line", "", `Resistance at ¥${LEVELS.resistance}`],
        ["Line", "", `Support at ¥${LEVELS.support}`],
      ],
    ),
    ...cited(set),
  };
};

/** Five sessions in 15-minute steps, nights clipped, with the volume-weighted average price that restarts each morning. */
const NIGHTS = ["02", "03", "04", "05"].map((dd) => ({
  from: `2026-02-${dd} 16:15`,
  to: `2026-02-${String(Number(dd) + 1).padStart(2, "0")} 09:15`,
  format: "%Y-%m-%d %H:%M",
}));

/**
 * VWAP with a band one volume-weighted standard deviation either side, restarting each morning, and volume split by
 * the bar's candle. The first bar of each session has no VWAP, so the line breaks where the average starts again.
 */
function vwap(rows: Bar[]) {
  let day = "";
  let pv = 0;
  let pv2 = 0;
  let vol = 0;
  return rows.map((row) => {
    const date = String(row[0]).slice(0, 10);
    const first = date !== day;
    if (first) {
      day = date;
      pv = 0;
      pv2 = 0;
      vol = 0;
    }
    const typical = (Number(row[2]) + Number(row[3]) + Number(row[4])) / 3;
    pv += typical * Number(row[5]);
    pv2 += typical * typical * Number(row[5]);
    vol += Number(row[5]);
    const average = pv / vol;
    const spread = Math.sqrt(Math.max(0, pv2 / vol - average * average));
    const up = Number(row[4]) >= Number(row[1]);
    return [...row.slice(0, 5), ...(first ? [null, null, null] : [average, average + spread, average - spread].map(round)), up ? row[5] : null, up ? null : row[5]];
  });
}

const intraday: Builder = (ctx) => {
  const k = ctx.d.seed ? 0.9 + rng(ctx.d.seed + 307)() * 0.2 : 1;
  const rows: Bar[] = INTRADAY.map(([t, o, h, l, c, v]) => [t, round(o * k), round(h * k), round(l * k), round(c * k), v]);
  const withVwap = vwap(rows);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[4], ctx.palette[1], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "3:1" }, {
        ...heading("Simulated intraday prices with VWAP"),
        xAxis: { showclippingcue: "1", clip: NIGHTS },
        yAxis: [
          { title: "Price", format: { prefix: "$" }, min: floorOf(rows.map((r) => r[3])), plot: [CANDLES, bandIn("VWAP band", "Upper", "Lower"), lineIn("VWAP")] },
          { title: "Volume", plot: [columnIn("Rising bars"), columnIn("Falling bars")] },
        ],
      }),
      timeseries: {
        schema: [{ name: "Date", type: "date", format: "%Y-%m-%d %H:%M" }, ...[...OHLC, "VWAP", "Upper", "Lower", "Rising bars", "Falling bars"].map((name) => ({ name, type: "number" }))],
        rows: withVwap,
      },
      code: {
        before: "",
        rows,
        after: [
          'let day = "";',
          "let pv = 0;",
          "let pv2 = 0;",
          "let vol = 0;",
          "const table = data.map((row) => {",
          "  const date = String(row[0]).slice(0, 10);",
          "  const first = date !== day;",
          "  if (first) {",
          "    day = date;",
          "    pv = 0;",
          "    pv2 = 0;",
          "    vol = 0;",
          "  }",
          "  const typical = (Number(row[2]) + Number(row[3]) + Number(row[4])) / 3;",
          "  pv += typical * Number(row[5]);",
          "  pv2 += typical * typical * Number(row[5]);",
          "  vol += Number(row[5]);",
          "  const average = pv / vol;",
          "  const spread = Math.sqrt(Math.max(0, pv2 / vol - average * average));",
          "  const up = Number(row[4]) >= Number(row[1]);",
          "  const bands = first ? [null, null, null] : [average, average + spread, average - spread].map((v) => Number(v.toFixed(2)));",
          "  return [...row.slice(0, 5), ...bands, up ? row[5] : null, up ? null : row[5]];",
          "});",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)" },
      },
    },
    table: table(
      "Simulated 15-minute prices with the volume-weighted average price and a band one standard deviation either side; both start again each morning (first 8 of 135 steps).",
      ["Time", ...OHLC, "Volume", "VWAP"],
      firstRows(rows).map((row, i) => [...priceCells(row), num(Number(row[5])), withVwap[i][5] === null ? "starts" : Number(withVwap[i][5]).toFixed(2)]),
    ),
    source: SIMULATED.intraday,
  };
};

/** Heikin Ashi: each candle averaged with the one before. These are not real prices. */
function heikinAshi(b: Bar[]) {
  let haOpen = (Number(b[0][1]) + Number(b[0][4])) / 2;
  let haClose = haOpen;
  return b.map((row) => {
    const [open, high, low, close] = row.slice(1, 5).map(Number);
    haOpen = (haOpen + haClose) / 2;
    haClose = (open + high + low + close) / 4;
    return [row[0], round(haOpen), round(Math.max(high, haOpen, haClose)), round(Math.min(low, haOpen, haClose)), round(haClose)];
  });
}

const heikin: Builder = (ctx) => {
  const set = realSet(ctx);
  const all = WEEKS;
  const start = all.findIndex((row) => row[0] === set.data.first);
  const averaged = heikinAshi(all);
  const candles = averaged.slice(start).map((row, i) => [...row, all[start + i][4]]);
  // The first candle of the other colour after a run of six or more: where a long trend first pauses.
  const green = averaged.map((row) => Number(row[4]) >= Number(row[1]));
  const markers = averaged.flatMap((row, i) => {
    if (i <= start || green[i] === green[i - 1]) return [];
    const run = green.slice(0, i).reverse().findIndex((g) => g !== green[i - 1]);
    const length = run < 0 ? i : run;
    if (length < 6) return [];
    return [{ value: "Close", time: String(row[0]), timeformat: "%Y-%m-%d", type: "pin", identifier: green[i] ? "G" : "R", tooltext: `First ${green[i] ? "green" : "red"} candle after ${length} ${green[i] ? "red" : "green"} ones` }];
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[1]], {}, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(candles.map((r) => Number(r[3]))), plot: [CANDLES, { ...lineIn("Real close"), style: { plot: { "stroke-width": 1, "stroke-dasharray": "3,3" } } }] }],
        datamarker: markers,
      }),
      timeseries: { schema: [DATE, ...[...OHLC, "Real close"].map((name) => ({ name, type: "number" }))], rows: candles },
      code: {
        before: "",
        rows: all.map((row) => row.slice(0, 5)),
        after: [
          `const start = data.findIndex((row) => row[0] === "${set.data.first}");`,
          "let haOpen = (Number(data[0][1]) + Number(data[0][4])) / 2;",
          "let haClose = haOpen;",
          "const averaged = data.map((row) => {",
          "  const [open, high, low, close] = row.slice(1, 5).map(Number);",
          "  haOpen = (haOpen + haClose) / 2;",
          "  haClose = (open + high + low + close) / 4;",
          "  return [row[0], ...[haOpen, Math.max(high, haOpen, haClose), Math.min(low, haOpen, haClose), haClose].map((v) => Number(v.toFixed(2)))];",
          "});",
          "const table = averaged.slice(start).map((row, i) => [...row, data[start + i][4]]);",
          "const green = averaged.map((row) => Number(row[4]) >= Number(row[1]));",
          "const markers = averaged.flatMap((row, i) => {",
          "  if (i <= start || green[i] === green[i - 1]) return [];",
          "  const run = green.slice(0, i).reverse().findIndex((g) => g !== green[i - 1]);",
          "  const length = run < 0 ? i : run;",
          "  if (length < 6) return [];",
          '  return [{ value: "Close", time: String(row[0]), timeformat: "%Y-%m-%d", type: "pin", identifier: green[i] ? "G" : "R", tooltext: `First ${green[i] ? "green" : "red"} candle after ${length} ${green[i] ? "red" : "green"} ones` }];',
          "});",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", datamarker: "markers" },
      },
    },
    table: table(
      `Weekly Heikin Ashi candles: averaged values, not real rates, with the real close (first 8 of ${candles.length} weeks).`,
      ["Week of", ...OHLC, "Real close"],
      firstRows(candles).map((row) => [String(row[0]), ...row.slice(1).map((v) => Number(v).toFixed(2))]),
    ),
    ...cited(set),
  };
};

/* Demos drawn with other chart types. */

/** Orders waiting at each price, added up from the best price outward: bids on the left, asks on the right. */
const depthChart: Builder = (ctx) => {
  const bids = jiggle(ctx.d.seed, DEPTH.bids, 0.15).map(Math.round);
  const asks = jiggle(ctx.d.seed, DEPTH.asks, 0.15).map(Math.round);
  let bidTotal = 0;
  let askTotal = 0;
  const bidDepth = bids.map((v) => (bidTotal += v)).reverse();
  const askDepth = asks.map((v) => (askTotal += v));
  const gap = DEPTH.prices.length - bidDepth.length - askDepth.length;
  const empty = (n: number) => Array.from({ length: n }, () => ({}));
  // The mid price sits in the gap between the best bid and the best ask; a dashed line marks it.
  const mid = DEPTH.prices.indexOf("100.00");
  const label = (price: string) => ({ label: `$${price}` });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, { ...simCaption("A simulated order book, added up from the mid price"), xAxisName: "Price", yAxisName: "Orders waiting", labelStep: "8", drawAnchors: "0", plotFillAlpha: "45", plotToolText: "<b>$seriesName</b> at $label<br/>$dataValue in total" }),
        categories: [{ category: [...DEPTH.prices.slice(0, mid + 1).map(label), { vline: "true", linePosition: "0", dashed: "1", label: "Mid $100.00" }, ...DEPTH.prices.slice(mid + 1).map(label)] }],
        dataset: [
          { seriesname: "Bids", color: ctx.tone.gain, data: [...bidDepth.map((v) => ({ value: str(v) })), ...empty(gap + askDepth.length)] },
          { seriesname: "Asks", color: ctx.tone.loss, data: [...empty(bidDepth.length + gap), ...askDepth.map((v) => ({ value: str(v) }))] },
        ],
      },
      code: {
        before: [
          `const prices = ${JSON.stringify(DEPTH.prices)};`,
          `const bids = ${JSON.stringify(bids)};`,
          `const asks = ${JSON.stringify(asks)};`,
          "let bidTotal = 0;",
          "let askTotal = 0;",
          "const bidDepth = bids.map((v) => (bidTotal += v)).reverse();",
          "const askDepth = asks.map((v) => (askTotal += v));",
          "const gap = prices.length - bidDepth.length - askDepth.length;",
          "const empty = Array.from({ length: prices.length }, () => ({}));",
          'const mid = prices.indexOf("100.00");',
        ].join("\n"),
        fields: {
          categories: '[{ category: [...prices.slice(0, mid + 1).map((p) => ({ label: `$${p}` })), { vline: "true", linePosition: "0", dashed: "1", label: "Mid $100.00" }, ...prices.slice(mid + 1).map((p) => ({ label: `$${p}` }))] }]',
          dataset: [
            "[",
            `    { seriesname: "Bids", color: "${ctx.tone.gain}", data: [...bidDepth.map((v) => ({ value: String(v) })), ...empty.slice(0, gap + askDepth.length)] },`,
            `    { seriesname: "Asks", color: "${ctx.tone.loss}", data: [...empty.slice(0, bidDepth.length + gap), ...askDepth.map((v) => ({ value: String(v) }))] },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      "Simulated orders waiting at each price level, from the best price outward.",
      ["Level", "Bid price", "Bid size", "Ask price", "Ask size"],
      bids.map((b, i) => [`${i + 1}`, `$${(99.75 - 0.25 * i).toFixed(2)}`, num(b), `$${(100.25 + 0.25 * i).toFixed(2)}`, num(asks[i])]),
    ),
    source: SIMULATED.book,
  };
};

/**
 * Volume added up in 14 price ranges, split into rising and falling days, with the busiest range (the point of control)
 * and the value area: the ranges around it that hold 70% of the volume, grown a range at a time towards the busier side.
 */
function volumeProfile(rows: Bar[]) {
  const low = Math.min(...rows.map((r) => Number(r[3])));
  const high = Math.max(...rows.map((r) => Number(r[2])));
  const width = (high - low) / 14;
  const up = Array.from({ length: 14 }, () => 0);
  const down = Array.from({ length: 14 }, () => 0);
  rows.forEach((r) => {
    const bin = Math.min(13, Math.floor((Number(r[4]) - low) / width));
    (Number(r[4]) >= Number(r[1]) ? up : down)[bin] += Number(r[5]) / 1e6;
  });
  const rowTotal = up.map((v, i) => v + down[i]);
  const total = sum(rowTotal);
  const poc = rowTotal.indexOf(Math.max(...rowTotal));
  let lo = poc;
  let hi = poc;
  let inside = rowTotal[poc];
  while (inside < total * 0.7) {
    const below = lo > 0 ? rowTotal[lo - 1] : -1;
    const above = hi < 13 ? rowTotal[hi + 1] : -1;
    if (above >= below) {
      hi += 1;
      inside += above;
    } else {
      lo -= 1;
      inside += below;
    }
  }
  const last = Math.min(13, Math.floor((Number(rows[rows.length - 1][4]) - low) / width));
  const notes = up.map((_, i) => [i === poc ? "POC" : "", i === last ? "last close" : ""].filter(Boolean).join(", "));
  const labels = up.map((_, i) => `$${(low + (i + 0.5) * width).toFixed(1)}${notes[i] ? ` (${notes[i]})` : ""}`);
  const inValue = up.map((_, i) => i >= lo && i <= hi);
  return { labels: labels.reverse(), up: up.map(round).reverse(), down: down.map(round).reverse(), inValue: inValue.reverse(), share: Math.round((inside / total) * 100) };
}

const PROFILE_CODE = [
  "const low = Math.min(...days.map((d) => d[2]));",
  "const high = Math.max(...days.map((d) => d[1]));",
  "const width = (high - low) / 14;",
  "const up = Array.from({ length: 14 }, () => 0);",
  "const down = Array.from({ length: 14 }, () => 0);",
  "days.forEach(([open, , , close, volume]) => {",
  "  const bin = Math.min(13, Math.floor((close - low) / width));",
  "  (close >= open ? up : down)[bin] += volume / 1e6;",
  "});",
  "const rowTotal = up.map((v, i) => v + down[i]);",
  "const total = rowTotal.reduce((a, v) => a + v, 0);",
  "const poc = rowTotal.indexOf(Math.max(...rowTotal));",
  "let lo = poc;",
  "let hi = poc;",
  "let inside = rowTotal[poc];",
  "while (inside < total * 0.7) {",
  "  const below = lo > 0 ? rowTotal[lo - 1] : -1;",
  "  const above = hi < 13 ? rowTotal[hi + 1] : -1;",
  "  if (above >= below) {",
  "    hi += 1;",
  "    inside += above;",
  "  } else {",
  "    lo -= 1;",
  "    inside += below;",
  "  }",
  "}",
  "const last = Math.min(13, Math.floor((days[days.length - 1][3] - low) / width));",
  'const notes = up.map((_, i) => [i === poc ? "POC" : "", i === last ? "last close" : ""].filter(Boolean).join(", "));',
  'const labels = up.map((_, i) => `$${(low + (i + 0.5) * width).toFixed(1)}${notes[i] ? ` (${notes[i]})` : ""}`).reverse();',
  "const rows = up.map((_, i) => i).reverse();",
].join("\n");

const profile: Builder = (ctx) => {
  const all = simBars(ctx.d.seed);
  const shown = all.slice(all.findIndex((row) => row[0] === FIRST_DAY));
  const p = volumeProfile(shown);
  // Ranges outside the value area are paler, so the area that holds most of the trading stands out.
  const cells = (list: number[]) => list.map((v, i) => ({ value: v.toFixed(2), ...(p.inValue[i] ? {} : { alpha: "35" }) }));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, { ...simCaption("Simulated volume traded at each price"), xAxisName: "Price", yAxisName: "Volume (millions)", plotSpacePercent: "12", plotToolText: "<b>$seriesName</b> near $label<br/>$dataValue million" }),
        categories: [{ category: p.labels.map((label) => ({ label })) }],
        dataset: [
          { seriesname: "Up days", color: ctx.tone.gain, data: cells(p.up) },
          { seriesname: "Down days", color: ctx.tone.loss, data: cells(p.down) },
        ],
      },
      code: {
        before: [`const days = ${JSON.stringify(shown.map((r) => [r[1], r[2], r[3], r[4], r[5]]))};`, PROFILE_CODE].join("\n"),
        fields: {
          categories: "[{ category: labels.map((label) => ({ label })) }]",
          dataset: [
            "[",
            `    { seriesname: "Up days", color: "${ctx.tone.gain}", data: rows.map((i) => ({ value: up[i].toFixed(2), ...(i >= lo && i <= hi ? {} : { alpha: "35" }) })) },`,
            `    { seriesname: "Down days", color: "${ctx.tone.loss}", data: rows.map((i) => ({ value: down[i].toFixed(2), ...(i >= lo && i <= hi ? {} : { alpha: "35" }) })) },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `Simulated volume traded near each price, by rising and falling days. Full-colour rows are the value area, which holds ${p.share}% of the volume.`,
      ["Price range", "Up days (M)", "Down days (M)", "Value area"],
      p.labels.map((l, i) => [l, p.up[i].toFixed(2), p.down[i].toFixed(2), p.inValue[i] ? "Yes" : "No"]),
    ),
    source: SIMULATED.volume,
  };
};

/** Diverging colours for changes: loss, a neutral middle that is dark on the dark page, gain. */
const diverging = (ctx: BuildContext) => ({
  low: ctx.mode === "dark" ? mix(surface(ctx.mode), ctx.tone.loss, 0.8) : ctx.tone.loss,
  middle: ctx.mode === "dark" ? mix(surface(ctx.mode), ctx.ink.subtext, 0.22) : "#E4E6EE",
  high: ctx.mode === "dark" ? mix(surface(ctx.mode), ctx.tone.gain, 0.8) : ctx.tone.gain,
});

/** The currencies of the Fed's broad dollar index that the H.10 and the ECB both publish, by region, with whether the Fed quotes them in dollars per unit. */
const REGIONS: { region: string; currencies: [string, string, boolean][] }[] = [
  { region: "Europe", currencies: [["Euro", "EUR", true], ["Pound", "GBP", true], ["Swiss franc", "CHF", false], ["Krona", "SEK", false]] },
  { region: "Americas", currencies: [["Peso", "MXN", false], ["Canadian dollar", "CAD", false], ["Real", "BRL", false]] },
  {
    region: "Asia and Pacific",
    currencies: [["Yuan", "CNY", false], ["Yen", "JPY", false], ["Won", "KRW", false], ["Rupee", "INR", false], ["Singapore dollar", "SGD", false], ["Australian dollar", "AUD", true], ["Ringgit", "MYR", false], ["Baht", "THB", false], ["Hong Kong dollar", "HKD", false]],
  },
];

/** Each currency sized by its weight in the Fed's broad dollar index, coloured by its change in value against the dollar this year. */
const marketMap: Builder = (ctx) => {
  const set = realSet(ctx);
  const c = diverging(ctx);
  const sign = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  const parent = ctx.mode === "dark" ? "#2A2F3C" : "#C9CCD6";
  const regions = REGIONS.map(({ region, currencies }) => ({
    region,
    currencies: currencies.map(([name, code, perUnit]) => {
      const days = fxDays(code).filter(([date]) => date >= set.data.first);
      const [first, last] = [days[0][1], days[days.length - 1][1]];
      return { name, code, weight: DOLLAR_WEIGHTS.weights[code], first, last, change: round(((perUnit ? last / first : first / last) - 1) * 100) };
    }),
  }));
  const lastDay = fxDays("JPY").slice(-1)[0][0];
  // The colour scale reaches the largest change either way, to the next even percent.
  const reach = Math.ceil(Math.max(...regions.flatMap((r) => r.currencies.map((x) => Math.abs(x.change)))) / 2) * 2;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          algorithm: "squarified",
          showChildLabels: "1",
          showParent: "1",
          horizontalPadding: "1",
          verticalPadding: "1",
          plotBorderThickness: "0.6",
          plotBorderColor: surface(ctx.mode),
          labelGlow: "0",
          baseFontColor: ctx.ink.text,
          legendCaption: "Change in value against the US dollar in 2026",
          plotToolText: "<b>$label</b><br/>Weight in the dollar index: $dataValue<br/>Change against the dollar: $svalue%",
        }),
        data: [
          {
            label: "Broad dollar index",
            fillcolor: parent,
            value: sum(regions.flatMap((r) => r.currencies.map((x) => x.weight))).toFixed(3),
            data: regions.map((r) => ({
              label: r.region,
              fillcolor: parent,
              value: sum(r.currencies.map((x) => x.weight)).toFixed(3),
              data: r.currencies.map((x) => ({ label: `${x.name} ${sign(x.change)}`, value: str(x.weight), svalue: str(x.change) })),
            })),
          },
        ],
        colorrange: { mapbypercent: "0", gradient: "1", minvalue: str(-reach), code: c.low, startlabel: "Weaker", endlabel: "Stronger", color: [{ code: c.middle, maxvalue: "0" }, { code: c.high, maxvalue: str(reach) }] },
      },
    },
    table: table(
      `Each currency's weight in the Fed's broad dollar index, and the Fed's noon rates on ${set.data.first} and ${lastDay}.`,
      ["Region", "Currency", "Weight", "First rate", "Last rate", "Change in value"],
      regions.flatMap((r) => r.currencies.map((x) => [r.region, x.name, `${x.weight}%`, String(x.first), String(x.last), sign(x.change)])),
    ),
    ...cited(set),
  };
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The change in the yen price of a dollar each month, from the month ends since December 2018. */
const monthlyReturns: Builder = (ctx) => {
  const set = realSet(ctx);
  const { first, values: ends } = JPY_MONTH_ENDS;
  const firstYear = Number(first.slice(0, 4)) + 1;
  const years = Array.from({ length: Math.ceil((ends.length - 1) / 12) }, (_, i) => String(firstYear + i));
  const values = years.map((_, r) => MONTHS.map((_, i) => (r * 12 + i + 1 < ends.length ? Number(((ends[r * 12 + i + 1] / ends[r * 12 + i] - 1) * 100).toFixed(1)) : null)));
  // A last row with each month's average, as seasonality tables show it, and how many years that month gained.
  const counted = MONTHS.map((_, i) => values.flatMap((v) => (v[i] === null ? [] : [Number(v[i])])));
  const average = counted.map((list) => Number((sum(list) / list.length).toFixed(1)));
  const positive = counted.map((list) => list.filter((v) => v > 0).length);
  const c = diverging(ctx);
  const cell = (v: number | null) => (v === null ? "Not over yet" : `${v.toFixed(1)}%`);
  // The colour scale reaches the largest change either way, so every cell gets a colour.
  const reach = Math.ceil(Math.max(...values.flat().map((v) => Math.abs(Number(v)))));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "1",
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "2",
          plotBorderAlpha: "100",
          valueFontColor: ctx.ink.text,
          mapByPercent: "0",
          plotToolText: "<b>$rowLabel $columnLabel</b><br/>$dataValue",
        }),
        rows: { row: [...years.map((id) => ({ id, label: id })), { id: "Average", label: "Average" }] },
        columns: { column: MONTHS.map((id) => ({ id, label: id })) },
        dataset: [
          {
            data: [
              ...years.flatMap((y, r) => MONTHS.flatMap((m, i) => (values[r][i] === null ? [] : [{ rowid: y, columnid: m, value: Number(values[r][i]).toFixed(1) }]))),
              ...MONTHS.map((m, i) => ({
                rowid: "Average",
                columnid: m,
                value: average[i].toFixed(1),
                tooltext: `<b>Average ${m}</b><br/>${average[i].toFixed(1)}%, the dollar gained in ${positive[i]} of ${counted[i].length} years`,
              })),
            ],
          },
        ],
        colorrange: { gradient: "1", minvalue: str(-reach), code: c.low, color: [{ code: c.middle, maxvalue: "0" }, { code: c.high, maxvalue: str(reach) }] },
      },
    },
    table: table(
      "The monthly change in the yen price of a US dollar, with each month's average and how many years the dollar gained.",
      ["Year", ...MONTHS],
      [...years.map((y, r) => [y, ...values[r].map(cell)]), ["Average", ...average.map((v) => `${v.toFixed(1)}%`)], ["Years up", ...positive.map((n, i) => `${n} of ${counted[i].length}`)]],
    ),
    ...cited(set),
  };
};

/* Medium priority */

const CROSS_CODE = [
  "const [fast, slow] = [10, 40].map((n) =>",
  "  close.map((_, i) => {",
  "    const w = close.slice(Math.max(0, i - n + 1), i + 1);",
  "    return Number((w.reduce((a, v) => a + v, 0) / w.length).toFixed(2));",
  "  }),",
  ");",
  "const crossings = data.flatMap((row, i) => {",
  "  const above = fast[i] >= slow[i];",
  "  if (i <= start || above === fast[i - 1] >= slow[i - 1]) return [];",
  '  return [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: above ? "B" : "S", tooltext: `10-week average crosses ${above ? "above" : "below"} the 40-week` }];',
  "});",
].join("\n");

const crossover = daily({
  columns: [
    ["10-week", "fast"],
    ["40-week", "slow"],
  ],
  compute: (b) => {
    const close = field(b, 4);
    const [fast, slow] = [10, 40].map((n) =>
      close.map((_, i) => {
        const w = close.slice(Math.max(0, i - n + 1), i + 1);
        return round(sum(w) / w.length);
      }),
    );
    return { fast, slow };
  },
  code: CROSS_CODE,
  dataSource: (ctx, shown, c) => {
    const fast = c.fast as number[];
    const slow = c.slow as number[];
    // Crossings between two days shown, as the code finds them: the 10-week average moves to the other side of the 40-week.
    const crossings = shown.flatMap((row, i) => {
      const above = fast[i] >= slow[i];
      if (i === 0 || above === fast[i - 1] >= slow[i - 1]) return [];
      return [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: above ? "B" : "S", tooltext: `10-week average crosses ${above ? "above" : "below"} the 40-week` }];
    });
    return stockSource(ctx, [ctx.palette[3], ctx.palette[2]], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.slow, shown.map((r) => r[3])), plot: [CANDLES, lineIn("10-week"), lineIn("40-week")] }],
      datamarker: crossings,
    });
  },
  fields: () => ({ datamarker: "crossings" }),
  summary: (shown, c) =>
    table(
      `Weekly close with the 10-week and 40-week averages (first 8 of ${shown.length} weeks). Pins mark where they cross.`,
      ["Week of", "Close", "10-week", "40-week"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), Number(c.fast[i]).toFixed(2), Number(c.slow[i]).toFixed(2)]),
    ),
});

const STOCHASTIC_CODE = [
  "const raw = close.map((c, i) => {",
  "  const top = Math.max(...high.slice(Math.max(0, i - 13), i + 1));",
  "  const bottom = Math.min(...low.slice(Math.max(0, i - 13), i + 1));",
  "  return top === bottom ? 50 : ((c - bottom) / (top - bottom)) * 100;",
  "});",
  "const smoothK = raw.map((_, i) => raw.slice(Math.max(0, i - 2), i + 1).reduce((a, v, _, w) => a + v / w.length, 0));",
  "const percentK = smoothK.map((v) => Number(v.toFixed(2)));",
  "const percentD = smoothK.map((_, i) => Number(smoothK.slice(Math.max(0, i - 2), i + 1).reduce((a, v, _, w) => a + v / w.length, 0).toFixed(2)));",
].join("\n");

const mean3 = (list: number[], i: number) => list.slice(Math.max(0, i - 2), i + 1).reduce((a, v, _, w) => a + v / w.length, 0);

const stochastic = daily({
  columns: [
    ["%K", "percentK"],
    ["%D", "percentD"],
  ],
  compute: (b) => {
    const [high, low, close] = [2, 3, 4].map((k) => field(b, k));
    const raw = close.map((c, i) => {
      const top = Math.max(...high.slice(Math.max(0, i - 13), i + 1));
      const bottom = Math.min(...low.slice(Math.max(0, i - 13), i + 1));
      return top === bottom ? 50 : ((c - bottom) / (top - bottom)) * 100;
    });
    const smoothK = raw.map((_, i) => mean3(raw, i));
    return { percentK: smoothK.map(round), percentD: smoothK.map((_, i) => round(mean3(smoothK, i))) };
  },
  code: STOCHASTIC_CODE,
  markers: {
    // %K leaving the zones: back below 80 (H) or back above 20 (L).
    find: (b, c, start) =>
      b.flatMap((row, i) => {
        if (i <= start) return [];
        const [k, prev] = [Number(c.percentK[i]), Number(c.percentK[i - 1])];
        if (prev >= 80 && k < 80) return [mark("%K", row, "H", "%K falls back below 80 and leaves the overbought zone")];
        if (prev <= 20 && k > 20) return [mark("%K", row, "L", "%K rises back above 20 and leaves the oversold zone")];
        return [];
      }),
    code: [
      "const markers = data.flatMap((row, i) => {",
      "  if (i <= start) return [];",
      '  if (percentK[i - 1] >= 80 && percentK[i] < 80) return [{ value: "%K", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "H", tooltext: "%K falls back below 80 and leaves the overbought zone" }];',
      '  if (percentK[i - 1] <= 20 && percentK[i] > 20) return [{ value: "%K", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "L", tooltext: "%K rises back above 20 and leaves the oversold zone" }];',
      "  return [];",
      "});",
    ].join("\n"),
  },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [ctx.palette[3], ctx.palette[2]], { multiCanvas: true, canvasHeightProportion: "5:2" }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "Stochastic", min: 0, max: 100, plot: [lineIn("%K"), lineIn("%D")], referencezone: [normalZone(ctx, 20, 80)] },
      ],
    }),
  summary: (shown, c) =>
    table(
      `Weekly close with the slow stochastic: %K over 14 weeks smoothed over 3, and %D, its 3-week average (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "%K", "%D"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), Number(c.percentK[i]).toFixed(2), Number(c.percentD[i]).toFixed(2)]),
    ),
});

const ICHIMOKU_CODE = [
  "const levels = close.map((_, i) =>",
  "  [9, 26, 52].map((n) => (Math.max(...high.slice(Math.max(0, i - n + 1), i + 1)) + Math.min(...low.slice(Math.max(0, i - n + 1), i + 1))) / 2),",
  ");",
  "const conversion = levels.map((m) => Number(m[0].toFixed(2)));",
  "const base = levels.map((m) => Number(m[1].toFixed(2)));",
  "const spanA = levels.map((_, i) => Number(((levels[Math.max(0, i - 26)][0] + levels[Math.max(0, i - 26)][1]) / 2).toFixed(2)));",
  "const spanB = levels.map((_, i) => Number(levels[Math.max(0, i - 26)][2].toFixed(2)));",
].join("\n");

/** The last non-zero entry of a list of -1, 0 and 1 before `i`, for crossings of lines that can touch. */
const lastSide = (sides: number[], i: number) => sides.slice(0, i).reverse().find((x) => x !== 0);

const ichimoku = daily({
  columns: [
    ["Conversion", "conversion"],
    ["Base", "base"],
    ["Lagging span", "lagging"],
    ["Bullish A", "bullishA"],
    ["Bullish B", "bullishB"],
    ["Bearish A", "bearishA"],
    ["Bearish B", "bearishB"],
  ],
  compute: (b) => {
    const [high, low, close] = [2, 3, 4].map((k) => field(b, k));
    const levels = b.map((_, i) => [9, 26, 52].map((n) => (Math.max(...high.slice(Math.max(0, i - n + 1), i + 1)) + Math.min(...low.slice(Math.max(0, i - n + 1), i + 1))) / 2));
    const spanA = levels.map((_, i) => round((levels[Math.max(0, i - 26)][0] + levels[Math.max(0, i - 26)][1]) / 2));
    const spanB = levels.map((_, i) => round(levels[Math.max(0, i - 26)][2]));
    // Each cloud runs one day into the next, so the two colours meet where the spans cross.
    const bull = spanA.map((a, i) => a >= spanB[i] || (i + 1 < spanA.length && spanA[i + 1] >= spanB[i + 1]));
    const bear = spanA.map((a, i) => a < spanB[i] || (i + 1 < spanA.length && spanA[i + 1] < spanB[i + 1]));
    return {
      conversion: levels.map((m) => round(m[0])),
      base: levels.map((m) => round(m[1])),
      spanA,
      spanB,
      lagging: close.map((_, i) => (i + 26 < close.length ? close[i + 26] : null)),
      bullishA: spanA.map((v, i) => (bull[i] ? v : null)),
      bullishB: spanB.map((v, i) => (bull[i] ? v : null)),
      bearishA: spanA.map((v, i) => (bear[i] ? v : null)),
      bearishB: spanB.map((v, i) => (bear[i] ? v : null)),
    };
  },
  code: [
    ICHIMOKU_CODE,
    "const bull = spanA.map((a, i) => a >= spanB[i] || (i + 1 < spanA.length && spanA[i + 1] >= spanB[i + 1]));",
    "const bear = spanA.map((a, i) => a < spanB[i] || (i + 1 < spanA.length && spanA[i + 1] < spanB[i + 1]));",
    "const lagging = close.map((_, i) => (i + 26 < close.length ? close[i + 26] : null));",
    "const bullishA = spanA.map((v, i) => (bull[i] ? v : null));",
    "const bullishB = spanB.map((v, i) => (bull[i] ? v : null));",
    "const bearishA = spanA.map((v, i) => (bear[i] ? v : null));",
    "const bearishB = spanB.map((v, i) => (bear[i] ? v : null));",
  ].join("\n"),
  markers: {
    // Conversion crossing base (T), and the close leaving the cloud on the other side from last time (C).
    find: (b, c, start) => {
      const close = field(b, 4);
      const tk = c.conversion.map((v, i) => Math.sign(Number(v) - Number(c.base[i])));
      const cloud = close.map((v, i) => (v > Math.max(Number(c.spanA[i]), Number(c.spanB[i])) ? 1 : v < Math.min(Number(c.spanA[i]), Number(c.spanB[i])) ? -1 : 0));
      return b.flatMap((row, i) => {
        if (i <= start) return [];
        const [tkBefore, cloudBefore] = [lastSide(tk, i), lastSide(cloud, i)];
        return [
          ...(tk[i] !== 0 && tkBefore !== undefined && tk[i] !== tkBefore ? [mark("Conversion", row, "T", `The conversion line crosses ${tk[i] > 0 ? "above" : "below"} the base line`)] : []),
          ...(cloud[i] !== 0 && cloudBefore !== undefined && cloud[i] !== cloudBefore ? [mark("Close", row, "C", `The close moves ${cloud[i] > 0 ? "above" : "below"} the cloud`)] : []),
        ];
      });
    },
    code: [
      "const tk = conversion.map((v, i) => Math.sign(v - base[i]));",
      "const cloud = close.map((v, i) => (v > Math.max(spanA[i], spanB[i]) ? 1 : v < Math.min(spanA[i], spanB[i]) ? -1 : 0));",
      "const markers = data.flatMap((row, i) => {",
      "  if (i <= start) return [];",
      "  const tkBefore = tk.slice(0, i).reverse().find((x) => x !== 0);",
      "  const cloudBefore = cloud.slice(0, i).reverse().find((x) => x !== 0);",
      "  return [",
      '    ...(tk[i] !== 0 && tkBefore !== undefined && tk[i] !== tkBefore ? [{ value: "Conversion", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "T", tooltext: `The conversion line crosses ${tk[i] > 0 ? "above" : "below"} the base line` }] : []),',
      '    ...(cloud[i] !== 0 && cloudBefore !== undefined && cloud[i] !== cloudBefore ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "C", tooltext: `The close moves ${cloud[i] > 0 ? "above" : "below"} the cloud` }] : []),',
      "  ];",
      "});",
    ].join("\n"),
  },
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.tone.gain, ctx.tone.loss, ctx.palette[3], ctx.palette[2], ctx.palette[8]], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        {
          title: "Yen per dollar",
          format: { prefix: "¥" },
          min: floorOf(c.spanA, c.spanB, c.lagging, shown.map((r) => r[3])),
          plot: [bandIn("Bullish cloud", "Bullish A", "Bullish B"), bandIn("Bearish cloud", "Bearish B", "Bearish A"), CANDLES, lineIn("Conversion"), lineIn("Base"), lineIn("Lagging span")],
        },
      ],
    }),
  summary: (shown, c) =>
    table(
      `Weekly close with the conversion line (9 weeks) and the base line (26 weeks). The lagging span is the close 26 weeks later, and the cloud's two spans are moved 26 weeks ahead (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "Conversion", "Base", "Lagging span", "Span A", "Span B"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), ...[c.conversion, c.base, c.lagging, c.spanA, c.spanB].map((s) => (s[i] === null ? "" : Number(s[i]).toFixed(2)))]),
    ),
});

/** Retracement ratios, measured down from the swing high: 0% is the high, 100% the swing low before it. */
const FIB = [0, 23.6, 38.2, 50, 61.8, 78.6, 100];
const FIB_CODE = [
  "const top = high.reduce((best, h, i) => (i >= start && h > high[best] ? i : best), start);",
  "const bottom = low.reduce((best, l, i) => (i >= Math.max(start, top - 50) && i <= top && l < low[best] ? i : best), top);",
  `const levels = ${JSON.stringify(FIB)}.map((p) => close.map((_, i) => (i >= bottom ? Number((high[top] - ((high[top] - low[bottom]) * p) / 100).toFixed(2)) : null)));`,
].join("\n");

/** The swing that the levels measure: the highest high shown and the lowest low of the 50 days before it. */
function fibSwing(b: Bar[], start: number) {
  const [high, low] = [2, 3].map((k) => field(b, k));
  const top = high.reduce((best, h, i) => (i >= start && h > high[best] ? i : best), start);
  const bottom = low.reduce((best, l, i) => (i >= Math.max(start, top - 50) && i <= top && l < low[best] ? i : best), top);
  return { top, bottom, levels: FIB.map((p) => b.map((_, i) => (i >= bottom ? round(high[top] - ((high[top] - low[bottom]) * p) / 100) : null))) };
}

const fibonacci = daily({
  columns: FIB.map((p, k): [string, string] => [`${p}%`, `levels[${k}]`]),
  compute: (b, start) => {
    const { levels } = fibSwing(b, start);
    return Object.fromEntries(levels.map((list, k) => [`levels[${k}]`, list]));
  },
  code: FIB_CODE,
  markers: {
    // The two ends of the swing, and the first close below each level after the high.
    find: (b, c, start) => {
      const { top, bottom } = fibSwing(b, start);
      const close = field(b, 4);
      return [
        mark("100%", b[bottom], "L", `Swing low: ¥${Number(b[bottom][3]).toFixed(2)}, the 100% level`),
        mark("0%", b[top], "H", `Swing high: ¥${Number(b[top][2]).toFixed(2)}, the 0% level`),
        ...FIB.flatMap((p, k) => {
          if (p === 0 || p === 100) return [];
          const level = c[`levels[${k}]`];
          const below = close.findIndex((v, i) => i > top && v < Number(level[i]));
          return below < 0 ? [] : [mark(`${p}%`, b[below], "↓", `First close below the ${p}% level (¥${Number(level[below]).toFixed(2)}) after the high`)];
        }),
      ];
    },
    code: [
      "const markers = [",
      '  { value: "100%", time: data[bottom][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "L", tooltext: `Swing low: ¥${low[bottom].toFixed(2)}, the 100% level` },',
      '  { value: "0%", time: data[top][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "H", tooltext: `Swing high: ¥${high[top].toFixed(2)}, the 0% level` },',
      `  ...${JSON.stringify(FIB)}.flatMap((p, k) => {`,
      "    if (p === 0 || p === 100) return [];",
      "    const below = close.findIndex((v, i) => i > top && v < Number(levels[k][i]));",
      '    return below < 0 ? [] : [{ value: `${p}%`, time: data[below][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "↓", tooltext: `First close below the ${p}% level (¥${Number(levels[k][below]).toFixed(2)}) after the high` }];',
      "  }),",
      "];",
    ].join("\n"),
  },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [5, 2, 7, 0, 4, 3, 1].map((k) => ctx.palette[k]), { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: [CANDLES, ...FIB.map((p) => lineIn(`${p}%`))] }],
    }),
  summary: (shown, c) => {
    const last = shown.length - 1;
    return table(
      "Retracement levels of the swing from the low to the high, and the price of each.",
      ["Level", "Price"],
      FIB.map((p, k) => [`${p}%`, `¥${Number(c[`levels[${k}]`][last]).toFixed(2)}`]),
    );
  },
});

const SUPERTREND_CODE = [
  "let atr = 0;",
  "let upper = Infinity;",
  "let lower = -Infinity;",
  "let rising = true;",
  "const bands = close.map((c, i) => {",
  "  const prev = i ? close[i - 1] : c;",
  "  const range = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));",
  "  atr = i ? (atr * 13 + range) / 14 : range;",
  "  const mid = (high[i] + low[i]) / 2;",
  "  upper = mid + 3 * atr < upper || prev > upper ? mid + 3 * atr : upper;",
  "  lower = mid - 3 * atr > lower || prev < lower ? mid - 3 * atr : lower;",
  "  rising = rising ? c >= lower : c > upper;",
  "  return rising ? [Number(lower.toFixed(2)), null] : [null, Number(upper.toFixed(2))];",
  "});",
  "const uptrend = bands.map((b) => b[0]);",
  "const downtrend = bands.map((b) => b[1]);",
].join("\n");

const supertrend = daily({
  columns: [
    ["Uptrend", "uptrend"],
    ["Downtrend", "downtrend"],
  ],
  compute: (b) => {
    const [high, low, close] = [2, 3, 4].map((k) => field(b, k));
    let atr = 0;
    let upper = Infinity;
    let lower = -Infinity;
    let rising = true;
    const bands = close.map((c, i) => {
      const prev = i ? close[i - 1] : c;
      const range = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));
      atr = i ? (atr * 13 + range) / 14 : range;
      const mid = (high[i] + low[i]) / 2;
      upper = mid + 3 * atr < upper || prev > upper ? mid + 3 * atr : upper;
      lower = mid - 3 * atr > lower || prev < lower ? mid - 3 * atr : lower;
      rising = rising ? c >= lower : c > upper;
      return rising ? [round(lower), null] : [null, round(upper)];
    });
    return { uptrend: bands.map((x) => x[0]), downtrend: bands.map((x) => x[1]) };
  },
  code: SUPERTREND_CODE,
  markers: {
    // The days the line switches sides: B where the price breaks above it, S where it breaks below.
    find: (b, c, start) =>
      b.flatMap((row, i) => {
        if (i <= start || (c.uptrend[i] === null) === (c.uptrend[i - 1] === null)) return [];
        return c.uptrend[i] === null
          ? [mark("Downtrend", row, "S", "The close breaks below the line, which moves above the price")]
          : [mark("Uptrend", row, "B", "The close breaks above the line, which moves below the price")];
      }),
    code: [
      "const markers = data.flatMap((row, i) => {",
      "  if (i <= start || (uptrend[i] === null) === (uptrend[i - 1] === null)) return [];",
      "  return uptrend[i] === null",
      '    ? [{ value: "Downtrend", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "S", tooltext: "The close breaks below the line, which moves above the price" }]',
      '    : [{ value: "Uptrend", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "B", tooltext: "The close breaks above the line, which moves below the price" }];',
      "});",
    ].join("\n"),
  },
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.tone.gain, ctx.tone.loss], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.uptrend, c.downtrend, shown.map((r) => r[3])), plot: [CANDLES, lineIn("Uptrend"), lineIn("Downtrend")] }],
    }),
  summary: (shown, c) =>
    table(
      `Weekly close with the supertrend line: three average true ranges (14 weeks) from the middle of each week's range (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "Line", "Side"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), Number(c.uptrend[i] ?? c.downtrend[i]).toFixed(2), c.uptrend[i] === null ? "Below the line" : "Above the line"]),
    ),
});

const CHANNEL_CODE = [
  "const shown = close.slice(start);",
  "const meanX = (shown.length - 1) / 2;",
  "const meanY = shown.reduce((a, v) => a + v, 0) / shown.length;",
  "const slope = shown.reduce((a, v, x) => a + (x - meanX) * (v - meanY), 0) / shown.reduce((a, _, x) => a + (x - meanX) ** 2, 0);",
  "const line = close.map((_, i) => meanY + slope * (i - start - meanX));",
  "const error = Math.sqrt(shown.reduce((a, v, x) => a + (v - line[start + x]) ** 2, 0) / shown.length);",
  "const upper = line.map((v) => Number((v + 2 * error).toFixed(2)));",
  "const trend = line.map((v) => Number(v.toFixed(2)));",
  "const lower = line.map((v) => Number((v - 2 * error).toFixed(2)));",
].join("\n");

const trendChannel = daily({
  columns: [
    ["Upper", "upper"],
    ["Trend", "trend"],
    ["Lower", "lower"],
  ],
  compute: (b, start) => {
    const close = field(b, 4);
    const shown = close.slice(start);
    const meanX = (shown.length - 1) / 2;
    const meanY = shown.reduce((a, v) => a + v, 0) / shown.length;
    const slope = shown.reduce((a, v, x) => a + (x - meanX) * (v - meanY), 0) / shown.reduce((a, _, x) => a + (x - meanX) ** 2, 0);
    const line = close.map((_, i) => meanY + slope * (i - start - meanX));
    const error = Math.sqrt(shown.reduce((a, v, x) => a + (v - line[start + x]) ** 2, 0) / shown.length);
    return { upper: line.map((v) => round(v + 2 * error)), trend: line.map(round), lower: line.map((v) => round(v - 2 * error)) };
  },
  code: CHANNEL_CODE,
  markers: {
    // The first close of each stretch outside the channel.
    find: (b, c, start) => {
      const side = field(b, 4).map((v, i) => (v > Number(c.upper[i]) ? 1 : v < Number(c.lower[i]) ? -1 : 0));
      return b.flatMap((row, i) =>
        i > start && side[i] !== 0 && side[i] !== side[i - 1]
          ? [mark("Close", row, side[i] > 0 ? "↑" : "↓", side[i] > 0 ? "Closes above the channel: stretched above the trend" : "Closes below the channel: outside its usual path")]
          : [],
      );
    },
    code: [
      "const side = close.map((v, i) => (v > upper[i] ? 1 : v < lower[i] ? -1 : 0));",
      "const markers = data.flatMap((row, i) =>",
      "  i > start && side[i] !== 0 && side[i] !== side[i - 1]",
      '    ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: side[i] > 0 ? "↑" : "↓", tooltext: side[i] > 0 ? "Closes above the channel: stretched above the trend" : "Closes below the channel: outside its usual path" }]',
      "    : [],",
      ");",
    ].join("\n"),
  },
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.palette[4], ctx.palette[1]], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.lower, shown.map((r) => r[3])), plot: [bandIn("Channel", "Upper", "Lower"), CANDLES, lineIn("Trend")] }],
    }),
  summary: (shown, c) =>
    table(
      `Weekly close with the straight line that fits it best, and lines two standard deviations above and below (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "Upper", "Trend", "Lower"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), ...[c.upper, c.trend, c.lower].map((s) => Number(s[i]).toFixed(2))]),
    ),
});

/** The euro's weekly close in dollars, its highest so far, and how far below that peak it sits, in percent. A pin marks the deepest point. */
const drawdown: Builder = (ctx) => {
  const set = realSet(ctx);
  const days = weeklyCandles(fxDays("EUR").filter(([date]) => date >= set.data.first)).map((w): [string, number] => [w[0], w[4]]);
  let peak = 0;
  const rows = days.map(([date, rate]) => {
    peak = Math.max(peak, rate);
    return [date, rate, peak, round((rate / peak - 1) * 100)];
  });
  const deepest = rows.reduce((best, row, i) => (Number(row[3]) < Number(rows[best][3]) ? i : best), 0);
  const markers = [{ value: "Drawdown", time: String(rows[deepest][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "M", tooltext: `Deepest point: ${Math.abs(Number(rows[deepest][3])).toFixed(1)}% below the peak of $${Number(rows[deepest][2]).toFixed(4)}` }];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[3], ctx.palette[11], ctx.tone.loss], { multiCanvas: true }, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [
          { title: "Dollars per euro", format: { prefix: "$" }, min: Math.floor(Math.min(...days.map(([, rate]) => rate)) * 50) / 50, plot: [lineIn("Euro"), lineIn("Peak so far")] },
          { title: "Below peak", format: { suffix: "%" }, plot: [{ type: "area", value: "Drawdown" }] },
        ],
        datamarker: markers,
      }),
      timeseries: { schema: [DATE, ...["Euro", "Peak so far", "Drawdown"].map((name) => ({ name, type: "number" }))], rows },
      code: {
        before: "",
        rows: days,
        after: [
          "let peak = 0;",
          "const table = data.map((row) => {",
          "  peak = Math.max(peak, Number(row[1]));",
          "  return [row[0], row[1], peak, Number(((Number(row[1]) / peak - 1) * 100).toFixed(2))];",
          "});",
          "const deepest = table.reduce((best, row, i) => (Number(row[3]) < Number(table[best][3]) ? i : best), 0);",
          'const markers = [{ value: "Drawdown", time: String(table[deepest][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "M", tooltext: `Deepest point: ${Math.abs(Number(table[deepest][3])).toFixed(1)}% below the peak of $${Number(table[deepest][2]).toFixed(4)}` }];',
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", datamarker: "markers" },
      },
    },
    table: table(
      `The euro's weekly close in US dollars, its highest so far and how far below that it is: the last 8 of ${rows.length} weeks.`,
      ["Week of", "Euro", "Peak so far", "Below peak"],
      rows.slice(-8).map((row) => [String(row[0]), `$${Number(row[1]).toFixed(4)}`, `$${Number(row[2]).toFixed(4)}`, `${Number(row[3]).toFixed(2)}%`]),
    ),
    ...cited(set),
  };
};

/**
 * Orders at the best eight prices on each side as one price ladder: asks above, the spread, bids below, so the best
 * prices meet in the middle as on a trading screen.
 */
const orderBook: Builder = (ctx) => {
  const bids = jiggle(ctx.d.seed, BOOK.bids, 0.15).map(Math.round);
  const asks = jiggle(ctx.d.seed, BOOK.asks, 0.15).map(Math.round);
  const askPrices = asks.map((_, i) => (100.25 + 0.25 * i).toFixed(2)).reverse();
  const bidPrices = bids.map((_, i) => (99.75 - 0.25 * i).toFixed(2));
  const blank = Array.from({ length: bids.length + 1 }, () => ({}));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, { ...simCaption("A simulated order book at its best eight prices"), showValues: "1", plotSpacePercent: "20", xAxisName: "Price", yAxisName: "Size", showLegend: "1" }),
        categories: [{ category: [...askPrices.map((p) => ({ label: `$${p}` })), { label: "Spread $0.50" }, ...bidPrices.map((p) => ({ label: `$${p}` }))] }],
        dataset: [
          { seriesname: "Asks", color: ctx.tone.loss, data: [...[...asks].reverse().map((v, i) => ({ value: String(v), tooltext: `Asks at $${askPrices[i]}: ${v}` })), ...blank] },
          { seriesname: "Bids", color: ctx.tone.gain, data: [...blank, ...bids.map((v, i) => ({ value: String(v), tooltext: `Bids at $${bidPrices[i]}: ${v}` }))] },
        ],
      },
      code: {
        before: [
          `const bids = ${JSON.stringify(bids)};`,
          `const asks = ${JSON.stringify(asks)};`,
          "const askPrices = asks.map((_, i) => (100.25 + 0.25 * i).toFixed(2)).reverse();",
          "const bidPrices = bids.map((_, i) => (99.75 - 0.25 * i).toFixed(2));",
          "const blank = Array.from({ length: bids.length + 1 }, () => ({}));",
        ].join("\n"),
        fields: {
          categories: '[{ category: [...askPrices.map((p) => ({ label: `$${p}` })), { label: "Spread $0.50" }, ...bidPrices.map((p) => ({ label: `$${p}` }))] }]',
          dataset: [
            "[",
            `    { seriesname: "Asks", color: "${ctx.tone.loss}", data: [...[...asks].reverse().map((v, i) => ({ value: String(v), tooltext: \`Asks at $\${askPrices[i]}: \${v}\` })), ...blank] },`,
            `    { seriesname: "Bids", color: "${ctx.tone.gain}", data: [...blank, ...bids.map((v, i) => ({ value: String(v), tooltext: \`Bids at $\${bidPrices[i]}: \${v}\` }))] },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      "Simulated orders waiting at the best eight prices on each side.",
      ["Level", "Bid price", "Bids", "Ask price", "Asks"],
      bids.map((b, i) => [`${i + 1}`, `$${bidPrices[i]}`, num(b), `$${(100.25 + 0.25 * i).toFixed(2)}`, num(asks[i])]),
    ),
    source: SIMULATED.book,
  };
};

/** The size of a renko brick, and of a point and figure box: one yen. */
const BRICK = 1;

/**
 * Renko bricks on the daily rates shown: a new brick only once the rate has moved a whole brick past the last one.
 * Each brick keeps the day it formed, so the tooltip can show it and the first brick of each month can be labelled.
 */
function renko(days: [string, number][]) {
  let lo = Math.floor(days[0][1] / BRICK) * BRICK;
  let hi = lo;
  return days.flatMap(([date, c]) => {
    const up = Math.floor((c - hi) / BRICK);
    const down = Math.floor((lo - c) / BRICK);
    if (up > 0) {
      const made = Array.from({ length: up }, (_, j) => ({ from: hi + BRICK * j, to: hi + BRICK * j + BRICK, date }));
      lo = hi + BRICK * up - BRICK;
      hi += BRICK * up;
      return made;
    }
    if (down > 0) {
      const made = Array.from({ length: down }, (_, j) => ({ from: lo - BRICK * j, to: lo - BRICK * j - BRICK, date }));
      hi = lo - BRICK * down + BRICK;
      lo -= BRICK * down;
      return made;
    }
    return [];
  });
}

/** "Jan 25" for a date in January 2025. */
const monthOf = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });

/** One currency's daily rates from a demo's first day on. */
const ratesFrom = (code: string, first: string) => fxDays(code).filter(([date]) => date >= first);

const renkoChart: Builder = (ctx) => {
  const set = realSet(ctx);
  const shown = ratesFrom("JPY", set.data.first);
  const bricks = renko(shown);
  const bottom = Math.min(...bricks.map((b) => Math.min(b.from, b.to)));
  const labels = bricks.map((b, i) => (i === 0 || monthOf(b.date) !== monthOf(bricks[i - 1].date) ? monthOf(b.date) : ""));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "0",
          plotSpacePercent: "0",
          showSum: "0",
          showLegend: "0",
          xAxisName: "Bricks, labelled with the month of the first brick in it",
          yAxisMinValue: str(bottom - BRICK),
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "1",
        }),
        categories: [{ category: labels.map((label) => ({ label })) }],
        dataset: [
          { seriesname: "Base", includeInLegend: "0", data: bricks.map((b) => ({ value: String(Math.min(b.from, b.to)), alpha: "0", showToolTip: "0" })) },
          { seriesname: "Brick", data: bricks.map((b) => ({ value: String(BRICK), color: b.to > b.from ? ctx.tone.gain : ctx.tone.loss, tooltext: `¥${b.from} to ¥${b.to}<br/>Formed on ${dayText(b.date)} ${b.date.slice(0, 4)}` })) },
        ],
      },
      code: {
        before: [
          `const days = ${JSON.stringify(shown)};`,
          `const brick = ${BRICK};`,
          "let lo = Math.floor(Number(days[0][1]) / brick) * brick;",
          "let hi = lo;",
          "const bricks = days.flatMap((day) => {",
          "  const date = String(day[0]);",
          "  const c = Number(day[1]);",
          "  const up = Math.floor((c - hi) / brick);",
          "  const down = Math.floor((lo - c) / brick);",
          "  if (up > 0) {",
          "    const made = Array.from({ length: up }, (_, j) => ({ from: hi + brick * j, to: hi + brick * j + brick, date }));",
          "    lo = hi + brick * up - brick;",
          "    hi += brick * up;",
          "    return made;",
          "  }",
          "  if (down > 0) {",
          "    const made = Array.from({ length: down }, (_, j) => ({ from: lo - brick * j, to: lo - brick * j - brick, date }));",
          "    hi = lo - brick * down + brick;",
          "    lo -= brick * down;",
          "    return made;",
          "  }",
          "  return [];",
          "});",
          'const months = bricks.map((b) => new Date(`${b.date}T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }));',
          'const formed = bricks.map((b) => `${new Date(`${b.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })} ${b.date.slice(0, 4)}`);',
        ].join("\n"),
        fields: {
          categories: '[{ category: months.map((m, i) => ({ label: i === 0 || m !== months[i - 1] ? m : "" })) }]',
          dataset: [
            "[",
            '    { seriesname: "Base", includeInLegend: "0", data: bricks.map((b) => ({ value: String(Math.min(b.from, b.to)), alpha: "0", showToolTip: "0" })) },',
            `    { seriesname: "Brick", data: bricks.map((b, i) => ({ value: String(brick), color: b.to > b.from ? "${ctx.tone.gain}" : "${ctx.tone.loss}", tooltext: \`¥\${b.from} to ¥\${b.to}<br/>Formed on \${formed[i]}\` })) },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `Bricks of ¥${BRICK} in the order they formed, from ${shown.length} daily rates, with the day each one formed.`,
      ["Brick", "From", "To", "Direction", "Formed on"],
      bricks.map((b, i) => [String(i + 1), `¥${b.from}`, `¥${b.to}`, b.to > b.from ? "Up" : "Down", b.date]),
    ),
    ...cited(set),
  };
};

/** The currencies on the rotation graph, in the Fed's quote, and whether that quote is US dollars per unit. */
const ROTATING: [string, string, boolean][] = [
  ["Euro", "EUR", true],
  ["Yen", "JPY", false],
  ["Pound", "GBP", true],
  ["Swiss franc", "CHF", false],
  ["Australian dollar", "AUD", true],
];

/**
 * Each currency's weekly value in US dollars against its 10-week average (strength), and that strength against four
 * weeks before (momentum), both around 100. The trail is the last eight weeks.
 */
const rotation: Builder = (ctx) => {
  const set = realSet(ctx);
  const trails = ROTATING.map(([name, code, perUnit]) => {
    const weeks = weeklyCandles(ratesFrom(code, set.data.first));
    const value = weeks.map((w) => (perUnit ? w[4] : 1 / w[4]));
    const strength = value.map((v, i) => (i < 9 ? null : (100 * v) / (sum(value.slice(i - 9, i + 1)) / 10)));
    const points = weeks.flatMap((w, i) => {
      const [now, before] = [strength[i], strength[i - 4]];
      return now === null || before === null || before === undefined ? [] : [{ week: w[0], x: round(now), y: round((100 * now) / before) }];
    });
    return { name, points: points.slice(-8) };
  });
  const reach = Math.ceil(Math.max(...trails.flatMap((t) => t.points.flatMap((p) => [Math.abs(p.x - 100), Math.abs(p.y - 100)]))) * 2 + 0.5) / 2;
  const [low, high] = [str(100 - reach), str(100 + reach)];
  const colors = [3, 2, 1, 4, 5].map((i) => ctx.palette[i]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          drawQuadrant: "1",
          quadrantXVal: "100",
          quadrantYVal: "100",
          quadrantLabelTL: "Improving",
          quadrantLabelTR: "Leading",
          quadrantLabelBL: "Lagging",
          quadrantLabelBR: "Weakening",
          quadrantLineColor: ctx.ink.subtext,
          quadrantLineAlpha: "60",
          xAxisMinValue: low,
          xAxisMaxValue: high,
          yAxisMinValue: low,
          yAxisMaxValue: high,
          xAxisName: "Strength against the dollar",
          yAxisName: "Momentum",
        }),
        categories: [{ category: [{ label: " ", x: low }] }],
        dataset: trails.map((s, i) => ({
          seriesname: s.name,
          drawline: "1",
          color: colors[i],
          linethickness: "2",
          anchorbgcolor: colors[i],
          anchorbordercolor: colors[i],
          data: s.points.map((p, w) => ({
            x: p.x.toFixed(2),
            y: p.y.toFixed(2),
            anchorradius: w === s.points.length - 1 ? "6" : "3",
            tooltext: `<b>${s.name}</b>, ${weekText(p.week)}<br/>Strength ${p.x.toFixed(2)}, momentum ${p.y.toFixed(2)}`,
          })),
        })),
      },
    },
    table: table(
      "Five currencies against the US dollar: strength and momentum over the last eight weeks. The larger dot is the latest week.",
      ["Currency", "Week of", "Strength", "Momentum"],
      trails.flatMap((s) => s.points.map((p) => [s.name, p.week, p.x.toFixed(2), p.y.toFixed(2)])),
    ),
    ...cited(set),
  };
};

/**
 * Hollow candles compare each week twice. The body is hollow when the close is above the open and filled when it is
 * below; the colour is green when the close is above the previous close and red when it is below. Two candlestick
 * plots carry the colours, one for weeks that closed up on the week before and one for weeks that closed down, and each
 * draws its rising bodies hollow.
 */
const hollow: Builder = (ctx) => {
  const set = realSet(ctx);
  const all = WEEKS;
  const start = all.findIndex((row) => row[0] === set.data.first);
  const shown = all.slice(start).map((row) => row.slice(0, 5));
  const rows = shown.map((row, i) => {
    const up = Number(row[4]) >= Number(all[start + i - 1][4]);
    const prices = row.slice(1, 5);
    return [row[0], ...(up ? prices : [null, null, null, null]), ...(up ? [null, null, null, null] : prices)];
  });
  const style = (color: string) => ({ bull: { fill: surface(ctx.mode), stroke: color, "stroke-width": 1.5 }, bear: { fill: color, stroke: color } });
  const candles = (name: string, prefix: string, color: string) => ({ type: "candlestick", name, value: { open: `${prefix} open`, high: `${prefix} high`, low: `${prefix} low`, close: `${prefix} close` }, style: style(color) });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [], { multiCanvas: true }, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [
          {
            title: "Yen per dollar",
            format: { prefix: "¥" },
            min: floorOf(shown.map((r) => Number(r[3]))),
            plot: [candles("Up on the week before", "Up", ctx.tone.gain), candles("Down on the week before", "Down", ctx.tone.loss)],
          },
        ],
      }),
      timeseries: { schema: [DATE, ...["Up", "Down"].flatMap((p) => ["open", "high", "low", "close"].map((k) => ({ name: `${p} ${k}`, type: "number" })))], rows },
      code: {
        before: "",
        rows: all.slice(start - 1).map((row) => row.slice(0, 5)),
        after: [
          "const table = data.slice(1).map((row, i) => {",
          "  const up = Number(row[4]) >= Number(data[i][4]);",
          "  const prices = row.slice(1, 5);",
          "  return [row[0], ...(up ? prices : [null, null, null, null]), ...(up ? [null, null, null, null] : prices)];",
          "});",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)" },
      },
    },
    table: table(
      `Weekly candles, with how each one is drawn (first 8 of ${shown.length} weeks).`,
      ["Week of", ...OHLC, "Body", "Colour"],
      firstRows(shown).map((row, i) => [...priceCells(row as Bar), Number(row[4]) >= Number(row[1]) ? "Hollow" : "Filled", Number(row[4]) >= Number(all[start + i - 1][4]) ? "Green" : "Red"]),
    ),
    ...cited(set),
  };
};

/** Daily rates grouped into weekly candles by the chart itself: each day's rate is its open, high, low and close. */
const weekly: Builder = (ctx) => {
  const set = realSet(ctx);
  const days = ratesFrom("JPY", set.data.first);
  const rows = days.map(([date, rate]) => [date, rate, rate, rate, rate]);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [], { multiCanvas: true }, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(days.map(([, rate]) => rate)), plot: CANDLES }],
      }),
      timeseries: { schema: [DATE, ...OHLC.map((name) => ({ name, type: "number" }))], rows },
      code: {
        before: "",
        rows: days,
        after: "const table = data.map(([date, rate]) => [date, rate, rate, rate, rate]);",
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)" },
      },
    },
    table: table(
      `Daily noon rates; the chart groups them into weekly candles (first 8 of ${days.length} business days).`,
      ["Date", "Yen per dollar"],
      firstRows(days).map(([date, rate]) => [date, `¥${rate.toFixed(2)}`]),
    ),
    ...cited(set),
  };
};

/* Low priority */

const ATR_CODE = [
  "let atr = 0;",
  "const averageRange = close.map((c, i) => {",
  "  const prev = i ? close[i - 1] : c;",
  "  const range = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));",
  "  atr = i ? (atr * 13 + range) / 14 : range;",
  "  return Number(atr.toFixed(2));",
  "});",
].join("\n");

function trueRange(b: Bar[]) {
  const [high, low, close] = [2, 3, 4].map((k) => field(b, k));
  let atr = 0;
  return close.map((c, i) => {
    const prev = i ? close[i - 1] : c;
    const range = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));
    atr = i ? (atr * 13 + range) / 14 : range;
    return atr;
  });
}

const averageTrueRange = daily({
  columns: [
    ["ATR", "averageRange"],
    ["Close minus 2 ATR", "stop"],
  ],
  compute: (b) => {
    const atr = trueRange(b).map(round);
    return { averageRange: atr, stop: field(b, 4).map((c, i) => round(c - 2 * atr[i])) };
  },
  code: [ATR_CODE, "const stop = close.map((c, i) => Number((c - 2 * averageRange[i]).toFixed(2)));"].join("\n"),
  markers: {
    // The quietest (L) and the busiest (H) day shown.
    find: (b, c, start) => {
      const atr = c.averageRange.map(Number);
      const quietest = atr.reduce((best, v, i) => (i >= start && v < atr[best] ? i : best), start);
      const busiest = atr.reduce((best, v, i) => (i >= start && v > atr[best] ? i : best), start);
      return [
        mark("ATR", b[quietest], "L", `Quietest: the average weekly range falls to ¥${atr[quietest].toFixed(2)}`),
        mark("ATR", b[busiest], "H", `Busiest: the average weekly range rises to ¥${atr[busiest].toFixed(2)}`),
      ];
    },
    code: [
      "const quietest = averageRange.reduce((best, v, i) => (i >= start && v < averageRange[best] ? i : best), start);",
      "const busiest = averageRange.reduce((best, v, i) => (i >= start && v > averageRange[best] ? i : best), start);",
      "const markers = [",
      '  { value: "ATR", time: data[quietest][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "L", tooltext: `Quietest: the average weekly range falls to ¥${averageRange[quietest].toFixed(2)}` },',
      '  { value: "ATR", time: data[busiest][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "H", tooltext: `Busiest: the average weekly range rises to ¥${averageRange[busiest].toFixed(2)}` },',
      "];",
    ].join("\n"),
  },
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.palette[5], ctx.palette[3]], { multiCanvas: true, canvasHeightProportion: "5:2" }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.stop, shown.map((r) => r[3])), plot: [CANDLES, lineIn("Close minus 2 ATR")] },
        { title: "ATR", format: { prefix: "¥" }, plot: [lineIn("ATR")] },
      ],
    }),
  summary: (shown, c) =>
    table(
      `Weekly candles with the 14-week average true range, and the close minus two of them (first 8 of ${shown.length} weeks).`,
      ["Week of", "High", "Low", "Close", "ATR", "Close minus 2 ATR"],
      firstRows(shown).map((row, i) => [String(row[0]), ...row.slice(2, 5).map((v) => Number(v).toFixed(2)), Number(c.averageRange[i]).toFixed(2), Number(c.stop[i]).toFixed(2)]),
    ),
});

const OBV_CODE = [
  "const volume = data.map((row) => Number(row[5]));",
  "let total = 0;",
  "const obv = close.map((c, i) => {",
  "  total += i && c > close[i - 1] ? volume[i] : i && c < close[i - 1] ? -volume[i] : 0;",
  "  return Number((total / 1e6).toFixed(2));",
  "});",
].join("\n");

const onBalanceVolume = daily({
  volume: true,
  simulated: { why: "volume", caption: "Simulated prices with on-balance volume" },
  columns: [
    ["Rising days", "upVolume"],
    ["Falling days", "downVolume"],
    ["OBV", "obv"],
  ],
  compute: (b) => {
    const [close, volume] = [4, 5].map((k) => field(b, k));
    let total = 0;
    return {
      ...volumeSplit(b),
      obv: close.map((c, i) => {
        total += i && c > close[i - 1] ? volume[i] : i && c < close[i - 1] ? -volume[i] : 0;
        return round(total / 1e6);
      }),
    };
  },
  code: [OBV_CODE, VOLUME_SPLIT_CODE].join("\n"),
  markers: {
    // The highest on-balance volume shown, with the day of the highest close for comparison.
    find: (b, c, start) => {
      const obv = c.obv.map(Number);
      const close = field(b, 4);
      const top = obv.reduce((best, v, i) => (i >= start && v > obv[best] ? i : best), start);
      const topClose = close.reduce((best, v, i) => (i >= start && v > close[best] ? i : best), start);
      return [mark("OBV", b[top], "P", `On-balance volume peaks at ${obv[top].toFixed(1)}M on ${dayOf(b[top])}. The close peaks on ${dayOf(b[topClose])}.`)];
    },
    code: [
      DAYS_CODE,
      "const top = obv.reduce((best, v, i) => (i >= start && v > obv[best] ? i : best), start);",
      "const topClose = close.reduce((best, v, i) => (i >= start && v > close[best] ? i : best), start);",
      'const markers = [{ value: "OBV", time: data[top][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "P", tooltext: `On-balance volume peaks at ${obv[top].toFixed(1)}M on ${days[top]}. The close peaks on ${days[topClose]}.` }];',
    ].join("\n"),
  },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [ctx.tone.gain, ctx.tone.loss, ctx.palette[3]], { multiCanvas: true, canvasHeightProportion: "2:1:1" }, {
      xAxis: SIM_AXIS,
      yAxis: [
        { title: "Price", format: { prefix: "$" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "Volume", plot: [columnIn("Rising days"), columnIn("Falling days")] },
        { title: "OBV (M)", plot: [lineIn("OBV")] },
      ],
    }),
  summary: (shown, c) =>
    table(
      "Simulated daily close and volume with on-balance volume, the running total in millions (first 8 of 130 days).",
      ["Date", "Close", "Volume", "OBV (M)"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), num(Number(row[5])), Number(c.obv[i]).toFixed(2)]),
    ),
});

const AO_CODE = [
  "const middle = data.map((row) => (Number(row[2]) + Number(row[3])) / 2);",
  "const ao = middle.map((_, i) =>",
  "  [5, 34]",
  "    .map((n) => middle.slice(Math.max(0, i - n + 1), i + 1))",
  "    .map((w) => w.reduce((a, v) => a + v, 0) / w.length)",
  "    .reduce((fast, slow) => fast - slow),",
  ");",
  "const rising = ao.map((v, i) => (i && v >= ao[i - 1] ? Number(v.toFixed(2)) : null));",
  "const falling = ao.map((v, i) => (i && v >= ao[i - 1] ? null : Number(v.toFixed(2))));",
].join("\n");

const awesome = daily({
  columns: [
    ["Rising", "rising"],
    ["Falling", "falling"],
  ],
  compute: (b) => {
    const middle = b.map((row) => (Number(row[2]) + Number(row[3])) / 2);
    const ao = middle.map((_, i) =>
      [5, 34]
        .map((n) => middle.slice(Math.max(0, i - n + 1), i + 1))
        .map((w) => sum(w) / w.length)
        .reduce((fast, slow) => fast - slow),
    );
    return {
      ao,
      rising: ao.map((v, i) => (i && v >= ao[i - 1] ? round(v) : null)),
      falling: ao.map((v, i) => (i && v >= ao[i - 1] ? null : round(v))),
    };
  },
  code: AO_CODE,
  markers: {
    // Zero-line crossings (Z), saucers (S) and twin peaks (T), each on the day's bar.
    find: (b, c, start) => {
      const ao = c.ao.map(Number);
      const column = (i: number) => (c.rising[i] === null ? "Falling" : "Rising");
      const signals = ao.flatMap((v, i) => {
        if (i <= start) return [];
        const bullSaucer = v > 0 && ao[i - 1] > 0 && ao[i - 2] > 0 && ao[i - 2] < ao[i - 3] && ao[i - 1] < ao[i - 2] && v >= ao[i - 1];
        const bearSaucer = v < 0 && ao[i - 1] < 0 && ao[i - 2] < 0 && ao[i - 2] >= ao[i - 3] && ao[i - 1] >= ao[i - 2] && v < ao[i - 1];
        return [
          ...(v >= 0 !== ao[i - 1] >= 0 ? [mark(column(i), b[i], "Z", `Crosses ${v >= 0 ? "above" : "below"} zero: the 5-week average moves ${v >= 0 ? "above" : "below"} the 34-week one`)] : []),
          ...(bullSaucer || bearSaucer ? [mark(column(i), b[i], "S", bullSaucer ? "Bullish saucer: two falling bars, then a rising one, all above zero" : "Bearish saucer: two rising bars, then a falling one, all below zero")] : []),
        ];
      });
      const twins = [1, -1].flatMap((side) => {
        const at = ao.flatMap((v, i) => (i >= 2 && i + 2 < ao.length && side * v > side * ao[i - 1] && side * v > side * ao[i - 2] && side * v >= side * ao[i + 1] && side * v >= side * ao[i + 2] ? [i] : []));
        return at.slice(1).flatMap((p, k) => {
          const prev = at[k];
          const next = p + 1;
          if (next <= start || side * ao[p] >= side * ao[prev] || !ao.slice(prev, p + 1).every((x) => side * x > 0) || side * ao[next] >= side * ao[p]) return [];
          return [mark(column(next), b[next], "T", side > 0 ? "Bearish twin peaks: a lower second peak above zero, then a falling bar" : "Bullish twin peaks: a higher second low below zero, then a rising bar")];
        });
      });
      return [...signals, ...twins];
    },
    code: [
      "const signals = ao.flatMap((v, i) => {",
      "  if (i <= start) return [];",
      '  const value = rising[i] === null ? "Falling" : "Rising";',
      "  const bullSaucer = v > 0 && ao[i - 1] > 0 && ao[i - 2] > 0 && ao[i - 2] < ao[i - 3] && ao[i - 1] < ao[i - 2] && v >= ao[i - 1];",
      "  const bearSaucer = v < 0 && ao[i - 1] < 0 && ao[i - 2] < 0 && ao[i - 2] >= ao[i - 3] && ao[i - 1] >= ao[i - 2] && v < ao[i - 1];",
      "  return [",
      '    ...(v >= 0 !== ao[i - 1] >= 0 ? [{ value, time: data[i][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "Z", tooltext: `Crosses ${v >= 0 ? "above" : "below"} zero: the 5-week average moves ${v >= 0 ? "above" : "below"} the 34-week one` }] : []),',
      '    ...(bullSaucer || bearSaucer ? [{ value, time: data[i][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "S", tooltext: bullSaucer ? "Bullish saucer: two falling bars, then a rising one, all above zero" : "Bearish saucer: two rising bars, then a falling one, all below zero" }] : []),',
      "  ];",
      "});",
      "const twins = [1, -1].flatMap((side) => {",
      "  const at = ao.flatMap((v, i) => (i >= 2 && i + 2 < ao.length && side * v > side * ao[i - 1] && side * v > side * ao[i - 2] && side * v >= side * ao[i + 1] && side * v >= side * ao[i + 2] ? [i] : []));",
      "  return at.slice(1).flatMap((p, k) => {",
      "    const prev = at[k];",
      "    const next = p + 1;",
      "    if (next <= start || side * ao[p] >= side * ao[prev] || !ao.slice(prev, p + 1).every((x) => side * x > 0) || side * ao[next] >= side * ao[p]) return [];",
      '    const value = rising[next] === null ? "Falling" : "Rising";',
      '    return [{ value, time: data[next][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "T", tooltext: side > 0 ? "Bearish twin peaks: a lower second peak above zero, then a falling bar" : "Bullish twin peaks: a higher second low below zero, then a rising bar" }];',
      "  });",
      "});",
      "const markers = [...signals, ...twins];",
    ].join("\n"),
  },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "5:2" }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "Oscillator", plot: [columnIn("Rising"), columnIn("Falling")], referenceline: [{ label: "Zero line", value: 0 }] },
      ],
    }),
  summary: (shown, c) =>
    table(
      `Weekly close with the awesome oscillator: the 5-week minus the 34-week average of each week's midpoint (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "Oscillator", "Change"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), Number(c.rising[i] ?? c.falling[i]).toFixed(2), c.rising[i] === null ? "Falling" : "Rising"]),
    ),
});

const KELTNER_CODE = [
  "let ema = 0;",
  "let atr = 0;",
  "const keltner = close.map((c, i) => {",
  "  const prev = i ? close[i - 1] : c;",
  "  const range = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));",
  "  atr = i ? (atr * 13 + range) / 14 : range;",
  "  ema = i ? c * (2 / 21) + ema * (19 / 21) : c;",
  "  return [ema + 2 * atr, ema - 2 * atr, ema].map((v) => Number(v.toFixed(2)));",
  "});",
  "const upper = keltner.map((k) => k[0]);",
  "const lower = keltner.map((k) => k[1]);",
  "const ema20 = keltner.map((k) => k[2]);",
].join("\n");

const keltner = daily({
  columns: [
    ["Upper", "upper"],
    ["Lower", "lower"],
    ["EMA", "ema20"],
  ],
  compute: (b) => {
    const close = field(b, 4);
    const atr = trueRange(b);
    let ema = 0;
    const k = close.map((c, i) => {
      ema = i ? c * (2 / 21) + ema * (19 / 21) : c;
      return [ema + 2 * atr[i], ema - 2 * atr[i], ema].map(round);
    });
    return { upper: k.map((x) => x[0]), lower: k.map((x) => x[1]), ema20: k.map((x) => x[2]) };
  },
  code: KELTNER_CODE,
  markers: {
    // The first close outside the channel after ten closes inside it.
    find: (b, c, start) => {
      const side = field(b, 4).map((v, i) => (v > Number(c.upper[i]) ? 1 : v < Number(c.lower[i]) ? -1 : 0));
      return b.flatMap((row, i) =>
        i > start && side[i] !== 0 && side.slice(i - 10, i).every((x) => x === 0)
          ? [mark("Close", row, side[i] > 0 ? "↑" : "↓", `First close ${side[i] > 0 ? "above" : "below"} the channel after ten weeks inside it`)]
          : [],
      );
    },
    code: [
      "const side = close.map((v, i) => (v > upper[i] ? 1 : v < lower[i] ? -1 : 0));",
      "const markers = data.flatMap((row, i) =>",
      "  i > start && side[i] !== 0 && side.slice(i - 10, i).every((x) => x === 0)",
      '    ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: side[i] > 0 ? "↑" : "↓", tooltext: `First close ${side[i] > 0 ? "above" : "below"} the channel after ten weeks inside it` }]',
      "    : [],",
      ");",
    ].join("\n"),
  },
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.palette[2], ctx.palette[3]], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.lower, shown.map((r) => r[3])), plot: [bandIn("Keltner Channels", "Upper", "Lower"), CANDLES, lineIn("EMA")] }],
    }),
  summary: (shown, c) =>
    table(
      `Weekly close with the 20-week exponential average and lines two average true ranges either side (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "EMA", "Upper", "Lower"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), ...[c.ema20, c.upper, c.lower].map((s) => Number(s[i]).toFixed(2))]),
    ),
});

const PRICE_CHANNEL_CODE = [
  "const upper = high.map((_, i) => Math.max(...high.slice(Math.max(0, i - 20), Math.max(1, i))));",
  "const lower = low.map((_, i) => Math.min(...low.slice(Math.max(0, i - 20), Math.max(1, i))));",
  "const middle = upper.map((u, i) => Number(((u + lower[i]) / 2).toFixed(2)));",
].join("\n");

const priceChannels = daily({
  columns: [
    ["Upper", "upper"],
    ["Lower", "lower"],
    ["Middle", "middle"],
  ],
  compute: (b) => {
    const [high, low] = [2, 3].map((k) => field(b, k));
    const upper = high.map((_, i) => Math.max(...high.slice(Math.max(0, i - 20), Math.max(1, i))));
    const lower = low.map((_, i) => Math.min(...low.slice(Math.max(0, i - 20), Math.max(1, i))));
    return { upper, lower, middle: upper.map((u, i) => round((u + lower[i]) / 2)) };
  },
  code: PRICE_CHANNEL_CODE,
  markers: {
    // A close beyond the channel, marked when it breaks the other way from the last one.
    find: (b, c, start) => {
      const side = field(b, 4).map((v, i) => (v > Number(c.upper[i]) ? 1 : v < Number(c.lower[i]) ? -1 : 0));
      return b.flatMap((row, i) => {
        if (i <= start || side[i] === 0 || side[i] === lastSide(side, i)) return [];
        return [mark("Close", row, side[i] > 0 ? "↑" : "↓", side[i] > 0 ? "Breakout: the close tops the highest high of the 20 weeks before" : "Breakdown: the close falls under the lowest low of the 20 weeks before")];
      });
    },
    code: [
      "const side = close.map((v, i) => (v > upper[i] ? 1 : v < lower[i] ? -1 : 0));",
      "const markers = data.flatMap((row, i) => {",
      "  if (i <= start || side[i] === 0 || side[i] === side.slice(0, i).reverse().find((x) => x !== 0)) return [];",
      "  return [{",
      '    value: "Close",',
      "    time: row[0],",
      '    timeformat: "%Y-%m-%d",',
      '    type: "pin",',
      '    identifier: side[i] > 0 ? "↑" : "↓",',
      '    tooltext: side[i] > 0 ? "Breakout: the close tops the highest high of the 20 weeks before" : "Breakdown: the close falls under the lowest low of the 20 weeks before",',
      "  }];",
      "});",
    ].join("\n"),
  },
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.palette[4], ctx.palette[2]], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.lower, shown.map((r) => r[3])), plot: [bandIn("Price channel", "Upper", "Lower"), CANDLES, lineIn("Middle")] }],
    }),
  summary: (shown, c) =>
    table(
      `Weekly candles with the highest high and lowest low of the 20 weeks before (first 8 of ${shown.length} weeks).`,
      ["Week of", "High", "Low", "Upper", "Lower"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[2]).toFixed(2), Number(row[3]).toFixed(2), Number(c.upper[i]).toFixed(2), Number(c.lower[i]).toFixed(2)]),
    ),
});

const ZIGZAG_CODE = [
  "const turns = [start];",
  "let extreme = start;",
  "let direction = 0;",
  "close.forEach((c, i) => {",
  "  if (i <= start) return;",
  "  const e = close[extreme];",
  "  if (direction === 0) {",
  "    direction = c >= close[start] * 1.03 ? 1 : c <= close[start] * 0.97 ? -1 : 0;",
  "    if (direction) extreme = i;",
  "  } else if (direction === 1 ? c > e : c < e) {",
  "    extreme = i;",
  "  } else if (direction === 1 ? c <= e * 0.97 : c >= e * 1.03) {",
  "    turns.push(extreme);",
  "    direction = -direction;",
  "    extreme = i;",
  "  }",
  "});",
  "turns.push(close.length - 1);",
  "const zigzag = close.map((c, i) => (turns.includes(i) ? c : null));",
].join("\n");

const zigZag = daily({
  columns: [["Zig zag", "zigzag"]],
  compute: (b, start) => {
    const close = field(b, 4);
    const turns = [start];
    let extreme = start;
    let direction = 0;
    close.forEach((c, i) => {
      if (i <= start) return;
      const e = close[extreme];
      if (direction === 0) {
        direction = c >= close[start] * 1.03 ? 1 : c <= close[start] * 0.97 ? -1 : 0;
        if (direction) extreme = i;
      } else if (direction === 1 ? c > e : c < e) {
        extreme = i;
      } else if (direction === 1 ? c <= e * 0.97 : c >= e * 1.03) {
        turns.push(extreme);
        direction = -direction;
        extreme = i;
      }
    });
    turns.push(close.length - 1);
    return { zigzag: close.map((c, i) => (turns.includes(i) ? c : null)) };
  },
  code: ZIGZAG_CODE,
  markers: {
    // Each turn after the first day, compared with the turn of the same kind before it.
    find: (b, c, start) => {
      const close = field(b, 4);
      const at = c.zigzag.flatMap((v, i) => (v === null || i < start ? [] : [i]));
      return at.slice(1).map((t, k) => {
        const prev = at[k];
        const peak = close[t] > close[prev];
        const change = (close[t] / close[prev] - 1) * 100;
        const same = k >= 1 ? close[at[k - 1]] : null;
        const kind =
          k + 2 === at.length ? "Latest close, not yet a confirmed turn" : same === null ? (peak ? "High" : "Low") : peak ? (close[t] > same ? "Higher high" : "Lower high") : close[t] > same ? "Higher low" : "Lower low";
        return mark("Zig zag", b[t], peak ? "H" : "L", `${kind}: ¥${close[t].toFixed(2)}, ${change > 0 ? "+" : ""}${change.toFixed(1)}% from the last turn`);
      });
    },
    code: [
      "const turnDays = zigzag.flatMap((v, i) => (v === null || i < start ? [] : [i]));",
      "const markers = turnDays.slice(1).map((t, k) => {",
      "  const prev = turnDays[k];",
      "  const peak = close[t] > close[prev];",
      "  const change = (close[t] / close[prev] - 1) * 100;",
      "  const same = k >= 1 ? close[turnDays[k - 1]] : null;",
      "  const kind =",
      '    k + 2 === turnDays.length ? "Latest close, not yet a confirmed turn" : same === null ? (peak ? "High" : "Low") : peak ? (close[t] > same ? "Higher high" : "Lower high") : close[t] > same ? "Higher low" : "Lower low";',
      '  return { value: "Zig zag", time: data[t][0], timeformat: "%Y-%m-%d", type: "pin", identifier: peak ? "H" : "L", tooltext: `${kind}: ¥${close[t].toFixed(2)}, ${change > 0 ? "+" : ""}${change.toFixed(1)}% from the last turn` };',
      "});",
    ].join("\n"),
  },
  dataSource: (ctx, shown) =>
    stockSource(ctx, [ctx.palette[1]], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), connectNullData: true, plot: [CANDLES, { ...lineIn("Zig zag"), connectNullData: true }] }],
    }),
  summary: (shown, c) =>
    table(
      "Weekly closes where the rate turned by 3% or more.",
      ["Week of", "Close"],
      shown.flatMap((row, i) => (c.zigzag[i] === null ? [] : [[String(row[0]), Number(row[4]).toFixed(2)]])),
    ),
});

/** The rule's average: the 10 weekly closes up to and including each week. */
const RULE_WEEKS = 10;
/** The dollars the rule holds. */
const HELD = 10_000;

/**
 * A simple rule on the dollar's weekly close in yen: hold $10,000 through each week that follows a close above the
 * 10-week average, and nothing otherwise. Each week's result in yen, split into gains and losses, and the running total;
 * pins mark the best and worst week.
 */
const profitAndLoss: Builder = (ctx) => {
  const set = realSet(ctx);
  const weeks = WEEKS.map((w): [string, number] => [w[0], w[4]]);
  const start = weeks.findIndex(([week]) => week === set.data.first);
  const printed = weeks.slice(start - RULE_WEEKS);
  const from = RULE_WEEKS;
  const close = printed.map(([, rate]) => rate);
  const average = close.map((_, i) => sum(close.slice(Math.max(0, i - RULE_WEEKS + 1), i + 1)) / Math.min(i + 1, RULE_WEEKS));
  let total = 0;
  const rows = printed.slice(from).map(([date], k) => {
    const i = from + k;
    const v = close[i - 1] > average[i - 1] ? Math.round((close[i] - close[i - 1]) * HELD) : 0;
    total += v;
    return [date, v > 0 ? v : null, v < 0 ? v : null, total];
  });
  const results = rows.map((row) => Number(row[1] ?? row[2] ?? 0));
  const best = results.reduce((b, v, i) => (v > results[b] ? i : b), 0);
  const worst = results.reduce((b, v, i) => (v < results[b] ? i : b), 0);
  const markers = [
    { value: "Gain", time: String(rows[best][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "+", tooltext: `Best week: a gain of ¥${results[best].toLocaleString("en-US")}` },
    { value: "Loss", time: String(rows[worst][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "-", tooltext: `Worst week: a loss of ¥${Math.abs(results[worst]).toLocaleString("en-US")}` },
  ];
  const held = rows.filter((row) => row[1] !== null || row[2] !== null).length;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[3], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true }, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [
          { title: "Running total", format: { prefix: "¥" }, plot: [{ type: "area", value: "Running total" }] },
          { title: "Each week", format: { prefix: "¥" }, plot: [columnIn("Gain"), columnIn("Loss")] },
        ],
        datamarker: markers,
      }),
      timeseries: { schema: [DATE, ...["Gain", "Loss", "Running total"].map((name) => ({ name, type: "number" }))], rows },
      code: {
        before: "",
        rows: printed,
        after: [
          `const from = ${RULE_WEEKS};`,
          "const close = data.map((row) => Number(row[1]));",
          `const average = close.map((_, i) => close.slice(Math.max(0, i - ${RULE_WEEKS - 1}), i + 1).reduce((a, v) => a + v, 0) / Math.min(i + 1, ${RULE_WEEKS}));`,
          "let total = 0;",
          "const table = data.slice(from).map((row, k) => {",
          "  const i = from + k;",
          `  const v = close[i - 1] > average[i - 1] ? Math.round((close[i] - close[i - 1]) * ${HELD}) : 0;`,
          "  total += v;",
          "  return [row[0], v > 0 ? v : null, v < 0 ? v : null, total];",
          "});",
          "const results = table.map((row) => Number(row[1] ?? row[2] ?? 0));",
          "const best = results.reduce((b, v, i) => (v > results[b] ? i : b), 0);",
          "const worst = results.reduce((b, v, i) => (v < results[b] ? i : b), 0);",
          "const markers = [",
          '  { value: "Gain", time: String(table[best][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "+", tooltext: `Best week: a gain of ¥${results[best].toLocaleString("en-US")}` },',
          '  { value: "Loss", time: String(table[worst][0]), timeformat: "%Y-%m-%d", type: "pin", identifier: "-", tooltext: `Worst week: a loss of ¥${Math.abs(results[worst]).toLocaleString("en-US")}` },',
          "];",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", datamarker: "markers" },
      },
    },
    table: table(
      `The rule's result each week in yen, and the running total. It held dollars in ${held} of ${rows.length} weeks (first 8 shown).`,
      ["Week of", "Close", "Each week", "Running total"],
      firstRows(rows).map((row, k) => [String(row[0]), `¥${close[from + k].toFixed(2)}`, `¥${results[k].toLocaleString("en-US")}`, `¥${Number(row[3]).toLocaleString("en-US")}`]),
    ),
    ...cited(set),
  };
};

/** The Brent price's monthly date, as FusionTime reads it. */
const MONTH = { name: "Month", type: "date", format: "%Y-%m" };

/**
 * Brent crude oil's monthly average price since 1987, on a plain axis and on a logarithmic one. Pins mark the bottom of
 * each fall of 40% or more: a fall starts at the highest price since the last bottom, and ends once the price is half as
 * high again as its low. On the plain axis the early falls look tiny; on the log axis a fall of the same share looks the
 * same size.
 */
const logPrice: Builder = (ctx) => {
  const set = realSet(ctx);
  const [y, m] = BRENT_MONTHLY.first.split("-").map(Number);
  const printed = BRENT_MONTHLY.values.map((v, i) => [`${y + Math.floor((m - 1 + i) / 12)}-${String(((m - 1 + i) % 12) + 1).padStart(2, "0")}`, v]);
  const price = printed.map((row) => Number(row[1]));
  // The same price twice: once for the plain axis and once for the log axis, so each panel has its own colour.
  const rows = printed.map((row) => [...row, row[1]]);
  const falls: [number, number][] = [];
  let peak = 0;
  let trough = -1;
  price.forEach((p, i) => {
    if (trough < 0) {
      if (p > price[peak]) peak = i;
      else if (p <= price[peak] * 0.6) trough = i;
    } else if (p < price[trough]) trough = i;
    else if (p >= price[trough] * 1.5) {
      falls.push([peak, trough]);
      peak = i;
      trough = -1;
    }
  });
  if (trough >= 0) falls.push([peak, trough]);
  const markers = falls.flatMap(([from, i]) => {
    const tooltext = `A fall of ${Math.round((1 - price[i] / price[from]) * 100)}%, from $${price[from].toFixed(2)} in ${rows[from][0]} to $${price[i].toFixed(2)} a barrel`;
    return ["Brent", "Brent on a log scale"].map((value) => ({ value, time: String(rows[i][0]), timeformat: "%Y-%m", type: "pin", identifier: "↓", tooltext }));
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[2], ctx.palette[3]], { multiCanvas: true }, {
        ...realHeading(ctx),
        xAxis: { binning: { year: [], month: [1], week: [], day: [], hour: [], minute: [], second: [] } },
        yAxis: [
          { title: "Dollars a barrel", format: { prefix: "$" }, plot: [lineIn("Brent")] },
          { type: "log", title: "Log scale", format: { prefix: "$" }, plot: [lineIn("Brent on a log scale")] },
        ],
        datamarker: markers,
      }),
      timeseries: { schema: [MONTH, ...["Brent", "Brent on a log scale"].map((name) => ({ name, type: "number" }))], rows },
      code: {
        before: "",
        rows: printed,
        after: [
          "const table = data.map((row) => [...row, row[1]]);",
          "const price = data.map((row) => Number(row[1]));",
          "const falls = [];",
          "let peak = 0;",
          "let trough = -1;",
          "for (let i = 0; i < price.length; i += 1) {",
          "  const p = price[i];",
          "  if (trough < 0) {",
          "    if (p > price[peak]) peak = i;",
          "    else if (p <= price[peak] * 0.6) trough = i;",
          "  } else if (p < price[trough]) trough = i;",
          "  else if (p >= price[trough] * 1.5) {",
          "    falls.push([peak, trough]);",
          "    peak = i;",
          "    trough = -1;",
          "  }",
          "}",
          "if (trough >= 0) falls.push([peak, trough]);",
          "const markers = falls.flatMap(([from, i]) => {",
          "  const tooltext = `A fall of ${Math.round((1 - price[i] / price[from]) * 100)}%, from $${price[from].toFixed(2)} in ${data[from][0]} to $${price[i].toFixed(2)} a barrel`;",
          '  return ["Brent", "Brent on a log scale"].map((value) => ({ value, time: String(data[i][0]), timeformat: "%Y-%m", type: "pin", identifier: "↓", tooltext }));',
          "});",
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", datamarker: "markers" },
      },
    },
    table: table(
      `Brent's monthly average spot price in US dollars a barrel, every January from ${y + 1}, and the falls of 40% or more the chart marks.`,
      ["Month", "Price", "Note"],
      [
        ...printed.filter((row) => String(row[0]).endsWith("-01")).map((row) => [String(row[0]), `$${Number(row[1]).toFixed(2)}`, ""]),
        ...markers.filter((_, k) => k % 2 === 0).map((mk) => [mk.time, `$${price[printed.findIndex((row) => row[0] === mk.time)].toFixed(2)}`, mk.tooltext]),
      ].sort((a, b) => a[0].localeCompare(b[0])),
    ),
    ...cited(set),
  };
};

/** Point and figure, ¥1 boxes and a 3-box reversal, from each day's high and low: for daily rates, the rate itself. */
function pointAndFigure(rows: Bar[]) {
  const [first, ...rest] = rows;
  const columns = [{ rising: true, from: Math.floor(Number(first[3])), to: Math.floor(Number(first[2])) }];
  rest.forEach((row) => {
    const high = Number(row[2]);
    const low = Number(row[3]);
    const col = columns[columns.length - 1];
    if (col.rising) {
      if (Math.floor(high) > col.to) col.to = Math.floor(high);
      else if (low <= col.to - 3) columns.push({ rising: false, from: col.to - 1, to: Math.ceil(low) });
    } else if (Math.ceil(low) < col.to) col.to = Math.ceil(low);
    else if (high >= col.to + 3) columns.push({ rising: true, from: col.to + 1, to: Math.floor(high) });
  });
  return columns;
}

const PNF_CODE = [
  "const [first, ...rest] = rates;",
  "const columns = [{ rising: true, from: Math.floor(first), to: Math.floor(first) }];",
  "rest.forEach((rate) => {",
  "  const [high, low] = [rate, rate];",
  "  const col = columns[columns.length - 1];",
  "  if (col.rising) {",
  "    if (Math.floor(high) > col.to) col.to = Math.floor(high);",
  "    else if (low <= col.to - 3) columns.push({ rising: false, from: col.to - 1, to: Math.ceil(low) });",
  "  } else if (Math.ceil(low) < col.to) col.to = Math.ceil(low);",
  "  else if (high >= col.to + 3) columns.push({ rising: true, from: col.to + 1, to: Math.floor(high) });",
  "});",
  "const [xs, os] = [true, false].map((rising) =>",
  "  columns.flatMap((col, i) =>",
  "    col.rising === rising ? Array.from({ length: Math.abs(col.to - col.from) + 1 }, (_, j) => ({ x: i + 1, y: Math.min(col.from, col.to) + j })) : [],",
  "  ),",
  ");",
  "const signals = columns.flatMap((col, i) => {",
  "  if (i < 2) return [];",
  "  const before = columns[i - 2].to;",
  "  if (col.rising && col.to > before) return [{ x: i + 1, y: before + 1, rising: true }];",
  "  if (!col.rising && col.to < before) return [{ x: i + 1, y: before - 1, rising: false }];",
  "  return [];",
  "});",
].join("\n");

/**
 * The classic signals: a column of X that rises above the last column of X (a double top), or a column of O that falls
 * below the last column of O (a double bottom). Each is the first box beyond the earlier column.
 */
const pnfSignals = (columns: { rising: boolean; to: number }[]) =>
  columns.flatMap((col, i) => {
    if (i < 2) return [];
    const before = columns[i - 2].to;
    if (col.rising && col.to > before) return [{ x: i + 1, y: before + 1, rising: true }];
    if (!col.rising && col.to < before) return [{ x: i + 1, y: before - 1, rising: false }];
    return [];
  });
const signalText = (s: { x: number; y: number; rising: boolean }) =>
  s.rising ? `Double top: column ${s.x} rises above the last X column at ¥${s.y}` : `Double bottom: column ${s.x} falls below the last O column at ¥${s.y}`;

const pnf: Builder = (ctx) => {
  const set = realSet(ctx);
  const rates = ratesFrom("JPY", set.data.first);
  const columns = pointAndFigure(rates.map(([date, rate]): Bar => [date, rate, rate, rate, rate]));
  const boxesOf = (rising: boolean) =>
    columns.flatMap((col, i) =>
      col.rising === rising ? Array.from({ length: Math.abs(col.to - col.from) + 1 }, (_, j) => ({ x: i + 1, y: Math.min(col.from, col.to) + j })) : [],
    );
  const xs = boxesOf(true);
  const os = boxesOf(false);
  const signals = pnfSignals(columns);
  const ys = [...xs, ...os].map((b) => b.y);
  const [bottom, top] = [Math.min(...ys) - 1, Math.max(...ys) + 1];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          showValues: "1",
          valuePosition: "middle",
          valueFontSize: "11",
          valueFontBold: "1",
          xAxisMinValue: "0.5",
          xAxisMaxValue: str(columns.length + 0.5),
          adjustVDiv: "0",
          yAxisMinValue: str(bottom),
          yAxisMaxValue: str(top),
          // One grid line for every ¥1 box, with a price label on every fifth.
          adjustDiv: "0",
          numDivLines: str(top - bottom - 1),
          yAxisValuesStep: "5",
          showXAxisValues: "0",
          vDivLineAlpha: "0",
          ...copyAttrs(set.copy),
          showLegend: "1",
        }),
        categories: [{ category: [{ label: " ", x: "0" }] }],
        dataset: [
          {
            seriesname: "Rising (X)",
            color: ctx.tone.gain,
            anchoralpha: "0",
            anchorbgalpha: "0",
            anchorradius: "1",
            data: xs.map((b) => ({ x: String(b.x), y: String(b.y), displayvalue: "X", valuefontcolor: ctx.tone.gain, tooltext: `Column ${b.x}, rising<br/>¥${b.y}` })),
          },
          {
            seriesname: "Falling (O)",
            color: ctx.tone.loss,
            anchorsides: "1",
            anchorradius: "4",
            anchorbgcolor: ctx.tone.loss,
            anchorbgalpha: "0",
            anchorbordercolor: ctx.tone.loss,
            anchorborderthickness: "2",
            data: os.map((b) => ({ x: String(b.x), y: String(b.y), showvalue: "0", tooltext: `Column ${b.x}, falling<br/>¥${b.y}` })),
          },
          {
            seriesname: "Breakout box",
            color: ctx.palette[7],
            anchorsides: "4",
            anchorstartangle: "45",
            anchorradius: "9",
            anchorbgcolor: ctx.palette[7],
            anchorbgalpha: "0",
            anchorbordercolor: ctx.palette[7],
            anchorborderthickness: "2",
            data: signals.map((b) => ({ x: String(b.x), y: String(b.y), showvalue: "0", tooltext: signalText(b) })),
          },
        ],
      },
      code: {
        before: [
          `const rates = ${JSON.stringify(rates.map(([, rate]) => rate))};`,
          PNF_CODE,
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    {",
            '      seriesname: "Rising (X)",',
            `      color: "${ctx.tone.gain}",`,
            '      anchoralpha: "0",',
            '      anchorbgalpha: "0",',
            '      anchorradius: "1",',
            `      data: xs.map((b) => ({ x: String(b.x), y: String(b.y), displayvalue: "X", valuefontcolor: "${ctx.tone.gain}", tooltext: \`Column \${b.x}, rising<br/>¥\${b.y}\` })),`,
            "    },",
            "    {",
            '      seriesname: "Falling (O)",',
            `      color: "${ctx.tone.loss}",`,
            '      anchorsides: "1",',
            '      anchorradius: "4",',
            `      anchorbgcolor: "${ctx.tone.loss}",`,
            '      anchorbgalpha: "0",',
            `      anchorbordercolor: "${ctx.tone.loss}",`,
            '      anchorborderthickness: "2",',
            '      data: os.map((b) => ({ x: String(b.x), y: String(b.y), showvalue: "0", tooltext: `Column ${b.x}, falling<br/>¥${b.y}` })),',
            "    },",
            "    {",
            '      seriesname: "Breakout box",',
            `      color: "${ctx.palette[7]}",`,
            '      anchorsides: "4",',
            '      anchorstartangle: "45",',
            '      anchorradius: "9",',
            `      anchorbgcolor: "${ctx.palette[7]}",`,
            '      anchorbgalpha: "0",',
            `      anchorbordercolor: "${ctx.palette[7]}",`,
            '      anchorborderthickness: "2",',
            "      data: signals.map((b) => ({",
            "        x: String(b.x),",
            "        y: String(b.y),",
            '        showvalue: "0",',
            "        tooltext: b.rising ? `Double top: column ${b.x} rises above the last X column at ¥${b.y}` : `Double bottom: column ${b.x} falls below the last O column at ¥${b.y}`,",
            "      })),",
            "    },",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `Columns of ¥1 boxes from ${rates.length} daily rates: X while the rate rises, O while it falls. A new column starts after a 3-box reversal.`,
      ["Column", "Direction", "From", "To"],
      columns.map((col, i) => [String(i + 1), col.rising ? "Rising (X)" : "Falling (O)", `¥${col.from}`, `¥${col.to}`]),
    ),
    ...cited(set),
  };
};

/* The classic price charts, on the same weekly candles of the dollar in yen. */

/** Candles on the standard candlestick type: one a week, with every other month written under its first week. */
const candlestickChart: Builder = (ctx) => {
  const set = realSet(ctx);
  const shown = WEEKS.slice(WEEKS.findIndex((row) => row[0] === set.data.first));
  const month = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          xAxisName: "Week",
          showVolumeChart: "0",
          PYAxisMinValue: str(Math.floor(Math.min(...shown.map((row) => row[3])) / 2) * 2 - 2),
          PYAxisMaxValue: str(Math.ceil(Math.max(...shown.map((row) => row[2])) / 2) * 2 + 2),
          bearBorderColor: ctx.tone.loss,
          bearFillColor: ctx.tone.loss,
          bullBorderColor: ctx.tone.gain,
          bullFillColor: ctx.tone.gain,
          plotToolText: "<b>$label</b><br/>Open $openDataValue, high $highDataValue<br/>Low $lowDataValue, close $closeDataValue",
        }),
        categories: [{ category: shown.flatMap((row, i) => ((i === 0 || row[0].slice(5, 7) !== shown[i - 1][0].slice(5, 7)) && Number(row[0].slice(5, 7)) % 2 === 1 ? [{ label: month(row[0]), x: str(i + 1) }] : [])) }],
        dataset: [{ data: shown.map((row, i) => ({ x: str(i + 1), open: str(row[1]), high: str(row[2]), low: str(row[3]), close: str(row[4]), tooltext: `<b>Week of ${row[0]}</b><br/>Open ¥${row[1]}, high ¥${row[2]}<br/>Low ¥${row[3]}, close ¥${row[4]}` })) }],
      },
    },
    table: table(
      `Weekly candles of the dollar in yen, from the Federal Reserve's daily noon rates (${shown.length} weeks).`,
      ["Week of", ...OHLC],
      shown.map((row) => priceCells(row)),
    ),
    ...cited(set),
  };
};

const PRICE_VALUE = { open: "Open", high: "High", low: "Low", close: "Close" };

/** Weekly price bars: a tick left for the open, a tick right for the close. */
const ohlcChart: Builder = (ctx) => {
  const set = realSet(ctx);
  const shown = WEEKS.slice(WEEKS.findIndex((row) => row[0] === set.data.first));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [], {}, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [{ plot: { type: "ohlc", name: "Yen per dollar", value: PRICE_VALUE }, title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])) }],
      }),
      timeseries: { schema: [DATE, ...OHLC.map((name) => ({ name, type: "number" }))], rows: shown },
    },
    table: table(`Weekly open, high, low and close (first 8 of ${shown.length} weeks).`, ["Week of", ...OHLC], firstRows(shown).map((row) => priceCells(row))),
    ...cited(set),
  };
};

const AVERAGE = "10-week average";

/** Weekly candles with the average of the last ten closes; the weeks before the first shown start it off. */
const movingAverage = daily({
  columns: [[AVERAGE, "average"]],
  compute: (b) => {
    const close = field(b, 4);
    return { average: close.map((_, i) => (i < 9 ? null : round(sum(close.slice(i - 9, i + 1)) / 10))) };
  },
  code: "const average = close.map((_, i) => (i < 9 ? null : Number((close.slice(i - 9, i + 1).reduce((a, v) => a + v, 0) / 10).toFixed(2))));",
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.palette[2]], {}, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(c.average, shown.map((r) => r[3])), plot: [CANDLES, lineIn(AVERAGE)] }],
    }),
  summary: (shown, c) =>
    table(
      `Weekly candles with a ${AVERAGE} of the close (first 8 of ${shown.length} weeks).`,
      ["Week of", ...OHLC, AVERAGE],
      firstRows(shown).map((row, i) => [...priceCells(row), Number(c.average[i]).toFixed(2)]),
    ),
});

/** The weekly close as a kagi line: thick while it rises past the last high, thin while it falls past the last low. */
const kagiChart: Builder = (ctx) => {
  const set = realSet(ctx);
  const weeks = WEEKS.slice(WEEKS.findIndex((row) => row[0] === set.data.first));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          xAxisName: "Week",
          reversalPercentage: "1",
          rallyColor: ctx.tone.gain,
          declineColor: ctx.tone.loss,
          rallyThickness: "3",
          declineThickness: "1.5",
          showValues: "0",
          labelStep: "13",
          numVisiblePlot: str(weeks.length),
          yAxisMinValue: str(Math.floor(Math.min(...weeks.map((row) => row[4])) / 5) * 5),
          yAxisMaxValue: str(Math.ceil(Math.max(...weeks.map((row) => row[4])) / 5) * 5),
        }),
        data: weeks.map((row) => ({ label: `${dayText(row[0])} ${row[0].slice(2, 4)}`, value: str(row[4]) })),
      },
    },
    table: table(
      `The dollar's weekly close in yen, the last of each week's Federal Reserve noon rates (${weeks.length} weeks).`,
      ["Week of", "Close"],
      weeks.map((row) => [row[0], `¥${row[4].toFixed(2)}`]),
    ),
    ...cited(set),
  };
};

const builders: Record<string, Builder> = {
  candlestick: candlestickChart,
  "ohlc-chart": ohlcChart,
  "candlestick-with-moving-average": movingAverage,
  kagi: kagiChart,
  "bollinger-bands": bollingerBands,
  "money-flow-chart": moneyFlow,
  rsi: rsiChart,
  macd: macdChart,
  "technical-analysis-dashboard": dashboard,
  "performance-comparison": performance,
  "stock-events-and-levels": eventsAndLevels,
  "intraday-with-vwap": intraday,
  "heikin-ashi": heikin,
  "depth-chart": depthChart,
  "volume-profile": profile,
  "market-map": marketMap,
  "monthly-returns-heat-map": monthlyReturns,
  "moving-average-crossover": crossover,
  "stochastic-oscillator": stochastic,
  "ichimoku-cloud": ichimoku,
  "fibonacci-retracement": fibonacci,
  supertrend,
  "trend-channel": trendChannel,
  "drawdown-chart": drawdown,
  "order-book": orderBook,
  "renko-chart": renkoChart,
  "relative-rotation-graph": rotation,
  "hollow-candlestick": hollow,
  "weekly-data-grouping": weekly,
  "average-true-range": averageTrueRange,
  "on-balance-volume": onBalanceVolume,
  "awesome-oscillator": awesome,
  "keltner-channels": keltner,
  "price-channels": priceChannels,
  "zig-zag": zigZag,
  "cumulative-profit-and-loss": profitAndLoss,
  "logarithmic-price": logPrice,
  "point-and-figure": pnf,
};

/** Every FusionTime stock chart gets a crosshair that follows the pointer. */
const withCrosshair =
  (build: Builder): Builder =>
  (ctx) => {
    const demo = build(ctx);
    return demo.config.type === "timeseries" ? { ...demo, config: { ...demo.config, live: crosshair(ctx) } } : demo;
  };

export const variants: Record<string, Builder> = Object.fromEntries(Object.entries(builders).map(([slug, build]) => [slug, withCrosshair(build)]));
