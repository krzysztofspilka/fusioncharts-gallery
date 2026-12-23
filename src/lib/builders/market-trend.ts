import { mix, surface, table, type Builder } from "@/lib/builders/shared";
import { cited } from "@/lib/real-data";
import { STOCK } from "@/lib/real-data/stock";
import { WEEKS, fxDays, weekly } from "@/lib/builders/stock-data";
import {
  CANDLES,
  WEEK_AXIS,
  daily,
  field,
  firstRows,
  fixed,
  floorOf,
  levelIn,
  lineIn,
  pin,
  round,
  stockSource,
  DATE,
  realHeading,
  type Bar,
  type Series,
} from "@/lib/builders/market-shared";

/*
 * Trend and level indicators on the weekly candles of the US dollar in yen. FusionCharts draws them but does not
 * calculate them, so each one pairs its calculation in TypeScript with the JavaScript the Code tab prints, written from
 * the standard formula.
 */

/* ADX: Wilder's directional movement over 14 days. */

function directional(b: Bar[]) {
  const [high, low, close] = [2, 3, 4].map((k) => field(b, k));
  let atr = 0;
  let plusDm = 0;
  let minusDm = 0;
  let strength = 0;
  const rows = close.map((c, i) => {
    const prev = i ? close[i - 1] : c;
    const up = i ? high[i] - high[i - 1] : 0;
    const down = i ? low[i - 1] - low[i] : 0;
    const range = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));
    atr = i ? (atr * 13 + range) / 14 : range;
    plusDm = i ? (plusDm * 13 + (up > down && up > 0 ? up : 0)) / 14 : 0;
    minusDm = i ? (minusDm * 13 + (down > up && down > 0 ? down : 0)) / 14 : 0;
    const plus = atr ? (100 * plusDm) / atr : 0;
    const minus = atr ? (100 * minusDm) / atr : 0;
    const dx = plus + minus ? (100 * Math.abs(plus - minus)) / (plus + minus) : 0;
    strength = i ? (strength * 13 + dx) / 14 : dx;
    return [strength, plus, minus].map(round);
  });
  return { adx: rows.map((r) => r[0]), plusDi: rows.map((r) => r[1]), minusDi: rows.map((r) => r[2]), strong: close.map(() => 25) };
}

const ADX_CODE = [
  "let atr = 0;",
  "let plusDm = 0;",
  "let minusDm = 0;",
  "let strength = 0;",
  "const lines = close.map((c, i) => {",
  "  const prev = i ? close[i - 1] : c;",
  "  const up = i ? high[i] - high[i - 1] : 0;",
  "  const down = i ? low[i - 1] - low[i] : 0;",
  "  const range = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));",
  "  atr = i ? (atr * 13 + range) / 14 : range;",
  "  plusDm = i ? (plusDm * 13 + (up > down && up > 0 ? up : 0)) / 14 : 0;",
  "  minusDm = i ? (minusDm * 13 + (down > up && down > 0 ? down : 0)) / 14 : 0;",
  "  const plus = atr ? (100 * plusDm) / atr : 0;",
  "  const minus = atr ? (100 * minusDm) / atr : 0;",
  "  const dx = plus + minus ? (100 * Math.abs(plus - minus)) / (plus + minus) : 0;",
  "  strength = i ? (strength * 13 + dx) / 14 : dx;",
  "  return [strength, plus, minus].map((v) => Number(v.toFixed(2)));",
  "});",
  "const adx = lines.map((l) => l[0]);",
  "const plusDi = lines.map((l) => l[1]);",
  "const minusDi = lines.map((l) => l[2]);",
  "const strong = close.map(() => 25);",
  "const signals = data.flatMap((row, i) => [",
  "  ...(i > start && adx[i] >= 25 !== adx[i - 1] >= 25",
  '    ? [{ value: "ADX", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: adx[i] >= 25 ? "T" : "D", tooltext: `Week of ${row[0]}: ${adx[i] >= 25 ? "ADX rises above 25, a trend starts" : "ADX falls below 25, the market drifts"}` }]',
  "    : []),",
  "  ...(i > start && plusDi[i] > minusDi[i] !== plusDi[i - 1] > minusDi[i - 1]",
  '    ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: plusDi[i] > minusDi[i] ? "B" : "S", tooltext: `Week of ${row[0]}: ${plusDi[i] > minusDi[i] ? "+DI crosses above -DI, buyers lead" : "-DI crosses above +DI, sellers lead"}` }]',
  "    : []),",
  "]);",
].join("\n");

/** Pins where ADX crosses 25 (on its own line) and where the two direction lines cross (on the price). */
function adxSignals(shown: Bar[], adx: Series, plusDi: Series, minusDi: Series) {
  const up = (i: number) => Number(plusDi[i]) > Number(minusDi[i]);
  const strong = (i: number) => Number(adx[i]) >= 25;
  return shown.flatMap((row, i) => [
    ...(i > 0 && strong(i) !== strong(i - 1)
      ? [pin("ADX", row[0], strong(i) ? "T" : "D", `Week of ${row[0]}: ${strong(i) ? "ADX rises above 25, a trend starts" : "ADX falls below 25, the market drifts"}`)]
      : []),
    ...(i > 0 && up(i) !== up(i - 1)
      ? [pin("Close", row[0], up(i) ? "B" : "S", `Week of ${row[0]}: ${up(i) ? "+DI crosses above -DI, buyers lead" : "-DI crosses above +DI, sellers lead"}`)]
      : []),
  ]);
}

const adxChart = daily({
  columns: [
    ["ADX", "adx"],
    ["+DI", "plusDi"],
    ["-DI", "minusDi"],
    ["Strong trend (25)", "strong"],
  ],
  compute: directional,
  code: ADX_CODE,
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.ink.text, ctx.tone.gain, ctx.tone.loss, ctx.ink.subtext], { multiCanvas: true, canvasHeightProportion: "3:1" }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        { title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: CANDLES },
        { title: "ADX", min: 0, plot: [lineIn("ADX"), lineIn("+DI"), lineIn("-DI"), levelIn("Strong trend (25)")] },
      ],
      datamarker: adxSignals(shown, c.adx, c.plusDi, c.minusDi),
    }),
  fields: () => ({ datamarker: "signals" }),
  summary: (shown, c) =>
    table(
      `Weekly close with ADX and the two direction lines, all over 14 weeks (first 8 of ${shown.length} weeks). Pins mark where ADX crosses 25 and where the direction lines cross.`,
      ["Week of", "Close", "ADX", "+DI", "-DI"],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), fixed(c.adx[i]), fixed(c.plusDi[i]), fixed(c.minusDi[i])]),
    ),
});


/* Moving Average Ribbon: eight exponential averages from 5 to 40 weeks, warm colours for the fast ones. */

const RIBBON = [5, 10, 15, 20, 25, 30, 35, 40];

const RIBBON_CODE = [
  `const [ema5, ema10, ema15, ema20, ema25, ema30, ema35, ema40] = ${JSON.stringify(RIBBON)}.map((n) => {`,
  "  let e = close[0];",
  "  return close.map((c) => Number((e = c * (2 / (n + 1)) + e * (1 - 2 / (n + 1))).toFixed(2)));",
  "});",
  "const flips = data.flatMap((row, i) =>",
  "  i > start && ema5[i] > ema40[i] !== ema5[i - 1] > ema40[i - 1]",
  '    ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: ema5[i] > ema40[i] ? "U" : "D", tooltext: `Week of ${row[0]}: ${ema5[i] > ema40[i] ? "the ribbon turns up, the 5-week average crosses above the 40-week" : "the ribbon turns down, the 5-week average crosses below the 40-week"}` }]',
  "    : [],",
  ");",
].join("\n");

const ribbonName = (n: number) => `${n}-week`;

const ribbon = daily({
  columns: RIBBON.map((n) => [ribbonName(n), `ema${n}`]),
  compute: (b) => {
    const close = field(b, 4);
    return Object.fromEntries(
      RIBBON.map((n) => {
        let e = close[0];
        return [`ema${n}`, close.map((c) => round((e = c * (2 / (n + 1)) + e * (1 - 2 / (n + 1)))))];
      }),
    );
  },
  code: RIBBON_CODE,
  dataSource: (ctx, shown, c) => {
    // Warm to cool: the fast averages red and orange, the slow ones blue and violet, the price in the text colour.
    const ramp = [ctx.palette[5], ctx.palette[2], ctx.palette[7], ctx.palette[0], ctx.palette[10], ctx.palette[4], ctx.palette[3], ctx.palette[1]];
    const up = (i: number) => Number(c.ema5[i]) > Number(c.ema40[i]);
    return stockSource(ctx, [...ramp, ctx.ink.text], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        {
          title: "Yen per dollar",
          format: { prefix: "¥" },
          min: floorOf(c.ema40, shown.map((r) => r[4])),
          plot: [...RIBBON.map((n) => ({ ...lineIn(ribbonName(n)), style: { line: { "stroke-width": 1.5 } } })), { ...lineIn("Close"), style: { line: { "stroke-width": 2.5 } } }],
        },
      ],
      datamarker: shown.flatMap((row, i) =>
        i > 0 && up(i) !== up(i - 1)
          ? [pin("Close", row[0], up(i) ? "U" : "D", `Week of ${row[0]}: ${up(i) ? "the ribbon turns up, the 5-week average crosses above the 40-week" : "the ribbon turns down, the 5-week average crosses below the 40-week"}`)]
          : [],
      ),
    });
  },
  fields: () => ({ datamarker: "flips" }),
  summary: (shown, c) =>
    table(
      `Weekly close with exponential averages over 5 to 40 weeks (first 8 of ${shown.length} weeks). Pins mark where the 5-week average crosses the 40-week.`,
      ["Week of", "Close", ...RIBBON.map(ribbonName)],
      firstRows(shown).map((row, i) => [String(row[0]), Number(row[4]).toFixed(2), ...RIBBON.map((n) => fixed(c[`ema${n}`][i]))]),
    ),
});

/* Pivot Points: the high, low and close of the weeks that started last month give this month's five levels. */

const PIVOT_LEVELS: [string, string][] = [
  ["Resistance 2", "r2"],
  ["Resistance 1", "r1"],
  ["Pivot", "pivot"],
  ["Support 1", "s1"],
  ["Support 2", "s2"],
];

function pivotLevels(b: Bar[]) {
  const [high, low, close] = [2, 3, 4].map((k) => field(b, k));
  const month = b.map((row) => String(row[0]).slice(0, 7));
  const levels = month.map((m) => {
    const prev = month.filter((p) => p < m).pop();
    const days = month.flatMap((p, j) => (p === prev ? [j] : []));
    if (!days.length) return [null, null, null, null, null];
    const top = Math.max(...days.map((j) => high[j]));
    const bottom = Math.min(...days.map((j) => low[j]));
    const pivot = (top + bottom + close[days[days.length - 1]]) / 3;
    return [pivot + top - bottom, 2 * pivot - bottom, pivot, 2 * pivot - top, pivot - (top - bottom)].map(round);
  });
  return Object.fromEntries(PIVOT_LEVELS.map(([, v], k) => [v, levels.map((l) => l[k])]));
}

const PIVOT_CODE = [
  "const month = data.map((row) => String(row[0]).slice(0, 7));",
  "const levels = month.map((m) => {",
  "  const prev = month.filter((p) => p < m).pop();",
  "  const days = month.flatMap((p, j) => (p === prev ? [j] : []));",
  "  if (!days.length) return [null, null, null, null, null];",
  "  const top = Math.max(...days.map((j) => high[j]));",
  "  const bottom = Math.min(...days.map((j) => low[j]));",
  "  const pivot = (top + bottom + close[days[days.length - 1]]) / 3;",
  "  return [pivot + top - bottom, 2 * pivot - bottom, pivot, 2 * pivot - top, pivot - (top - bottom)].map((v) => Number(v.toFixed(2)));",
  "});",
  ...PIVOT_LEVELS.map(([, v], k) => `const ${v} = levels.map((l) => l[${k}]);`),
  "const breaks = data.flatMap((row, i) => [",
  "  ...(i > start && close[i] > Number(r1[i]) && close[i - 1] <= Number(r1[i - 1])",
  '    ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "R", tooltext: `Week of ${row[0]}: closes above resistance 1` }]',
  "    : []),",
  "  ...(i > start && close[i] < Number(s1[i]) && close[i - 1] >= Number(s1[i - 1])",
  '    ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "S", tooltext: `Week of ${row[0]}: closes below support 1` }]',
  "    : []),",
  "]);",
].join("\n");

const pivotPoints = daily({
  columns: PIVOT_LEVELS,
  compute: pivotLevels,
  code: PIVOT_CODE,
  dataSource: (ctx, shown, c) => {
    const pale = (colour: string) => mix(colour, surface(ctx.mode), 0.45);
    const above = (i: number, level: Series) => Number(shown[i][4]) > Number(level[i]);
    const below = (i: number, level: Series) => Number(shown[i][4]) < Number(level[i]);
    return stockSource(ctx, [ctx.tone.loss, pale(ctx.tone.loss), ctx.palette[1], pale(ctx.tone.gain), ctx.tone.gain], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [
        {
          title: "Yen per dollar",
          format: { prefix: "¥" },
          min: floorOf(c.s2, shown.map((r) => r[3])),
          plot: [CANDLES, ...PIVOT_LEVELS.map(([name]) => ({ type: "step-line", value: name, style: { line: { "stroke-width": 1.5 } } }))],
        },
      ],
      datamarker: shown.flatMap((row, i) => [
        ...(i > 0 && above(i, c.r1) && !above(i - 1, c.r1) ? [pin("Close", row[0], "R", `Week of ${row[0]}: closes above resistance 1`)] : []),
        ...(i > 0 && below(i, c.s1) && !below(i - 1, c.s1) ? [pin("Close", row[0], "S", `Week of ${row[0]}: closes below support 1`)] : []),
      ]),
    });
  },
  fields: () => ({ datamarker: "breaks" }),
  summary: (shown, c) => {
    const firsts = shown.flatMap((row, i) => (i === 0 || String(row[0]).slice(5, 7) !== String(shown[i - 1][0]).slice(5, 7) ? [i] : []));
    return table(
      "The five levels for each month, from the high, low and close of the weeks that started in the month before.",
      ["Month", ...PIVOT_LEVELS.map(([name]) => name)],
      firsts.map((i) => [String(shown[i][0]).slice(0, 7), ...PIVOT_LEVELS.map(([, v]) => fixed(c[v][i]))]),
    );
  },
});

/* Relative Strength Ratio: the yen's value in dollars divided by the euro's, set to 100 at the first close shown, with its 10-week average. */

/** Weeks before the first one shown, which start the 10-week average off. */
const LEAD = 12;

const RATIO_CODE = (first: string) =>
  [
    `const start = data.findIndex((row) => row[0] === "${first}");`,
    "const yen = data.map((row) => 1 / Number(row[1]));",
    "const euro = data.map((row) => Number(row[2]));",
    "const ratio = yen.map((v, i) => (v / euro[i] / (yen[start] / euro[start])) * 100);",
    "const average = ratio.map((_, i) => {",
    "  const w = ratio.slice(Math.max(0, i - 9), i + 1);",
    "  return w.reduce((a, v) => a + v, 0) / w.length;",
    "});",
    "const table = data.slice(start).map((row, k) => {",
    "  const i = start + k;",
    "  return [row[0], ...[(yen[i] / yen[start]) * 100, (euro[i] / euro[start]) * 100, ratio[i], average[i], 100].map((v) => Number(v.toFixed(2)))];",
    "});",
    "const crossings = table.flatMap((row, k) => {",
    "  const ahead = Number(row[3]) > Number(row[4]);",
    "  const next = table.slice(k, k + 3);",
    "  if (k === 0 || ahead === Number(table[k - 1][3]) > Number(table[k - 1][4]) || next.length < 3 || next.some((r) => Number(r[3]) > Number(r[4]) !== ahead)) return [];",
    '  return [{ value: "Ratio", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: ahead ? "A" : "B", tooltext: `Week of ${row[0]}: ${ahead ? "the ratio rises above its average, the yen pulls ahead" : "the ratio falls below its average, the yen falls behind"}` }];',
    "});",
  ].join("\n");

/** The Fed's weekly closes for the yen and the euro, and how the yen does against the euro when both are priced in dollars. */
const relativeStrength: Builder = (ctx) => {
  const set = STOCK["relative-strength-ratio"];
  const euroCloses = new Map(weekly(fxDays("EUR")).map((w) => [w[0], w[4]]));
  const yenWeeks = WEEKS.map((w): [string, number] => [w[0], w[4]]);
  const startWeek = yenWeeks.findIndex(([week]) => week === set.data.first);
  const printed = yenWeeks.slice(startWeek - LEAD).map(([week, jpy]) => [week, jpy, euroCloses.get(week) ?? null]);
  const start = LEAD;
  const yen = printed.map((row) => 1 / Number(row[1]));
  const euro = printed.map((row) => Number(row[2]));
  const ratio = yen.map((v, i) => (v / euro[i] / (yen[start] / euro[start])) * 100);
  const average = ratio.map((_, i) => {
    const w = ratio.slice(Math.max(0, i - 9), i + 1);
    return w.reduce((a, v) => a + v, 0) / w.length;
  });
  const rows = printed.slice(start).map((row, k) => {
    const i = start + k;
    return [row[0], ...[(yen[i] / yen[start]) * 100, (euro[i] / euro[start]) * 100, ratio[i], average[i], 100].map((v) => round(v))];
  });
  // A crossing counts when the ratio stays on its new side of the average for three weeks.
  const ahead = (row: (string | number | null)[]) => Number(row[3]) > Number(row[4]);
  const crossings = rows.flatMap((row, k) => {
    const next = rows.slice(k, k + 3);
    if (k === 0 || ahead(row) === ahead(rows[k - 1]) || next.length < 3 || next.some((r) => ahead(r) !== ahead(row))) return [];
    return [pin("Ratio", String(row[0]), ahead(row) ? "A" : "B", `Week of ${row[0]}: ${ahead(row) ? "the ratio rises above its average, the yen pulls ahead" : "the ratio falls below its average, the yen falls behind"}`)];
  });
  const names = ["Yen", "Euro", "Ratio", "10-week average", "Even with the euro (100)"];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[3], ctx.ink.subtext, ctx.palette[1], ctx.palette[2], ctx.ink.subtext], { multiCanvas: true, canvasHeightProportion: "1:1" }, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [
          { title: "Value in dollars, 2 Jan = 100", min: floorOf(rows.map((r) => Number(r[1])), rows.map((r) => Number(r[2]))), plot: [lineIn("Yen"), lineIn("Euro")] },
          { title: "Yen / euro", min: floorOf(rows.map((r) => Number(r[3])), rows.map((r) => Number(r[4]))), plot: [lineIn("Ratio"), lineIn("10-week average"), levelIn("Even with the euro (100)")] },
        ],
        datamarker: crossings,
      }),
      timeseries: { schema: [DATE, ...names.map((name) => ({ name, type: "number" }))], rows },
      code: {
        before: "",
        rows: printed,
        after: RATIO_CODE(set.data.first),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", datamarker: "crossings" },
      },
    },
    table: table(
      `The Fed's weekly closes for the yen (per dollar) and the euro (in dollars), each currency's value set to 100 at the close of 2 January, and the ratio with its 10-week average (first 8 of ${rows.length} weeks).`,
      ["Week of", "Yen per dollar", "Dollars per euro", "Yen", "Euro", "Ratio", "10-week average"],
      firstRows(rows).map((row, k) => [String(row[0]), Number(printed[start + k][1]).toFixed(2), Number(printed[start + k][2]).toFixed(4), ...row.slice(1, 5).map((v) => Number(v).toFixed(2))]),
    ),
    ...cited(set),
  };
};

/* Pitchfork: a middle line from the first turning point through the middle of the next two, and two parallel lines. */

const FORK: { date: string; column: "High" | "Low" }[] = [
  { date: "2026-01-26", column: "Low" },
  { date: "2026-07-27", column: "High" },
  { date: "2026-09-07", column: "Low" },
];
const FORK_CODE = [
  `const turns = ${JSON.stringify(FORK.map((f) => [f.date, f.column]))}.map(([date, column]) => {`,
  "  const i = data.findIndex((row) => row[0] === date);",
  '  return { i, column, price: column === "High" ? high[i] : low[i] };',
  "});",
  "const [p1, p2, p3] = turns;",
  "const slope = ((p2.price + p3.price) / 2 - p1.price) / ((p2.i + p3.i) / 2 - p1.i);",
  "const [middle, upper, lower] = turns.map((p) => close.map((_, i) => (i < p.i ? null : Number((p.price + slope * (i - p.i)).toFixed(2)))));",
  "const side = close.map((c, i) => (upper[i] !== null && c > Number(upper[i]) ? 1 : lower[i] !== null && c < Number(lower[i]) ? -1 : 0));",
  "const markers = [",
  "  ...turns.map((p, k) => ({",
  "    value: p.column,",
  "    time: data[p.i][0],",
  '    timeformat: "%Y-%m-%d",',
  '    type: "pin",',
  "    identifier: String(k + 1),",
  '    tooltext: `Week of ${data[p.i][0]}: turning point ${k + 1}, the ${p.column === "High" ? "high" : "low"} of the week`,',
  "  })),",
  "  ...data.flatMap((row, i) =>",
  "    i > start && lower[i - 1] !== null && side[i] !== 0 && side[i] !== side[i - 1]",
  '      ? [{ value: "Close", time: row[0], timeformat: "%Y-%m-%d", type: "flag", identifier: side[i] > 0 ? "A" : "B", tooltext: `Week of ${row[0]}: ${side[i] > 0 ? "closes above the upper line" : "closes below the lower line"}` }]',
  "      : [],",
  "  ),",
  "];",
].join("\n");

const pitchfork = daily({
  columns: [
    ["Middle line", "middle"],
    ["Upper line", "upper"],
    ["Lower line", "lower"],
  ],
  compute: (b) => {
    const [high, low] = [2, 3].map((k) => field(b, k));
    const turns = FORK.map((f) => {
      const i = b.findIndex((row) => row[0] === f.date);
      return { i, price: f.column === "High" ? high[i] : low[i] };
    });
    const [p1, p2, p3] = turns;
    const slope = ((p2.price + p3.price) / 2 - p1.price) / ((p2.i + p3.i) / 2 - p1.i);
    const [middle, upper, lower] = turns.map((p) => b.map((_, i) => (i < p.i ? null : round(p.price + slope * (i - p.i)))));
    return { middle, upper, lower };
  },
  code: FORK_CODE,
  dataSource: (ctx, shown, c) => {
    const side = shown.map((row, i) => {
      const close = Number(row[4]);
      return c.upper[i] !== null && close > Number(c.upper[i]) ? 1 : c.lower[i] !== null && close < Number(c.lower[i]) ? -1 : 0;
    });
    return stockSource(ctx, [ctx.palette[1], ctx.tone.loss, ctx.tone.gain], { multiCanvas: true }, {
      xAxis: WEEK_AXIS,
      yAxis: [{ title: "Yen per dollar", format: { prefix: "¥" }, min: floorOf(shown.map((r) => r[3])), plot: [CANDLES, lineIn("Middle line"), lineIn("Upper line"), lineIn("Lower line")] }],
      datamarker: [
        ...FORK.map((f, k) => pin(f.column, f.date, String(k + 1), `Week of ${f.date}: turning point ${k + 1}, the ${f.column === "High" ? "high" : "low"} of the week`)),
        ...shown.flatMap((row, i) =>
          i > 0 && c.lower[i - 1] !== null && side[i] !== 0 && side[i] !== side[i - 1]
            ? [pin("Close", row[0], side[i] > 0 ? "A" : "B", `Week of ${row[0]}: ${side[i] > 0 ? "closes above the upper line" : "closes below the lower line"}`, "flag")]
            : [],
        ),
      ],
    });
  },
  fields: () => ({ datamarker: "markers" }),
  summary: (shown, c) => {
    const at = (date: string) => shown.findIndex((row) => row[0] === date);
    const lines: [string, Series][] = [
      ["Middle line", c.middle],
      ["Upper line", c.upper],
      ["Lower line", c.lower],
    ];
    return table(
      "The three turning points and where each line stands in the last week shown.",
      ["Point or line", "Week of", "Yen per dollar"],
      [
        ...FORK.map((f, k) => [`Turning point ${k + 1} (${f.column.toLowerCase()})`, f.date, fixed(Number(shown[at(f.date)][f.column === "High" ? 2 : 3]))]),
        ...lines.map(([name, list]) => [name, String(shown[shown.length - 1][0]), fixed(list[list.length - 1])]),
      ],
    );
  },
});

export const trendBuilders: Record<string, Builder> = {
  "moving-average-ribbon": ribbon,
  "pivot-points": pivotPoints,
  "adx-trend-strength": adxChart,
  "relative-strength-ratio": relativeStrength,
  pitchfork,
};
