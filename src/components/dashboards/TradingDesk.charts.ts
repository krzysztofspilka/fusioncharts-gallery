import { DASH_CHART_TEXT } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { clockLabel } from "@/components/dashboards/TradingDesk.book";
import { TENORS, weekOf, type MarketEvent, type Security, type weeks } from "@/components/dashboards/TradingDesk.data";
import type { Marker } from "@/components/dashboards/TradingDesk.engine";
import { COLORS, FONT, move, px } from "@/components/dashboards/TradingDesk.theme";
import { OPEN_S } from "@/components/dashboards/TradingDesk.world";

/** Pure chart configs. Every chart keeps at least 30 px below its plot so the trial watermark never covers data. */

const BOTTOM = "34";

/* Daily closes (FusionTime) ------------------------------------------------------------------ */

/** Weekly candles in their bands, with the RSI and the MACD under them. `alone`, as on Home, it has no navigator. */
export function weeklySource(s: Security, list: ReturnType<typeof weeks>, moves: readonly MarketEvent[], table: unknown, mode: ChartMode, narrow: boolean, alone: boolean) {
  const c = COLORS[mode];
  const text = { "font-family": FONT, fill: c.text, "font-size": 13 };
  const grid = { stroke: c.grid };
  const axis = { title: text, label: text, "grid-line": grid };
  const line = (value: string, stroke: string, width = 2) => ({ type: "line", value, style: { line: { stroke, "stroke-width": width } } });
  const columns = (value: string, fill: string) => ({ type: "column", value, style: { column: { fill, stroke: fill }, bar: { fill } } });
  const candle = (color: string) => ({ fill: color, stroke: color });
  const lows = list.map((w) => Math.min(w.l, w.lower));
  const highs = list.map((w) => Math.max(w.h, w.upper));
  const room = (Math.max(...highs) - Math.min(...lows)) * 0.07;
  // Without the navigator a candlestick's tooltip throws, so on Home the chart has neither.
  const still = narrow || alone;
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: [c.band, c.sma20, c.volume, c.bull, c.bear, c.sma50, c.sma20].join(","),
      canvasHeightProportion: narrow ? "3:1" : "13:4:5",
      interCanvasSpace: narrow ? "10" : "16",
      multiCanvasTooltip: 1,
      style: { background: { fill: c.surface }, canvas: { fill: c.surface, stroke: c.grid, "stroke-width": 1 } },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    yAxis: [
      {
        plot: [
          { type: "area-range", name: "Bands", value: { high: "Upper", low: "Lower" }, style: { area: { fill: c.band, "fill-opacity": mode === "dark" ? 0.16 : 0.12 }, line: { stroke: c.band, "stroke-width": 1, "stroke-opacity": 0.55 } } },
          { type: "candlestick", name: "Price", value: { open: "Open", high: "High", low: "Low", close: "Close" }, style: { bull: candle(c.bull), bear: candle(c.bear), "bull-wick": { stroke: c.bull }, "bear-wick": { stroke: c.bear } } },
          line("Average", c.sma20),
        ],
        title: narrow ? "" : s.kind === "yield" ? "Yield" : "Price",
        min: Math.min(...lows) - room,
        // A flag stands over its candle.
        max: Math.max(...highs) + room * 3,
        format: s.kind === "price" ? { prefix: "$" } : s.kind === "yield" ? { suffix: "%" } : {},
        style: axis,
      },
      { title: narrow ? "" : "RSI", min: 20, max: 80, plot: [{ type: "smooth-area", value: "RSI", style: { area: { fill: c.volume, "fill-opacity": 0.16 }, line: { stroke: c.volume, "stroke-width": 2 } } }], style: axis },
      ...(narrow ? [] : [{ title: "MACD", plot: [columns("Above zero", c.bull), columns("Below zero", c.bear), line("MACD", c.sma50), line("Signal", c.sma20)], style: axis }]),
    ],
    xAxis: {
      plot: "Week",
      binning: { year: [], month: [], week: [1], day: [], hour: [], minute: [], second: [] },
      style: { "label-major": text, "label-minor": text, "label-context": text },
    },
    datamarker: moves
      .map((e) => ({ value: "Close", time: weekOf(e.date), timeformat: "%Y-%m-%d", type: "flag", identifier: "F", tooltext: `${e.title}{br}${e.detail}` }))
      .filter((e) => e.time >= list[0].date),
    navigator: {
      enabled: still ? 0 : 1,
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
        enabled: still ? "0" : "1",
        style: {
          "button-text": text,
          "button-text:hover": { fill: c.strong },
          "button-text:active": { fill: c.brand, "font-weight": 600 },
          separator: { stroke: c.grid },
        },
      },
      customrangeselector: { enabled: "0" },
    },
    tooltip: {
      enabled: still ? "0" : "1",
      outputTimeFormat: { week: "Week of %b %-d, %Y" },
      style: {
        container: { "background-color": c.tipBg, border: `1px solid ${c.tipBorder}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "13px", color: c.tipText },
        header: { "font-family": FONT, "font-size": "13px", "font-weight": 600, color: c.tipHead, padding: "0 0 4px" },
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

export function intradaySource(s: Security, d: IntradayData, mode: ChartMode, narrow: boolean) {
  const digits = s.digits + (s.kind === "yield" ? 1 : 0);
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
      ...DASH_CHART_TEXT,
      animation: "0",
      refreshInterval: "1.5",
      updateInterval: "1.5",
      numDisplaySets: String(INTRADAY_WINDOW),
      showRealTimeValue: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "1.6",
      numberPrefix: s.kind === "price" ? "$" : "",
      numberSuffix: s.kind === "yield" ? "%" : "",
      decimals: String(digits),
      yAxisValueDecimals: String(s.digits),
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
      { seriesname: s.kind === "yield" ? "Yield" : "Price", color: c.today, data: d.price.slice(from).map((v) => ({ value: v.toFixed(digits) })) },
      { seriesname: "Day average", color: c.vwap, dashed: "1", lineThickness: "1.2", data: d.vwap.slice(from).map((v) => ({ value: v.toFixed(digits) })) },
    ],
    trendlines: [{ line: [{ startValue: d.prevClose.toFixed(digits), color: c.text, alpha: "60", thickness: "1", dashed: "1", dashLen: "3", dashGap: "3", displayValue: " " }] }],
  };
}

function vline(label: string, mode: ChartMode) {
  const c = COLORS[mode];
  return { vline: "true", label, color: c.bear, alpha: "80", thickness: "1", dashed: "1", labelPosition: "0", labelHAlign: "left", showLabelBackground: "0" };
}

/** One feed message per new sample since `from`, with a marker line when one falls just before a sample. */
export function intradayFeeds(s: Security, d: IntradayData, from: number, mode: ChartMode): string[] {
  const digits = s.digits + (s.kind === "yield" ? 1 : 0);
  const out: string[] = [];
  for (let i = from; i < d.price.length; i += 1) {
    const l = intradayLabel(i);
    const hit = d.markers.find((m) => m.t > sampleTime(i - 1) && m.t <= sampleTime(i));
    const line = hit ? `&vline=1&vLineLabel=${hit.label}&vLineColor=${COLORS[mode].bear.slice(1)}&vLineDashed=1&vLineThickness=1` : "";
    out.push(`${line}&label=${l.label}&showLabel=${l.showLabel}&value=${d.price[i].toFixed(digits)}|${d.vwap[i].toFixed(digits)}`);
  }
  return out;
}

/* Market map (treemap) -------------------------------------------------------------------------- */

export interface MapTile {
  security: Security;
  last: number;
  change: number;
  /** Today's move in usual days. */
  move: number;
}

/** Colour range of the map, in usual days. A value past the last range draws white, so values are clamped. */
export const MAP_RANGE = 3;

export function mapSource(tiles: MapTile[], groups: string[], selected: string, mode: ChartMode, narrow: boolean) {
  const c = COLORS[mode];
  const clamp = (v: number) => Math.max(-MAP_RANGE, Math.min(MAP_RANGE, v));
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      drawCrossLine: "0",
      algorithm: "squarified",
      hideTitle: "1",
      showParent: "1",
      showNavigationBar: "0",
      showChildLabels: "1",
      labelFontSize: narrow ? "12" : "13",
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
        value: String(tiles.length * 10),
        data: groups.map((g) => {
          const members = tiles.filter((t) => t.security.group === g);
          return {
            label: g,
            fillcolor: c.surface2,
            fontcolor: c.text,
            value: String(members.length * 10),
            tooltext: `<b>${g}</b>{br}${members.length} instruments`,
            data: members.map((t) => ({
              label: `${t.security.label}{br}${move(t.security, t.change)}`,
              value: "10",
              svalue: clamp(t.move).toFixed(2),
              tooltext: `<b>${t.security.label}</b> ${t.security.name}{br}${px(t.security, t.last)}, ${move(t.security, t.change)} today{br}${Math.abs(t.move).toFixed(1)} times a usual day`,
              ...(t.security.symbol === selected ? { borderColor: c.strong, borderThickness: "2" } : {}),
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
      ...DASH_CHART_TEXT,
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

const STRIKES = ["80%", "85%", "90%", "95%", "100%", "105%", "110%", "115%", "120%"];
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
      ...DASH_CHART_TEXT,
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
