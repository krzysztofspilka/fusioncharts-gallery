import { table } from "@/lib/builders/shared";
import type { Bar } from "@/lib/builders/stock-data";
import { sum } from "@/lib/math";
import { CANDLES, OHLC, WEEK_AXIS, bandIn, daily, field, firstRows, floorOf, lastSide, lineIn, mark, priceCells, round, stockSource } from "@/lib/builders/stock/shared";

/* Trend indicators drawn on the price: moving averages, their crossings, and levels the trend turns at. */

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

export const crossover = daily({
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

const ICHIMOKU_CODE = [
  "const levels = close.map((_, i) =>",
  "  [9, 26, 52].map((n) => (Math.max(...high.slice(Math.max(0, i - n + 1), i + 1)) + Math.min(...low.slice(Math.max(0, i - n + 1), i + 1))) / 2),",
  ");",
  "const conversion = levels.map((m) => Number(m[0].toFixed(2)));",
  "const base = levels.map((m) => Number(m[1].toFixed(2)));",
  "const spanA = levels.map((_, i) => Number(((levels[Math.max(0, i - 26)][0] + levels[Math.max(0, i - 26)][1]) / 2).toFixed(2)));",
  "const spanB = levels.map((_, i) => Number(levels[Math.max(0, i - 26)][2].toFixed(2)));",
].join("\n");

export const ichimoku = daily({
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

export const fibonacci = daily({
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

export const supertrend = daily({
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

export const zigZag = daily({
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

const AVERAGE = "10-week average";

/** Weekly candles with the average of the last ten closes; the weeks before the first shown start it off. */
export const movingAverage = daily({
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
