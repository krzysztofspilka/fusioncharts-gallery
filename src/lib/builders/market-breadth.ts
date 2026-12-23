import { table, type BuildContext, type Builder, type ChartConfig, type DataTable } from "@/lib/builders/shared";
import { DATE, columnIn, floorOf, levelIn, lineIn, pin, round, stockSource } from "@/lib/builders/market-shared";
import { cited, sourceLine, type Real } from "@/lib/real-data";
import type { RealCopy } from "@/lib/real-data/types";
import { MARKET_BREADTH } from "@/lib/real-data/market-breadth";

/*
 * The market as a whole, from real exchange rates: how many of 18 currencies rise against the US dollar, trade above
 * their averages or set records, how nervous the euro is and how two currencies move together. The data module holds
 * the daily rates and counts, and FusionCharts draws what the code works out from them.
 */

const TABLE_DATA = "new FusionCharts.DataStore().createDataTable(table, schema)";

/**
 * US business days on a time axis. Weekends are clipped, so the columns sit side by side; FusionTime picks daily or
 * weekly bins for the width it has.
 */
const BUSINESS_DAYS = {
  showclippingcue: "0",
  clip: [{ from: "2025-01-04", to: "2025-01-05", format: "%Y-%m-%d", repeat: { unit: "day", multiplier: 7 } }],
};

const caption = (copy: RealCopy) => ({ caption: { text: copy.caption }, subcaption: { text: sourceLine(copy) } });

/** A FusionTime config whose Code tab prints `printed` and the code that turns it into `table`. */
function series(ctx: BuildContext, dataSource: Record<string, unknown>, names: string[], rows: (string | number | null)[][], printed: (string | number)[][], after: string, fields: Record<string, string> = {}): ChartConfig {
  return {
    type: ctx.meta.type,
    dataSource,
    timeseries: { schema: [DATE, ...names.map((name) => ({ name, type: "number" }))], rows },
    code: { before: "", rows: printed, after, fields: { data: TABLE_DATA, ...fields } },
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthName = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
const sum = (list: number[]) => list.reduce((a, v) => a + v, 0);

/** The data summary of a daily demo: one row per month, from the day each month ends on and the days it holds. */
function monthly(caption: string, head: string[], dates: readonly string[], row: (last: number, from: number) => string[]): DataTable {
  const rows: string[][] = [];
  dates.forEach((date, i) => {
    if (dates[i + 1]?.slice(0, 7) === date.slice(0, 7)) return;
    const from = dates.findIndex((d) => d.slice(0, 7) === date.slice(0, 7));
    rows.push([monthName(date), ...row(i, from)]);
  });
  return table(caption, head, rows);
}

const INDEX = "Index, 2 Jan 2025 = 100";

/** The basket index panel, which every breadth demo draws on top. */
const indexPanel = (rows: (string | number | null)[][]) => ({ title: "Index", min: floorOf(rows.map((r) => Number(r[1]))), plot: [lineIn(INDEX)] });

type Days = Real<{ first: string; days: readonly (readonly [string, number, number, number])[] }>;
const breadthSet = (slug: "advance-decline-line" | "mcclellan-oscillator" | "percent-above-moving-average" | "new-highs-and-lows"): Days => MARKET_BREADTH[slug];
const printedDays = (set: Days) => set.data.days.map((row) => [...row]);

/* Advance-Decline Line: currencies that rose minus those that fell each day, and their running total. */

const AD_CODE = [
  "let total = 0;",
  "const table = data.map((row) => {",
  "  const net = Number(row[2]) - Number(row[3]);",
  "  total += net;",
  "  return [row[0], row[1], total, net >= 0 ? net : null, net < 0 ? net : null];",
  "});",
].join("\n");

const advanceDecline: Builder = (ctx) => {
  const set = breadthSet("advance-decline-line");
  const printed = printedDays(set);
  let total = 0;
  const rows = printed.map((row) => {
    const net = Number(row[2]) - Number(row[3]);
    total += net;
    return [row[0], row[1], total, net >= 0 ? net : null, net < 0 ? net : null];
  });
  return {
    config: series(
      ctx,
      stockSource(ctx, [ctx.palette[3], ctx.palette[1], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "2:2:1" }, {
        ...caption(set.copy),
        xAxis: BUSINESS_DAYS,
        yAxis: [indexPanel(rows), { title: "A-D line", plot: [lineIn("A-D line")] }, { title: "Net", plot: [columnIn("More rising"), columnIn("More falling")] }],
      }),
      [INDEX, "A-D line", "More rising", "More falling"],
      rows,
      printed,
      AD_CODE,
    ),
    table: monthly(
      "18 currencies against the US dollar: their index at the end of each month, how often they rose and fell during it, and the A-D line.",
      ["Month", "Index", "Rises", "Falls", "A-D line"],
      printed.map((r) => String(r[0])),
      (last, from) => [
        Number(rows[last][1]).toFixed(2),
        String(sum(printed.slice(from, last + 1).map((r) => Number(r[2])))),
        String(sum(printed.slice(from, last + 1).map((r) => Number(r[3])))),
        String(rows[last][2]),
      ],
    ),
    ...cited(set),
  };
};

/* McClellan Oscillator: the 19-day minus the 39-day average of net advances, as a share of the currencies that moved. */

const mcclellanCode = (first: string) =>
  [
    `const start = data.findIndex((row) => row[0] === "${first}");`,
    "const ratio = data.map((row) => ((Number(row[2]) - Number(row[3])) / (Number(row[2]) + Number(row[3]) || 1)) * 1000);",
    "let fast = ratio[0];",
    "let slow = ratio[0];",
    "let summation = 0;",
    "const lines = ratio.map((v) => {",
    "  fast = v * 0.1 + fast * 0.9;",
    "  slow = v * 0.05 + slow * 0.95;",
    "  summation += fast - slow;",
    "  return [fast - slow, summation].map((x) => Number(x.toFixed(2)));",
    "});",
    "const table = data.slice(start).map((row, k) => {",
    "  const [oscillator, total] = lines[start + k];",
    "  return [row[0], row[1], oscillator >= 0 ? oscillator : null, oscillator < 0 ? oscillator : null, total];",
    "});",
    "const turns = table.flatMap((row, k) => {",
    "  const above = lines[start + k][0] >= 0;",
    "  const next = lines.slice(start + k, start + k + 10);",
    "  if (k === 0 || above === lines[start + k - 1][0] >= 0 || next.length < 10 || next.some((l) => l[0] >= 0 !== above)) return [];",
    '  return [{ value: "Above zero", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: above ? "U" : "D", tooltext: `${row[0]}: ${above ? "the oscillator turns above zero and stays there for two weeks or more" : "the oscillator turns below zero and stays there for two weeks or more"}` }];',
    "});",
  ].join("\n");

const mcclellan: Builder = (ctx) => {
  const set = breadthSet("mcclellan-oscillator");
  const printed = printedDays(set);
  const start = printed.findIndex((row) => row[0] === set.data.first);
  const ratio = printed.map((row) => ((Number(row[2]) - Number(row[3])) / (Number(row[2]) + Number(row[3]) || 1)) * 1000);
  let fast = ratio[0];
  let slow = ratio[0];
  let summation = 0;
  const lines = ratio.map((v) => {
    fast = v * 0.1 + fast * 0.9;
    slow = v * 0.05 + slow * 0.95;
    summation += fast - slow;
    return [fast - slow, summation].map(round);
  });
  const rows = printed.slice(start).map((row, k) => {
    const [oscillator, total] = lines[start + k];
    return [row[0], row[1], oscillator >= 0 ? oscillator : null, oscillator < 0 ? oscillator : null, total];
  });
  const turns = rows.flatMap((row, k) => {
    const above = lines[start + k][0] >= 0;
    const next = lines.slice(start + k, start + k + 10);
    if (k === 0 || above === lines[start + k - 1][0] >= 0 || next.length < 10 || next.some((l) => l[0] >= 0 !== above)) return [];
    const day = String(row[0]);
    return [pin("Above zero", day, above ? "U" : "D", `${day}: ${above ? "the oscillator turns above zero and stays there for two weeks or more" : "the oscillator turns below zero and stays there for two weeks or more"}`)];
  });
  return {
    config: series(
      ctx,
      stockSource(ctx, [ctx.palette[3], ctx.tone.gain, ctx.tone.loss, ctx.palette[1]], { multiCanvas: true, canvasHeightProportion: "3:2:2" }, {
        ...caption(set.copy),
        xAxis: BUSINESS_DAYS,
        yAxis: [indexPanel(rows), { title: "Oscillator", plot: [columnIn("Above zero"), columnIn("Below zero")] }, { title: "Summation", plot: [lineIn("Summation")] }],
        datamarker: turns,
      }),
      [INDEX, "Above zero", "Below zero", "Summation"],
      rows,
      printed,
      mcclellanCode(set.data.first),
      { datamarker: "turns" },
    ),
    table: monthly(
      "18 currencies against the US dollar: their index, the McClellan oscillator and its running total at the end of each month.",
      ["Month", "Index", "Oscillator", "Summation"],
      rows.map((r) => String(r[0])),
      (last) => [Number(rows[last][1]).toFixed(2), lines[start + last][0].toFixed(2), lines[start + last][1].toFixed(2)],
    ),
    ...cited(set),
  };
};

/* Percent Above Moving Average: the share of the 18 currencies above their 50-day and 200-day averages. */

const PERCENT_CODE = [
  "const table = data.map((row) => [row[0], row[1], ...[row[2], row[3]].map((n) => Number(((Number(n) / 18) * 100).toFixed(2)))]);",
  "const extremes = table.flatMap((row, k) => {",
  "  const next = table.slice(k, k + 3).map((r) => Number(r[2]));",
  "  const prev = k ? Number(table[k - 1][2]) : 50;",
  "  if (k > 0 && prev <= 70 && next.length === 3 && next.every((v) => v > 70))",
  '    return [{ value: "Above 50-day average", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "H", tooltext: `${row[0]}: more than 70% of the currencies trade above their 50-day average` }];',
  "  if (k > 0 && prev >= 30 && next.length === 3 && next.every((v) => v < 30))",
  '    return [{ value: "Above 50-day average", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: "L", tooltext: `${row[0]}: fewer than 30% of the currencies trade above their 50-day average` }];',
  "  return [];",
  "});",
].join("\n");

const percentAbove: Builder = (ctx) => {
  const set = breadthSet("percent-above-moving-average");
  const printed = printedDays(set);
  const rows = printed.map((row) => [row[0], row[1], ...[row[2], row[3]].map((n) => round((Number(n) / 18) * 100))]);
  const extremes = rows.flatMap((row, k) => {
    const next = rows.slice(k, k + 3).map((r) => Number(r[2]));
    const prev = k ? Number(rows[k - 1][2]) : 50;
    const day = String(row[0]);
    if (k > 0 && prev <= 70 && next.length === 3 && next.every((v) => v > 70)) return [pin("Above 50-day average", day, "H", `${day}: more than 70% of the currencies trade above their 50-day average`)];
    if (k > 0 && prev >= 30 && next.length === 3 && next.every((v) => v < 30)) return [pin("Above 50-day average", day, "L", `${day}: fewer than 30% of the currencies trade above their 50-day average`)];
    return [];
  });
  return {
    config: series(
      ctx,
      stockSource(ctx, [ctx.palette[3], ctx.palette[2], ctx.palette[1]], { multiCanvas: true, canvasHeightProportion: "1:1" }, {
        ...caption(set.copy),
        xAxis: BUSINESS_DAYS,
        yAxis: [
          indexPanel(rows),
          {
            title: "Share",
            min: 0,
            max: 100,
            format: { suffix: "%" },
            plot: [lineIn("Above 50-day average"), lineIn("Above 200-day average")],
            referencezone: [{ label: "Normal range, 30% to 70%", valuemin: 30, valuemax: 70, style: { marker: { fill: ctx.ink.subtext, "fill-opacity": ctx.mode === "dark" ? 0.2 : 0.12, stroke: ctx.ink.subtext } } }],
          },
        ],
        datamarker: extremes,
      }),
      [INDEX, "Above 50-day average", "Above 200-day average"],
      rows,
      printed,
      PERCENT_CODE,
      { datamarker: "extremes" },
    ),
    table: monthly(
      "18 currencies against the US dollar: their index and how many trade above their 50-day and 200-day averages, at the end of each month.",
      ["Month", "Index", "Above 50-day", "Above 200-day"],
      printed.map((r) => String(r[0])),
      (last) => [Number(rows[last][1]).toFixed(2), `${printed[last][2]} (${Number(rows[last][2]).toFixed(1)}%)`, `${printed[last][3]} (${Number(rows[last][3]).toFixed(1)}%)`],
    ),
    ...cited(set),
  };
};

/* New Highs and Lows: currencies at a one-year high against the dollar above the line, those at a one-year low below it. */

const RECORDS_CODE = "const table = data.map((row) => [row[0], row[1], row[2], -Number(row[3])]);";

const newHighsLows: Builder = (ctx) => {
  const set = breadthSet("new-highs-and-lows");
  const printed = printedDays(set);
  const rows = printed.map((row) => [row[0], row[1], row[2], -Number(row[3])]);
  return {
    config: series(
      ctx,
      stockSource(ctx, [ctx.palette[3], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "1:1" }, {
        ...caption(set.copy),
        xAxis: BUSINESS_DAYS,
        yAxis: [
          indexPanel(rows),
          // A week's bar adds up its days, so it counts the records set that week.
          { title: "Records", plot: [{ ...columnIn("One-year highs"), aggregation: "Sum" }, { ...columnIn("One-year lows (drawn below zero)"), aggregation: "Sum" }] },
        ],
      }),
      [INDEX, "One-year highs", "One-year lows (drawn below zero)"],
      rows,
      printed,
      RECORDS_CODE,
    ),
    table: monthly(
      "18 currencies against the US dollar: their index at the end of each month, and how many one-year highs and lows they set during it.",
      ["Month", "Index", "One-year highs", "One-year lows"],
      printed.map((r) => String(r[0])),
      (last, from) => [
        Number(rows[last][1]).toFixed(2),
        String(sum(printed.slice(from, last + 1).map((r) => Number(r[2])))),
        String(sum(printed.slice(from, last + 1).map((r) => Number(r[3])))),
      ],
    ),
    ...cited(set),
  };
};

/* Volatility Index: the euro's one-month volatility, worked out from its daily rate, under the rate itself. */

const volatilityCode = (first: string, calm: number, busy: number) =>
  [
    `const start = data.findIndex((row) => row[0] === "${first}");`,
    "const changes = data.map((row, i) => (i ? Math.log(Number(row[1]) / Number(data[i - 1][1])) : 0));",
    "const table = data.slice(start).map((row, k) => {",
    "  const days = changes.slice(start + k - 20, start + k + 1);",
    "  const mean = days.reduce((a, c) => a + c, 0) / 21;",
    "  const volatility = Math.sqrt(days.reduce((a, c) => a + (c - mean) ** 2, 0) / 20) * Math.sqrt(252) * 100;",
    `  return [row[0], row[1], Number(volatility.toFixed(2)), ${calm}, ${busy}];`,
    "});",
    "const busy = table.flatMap((row, k) =>",
    `  k > 0 && Number(row[2]) > ${busy} !== Number(table[k - 1][2]) > ${busy}`,
    `    ? [{ value: "Volatility", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: Number(row[2]) > ${busy} ? "B" : "E", tooltext: \`\${row[0]}: \${Number(row[2]) > ${busy} ? "volatility rises into the busiest tenth of days since 1999" : "volatility falls back below the busiest tenth of days"}\` }]`,
    "    : [],",
    ");",
  ].join("\n");

const volatilityIndex: Builder = (ctx) => {
  const set = MARKET_BREADTH["volatility-index"];
  const { first, levels } = set.data;
  const printed = set.data.rates.map((row) => [...row]);
  const start = printed.findIndex((row) => row[0] === first);
  const changes = printed.map((row, i) => (i ? Math.log(Number(row[1]) / Number(printed[i - 1][1])) : 0));
  const rows = printed.slice(start).map((row, k) => {
    const days = changes.slice(start + k - 20, start + k + 1);
    const mean = days.reduce((a, c) => a + c, 0) / 21;
    const volatility = Math.sqrt(days.reduce((a, c) => a + (c - mean) ** 2, 0) / 20) * Math.sqrt(252) * 100;
    return [row[0], row[1], Number(volatility.toFixed(2)), levels.calm, levels.busy];
  });
  const busy = rows.flatMap((row, k) =>
    k > 0 && Number(row[2]) > levels.busy !== Number(rows[k - 1][2]) > levels.busy
      ? [pin("Volatility", String(row[0]), Number(row[2]) > levels.busy ? "B" : "E", `${row[0]}: ${Number(row[2]) > levels.busy ? "volatility rises into the busiest tenth of days since 1999" : "volatility falls back below the busiest tenth of days"}`)]
      : [],
  );
  const rates = rows.map((r) => Number(r[1]));
  const calmName = `Calm, under ${levels.calm}%`;
  const busyName = `Busy, over ${levels.busy}%`;
  return {
    config: series(
      ctx,
      stockSource(ctx, [ctx.palette[3], ctx.palette[2], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "1:1" }, {
        ...caption(set.copy),
        xAxis: BUSINESS_DAYS,
        yAxis: [
          { title: "Euro", format: { prefix: "$" }, min: Math.floor(Math.min(...rates) * 20) / 20, max: Math.ceil(Math.max(...rates) * 20) / 20, plot: [lineIn("US dollars per euro")] },
          { title: "Volatility", min: 0, max: 16, format: { suffix: "%" }, plot: [{ type: "area", value: "Volatility", style: { area: { "fill-opacity": 0.35 } } }, levelIn(calmName), levelIn(busyName)] },
        ],
        datamarker: busy,
      }),
      ["US dollars per euro", "Volatility", calmName, busyName],
      rows,
      printed,
      volatilityCode(first, levels.calm, levels.busy),
      { datamarker: "busy" },
    ),
    table: monthly(
      "The euro in US dollars and its one-month volatility, scaled to a year, at the end of each month, with the month's highest volatility.",
      ["Month", "Euro", "Volatility", "Highest in month"],
      rows.map((r) => String(r[0])),
      (last, from) => [`$${Number(rows[last][1]).toFixed(4)}`, `${Number(rows[last][2]).toFixed(2)}%`, `${Math.max(...rows.slice(from, last + 1).map((r) => Number(r[2]))).toFixed(2)}%`],
    ),
    ...cited(set),
  };
};

/* Rolling Correlation: how closely the daily changes of the peso and the yen moved over the last 20 days. */

const correlationCode = (first: string) =>
  [
    `const start = data.findIndex((row) => row[0] === "${first}");`,
    "const changes = data.map((row, i) => (i ? [Number(data[i - 1][1]) / Number(row[1]) - 1, Number(data[i - 1][2]) / Number(row[2]) - 1] : [0, 0]));",
    "const correlation = changes.map((_, i) => {",
    "  const w = changes.slice(Math.max(1, i - 19), i + 1);",
    "  if (w.length < 2) return 0;",
    "  const ma = w.reduce((a, c) => a + c[0], 0) / w.length;",
    "  const mb = w.reduce((a, c) => a + c[1], 0) / w.length;",
    "  const both = w.reduce((a, c) => a + (c[0] - ma) * (c[1] - mb), 0);",
    "  const spreadA = w.reduce((a, c) => a + (c[0] - ma) ** 2, 0);",
    "  const spreadB = w.reduce((a, c) => a + (c[1] - mb) ** 2, 0);",
    "  return Number((both / Math.sqrt(spreadA * spreadB)).toFixed(2));",
    "});",
    "const [peso0, yen0] = [Number(data[start][1]), Number(data[start][2])];",
    "const table = data.slice(start).map((row, k) => {",
    "  const r = correlation[start + k];",
    "  return [row[0], Number(((peso0 / Number(row[1])) * 100).toFixed(2)), Number(((yen0 / Number(row[2])) * 100).toFixed(2)), r >= 0 ? r : null, r < 0 ? r : null];",
    "});",
    "const turns = table.flatMap((row, k) => {",
    "  const together = correlation[start + k] >= 0;",
    "  const next = correlation.slice(start + k, start + k + 10);",
    "  if (k === 0 || together === correlation[start + k - 1] >= 0 || next.length < 10 || next.some((r) => r >= 0 !== together)) return [];",
    '  return [{ value: together ? "Move together" : "Move apart", time: row[0], timeformat: "%Y-%m-%d", type: "pin", identifier: together ? "T" : "A", tooltext: `${row[0]}: ${together ? "they start to move together for two weeks or more" : "they start to move apart for two weeks or more"}` }];',
    "});",
  ].join("\n");

const rollingCorrelation: Builder = (ctx) => {
  const set = MARKET_BREADTH["rolling-correlation"];
  const { first } = set.data;
  const printed = set.data.rates.map((row) => [...row]);
  const start = printed.findIndex((row) => row[0] === first);
  const changes = printed.map((row, i) => (i ? [Number(printed[i - 1][1]) / Number(row[1]) - 1, Number(printed[i - 1][2]) / Number(row[2]) - 1] : [0, 0]));
  const correlation = changes.map((_, i) => {
    const w = changes.slice(Math.max(1, i - 19), i + 1);
    if (w.length < 2) return 0;
    const ma = w.reduce((a, c) => a + c[0], 0) / w.length;
    const mb = w.reduce((a, c) => a + c[1], 0) / w.length;
    const both = w.reduce((a, c) => a + (c[0] - ma) * (c[1] - mb), 0);
    const spreadA = w.reduce((a, c) => a + (c[0] - ma) ** 2, 0);
    const spreadB = w.reduce((a, c) => a + (c[1] - mb) ** 2, 0);
    return round(both / Math.sqrt(spreadA * spreadB));
  });
  const [peso0, yen0] = [Number(printed[start][1]), Number(printed[start][2])];
  const rows = printed.slice(start).map((row, k) => {
    const r = correlation[start + k];
    return [row[0], round((peso0 / Number(row[1])) * 100), round((yen0 / Number(row[2])) * 100), r >= 0 ? r : null, r < 0 ? r : null];
  });
  const turns = rows.flatMap((row, k) => {
    const together = correlation[start + k] >= 0;
    const next = correlation.slice(start + k, start + k + 10);
    if (k === 0 || together === correlation[start + k - 1] >= 0 || next.length < 10 || next.some((r) => r >= 0 !== together)) return [];
    const day = String(row[0]);
    return [pin(together ? "Move together" : "Move apart", day, together ? "T" : "A", `${day}: ${together ? "they start to move together for two weeks or more" : "they start to move apart for two weeks or more"}`)];
  });
  return {
    config: series(
      ctx,
      stockSource(ctx, [ctx.palette[3], ctx.palette[7], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "3:2" }, {
        ...caption(set.copy),
        xAxis: BUSINESS_DAYS,
        yAxis: [
          { title: "Start = 100", min: floorOf(rows.map((r) => Number(r[1])), rows.map((r) => Number(r[2]))), plot: [lineIn("Mexican peso"), lineIn("Japanese yen")] },
          { title: "Correlation", min: -1, max: 1, plot: [columnIn("Move together"), columnIn("Move apart")] },
        ],
        datamarker: turns,
      }),
      ["Mexican peso", "Japanese yen", "Move together", "Move apart"],
      rows,
      printed,
      correlationCode(first),
      { datamarker: "turns" },
    ),
    table: monthly(
      "The Mexican peso and the Japanese yen in US dollars, both 100 on 2 January 2025, with the correlation of their last 20 daily changes, at the end of each month.",
      ["Month", "Peso", "Yen", "Correlation"],
      rows.map((r) => String(r[0])),
      (last) => [Number(rows[last][1]).toFixed(2), Number(rows[last][2]).toFixed(2), Number(rows[last][3] ?? rows[last][4]).toFixed(2)],
    ),
    ...cited(set),
  };
};

export const breadthBuilders: Record<string, Builder> = {
  "advance-decline-line": advanceDecline,
  "percent-above-moving-average": percentAbove,
  "volatility-index": volatilityIndex,
  "new-highs-and-lows": newHighsLows,
  "rolling-correlation": rollingCorrelation,
  "mcclellan-oscillator": mcclellan,
};
