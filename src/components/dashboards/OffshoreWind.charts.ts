import { statusHex, toneHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  CATEGORIES,
  clock,
  COLS,
  CTV_HS,
  curve,
  CUT_OUT,
  DAY,
  EXPORT_LIMIT,
  HOUR,
  idOf,
  OSS,
  RATED,
  ROW_NAMES,
  ROWS,
  SHORE_X,
  STATE_LABEL,
  STATE_ORDER,
  STATE_STATUS,
  TURBINES,
  VESSELS,
  type Category,
  type Farm,
  type Job,
  type JobPhase,
  type TState,
} from "@/components/dashboards/OffshoreWind.sim";

type Pair = Record<ChartMode, string>;

export const SERIES: Record<string, Pair> = {
  output: { dark: "#28d9c5", light: "#0b8f82" },
  could: { dark: "#c2c8d6", light: "#4a5066" },
  forecast: { dark: "#b9a8ff", light: "#6d4bff" },
  limit: { dark: "#9098aa", light: "#5a6175" },
  wind: { dark: "#5b8def", light: "#3b6fd8" },
  gust: { dark: "#9fb6ff", light: "#86a2ee" },
  hs: { dark: "#28d9c5", light: "#0b8f82" },
  now: { dark: "#8a6cff", light: "#6d4bff" },
  avg: { dark: "#6a7186", light: "#a3aabb" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#9098aa", light: "#5a6175" },
  grid: { dark: "#262a35", light: "#e7eaf1" },
  string: { dark: "#3a4050", light: "#cfd4df" },
  cable: { dark: "#8a6cff", light: "#6d4bff" },
  surface: { dark: "#14161d", light: "#ffffff" },
  surface2: { dark: "#1b1e27", light: "#f1f3f8" },
  planned: { dark: "#4a5066", light: "#c2c8d6" },
  work: { dark: "#5b8def", light: "#3b6fd8" },
};

export const CATEGORY_COLOR: Record<Category, Pair> = {
  gearbox: { dark: "#ff6b9d", light: "#d9467c" },
  converter: { dark: "#9b6dff", light: "#7a52f0" },
  pitch: { dark: "#5b8def", light: "#3b6fd8" },
  yaw: { dark: "#28d9c5", light: "#0b8f82" },
  wind: { dark: "#6a7186", light: "#a3aabb" },
};

/** Marker shape for each turbine state, so the map never shows state by colour alone. */
export const STATE_SHAPE: Record<TState, { sides: number; angle: number; hollow?: boolean }> = {
  run: { sides: 0, angle: 90 },
  idle: { sides: 0, angle: 90, hollow: true },
  curtail: { sides: 4, angle: 90 },
  derate: { sides: 3, angle: 270 },
  storm: { sides: 3, angle: 90 },
  fault: { sides: 4, angle: 45 },
  maint: { sides: 5, angle: 90 },
};

export const stateColor = (st: TState, mode: ChartMode) => statusHex(STATE_STATUS[st], mode);

const hex = (c: string) => c.replace("#", "");
const num = (v: number, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : "");

/* Farm layout ---------------------------------------------------------------------------------- */

const MAP_BOX = { x0: -3.6, x1: 16.4, y0: -1.3, y1: 9.3 };

/** The farm as a scatter chart in kilometres: one marker per turbine, sized by output and shaped by state. */
export function mapSource(f: Farm, mode: ChartMode, selected: number | null, narrow: boolean) {
  const scale = narrow ? 0.62 : 1;
  const ink = SERIES.ink[mode];
  const surface = SERIES.surface[mode];
  const strings = Array.from({ length: ROWS }, (_, r) => ({
    seriesname: `Row ${ROW_NAMES[r]} string`,
    includeInLegend: "0",
    drawLine: "1",
    color: SERIES.string[mode],
    lineThickness: "1",
    anchorRadius: "0",
    anchorAlpha: "0",
    showHoverEffect: "0",
    data: Array.from({ length: COLS }, (_, c) => {
      const t = TURBINES[r * COLS + c];
      return { x: num(t.x, 2), y: num(t.y, 2), toolText: `Row ${ROW_NAMES[r]} array cable` };
    }),
  }));
  const states = STATE_ORDER.map((st) => {
    const shape = STATE_SHAPE[st];
    const color = stateColor(st, mode);
    return {
      seriesname: STATE_LABEL[st],
      includeInLegend: "0",
      drawLine: "0",
      anchorSides: String(shape.sides),
      anchorStartAngle: String(shape.angle),
      anchorBgColor: color,
      anchorBgAlpha: shape.hollow ? "0" : "100",
      anchorBorderColor: shape.hollow ? color : surface,
      anchorBorderThickness: shape.hollow ? "2" : "1",
      anchorAlpha: "100",
      data: f.turbines
        .map((x, i) => ({ x, i }))
        .filter(({ x }) => x.st === st)
        .map(({ x, i }) => {
          const t = TURBINES[i];
          const r = st === "run" || st === "curtail" || st === "derate" ? 3.2 + 4.6 * Math.min(1, x.p / RATED) : st === "idle" ? 3.4 : 6.2;
          return {
            id: t.id,
            x: num(t.x, 2),
            y: num(t.y, 2),
            anchorRadius: num(r * scale, 1),
            toolText: `<b>${t.id}</b>{br}${STATE_LABEL[st]}{br}${x.p.toFixed(1)} MW at ${x.v.toFixed(1)} m/s`,
          };
        }),
    };
  });
  const pick = selected !== null ? TURBINES[selected] : null;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      xAxisMinValue: String(MAP_BOX.x0),
      xAxisMaxValue: String(MAP_BOX.x1),
      yAxisMinValue: String(MAP_BOX.y0),
      yAxisMaxValue: String(MAP_BOX.y1),
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLabels: "0",
      numDivLines: "4",
      numVDivLines: "9",
      divLineAlpha: mode === "dark" ? "5" : "7",
      vDivLineAlpha: mode === "dark" ? "5" : "7",
      showVerticalDivLines: "1",
      showRegressionLine: "0",
      showZeroPlane: "0",
      chartLeftMargin: "2",
      chartRightMargin: "2",
      chartTopMargin: "2",
      chartBottomMargin: narrow ? "22" : "4",
      canvasPadding: "0",
      showHoverEffect: "1",
      anchorHoverRadius: "9",
      plotToolText: "$label",
    },
    categories: [{ category: [] }],
    dataset: [
      ...strings,
      {
        seriesname: "Export cable",
        includeInLegend: "0",
        drawLine: "1",
        color: SERIES.cable[mode],
        lineThickness: "2.5",
        dashed: "1",
        lineDashLen: "6",
        lineDashGap: "4",
        anchorRadius: "0",
        anchorAlpha: "0",
        data: [
          { x: num(OSS.x, 2), y: num(OSS.y, 2), toolText: "Export cable" },
          { x: num(SHORE_X, 2), y: num(OSS.y, 2), toolText: "Export cable, 38 km to shore" },
        ],
      },
      ...states,
      {
        seriesname: "Offshore substation",
        includeInLegend: "0",
        anchorSides: "6",
        anchorStartAngle: "90",
        anchorRadius: String(Math.round(9 * scale)),
        anchorBgColor: ink,
        anchorBorderColor: surface,
        anchorBorderThickness: "2",
        data: [{ x: num(OSS.x, 2), y: num(OSS.y, 2), toolText: `<b>Offshore substation</b>{br}Export ${Math.round(f.exp)} MW` }],
      },
      ...(pick
        ? [
            {
              seriesname: "Selected",
              includeInLegend: "0",
              anchorRadius: String(Math.round(13 * scale)),
              anchorBgAlpha: "0",
              anchorBorderColor: ink,
              anchorBorderThickness: "2",
              data: [{ id: pick.id, x: num(pick.x, 2), y: num(pick.y, 2), toolText: `<b>${pick.id}</b>, selected` }],
            },
          ]
        : []),
    ],
  };
}

/* Power curve ---------------------------------------------------------------------------------- */

export function curveSource(f: Farm, mode: ChartMode, selected: number | null, narrow: boolean) {
  const ink = SERIES.ink[mode];
  const ref: { x: string; y: string; toolText: string }[] = [];
  for (let v = 0; v <= CUT_OUT; v += 0.5) ref.push({ x: num(v, 1), y: num(curve(v), 2), toolText: `Reference ${curve(v).toFixed(1)} MW at ${v.toFixed(1)} m/s` });
  ref.push({ x: "25.01", y: "0", toolText: "Cut-out at 25 m/s" }, { x: "30", y: "0", toolText: "Stopped above 25 m/s" });
  const states = STATE_ORDER.map((st) => {
    const shape = STATE_SHAPE[st];
    const color = stateColor(st, mode);
    return {
      seriesname: STATE_LABEL[st],
      drawLine: "0",
      anchorSides: String(shape.sides),
      anchorStartAngle: String(shape.angle),
      anchorRadius: narrow ? "3" : "4",
      anchorBgColor: color,
      anchorBgAlpha: shape.hollow ? "0" : "85",
      anchorBorderColor: shape.hollow ? color : SERIES.surface[mode],
      anchorBorderThickness: "1",
      data: f.turbines
        .map((x, i) => ({ x, i }))
        .filter(({ x }) => x.st === st)
        .map(({ x, i }) => {
          const expected = curve(x.v);
          const gap = expected > 0.5 && (st === "run" || st === "idle") ? (100 * (x.p - expected)) / expected : null;
          return {
            id: idOf(i),
            x: num(Math.min(29.6, x.v), 2),
            y: num(x.p, 2),
            toolText: `<b>${idOf(i)}</b>{br}${STATE_LABEL[st]}{br}${x.p.toFixed(1)} MW at ${x.v.toFixed(1)} m/s${gap !== null ? `{br}${gap >= 0 ? "+" : "−"}${Math.abs(gap).toFixed(0)}% against the curve` : ""}`,
          };
        }),
    };
  });
  const pick = selected !== null ? f.turbines[selected] : null;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "30",
      yAxisMinValue: "0",
      yAxisMaxValue: String(RATED + 1),
      numDivLines: "3",
      numVDivLines: "5",
      vDivLineAlpha: mode === "dark" ? "5" : "7",
      showVerticalDivLines: "1",
      xAxisName: "Wind at the rotor, m/s",
      yAxisName: "MW",
      xAxisNameFontSize: "11",
      yAxisNameFontSize: "11",
      showRegressionLine: "0",
      chartTopMargin: "8",
      chartRightMargin: "8",
      chartBottomMargin: "30",
      showHoverEffect: "1",
      decimals: "1",
    },
    categories: [{ category: [0, 5, 10, 15, 20, 25, 30].map((v) => ({ label: String(v), x: String(v), showVerticalLine: "0" })) }],
    dataset: [
      {
        seriesname: "Reference curve",
        drawLine: "1",
        color: ink,
        alpha: "55",
        lineThickness: "1.5",
        dashed: "1",
        anchorRadius: "0",
        anchorAlpha: "0",
        data: ref,
      },
      ...states,
      ...(pick && selected !== null
        ? [
            {
              seriesname: "Selected",
              anchorRadius: "9",
              anchorBgAlpha: "0",
              anchorBorderColor: ink,
              anchorBorderThickness: "2",
              data: [{ id: idOf(selected), x: num(Math.min(29.6, pick.v), 2), y: num(pick.p, 2), toolText: `<b>${idOf(selected)}</b>, selected` }],
            },
          ]
        : []),
    ],
    vTrendlines: { line: [{ startValue: String(CUT_OUT), color: hex(toneHex("bad", mode)), alpha: "70", thickness: "1", dashed: "1", displayValue: " " }] },
  };
}

/* Output against forecast ---------------------------------------------------------------------- */

export interface OutPoint {
  t: number;
  exp: number | null;
  could: number | null;
  fc: number;
  limit: number;
  order: boolean;
}

export function outputSource(points: OutPoint[], now: number, labelEvery: number, mode: ChartMode) {
  const t = SERIES;
  const order = toneHex("warn", mode);
  const nowIndex = points.findIndex((p) => p.t > now);
  const categories = points.flatMap((p, i) => [
    ...(i === nowIndex && nowIndex > 0 ? [{ vline: "true", label: "Now", color: hex(t.ink[mode]), alpha: "45", dashed: "1", thickness: "1", labelPosition: "0.02", labelHAlign: "left" }] : []),
    { label: clock(p.t), showLabel: i % labelEvery === 0 ? "1" : "0" },
  ]);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      yAxisMinValue: "0",
      yAxisMaxValue: String(GAUGE_MAX),
      numDivLines: "3",
      yAxisName: "MW",
      yAxisNameFontSize: "11",
      labelDisplay: "none",
      plotFillAlpha: "22",
      showPlotBorder: "0",
      chartTopMargin: "10",
      chartBottomMargin: "30",
      drawCrossLine: "1",
      crossLineAlpha: "35",
      showVLineLabelBorder: "0",
      vLineLabelBgColor: t.surface[mode],
      formatNumberScale: "0",
      decimals: "0",
      plotToolText: "$label, $seriesName <b>$dataValue MW</b>",
    },
    categories: [{ category: categories }],
    dataset: [
      {
        seriesname: "Output",
        renderAs: "area",
        color: t.output[mode],
        plotBorderColor: t.output[mode],
        showPlotBorder: "1",
        plotBorderThickness: "2",
        data: points.map((p) => (p.exp === null ? {} : { value: num(p.exp, 0) })),
      },
      {
        seriesname: "Could make",
        renderAs: "line",
        color: t.could[mode],
        lineThickness: "1.4",
        alpha: "80",
        data: points.map((p) => (p.could === null ? {} : { value: num(p.could, 0) })),
      },
      {
        seriesname: "Forecast",
        renderAs: "line",
        color: t.forecast[mode],
        dashed: "1",
        lineDashLen: "5",
        lineDashGap: "3",
        lineThickness: "1.8",
        data: points.map((p) => ({ value: num(p.fc, 0) })),
      },
      {
        seriesname: "Export limit",
        renderAs: "line",
        color: t.limit[mode],
        dashed: "1",
        lineDashLen: "2",
        lineDashGap: "3",
        lineThickness: "1.6",
        data: points.map((p) => ({ value: num(p.limit, 0), color: p.order ? order : t.limit[mode] })),
      },
    ],
  };
}

/* Grid export ---------------------------------------------------------------------------------- */

/** Top of the export scale, MW: a little over the farm's capacity. */
const GAUGE_MAX = Math.ceil((EXPORT_LIMIT * 1.15) / 100) * 100;

export function exportGauge(exp: number, limit: number, mode: ChartMode) {
  const t = SERIES;
  const bands =
    limit < EXPORT_LIMIT
      ? [
          { minValue: "0", maxValue: String(limit), code: t.planned[mode], alpha: "100" },
          { minValue: String(limit), maxValue: String(EXPORT_LIMIT), code: toneHex("warn", mode), alpha: "75" },
          { minValue: String(EXPORT_LIMIT), maxValue: String(GAUGE_MAX), code: toneHex("bad", mode), alpha: "75" },
        ]
      : [
          { minValue: "0", maxValue: String(EXPORT_LIMIT), code: t.planned[mode], alpha: "100" },
          { minValue: String(EXPORT_LIMIT), maxValue: String(GAUGE_MAX), code: toneHex("bad", mode), alpha: "75" },
        ];
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      animationDuration: "0.3",
      lowerLimit: "0",
      upperLimit: String(GAUGE_MAX),
      showValue: "0",
      gaugeStartAngle: "200",
      gaugeEndAngle: "-20",
      gaugeInnerRadius: "76%",
      gaugeOuterRadius: "100%",
      majorTMNumber: "5",
      minorTMNumber: "2",
      majorTMColor: t.muted[mode],
      minorTMColor: t.muted[mode],
      majorTMAlpha: "50",
      minorTMAlpha: "30",
      majorTMHeight: "6",
      minorTMHeight: "3",
      tickValueDistance: "4",
      placeTicksInside: "0",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      pivotRadius: "5",
      pivotFillColor: t.ink[mode],
      showPivotBorder: "0",
      chartTopMargin: "6",
      chartBottomMargin: "30",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      formatNumberScale: "0",
      plotToolText: "Export <b>$value MW</b>",
    },
    colorRange: { color: bands },
    dials: { dial: [{ value: num(Math.min(GAUGE_MAX, exp), 0), bgColor: t.ink[mode], borderAlpha: "0", baseWidth: "6", topWidth: "1", radius: "86%" }] },
    trendPoints: {
      point: [{ startValue: String(limit), useMarker: "1", markerColor: hex(limit < EXPORT_LIMIT ? toneHex("warn", mode) : t.ink[mode]), markerBorderColor: hex(t.surface[mode]), markerRadius: "6", displayValue: " ", color: t.ink[mode], thickness: "2", alpha: "90" }],
    },
  };
}

/* Wake losses ---------------------------------------------------------------------------------- */

export function wakeSource(now: number[], avg: number[], avgLabel: string, farmNow: number, front: number, mode: ChartMode) {
  const max = Math.max(10, ...now, ...avg);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(Math.ceil(max / 10) * 10),
      numDivLines: "3",
      numberSuffix: "%",
      decimals: "0",
      showValues: "0",
      plotSpacePercent: "38",
      chartTopMargin: "10",
      chartBottomMargin: "30",
      xAxisName: "Row",
      xAxisNameFontSize: "11",
      plotToolText: "Row $label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category: ROW_NAMES.map((r, i) => ({ label: i === front ? `${r} ▸` : r })) }],
    dataset: [
      { seriesname: "Now", color: SERIES.now[mode], data: now.map((v) => ({ value: num(v, 1) })) },
      { seriesname: avgLabel, color: SERIES.avg[mode], data: avg.map((v) => ({ value: num(v, 1) })) },
    ],
    trendlines: [{ line: [{ startValue: num(farmNow, 1), color: hex(SERIES.ink[mode]), alpha: "45", dashed: "1", thickness: "1", displayValue: " ", toolText: `Farm average now ${farmNow.toFixed(1)}%` }] }],
  };
}

/* Metocean ------------------------------------------------------------------------------------- */

export interface MetPoint {
  t: number;
  wind: number | null;
  gust: number | null;
  hs: number | null;
  fcWind: number | null;
  fcHs: number | null;
}

export function metSource(points: MetPoint[], now: number, labelEvery: number, mode: ChartMode) {
  const t = SERIES;
  const nowIndex = points.findIndex((p) => p.t > now);
  const categories = points.flatMap((p, i) => [
    ...(i === nowIndex && nowIndex > 0 ? [{ vline: "true", label: "Now", color: hex(t.ink[mode]), alpha: "45", dashed: "1", thickness: "1", labelPosition: "0.02", labelHAlign: "left" }] : []),
    { label: clock(p.t), showLabel: i % labelEvery === 0 ? "1" : "0" },
  ]);
  const v = (x: number | null, d = 1) => (x === null ? {} : { value: num(x, d) });
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      pYAxisMinValue: "0",
      pYAxisMaxValue: "40",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "6",
      numDivLines: "3",
      pYAxisName: "Wind, m/s",
      sYAxisName: "Waves, m",
      pYAxisNameFontSize: "11",
      sYAxisNameFontSize: "11",
      pYAxisNameFontColor: t.wind[mode],
      sYAxisNameFontColor: t.hs[mode],
      labelDisplay: "none",
      plotFillAlpha: "20",
      showPlotBorder: "0",
      chartTopMargin: "10",
      chartBottomMargin: "30",
      drawCrossLine: "1",
      crossLineAlpha: "35",
      showVLineLabelBorder: "0",
      vLineLabelBgColor: t.surface[mode],
      decimals: "1",
      sDecimals: "1",
    },
    categories: [{ category: categories }],
    dataset: [
      { seriesname: "Wave height", renderAs: "area", parentYAxis: "S", color: t.hs[mode], plotBorderColor: t.hs[mode], showPlotBorder: "1", plotBorderThickness: "1.5", data: points.map((p) => v(p.hs, 2)) },
      { seriesname: "Waves ahead, hindcast", renderAs: "line", parentYAxis: "S", color: t.hs[mode], dashed: "1", lineDashLen: "4", lineDashGap: "3", lineThickness: "1.5", data: points.map((p) => v(p.fcHs, 2)) },
      { seriesname: "Gusts", renderAs: "line", color: t.gust[mode], lineThickness: "1", alpha: "70", data: points.map((p) => v(p.gust)) },
      { seriesname: "Wind", renderAs: "line", color: t.wind[mode], data: points.map((p) => v(p.wind)) },
      { seriesname: "Wind forecast", renderAs: "line", color: t.wind[mode], dashed: "1", lineDashLen: "4", lineDashGap: "3", lineThickness: "1.6", data: points.map((p) => v(p.fcWind)) },
    ],
    trendlines: [
      {
        line: [
          { startValue: String(CUT_OUT), parentYAxis: "P", color: hex(toneHex("bad", mode)), alpha: "70", dashed: "1", thickness: "1", displayValue: " ", toolText: "Turbine cut-out, 25 m/s" },
          { startValue: String(CTV_HS), parentYAxis: "S", color: hex(toneHex("warn", mode)), alpha: "80", dashed: "1", thickness: "1", displayValue: " ", toolText: `Crew transfer limit, ${CTV_HS} m waves` },
        ],
      },
    ],
  };
}

/* Maintenance and vessels ---------------------------------------------------------------------- */

export const PHASE_LABEL: Record<JobPhase, string> = {
  planned: "Planned",
  risk: "At risk, sea state",
  waiting: "Waiting for sea state",
  transit: "On the way",
  working: "On the turbine",
  done: "Done",
  cancelled: "Cancelled, sea state",
  recalled: "Crew recalled",
};

const PHASE_STATUS: Record<JobPhase, "normal" | "watch" | "critical" | "offline" | "info"> = {
  planned: "offline",
  risk: "watch",
  waiting: "watch",
  transit: "info",
  working: "info",
  done: "normal",
  cancelled: "offline",
  recalled: "watch",
};

export function phaseColor(p: JobPhase, mode: ChartMode): string {
  const s = PHASE_STATUS[p];
  if (s === "info") return SERIES.work[mode];
  if (s === "offline") return p === "cancelled" ? SERIES.avg[mode] : SERIES.planned[mode];
  return statusHex(s, mode);
}

const BASE_UTC = Date.UTC(2026, 11, 16);

function ganttDate(t: number): string {
  const d = new Date(BASE_UTC + Math.round(t / 60) * 60_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00`;
}

export interface GanttRow {
  job: Job;
  phase: JobPhase;
  recalled: number | null;
}

/** Pixel height that fits every row, with room under the last one for the trial watermark. */
export const ganttHeight = (rows: number, narrow: boolean) => 100 + (rows + 1) * (narrow ? 32 : 34);

const PHASE_SHORT: Record<JobPhase, string> = {
  planned: "Planned",
  risk: "At risk",
  waiting: "Waiting",
  transit: "On way",
  working: "Working",
  done: "Done",
  cancelled: "Cancelled",
  recalled: "Recalled",
};

/** Pixels a grid column needs for its longest text, header included, at the Gantt's font size. */
const columnPx = (texts: string[], fontPx: number) => Math.ceil(Math.max(0, ...texts.map((x) => x.length)) * fontPx * 0.6) + 22;

/**
 * `compact` drops the vessel column for laptop widths. On phones the job column keeps only the turbine.
 * The grid is sized to its longest labels at the chart's `width`, so its columns never scroll.
 */
export function ganttSource(rows: GanttRow[], windows: [number, number][], from: number, to: number, now: number, mode: ChartMode, narrow: boolean, compact: boolean, width: number) {
  const t = SERIES;
  const head = t.surface2[mode];
  const ink = t.ink[mode];
  const dim = t.muted[mode];
  const day0 = Math.floor(from / DAY);
  const days: { start: number; end: number; label: string }[] = [];
  for (let d = day0; d * DAY < to; d++) {
    const a = Math.max(from, d * DAY);
    const b = Math.min(to, (d + 1) * DAY);
    const rel = d - Math.floor(now / DAY);
    days.push({ start: a, end: b, label: b - a < 3 * HOUR ? "" : rel === 0 ? "Today" : rel === 1 ? "Tomorrow" : rel === -1 ? "Yesterday" : "" });
  }
  const step = narrow ? 4 * HOUR : 3 * HOUR;
  const hours: { start: number; end: number; label: string }[] = [];
  for (let h = from; h < to; h += step) hours.push({ start: h, end: Math.min(to, h + step), label: narrow ? clock(h).slice(0, 2) : clock(h) });
  const clip = (x: number) => ganttDate(Math.min(to, Math.max(from, x)));
  const tasks: object[] = [];
  for (const [a, b] of windows) {
    if (b <= from || a >= to) continue;
    tasks.push({ processId: "access", start: clip(a), end: clip(b), color: statusHex("normal", mode), alpha: "55", height: "44%", topPadding: "28%", showBorder: "0", toolText: `Crew transfer possible, waves under ${CTV_HS} m{br}${clock(a)} to ${clock(b)}` });
  }
  rows.forEach(({ job, phase, recalled }) => {
    const pid = job.id;
    const name = `${idOf(job.turbine)} ${job.task.toLowerCase()}`;
    const bar = (a: number, b: number, color: string, alpha: string, word: string) => {
      if (b <= from || a >= to || b - a < 60) return;
      tasks.push({ processId: pid, start: clip(a), end: clip(b), color, alpha, height: "52%", topPadding: "24%", showBorder: "0", toolText: `<b>${name}</b>{br}${VESSELS[job.vessel]}{br}${word}, ${clock(a)} to ${clock(b)}` });
    };
    if (job.found !== undefined && job.depart !== undefined) {
      bar(job.found, Math.min(job.depart, now), phaseColor("waiting", mode), "80", "Waiting for sea state");
      if (now < job.depart) bar(Math.max(now, job.found), job.end, t.planned[mode], "70", "Planned once the sea allows");
      if (now >= job.depart) bar(job.depart, Math.min(job.start, now), phaseColor("transit", mode), "55", "On the way");
      if (now >= job.depart && now < job.start) bar(now, job.end, t.planned[mode], "70", "Planned");
      if (now >= job.start) bar(job.start, Math.min(job.end, now), phase === "done" ? phaseColor("done", mode) : phaseColor("working", mode), "90", phase === "done" ? "Done" : "On the turbine");
      if (now >= job.start && now < job.end) bar(now, job.end, t.planned[mode], "70", "Still to do");
      return;
    }
    if (phase === "planned" || phase === "risk") bar(job.start, job.end, phaseColor(phase, mode), phase === "risk" ? "75" : "80", PHASE_LABEL[phase]);
    else if (phase === "cancelled") bar(job.start, job.end, phaseColor("cancelled", mode), "35", "Cancelled, sea state too rough");
    else if (phase === "recalled" && recalled !== null) {
      bar(job.start, recalled, phaseColor("working", mode), "90", "Worked");
      bar(recalled, job.end, phaseColor("recalled", mode), "75", "Crew recalled for the sea state");
    } else if (phase === "working") {
      bar(job.start, now, phaseColor("working", mode), "90", "On the turbine");
      bar(now, job.end, t.planned[mode], "70", "Still to do");
    } else bar(job.start, job.end, phaseColor("done", mode), "80", "Done");
  });
  const processes = [{ id: "access", label: narrow ? "Sea" : "Crew transfer window" }, ...rows.map(({ job }) => ({ id: job.id, label: narrow ? idOf(job.turbine) : `${idOf(job.turbine)} ${job.task.toLowerCase()}` }))];
  const statusWords = rows.map(({ phase }) => (narrow || compact ? PHASE_SHORT[phase] : PHASE_LABEL[phase]));
  const fontPx = narrow ? 10 : 11;
  const gridPx =
    columnPx([narrow ? "Turbine" : "Job", ...processes.map((x) => x.label)], fontPx) +
    columnPx(["Status", "Closed", ...statusWords], fontPx) +
    (compact ? 0 : columnPx(["Vessel", `Under ${CTV_HS} m`, ...rows.map(({ job }) => VESSELS[job.vessel])], fontPx));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn",
      ganttWidthPercent: String(Math.max(40, Math.floor(100 - (gridPx / Math.max(1, width)) * 100))),
      canvasBorderAlpha: "0",
      showTaskLabels: "0",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showPercentLabel: "0",
      taskBarRoundRadius: "3",
      taskBarFillMix: "{light+0}",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: dim,
      categoryBgColor: head,
      ganttLineColor: t.grid[mode],
      ganttLineAlpha: "100",
      gridBorderColor: t.grid[mode],
      gridBorderAlpha: "100",
      gridResizeBarColor: t.grid[mode],
      gridResizeBarThickness: "1",
      gridResizeBarAlpha: "100",
      showAlternateHGridColor: "1",
      alternateHGridColor: mode === "dark" ? "#ffffff" : "#0b0c10",
      alternateHGridAlpha: "3",
      vGridLineAlpha: "8",
      showHoverEffect: "1",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      plotToolText: "$label",
    },
    categories: [
      { bgColor: head, fontColor: ink, fontSize: narrow ? "10" : "11", align: "left", category: days.map((c) => ({ start: ganttDate(c.start), end: ganttDate(c.end), label: c.label, bgColor: head, fontColor: ink })) },
      { bgColor: head, fontColor: dim, fontSize: "10", align: "left", category: hours.map((c) => ({ start: ganttDate(c.start), end: ganttDate(c.end), label: c.label, bgColor: head, fontColor: dim })) },
    ],
    processes: {
      headerText: narrow ? "Turbine" : "Job",
      headerBgColor: head,
      headerFontColor: ink,
      headerFontSize: "11",
      headerAlign: "left",
      headerVAlign: "middle",
      bgColor: t.surface[mode],
      fontColor: ink,
      fontSize: narrow ? "10" : "11",
      align: "left",
      isBold: "0",
      process: processes,
    },
    datatable: {
      headerBgColor: head,
      headerFontColor: ink,
      headerFontSize: "11",
      headerAlign: "left",
      fontColor: dim,
      fontSize: narrow ? "10" : "11",
      align: "left",
      bgColor: t.surface[mode],
      datacolumn: [
        ...(compact
          ? []
          : [
              {
                headerText: "Vessel",
                headerBgColor: head,
                headerFontColor: ink,
                bgColor: t.surface[mode],
                fontColor: dim,
                text: [{ label: `Under ${CTV_HS} m` }, ...rows.map(({ job }) => ({ label: VESSELS[job.vessel] }))].map((c) => ({ ...c, bgColor: t.surface[mode], fontColor: dim })),
              },
            ]),
        {
          headerText: "Status",
          headerBgColor: head,
          headerFontColor: ink,
          bgColor: t.surface[mode],
          fontColor: ink,
          text: [{ label: windows.some(([a, b]) => a <= now && b > now) ? "Open" : "Closed" }, ...rows.map(({ phase }) => ({ label: narrow || compact ? PHASE_SHORT[phase] : PHASE_LABEL[phase] }))].map((c) => ({ ...c, bgColor: t.surface[mode], fontColor: ink })),
        },
      ],
    },
    tasks: { task: tasks },
    trendlines: now > from && now < to ? [{ line: [{ start: ganttDate(now), displayValue: "Now", color: hex(SERIES.now[mode]), thickness: "2", alpha: "90" }] }] : [],
  };
}

/* Alarms by turbine ---------------------------------------------------------------------------- */

export function alarmsSource(rows: { turbine: number; counts: Record<Category, number> }[], mode: ChartMode) {
  // Whole-number ticks: a count axis with 0.5 steps reads oddly.
  const most = Math.max(0, ...rows.map((r) => CATEGORIES.reduce((a, c) => a + r.counts[c.id], 0)));
  const top = most <= 6 ? Math.max(4, most + 1) : Math.ceil((most + 1) / 4) * 4;
  return {
    chart: {
      yAxisMaxValue: String(top),
      numDivLines: String(top <= 7 ? top - 1 : 3),
      adjustDiv: "0",
      yAxisValueDecimals: "0",
      forceYAxisValueDecimals: "1",
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "0",
      showSum: "1",
      sumValueFontColor: SERIES.muted[mode],
      sumValueFontSize: "11",
      decimals: "0",
      yAxisMinValue: "0",
      plotSpacePercent: rows.length < 5 ? "62" : "34",
      dataEmptyMessage: " ",
      chartTopMargin: "4",
      chartRightMargin: "20",
      chartBottomMargin: "30",
      showHoverEffect: "1",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category: rows.map((r) => ({ label: idOf(r.turbine) })) }],
    dataset: CATEGORIES.map((c) => ({
      seriesname: c.label,
      color: CATEGORY_COLOR[c.id][mode],
      data: rows.map((r) => ({ value: r.counts[c.id] ? String(r.counts[c.id]) : "" })),
    })),
  };
}
