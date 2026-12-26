import { chart, str, surface, table, type Builder } from "@/lib/builders/shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { DOLLAR_WEIGHTS, JPY_MONTH_ENDS } from "@/lib/real-data/markets-shared";
import { WEEKS, fxDays, weekly as weeklyCandles } from "@/lib/builders/stock-data";
import { sum } from "@/lib/math";
import { CANDLES, DATE, OHLC, WEEK_AXIS, columnIn, diverging, firstRows, floorOf, lineIn, ratesFrom, realHeading, realSet, round, stockSource, weekText } from "@/lib/builders/stock/shared";

/* Comparisons and returns: a currency against others and against its own peak, and a trading rule's results. */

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
export const performance: Builder = (ctx) => {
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

/** News that moved the dollar against the yen: the week it fell in, its flag's letter and what its tooltip says. */
const EVENTS: readonly [week: string, letter: string, text: string][] = [
  ["2025-03-31", "T", "2 April 2025: the US announces tariffs on its trading partners, and the dollar falls"],
  ["2025-10-06", "V", "4 October 2025: Sanae Takaichi wins her party's vote to lead Japan, and the yen falls"],
  ["2026-04-27", "J", "30 April 2026: Japan starts to buy yen with its dollars, for the first time since 2024"],
  ["2026-07-27", "U", "30 July 2026: Japan buys a record ¥7.98 trillion in one day. The US joins in the day after"],
  ["2026-12-14", "R", "18 December 2026: the Bank of Japan raises its rate to 1.5%, the highest since 1995"],
];
/** What Japan's finance ministry spent on yen, day by day, in trillions of yen. Every other day since 2025 is zero. */
const BOUGHT: readonly [day: string, trillions: number][] = [
  ["2026-04-30", 6.2787],
  ["2026-05-04", 0.7802],
  ["2026-05-06", 4.6759],
  ["2026-07-30", 7.9756],
  ["2026-07-31", 5.5523],
  ["2026-08-03", 1.8714],
];
/** The price the rate came back to again and again, and where Japan stepped in. */
const LEVEL = 160;

/** Adds up the yen bought in the seven days from each Monday. A week without any is null. */
const BOUGHT_CODE = [
  "const table = data.map((row) => {",
  "  const monday = Date.parse(String(row[0]));",
  "  const days = bought.filter(([day]) => Date.parse(String(day)) >= monday && Date.parse(String(day)) < monday + 7 * 864e5);",
  "  const yen = days.reduce((sum, [, trillions]) => sum + Number(trillions), 0);",
  "  return [...row, days.length ? Number(yen.toFixed(2)) : null];",
  "});",
].join("\n");

function boughtIn(monday: string) {
  const from = Date.parse(monday);
  const days = BOUGHT.filter(([day]) => Date.parse(day) >= from && Date.parse(day) < from + 7 * 864e5);
  return days.length ? round(sum(days.map(([, yen]) => yen))) : null;
}

/** Candles with a flag for each piece of news, a line at a price that mattered, and the yen Japan bought in a panel below. */
export const eventsAndLevels: Builder = (ctx) => {
  const set = realSet(ctx);
  const shown = WEEKS.slice(WEEKS.findIndex((row) => row[0] === set.data.first)).map((row) => row.slice(0, 5));
  const rows = shown.map((row) => [...row, boughtIn(String(row[0]))]);
  const flags = EVENTS.map(([time, identifier, tooltext]) => ({ value: "Close", time, timeformat: "%Y-%m-%d", type: "flag", identifier, tooltext }));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[1]], { multiCanvas: true, canvasHeightProportion: "3:1" }, {
        ...realHeading(ctx),
        xAxis: WEEK_AXIS,
        yAxis: [
          {
            title: "Yen per dollar",
            format: { prefix: "¥" },
            min: floorOf(shown.map((r) => Number(r[3]))),
            plot: [CANDLES],
            referenceline: [{ value: LEVEL, label: `¥${LEVEL}`, style: { marker: { fill: ctx.tone.warn, stroke: ctx.tone.warn, "stroke-dasharray": "4 4" } } }],
          },
          { title: "Bought", format: { prefix: "¥", suffix: "tn" }, min: 0, plot: [columnIn("Yen bought by Japan")] },
        ],
        datamarker: flags,
      }),
      timeseries: { schema: [DATE, ...[...OHLC, "Yen bought by Japan"].map((name) => ({ name, type: "number" }))], rows },
      code: {
        before: "",
        rows: shown,
        after: [
          `const bought = ${JSON.stringify(BOUGHT)};`,
          BOUGHT_CODE,
          `const events = ${JSON.stringify(EVENTS, null, 2)};`,
          'const flags = events.map(([time, identifier, tooltext]) => ({ value: "Close", time, timeformat: "%Y-%m-%d", type: "flag", identifier, tooltext }));',
        ].join("\n"),
        fields: { data: "new FusionCharts.DataStore().createDataTable(table, schema)", datamarker: "flags" },
      },
    },
    table: table(
      "The news marked on the chart, and the yen Japan bought.",
      ["Mark", "Week of", "What happened"],
      [
        ...EVENTS.map(([time, letter, text]) => [`Flag ${letter}`, time, text]),
        ...rows.flatMap((row) => (row[5] ? [["Column", String(row[0]), `Japan bought ¥${row[5]} trillion`]] : [])),
        ["Line", "", `¥${LEVEL} per dollar`],
      ],
    ),
    ...cited(set),
  };
};

/**
 * The currencies of the Fed's broad dollar index that the H.10 and the ECB both publish, by region, with whether the Fed
 * quotes them in dollars per unit and a shorter name for a narrow tile. The tiles are cut in this order, down and across
 * in turn, which keeps each of them wide enough for its name.
 */
const REGIONS: { region: string; currencies: [string, string, boolean, string?][] }[] = [
  { region: "Americas", currencies: [["Peso", "MXN", false], ["Canadian dollar", "CAD", false], ["Real", "BRL", false]] },
  { region: "Europe", currencies: [["Euro", "EUR", true], ["Krona", "SEK", false], ["Pound", "GBP", true], ["Swiss franc", "CHF", false]] },
  {
    region: "Asia and Pacific",
    currencies: [["Yuan", "CNY", false], ["Yen", "JPY", false], ["Won", "KRW", false], ["Singapore dollar", "SGD", false], ["Rupee", "INR", false], ["Ringgit", "MYR", false], ["Baht", "THB", false], ["Australian dollar", "AUD", true], ["Hong Kong dollar", "HKD", false, "HK dollar"]],
  },
];

/** Each currency sized by its weight in the Fed's broad dollar index, coloured by its change in value against the dollar this year. */
export const marketMap: Builder = (ctx) => {
  const set = realSet(ctx);
  const c = diverging(ctx);
  const sign = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  // FusionCharts may break a line after a plain minus sign, so a tile gets the hyphen that never breaks.
  const onOneLine = (text: string) => text.replace("-", "\u2011");
  const parent = ctx.mode === "dark" ? "#2A2F3C" : "#C9CCD6";
  const regions = REGIONS.map(({ region, currencies }) => ({
    region,
    currencies: currencies.map(([name, code, perUnit, short]) => {
      const days = fxDays(code).filter(([date]) => date >= set.data.first);
      const [first, last] = [days[0][1], days[days.length - 1][1]];
      return { name, tile: short ?? name, weight: DOLLAR_WEIGHTS.weights[code], first, last, change: round(((perUnit ? last / first : first / last) - 1) * 100) };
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
          algorithm: "sliceanddice",
          slicingMode: "alternate",
          labelFontSize: "11",
          showChildLabels: "1",
          showParent: "1",
          horizontalPadding: "1",
          verticalPadding: "1",
          plotBorderThickness: "0.6",
          plotBorderColor: surface(ctx.mode),
          labelGlow: "0",
          baseFontColor: ctx.ink.text,
          legendCaption: "Change in value against the US dollar in 2026",
          // The color scale's figures, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "30",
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
              data: r.currencies.map((x) => ({ label: `${x.tile} ${onOneLine(sign(x.change))}`, value: str(x.weight), svalue: str(x.change) })),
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
export const monthlyReturns: Builder = (ctx) => {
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
          // The color scale's figures, clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "28",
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

/** The euro's weekly close in dollars, its highest so far, and how far below that peak it sits, in percent. A pin marks the deepest point. */
export const drawdown: Builder = (ctx) => {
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
export const rotation: Builder = (ctx) => {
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

/** The rule's average: the 10 weekly closes up to and including each week. */
const RULE_WEEKS = 10;
/** The dollars the rule holds. */
const HELD = 10_000;

/**
 * A simple rule on the dollar's weekly close in yen: hold $10,000 through each week that follows a close above the
 * 10-week average, and nothing otherwise. Each week's result in yen, split into gains and losses, and the running total;
 * pins mark the best and worst week.
 */
export const profitAndLoss: Builder = (ctx) => {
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
