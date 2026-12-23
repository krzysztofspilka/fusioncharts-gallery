import { mix, surface, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import {
  CANDLES,
  DAILY_AXIS,
  WEEK_AXIS,
  codeWith,
  columnIn,
  daily,
  field,
  firstRows,
  fixed,
  floorOf,
  lineIn,
  pin,
  round,
  stockSource,
  type Bar,
} from "@/lib/builders/market-shared";

/*
 * Indicators that weigh price by volume or measure how quiet a market is. As with the other stock demos, each one
 * pairs its calculation in TypeScript with the JavaScript the Code tab prints. No open source publishes trading volume,
 * so the two volume demos draw simulated prices and say so; the squeeze draws the weekly candles of the dollar in yen.
 */

const VOLUME_CODE = "const volume = data.map((row) => Number(row[5]));";

/* Anchored VWAP: the average price paid since a chosen day, weighted by volume. */

const ANCHORS: [string, string, string, string, string][] = [
  ["2026-06-17", "E", "earnings report", "Since earnings", "fromEarnings"],
  ["2026-06-29", "L", "lowest price of the summer", "Since the low", "fromLow"],
  ["2026-08-20", "H", "highest price", "Since the high", "fromHigh"],
];

const VWAP_CODE = [
  VOLUME_CODE,
  `const anchors = ${JSON.stringify(ANCHORS.map(([date, id, text]) => [date, id, text]))};`,
  "const [fromEarnings, fromLow, fromHigh] = anchors.map(([date]) => {",
  "  const from = data.findIndex((row) => row[0] === date);",
  "  let paid = 0;",
  "  let traded = 0;",
  "  return close.map((c, i) => {",
  "    if (i < from) return null;",
  "    paid += ((high[i] + low[i] + c) / 3) * volume[i];",
  "    traded += volume[i];",
  "    return Number((paid / traded).toFixed(2));",
  "  });",
  "});",
  'const starts = anchors.map(([date, identifier, text]) => ({ value: "Close", time: date, timeformat: "%Y-%m-%d", type: "pin", identifier, tooltext: `${date}: ${text}, the average starts here` }));',
].join("\n");

const anchoredVwap = daily({
  volume: true,
  simulated: { why: "volume", caption: "Simulated prices with three anchored averages" },
  columns: ANCHORS.map(([, , , name, v]) => [name, v]),
  compute: (b) => {
    const [high, low, close, volume] = [2, 3, 4, 5].map((k) => field(b, k));
    return Object.fromEntries(
      ANCHORS.map(([date, , , , v]) => {
        const from = b.findIndex((row) => row[0] === date);
        let paid = 0;
        let traded = 0;
        return [
          v,
          close.map((c, i) => {
            if (i < from) return null;
            paid += ((high[i] + low[i] + c) / 3) * volume[i];
            traded += volume[i];
            return round(paid / traded);
          }),
        ];
      }),
    );
  },
  code: VWAP_CODE,
  dataSource: (ctx, shown) =>
    stockSource(ctx, [ctx.palette[1], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true }, {
      xAxis: DAILY_AXIS,
      yAxis: [{ title: "Price", format: { prefix: "$" }, min: floorOf(shown.map((r) => r[3])), plot: [CANDLES, ...ANCHORS.map(([, , , name]) => lineIn(name))] }],
      datamarker: ANCHORS.map(([date, id, text]) => pin("Close", date, id, `${date}: ${text}, the average starts here`)),
    }),
  fields: () => ({ datamarker: "starts" }),
  summary: (shown, c) => {
    const last = shown.length - 1;
    return table(
      "Simulated: each average price paid, weighted by volume, from its start day to the last day shown.",
      ["Line", "Starts", "Start price", "Last value", "Last close"],
      ANCHORS.map(([date, , text, name, v]) => {
        const i = shown.findIndex((row) => row[0] === date);
        return [`${name} (${text})`, date, fixed(c[v][i]), fixed(c[v][last]), Number(shown[last][4]).toFixed(2)];
      }),
    );
  },
});

/* Volatility Squeeze: Bollinger Bands inside Keltner Channels mark a quiet spell; momentum shows the way out. */

const SQUEEZE_COLUMNS: [string, string][] = [
  ["Above zero, rising", "upRising"],
  ["Above zero, falling", "upFalling"],
  ["Below zero, falling", "downFalling"],
  ["Below zero, rising", "downRising"],
];

/** How strongly the squeeze is shaded: a dark page needs more. */
const shade = (ctx: BuildContext) => (ctx.mode === "dark" ? 0.3 : 0.18);

function squeeze(b: Bar[]) {
  const [high, low, close] = [2, 3, 4].map((k) => field(b, k));
  const trueRange = close.map((c, i) => {
    const prev = i ? close[i - 1] : c;
    return Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));
  });
  const on = close.map((_, i) => {
    const w = close.slice(Math.max(0, i - 19), i + 1);
    const mean = w.reduce((a, v) => a + v, 0) / w.length;
    const sd = Math.sqrt(w.reduce((a, v) => a + (v - mean) ** 2, 0) / w.length);
    const tr = trueRange.slice(Math.max(0, i - 19), i + 1);
    return 2 * sd < 2 * (tr.reduce((a, v) => a + v, 0) / tr.length);
  });
  const momentum = close.map((_, i) => {
    const from = Math.max(0, i - 19);
    const gaps = close.slice(from, i + 1).map((c, k) => {
      const j = from + k;
      const w = Math.max(0, j - 19);
      const middle = (Math.max(...high.slice(w, j + 1)) + Math.min(...low.slice(w, j + 1))) / 2;
      const mean = close.slice(w, j + 1).reduce((a, v) => a + v, 0) / (j + 1 - w);
      return c - (middle + mean) / 2;
    });
    const n = gaps.length;
    const mx = (n - 1) / 2;
    const my = gaps.reduce((a, v) => a + v, 0) / n;
    const slope = n > 1 ? gaps.reduce((a, v, x) => a + (x - mx) * (v - my), 0) / gaps.reduce((a, _, x) => a + (x - mx) ** 2, 0) : 0;
    return my + slope * (n - 1 - mx);
  });
  const bars = momentum.map((m, i) => {
    const rising = i > 0 && m >= momentum[i - 1];
    const v = round(m);
    return m >= 0 ? (rising ? [v, null, null, null] : [null, v, null, null]) : rising ? [null, null, null, v] : [null, null, v, null];
  });
  return { ...Object.fromEntries(SQUEEZE_COLUMNS.map(([, v], k) => [v, bars.map((x) => x[k])])), on: on.map(Number) };
}

const SQUEEZE_CODE = (warn: string, opacity: number) => [
  "const trueRange = close.map((c, i) => {",
  "  const prev = i ? close[i - 1] : c;",
  "  return Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));",
  "});",
  "const on = close.map((_, i) => {",
  "  const w = close.slice(Math.max(0, i - 19), i + 1);",
  "  const mean = w.reduce((a, v) => a + v, 0) / w.length;",
  "  const sd = Math.sqrt(w.reduce((a, v) => a + (v - mean) ** 2, 0) / w.length);",
  "  const tr = trueRange.slice(Math.max(0, i - 19), i + 1);",
  "  return 2 * sd < 2 * (tr.reduce((a, v) => a + v, 0) / tr.length);",
  "});",
  "const momentum = close.map((_, i) => {",
  "  const from = Math.max(0, i - 19);",
  "  const gaps = close.slice(from, i + 1).map((c, k) => {",
  "    const j = from + k;",
  "    const w = Math.max(0, j - 19);",
  "    const middle = (Math.max(...high.slice(w, j + 1)) + Math.min(...low.slice(w, j + 1))) / 2;",
  "    const mean = close.slice(w, j + 1).reduce((a, v) => a + v, 0) / (j + 1 - w);",
  "    return c - (middle + mean) / 2;",
  "  });",
  "  const n = gaps.length;",
  "  const mx = (n - 1) / 2;",
  "  const my = gaps.reduce((a, v) => a + v, 0) / n;",
  "  const slope = n > 1 ? gaps.reduce((a, v, x) => a + (x - mx) * (v - my), 0) / gaps.reduce((a, _, x) => a + (x - mx) ** 2, 0) : 0;",
  "  return my + slope * (n - 1 - mx);",
  "});",
  "const bars = momentum.map((m, i) => {",
  "  const rising = i > 0 && m >= momentum[i - 1];",
  "  const v = Number(m.toFixed(2));",
  "  return m >= 0 ? (rising ? [v, null, null, null] : [null, v, null, null]) : rising ? [null, null, null, v] : [null, null, v, null];",
  "});",
  ...SQUEEZE_COLUMNS.map(([, v], k) => `const ${v} = bars.map((b) => b[${k}]);`),
  "const shownOn = on.slice(start);",
  "const runs = shownOn.flatMap((v, i) => {",
  "  if (!v || (i > 0 && shownOn[i - 1])) return [];",
  "  let end = i;",
  "  while (end + 1 < shownOn.length && shownOn[end + 1]) end += 1;",
  "  return end - i >= 2 ? [[start + i, start + end]] : [];",
  "});",
  `const squeezes = runs.map(([from, to]) => ({ start: data[from][0], end: data[to][0], timeformat: "%Y-%m-%d", type: "full", style: { marker: { fill: "${warn}", "fill-opacity": ${opacity} } } }));`,
  "const signals = runs.flatMap(([from, to]) => [",
  "  ...(from > start",
  '    ? [{ value: "Close", time: data[from][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "S", tooltext: `Week of ${data[from][0]}: the squeeze starts. The Bollinger Bands stay inside the Keltner Channels until the week of ${data[to][0]}` }]',
  "    : []),",
  "  ...(to + 1 < data.length",
  '    ? [{ value: "Close", time: data[to + 1][0], timeformat: "%Y-%m-%d", type: "pin", identifier: "B", tooltext: `Week of ${data[to + 1][0]}: the squeeze ends after ${to - from + 1} weeks and the bands widen again` }]',
  "    : []),",
  "]);",
].join("\n");

const volatilitySqueeze = daily({
  columns: SQUEEZE_COLUMNS,
  compute: squeeze,
  code: (ctx) => SQUEEZE_CODE(ctx.tone.warn, shade(ctx)),
  dataSource: (ctx, shown, c) => {
    const pale = (colour: string) => mix(colour, surface(ctx.mode), 0.55);
    const on = c.on.map(Boolean);
    // Spells of three weeks or more, as the code finds them; the history before the first week counts too.
    const runs = on.flatMap((v, i) => {
      if (!v || (i > 0 && on[i - 1])) return [];
      let end = i;
      while (end + 1 < on.length && on[end + 1]) end += 1;
      return end - i >= 2 ? [[i, end]] : [];
    });
    const day = (i: number) => String(shown[i][0]);
    const squeezes = runs.map(([from, to]) => ({ start: day(from), end: day(to), timeformat: "%Y-%m-%d", type: "full", style: { marker: { fill: ctx.tone.warn, "fill-opacity": shade(ctx) } } }));
    const signals = runs.flatMap(([from, to]) => [
      ...(from > 0 ? [pin("Close", day(from), "S", `Week of ${day(from)}: the squeeze starts. The Bollinger Bands stay inside the Keltner Channels until the week of ${day(to)}`)] : []),
      ...(to + 1 < shown.length ? [pin("Close", day(to + 1), "B", `Week of ${day(to + 1)}: the squeeze ends after ${to - from + 1} weeks and the bands widen again`)] : []),
    ]);
    return stockSource(ctx, [ctx.tone.gain, pale(ctx.tone.gain), ctx.tone.loss, pale(ctx.tone.loss)], { multiCanvas: true, canvasHeightProportion: "3:1" }, {
      xAxis: { ...WEEK_AXIS, timemarker: squeezes },
      yAxis: [
        { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "Momentum", plot: SQUEEZE_COLUMNS.map(([name]) => columnIn(name)) },
      ],
      datamarker: signals,
    });
  },
  fields: (source) => ({ xAxis: codeWith(source.xAxis, { timemarker: "squeezes" }), datamarker: "signals" }),
  summary: (shown, c) =>
    table(
      `Weekly close with the momentum value and whether the squeeze is on (first 8 of ${shown.length} weeks).`,
      ["Week of", "Close", "Momentum", "Squeeze"],
      firstRows(shown).map((row, i) => [
        String(row[0]),
        Number(row[4]).toFixed(2),
        fixed(SQUEEZE_COLUMNS.map(([, v]) => c[v][i]).find((v) => v !== null) ?? null),
        c.on[i] ? "On" : "Off",
      ]),
    ),
});

/* Chaikin Money Flow: where each day closed in its range, weighted by volume, over 20 days, in percent. */

const CMF_CODE = [
  VOLUME_CODE,
  "const flow = close.map((c, i) => (high[i] === low[i] ? 0 : (c - low[i] - (high[i] - c)) / (high[i] - low[i])) * volume[i]);",
  "const cmf = flow.map((_, i) => {",
  "  const from = Math.max(0, i - 19);",
  "  const moved = flow.slice(from, i + 1).reduce((a, f) => a + f, 0);",
  "  const traded = volume.slice(from, i + 1).reduce((a, v) => a + v, 0);",
  "  return Number(((moved / traded) * 100).toFixed(2));",
  "});",
  "const inflow = cmf.map((v) => (v >= 0 ? v : null));",
  "const outflow = cmf.map((v) => (v < 0 ? v : null));",
  "const turns = data.flatMap((row, i) => {",
  "  const buying = cmf[i] >= 0;",
  "  const next = cmf.slice(i, i + 10);",
  "  if (i <= start || buying === cmf[i - 1] >= 0 || next.length < 10 || next.some((v) => v >= 0 !== buying)) return [];",
  '  return [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: buying ? "B" : "S", tooltext: `${row[0]}: ${buying ? "money starts to flow in and keeps flowing in for two weeks or more" : "money starts to flow out and keeps flowing out for two weeks or more"}` }];',
  "});",
].join("\n");

const chaikin = daily({
  volume: true,
  simulated: { why: "volume", caption: "Simulated prices with Chaikin money flow" },
  columns: [
    ["Inflow", "inflow"],
    ["Outflow", "outflow"],
  ],
  compute: (b) => {
    const [high, low, close, volume] = [2, 3, 4, 5].map((k) => field(b, k));
    const flow = close.map((c, i) => (high[i] === low[i] ? 0 : (c - low[i] - (high[i] - c)) / (high[i] - low[i])) * volume[i]);
    const cmf = flow.map((_, i) => {
      const from = Math.max(0, i - 19);
      const moved = flow.slice(from, i + 1).reduce((a, f) => a + f, 0);
      const traded = volume.slice(from, i + 1).reduce((a, v) => a + v, 0);
      return round((moved / traded) * 100);
    });
    return { inflow: cmf.map((v) => (v >= 0 ? v : null)), outflow: cmf.map((v) => (v < 0 ? v : null)), cmf };
  },
  code: CMF_CODE,
  dataSource: (ctx, shown, c) => {
    const cmf = c.cmf.map(Number);
    return stockSource(ctx, [ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "3:1" }, {
      xAxis: DAILY_AXIS,
      yAxis: [
        { title: "Price", format: { prefix: "$" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "Money flow", format: { suffix: "%" }, plot: [columnIn("Inflow"), columnIn("Outflow")] },
      ],
      datamarker: shown.flatMap((row, i) => {
        const buying = cmf[i] >= 0;
        const next = cmf.slice(i, i + 10);
        if (i === 0 || buying === cmf[i - 1] >= 0 || next.length < 10 || next.some((v) => v >= 0 !== buying)) return [];
        return [pin("Close", row[0], buying ? "B" : "S", `${row[0]}: ${buying ? "money starts to flow in and keeps flowing in for two weeks or more" : "money starts to flow out and keeps flowing out for two weeks or more"}`)];
      }),
    });
  },
  fields: () => ({ datamarker: "turns" }),
  summary: (shown, c) =>
    table(
      "Simulated daily prices and volume with the 20-day Chaikin money flow in percent (first 8 of 130 days).",
      ["Date", "High", "Low", "Close", "Volume", "Money flow"],
      firstRows(shown).map((row, i) => [String(row[0]), ...row.slice(2, 5).map((v) => Number(v).toFixed(2)), Number(row[5]).toLocaleString("en-US"), `${fixed(c.cmf[i])}%`]),
    ),
});

export const flowBuilders: Record<string, Builder> = {
  "anchored-vwap": anchoredVwap,
  "volatility-squeeze": volatilitySqueeze,
  "chaikin-money-flow": chaikin,
};
