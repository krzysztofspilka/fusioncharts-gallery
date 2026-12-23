import { DASH_CHART_TEXT, statusHex, toneHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { compass, EXPOSED, LIFTS, liftLabel, type LiftType } from "@/components/dashboards/SkiResort.data";
import { DEPTH, DEPTH_CLIMAX, NEW_SNOW, SEASON_START } from "@/components/dashboards/SkiResort.real";
import {
  clock,
  DAY,
  dayLabel,
  HEAT_HOURS,
  HOLD_WIND,
  QUEUE_WATCH,
  STATE_WORD,
  TICK_MS,
  WATCH_WIND,
  windStatus,
  type Frame,
  type LiftState,
  type LiftView,
} from "@/components/dashboards/SkiResort.sim";

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const tile = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export const SERIES = {
  wind: { dark: "#5b8def", light: "#3f6fd8" },
  snow: { dark: "#a5c8ff", light: "#6f97d6" },
  cold: { dark: "#5b8def", light: "#3f6fd8" },
  brand: { dark: "#b9a8ff", light: "#6d4bff" },
} as const;

/** One colour per exposed lift on the wind chart. The summit gondola is drawn in ink, thicker. */
export const WIND_COLORS: Record<ChartMode, string[]> = {
  dark: ["#e8ebf2", "#8a6cff", "#28d9c5", "#5b8def", "#d38cff", "#9aa3b5"],
  light: ["#14161d", "#6d4bff", "#0f9f8f", "#3f6fd8", "#b14fd8", "#7a8194"],
};

export function stateColor(state: LiftState, mode: ChartMode): string {
  return statusHex(state === "closed" ? "offline" : state === "full" ? "normal" : state === "reduced" ? "watch" : "critical", mode);
}

const SHORT: Record<LiftState, string> = { full: "", reduced: "Reduced", hold: "Hold", stopped: "Stop", closed: "Closed" };

const quiet = (mode: ChartMode) => ({ ...chartSkin(mode), ...DASH_CHART_TEXT, animation: "0", showLegend: "0" });

// ---------------------------------------------------------------- lift map

function liftTip(i: number, v: LiftView): string {
  const l = LIFTS[i];
  const lines = [`<b>${liftLabel(i)}</b>`, `${l.kind}, ${STATE_WORD[v.state].toLowerCase()}`];
  if (v.state === "closed") lines.push(v.why ?? "Closed");
  else {
    lines.push(`Crosswind ${v.cross.toFixed(1)} m/s at tower ${l.critical}`);
    lines.push(`${fmt(v.thr)} skiers/h of ${fmt(l.cap)}`);
    if (v.wait !== null) lines.push(`Queue ${v.wait.toFixed(0)} min`);
  }
  return lines.join("{br}");
}

export interface MapOpts {
  mode: ChartMode;
  narrow: boolean;
  filter: LiftType | "all";
  selected: number;
  /** Drawn size in pixels, so wind arrows keep their length whatever the aspect. */
  width: number;
  height: number;
}

const STRENGTH: Record<LiftType, number> = { gondola: 1.3, chair: 0.95, tbar: 0.65 };

/** Every lift line between its stations, coloured by state, with a clickable badge and wind arrows at the summit stations. */
export function mapSource(fr: Frame, o: MapOpts) {
  const { mode, narrow } = o;
  // Drag-node charts take node borders from the dataset, so nodes are grouped by border style.
  const groups = new Map<string, { color: string; thickness: string; alpha: string; data: object[] }>();
  const add = (border: string, thickness: string, alpha: string, node: object) => {
    const key = `${border}|${thickness}|${alpha}`;
    if (!groups.has(key)) groups.set(key, { color: border, thickness, alpha, data: [] });
    groups.get(key)!.data.push(node);
  };
  const connectors: object[] = [];
  const brand = SERIES.brand[mode];
  LIFTS.forEach((l, i) => {
    const v = fr.lifts[i];
    const on = o.filter === "all" || l.type === o.filter;
    const sel = i === o.selected;
    const color = stateColor(v.state, mode);
    const tip = liftTip(i, v);
    const alpha = on ? "100" : "22";
    const border = sel ? brand : color;
    const thick = sel ? "2.4" : "1.6";
    const station = (id: string, [x, y]: [number, number], top: boolean) => ({
      id,
      label: "",
      x: String(x),
      y: String(y),
      shape: top ? "polygon" : "circle",
      numSides: "4",
      radius: String((top ? 5.5 : 4) + (sel ? 1.5 : 0)),
      color: surface(mode),
      alpha,
      toolText: tip,
    });
    add(border, thick, alpha, station(`S0-${l.id}`, l.from, false));
    add(border, thick, alpha, station(`S1-${l.id}`, l.to, true));
    connectors.push({
      from: `S0-${l.id}`,
      to: `S1-${l.id}`,
      color,
      alpha: on ? (v.state === "closed" ? "75" : "100") : "16",
      strength: String(STRENGTH[l.type] * (sel ? 1.45 : 1)),
      dashed: v.state === "stopped" || v.state === "closed" ? "1" : "0",
      dashLen: "5",
      dashGap: "4",
      arrowAtStart: "0",
      arrowAtEnd: "0",
      label: "",
      toolText: tip,
    });
    const word = SHORT[v.state];
    const showBadge = on && (!narrow || sel || v.state !== "full");
    if (!showBadge) return;
    const label = word ? `${l.id} ${word}` : l.id;
    const font = narrow ? 6.6 : 7;
    const w = Math.round(12 + label.length * font);
    // Keep the whole badge inside the map, so a badge near the edge is not cut off.
    const half = ((w / 2 + 3) / Math.max(200, o.width)) * 100;
    const bx = Math.min(100 - half, Math.max(half, (l.from[0] + l.to[0]) / 2));
    add(border, sel ? "2" : "1", "100", {
      id: `B-${l.id}`,
      label,
      x: String(bx),
      y: String((l.from[1] + l.to[1]) / 2),
      shape: "rect",
      width: String(w),
      height: narrow ? "18" : "20",
      radius: String(Math.round(14 + label.length * 3.4)),
      color: sel ? (mode === "dark" ? "#2a2545" : "#ebe6ff") : tile(mode),
      alpha: "100",
      toolText: tip,
    });
  });

  // Wind arrows point downwind from the summit stations of the exposed lifts. Longer is stronger.
  EXPOSED.forEach((i) => {
    const l = LIFTS[i];
    const v = fr.lifts[i];
    if (o.filter !== "all" && l.type !== o.filter) return;
    const theta = (((fr.dir + 180) % 360) * Math.PI) / 180;
    const px = (n: number): [number, number] => [(n * Math.sin(theta) * 100) / Math.max(200, o.width), (n * Math.cos(theta) * 100) / Math.max(160, o.height)];
    const gap = narrow ? 8 : 11;
    let [sx, sy] = px(gap);
    let [ex, ey] = px(gap + (narrow ? 8 : 12) + v.wind * (narrow ? 0.9 : 1.4));
    // A node past the axis limits makes the chart widen its axes and shrink the drawing, so arrows that
    // would leave the map are shortened to stay inside it.
    const room = (p: number, d: number) => (d > 0 ? (99 - p) / d : d < 0 ? (1 - p) / d : Infinity);
    const fit = Math.min(1, room(l.to[0], ex), room(l.to[1], ey));
    if (fit < 1) {
      ex *= fit;
      ey *= fit;
      sx *= fit;
      sy *= fit;
    }
    const status = windStatus(v.cross);
    const color = status === "normal" ? SERIES.wind[mode] : statusHex(status, mode);
    const tip = `<b>Wind at ${l.id} top station</b>{br}${v.wind.toFixed(1)} m/s from ${compass(fr.dir)}{br}Crosswind ${v.cross.toFixed(1)} m/s`;
    const point = (id: string, x: number, y: number) => ({ id, label: "", x: String(x), y: String(y), shape: "circle", radius: "1", color, alpha: "0", toolText: tip });
    add(color, "0", "0", point(`W0-${l.id}`, l.to[0] + sx, l.to[1] + sy));
    add(color, "0", "0", point(`W1-${l.id}`, l.to[0] + ex, l.to[1] + ey));
    connectors.push({ from: `W0-${l.id}`, to: `W1-${l.id}`, color, alpha: "95", strength: narrow ? "0.55" : "0.7", arrowAtStart: "0", arrowAtEnd: "1", dashed: "0", label: "", toolText: tip });
  });

  const dataset = [...groups.values()].map((g, k) => ({
    seriesname: `g${k}`,
    allowDrag: "0",
    showPlotBorder: g.thickness === "0" ? "0" : "1",
    plotBorderColor: g.color,
    plotBorderAlpha: g.alpha,
    plotBorderThickness: g.thickness === "0" ? "1" : g.thickness,
    data: g.data,
  }));

  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      bgAlpha: "0",
      canvasBgAlpha: "0",
      animation: "0",
      viewMode: "1",
      enableLink: "0",
      showFormBtn: "0",
      showRestoreBtn: "0",
      is3D: "0",
      use3DLighting: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "100",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLimits: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      numVDivLines: "0",
      showVDivLines: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderThickness: "1",
      baseFontSize: "12",
      baseFontColor: ink(mode),
      valueFontColor: ink(mode),
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      canvasPadding: "0",
      showCanvasBorder: "0",
    },
    dataset,
    connectors: [{ stdThickness: narrow ? "2" : "3", connector: connectors }],
  };
}

// ---------------------------------------------------------------- streams

const cadence = { refreshInterval: String(TICK_MS / 1000), updateInterval: String(TICK_MS / 1000) };

function streamBase(mode: ChartMode, narrow: boolean, count: number) {
  return {
    ...chartSkin(mode),
    ...DASH_CHART_TEXT,
    ...cadence,
    animation: "0",
    numDisplaySets: String(count),
    showRealTimeValue: "0",
    showLegend: "0",
    labelDisplay: "none",
    showLabels: "1",
    chartLeftMargin: narrow ? "4" : "2",
    chartRightMargin: "6",
    chartTopMargin: "10",
    formatNumberScale: "0",
    thousandSeparatorPosition: "3",
    drawAnchors: "0",
    showToolTip: "1",
  };
}

export interface Point {
  t: number;
  v: number[];
  show: boolean;
  label?: string;
}

const category = (p: Point) => ({ label: p.label ?? clock(p.t), showLabel: p.show ? "1" : "0" });
const feedHead = (p: Point) => `&label=${p.label ?? clock(p.t)}&showLabel=${p.show ? "1" : "0"}`;

export function windSource(points: Point[], mode: ChartMode, narrow: boolean, count = points.length) {
  const warn = toneHex("warn", mode);
  const bad = toneHex("bad", mode);
  return {
    chart: {
      ...streamBase(mode, narrow, count),
      chartBottomMargin: "30",
      yAxisMinValue: "0",
      yAxisMaxValue: "24",
      setAdaptiveYMin: "0",
      numDivLines: "5",
      decimals: "1",
      numberSuffix: " m/s",
      plotToolText: "$seriesName, $label{br}<b>$dataValue</b>",
    },
    categories: [{ category: points.map(category) }],
    dataset: EXPOSED.map((li, k) => ({
      seriesname: liftLabel(li),
      color: WIND_COLORS[mode][k],
      lineThickness: k === 0 ? "2.6" : "1.5",
      data: points.map((p) => ({ value: p.v[k].toFixed(1) })),
    })),
    trendlines: [
      {
        line: [
          { startValue: String(WATCH_WIND), endValue: String(HOLD_WIND), isTrendZone: "1", color: warn, alpha: mode === "dark" ? "12" : "14", displayValue: " " },
          { startValue: String(HOLD_WIND), endValue: "24", isTrendZone: "1", color: bad, alpha: mode === "dark" ? "12" : "11", displayValue: " " },
          { startValue: String(WATCH_WIND), color: warn, alpha: "70", dashed: "1", dashLen: "4", dashGap: "3", thickness: "1", displayValue: "Reduce", valueOnRight: "1" },
          { startValue: String(HOLD_WIND), color: bad, alpha: "75", dashed: "1", dashLen: "4", dashGap: "3", thickness: "1", displayValue: "Hold", valueOnRight: "1" },
        ],
      },
    ],
  };
}

export const windFeed = (p: Point) => `${feedHead(p)}&value=${p.v.map((x) => x.toFixed(1)).join("|")}`;

// ---------------------------------------------------------------- queue heat map

export const HEAT_BANDS = [
  { min: 0, max: 5, label: "Under 5 min" },
  { min: 5, max: 10, label: "5 to 10 min" },
  { min: 10, max: QUEUE_WATCH, label: `10 to ${QUEUE_WATCH} min` },
  { min: QUEUE_WATCH, max: 20, label: `${QUEUE_WATCH} to 20 min` },
  { min: 20, max: 120, label: "Over 20 min" },
];
const HEAT_COLORS: Record<ChartMode, string[]> = {
  dark: ["#1a3a3d", "#1f6d69", "#8a7a1f", "#c4661d", "#ff5d6c"],
  light: ["#d9f0ee", "#9ed6cf", "#f3d774", "#f29d4b", "#e5384c"],
};
export const heatColor = (mode: ChartMode, i: number) => HEAT_COLORS[mode][i];

export function heatSource(fr: Frame, mode: ChartMode, narrow: boolean, selected: number) {
  const hour = Math.floor((((fr.t % DAY) + DAY) % DAY) / 3600);
  return {
    chart: {
      ...quiet(mode),
      showValues: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1.5",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      chartTopMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "2",
      chartBottomMargin: "30",
      labelFontSize: narrow ? "12" : "13",
      showHoverEffect: "1",
      plotFillHoverAlpha: "80",
      xAxisPosition: "top",
    },
    rows: { row: LIFTS.map((l, i) => ({ id: l.id, label: `${i === selected ? "› " : ""}${narrow ? l.id : `${l.id} ${l.name}`}` })) },
    columns: { column: HEAT_HOURS.map((hr) => ({ id: `h${hr}`, label: narrow ? String(hr).padStart(2, "0") : `${String(hr).padStart(2, "0")}:00` })) },
    dataset: [
      {
        data: LIFTS.flatMap((l, i) =>
          HEAT_HOURS.map((hr, c) => {
            const v = fr.heat[i][c];
            const when = hr === hour ? "this hour so far" : `${String(hr).padStart(2, "0")}:00 hour`;
            return {
              rowid: l.id,
              columnid: `h${hr}`,
              value: v === null ? "" : v.toFixed(1),
              toolText: v === null ? `<b>${liftLabel(i)}</b>{br}${hr > hour ? "Still to come" : "Not running"}` : `<b>${liftLabel(i)}</b>{br}Longest wait ${v.toFixed(0)} min, ${when}`,
            };
          }),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "0",
      color: HEAT_BANDS.map((b, i) => ({ code: HEAT_COLORS[mode][i], minValue: String(b.min), maxValue: String(b.max), label: b.label })),
    },
  };
}

// ---------------------------------------------------------------- snow and weather

export const DANGER_COLORS: Record<ChartMode, string[]> = {
  dark: ["#3dd68c", "#f7d046", "#f5a623", "#ff5d6c", "#c2253a"],
  light: ["#1fae6a", "#d4a90a", "#e08e0b", "#e5384c", "#a3162a"],
};

/** The season chart's three series: SNOTEL depth, the Climax depth that checks it, and new snow at Climax. */
export const SEASON_COLORS = {
  depth: SERIES.snow,
  check: { dark: "#d38cff", light: "#9b3fd0" },
  fresh: { dark: "#28d9c5", light: "#0f9f8f" },
} as const;

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The real 2025–26 season, day by day, with a line at the day being replayed. Click a day to replay it. */
export function seasonSource(day: number, mode: ChartMode) {
  const start = Date.parse(`${SEASON_START}T12:00:00Z`);
  const category: object[] = [];
  DEPTH.forEach((_, i) => {
    const d = new Date(start + i * DAY * 1000);
    const first = d.getUTCDate() === 1;
    category.push({ label: first ? MONTH_SHORT[d.getUTCMonth()] : " ", showLabel: first ? "1" : "0" });
    if (i === day) category.push({ vline: "true", lineposition: "0", color: ink(mode), thickness: "2", alpha: "85" });
  });
  const tip = (i: number) => `<b>${dayLabel(i)}</b>{br}${DEPTH[i]} cm at Fremont Pass{br}${DEPTH_CLIMAX[i]} cm at Climax{br}${NEW_SNOW[i]} cm new snow`;
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      chartRightMargin: "8",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      setAdaptiveYMin: "0",
      numDivLines: "3",
      decimals: "0",
      numberSuffix: " cm",
      labelDisplay: "none",
      labelStep: "1",
      plotSpacePercent: "10",
      drawAnchors: "1",
      anchorAlpha: "0",
      anchorBgAlpha: "0",
      anchorRadius: "4",
      lineThickness: "1.6",
      plotFillAlpha: "55",
      showPlotBorder: "0",
    },
    categories: [{ category }],
    dataset: [
      { seriesname: "Snow depth, Fremont Pass", renderAs: "area", color: SEASON_COLORS.depth[mode], data: DEPTH.map((v, i) => ({ value: String(v), toolText: tip(i) })) },
      { seriesname: "New snow, Climax", renderAs: "column", color: SEASON_COLORS.fresh[mode], data: NEW_SNOW.map((v, i) => ({ value: String(v), toolText: tip(i) })) },
      { seriesname: "Snow depth, Climax", renderAs: "line", dashed: "1", dashLen: "4", dashGap: "3", color: SEASON_COLORS.check[mode], data: DEPTH_CLIMAX.map((v, i) => ({ value: String(v), toolText: tip(i) })) },
    ],
  };
}
