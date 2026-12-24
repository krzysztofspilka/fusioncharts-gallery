import { mix, surface, table, type BuildContext } from "@/lib/builders/shared";
import type { Bar } from "@/lib/builders/stock-data";
import { sum } from "@/lib/math";
import { CANDLES, WEEKS_CODE, WEEK_AXIS, bandIn, columnIn, daily, field, firstRows, floorOf, lineIn, mark, round, stockSource, turns, weekOf, type Marker, type Series } from "@/lib/builders/stock/shared";
import { BOLLINGER_CODE, bollinger } from "@/lib/builders/stock/bands";

/* Momentum oscillators drawn under the price, and the dashboard that pairs them with Bollinger Bands. */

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

/** The 30 to 70 (or 20 to 80) band of an oscillator: a light neutral fill, so the normal range does not read as a warning. */
const normalZone = (ctx: BuildContext, low: number, high: number) => ({
  label: `Normal range, ${low} to ${high}`,
  valuemin: low,
  valuemax: high,
  style: { marker: { fill: ctx.palette[1], "fill-opacity": 0.08, stroke: ctx.palette[1], "stroke-opacity": 0.3 } },
});

export const rsiChart = daily({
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

export const macdChart = daily({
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

export const dashboard = daily({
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

export const stochastic = daily({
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

export const awesome = daily({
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
