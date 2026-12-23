import { chart, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import { floorOf, levelIn, lineIn, stockSource } from "@/lib/builders/market-shared";
import { cited, copyAttrs, sourceLine } from "@/lib/real-data";
import type { RealCopy } from "@/lib/real-data/types";
import { MARKET_ECONOMY } from "@/lib/real-data/market-economy";

/*
 * Market & Economy demos on real data: the US Treasury's yield curve and the gap between its 10-year and 2-year
 * yields, the euro's real exchange rate against its long-run average, and the months US natural gas usually rises.
 */

const TABLE_DATA = "new FusionCharts.DataStore().createDataTable(table, schema)";
const MONTH = { name: "Month", type: "date", format: "%Y-%m" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const caption = (copy: RealCopy) => ({ caption: { text: copy.caption }, subcaption: { text: sourceLine(copy) } });
const longDate = (date: string) => `${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

/* Yield Curve: the Treasury's par yields at each maturity on three days, a year apart. */

const yieldCurve: Builder = (ctx) => {
  const set = MARKET_ECONOMY["yield-curve"];
  const { maturities, curves } = set.data;
  const colors = [ctx.palette[1], ctx.palette[2], ctx.palette[3]];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          yAxisMinValue: "3",
          yAxisMaxValue: "5.5",
          adjustDiv: "0",
          numDivLines: "4",
          decimals: "2",
          forceYAxisValueDecimals: "1",
          yAxisValueDecimals: "1",
          drawAnchors: "1",
          anchorRadius: "4",
          anchorBorderThickness: "2",
          lineThickness: "2.5",
          plotToolText: "<b>$seriesName</b><br>$label: $dataValue",
        }),
        categories: [{ category: maturities.map((label) => ({ label })) }],
        dataset: curves.map((c, i) => ({
          seriesname: longDate(c.date),
          color: colors[i],
          anchorBgColor: colors[i],
          data: c.rates.map((v) => ({ value: String(v) })),
        })),
      },
    },
    table: table(
      "US Treasury par yields at each maturity, at the close on three days.",
      ["Maturity", ...curves.map((c) => longDate(c.date))],
      maturities.map((m, i) => [m, ...curves.map((c) => `${c.rates[i].toFixed(2)}%`)]),
    ),
    ...cited(set),
  };
};

/* Yield Spread and Recessions: the gap between 10-year and 2-year yields each month, with NBER's recessions shaded. */

const SPREAD_CODE = (recessions: readonly (readonly [string, string])[], marker: Record<string, unknown>) =>
  [
    "const table = data.map((row) => [row[0], row[1], 0]);",
    `const recessions = ${JSON.stringify(recessions)}.map(([start, end]) => ({ start, end, timeformat: "%Y-%m-%d", type: "full", style: ${JSON.stringify(marker)} }));`,
    "const inversions = data.flatMap((row, i) =>",
    "  i > 0 && Number(row[1]) < 0 && Number(data[i - 1][1]) >= 0",
    '    ? [{ value: "Spread", time: row[0], timeformat: "%Y-%m", type: "pin", identifier: "I", tooltext: `${row[0]}: the gap drops below zero and the curve inverts` }]',
    "    : [],",
    ");",
  ].join("\n");

const yieldSpread: Builder = (ctx) => {
  const set = MARKET_ECONOMY["yield-spread-and-recessions"];
  const { months, recessions } = set.data;
  const printed = months.map((row) => [...row]);
  const rows = printed.map((row) => [row[0], row[1], 0]);
  const marker = { marker: { fill: ctx.ink.subtext, "fill-opacity": ctx.mode === "dark" ? 0.4 : 0.32 } };
  const shaded = recessions.map(([start, end]) => ({ start, end, timeformat: "%Y-%m-%d", type: "full", style: marker }));
  const inversions = printed.flatMap((row, i) =>
    i > 0 && Number(row[1]) < 0 && Number(printed[i - 1][1]) >= 0
      ? [{ value: "Spread", time: row[0], timeformat: "%Y-%m", type: "pin", identifier: "I", tooltext: `${row[0]}: the gap drops below zero and the curve inverts` }]
      : [],
  );
  const years = [...new Set(printed.map((r) => String(r[0]).slice(0, 4)))];
  const inRecession = (month: string) => recessions.some(([a, b]) => a.slice(0, 7) <= month && b.slice(0, 7) >= month);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[3], ctx.tone.loss], {}, {
        ...caption(set.copy),
        xAxis: { timemarker: shaded },
        yAxis: [{ title: set.copy.yAxis, format: { suffix: set.copy.suffix }, plot: [lineIn("Spread"), levelIn("Zero: inverted below")] }],
        datamarker: inversions,
      }),
      timeseries: { schema: [MONTH, { name: "Spread", type: "number" }, { name: "Zero: inverted below", type: "number" }], rows },
      code: {
        before: "",
        rows: printed,
        after: SPREAD_CODE(recessions, marker),
        fields: { data: TABLE_DATA, xAxis: "{ timemarker: recessions }", datamarker: "inversions" },
      },
    },
    table: table(
      "The 10-year minus the 2-year US Treasury yield, from monthly averages of the daily gap, by year, with the months NBER counts as recession.",
      ["Year", "Average gap", "Lowest month", "Months in recession"],
      years.map((year) => {
        const list = printed.filter((r) => String(r[0]).startsWith(year));
        const values = list.map((r) => Number(r[1]));
        const recession = list.filter((r) => inRecession(String(r[0]))).length;
        return [year, `${(values.reduce((a, v) => a + v, 0) / values.length).toFixed(2)}%`, `${Math.min(...values).toFixed(2)}%`, recession ? String(recession) : ""];
      }),
    ),
    ...cited(set),
  };
};

/* Valuation Bands: the euro's real exchange rate, with bands 10% either side of its average since 1999. */

const VALUATION_CODE = (band: number) =>
  [
    "const average = Number((data.reduce((a, row) => a + Number(row[1]), 0) / data.length).toFixed(2));",
    `const table = data.map((row) => [row[0], row[1], Number((average * ${1 - band}).toFixed(2)), average, Number((average * ${1 + band}).toFixed(2))]);`,
  ].join("\n");

const valuationBands: Builder = (ctx) => {
  const set = MARKET_ECONOMY["valuation-bands"];
  const { months, band } = set.data;
  const printed = months.map((row) => [...row]);
  const average = Number((printed.reduce((a, row) => a + Number(row[1]), 0) / printed.length).toFixed(2));
  const rows = printed.map((row) => [row[0], row[1], Number((average * (1 - band)).toFixed(2)), average, Number((average * (1 + band)).toFixed(2))]);
  const pct = Math.round(band * 100);
  const names = ["Euro, Q1 1999 = 100", `Cheap, ${pct}% under average`, "Average since 1999", `Dear, ${pct}% over average`];
  const years = [...new Set(printed.map((r) => String(r[0]).slice(0, 4)))];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: stockSource(ctx, [ctx.palette[3], ctx.ink.subtext, ctx.palette[2]], {}, {
        ...caption(set.copy),
        yAxis: [
          {
            title: set.copy.yAxis,
            min: floorOf(rows.map((r) => Number(r[1])), rows.map((r) => Number(r[2]))),
            plot: [
              { type: "area-range", name: `Usual range, ${pct}% either side`, value: { high: names[3], low: names[1] }, style: { area: { "fill-opacity": 0.18 } } },
              levelIn(names[2]),
              { ...lineIn(names[0]), style: { line: { "stroke-width": 2.5 } } },
            ],
          },
        ],
      }),
      timeseries: { schema: [MONTH, ...names.map((name) => ({ name, type: "number" }))], rows },
      code: { before: "", rows: printed, after: VALUATION_CODE(band), fields: { data: TABLE_DATA } },
    },
    table: table(
      `The euro's real exchange rate against 40 trading partners, Q1 1999 = 100: each year's average, and how it compares with the average since 1999, ${average.toFixed(2)}.`,
      ["Year", "Average", "Against the long-run average", "Reading"],
      years.map((year) => {
        const values = printed.filter((r) => String(r[0]).startsWith(year)).map((r) => Number(r[1]));
        const mean = values.reduce((a, v) => a + v, 0) / values.length;
        const gap = (mean / average - 1) * 100;
        return [year, mean.toFixed(2), `${gap >= 0 ? "+" : ""}${gap.toFixed(1)}%`, gap < -pct ? "Cheap" : gap > pct ? "Dear" : "Usual"];
      }),
    ),
    ...cited(set),
  };
};

/* Seasonality: for each calendar month, how often US natural gas rose and its average change, over 20 years. */

const SEASONALITY_CODE = (from: number, columns: string, line: string) =>
  [
    `const months = ${JSON.stringify(MONTHS)};`,
    `const changes = prices.slice(1).map((p, i) => ({ month: (i + ${from + 1}) % 12, change: (p / prices[i] - 1) * 100 }));`,
    "const rose = months.map((_, m) => Number(((changes.filter((c) => c.month === m && c.change > 0).length / changes.filter((c) => c.month === m).length) * 100).toFixed(1)));",
    "const average = months.map((_, m) => {",
    "  const list = changes.filter((c) => c.month === m);",
    "  return Number((list.reduce((a, c) => a + c.change, 0) / list.length).toFixed(2));",
    "});",
    "const dataset = [",
    `  { seriesname: "Years it rose", color: "${columns}", data: rose.map((v) => ({ value: String(v) })) },`,
    `  { seriesname: "Average change", parentYAxis: "S", renderAs: "line", color: "${line}", anchorBgColor: "${line}", lineThickness: "3", data: average.map((v) => ({ value: String(v) })) },`,
    "];",
  ].join("\n");

const seasonality: Builder = (ctx: BuildContext) => {
  const set = MARKET_ECONOMY.seasonality;
  const { prices } = set.data;
  const from = Number(set.data.from.slice(5)) - 1;
  const changes = prices.slice(1).map((p, i) => ({ month: (i + from + 1) % 12, change: (p / prices[i] - 1) * 100 }));
  const rose = MONTHS.map((_, m) => Number(((changes.filter((c) => c.month === m && c.change > 0).length / changes.filter((c) => c.month === m).length) * 100).toFixed(1)));
  const average = MONTHS.map((_, m) => {
    const list = changes.filter((c) => c.month === m);
    return Number((list.reduce((a, c) => a + c.change, 0) / list.length).toFixed(2));
  });
  const [columns, line] = [ctx.palette[3], ctx.palette[2]];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          pYAxisName: "Years it rose",
          sYAxisName: "Average change",
          numberSuffix: "%",
          sNumberSuffix: "%",
          pYAxisMinValue: "0",
          pYAxisMaxValue: "100",
          sYAxisMinValue: "-8",
          sYAxisMaxValue: "8",
          adjustDiv: "0",
          numDivLines: "3",
          plotSpacePercent: "35",
          drawAnchors: "1",
          anchorRadius: "4",
        }),
        categories: [{ category: MONTHS.map((label) => ({ label })) }],
        dataset: [
          { seriesname: "Years it rose", color: columns, data: rose.map((v) => ({ value: String(v) })) },
          { seriesname: "Average change", parentYAxis: "S", renderAs: "line", color: line, anchorBgColor: line, lineThickness: "3", data: average.map((v) => ({ value: String(v) })) },
        ],
        trendlines: [{ line: [{ startValue: "50", displayValue: "Half the years", color: ctx.ink.subtext, dashed: "1", valueOnRight: "1" }] }],
      },
      code: {
        before: [`const prices = [\n${chunks(prices, 12).map((year) => `  ${year.join(", ")},`).join("\n")}\n];`, "", SEASONALITY_CODE(from, columns, line)].join("\n"),
        fields: { categories: "[{ category: months.map((label) => ({ label })) }]", dataset: "dataset" },
      },
    },
    table: table(
      "US natural gas at Henry Hub: for each calendar month, how often its average price rose from the month before, and the average change, in the 20 years to November 2026.",
      ["Month", "Years it rose", "Share", "Average change"],
      MONTHS.map((m, i) => {
        const list = changes.filter((c) => c.month === i);
        return [m, `${list.filter((c) => c.change > 0).length} of ${list.length}`, `${rose[i]}%`, `${average[i].toFixed(2)}%`];
      }),
    ),
    ...cited(set),
  };
};

/** A list in rows of `size`, so the Code tab prints a year of prices to a line. */
const chunks = <T,>(list: readonly T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

export const economyBuilders: Record<string, Builder> = {
  "yield-spread-and-recessions": yieldSpread,
  "valuation-bands": valuationBands,
  seasonality,
  "yield-curve": yieldCurve,
};
