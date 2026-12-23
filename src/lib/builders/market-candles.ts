import { rng } from "@/lib/data";
import { chart, mix, str, surface, table, type Attrs, type BuildContext, type Builder } from "@/lib/builders/shared";
import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { PATTERN_DAYS } from "@/lib/builders/market-data";
import { firstRows, round, rowsCode } from "@/lib/builders/market-shared";
import { WEEKS, fxDays, mondayOf, simCaption, weekly } from "@/lib/builders/stock-data";
import { cited, copyAttrs, sourceLine, unitText } from "@/lib/real-data";
import { CUSTOM_MARKET } from "@/lib/real-data/custom-market";
import { STOCK } from "@/lib/real-data/stock";

/*
 * Demos on the standard candlestick type, which can colour single candles, label them and sit in a grid of small
 * charts. Thin wicks need `plotLineThickness` and the plot border settings, or they almost disappear. They draw the
 * Federal Reserve's daily exchange rates, grouped into weekly or longer candles; Candlestick Patterns draws hand-made
 * prices, because real prices rarely hold five textbook patterns in a row.
 */

type Day = [number, number, number, number];

/** Candle colours and line widths every demo here shares. */
const candleLook = (ctx: BuildContext, width = "1.5"): Attrs => ({
  showVolumeChart: "0",
  plotLineThickness: width,
  plotLineAlpha: "100",
  showPlotBorder: "1",
  plotBorderThickness: width,
  plotBorderAlpha: "100",
  bearFillColor: ctx.tone.loss,
  bearBorderColor: ctx.tone.loss,
  bullFillColor: ctx.tone.gain,
  bullBorderColor: ctx.tone.gain,
});

/** Shuffle scales each price series by its own factor, which keeps the shapes. */
const scaled = (days: Day[], rand: (() => number) | null): Day[] => {
  if (!rand) return days;
  const k = 0.85 + rand() * 0.3;
  return days.map((d) => d.map((v) => round(v * k)) as Day);
};

const candleData = (days: Day[]) => days.map(([open, high, low, close], i) => ({ x: str(i + 1), open: String(open), high: String(high), low: String(low), close: String(close) }));

/* Candlestick Patterns: simulated, hand-made prices with five classic shapes, each named by a text annotation. */

/**
 * Each label sits over the candles it names, at the top or bottom edge of the plot where the prices leave room:
 * `$dataset.0.set.N.x` is the centre of candle N + 1, so the labels follow the candles at any size.
 */
const PATTERNS: { name: string; from: number; to: number; at: number; top: boolean; tone: "gain" | "loss" | "neutral" }[] = [
  { name: "Hammer", from: 4, to: 4, at: 4, top: false, tone: "gain" },
  { name: "Bullish engulfing", from: 7, to: 8, at: 8, top: true, tone: "gain" },
  { name: "Doji", from: 12, to: 12, at: 12, top: false, tone: "neutral" },
  { name: "Morning star", from: 15, to: 17, at: 16, top: true, tone: "gain" },
  { name: "Shooting star", from: 21, to: 21, at: 21, top: false, tone: "loss" },
];

const candlestickPatterns: Builder = (ctx) => {
  const days = scaled(PATTERN_DAYS, ctx.d.seed ? rng(ctx.d.seed + 307) : null);
  const k = days[0][0] / PATTERN_DAYS[0][0];
  const colour = { gain: ctx.tone.gain, loss: ctx.tone.loss, neutral: ctx.ink.label };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...simCaption("Five candle patterns in hand-made prices", "patterns"),
          ...candleLook(ctx),
          pYAxisName: "Price",
          numberPrefix: "$",
          PYAxisMinValue: str(Math.floor(84 * k)),
          PYAxisMaxValue: str(Math.ceil(116 * k)),
          adjustDiv: "0",
          numPDivLines: "3",
          showLabels: "0",
        }),
        categories: [{ category: [{ label: " ", x: "1" }] }],
        dataset: [{ data: candleData(days).map((d, i) => ({ ...d, tooltext: `Day ${i + 1}<br>Open ${d.open}, high ${d.high}<br>Low ${d.low}, close ${d.close}` })) }],
        // A light band behind the candles of each pattern.
        vtrendlines: [
          {
            line: PATTERNS.map((p) => ({
              startvalue: String(p.from - 0.45),
              endvalue: String(p.to + 0.45),
              istrendzone: "1",
              color: colour[p.tone],
              alpha: "10",
              displayvalue: " ",
            })),
          },
        ],
        annotations: {
          groups: [
            {
              id: "patterns",
              showBelow: "0",
              items: PATTERNS.map((p) => ({
                id: `pattern-${p.at}`,
                type: "text",
                text: p.name,
                bold: "1",
                fontSize: "12",
                color: colour[p.tone],
                x: `$dataset.0.set.${p.at - 1}.x`,
                y: p.top ? "$canvasStartY + 12" : "$canvasEndY - 12",
              })),
            },
          ],
        },
      },
    },
    table: table(
      "Simulated, hand-made daily prices that contain five candle patterns.",
      ["Day", "Open", "High", "Low", "Close", "Pattern"],
      days.map((d, i) => [str(i + 1), ...d.map((v) => v.toFixed(2)), PATTERNS.find((p) => i + 1 >= p.from && i + 1 <= p.to)?.name ?? ""]),
    ),
  };
};

/* Mini Chart Grid: twelve small candlestick charts, one config each, in a CSS grid. */

/** Chart settings every small chart shares: no axes or labels, so the shape of the month stands out. */
const miniLook = (ctx: BuildContext): Attrs =>
  chart(ctx, {
    ...candleLook(ctx, "1.2"),
    captionFontSize: "12",
    captionFontBold: "1",
    captionAlignment: "left",
    showYAxisValues: "0",
    showLabels: "0",
    numPDivLines: "0",
    pYAxisName: "",
    showLegend: "0",
    chartLeftMargin: "4",
    chartRightMargin: "4",
    chartTopMargin: "4",
    chartBottomMargin: "4",
  });

const MINI_CODE = (shared: Attrs, weeks: string[], prices: Record<string, Day[]>, gain: string, loss: string) =>
  [
    `const shared = ${JSON.stringify(shared, null, 2)};`,
    "",
    `const weeks = ${JSON.stringify(weeks)};`,
    "",
    "const prices = {",
    ...Object.entries(prices).map(([name, days]) => `  ${JSON.stringify(name)}: ${JSON.stringify(days)},`),
    "};",
    "",
    "const charts = Object.entries(prices).map(([name, days]) => {",
    "  const change = Number(((days[days.length - 1][3] / days[0][0] - 1) * 100).toFixed(1));",
    "  const lows = days.map((d) => d[2]);",
    "  const highs = days.map((d) => d[1]);",
    "  return {",
    '    name: `${name}, ${change < 0 ? "down" : "up"} ${Math.abs(change).toFixed(1)}% over ${days.length} weeks`,',
    "    dataSource: {",
    "      chart: {",
    "        ...shared,",
    '        caption: `${name}  ${change < 0 ? "" : "+"}${change.toFixed(1)}%`,',
    `        captionFontColor: change < 0 ? "${loss}" : "${gain}",`,
    "        PYAxisMinValue: String(Number((Math.min(...lows) * 0.99).toFixed(4))),",
    "        PYAxisMaxValue: String(Number((Math.max(...highs) * 1.01).toFixed(4))),",
    "      },",
    '      categories: [{ category: [{ label: " ", x: "1" }] }],',
    "      dataset: [",
    "        {",
    "          data: days.map(([open, high, low, close], i) => ({",
    "            x: String(i + 1),",
    "            open: String(open),",
    "            high: String(high),",
    "            low: String(low),",
    "            close: String(close),",
    "            tooltext: `${name}, week of ${weeks[i]}<br>Open ${open}, close ${close}`,",
    "          })),",
    "        },",
    "      ],",
    "    },",
    "  };",
    "});",
  ].join("\n");

/** The twelve pairs, as traders quote them: the Fed quotes the first three currencies in dollars and the rest per dollar. */
const WATCHED: [string, string][] = [
  ["EUR/USD", "EUR"],
  ["GBP/USD", "GBP"],
  ["AUD/USD", "AUD"],
  ["USD/JPY", "JPY"],
  ["USD/CHF", "CHF"],
  ["USD/CAD", "CAD"],
  ["USD/CNY", "CNY"],
  ["USD/INR", "INR"],
  ["USD/KRW", "KRW"],
  ["USD/SGD", "SGD"],
  ["USD/MXN", "MXN"],
  ["USD/BRL", "BRL"],
];

const miniChartGrid: Builder = (ctx) => {
  const set = STOCK["mini-chart-grid"];
  const candles = WATCHED.map(([name, code]) => [name, weekly(fxDays(code).filter(([date]) => date >= set.data.first))] as const);
  const weeks = candles[0][1].map((w) => w[0]);
  const prices: Record<string, Day[]> = Object.fromEntries(candles.map(([name, list]) => [name, list.map((w) => [w[1], w[2], w[3], w[4]] as Day)]));
  const shared = { ...miniLook(ctx), subCaption: sourceLine(set.copy), subCaptionFontSize: "10", subCaptionFontBold: "0" };
  const charts = Object.entries(prices).map(([name, days]) => {
    const change = Number(((days[days.length - 1][3] / days[0][0] - 1) * 100).toFixed(1));
    const lows = days.map((d) => d[2]);
    const highs = days.map((d) => d[1]);
    return {
      name: `${name}, ${change < 0 ? "down" : "up"} ${Math.abs(change).toFixed(1)}% over ${days.length} weeks`,
      dataSource: {
        chart: {
          ...shared,
          caption: `${name}  ${change < 0 ? "" : "+"}${change.toFixed(1)}%`,
          captionFontColor: change < 0 ? ctx.tone.loss : ctx.tone.gain,
          PYAxisMinValue: String(Number((Math.min(...lows) * 0.99).toFixed(4))),
          PYAxisMaxValue: String(Number((Math.max(...highs) * 1.01).toFixed(4))),
        },
        categories: [{ category: [{ label: " ", x: "1" }] }],
        dataset: [
          {
            data: days.map(([open, high, low, close], i) => ({
              x: String(i + 1),
              open: String(open),
              high: String(high),
              low: String(low),
              close: String(close),
              tooltext: `${name}, week of ${weeks[i]}<br>Open ${open}, close ${close}`,
            })),
          },
        ],
      },
    };
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: charts[0].dataSource,
      grid: { columns: 3, minWidth: 140, height: 160, charts },
      code: { before: MINI_CODE(shared, weeks, prices, ctx.tone.gain, ctx.tone.loss), fields: {} },
    },
    table: table(
      `Twelve currency pairs as the Fed's noon rates quote them: the change over ${weeks.length} weeks, from the first open to the last close.`,
      ["Pair", "First open", "Last close", "Change"],
      Object.entries(prices).map(([name, days], i) => [name, String(days[0][0]), String(days[days.length - 1][3]), charts[i].dataSource.chart.caption.split("  ")[1]]),
    ),
    ...cited(set),
  };
};

/* Impulse Candles: each weekly candle coloured by the 13-week average (trend) and the MACD histogram (momentum). */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];
const IMPULSE_STATES = ["Trend and momentum both rise", "Trend and momentum both fall", "Trend and momentum disagree"];

const IMPULSE_CODE = (colours: string[], from: string) =>
  [
    "const close = days.map((d) => Number(d[4]));",
    "let trendNow = close[0];",
    "const trend = close.map((c) => (trendNow = c * (2 / 14) + trendNow * (12 / 14)));",
    "let fast = close[0];",
    "let slow = close[0];",
    "const line = close.map((c) => {",
    "  fast = c * (2 / 13) + fast * (11 / 13);",
    "  slow = c * (2 / 27) + slow * (25 / 27);",
    "  return fast - slow;",
    "});",
    "let smooth = line[0];",
    "const histogram = line.map((m) => m - (smooth = m * 0.2 + smooth * 0.8));",
    `const from = days.findIndex((d) => d[0] === "${from}");`,
    "const shown = days.slice(from);",
    `const months = ${JSON.stringify(MONTHS)};`,
    "const categories = [",
    "  {",
    "    category: shown.flatMap((d, k) =>",
    "      k % 10 === 2 ? [{ label: `${months[Number(String(d[0]).slice(5, 7)) - 1]} ${String(d[0]).slice(0, 4)}`, x: String(k + 1) }] : [],",
    "    ),",
    "  },",
    "];",
    "const candles = shown.map((d, k) => {",
    "  const i = from + k;",
    "  const up = trend[i] > trend[i - 1];",
    "  const push = histogram[i] > histogram[i - 1];",
    "  const state = up && push ? 0 : !up && !push ? 1 : 2;",
    `  const color = ${JSON.stringify(colours)}[state];`,
    `  const text = ${JSON.stringify(IMPULSE_STATES)}[state];`,
    "  return { x: String(k + 1), open: String(d[1]), high: String(d[2]), low: String(d[3]), close: String(d[4]), color, bordercolor: color, tooltext: `<b>Week of ${d[0]}</b><br>Open ¥${d[1]}, close ¥${d[4]}<br>${text}` };",
    "});",
    "const average = shown.map((_, k) => ({ x: String(k + 1), value: String(Number(trend[from + k].toFixed(2))) }));",
  ].join("\n");

const impulseCandles: Builder = (ctx) => {
  const set = STOCK["impulse-candles"];
  const days = WEEKS.map((row) => row.slice(0, 5) as [string, number, number, number, number]);
  const colours = [ctx.tone.gain, ctx.tone.loss, ctx.palette[3]];
  const close = days.map((d) => Number(d[4]));
  let trendNow = close[0];
  const trend = close.map((c) => (trendNow = c * (2 / 14) + trendNow * (12 / 14)));
  let fast = close[0];
  let slow = close[0];
  const line = close.map((c) => {
    fast = c * (2 / 13) + fast * (11 / 13);
    slow = c * (2 / 27) + slow * (25 / 27);
    return fast - slow;
  });
  let smooth = line[0];
  const histogram = line.map((m) => m - (smooth = m * 0.2 + smooth * 0.8));
  const from = days.findIndex((d) => d[0] === set.data.first);
  const shown = days.slice(from);
  const categories = [{ category: shown.flatMap((d, k) => (k % 10 === 2 ? [{ label: `${MONTHS[Number(d[0].slice(5, 7)) - 1]} ${d[0].slice(0, 4)}`, x: String(k + 1) }] : [])) }];
  const states = shown.map((_, k) => {
    const i = from + k;
    const up = trend[i] > trend[i - 1];
    const push = histogram[i] > histogram[i - 1];
    return up && push ? 0 : !up && !push ? 1 : 2;
  });
  const candles = shown.map((d, k) => {
    const color = colours[states[k]];
    return { x: String(k + 1), open: String(d[1]), high: String(d[2]), low: String(d[3]), close: String(d[4]), color, bordercolor: color, tooltext: `<b>Week of ${d[0]}</b><br>Open ¥${d[1]}, close ¥${d[4]}<br>${IMPULSE_STATES[states[k]]}` };
  });
  const average = shown.map((_, k) => ({ x: String(k + 1), value: String(Number(trend[from + k].toFixed(2))) }));
  // A key in the top left corner of the plot, where the rates of mid-2025 leave room.
  const key = ["Trend and momentum up", "Trend and momentum down", "They disagree"].flatMap((text, k) => [
    { id: `key-${k}`, type: "rectangle", x: "$canvasStartX + 12", y: `$canvasStartY + ${12 + k * 18}`, toX: "$canvasStartX + 22", toY: `$canvasStartY + ${22 + k * 18}`, fillColor: colours[k], showBorder: "0" },
    { id: `key-text-${k}`, type: "text", text, align: "left", fontSize: "11", color: ctx.ink.label, x: "$canvasStartX + 28", y: `$canvasStartY + ${17 + k * 18}` },
  ]);
  const trendset = { name: "13-week average", color: ctx.ink.subtext, thickness: "1.5", alpha: "80", includeInLegend: "1" };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...candleLook(ctx),
          pYAxisName: "Yen per dollar",
          PYAxisMinValue: str(Math.floor(Math.min(...shown.map((d) => d[3])) / 5) * 5 - 5),
          PYAxisMaxValue: str(Math.ceil(Math.max(...shown.map((d) => d[2])) / 5) * 5 + 5),
          numPDivLines: "4",
        }),
        categories,
        dataset: [{ data: candles }],
        trendset: [{ ...trendset, set: average }],
        annotations: { groups: [{ id: "key", items: key }] },
      },
      code: {
        before: [`const days = ${rowsCode(days)};`, "", IMPULSE_CODE(colours, set.data.first)].join("\n"),
        fields: { categories: "categories", dataset: "[{ data: candles }]", trendset: `[{ ...${JSON.stringify(trendset)}, set: average }]` },
      },
    },
    table: table(
      `Weekly candles from the week of ${set.data.first} with the colour each one gets (first 8 of ${shown.length} weeks).`,
      ["Week of", "Open", "Close", "13-week average", "Colour"],
      firstRows(shown).map((d, k) => [d[0], d[1].toFixed(2), d[4].toFixed(2), trend[from + k].toFixed(2), ["Green", "Red", "Blue"][states[k]]]),
    ),
    ...cited(set),
  };
};

/* Three Line Break: a new block only when the close passes the last block, or the last three to turn. */

const BREAK_CODE = (gain: string, loss: string) =>
  [
    "const close = days.map((d) => Number(d[1]));",
    "const blocks = [{ from: close[0], to: close[1], day: 1 }];",
    "close.forEach((c, i) => {",
    "  if (i < 2) return;",
    "  const last = blocks[blocks.length - 1];",
    "  const rising = last.to > last.from;",
    "  const ends = blocks.slice(-3).flatMap((b) => [b.from, b.to]);",
    "  if (rising ? c > last.to : c < last.to) blocks.push({ from: last.to, to: c, day: i });",
    "  else if (rising ? c < Math.min(...ends) : c > Math.max(...ends)) blocks.push({ from: last.from, to: c, day: i });",
    "});",
    "const dataset = [",
    '  { seriesname: "Base", includeInLegend: "0", data: blocks.map((b) => ({ value: String(Math.min(b.from, b.to)), alpha: "0", showToolTip: "0" })) },',
    "  {",
    '    seriesname: "Block",',
    "    data: blocks.map((b, n) => ({",
    "      value: String(Number(Math.abs(b.to - b.from).toFixed(2))),",
    `      color: b.to > b.from ? "${gain}" : "${loss}",`,
    "      tooltext: `Block ${n + 1}, ${days[b.day][0]}<br>¥${b.from} to ¥${b.to}`,",
    "    })),",
    "  },",
    "];",
  ].join("\n");

const threeLineBreak: Builder = (ctx) => {
  const set = STOCK["three-line-break"];
  const days = fxDays("JPY").filter(([date]) => date >= set.data.first);
  const close = days.map((d) => d[1]);
  const blocks = [{ from: close[0], to: close[1], day: 1 }];
  close.forEach((c, i) => {
    if (i < 2) return;
    const last = blocks[blocks.length - 1];
    const rising = last.to > last.from;
    const ends = blocks.slice(-3).flatMap((b) => [b.from, b.to]);
    if (rising ? c > last.to : c < last.to) blocks.push({ from: last.to, to: c, day: i });
    else if (rising ? c < Math.min(...ends) : c > Math.max(...ends)) blocks.push({ from: last.from, to: c, day: i });
  });
  const bottom = Math.min(...blocks.map((b) => Math.min(b.from, b.to)));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          showValues: "0",
          plotSpacePercent: "0",
          showSum: "0",
          showLegend: "0",
          labelStep: "5",
          ...copyAttrs(set.copy),
          xAxisName: "Block (not days)",
          yAxisMinValue: str(Math.floor(bottom / 5) * 5 - 5),
          showPlotBorder: "1",
          plotBorderColor: surface(ctx.mode),
          plotBorderThickness: "1",
        }),
        categories: [{ category: blocks.map((_, n) => ({ label: String(n + 1) })) }],
        dataset: [
          { seriesname: "Base", includeInLegend: "0", data: blocks.map((b) => ({ value: String(Math.min(b.from, b.to)), alpha: "0", showToolTip: "0" })) },
          {
            seriesname: "Block",
            data: blocks.map((b, n) => ({
              value: String(Number(Math.abs(b.to - b.from).toFixed(2))),
              color: b.to > b.from ? ctx.tone.gain : ctx.tone.loss,
              tooltext: `Block ${n + 1}, ${days[b.day][0]}<br>¥${b.from} to ¥${b.to}`,
            })),
          },
        ],
      },
      code: {
        before: [`const days = ${rowsCode(days, 4)};`, "", BREAK_CODE(ctx.tone.gain, ctx.tone.loss)].join("\n"),
        fields: { categories: "[{ category: blocks.map((_, n) => ({ label: String(n + 1) })) }]", dataset: "dataset" },
      },
    },
    table: table(
      `Blocks in the order they formed, from ${days.length} daily rates. Time is left out.`,
      ["Block", "Date", "From", "To", "Direction"],
      blocks.map((b, n) => [String(n + 1), days[b.day][0], `¥${b.from.toFixed(2)}`, `¥${b.to.toFixed(2)}`, b.to > b.from ? "Up" : "Down"]),
    ),
    ...cited(set),
  };
};

/* Multi-timeframe View: the dollar in yen by week, month and quarter, the Fed's daily rates grouped in code. */

const FRAMES = [
  { name: "Weekly", count: 44, unit: "weeks" },
  { name: "Monthly", count: 24, unit: "months" },
  { name: "Quarterly", count: 16, unit: "quarters" },
];

const TIMEFRAME_CODE = (shared: Attrs, zone: Attrs) =>
  [
    `const shared = ${JSON.stringify(shared, null, 2)};`,
    "",
    "const dates = days.map((d) => String(d[0]));",
    "const rates = days.map((d) => Number(d[1]));",
    "const weekKeys = dates.map((date) => {",
    "  const t = Date.parse(`${date}T00:00:00Z`);",
    "  return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);",
    "});",
    "const monthKeys = dates.map((date) => date.slice(0, 7));",
    "const quarterKeys = dates.map((date) => `${date.slice(0, 4)} Q${Math.ceil(Number(date.slice(5, 7)) / 3)}`);",
    "const [weekly, monthly, quarterly] = [weekKeys, monthKeys, quarterKeys].map((keys) =>",
    "  keys.flatMap((key, i) => {",
    "    if (i > 0 && keys[i - 1] === key) return [];",
    "    const group = rates.filter((_, j) => keys[j] === key);",
    "    const last = dates.filter((_, j) => keys[j] === key).pop() ?? key;",
    "    return [{ key, last, open: group[0], high: Math.max(...group), low: Math.min(...group), close: group[group.length - 1] }];",
    "  }),",
    ");",
    `const frames = [`,
    ...FRAMES.map((f, k) => `  { name: "${f.name}", unit: "${f.unit}", candles: ${["weekly", "monthly", "quarterly"][k]}.slice(-${f.count}) },`),
    "];",
    "const firstWeek = frames[0].candles[0].key;",
    "const charts = frames.map(({ name, unit, candles }) => {",
    "  const first = candles.findIndex((c) => c.last >= firstWeek);",
    "  const low = Math.min(...candles.map((c) => c.low));",
    "  const high = Math.max(...candles.map((c) => c.high));",
    "  const step = [1, 2, 5, 10, 20, 50].find((s) => Math.ceil(high / s) - Math.floor(low / s) <= 5) ?? 100;",
    "  return {",
    "    name: `${name} candles, the last ${candles.length} ${unit}, from ${candles[0].key} to ${candles[candles.length - 1].key}`,",
    "    dataSource: {",
    "      chart: {",
    "        ...shared,",
    "        caption: `${name}, the last ${candles.length} ${unit}`,",
    "        PYAxisMinValue: String(Math.floor(low / step) * step),",
    "        PYAxisMaxValue: String(Math.ceil(high / step) * step),",
    "        numPDivLines: String(Math.ceil(high / step) - Math.floor(low / step) - 1),",
    "      },",
    '      categories: [{ category: [{ label: " ", x: "1" }] }],',
    "      dataset: [",
    "        {",
    "          data: candles.map((c, i) => ({",
    "            x: String(i + 1),",
    "            open: String(c.open),",
    "            high: String(c.high),",
    "            low: String(c.low),",
    "            close: String(c.close),",
    '            tooltext: `${name === "Weekly" ? "Week of " : ""}${c.key}<br>Open ¥${c.open}, high ¥${c.high}<br>Low ¥${c.low}, close ¥${c.close}`,',
    "          })),",
    "        },",
    "      ],",
    `      vtrendlines: name === "Weekly" ? [] : [{ line: [{ ...${JSON.stringify(zone)}, startvalue: String(Math.max(first, 0) + 0.5), endvalue: String(candles.length + 0.5) }] }],`,
    "    },",
    "  };",
    "});",
  ].join("\n");

const multiTimeframe: Builder = (ctx) => {
  const set = STOCK["multi-timeframe-view"];
  const days = fxDays("JPY").filter(([date]) => date >= set.data.first);
  const shared = chart(ctx, {
    ...candleLook(ctx, "1.2"),
    captionFontSize: "13",
    captionFontBold: "1",
    captionAlignment: "left",
    subCaption: sourceLine(set.copy),
    subCaptionFontSize: "11",
    subCaptionFontBold: "0",
    showLabels: "0",
    pYAxisName: "",
    numberPrefix: "¥",
    adjustDiv: "0",
    showLegend: "0",
    chartLeftMargin: "4",
    chartRightMargin: "4",
  });
  const zone: Attrs = { istrendzone: "1", color: ctx.palette[1], alpha: "14", displayvalue: " " };
  const dates = days.map((d) => d[0]);
  const rates = days.map((d) => d[1]);
  const weekKeys = dates.map(mondayOf);
  const monthKeys = dates.map((date) => date.slice(0, 7));
  const quarterKeys = dates.map((date) => `${date.slice(0, 4)} Q${Math.ceil(Number(date.slice(5, 7)) / 3)}`);
  const [weeklyCandles, monthly, quarterly] = [weekKeys, monthKeys, quarterKeys].map((keys) =>
    keys.flatMap((key, i) => {
      if (i > 0 && keys[i - 1] === key) return [];
      const group = rates.filter((_, j) => keys[j] === key);
      const last = dates.filter((_, j) => keys[j] === key).pop() ?? key;
      return [{ key, last, open: group[0], high: Math.max(...group), low: Math.min(...group), close: group[group.length - 1] }];
    }),
  );
  const frames = FRAMES.map((f, j) => ({ name: f.name, unit: f.unit, candles: [weeklyCandles, monthly, quarterly][j].slice(-f.count) }));
  const firstWeek = frames[0].candles[0].key;
  const charts = frames.map(({ name, unit, candles }) => {
    const first = candles.findIndex((c) => c.last >= firstWeek);
    const low = Math.min(...candles.map((c) => c.low));
    const high = Math.max(...candles.map((c) => c.high));
    const step = [1, 2, 5, 10, 20, 50].find((s) => Math.ceil(high / s) - Math.floor(low / s) <= 5) ?? 100;
    return {
      name: `${name} candles, the last ${candles.length} ${unit}, from ${candles[0].key} to ${candles[candles.length - 1].key}`,
      dataSource: {
        chart: {
          ...shared,
          caption: `${name}, the last ${candles.length} ${unit}`,
          PYAxisMinValue: String(Math.floor(low / step) * step),
          PYAxisMaxValue: String(Math.ceil(high / step) * step),
          numPDivLines: String(Math.ceil(high / step) - Math.floor(low / step) - 1),
        },
        categories: [{ category: [{ label: " ", x: "1" }] }],
        dataset: [
          {
            data: candles.map((c, i) => ({
              x: String(i + 1),
              open: String(c.open),
              high: String(c.high),
              low: String(c.low),
              close: String(c.close),
              tooltext: `${name === "Weekly" ? "Week of " : ""}${c.key}<br>Open ¥${c.open}, high ¥${c.high}<br>Low ¥${c.low}, close ¥${c.close}`,
            })),
          },
        ],
        vtrendlines: name === "Weekly" ? [] : [{ line: [{ ...zone, startvalue: String(Math.max(first, 0) + 0.5), endvalue: String(candles.length + 0.5) }] }],
      },
    };
  });
  return {
    config: {
      type: ctx.meta.type,
      dataSource: charts[0].dataSource,
      grid: { columns: 3, minWidth: 220, height: 300, charts },
      code: { before: [`const days = ${rowsCode(days, 4)};`, "", TIMEFRAME_CODE(shared, zone)].join("\n"), fields: {} },
    },
    table: table(
      `The dollar in yen as weekly, monthly and quarterly candles, from ${days.length} of the Fed's daily noon rates: the last candle of each.`,
      ["View", "Candles", "From", "To", "Last close"],
      frames.map((f) => [f.name, String(f.candles.length), f.candles[0].key, f.candles[f.candles.length - 1].key, `¥${f.candles[f.candles.length - 1].close.toFixed(2)}`]),
    ),
    ...cited(set),
  };
};

/* CandleVolume: candles as wide as each day's rainfall, drawn with annotations on a hidden chart. */

/** The plot inside the 740 by 460 drawing. The top leaves room for the title and the source line. */
const PLOT = { left: 64, right: 724, top: 72, bottom: 410 };
/** Every candle is at least as wide as this much rain in mm, so a dry day still shows. */
const LEAST_RAIN = 2;
/** The days whose date is printed under the plot. */
const DATED = [1, 10, 20];

const CANDLEVOLUME_CODE = (colors: { warm: string; cool: string; grid: string; label: string }) =>
  [
    `const [plotLeft, plotRight, plotTop, plotBottom] = [${PLOT.left}, ${PLOT.right}, ${PLOT.top}, ${PLOT.bottom}];`,
    `const least = ${LEAST_RAIN};`,
    `const dated = ${JSON.stringify(DATED)};`,
    `const months = ${JSON.stringify(MONTHS)};`,
    "const floor = Math.floor(Math.min(...days.map((d) => Number(d[3]))) / 5) * 5;",
    "const ceiling = Math.ceil(Math.max(...days.map((d) => Number(d[2]))) / 5) * 5;",
    "const scale = (plotBottom - plotTop) / (ceiling - floor);",
    "const total = days.reduce((a, d) => a + Math.max(Number(d[5]), least), 0);",
    "const grid = Array.from({ length: (ceiling - floor) / 5 + 1 }, (_, k) => floor + k * 5).flatMap((degrees) => [",
    `  { id: \`grid-\${degrees}\`, type: "line", x: String(plotLeft), y: (plotBottom - (degrees - floor) * scale).toFixed(1), tox: String(plotRight), toy: (plotBottom - (degrees - floor) * scale).toFixed(1), color: "${colors.grid}", thickness: "1" },`,
    `  { id: \`degrees-\${degrees}\`, type: "text", text: \`\${degrees} °C\`, align: "right", x: String(plotLeft - 8), y: (plotBottom - (degrees - floor) * scale).toFixed(1), fontSize: "11", color: "${colors.label}" },`,
    "]);",
    "let edge = plotLeft;",
    "const candles = days.flatMap((d, i) => {",
    "  const [open, high, low, close, rain] = d.slice(1).map(Number);",
    "  const width = ((plotRight - plotLeft) * Math.max(rain, least)) / total;",
    "  const mid = edge + width / 2;",
    "  const start = edge;",
    "  edge += width;",
    `  const color = close >= open ? "${colors.warm}" : "${colors.cool}";`,
    "  const bodyTop = plotBottom - (Math.max(open, close) - floor) * scale;",
    "  const bodyBottom = Math.max(plotBottom - (Math.min(open, close) - floor) * scale, bodyTop + 1);",
    "  const day = `${Number(String(d[0]).slice(8))} ${months[Number(String(d[0]).slice(5, 7)) - 1]}`;",
    "  return [",
    '    { id: `wick-${i}`, type: "line", x: mid.toFixed(1), y: (plotBottom - (high - floor) * scale).toFixed(1), tox: mid.toFixed(1), toy: (plotBottom - (low - floor) * scale).toFixed(1), color, thickness: "1.2" },',
    "    {",
    "      id: `body-${i}`,",
    '      type: "rectangle",',
    "      x: (start + 0.6).toFixed(1),",
    "      y: bodyTop.toFixed(1),",
    "      tox: (edge - 0.6).toFixed(1),",
    "      toy: bodyBottom.toFixed(1),",
    "      fillcolor: color,",
    '      showborder: "0",',
    "      tooltext: `<b>${day}</b><br>06:00 UTC: ${open.toFixed(1)} °C<br>18:00 UTC: ${close.toFixed(1)} °C<br>Low ${low.toFixed(1)} °C, high ${high.toFixed(1)} °C<br>${rain ? `Rain: ${rain.toFixed(1)} mm` : \"No rain\"}`,",
    "    },",
    "    ...(dated.includes(Number(String(d[0]).slice(8)))",
    `      ? [{ id: \`date-\${i}\`, type: "text", text: day, x: mid.toFixed(1), y: String(plotBottom + 18), fontSize: "11", color: "${colors.label}" }]`,
    "      : []),",
    "  ];",
    "});",
    "const items = [...grid, ...candles];",
  ].join("\n");

const candleVolume: Builder = (ctx) => {
  const set = CUSTOM_MARKET.candlevolume;
  const days = set.data.days.map((d) => [...d]);
  const colors = { warm: ctx.palette[2], cool: ctx.palette[3], grid: mix(ctx.ink.subtext, surface(ctx.mode), 0.75), label: ctx.ink.subtext };
  const { left, right, top, bottom } = PLOT;
  const floor = Math.floor(Math.min(...days.map((d) => Number(d[3]))) / 5) * 5;
  const ceiling = Math.ceil(Math.max(...days.map((d) => Number(d[2]))) / 5) * 5;
  const scale = (bottom - top) / (ceiling - floor);
  const total = days.reduce((a, d) => a + Math.max(Number(d[5]), LEAST_RAIN), 0);
  const y = (degrees: number) => (bottom - (degrees - floor) * scale).toFixed(1);
  const dayOf = (date: string) => `${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
  const grid = Array.from({ length: (ceiling - floor) / 5 + 1 }, (_, k) => floor + k * 5).flatMap((degrees) => [
    { id: `grid-${degrees}`, type: "line", x: String(left), y: y(degrees), tox: String(right), toy: y(degrees), color: colors.grid, thickness: "1" },
    { id: `degrees-${degrees}`, type: "text", text: `${degrees} °C`, align: "right", x: String(left - 8), y: y(degrees), fontSize: "11", color: colors.label },
  ]);
  let edge = left;
  const candles = set.data.days.flatMap(([date, open, high, low, close, rain], i) => {
    const width = ((right - left) * Math.max(rain, LEAST_RAIN)) / total;
    const mid = edge + width / 2;
    const start = edge;
    edge += width;
    const color = close >= open ? colors.warm : colors.cool;
    const bodyTop = bottom - (Math.max(open, close) - floor) * scale;
    const bodyBottom = Math.max(bottom - (Math.min(open, close) - floor) * scale, bodyTop + 1);
    const day = dayOf(date);
    return [
      { id: `wick-${i}`, type: "line", x: mid.toFixed(1), y: y(high), tox: mid.toFixed(1), toy: y(low), color, thickness: "1.2" },
      {
        id: `body-${i}`,
        type: "rectangle",
        x: (start + 0.6).toFixed(1),
        y: bodyTop.toFixed(1),
        tox: (edge - 0.6).toFixed(1),
        toy: bodyBottom.toFixed(1),
        fillcolor: color,
        showborder: "0",
        tooltext: `<b>${day}</b><br>06:00 UTC: ${open.toFixed(1)} °C<br>18:00 UTC: ${close.toFixed(1)} °C<br>Low ${low.toFixed(1)} °C, high ${high.toFixed(1)} °C<br>${rain ? `Rain: ${rain.toFixed(1)} mm` : "No rain"}`,
      },
      ...(DATED.includes(Number(date.slice(8))) ? [{ id: `date-${i}`, type: "text", text: day, x: mid.toFixed(1), y: String(bottom + 18), fontSize: "11", color: colors.label }] : []),
    ];
  });
  const items = [...grid, ...candles];
  const all = set.data.days;
  const wettest = all.reduce((a, d) => (d[5] > a[5] ? d : a));
  const coldest = all.reduce((a, d) => (d[3] < a[3] ? d : a));
  const warmest = all.reduce((a, d) => (d[2] > a[2] ? d : a));
  const fmt = unitText(set.copy);
  const mm = unitText({ suffix: " mm" });
  const year = all[0][0].slice(0, 4);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      alt: `Candles for ${all.length} days in ${set.data.place}, from ${dayOf(all[0][0])} to ${dayOf(all[all.length - 1][0])} ${year}. Each candle runs from the 06:00 reading to the 18:00 reading, and its wicks reach the day's low and high. Wider candles mark wetter days; the wettest is ${dayOf(wettest[0])}, with ${wettest[5]} mm. The days warm from a low of ${coldest[3]} °C on ${dayOf(coldest[0])} to a high of ${warmest[2]} °C on ${dayOf(warmest[0])}.`,
      code: { before: [`const days = ${rowsCode(days, 3)};`, "", CANDLEVOLUME_CODE(colors)].join("\n"), fields: { annotations: ANNOTATIONS_CODE } },
    },
    table: table(
      `${set.copy.caption}. Rain sets each candle's width.`,
      ["Date", "06:00 UTC", "High", "Low", "18:00 UTC", "Rain"],
      all.map(([date, open, high, low, close, rain]) => [`${dayOf(date)} ${year}`, fmt(open), fmt(high), fmt(low), fmt(close), mm(rain)]),
    ),
    ...cited(set),
  };
};

export const candleBuilders: Record<string, Builder> = {
  "impulse-candles": impulseCandles,
  "three-line-break": threeLineBreak,
  "multi-timeframe-view": multiTimeframe,
  candlevolume: candleVolume,
  "candlestick-patterns": candlestickPatterns,
  "mini-chart-grid": miniChartGrid,
};
