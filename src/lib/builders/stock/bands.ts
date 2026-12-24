import { table } from "@/lib/builders/shared";
import type { Bar } from "@/lib/builders/stock-data";
import { sum } from "@/lib/math";
import { CANDLES, OHLC, WEEKS_CODE, WEEK_AXIS, bandIn, daily, field, firstRows, floorOf, lastSide, lineIn, mark, priceCells, round, stockSource, tail, weekOf } from "@/lib/builders/stock/shared";

/* Bands and channels drawn around the price, and the average true range they build on. */

export function bollinger(close: number[]) {
  const windows = close.map((_, i) => tail(close, i, 20));
  const average = windows.map((w) => sum(w) / w.length);
  const spread = windows.map((w, i) => Math.sqrt(sum(w.map((v) => (v - average[i]) ** 2)) / w.length));
  return {
    bandUpper: average.map((a, i) => round(a + 2 * spread[i])),
    bandLower: average.map((a, i) => round(a - 2 * spread[i])),
    average: average.map(round),
  };
}
export const BOLLINGER_CODE = [
  "const windows = close.map((_, i) => close.slice(Math.max(0, i - 19), i + 1));",
  "const mean = windows.map((w) => w.reduce((a, v) => a + v, 0) / w.length);",
  "const spread = windows.map((w, i) => Math.sqrt(w.reduce((a, v) => a + (v - mean[i]) ** 2, 0) / w.length));",
  "const bandUpper = mean.map((m, i) => Number((m + 2 * spread[i]).toFixed(2)));",
  "const bandLower = mean.map((m, i) => Number((m - 2 * spread[i]).toFixed(2)));",
  "const average = mean.map((m) => Number(m.toFixed(2)));",
].join("\n");

export const bollingerBands = daily({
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

export const trendChannel = daily({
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

export const averageTrueRange = daily({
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

export const keltner = daily({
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

export const priceChannels = daily({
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
