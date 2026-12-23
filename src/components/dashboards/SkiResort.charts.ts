import { statusHex, toneHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { compass, EXPOSED, LIFTS, liftLabel, ROSE, SECTORS, WORKS, type LiftType } from "@/components/dashboards/SkiResort.data";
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
  type Mark,
  type MinuteRow,
} from "@/components/dashboards/SkiResort.sim";

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const tile = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const rule = (mode: ChartMode) => (mode === "dark" ? "#353b4a" : "#d5dae4");
const textColor = (mode: ChartMode) => (mode === "dark" ? "#9098aa" : "#5a6175");
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export const SERIES = {
  wind: { dark: "#5b8def", light: "#3f6fd8" },
  speed: { dark: "#b9a8ff", light: "#6d4bff" },
  power: { dark: "#28d9c5", light: "#0f9f8f" },
  guns: { dark: "#5b8def", light: "#3f6fd8" },
  water: { dark: "#28d9c5", light: "#0f9f8f" },
  snow: { dark: "#a5c8ff", light: "#6f97d6" },
  cold: { dark: "#5b8def", light: "#3f6fd8" },
  brand: { dark: "#b9a8ff", light: "#6d4bff" },
} as const;

/** One colour per exposed lift on the wind chart. The summit gondola is drawn in ink, thicker. */
export const WIND_COLORS: Record<ChartMode, string[]> = {
  dark: ["#e8ebf2", "#8a6cff", "#28d9c5", "#5b8def", "#d38cff", "#9aa3b5"],
  light: ["#14161d", "#6d4bff", "#0f9f8f", "#3f6fd8", "#b14fd8", "#7a8194"],
};

export const SECTOR_COLORS: Record<ChartMode, string[]> = {
  dark: ["#5b8def", "#28d9c5", "#9b85f0", "#8a6cff", "#f7d046", "#a5c8ff"],
  light: ["#3f6fd8", "#0f9f8f", "#7d64e8", "#5a38f0", "#b58a05", "#6f97d6"],
};

export const ENERGY_NAMES = ["Gondolas", "Chairlifts", "T-bars", "Snowmaking"];
export const ENERGY_COLORS: Record<ChartMode, string[]> = {
  dark: ["#8a6cff", "#5b8def", "#b9a8ff", "#28d9c5"],
  light: ["#6d4bff", "#3f6fd8", "#9b85f0", "#0f9f8f"],
};

export function stateColor(state: LiftState, mode: ChartMode): string {
  return statusHex(state === "closed" ? "offline" : state === "full" ? "normal" : state === "reduced" ? "watch" : "critical", mode);
}

const SHORT: Record<LiftState, string> = { full: "", reduced: "Reduced", hold: "Hold", stopped: "Stop", closed: "Closed" };

const quiet = (mode: ChartMode) => ({ ...chartSkin(mode), animation: "0", showLegend: "0" });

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
    const font = narrow ? 5.6 : 6.4;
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
      height: narrow ? "16" : "18",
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
      baseFontSize: narrow ? "9" : "11",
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
    ...cadence,
    animation: "0",
    numDisplaySets: String(count),
    showRealTimeValue: "0",
    showLegend: "0",
    labelDisplay: "none",
    showLabels: "1",
    xAxisNameFontSize: "11",
    yAxisNameFontSize: "11",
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
      yAxisName: narrow ? "" : "Crosswind, m/s",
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
          { startValue: String(WATCH_WIND), color: warn, alpha: "70", dashed: "1", dashLen: "4", dashGap: "3", thickness: "1", displayValue: " " },
          { startValue: String(HOLD_WIND), color: bad, alpha: "75", dashed: "1", dashLen: "4", dashGap: "3", thickness: "1", displayValue: " " },
        ],
      },
    ],
  };
}

export const windFeed = (p: Point) => `${feedHead(p)}&value=${p.v.map((x) => x.toFixed(1)).join("|")}`;

export function driveSource(points: Point[], lift: number, mode: ChartMode, narrow: boolean, count = points.length) {
  const l = LIFTS[lift];
  const pFric = 0.35 * 0.000245 * l.cap * (l.altTop - l.altBottom) + (l.type === "gondola" ? 60 : l.type === "chair" ? 25 : 15);
  // Power sits in the lower half and speed in the upper, so the two lines do not sit on top of each other.
  const pMax = Math.ceil(((pFric + 0.000245 * l.cap * (l.altTop - l.altBottom)) * 1.9) / 100) * 100;
  return {
    chart: {
      ...streamBase(mode, narrow, count),
      chartBottomMargin: "30",
      pYAxisMinValue: "0",
      pYAxisMaxValue: String(Math.ceil(l.speed * 1.25)),
      sYAxisMinValue: "0",
      sYAxisMaxValue: String(pMax),
      setAdaptiveYMin: "0",
      setAdaptiveSYMin: "0",
      numDivLines: "4",
      decimals: "1",
      sDecimals: "0",
      numberSuffix: " m/s",
      sNumberSuffix: " kW",
      // No axis names: the ticks carry the units and the key names the lines, so the plot keeps its width in a narrow panel.
      plotToolText: "$seriesName, $label{br}<b>$dataValue</b>",
    },
    categories: [{ category: points.map(category) }],
    dataset: [
      { seriesname: "Rope speed", color: SERIES.speed[mode], lineThickness: "2.4", data: points.map((p) => ({ value: p.v[0].toFixed(2) })) },
      { seriesname: "Drive power", parentYAxis: "S", color: SERIES.power[mode], lineThickness: "1.6", data: points.map((p) => ({ value: p.v[1].toFixed(0) })) },
    ],
  };
}

export const driveFeed = (p: Point) => `${feedHead(p)}&value=${p.v[0].toFixed(2)}|${p.v[1].toFixed(0)}`;

export function energySource(points: Point[], mode: ChartMode, narrow: boolean, count = points.length) {
  return {
    chart: {
      ...streamBase(mode, narrow, count),
      chartBottomMargin: "30",
      yAxisMinValue: "0",
      yAxisMaxValue: "12",
      setAdaptiveYMin: "0",
      numDivLines: "3",
      decimals: "1",
      numberSuffix: " MW",
      yAxisName: narrow ? "" : "MW",
      plotFillAlpha: "85",
      showPlotBorder: "0",
      plotToolText: "$seriesName, $label{br}<b>$dataValue</b>",
    },
    categories: [{ category: points.map(category) }],
    dataset: ENERGY_NAMES.map((name, k) => ({ seriesname: name, color: ENERGY_COLORS[mode][k], data: points.map((p) => ({ value: p.v[k].toFixed(2) })) })),
  };
}

export const energyFeed = (p: Point) => `${feedHead(p)}&value=${p.v.map((x) => x.toFixed(2)).join("|")}`;

// ---------------------------------------------------------------- wind rose

export const ROSE_BANDS = [
  { min: 0, label: "All winds" },
  { min: 8, label: "Over 8 m/s" },
  { min: WATCH_WIND, label: `Over ${WATCH_WIND} m/s` },
];

export const roseColor = (mode: ChartMode, k: number) => [SERIES.wind[mode], SERIES.speed[mode], toneHex("warn", mode)][k];

/** Share of minutes the summit wind blew from each of 16 directions, nested by strength. */
export function roseSource(rows: MinuteRow[], mode: ChartMode, narrow: boolean) {
  const n = Math.max(1, rows.length);
  const counts = ROSE_BANDS.map(() => ROSE.map(() => 0));
  for (const r of rows) {
    const k = Math.round((((r.dir % 360) + 360) % 360) / 22.5) % 16;
    ROSE_BANDS.forEach((b, j) => {
      if (r.U >= b.min) counts[j][k] += 1;
    });
  }
  // Radar categories run anticlockwise from the top, so list the compass that way to keep east on the right.
  const order = ROSE.map((_, k) => (16 - k) % 16);
  const top = Math.max(10, ...counts[0].map((c) => (c / n) * 100));
  const max = top > 60 ? 100 : top > 40 ? 60 : top > 20 ? 40 : 20;
  return {
    chart: {
      ...quiet(mode),
      numberSuffix: "%",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(max),
      numDivLines: "3",
      radarFillColor: mode === "dark" ? "#1b1e27" : "#f6f7fa",
      radarBorderColor: rule(mode),
      radarSpikeColor: rule(mode),
      plotFillAlpha: "28",
      showPlotBorder: "1",
      plotBorderThickness: "1.6",
      plotBorderAlpha: "100",
      drawAnchors: "0",
      labelFontSize: narrow ? "9" : "10",
      chartTopMargin: "4",
      chartBottomMargin: "30",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      plotToolText: "$seriesName from $label{br}<b>$dataValue</b> of the time",
    },
    categories: [{ category: order.map((k) => ({ label: narrow && k % 2 ? " " : ROSE[k] })) }],
    dataset: ROSE_BANDS.map((b, j) => ({
      seriesname: b.label,
      color: roseColor(mode, j),
      plotBorderColor: roseColor(mode, j),
      data: order.map((k) => ({ value: ((counts[j][k] / n) * 100).toFixed(1) })),
    })),
  };
}

// ---------------------------------------------------------------- throughput and maintenance bullets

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
      labelFontSize: narrow ? "9" : "10",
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

// ---------------------------------------------------------------- skier distribution

export function sectorSource(sectors: number[], mode: ChartMode, narrow: boolean) {
  const total = sectors.reduce((a, v) => a + v, 0);
  return {
    chart: {
      ...quiet(mode),
      showLabels: "0",
      showValues: "0",
      showPercentValues: "1",
      decimals: "0",
      pieRadius: narrow ? "78" : "92",
      doughnutRadius: narrow ? "54" : "64",
      startingAngle: "90",
      enableSlicing: "0",
      enableRotation: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      centerLabel: "$label{br}$value skiers",
      defaultCenterLabel: `${(total / 1000).toFixed(1)}k{br}on the mountain`,
      centerLabelFontSize: "13",
      centerLabelColor: ink(mode),
      centerLabelBold: "1",
      plotToolText: "<b>$label</b>{br}$value skiers, $percentValue",
      chartTopMargin: "0",
      chartBottomMargin: "30",
    },
    data: SECTORS.map((name, k) => ({ label: name, value: String(sectors[k]), color: SECTOR_COLORS[mode][k] })),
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

// ---------------------------------------------------------------- snowmaking

export interface Bucket {
  t: number;
  guns: number;
  water: number;
  show: boolean;
  label: string;
}

export function snowmakingSource(buckets: Bucket[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      pYAxisMinValue: "0",
      pYAxisMaxValue: "180",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "2000",
      setAdaptiveYMin: "0",
      setAdaptiveSYMin: "0",
      numDivLines: "3",
      decimals: "0",
      sNumberSuffix: " m³/h",
      pYAxisName: narrow ? "" : "Guns running",
      sYAxisName: narrow ? "" : "Water, m³/h",
      pYAxisNameFontColor: SERIES.guns[mode],
      sYAxisNameFontColor: SERIES.water[mode],
      labelDisplay: "none",
      plotSpacePercent: "28",
      plotToolText: "$seriesName, $label{br}<b>$dataValue</b>",
      chartRightMargin: "4",
      drawAnchors: "0",
      lineThickness: "2.2",
    },
    categories: [{ category: buckets.map((b) => ({ label: b.label, showLabel: b.show ? "1" : "0" })) }],
    dataset: [
      { seriesname: "Guns running", renderAs: "column", color: SERIES.guns[mode], data: buckets.map((b) => ({ value: b.guns.toFixed(0) })) },
      { seriesname: "Water flow", renderAs: "line", parentYAxis: "S", color: SERIES.water[mode], data: buckets.map((b) => ({ value: b.water.toFixed(0) })) },
    ],
  };
}

// ---------------------------------------------------------------- planned works

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Midnight on the replayed season day, as a UTC timestamp the Gantt dates count from. */
const zeroOf = (seasonDay: number) => Date.parse(`${SEASON_START}T00:00:00Z`) + seasonDay * DAY * 1000;

/** FusionCharts Gantt date for a resort time in seconds from midnight today. */
function stamp(zero: number, t: number): string {
  const d = new Date(zero + Math.round(t) * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00`;
}

function dayName(zero: number, day: number): string {
  const d = new Date(zero + day * DAY * 1000);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}`;
}

/** Rows on the planned works Gantt: lifts with a line check today and no planned work come first. */
const extraRows = (marks: Mark[]) => [...new Set(marks.map((m) => m.lift))].filter((li) => !WORKS.some((w) => w.row === liftLabel(li)));

/** Pixel height that fits every Gantt row without a scroll bar. */
export const ganttHeight = (marks: Mark[], narrow: boolean) => 64 + (extraRows(marks).length + WORKS.length) * (narrow ? 32 : 36) + 30;

/** Width of the Gantt's label column in pixels, so labels fit at every panel width. */
const ganttLabelPx = (width: number, narrow: boolean) => (narrow ? 96 : Math.round(Math.min(300, Math.max(230, width * 0.36))));

export function ganttSource(now: number, marks: Mark[], mode: ChartMode, narrow: boolean, width: number, seasonDay: number) {
  const zero = zeroOf(seasonDay);
  const at = (t: number) => stamp(zero, t);
  const header = tile(mode);
  const purple = mode === "dark" ? "#8a6cff" : "#6d4bff";
  const rowLabel = (row: string, detail: string) => (narrow ? row.split(" ")[0] : `${row}, ${detail.charAt(0).toLowerCase()}${detail.slice(1)}`);
  // Lifts with a line check today and no planned work get their own row at the top.
  const extra = extraRows(marks);
  const rows = [...extra.map((li) => rowLabel(liftLabel(li), "line check")), ...WORKS.map((w) => rowLabel(w.row, w.label))];
  const rowOf = (lift: number) => (extra.includes(lift) ? extra.indexOf(lift) : extra.length + WORKS.findIndex((w) => w.row === liftLabel(lift)));
  const labelPx = ganttLabelPx(width, narrow);
  const pane = width - labelPx;
  const tasks = WORKS.map((w, i) => {
    const from = w.from[0] * DAY + w.from[1] * 3600;
    const to = w.to[0] * DAY + w.to[1] * 3600;
    const wide = ((to - from) / (7 * DAY)) * pane > w.label.length * 5.6 + 8;
    return {
      id: `w${i}`,
      processid: `p${extra.length + i}`,
      start: at(from),
      end: at(to),
      label: !narrow && wide ? w.label : "",
      color: purple,
      alpha: to < now ? "45" : "100",
      height: "54%",
      toolText: `<b>${w.row}</b>{br}${w.label}{br}${dayName(zero, w.from[0])} ${clock(from)} to ${dayName(zero, w.to[0])} ${clock(to)}`,
    };
  });
  const markTasks = marks.map((m, i) => ({
    id: `m${i}`,
    processid: `p${rowOf(m.lift)}`,
    start: at(m.t),
    end: at(m.t + 900),
    label: "",
    color: toneHex("warn", mode),
    alpha: "0",
    height: "40%",
    toolText: `<b>${m.label}</b>{br}Today ${clock(m.t)}`,
  }));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "ddds mns",
      // Sized to the label column, which is measured so every row label fits: a fixed share would scroll it.
      ganttWidthPercent: String(Math.floor(100 - (labelPx / width) * 100)),
      ganttPaneDuration: "7",
      ganttPaneDurationUnit: "d",
      canvasBorderAlpha: "0",
      showCanvasBorder: "0",
      gridBorderColor: rule(mode),
      gridBorderAlpha: "100",
      gridResizeBarColor: rule(mode),
      gridResizeBarThickness: "1",
      ganttLineColor: rule(mode),
      ganttLineAlpha: "100",
      vGridLineColor: rule(mode),
      showTaskLabels: narrow ? "0" : "1",
      showTaskNames: narrow ? "0" : "1",
      taskLabelsAlign: "left",
      taskBarRoundRadius: "3",
      taskBarFillMix: "{light+0}",
      taskBarFillRatio: "100",
      showSlackAsFill: "0",
      showShadow: "0",
      plotBorderAlpha: "0",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showPercentLabel: "0",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: textColor(mode),
      taskLabelsFontColor: ink(mode),
      trendlinesBelowTasks: "1",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "4",
      scrollToDate: at(0),
    },
    categories: [
      {
        bgColor: header,
        fontColor: textColor(mode),
        fontSize: "10",
        align: "center",
        category: Array.from({ length: 7 }, (_, d) => ({ start: at(d * DAY), end: at((d + 1) * DAY - 1), label: narrow ? String(new Date(zero + d * DAY * 1000).getUTCDate()) : d === 0 ? "Today" : dayName(zero, d), bgColor: header, fontColor: textColor(mode) })),
      },
    ],
    processes: {
      headerText: "Asset",
      headerBgColor: header,
      headerFontColor: ink(mode),
      headerFontSize: "11",
      headerAlign: "left",
      headerVAlign: "middle",
      bgColor: header,
      fontColor: ink(mode),
      fontSize: narrow ? "10" : "11",
      align: "left",
      process: rows.map((r, i) => ({ id: `p${i}`, label: r, bgColor: header, fontColor: ink(mode) })),
    },
    tasks: { task: [...tasks, ...markTasks] },
    milestones: {
      milestone: marks.map((m, i) => ({
        date: at(m.t),
        taskid: `m${i}`,
        shape: "polygon",
        numSides: "4",
        radius: narrow ? "6" : "7",
        color: toneHex("warn", mode),
        borderColor: surface(mode),
        borderThickness: "1",
        toolText: `<b>${m.label}</b>{br}Today ${clock(m.t)}`,
      })),
    },
    trendlines: [{ line: [{ start: at(now), displayValue: "Now", color: ink(mode), thickness: "1", dashed: "0", alpha: "45" }] }],
  };
}
