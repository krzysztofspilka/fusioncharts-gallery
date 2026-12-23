/**
 * Chart configs for Follow the sun: the world map with its markers, handover lines and
 * day and night annotations, the index move bars, the open markets gauge and the
 * intraday candlestick. Pure builders, no React.
 */

import type { MapScale } from "@/components/dashboards/kit";
import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { COUNTRIES, darkPolygons, pathOf, project, sunAt, TWILIGHT, type Point } from "./FollowTheSun.geo";
import { EXCHANGE_BY_ID, HANDOVERS } from "./FollowTheSun.markets";
import { candlesOf, countdown, STATE_ORDER, type BusinessState, type MarketStatus } from "./FollowTheSun.sim";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

/* ---------------------------------------------------------------- palette */

export const STATE_COLOR: Record<ChartMode, Record<BusinessState, string>> = {
  dark: { rest: "#2a3043", before: "#3d3678", open: "#1c8f78", lunch: "#a8701a", after: "#2e4d8c" },
  light: { rest: "#e1e5ee", before: "#d3c9fd", open: "#7cd9c1", lunch: "#f5c46c", after: "#b5c8f2" },
};

export const STATE_LABEL: Record<BusinessState, string> = {
  rest: "Night or weekend",
  before: "Before opening",
  open: "Open",
  lunch: "Lunch break",
  after: "After hours",
};

const INK = {
  dark: { city: "#eef0f6", line: "#b7bdcc", border: "#0f1117", ocean: "#14161d" },
  light: { city: "#14161d", line: "#3f4659", border: "#ffffff", ocean: "#ffffff" },
};

export const NIGHT = { dark: { color: "#03040a", alpha: 19 }, light: { color: "#1b2142", alpha: 12 } };

export const MARKER = {
  dark: { open: "#ffd166", lunch: "#f5a623", closed: "#7d8497", ring: "#ffffff", selected: "#b9a8ff" },
  light: { open: "#f2b200", lunch: "#e08e0b", closed: "#8990a2", ring: "#3b3000", selected: "#6d4bff" },
};

const LINE = {
  dark: { idle: "#8a6cff", pulse: "#d7ccff", selloff: "#ff5d6c" },
  light: { idle: "#6d4bff", pulse: "#5b3fe0", selloff: "#e5384c" },
};

const MOVE = { dark: { up: "#3dd68c", down: "#ff5d6c" }, light: { up: "#1fae6a", down: "#e5384c" } };

export const SUN = "#ffc83d";

/* ---------------------------------------------------------------- map */

export interface MarkerItem {
  id: string;
  shapeid: string;
  x: string;
  y: string;
  radius: string;
  fillcolor: string;
  fillalpha: string;
  bordercolor: string;
  borderthickness: string;
  borderalpha: string;
  tooltext: string;
}

const isTrading = (m: MarketStatus) => m.phase === "open";

export function markerItem(m: MarketStatus, selected: boolean, mode: ChartMode, narrow: boolean): MarkerItem {
  const p = project(m.ex.lat, m.ex.lon);
  const c = MARKER[mode];
  const lit = isTrading(m);
  const lunch = m.phase === "lunch";
  const base = narrow ? 4 : 6.5;
  return {
    id: m.ex.id,
    shapeid: "circle",
    x: p.x.toFixed(1),
    y: p.y.toFixed(1),
    radius: String(lit ? base + 1.5 : lunch ? base : base - 1),
    fillcolor: lit ? c.open : lunch ? c.lunch : c.closed,
    fillalpha: lit ? "100" : lunch ? "90" : "35",
    bordercolor: selected ? c.selected : lit ? c.ring : c.closed,
    borderthickness: selected ? "3" : lit ? "1.5" : "1.2",
    borderalpha: selected ? "100" : lit ? "90" : "80",
    tooltext: " ",
  };
}

export const markerKey = (m: MarkerItem) => `${m.radius}|${m.fillcolor}|${m.fillalpha}|${m.bordercolor}|${m.borderthickness}`;

export function nextLine(m: MarketStatus, t: number, seconds: boolean): string {
  const left = countdown(m.next.at - t, seconds);
  if (m.next.kind === "close") return `Closes in ${left}`;
  if (m.next.kind === "lunch") return `Lunch in ${left}`;
  if (m.next.kind === "resume") return `Reopens in ${left}`;
  return `Opens in ${left}`;
}

export function nightPaths(t: number): string[] {
  const sun = sunAt(t);
  return TWILIGHT.map((h) => pathOf(darkPolygons(sun, h)));
}

export function sunPoint(t: number): Point {
  const sun = sunAt(t);
  return project(sun.lat, sun.lon);
}

/** Where a marker's label goes, in base units, from offsets given in pixels. */
function labelPlace(m: MarketStatus, s: number, r: number) {
  const p = project(m.ex.lat, m.ex.lon);
  const gap = (r + 5) / s;
  const line = 13 / s;
  // FusionCharts annotation text: vAlign "top" puts the text above `y`, "bottom" below it.
  switch (m.ex.labelPos) {
    case "left":
      return { x: p.x - gap, align: "right", city: { y: p.y - 1 / s, v: "top" }, next: { y: p.y + 1 / s, v: "bottom" } };
    case "top":
      return { x: p.x, align: "center", city: { y: p.y - gap - line, v: "top" }, next: { y: p.y - gap, v: "top" } };
    case "bottom":
      return { x: p.x, align: "center", city: { y: p.y + gap, v: "bottom" }, next: { y: p.y + gap + line, v: "bottom" } };
    default:
      return { x: p.x + gap, align: "left", city: { y: p.y - 1 / s, v: "top" }, next: { y: p.y + 1 / s, v: "bottom" } };
  }
}

/** Map labels: none on phones, city names only on small maps, city and countdown otherwise. */
export function labelMode(narrow: boolean, scale: MapScale | null): "none" | "city" | "full" {
  if (narrow || !scale) return "none";
  return scale.s < 0.45 ? "city" : "full";
}

export interface PulseLook {
  alpha: string;
  thickness: string;
  color: string;
}

export function pulseLook(level: number, selloff: boolean, mode: ChartMode): PulseLook {
  const l = LINE[mode];
  return { alpha: String(Math.round(level * 100)), thickness: (1.5 + level * 4.5).toFixed(1), color: selloff ? l.selloff : l.pulse };
}

export const pulseId = (from: string, to: string) => `pulse-${from}-${to}`;

export interface MapView {
  mode: ChartMode;
  narrow: boolean;
  /** One digit per country, the index of its business state. */
  states: string;
  markets: MarketStatus[];
  selected: string;
  scale: MapScale | null;
  t: number;
  seconds: boolean;
  pulses: Map<string, number>;
}

export function mapSource(v: MapView) {
  const { mode, narrow, scale } = v;
  const ink = INK[mode];
  const colors = STATE_COLOR[mode];
  const line = LINE[mode];
  const markers = v.markets.map((m) => markerItem(m, m.ex.id === v.selected, mode, narrow));
  return {
    chart: {
      animation: "0",
      baseFont: FONT,
      baseFontSize: "11",
      bgAlpha: "0",
      canvasBgAlpha: "0",
      showBorder: "0",
      showCanvasBorder: "0",
      showShadow: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showLabels: "0",
      showMarkerLabels: "0",
      showLegend: "0",
      showToolTip: "0",
      entityBorderColor: ink.border,
      entityBorderThickness: "0.5",
      entityBorderAlpha: "90",
      nullEntityColor: colors.rest,
      ...mapHover(mode),
      showMarkerToolTip: "0",
      markerHoverEffect: "0",
      connectorHoverEffect: "1",
      connectorHoverThickness: "4",
      connectorHoverColor: line.pulse,
    },
    // A categorical colour range: each business state is one band of values, so the map colours itself.
    colorRange: {
      gradient: "0",
      color: STATE_ORDER.map((state, i) => ({ minValue: String(i - 0.5), maxValue: String(i + 0.5), code: colors[state], displayValue: STATE_LABEL[state] })),
    },
    // Each country keeps its business-hours colour on hover, lifted a little; night's grey stays as it is.
    data: COUNTRIES.map(([id], i) => {
      const value = v.states[i] ?? "0";
      return { id, value, ...hoverFill(colors[STATE_ORDER[Number(value)]], mode) };
    }),
    markers: {
      items: markers,
      connectors: HANDOVERS.map(([from, to]) => ({
        from,
        to,
        color: line.idle,
        alpha: "40",
        thickness: narrow ? "1" : "2",
        tooltext: " ",
      })),
    },
    ...(scale ? { annotations: { groups: [sunGroup(v, scale)] } } : {}),
  };
}

/** The day and night bands, the sun, the handover pulses and the live market labels: one annotation group in map units. */
function sunGroup(v: MapView, scale: MapScale) {
  const { mode, narrow } = v;
  const night = NIGHT[mode];
  const ink = INK[mode];
  const sun = sunPoint(v.t);
  const items: Record<string, string>[] = nightPaths(v.t).map((path, i) => ({
    id: `night${i}`,
    type: "path",
    path,
    color: night.color,
    alpha: String(night.alpha),
    thickness: "0.5",
  }));
  items.push(
    { id: "sun-halo", type: "circle", x: sun.x.toFixed(1), y: sun.y.toFixed(1), radius: narrow ? "9" : "18", color: SUN, alpha: "22", showBorder: "0" },
    { id: "sun", type: "circle", x: sun.x.toFixed(1), y: sun.y.toFixed(1), radius: narrow ? "4" : "7", color: SUN, alpha: "100", showBorder: "0" },
  );
  for (const [from, to] of HANDOVERS) {
    const a = EXCHANGE_BY_ID.get(from)!;
    const b = EXCHANGE_BY_ID.get(to)!;
    const pa = project(a.lat, a.lon);
    const pb = project(b.lat, b.lon);
    const level = v.pulses.get(`${from}-${to}`) ?? 0;
    const look = pulseLook(level, v.markets.some((m) => m.ex.id === to && m.selloff), mode);
    items.push({ id: pulseId(from, to), type: "path", path: `M${pa.x.toFixed(1)},${pa.y.toFixed(1)}L${pb.x.toFixed(1)},${pb.y.toFixed(1)}`, ...look });
  }
  const labels = labelMode(narrow, scale);
  if (labels !== "none") {
    for (const m of v.markets) {
      const r = Number(markerItem(m, false, mode, narrow).radius);
      const place = labelPlace(m, scale.s, r);
      if (labels === "city") {
        const y = m.ex.labelPos === "top" ? place.next.y : m.ex.labelPos === "bottom" ? place.city.y : project(m.ex.lat, m.ex.lon).y;
        const vAlign = m.ex.labelPos === "top" ? "top" : m.ex.labelPos === "bottom" ? "bottom" : "middle";
        items.push({ id: `city-${m.ex.id}`, type: "text", text: m.ex.city, x: place.x.toFixed(1), y: y.toFixed(1), align: place.align, vAlign, fontSize: "10", bold: "1", color: ink.city });
        continue;
      }
      items.push(
        { id: `city-${m.ex.id}`, type: "text", text: m.ex.city, x: place.x.toFixed(1), y: place.city.y.toFixed(1), align: place.align, vAlign: place.city.v, fontSize: "11", bold: "1", color: ink.city },
        { id: `next-${m.ex.id}`, type: "text", text: nextLine(m, v.t, v.seconds), x: place.x.toFixed(1), y: place.next.y.toFixed(1), align: place.align, vAlign: place.next.v, fontSize: "10", color: ink.line },
      );
    }
  }
  return {
    id: "fts-sun",
    autoScale: "0",
    showBelow: "0",
    grpXShift: String(scale.tx),
    grpYShift: String(scale.ty),
    xScale: String(scale.s * 100),
    yScale: String(scale.s * 100),
    font: FONT,
    items,
  };
}

/* ---------------------------------------------------------------- index moves */

const pct = (f: number) => `${f > 0 ? "+" : f < 0 ? "−" : ""}${Math.abs(f * 100).toFixed(1)}%`;
export const movePct = pct;

export const PHASE_WORD: Record<MarketStatus["phase"], string> = {
  pre: "Before opening",
  open: "Trading",
  lunch: "Lunch break",
  post: "Closed for the day",
  closed: "Closed",
};

export function barSource(markets: MarketStatus[], mode: ChartMode, narrow: boolean) {
  const c = MOVE[mode];
  const peak = Math.max(0, ...markets.map((m) => Math.abs(m.move * 100)));
  // Four equal steps either side of zero, on whole or half percents.
  const lim = Math.max(2, Math.ceil(peak * 1.2));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      numberSuffix: "%",
      decimals: "1",
      yAxisMinValue: String(-lim),
      yAxisMaxValue: String(lim),
      adjustDiv: "0",
      numDivLines: "3",
      showValues: "1",
      valueFontSize: "10",
      showZeroPlane: "1",
      zeroPlaneColor: mode === "dark" ? "#9098aa" : "#5a6175",
      zeroPlaneAlpha: "70",
      zeroPlaneThickness: "1",
      plotSpacePercent: "35",
      showLegend: "0",
      chartRightMargin: narrow ? "10" : "24",
      chartBottomMargin: "14",
      labelFontSize: "11",
      plotToolText: "$label<br>$displayValue",
    },
    data: markets.map((m) => {
      const up = m.move >= 0;
      return {
        label: m.ex.city,
        value: (m.move * 100).toFixed(2),
        color: up ? c.up : c.down,
        alpha: m.phase === "open" ? "100" : m.phase === "lunch" ? "70" : "40",
        displayValue: pct(m.move),
        toolText: `<b>${m.ex.city}</b><br>Main index ${pct(m.move)} (simulated)<br>${PHASE_WORD[m.phase]}`,
      };
    }),
  };
}

export const barKey = (markets: MarketStatus[]) => markets.map((m) => `${(m.move * 1000).toFixed(0)}${m.phase[0]}`).join(",");

/* ---------------------------------------------------------------- open markets gauge */

export function gaugeSource(open: number, mode: ChartMode) {
  const dark = mode === "dark";
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      animationDuration: "0.4",
      lowerLimit: "0",
      upperLimit: "12",
      showValue: "0",
      showTickValues: "1",
      tickValueDistance: "6",
      majorTMNumber: "7",
      minorTMNumber: "1",
      majorTMHeight: "6",
      minorTMHeight: "3",
      majorTMColor: dark ? "#6a7186" : "#8990a2",
      minorTMColor: dark ? "#6a7186" : "#8990a2",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      gaugeInnerRadius: "74%",
      gaugeOuterRadius: "92%",
      pivotRadius: "6",
      pivotFillColor: dark ? "#e8ebf2" : "#14161d",
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "8",
      chartBottomMargin: "4",
      gaugeOriginY: "",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "4", code: dark ? "#2a2f45" : "#e4e1f7" },
        { minValue: "4", maxValue: "8", code: dark ? "#3f3680" : "#c9bcfb" },
        { minValue: "8", maxValue: "12", code: dark ? "#8a6cff" : "#8a6cff" },
      ],
    },
    dials: { dial: [{ value: String(open), bgColor: dark ? "#ffd166" : "#c48f00", borderAlpha: "0", baseWidth: "7", topWidth: "1", radius: "86%", rearExtension: "0" }] },
  };
}

export const gaugeFeed = (open: number) => `&value=${open}`;

/* ---------------------------------------------------------------- intraday candles (FusionTime) */

export const CANDLE_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Open", type: "number" },
  { name: "High", type: "number" },
  { name: "Low", type: "number" },
  { name: "Close", type: "number" },
  { name: "Volume", type: "number" },
];

export function candleRows(m: MarketStatus): (string | number)[][] {
  return candlesOf(m).map((c) => [c.time, c.open, c.high, c.low, c.close, c.volume]);
}

export function candleSource(table: unknown, m: MarketStatus, mode: ChartMode) {
  const dark = mode === "dark";
  const c = {
    surface: dark ? "#14161d" : "#ffffff",
    grid: dark ? "#262a35" : "#e7eaf1",
    text: dark ? "#9098aa" : "#5a6175",
    up: MOVE[mode].up,
    down: MOVE[mode].down,
    volume: dark ? "#5b8def" : "#4c6ef5",
    tipBg: dark ? "#1b1e27" : "#14161d",
  };
  const text = { "font-family": FONT, fill: c.text };
  const date = m.session.parts.length > 1 ? candlesOf(m)[0]?.time.slice(0, 10) : null;
  const lunch = m.ex.sessions.length > 1 && date && m.done > m.ex.sessions[0][1] - m.ex.sessions[0][0] ? m.ex.sessions[0][1] : null;
  const hhmm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  return {
    data: table,
    chart: {
      theme: dark ? "candy" : "fusion",
      // Candlesticks take bull and bear colours; the volume columns take the first palette colour.
      paletteColors: c.volume,
      canvasHeightProportion: "3:1",
      multiCanvasTooltip: 1,
      animation: "0",
      style: { background: { fill: c.surface }, canvas: { fill: c.surface, stroke: c.grid, "stroke-width": 1 } },
    },
    caption: { text: "" },
    legend: { enabled: "0" },
    navigator: { enabled: "0" },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" } },
    yAxis: [
      {
        plot: [
          {
            value: { open: "Open", high: "High", low: "Low", close: "Close" },
            type: "candlestick",
            style: { bull: { fill: c.up, stroke: c.up }, bear: { fill: c.down, stroke: c.down } },
          },
        ],
        title: "Index (simulated)",
        style: { title: text, "tick-text": text },
      },
      {
        plot: [{ value: "Volume", type: "column", style: { column: { opacity: 0.6 } } }],
        title: "Volume",
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Time",
      style: { "tick-text": text },
      ...(lunch && date
        ? {
            timemarker: [
              {
                start: `${date} ${hhmm(lunch)}`,
                end: `${date} ${hhmm(m.ex.sessions[1][0])}`,
                timeFormat: "%Y-%m-%d %H:%M",
                label: "Lunch break",
                type: "full",
                style: { marker: { fill: dark ? "#f5a623" : "#e08e0b", opacity: 0.12 }, text: { ...text } },
              },
            ],
          }
        : {}),
    },
    tooltip: {
      style: {
        container: { "background-color": c.tipBg, border: `1px solid ${dark ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: "#d5dae4" },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}
