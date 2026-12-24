import { chart, str, surface, table, type Builder } from "@/lib/builders/shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { BRENT_MONTHLY } from "@/lib/real-data/markets-shared";
import { WEEKS, type Bar } from "@/lib/builders/stock-data";
import { CANDLES, DATE, OHLC, WEEK_AXIS, firstRows, floorOf, lineIn, priceCells, ratesFrom, realHeading, realSet, round, stockSource } from "@/lib/builders/stock/shared";

/* Price charts on a time axis: candle and bar styles, weekly grouping and a log scale. */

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

export const heikin: Builder = (ctx) => {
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

/**
 * Hollow candles compare each week twice. The body is hollow when the close is above the open and filled when it is
 * below; the colour is green when the close is above the previous close and red when it is below. Two candlestick
 * plots carry the colours, one for weeks that closed up on the week before and one for weeks that closed down, and each
 * draws its rising bodies hollow.
 */
export const hollow: Builder = (ctx) => {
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
export const weekly: Builder = (ctx) => {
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

/** The Brent price's monthly date, as FusionTime reads it. */
const MONTH = { name: "Month", type: "date", format: "%Y-%m" };

/**
 * Brent crude oil's monthly average price since 1987, on a plain axis and on a logarithmic one. Pins mark the bottom of
 * each fall of 40% or more: a fall starts at the highest price since the last bottom, and ends once the price is half as
 * high again as its low. On the plain axis the early falls look tiny; on the log axis a fall of the same share looks the
 * same size.
 */
export const logPrice: Builder = (ctx) => {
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

/** Candles on the standard candlestick type: one a week, with every other month written under its first week. */
export const candlestickChart: Builder = (ctx) => {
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
export const ohlcChart: Builder = (ctx) => {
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
