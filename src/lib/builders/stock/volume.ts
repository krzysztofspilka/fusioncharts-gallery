import { rng } from "@/lib/data";
import { chart, num, str, table, type Builder } from "@/lib/builders/shared";
import { BOOK, DEPTH, FIRST_DAY, INTRADAY, SIMULATED, simCaption, type Bar } from "@/lib/builders/stock-data";
import { sum } from "@/lib/math";
import { CANDLES, DAYS_CODE, OHLC, SIM_AXIS, bandIn, columnIn, daily, dayOf, field, firstRows, floorOf, heading, jiggle, lineIn, mark, priceCells, round, simBars, stockSource, turns } from "@/lib/builders/stock/shared";

/* Volume and order demos. No open source publishes this data, so they draw simulated prices and say so. */

/** Volume split by the day's candle, so up-day and down-day volume take the candle colours (`volume` is set first). */
const VOLUME_SPLIT_CODE = [
  "const upVolume = volume.map((v, i) => (close[i] >= Number(data[i][1]) ? v : null));",
  "const downVolume = volume.map((v, i) => (close[i] >= Number(data[i][1]) ? null : v));",
].join("\n");
const volumeSplit = (b: Bar[]) => {
  const [open, close, volume] = [1, 4, 5].map((k) => field(b, k));
  return { upVolume: volume.map((v, i) => (close[i] >= open[i] ? v : null)), downVolume: volume.map((v, i) => (close[i] >= open[i] ? null : v)) };
};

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
export const moneyFlow = daily({
  volume: true,
  simulated: { why: "volume", caption: "Simulated prices with their money flow" },
  columns: [
    ["Up", "upVolume"],
    ["Down", "downVolume"],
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
  dataSource: (ctx, shown, c) =>
    stockSource(ctx, [ctx.tone.gain, ctx.tone.loss, ctx.palette[1], ctx.tone.gain, ctx.tone.loss], { multiCanvas: true, canvasHeightProportion: "3:1:1:1" }, {
      xAxis: SIM_AXIS,
      yAxis: [
        { title: "Price", format: { prefix: "$" }, min: floorOf(shown.map((r) => r[3])), plot: { type: "ohlc", name: "Price", value: { open: "Open", high: "High", low: "Low", close: "Close" } } },
        { title: "Volume", plot: [columnIn("Up"), columnIn("Down")] },
        { title: "A/D", format: { suffix: "M" }, plot: [lineIn("A/D")] },
        // Room over the highest value for its pin.
        { title: "CMF", max: round(Math.max(...c.cmf.map(Number)) + 0.25), plot: [{ type: "area", name: "Buying", value: "Buying" }, { type: "area", name: "Selling", value: "Selling" }], referenceline: [{ label: "Zero", value: 0 }] },
      ],
    }),
  summary: (shown, c) =>
    table(
      "Simulated daily prices and volume with the accumulation/distribution line in millions and the 20-day money flow (first 8 of 130 days).",
      ["Date", "High", "Low", "Close", "Volume", "A/D (M)", "Money flow"],
      firstRows(shown).map((row, i) => [String(row[0]), ...row.slice(2, 5).map((v) => Number(v).toFixed(2)), num(Number(row[5])), Number(c.ad[i]).toFixed(2), Number(c.cmf[i]).toFixed(3)]),
    ),
});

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

export const intraday: Builder = (ctx) => {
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

/** Orders waiting at each price, added up from the best price outward: bids on the left, asks on the right. */
export const depthChart: Builder = (ctx) => {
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

export const profile: Builder = (ctx) => {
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
          { seriesname: "Up", color: ctx.tone.gain, data: cells(p.up) },
          { seriesname: "Down", color: ctx.tone.loss, data: cells(p.down) },
        ],
      },
      code: {
        before: [`const days = ${JSON.stringify(shown.map((r) => [r[1], r[2], r[3], r[4], r[5]]))};`, PROFILE_CODE].join("\n"),
        fields: {
          categories: "[{ category: labels.map((label) => ({ label })) }]",
          dataset: [
            "[",
            `    { seriesname: "Up", color: "${ctx.tone.gain}", data: rows.map((i) => ({ value: up[i].toFixed(2), ...(i >= lo && i <= hi ? {} : { alpha: "35" }) })) },`,
            `    { seriesname: "Down", color: "${ctx.tone.loss}", data: rows.map((i) => ({ value: down[i].toFixed(2), ...(i >= lo && i <= hi ? {} : { alpha: "35" }) })) },`,
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `Simulated volume traded near each price, by rising and falling days. Full-color rows are the value area, which holds ${p.share}% of the volume.`,
      ["Price range", "Up days (M)", "Down days (M)", "Value area"],
      p.labels.map((l, i) => [l, p.up[i].toFixed(2), p.down[i].toFixed(2), p.inValue[i] ? "Yes" : "No"]),
    ),
    source: SIMULATED.volume,
  };
};

/**
 * Orders at the best eight prices on each side as one price ladder: asks above, the spread, bids below, so the best
 * prices meet in the middle as on a trading screen.
 */
export const orderBook: Builder = (ctx) => {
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

const OBV_CODE = [
  "const volume = data.map((row) => Number(row[5]));",
  "let total = 0;",
  "const obv = close.map((c, i) => {",
  "  total += i && c > close[i - 1] ? volume[i] : i && c < close[i - 1] ? -volume[i] : 0;",
  "  return Number((total / 1e6).toFixed(2));",
  "});",
].join("\n");

export const onBalanceVolume = daily({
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
