import { statusHex, toneHex, type Status } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  clock,
  CRITICAL_RATIO,
  DISTRICTS,
  DRIVERS,
  SAFETY_KINDS,
  stamp,
  UTIL_TARGET,
  WATCH_RATIO,
  ZONES,
  zoneName,
  type DriverRow,
  type Mix,
  type Quarter,
} from "@/components/dashboards/TaxiFleet.sim";

type Pair = Record<ChartMode, string>;
const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
/** Bottom margin that keeps the FusionCharts credit clear of the axis labels. */
const LOGO_ROOM = "32";

export const C: Record<"free" | "pickup" | "trip" | "brk" | "demand" | "forecast" | "waiting" | "pax" | "ev" | "evLow" | "ink" | "muted" | "surface" | "grid" | "box", Pair> = {
  free: { dark: "#5fdcc0", light: "#0e9f90" },
  pickup: { dark: "#5b8def", light: "#3b6fd9" },
  trip: { dark: "#b9a8ff", light: "#6d4bff" },
  brk: { dark: "#7d8497", light: "#9aa1b2" },
  demand: { dark: "#8a6cff", light: "#6d4bff" },
  forecast: { dark: "#e8ebf2", light: "#14161d" },
  waiting: { dark: "#5fdcc0", light: "#0e9f90" },
  pax: { dark: "#b9a8ff", light: "#6d4bff" },
  ev: { dark: "#5fdcc0", light: "#0e9f90" },
  evLow: { dark: "#f5a623", light: "#c77a00" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#9098aa", light: "#5a6175" },
  surface: { dark: "#14161d", light: "#ffffff" },
  grid: { dark: "#262a35", light: "#e6e8ee" },
  box: { dark: "#8a6cff", light: "#6d4bff" },
};

/** Map state codes 0 to 3, in the order of `CAR_KEYS`. */
export const CAR_KEYS = ["free", "pickup", "trip", "brk"] as const;
export const CAR_LABELS = ["Free", "Heading to pickup", "On trip", "On break"];

/* Hex city map ---------------------------------------------------------------------------- */

/** Four calm steps for balanced zones, then the Watch and Critical colours. */
export const ZONE_STEPS: { upTo: number; label: string; status: Status }[] = [
  { upTo: 0.25, label: "Under 0.25", status: "normal" },
  { upTo: 0.5, label: "0.25 to 0.5", status: "normal" },
  { upTo: 1, label: "0.5 to 1", status: "normal" },
  { upTo: WATCH_RATIO, label: `1 to ${WATCH_RATIO}`, status: "normal" },
  { upTo: CRITICAL_RATIO, label: `${WATCH_RATIO} to ${CRITICAL_RATIO}`, status: "watch" },
  { upTo: Infinity, label: `Over ${CRITICAL_RATIO}`, status: "critical" },
];

const RAMP: Record<ChartMode, string[]> = {
  dark: ["#1e222c", "#2a303e", "#3a4357", "#536080", "#f5a623", "#ff5d6c"],
  light: ["#f1f3f7", "#e0e5ed", "#c9d1de", "#a7b3c8", "#f4b13e", "#f06272"],
};

export function zoneStep(r: number): number {
  return ZONE_STEPS.findIndex((s) => r <= s.upTo);
}

export const zoneColor = (r: number, mode: ChartMode) => RAMP[mode][zoneStep(r)];

const SQ3 = Math.sqrt(3);
const XS = ZONES.map((z) => z.x);
const YS = ZONES.map((z) => z.y);
/** City extent in hex units, with half a hex of room on every side. */
const EXTENT = {
  x0: Math.min(...XS) - SQ3 / 2 - 0.4,
  x1: Math.max(...XS) + SQ3 / 2 + 0.4,
  y0: Math.min(...YS) - 1 - 0.4,
  y1: Math.max(...YS) + 1 + 0.4,
};
/** A label spot per district: the zone nearest the district's centre. */
const DISTRICT_SPOTS = DISTRICTS.map((d, di) => {
  const zs = ZONES.filter((z) => z.district === di);
  const cx = zs.reduce((a, z) => a + z.x, 0) / zs.length;
  const cy = zs.reduce((a, z) => a + z.y, 0) / zs.length;
  const spot = zs.reduce((best, z) => ((z.x - cx) ** 2 + (z.y - cy) ** 2 < (best.x - cx) ** 2 + (best.y - cy) ** 2 ? z : best), zs[0]);
  return { name: d.name, x: spot.x, y: spot.y };
});

export interface MapView {
  ratio: ArrayLike<number>;
  /** Live views carry queues and free cars for the tooltips. */
  queue: ArrayLike<number> | null;
  free: ArrayLike<number> | null;
  /** x, y, state and car index per drawn car. */
  cars: Float32Array | null;
  pin: { x: number; y: number; label: string } | null;
  /** What the colour means in this view, for tooltips. */
  note: string;
}

export interface MapSize {
  w: number;
  h: number;
}

const STATUS_WORD: Record<Status, string> = { normal: "Normal", watch: "Watch", critical: "Critical", offline: "Offline" };

/**
 * The hexagon city, drawn with a FusionCharts scatter chart: each zone is a six-sided anchor,
 * cars are small anchors on top. Axis ranges are set so a unit is the same number of pixels both ways.
 */
export function mapSource(view: MapView, selected: number | null, size: MapSize, mode: ChartMode, narrow: boolean) {
  const w = Math.max(200, size.w);
  const h = Math.max(120, size.h);
  const spanX = EXTENT.x1 - EXTENT.x0;
  const spanY = EXTENT.y1 - EXTENT.y0;
  const scale = Math.min(w / spanX, h / spanY);
  const cx = (EXTENT.x0 + EXTENT.x1) / 2;
  const cy = (EXTENT.y0 + EXTENT.y1) / 2;
  const halfX = w / scale / 2;
  const halfY = h / scale / 2;
  const R = scale;
  const ink = C.ink[mode];
  const darkInk = "#14161d";
  const surface = C.surface[mode];
  const carR = Math.max(1.6, Math.min(3.4, R * 0.12));
  const tip = (z: number) => {
    const r = view.ratio[z];
    const st = ZONE_STEPS[zoneStep(r)].status;
    const lines = [`<b>${zoneName(z)}</b>`, DISTRICTS[ZONES[z].district].name, `${view.note} ${r >= 9.95 ? "over 10" : r.toFixed(1)}, ${STATUS_WORD[st]}`];
    if (view.queue && view.free) lines.push(`${view.queue[z]} waiting, ${view.free[z]} free cars`);
    lines.push("Click for details");
    return lines.join("{br}");
  };

  const hexes = ZONES.map((z) => {
    const r = view.ratio[z.i];
    const isSel = selected === z.i;
    return {
      x: z.x.toFixed(3),
      y: z.y.toFixed(3),
      anchorSides: "6",
      anchorStartAngle: "90",
      anchorRadius: (R * (isSel ? 0.97 : 0.95)).toFixed(2),
      anchorBgColor: zoneColor(r, mode),
      anchorBgAlpha: "100",
      anchorBorderColor: isSel ? ink : surface,
      anchorBorderThickness: isSel ? "2.5" : "1",
      anchorAlpha: "100",
      toolText: tip(z.i),
    };
  });

  const icons: object[] = [];
  ZONES.forEach((z) => {
    const st = ZONE_STEPS[zoneStep(view.ratio[z.i])].status;
    if (st === "normal") return;
    icons.push({
      x: z.x.toFixed(3),
      y: z.y.toFixed(3),
      anchorSides: st === "watch" ? "3" : "8",
      anchorStartAngle: st === "watch" ? "90" : "22.5",
      anchorRadius: (R * (st === "watch" ? 0.34 : 0.3)).toFixed(2),
      anchorBgColor: darkInk,
      anchorBorderColor: darkInk,
      anchorBorderThickness: "0",
      toolText: tip(z.i),
    });
  });

  const cars: object[][] = [[], [], [], []];
  if (view.cars) {
    const c = view.cars;
    for (let k = 0; k < c.length; k += 4) {
      const st = c[k + 2];
      const d = DRIVERS[c[k + 3]];
      cars[st].push({ x: c[k].toFixed(2), y: c[k + 1].toFixed(2), toolText: `<b>${d.car}</b>{br}${CAR_LABELS[st]}` });
    }
  }
  const carSet = (st: number) => {
    const color = C[CAR_KEYS[st]][mode];
    const hollow = st === 3;
    return {
      seriesname: CAR_LABELS[st],
      anchorSides: st === 1 ? "3" : st === 2 ? "4" : "0",
      anchorStartAngle: "90",
      anchorRadius: String(st === 2 ? carR * 1.15 : st === 1 ? carR * 1.25 : carR),
      anchorBgColor: hollow ? surface : color,
      anchorBgAlpha: hollow ? "0" : "100",
      anchorBorderColor: hollow ? color : surface,
      anchorBorderThickness: hollow ? "1.2" : "0.6",
      data: cars[st],
    };
  };

  const pin = view.pin
    ? [
        {
          seriesname: "Pinned driver",
          anchorSides: "4",
          anchorStartAngle: "90",
          anchorRadius: String(Math.max(6, R * 0.5)),
          anchorBgColor: statusHex("critical", mode),
          anchorBorderColor: mode === "dark" ? "#ffffff" : darkInk,
          anchorBorderThickness: "2",
          showValues: "1",
          valueFontColor: ink,
          valueFontBold: "1",
          valueBgColor: surface,
          valueBgAlpha: "85",
          data: [{ x: view.pin.x.toFixed(2), y: view.pin.y.toFixed(2), displayValue: view.pin.label, toolText: `<b>${view.pin.label}</b>{br}Pinned until the driver is safe` }],
        },
      ]
    : [];

  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      bgColor: surface,
      canvasBgColor: surface,
      xAxisMinValue: (cx - halfX).toFixed(3),
      xAxisMaxValue: (cx + halfX).toFixed(3),
      yAxisMinValue: (cy - halfY).toFixed(3),
      yAxisMaxValue: (cy + halfY).toFixed(3),
      adjustDiv: "0",
      adjustVDiv: "0",
      numDivLines: "0",
      numVDivLines: "0",
      divLineAlpha: "0",
      vDivLineAlpha: "0",
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLabels: "0",
      showLimits: "0",
      showVLimits: "0",
      showDivLineValues: "0",
      showVDivLineValues: "0",
      showZeroPlane: "0",
      showVZeroPlane: "0",
      showRegressionLine: "0",
      showAlternateHGridColor: "0",
      showAlternateVGridColor: "0",
      drawCrossLine: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      canvasLeftPadding: "0",
      canvasRightPadding: "0",
      canvasTopPadding: "0",
      canvasBottomPadding: "0",
      canvasPadding: "0",
      xAxisName: "",
      yAxisName: "",
      plotHoverEffect: "0",
      anchorHoverEffect: "0",
      showHoverEffect: "0",
      drawLines: "0",
      valueFontSize: narrow ? "10" : "11",
      baseFont: FONT,
    },
    categories: [{ category: [] }],
    dataset: [
      { seriesname: "Zones", data: hexes },
      { seriesname: "Status", data: icons },
      {
        seriesname: "Districts",
        anchorAlpha: "0",
        anchorBgAlpha: "0",
        anchorRadius: "1",
        showValues: narrow ? "0" : "1",
        valuePosition: "below",
        valueFontColor: C.muted[mode],
        valueFontSize: "11",
        valueBgColor: surface,
        valueBgAlpha: "70",
        data: DISTRICT_SPOTS.map((d) => ({ x: d.x.toFixed(3), y: (d.y + 0.3).toFixed(3), displayValue: d.name, toolText: d.name })),
      },
      carSet(0),
      carSet(1),
      carSet(2),
      carSet(3),
      ...pin,
    ],
  };
}

/* Driver state mix: real-time stacked area ------------------------------------------------- */

export interface MixPoint {
  label: string;
  mix: Mix;
}

export function mixSource(points: MixPoint[], window: number, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      numDisplaySets: String(window),
      showRealTimeValue: "0",
      showLegend: "0",
      labelDisplay: "none",
      labelStep: String(Math.max(1, Math.round(window / (narrow ? 3 : 6)))),
      numDivLines: "3",
      yAxisMinValue: "0",
      yAxisName: narrow ? "" : "Cars",
      yAxisNameFontSize: "11",
      plotFillAlpha: "88",
      showPlotBorder: "0",
      chartTopMargin: "10",
      chartBottomMargin: LOGO_ROOM,
      formatNumberScale: "0",
      thousandSeparatorPosition: "3",
      drawAnchors: "0",
      refreshInterval: "5",
      updateInterval: "5",
      plotToolText: "<b>$seriesName</b>{br}$label: $dataValue cars",
    },
    categories: [{ category: points.map((p) => ({ label: p.label })) }],
    dataset: CAR_KEYS.map((key, i) => ({
      seriesname: CAR_LABELS[i],
      color: C[key][mode],
      data: points.map((p) => ({ value: String(Math.round(p.mix[i])) })),
    })),
  };
}

export function mixFeed(p: MixPoint): string {
  return `&label=${p.label}&value=${p.mix.map((v) => Math.round(v)).join("|")}`;
}

/* Utilization gauge ------------------------------------------------------------------------ */

export function gaugeSource(value: number, mode: ChartMode) {
  const soft = (tone: "ok" | "warn" | "bad") => toneHex(tone, mode);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      lowerLimit: "0",
      upperLimit: "100",
      numberSuffix: "%",
      showValue: "1",
      valueFontSize: "22",
      valueFontColor: C.ink[mode],
      valueBelowPivot: "1",
      gaugeFillMix: "{color}",
      gaugeFillRatio: "",
      gaugeOuterRadius: "",
      gaugeInnerRadius: "72%",
      gaugeStartAngle: "180",
      gaugeEndAngle: "0",
      showGaugeBorder: "0",
      majorTMNumber: "6",
      minorTMNumber: "1",
      majorTMColor: C.muted[mode],
      majorTMHeight: "6",
      minorTMHeight: "3",
      tickValueDistance: "8",
      tickValueStep: "1",
      pivotRadius: "6",
      pivotFillColor: C.ink[mode],
      pivotFillMix: "{color}",
      pivotBorderAlpha: "0",
      chartTopMargin: "6",
      chartBottomMargin: LOGO_ROOM,
      showToolTip: "1",
      plotToolText: "Utilization $dataValue",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "35", code: soft("warn"), alpha: "55", label: "Idle" },
        { minValue: "35", maxValue: "70", code: soft("ok"), alpha: "55", label: "Healthy" },
        { minValue: "70", maxValue: "85", code: soft("warn"), alpha: "55", label: "Stretched" },
        { minValue: "85", maxValue: "100", code: soft("bad"), alpha: "55", label: "Overloaded" },
      ],
    },
    dials: { dial: [{ value: value.toFixed(1), bgColor: C.ink[mode], borderAlpha: "0", baseWidth: "5", topWidth: "1", radius: "88%" }] },
    trendPoints: {
      point: [
        { startValue: String(UTIL_TARGET), displayValue: " ", color: C.ink[mode], useMarker: "1", markerColor: C.ink[mode], markerBorderColor: C.surface[mode], markerRadius: "5", thickness: "2", alpha: "100" },
      ],
    },
  };
}

/* Pickup ETA by district: box and whisker -------------------------------------------------- */

export function etaSource(lists: number[][], mode: ChartMode, narrow: boolean, compact: boolean) {
  const color = C.box[mode];
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisName: narrow ? "" : "Pickup ETA, min",
      yAxisNameFontSize: "11",
      yAxisMinValue: "0",
      numberSuffix: " min",
      decimals: "1",
      showMean: "0",
      showSD: "0",
      showMD: "0",
      showQD: "0",
      showAllOutliers: "1",
      outlierIconShape: "circle",
      outlierIconRadius: "2.5",
      outlierIconColor: C.muted[mode],
      outlierIconAlpha: "70",
      upperBoxColor: color,
      lowerBoxColor: color,
      upperBoxAlpha: "70",
      lowerBoxAlpha: "45",
      upperWhiskerColor: C.muted[mode],
      lowerWhiskerColor: C.muted[mode],
      upperWhiskerThickness: "1.5",
      lowerWhiskerThickness: "1.5",
      medianColor: C.ink[mode],
      medianThickness: "2",
      plotSpacePercent: narrow ? "30" : "45",
      // Every district on screen: FusionCharts would otherwise scroll the plot once boxes get narrow.
      numVisiblePlot: String(DISTRICTS.length),
      labelDisplay: compact && !narrow ? "rotate" : "auto",
      slantLabel: "1",
      chartBottomMargin: LOGO_ROOM,
      chartTopMargin: "10",
      numDivLines: "4",
      showValues: "0",
      plotToolText: "<b>$label</b>{br}Median $median{br}Middle half $Q1 to $Q3{br}Range $minDataValue to $maxDataValue",
    },
    categories: [{ category: DISTRICTS.map((d) => ({ label: narrow ? d.code : d.name, toolText: d.name })) }],
    dataset: [
      {
        seriesname: "Pickup ETA",
        data: lists.map((l) => ({ value: (l.length >= 3 ? l : [...l, 4, 4.4, 4.8].slice(0, Math.max(3, l.length))).join(",") })),
      },
    ],
  };
}

/* Demand against forecast: FusionTime ------------------------------------------------------ */

export const DEMAND_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Requests", type: "number" },
  { name: "Forecast", type: "number" },
];

/** Rows for FusionTime: actual requests per 15 minutes so far, forecast to the end of the next two hours. */
export function demandRows(quarters: Quarter[], current: { t: number; requests: number }, forecastAhead: { t: number; forecast: number }[], from: number): (string | number | null)[][] {
  const rows: (string | number | null)[][] = [];
  for (const q of quarters) if (q.t >= from) rows.push([stamp(q.t), q.requests, Math.round(q.forecast)]);
  forecastAhead.forEach((f, i) => rows.push([stamp(f.t), i === 0 ? Math.round(current.requests) : null, Math.round(f.forecast)]));
  return rows;
}

export function demandSource(table: unknown, window: { from: number; to: number }, mode: ChartMode, narrow: boolean) {
  const text = { "font-family": FONT, fill: C.muted[mode], "font-size": 11 };
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: `${C.demand[mode]},${C.forecast[mode]}`,
      animation: 0,
      multiCanvasTooltip: 1,
      style: {
        background: { fill: C.surface[mode] },
        canvas: { fill: C.surface[mode], stroke: C.grid[mode], "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    navigator: { enabled: 0 },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" } },
    tooltip: {
      outputTimeFormat: { minute: "%H:%M", hour: "%H:%M", day: "%a %H:%M" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: "1px solid #353b4a", "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: "#e8ebf2" },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: [
      {
        plot: [
          { value: "Requests", type: "column", style: { column: { opacity: 0.9 } } },
          { value: "Forecast", type: "line", connectnulldata: true, style: { line: { "stroke-width": 1.8, "stroke-dasharray": "5 4" }, anchor: { "stroke-width": 0, r: 0, opacity: 0 } } },
        ],
        title: narrow ? "" : "Requests per 15 min",
        min: 0,
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Time",
      timemarker: [],
      initialInterval: { from: stamp(window.from), to: stamp(window.to) },
      binning: { year: [], month: [], day: [], hour: [], minute: [15], second: [], millisecond: [] },
      style: { "tick-text": text },
    },
  };
}

/* Driver quality: bubble chart ------------------------------------------------------------- */

export function safetyStatus(score: number): Status {
  return score < 70 ? "critical" : score < 82 ? "watch" : "normal";
}

export const SAFETY_BANDS: { label: string; status: Status }[] = [
  { label: "Safety score 82 and over", status: "normal" },
  { label: "70 to 81", status: "watch" },
  { label: "Under 70", status: "critical" },
];

export function qualitySource(rows: DriverRow[], selected: number | null, mode: ChartMode, narrow: boolean) {
  const minX = Math.max(60, Math.floor(Math.min(80, ...rows.map((r) => r.accept)) / 5) * 5);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      xAxisName: narrow ? "" : "Acceptance rate",
      yAxisName: narrow ? "" : "Rating today",
      xAxisNameFontSize: "11",
      yAxisNameFontSize: "11",
      xAxisMinValue: String(minX - 1),
      xAxisMaxValue: "101",
      yAxisMinValue: "4.3",
      yAxisMaxValue: "5.1",
      adjustDiv: "0",
      numDivLines: "7",
      xNumberSuffix: "%",
      yNumberSuffix: "",
      decimals: "2",
      forceYAxisValueDecimals: "1",
      yAxisValueDecimals: "1",
      plotFillAlpha: "62",
      showPlotBorder: "1",
      plotBorderThickness: "1",
      plotBorderAlpha: "100",
      bubbleScale: narrow ? "0.3" : "0.38",
      minBubbleSize: "3",
      showVDivLines: "0",
      drawCrossLine: "0",
      chartTopMargin: "10",
      chartRightMargin: "12",
      chartBottomMargin: LOGO_ROOM,
    },
    categories: [
      {
        verticalLineColor: C.grid[mode],
        verticalLineThickness: "1",
        category: Array.from({ length: (100 - minX) / 5 + 1 }, (_, i) => ({ label: `${minX + i * 5}%`, x: String(minX + i * 5), showVerticalLine: "0" })),
      },
    ],
    dataset: [
      {
        seriesname: "Drivers",
        data: rows.map((r) => {
          const st = safetyStatus(r.safetyScore);
          const color = st === "normal" ? C.free[mode] : statusHex(st, mode);
          const isSel = selected === r.car;
          return {
            x: r.accept.toFixed(1),
            y: Math.max(4.35, r.rating).toFixed(2),
            z: String(Math.max(1, r.trips)),
            color,
            borderColor: isSel ? C.ink[mode] : color,
            borderThickness: isSel ? "2.5" : "1",
            alpha: isSel ? "95" : "62",
            toolText: `<b>${DRIVERS[r.car].name}, ${DRIVERS[r.car].car}</b>{br}${r.trips} trips today{br}Acceptance ${r.accept.toFixed(0)}%{br}Rating ${r.rating.toFixed(2)}{br}Safety score ${r.safetyScore}, ${STATUS_WORD[st]}{br}Click for the shift card`,
          };
        }),
      },
    ],
    trendlines: [{ line: [{ startValue: "4.7", color: C.muted[mode], dashed: "1", alpha: "60", thickness: "1", displayValue: narrow ? " " : "Coaching below 4.7", valueOnRight: "1" }] }],
  };
}

/* Safety telematics: heat map -------------------------------------------------------------- */

const HEAT: Record<ChartMode, string[]> = {
  dark: ["#1d2030", "#3a2f63", "#6a3f8f", "#b04a8c", "#ff6b9d"],
  light: ["#f3f1fb", "#d9d0f6", "#b39ded", "#d26fa6", "#c2185b"],
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function heatSource(grid: Float32Array, kind: number, nowCell: number, mode: ChartMode, narrow: boolean) {
  const max = Math.max(...Array.from(grid));
  const steps = HEAT[mode];
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "0",
      decimals: "2",
      showPlotBorder: "1",
      plotBorderThickness: "1.5",
      plotBorderColor: C.surface[mode],
      plotBorderAlpha: "100",
      mapByPercent: "0",
      xAxisPosition: "top",
      chartTopMargin: "0",
      chartBottomMargin: LOGO_ROOM,
      chartLeftMargin: "0",
      chartRightMargin: "0",
      labelFontSize: "10",
      valueFontColor: C.ink[mode],
      valueFontSize: "10",
      valueFontBold: "1",
      plotToolText: `<b>$rowLabel, $columnLabel</b>{br}${SAFETY_KINDS[kind]}: $dataValue per 100 km{br}Four-week average, today blended in`,
    },
    rows: { row: WEEKDAYS.map((label, i) => ({ id: `d${i}`, label })) },
    columns: { column: Array.from({ length: 24 }, (_, h) => ({ id: `h${h}`, label: h % (narrow ? 3 : 1) === 0 ? String(h).padStart(2, "0") : " " })) },
    dataset: [
      {
        data: Array.from(grid).map((v, c) => ({
          rowid: `d${Math.floor(c / 24)}`,
          columnid: `h${c % 24}`,
          value: v.toFixed(2),
          ...(c === nowCell ? { showValue: "1", displayValue: "Now" } : {}),
        })),
      },
    ],
    colorRange: {
      gradient: "1",
      minValue: "0",
      code: steps[0],
      // The last stop sits a little above the largest value, so no cell falls outside the range.
      color: steps.slice(1).map((code, i) => ({ code, maxValue: ((max * 1.02 * (i + 1)) / (steps.length - 1) + 0.001).toFixed(3) })),
    },
  };
}

/* Corporate accounts: bullet graphs -------------------------------------------------------- */

/* EV fleet: histogram and cylinder ----------------------------------------------------------- */

export function evSource(bins: number[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "0",
      yAxisName: narrow ? "" : "EVs",
      xAxisName: narrow ? "" : "Battery charge",
      xAxisNameFontSize: "11",
      yAxisNameFontSize: "11",
      plotSpacePercent: "18",
      numDivLines: "3",
      labelDisplay: "auto",
      chartTopMargin: "10",
      chartBottomMargin: LOGO_ROOM,
      plotToolText: "<b>$label charged</b>{br}$dataValue EVs",
    },
    data: bins.map((v, i) => ({
      label: narrow ? (i % 2 === 0 ? `${i * 10}` : "") : `${i * 10}%`,
      value: String(v),
      color: i < 2 ? C.evLow[mode] : C.ev[mode],
      toolText: `<b>${i * 10}% to ${i * 10 + 10}% charged</b>{br}${v} EVs${i < 2 ? "{br}Due to charge" : ""}`,
    })),
  };
}

/* Airport rank: multi-axis line ------------------------------------------------------------ */

export function airportSource(quarters: Quarter[], current: { t: number; waiting: number; pax: number } | null, mode: ChartMode, narrow: boolean) {
  const pts = [...quarters.map((q) => ({ t: q.t, waiting: q.waiting, pax: q.pax })), ...(current ? [current] : [])];
  const label = (t: number) => clock(t);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      labelDisplay: "none",
      labelStep: String(narrow ? 8 : 4),
      showValues: "0",
      lineThickness: "2",
      drawAnchors: "0",
      chartTopMargin: "10",
      chartBottomMargin: LOGO_ROOM,
      divLineAlpha: "8",
      allowSelection: "0",
      checkBoxColor: C.muted[mode],
    },
    categories: [{ category: pts.map((p) => ({ label: label(p.t) })) }],
    axis: [
      {
        title: narrow ? "" : "Taxis waiting",
        titlePos: "left",
        color: C.waiting[mode],
        titleFontColor: C.waiting[mode],
        axisLineThickness: "1",
        numDivLines: "4",
        tickWidth: "4",
        divLineDashed: "0",
        dataset: [{ seriesname: "Taxis waiting", lineThickness: "2", color: C.waiting[mode], data: pts.map((p) => ({ value: String(p.waiting), toolText: `<b>${label(p.t)}</b>{br}${p.waiting} taxis waiting` })) }],
      },
      {
        title: narrow ? "" : "Arriving passengers",
        axisOnLeft: "0",
        color: C.pax[mode],
        titleFontColor: C.pax[mode],
        axisLineThickness: "1",
        numDivLines: "4",
        tickWidth: "4",
        formatNumberScale: "1",
        numberScaleValue: "1000",
        numberScaleUnit: "k",
        dataset: [{ seriesname: "Arriving passengers per 15 min", lineThickness: "2", color: C.pax[mode], data: pts.map((p) => ({ value: String(Math.round(p.pax)), toolText: `<b>${label(p.t)}</b>{br}${Math.round(p.pax).toLocaleString("en-US")} passengers in 15 min` })) }],
      },
    ],
  };
}
