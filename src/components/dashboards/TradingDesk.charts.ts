import { chartSkin, type ChartMode } from "@/lib/skins";
import { askAt, bidAt, clockLabel, DEPTH, type Book } from "@/components/dashboards/TradingDesk.book";
import type { Market } from "@/components/dashboards/TradingDesk.data";
import type { Marker } from "@/components/dashboards/TradingDesk.engine";
import { COLORS, FONT, money, pct } from "@/components/dashboards/TradingDesk.theme";
import { OPEN_S, TENORS } from "@/components/dashboards/TradingDesk.world";

/** Pure chart configs. Every chart keeps at least 30 px below its plot so the trial watermark never covers data. */

const BOTTOM = "34";

/* Daily candles (FusionTime) ------------------------------------------------------------------ */

export function dailySource(market: Market, table: unknown, mode: ChartMode, narrow: boolean) {
  const c = COLORS[mode];
  const text = { "font-family": FONT, fill: c.text };
  const marker = (color: string) => ({
    marker: { fill: color, stroke: color },
    "marker:hover": { fill: color, stroke: color },
    "marker-box": { fill: color, stroke: color },
    "marker-box:hover": { fill: color, stroke: c.strong },
    "marker-notch": { fill: color, stroke: color },
    "marker-notch:hover": { fill: color, stroke: color },
    "marker-line": { stroke: color, opacity: 0.35 },
    "marker-line:hover": { stroke: color, opacity: 0.8 },
    text: { ...text, fill: c.strong },
    "text:hover": { ...text, fill: c.strong },
  });
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: [c.sma20, c.sma50, c.band, c.band, c.volume].join(","),
      canvasHeightProportion: "3:1",
      multiCanvasTooltip: 1,
      style: {
        background: { fill: c.surface },
        canvas: { fill: c.surface, stroke: c.grid, "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    legend: { enabled: narrow ? 0 : 1, style: { text: { ...text, "font-size": 12, "font-weight": "normal" } } },
    yAxis: [
      {
        plot: [
          {
            value: { open: "Open", high: "High", low: "Low", close: "Close" },
            type: "candlestick",
            style: { bull: { fill: c.bull, stroke: c.bull }, bear: { fill: c.bear, stroke: c.bear } },
          },
          { value: "SMA 20", type: "line", style: { line: { "stroke-width": 1.5 } } },
          { value: "SMA 50", type: "line", style: { line: { "stroke-width": 1.5 } } },
          { value: "Upper band", type: "line", style: { line: { "stroke-width": 1, "stroke-dasharray": "4 3" } } },
          { value: "Lower band", type: "line", style: { line: { "stroke-width": 1, "stroke-dasharray": "4 3" } } },
        ],
        title: narrow ? "" : "Price",
        format: { prefix: "$" },
        style: { title: text, "tick-text": text },
      },
      {
        plot: [{ value: "Volume", type: "column", style: { column: { opacity: 0.7 } } }],
        title: narrow ? "" : "Volume",
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Date",
      style: { "tick-text": text },
      timemarker: market.events.map((e) => ({
        start: e.date,
        timeFormat: "%Y-%m-%d",
        label: `${e.title}{br}${e.detail}`,
        style: marker(e.kind === "earnings" ? c.earnings : c.dividend),
      })),
    },
    navigator: {
      enabled: narrow ? 0 : 1,
      scrollbar: {
        style: {
          track: { fill: c.track },
          scroller: { fill: c.scroller },
          button: { fill: c.track },
          arrow: { fill: c.text },
          grip: { fill: c.text },
        },
      },
      window: {
        style: {
          handle: { fill: c.scroller },
          "handle-grip": { fill: c.text },
          mask: { fill: c.brand, opacity: 0.08, stroke: c.brand, "stroke-width": 1 },
        },
      },
    },
    crossline: { style: { line: { stroke: c.brand, opacity: 0.5 } } },
    extensions: {
      standardrangeselector: {
        enabled: 1,
        style: {
          "button-text": { ...text, "font-size": 12 },
          "button-text:hover": { fill: c.strong },
          "button-text:active": { fill: c.brand, "font-weight": 600 },
          separator: { stroke: c.grid },
        },
      },
      customrangeselector: { enabled: "0" },
    },
    tooltip: {
      outputTimeFormat: { day: "%a, %b %-d, %Y" },
      style: {
        container: { "background-color": c.tipBg, border: `1px solid ${c.tipBorder}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: c.tipText },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: c.tipHead, padding: "0 0 4px" },
      },
    },
  };
}

/* Intraday (real-time line) ------------------------------------------------------------------- */

/** Samples on screen: one hour at one sample every 15 simulated seconds. */
export const INTRADAY_WINDOW = 240;

const sampleTime = (i: number) => OPEN_S + i * 15;

function intradayLabel(i: number) {
  const t = sampleTime(i);
  return { label: clockLabel(t).slice(0, 5), showLabel: t % 600 === 0 ? "1" : "0" };
}

export interface IntradayData {
  price: number[];
  vwap: number[];
  prevClose: number;
  markers: Marker[];
}

export function intradaySource(d: IntradayData, mode: ChartMode, narrow: boolean) {
  const c = COLORS[mode];
  const from = Math.max(0, d.price.length - INTRADAY_WINDOW);
  const category: object[] = [];
  for (let i = from; i < d.price.length; i += 1) {
    const hit = d.markers.find((m) => m.t > sampleTime(i - 1) && m.t <= sampleTime(i));
    if (hit && i > from) category.push(vline(hit.label, mode));
    category.push(intradayLabel(i));
  }
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      refreshInterval: "1.5",
      updateInterval: "1.5",
      numDisplaySets: String(INTRADAY_WINDOW),
      showRealTimeValue: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "1.6",
      numberPrefix: "$",
      decimals: "2",
      yAxisValueDecimals: "2",
      forceYAxisValueDecimals: "1",
      setAdaptiveYMin: "1",
      numDivLines: narrow ? "2" : "3",
      labelDisplay: "none",
      chartTopMargin: "10",
      chartRightMargin: "8",
      chartBottomMargin: BOTTOM,
      drawCrossLine: "1",
      crossLineColor: c.brand,
      crossLineAlpha: "40",
      plotToolText: "$seriesName <b>$dataValue</b>, $label",
    },
    categories: [{ category }],
    dataset: [
      { seriesname: "Price", color: c.today, data: d.price.slice(from).map((v) => ({ value: v.toFixed(2) })) },
      { seriesname: "VWAP", color: c.vwap, dashed: "1", lineThickness: "1.2", data: d.vwap.slice(from).map((v) => ({ value: v.toFixed(2) })) },
    ],
    trendlines: [{ line: [{ startValue: d.prevClose.toFixed(2), color: c.text, alpha: "60", thickness: "1", dashed: "1", dashLen: "3", dashGap: "3", displayValue: " " }] }],
  };
}

function vline(label: string, mode: ChartMode) {
  const c = COLORS[mode];
  return { vline: "true", label, color: c.bear, alpha: "80", thickness: "1", dashed: "1", labelPosition: "0", labelHAlign: "left", showLabelBackground: "0" };
}

/** One feed message per new sample since `from`, with a marker line when one falls just before a sample. */
export function intradayFeeds(d: IntradayData, from: number, mode: ChartMode): string[] {
  const out: string[] = [];
  for (let i = from; i < d.price.length; i += 1) {
    const l = intradayLabel(i);
    const hit = d.markers.find((m) => m.t > sampleTime(i - 1) && m.t <= sampleTime(i));
    const line = hit ? `&vline=1&vLineLabel=${hit.label}&vLineColor=${COLORS[mode].bear.slice(1)}&vLineDashed=1&vLineThickness=1` : "";
    out.push(`${line}&label=${l.label}&showLabel=${l.showLabel}&value=${d.price[i].toFixed(2)}|${d.vwap[i].toFixed(2)}`);
  }
  return out;
}

/* Market depth -------------------------------------------------------------------------------- */

function cumulative(sizes: number[]): number[] {
  let sum = 0;
  return sizes.map((s) => (sum += s));
}

export function depthSource(book: Book, mode: ChartMode) {
  const c = COLORS[mode];
  const cumBids = cumulative(book.bids);
  const cumAsks = cumulative(book.asks);
  const shown = (level: number) => (level === 4 || level === 14 ? "1" : "0");
  const bidCats = Array.from({ length: DEPTH }, (_, i) => ({ label: money(bidAt(book, DEPTH - 1 - i)), showLabel: shown(DEPTH - 1 - i) }));
  const askCats = Array.from({ length: DEPTH }, (_, i) => ({ label: money(askAt(book, i)), showLabel: shown(i) }));
  const mid = (bidAt(book, 0) + askAt(book, 0)) / 2;
  const blank = Array.from({ length: DEPTH }, () => ({ value: "" }));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      paletteColors: `${c.bull},${c.bear}`,
      plotFillAlpha: "22",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      numDivLines: "3",
      chartTopMargin: "12",
      chartBottomMargin: BOTTOM,
      chartLeftMargin: "4",
      chartRightMargin: "12",
      plotToolText: "<b>$seriesName</b>{br}$label{br}$value shares",
      labelDisplay: "none",
      drawCrossLine: "0",
      showVLineLabelBorder: "0",
      vLineLabelBgAlpha: "0",
      vLineLabelColor: c.text,
    },
    categories: [
      {
        category: [
          ...bidCats,
          { vline: "true", linePosition: "0.5", label: `Mid ${money(mid)}`, labelPosition: "0", labelHAlign: "center", showLabelBackground: "0", color: c.text, alpha: "60", dashed: "1", thickness: "1" },
          ...askCats,
        ],
      },
    ],
    dataset: [
      { seriesname: "Bids", color: c.bull, plotBorderColor: c.bull, data: [...cumBids.slice().reverse().map((v) => ({ value: String(v) })), ...blank] },
      { seriesname: "Asks", color: c.bear, plotBorderColor: c.bear, data: [...blank, ...cumAsks.map((v) => ({ value: String(v) }))] },
    ],
  };
}

/* Sector map (treemap) -------------------------------------------------------------------------- */

export interface MapTile {
  symbol: string;
  name: string;
  group: string;
  cap: number;
  last: number;
  changePct: number;
}

/** Colour range of the map, in percent. A value past the last range draws white, so values are clamped. */
export const MAP_RANGE = 3;

/** Tile size grows with market value, damped so the smallest companies stay readable. */
const area = (cap: number) => Math.round(cap ** 0.6 * 10);

export function mapSource(tiles: MapTile[], groups: string[], selected: string, mode: ChartMode, narrow: boolean) {
  const c = COLORS[mode];
  const clamp = (v: number) => Math.max(-MAP_RANGE, Math.min(MAP_RANGE, v));
  const total = tiles.reduce((a, t) => a + area(t.cap), 0);
  // Small tiles cannot fit two lines of text. Show the ticker alone, or nothing; the tooltip has the rest.
  const label = (t: MapTile) => {
    const share = area(t.cap) / total;
    return share >= (narrow ? 0.075 : 0.035) ? `${t.symbol}{br}${pct(t.changePct)}` : share >= (narrow ? 0.05 : 0.022) ? t.symbol : " ";
  };
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      drawCrossLine: "0",
      algorithm: "squarified",
      hideTitle: "1",
      showParent: "1",
      showNavigationBar: "0",
      showChildLabels: "1",
      labelFontSize: narrow ? "10" : "11",
      labelFontColor: c.heatText,
      labelFontBold: "0",
      labelGlow: "0",
      parentLabelLineHeight: "16",
      showLegend: "0",
      plotBorderThickness: "1",
      plotBorderColor: c.surface,
      chartTopMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartBottomMargin: BOTTOM,
    },
    colorRange: {
      mapByCategory: "0",
      gradient: "1",
      minValue: String(-MAP_RANGE),
      code: c.heatLow,
      color: [
        { code: c.heatMid, maxValue: "0" },
        { code: c.heatHigh, maxValue: String(MAP_RANGE) },
      ],
    },
    data: [
      {
        label: " ",
        fillcolor: c.surface,
        value: String(total),
        data: groups.map((g) => {
          const members = tiles.filter((t) => t.group === g);
          const cap = members.reduce((a, t) => a + t.cap, 0);
          const avg = members.reduce((a, t) => a + t.changePct * t.cap, 0) / Math.max(1, cap);
          return {
            label: `${g} ${pct(avg)}`,
            fillcolor: c.surface2,
            fontcolor: c.text,
            value: String(members.reduce((a, t) => a + area(t.cap), 0)),
            tooltext: `<b>${g}</b>{br}${pct(avg, true, 2)} today, weighted by market value`,
            data: members.map((t) => ({
              label: label(t),
              value: String(area(t.cap)),
              svalue: clamp(t.changePct * 100).toFixed(2),
              tooltext: `<b>${t.symbol}</b> ${t.name}{br}${money(t.last)}, ${pct(t.changePct, true, 2)} today{br}Market value $${t.cap}B`,
              ...(t.symbol === selected ? { borderColor: c.strong, borderThickness: "2" } : {}),
            })),
          };
        }),
      },
    ],
  };
}

/** Tenors labelled on the axis. The others stay in the tooltips. */
const CURVE_LABELS = new Set(["3M", "1Y", "2Y", "5Y", "10Y", "30Y"]);

/* Yield curve ------------------------------------------------------------------------------- */

export function curveSource(today: number[], month: number[], mode: ChartMode, narrow: boolean) {
  const c = COLORS[mode];
  const change = today.map((v, i) => Math.round((v - month[i]) * 100));
  // Four intervals on both axes, so the grid lines are shared and zero change sits on the middle line.
  const lo = Math.min(...today, ...month) - 0.04;
  const hi = Math.max(...today, ...month) + 0.04;
  const step = [0.05, 0.1, 0.2, 0.25, 0.5, 1].find((st) => Math.ceil(hi / st) - Math.floor(lo / st) <= 4) ?? 1;
  const pMin = Math.floor(lo / step) * step;
  const half = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100].find((a) => a * 2 >= Math.max(...change.map(Math.abs)) + 2) ?? 100;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      numberSuffix: "%",
      decimals: "2",
      yAxisValueDecimals: step === 0.25 || step === 0.05 ? "2" : "1",
      forceYAxisValueDecimals: "1",
      pYAxisMinValue: pMin.toFixed(2),
      pYAxisMaxValue: (pMin + step * 4).toFixed(2),
      sYAxisMinValue: String(-half * 2),
      sYAxisMaxValue: String(half * 2),
      sNumberSuffix: " bp",
      sDecimals: "0",
      numDivLines: "3",
      adjustDiv: "0",
      labelDisplay: "none",
      drawAnchors: "1",
      anchorRadius: narrow ? "2" : "3",
      anchorBorderThickness: "0",
      lineThickness: "2",
      plotFillAlpha: "45",
      chartTopMargin: "10",
      chartBottomMargin: BOTTOM,
      chartRightMargin: "4",
      drawCrossLine: "1",
      crossLineColor: c.brand,
      crossLineAlpha: "30",
      plotToolText: "$seriesName, $label: <b>$dataValue</b>",
    },
    categories: [{ category: TENORS.map((t) => ({ label: t, showLabel: CURVE_LABELS.has(t) ? "1" : "0" })) }],
    dataset: [
      { seriesname: "Change", renderAs: "column", parentYAxis: "S", color: c.change, data: change.map((v) => ({ value: String(v) })) },
      { seriesname: "One month ago", renderAs: "line", color: c.month, dashed: "1", anchorBgColor: c.month, data: month.map((v) => ({ value: v.toFixed(3) })) },
      { seriesname: "Today", renderAs: "line", color: c.today, anchorBgColor: c.today, data: today.map((v) => ({ value: v.toFixed(3) })) },
    ],
  };
}

/* Option volatility smile ---------------------------------------------------------------------- */

export const STRIKES = ["80%", "85%", "90%", "95%", "100%", "105%", "110%", "115%", "120%"];
export const EXPIRIES = ["1 month", "3 months", "6 months"];

export function smileSource(smile: number[][], mode: ChartMode, narrow: boolean) {
  const c = COLORS[mode];
  const colors = [c.e1, c.e2, c.e3];
  const all = smile.flat();
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      numberSuffix: "%",
      decimals: "1",
      yAxisMinValue: String(lo),
      yAxisMaxValue: String(Math.max(hi, lo + 10)),
      numDivLines: "3",
      drawAnchors: "1",
      anchorRadius: narrow ? "2" : "2.5",
      anchorBorderThickness: "0",
      lineThickness: "2",
      chartTopMargin: "10",
      chartBottomMargin: BOTTOM,
      chartRightMargin: "6",
      labelDisplay: "none",
      drawCrossLine: "1",
      crossLineColor: c.brand,
      crossLineAlpha: "30",
      plotToolText: "$seriesName, strike $label: <b>$dataValue</b>",
    },
    categories: [
      {
        category: STRIKES.flatMap((s, i) =>
          i === 4
            ? [{ vline: "true", linePosition: "1", label: "Spot", labelPosition: "0", showLabelBackground: "0", color: c.text, alpha: "50", dashed: "1", thickness: "1" }, { label: s, showLabel: "1" }]
            : [{ label: s, showLabel: i % 2 ? "0" : "1" }],
        ),
      },
    ],
    dataset: smile.map((row, e) => ({ seriesname: EXPIRIES[e], color: colors[e], anchorBgColor: colors[e], data: row.map((v) => ({ value: v.toFixed(1) })) })),
  };
}
