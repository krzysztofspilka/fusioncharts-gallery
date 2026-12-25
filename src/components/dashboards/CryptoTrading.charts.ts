import { DASH_CHART_TEXT, toneHex } from "@/components/dashboards/kit";
import {
  accountValue,
  averagePaid,
  averagePrice,
  CANDLE,
  candlesAt,
  clockAt,
  coinOf,
  COINS,
  costToMove,
  dayMove,
  priceAt,
  QUARTER,
  QUARTERS,
  START_CASH,
  tradesIn,
  type CoinId,
  type Fill,
  type Side,
  type Sim,
} from "@/components/dashboards/CryptoTrading.sim";
import { chartSkin, type ChartMode } from "@/lib/skins";

/** Pure chart configs. Every chart keeps 30 px or more below its plot, so the trial mark never covers data. */
const BOTTOM = "34";

type Pair = Record<ChartMode, string>;
/**
 * One colour per coin wherever it appears. Green and red are kept for the reader's gains and losses and for the price
 * going up or down; teal and pink for buying and selling.
 */
export const COIN_COLOR: Record<CoinId, Pair> = {
  bitcoin: { dark: "#ff9447", light: "#d95f02" },
  ether: { dark: "#8f9dff", light: "#4f5bd5" },
  gold: { dark: "#f0cf3c", light: "#a87f00" },
};
export const CASH_COLOR: Pair = { dark: "#7f8ba3", light: "#64708a" };
export const COST_COLOR: Pair = { dark: "#c58bff", light: "#8b3fd1" };
export const AVERAGE_COLOR: Pair = { dark: "#5fb8d9", light: "#2382a6" };
export const SIDE_COLOR: Record<Side, Pair> = { buy: { dark: "#28d9c5", light: "#0b8f82" }, sell: { dark: "#ff6b9d", light: "#d02c6b" } };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
export const PAID_COLOR = INK;
const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };

const base = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...DASH_CHART_TEXT,
  animation: "0",
  showLegend: "0",
  labelDisplay: "none",
  chartTopMargin: "10",
  // Room for the dollar sign of the widest label.
  chartLeftMargin: "6",
  chartBottomMargin: BOTTOM,
  chartRightMargin: "8",
});

const MINUS = "−";
const group = (n: number, digits: number) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const usd = (n: number, digits = 2) => `${n < 0 ? MINUS : ""}$${group(Math.abs(n), digits)}`;
export const signedUsd = (n: number, digits = 0) => {
  const text = group(Math.abs(n), digits);
  return Number(text.replaceAll(",", "")) === 0 ? "$0" : `${n < 0 ? MINUS : "+"}$${text}`;
};
export const signedPct = (share: number, digits = 1) => {
  const text = (Math.abs(share) * 100).toFixed(digits);
  return Number(text) === 0 ? `${text}%` : `${share < 0 ? MINUS : "+"}${text}%`;
};
const short = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`);

/** A range of round numbers around `low` to `high`, with about `parts` grid steps between them. */
function niceRange(low: number, high: number, parts: number): { min: number; max: number; lines: number; digits: number } {
  const rough = Math.max(high - low, high * 1e-5) / parts;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? rough;
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  return { min, max, lines: Math.max(0, Math.round((max - min) / step) - 1), digits: Number.isInteger(step) ? 0 : step * 10 === Math.round(step * 10) ? 1 : 2 };
}

export const coinPrice = (coin: CoinId, price: number) => usd(price, coinOf(coin).digits);

/* The live price, a real-time line --------------------------------------------------------------- */

/** Blocks on screen: an hour, or half an hour on a phone. */
const priceWindow = (narrow: boolean) => (narrow ? 150 : 300);

/** Labels every ten minutes, or every ten on a phone's half hour, on the block that starts the minute. */
const priceLabel = (slot: number) => ({ label: clockAt(slot), showLabel: slot % 50 === 0 ? "1" : "0" });
const priceText = (coin: CoinId, slot: number) => priceAt(coin, slot).toFixed(2);
const averageText = (coin: CoinId, slot: number) => averagePrice(coin, slot).toFixed(2);

const boughtOrSold = (f: Fill) => (f.side === "buy" ? "You bought" : "You sold");

export function priceSource(sim: Sim, coin: CoinId, mode: ChartMode, narrow: boolean) {
  const { digits, name } = coinOf(coin);
  const size = priceWindow(narrow);
  const from = Math.max(0, sim.slot - size + 1);
  const category: object[] = [];
  for (let s = from; s <= sim.slot; s++) {
    const own = sim.fills.find((f) => f.coin === coin && f.slot === s);
    if (own && s > from) {
      category.push({ vline: "true", label: boughtOrSold(own), color: SIDE_COLOR[own.side][mode], thickness: "1.5", alpha: "90", dashed: "0", labelPosition: "0", labelHAlign: "left", showLabelBackground: "0" });
    }
    category.push(priceLabel(s));
  }
  const now = priceAt(coin, sim.slot);
  // A line is drawn only near the price: one further off would squash the chart flat.
  const near = (price: number) => Math.abs(price / now - 1) < 0.012;
  // On a phone the labels would take a quarter of the plot, so the key under the chart names the lines there.
  const line = (price: number, label: string, color: string) => ({ startValue: price.toFixed(2), color, displayValue: narrow ? " " : label, alpha: "90", thickness: "1.5", dashed: "1", dashLen: "4", dashGap: "4", valueOnRight: "1" });
  const paid = averagePaid(sim, coin);
  return {
    chart: {
      ...base(mode),
      // Points are pushed in; the chart draws what is waiting at this pace, twice as often as blocks can arrive.
      refreshInterval: "0.2",
      updateInterval: "0.1",
      numDisplaySets: String(size),
      showRealTimeValue: "0",
      drawAnchors: "0",
      lineThickness: "2.6",
      numberPrefix: "$",
      formatNumberScale: "0",
      decimals: String(digits),
      setAdaptiveYMin: "1",
      numDivLines: "4",
      drawCrossLine: "1",
      plotToolText: "$seriesName <b>$dataValue</b> at $label",
    },
    categories: [{ category }],
    dataset: [
      { seriesname: name, color: COIN_COLOR[coin][mode], data: Array.from({ length: sim.slot - from + 1 }, (_, i) => ({ value: priceText(coin, from + i) })) },
      { seriesname: "15-minute average", color: AVERAGE_COLOR[mode], lineThickness: "1.6", data: Array.from({ length: sim.slot - from + 1 }, (_, i) => ({ value: averageText(coin, from + i) })) },
    ],
    trendlines: [
      {
        line: [
          ...(paid !== null && near(paid) ? [line(paid, "You paid", PAID_COLOR[mode])] : []),
          ...sim.orders.filter((o) => o.coin === coin && o.limit !== null && near(o.limit)).map((o) => line(o.limit ?? 0, o.side === "buy" ? "Buy here" : "Sell here", SIDE_COLOR[o.side][mode])),
          ...sim.alerts.filter((a) => a.coin === coin && a.reached === null && near(a.price)).map((a) => line(a.price, "Alert", COST_COLOR[mode])),
        ],
      },
    ],
  };
}

/** One feed message for every block after `from`, up to `to`. */
export function priceFeeds(coin: CoinId, from: number, to: number): string[] {
  const out: string[] = [];
  for (let s = from + 1; s <= to; s++) {
    const l = priceLabel(s);
    out.push(`&label=${l.label}&showLabel=${l.showLabel}&value=${priceText(coin, s)}|${averageText(coin, s)}`);
  }
  return out;
}

/* Gain or loss through the day, columns ------------------------------------------------------------ */

export function gainSource(sim: Sim, mode: ChartMode, narrow: boolean) {
  const every = narrow ? 24 : 12;
  const now = Math.floor(sim.slot / QUARTER);
  return {
    chart: {
      ...base(mode),
      formatNumberScale: "0",
      decimals: "0",
      numDivLines: "4",
      plotSpacePercent: "18",
      zeroPlaneColor: MUTED[mode],
      zeroPlaneAlpha: "80",
      zeroPlaneThickness: "1",
      showZeroPlaneValue: "1",
      drawCrossLine: "0",
    },
    data: Array.from({ length: QUARTERS }, (_, q) => {
      const label = { label: clockAt(q * QUARTER), showLabel: q % every === 0 ? "1" : "0" };
      if (q > now) return label;
      const change = (q === now ? accountValue(sim) : sim.worth[q]) - START_CASH;
      const until = q === now ? "Now" : `By ${clockAt((q + 1) * QUARTER)}`;
      return { ...label, value: change.toFixed(2), color: toneHex(change < 0 ? "bad" : "ok", mode), toolText: `${until}: <b>${signedUsd(change, 2)}</b> since midnight` };
    }),
  };
}

/* Where the change came from, a waterfall ----------------------------------------------------------- */

export function causeSource(sim: Sim, mode: ChartMode) {
  const step = (label: string, value: number, color: string, tip: string) => ({ label, value: value.toFixed(2), color, displayValue: signedUsd(value), toolText: tip });
  const total = accountValue(sim) - START_CASH;
  // The levels the bars run between, with room past the longest bar for its label.
  const tops = [0];
  let level = 0;
  for (const change of [...COINS.map((c) => sim.market[c.id]), -sim.costs]) tops.push((level += change));
  const span = Math.max(...tops) - Math.min(...tops);
  const axis = niceRange(Math.min(...tops) - span * 0.12, Math.max(...tops) + span * 0.12, 5);
  return {
    chart: {
      ...base(mode),
      labelDisplay: "wrap",
      formatNumberScale: "0",
      decimals: "0",
      showValues: "1",
      valueFontColor: INK[mode],
      showSumAtEnd: "0",
      numVisiblePlot: "5",
      yAxisMinValue: String(axis.min),
      yAxisMaxValue: String(axis.max),
      numDivLines: String(axis.lines),
      adjustDiv: "0",
      plotSpacePercent: "34",
      connectorColor: MUTED[mode],
      connectorAlpha: "60",
      connectorDashed: "1",
      zeroPlaneColor: MUTED[mode],
      zeroPlaneAlpha: "80",
      drawCrossLine: "0",
    },
    data: [
      ...COINS.map((c) => step(c.name, sim.market[c.id], toneHex(sim.market[c.id] < 0 ? "bad" : "ok", mode), `${c.name}'s price moved your account by <b>${signedUsd(sim.market[c.id], 2)}</b>`)),
      step("Costs", -sim.costs, COST_COLOR[mode], `Fees and price impact so far: <b>${signedUsd(-sim.costs, 2)}</b>`),
      { label: "Today", isSum: "1", color: CASH_COLOR[mode], displayValue: signedUsd(total), toolText: `Your account since midnight: <b>${signedUsd(total, 2)}</b>` },
    ],
  };
}

/* Holdings, a doughnut -------------------------------------------------------------------------------- */

export function holdingsSource(sim: Sim, coin: CoinId, mode: ChartMode) {
  const total = accountValue(sim);
  const parts = [
    ...COINS.map((c) => ({ id: c.id as string, name: c.name, value: sim.held[c.id] * priceAt(c.id, sim.slot), color: COIN_COLOR[c.id][mode] })),
    { id: "cash", name: "Cash", value: sim.cash, color: CASH_COLOR[mode] },
  ];
  const chosen = parts.find((p) => p.id === coin);
  return {
    chart: {
      ...base(mode),
      chartTopMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showLabels: "0",
      showPercentValues: "0",
      pieRadius: "98",
      doughnutRadius: "62",
      startingAngle: "90",
      enableSlicing: "0",
      enableRotation: "0",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "3",
      defaultCenterLabel: `${chosen?.name}<br/>${(((chosen?.value ?? 0) / total) * 100).toFixed(0)}%`,
      centerLabel: "$label<br/>$percentValue",
      centerLabelFontSize: "15",
      centerLabelColor: INK[mode],
      numberPrefix: "$",
      formatNumberScale: "0",
      decimals: "0",
    },
    data: parts.filter((p) => p.value > 0).map((p) => ({ label: p.name, value: p.value.toFixed(2), color: p.color, toolText: `${p.name}: <b>${usd(p.value)}</b>, $percentValue` })),
  };
}

/* Five-minute candles --------------------------------------------------------------------------------- */

/** Candles on screen: four hours, or two on a phone. */
const candleCount = (narrow: boolean) => (narrow ? 24 : 48);

export function candleSource(sim: Sim, coin: CoinId, picked: number | null, mode: ChartMode, narrow: boolean) {
  const { digits } = coinOf(coin);
  const candles = candlesAt(coin, sim.slot, candleCount(narrow));
  const first = candles[0].slot / CANDLE;
  const up = toneHex("ok", mode);
  const down = toneHex("bad", mode);
  const text = (v: number) => usd(v, digits);
  const low = Math.min(...candles.map((c) => c.low));
  const high = Math.max(...candles.map((c) => c.high));
  const axis = niceRange(low, high, 4);
  const volume = niceRange(0, Math.max(...candles.map((c) => c.volume), 1000), 2);
  // Every candle gets a wick, if only a hair past its body: the chart leaves an old wick behind where a new candle has none.
  const hair = (axis.max - axis.min) / 2000;
  const every = narrow ? 6 : 12;
  return {
    chart: {
      ...base(mode),
      numberPrefix: "$",
      formatNumberScale: "0",
      decimals: String(digits),
      yAxisValueDecimals: String(axis.digits),
      vNumberPrefix: "$",
      vFormatNumberScale: "1",
      vDecimals: "2",
      pYAxisMinValue: axis.min.toFixed(2),
      pYAxisMaxValue: axis.max.toFixed(2),
      pYAxisName: "",
      vYAxisName: "",
      vYAxisMaxValue: String(volume.max),
      // The volume axis reads the plain attributes; the price axis has its own, above.
      numDivLines: "1",
      adjustDiv: "0",
      volumeHeightPercent: "26",
      showVolumeChart: "1",
      bullFillColor: up,
      bullBorderColor: up,
      bearFillColor: down,
      bearBorderColor: down,
      rollOverBandColor: MUTED[mode],
      rollOverBandAlpha: "12",
      plotLineThickness: "1.4",
      plotSpacePercent: "30",
      numPDivLines: String(axis.lines),
      showVPlotBorder: "0",
      drawCrossLine: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: String(candles.length + 1),
    },
    categories: [{ category: candles.flatMap((c, i) => ((first + i) % every === 0 ? [{ label: clockAt(c.slot), x: String(i + 1), showLine: "0" }] : [])) }],
    dataset: [
      {
        data: candles.map((c, i) => {
          const rose = c.close >= c.open;
          const color = rose ? up : down;
          const own = picked === c.slot;
          return {
            open: c.open.toFixed(2),
            high: Math.max(c.high, c.open + hair, c.close + hair).toFixed(3),
            low: Math.min(c.low, c.open - hair, c.close - hair).toFixed(3),
            close: c.close.toFixed(2),
            volume: c.volume.toFixed(0),
            x: String(i + 1),
            color: own ? INK[mode] : color,
            borderColor: own ? INK[mode] : color,
            toolText: `<b>${clockAt(c.slot)} to ${clockAt(c.slot + CANDLE)}</b>{br}${rose ? "Up" : "Down"} from ${text(c.open)} to ${text(c.close)}{br}Highest ${text(c.high)}, lowest ${text(c.low)}{br}${short(c.volume)} traded`,
          };
        }),
      },
    ],
  };
}

/** The candle under a click that far across the canvas, or undefined past either end. */
export function candleAcross(sim: Sim, coin: CoinId, share: number, narrow: boolean) {
  const candles = candlesAt(coin, sim.slot, candleCount(narrow));
  return candles[Math.round(share * (candles.length + 1)) - 1];
}

/* Depth, two areas either side of the price ------------------------------------------------------------ */

/** Steps on each side of the price, and the share of the price each one covers. */
const DEPTH_SIDE = 20;
const DEPTH_SHARE = 0.001;
/** The price at a step of the depth chart, from 0 at the lowest. */
const depthPrice = (coin: CoinId, slot: number, index: number) => priceAt(coin, slot) * (1 + (index - DEPTH_SIDE) * DEPTH_SHARE);
/** The price under a click that far across the depth chart. */
export const depthAcross = (coin: CoinId, slot: number, share: number) => depthPrice(coin, slot, Math.round(share * DEPTH_SIDE * 2));

export function depthSource(sim: Sim, coin: CoinId, mode: ChartMode, narrow: boolean) {
  const now = priceAt(coin, sim.slot);
  const steps = Array.from({ length: DEPTH_SIDE * 2 + 1 }, (_, i) => depthPrice(coin, sim.slot, i));
  const cost = steps.map((p) => costToMove(coin, now, p));
  const every = narrow ? 20 : 10;
  const side = (buy: boolean) =>
    steps.map((p, i) => {
      // The crossline names both sides at every price, so the side with nothing there says where it begins.
      const start = `${buy ? "Buyers" : "Sellers"} start at ${coinPrice(coin, now)}`;
      if (buy ? i > DEPTH_SIDE : i < DEPTH_SIDE) return { toolText: start };
      const move = signedPct((i - DEPTH_SIDE) * DEPTH_SHARE);
      return { value: cost[i].toFixed(0), toolText: i === DEPTH_SIDE ? start : `<b>${short(cost[i])}</b> of ${buy ? "selling" : "buying"} moves the price{br}${move}, to ${coinPrice(coin, p)}` };
    });
  return {
    chart: {
      ...base(mode),
      numberPrefix: "$",
      decimals: "1",
      yAxisMinValue: "0",
      numDivLines: "3",
      plotFillAlpha: mode === "dark" ? "38" : "30",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      drawAnchors: "0",
      drawCrossLine: "1",
      crossLineAlpha: "40",
      chartRightMargin: "18",
    },
    categories: [
      {
        category: steps.flatMap((p, i) => {
          const tick = { label: i === DEPTH_SIDE ? "Now" : coinPrice(coin, p).replace(/\.\d+$/, ""), showLabel: i % every === 0 ? "1" : "0" };
          return i === DEPTH_SIDE ? [{ vline: "true", linePosition: "1", color: INK[mode], alpha: "70", thickness: "1", dashed: "1" }, tick] : [tick];
        }),
      },
    ],
    dataset: [
      { seriesname: "Buyers below", color: SIDE_COLOR.buy[mode], plotBorderColor: SIDE_COLOR.buy[mode], data: side(true) },
      { seriesname: "Sellers above", color: SIDE_COLOR.sell[mode], plotBorderColor: SIDE_COLOR.sell[mode], data: side(false) },
    ],
  };
}

/* Trades, bubbles ---------------------------------------------------------------------------------------- */

/** Blocks the trades chart shows: half an hour. */
const TRADE_WINDOW = 150;
/** The stretch of the day the trades chart shows: the last half hour, or the five minutes of a candle the reader picked. */
export const tradeSpan = (sim: Sim, picked: number | null) => (picked === null ? { from: sim.slot - TRADE_WINDOW + 1, to: sim.slot } : { from: picked, to: Math.min(sim.slot, picked + CANDLE - 1) });

const MOST_BUBBLES = 70;

export function tradesSource(sim: Sim, coin: CoinId, picked: number | null, mode: ChartMode, narrow: boolean) {
  const span = tradeSpan(sim, picked);
  const width = picked === null ? TRADE_WINDOW : CANDLE;
  // The largest ones: with hundreds on screen the small trades are only noise.
  const all = tradesIn(coin, span.from, span.to).toSorted((a, b) => b.usd - a.usd).slice(0, MOST_BUBBLES);
  const prices = all.map((t) => t.price);
  const now = priceAt(coin, span.to);
  const low = Math.min(now, ...prices);
  const high = Math.max(now, ...prices);
  const pad = Math.max((high - low) * 0.12, now * 0.0004);
  const axis = niceRange(low - pad, high + pad, 4);
  const most = Math.max(...all.map((t) => t.usd), 1);
  const every = picked !== null ? 5 : narrow ? 50 : 25;
  const ticks = Array.from({ length: width / every + 1 }, (_, i) => span.from + i * every);
  const bubbles = (buy: boolean) =>
    all
      .filter((t) => t.buy === buy)
      .map((t) => ({ x: (t.slot - span.from + 0.5).toFixed(1), y: t.price.toFixed(2), z: t.usd.toFixed(0), name: `<b>${usd(t.usd, 0)} ${buy ? "bought" : "sold"}</b> at ${coinPrice(coin, t.price)}, ${clockAt(t.slot)}` }));
  return {
    chart: {
      ...base(mode),
      yNumberPrefix: "$",
      formatNumberScale: "0",
      yFormatNumberScale: "0",
      decimals: String(coinOf(coin).digits),
      yAxisValueDecimals: String(axis.digits),
      xAxisMinValue: "0",
      xAxisMaxValue: String(width),
      yAxisMinValue: axis.min.toFixed(2),
      yAxisMaxValue: axis.max.toFixed(2),
      numDivLines: String(axis.lines),
      showXAxisLine: "0",
      // The scale follows the largest trade, so a quiet spell doesn't fill with circles the size of a $50,000 trade.
      bubbleScale: Math.max(0.24, Math.min(0.7, Math.sqrt(most / 160_000))).toFixed(2),
      minBubbleRadius: "2",
      plotFillAlpha: "58",
      showPlotBorder: "1",
      plotBorderAlpha: "100",
      plotBorderThickness: "1",
      use3DLighting: "0",
      chartRightMargin: "18",
      plotToolText: "$name",
    },
    categories: [{ category: ticks.map((s, i) => ({ label: clockAt(s), x: String(i * every), showVerticalLine: "0" })) }],
    dataset: (["buy", "sell"] as const).map((side) => ({ seriesname: side === "buy" ? "Bought" : "Sold", color: SIDE_COLOR[side][mode], plotBorderColor: SIDE_COLOR[side][mode], data: bubbles(side === "buy") })),
  };
}

/* Every coin since midnight, lines ------------------------------------------------------------------------ */

export function compareSource(sim: Sim, coin: CoinId, mode: ChartMode, narrow: boolean) {
  const every = narrow ? 24 : 12;
  const now = Math.floor(sim.slot / QUARTER);
  return {
    chart: {
      ...base(mode),
      numberSuffix: "%",
      decimals: "1",
      forceDecimals: "1",
      yAxisValueDecimals: "0",
      numDivLines: "4",
      drawAnchors: "0",
      zeroPlaneColor: MUTED[mode],
      zeroPlaneAlpha: "80",
      showZeroPlaneValue: "1",
      drawCrossLine: "1",
      crossLineAlpha: "30",
    },
    categories: [{ category: Array.from({ length: QUARTERS + 1 }, (_, q) => ({ label: q === QUARTERS ? "24:00" : clockAt(q * QUARTER), showLabel: q % every === 0 ? "1" : "0" })) }],
    dataset: COINS.map((c) => ({
      seriesname: c.name,
      color: COIN_COLOR[c.id][mode],
      lineThickness: c.id === coin ? "3.4" : "1.8",
      data: Array.from({ length: now + 2 }, (_, q) => {
        const slot = q > now ? sim.slot : q * QUARTER;
        const move = dayMove(c.id, slot);
        return { value: (move * 100).toFixed(2), toolText: `${c.name} <b>${signedPct(move)}</b> by ${clockAt(slot)}` };
      }),
    })),
  };
}
