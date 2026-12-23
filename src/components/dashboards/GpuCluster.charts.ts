import { DASH_CHART_TEXT, statusHex, toneHex, type TimeRange } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  CAUSES,
  CDU_WATCH,
  clock,
  CONTRACT_MW,
  coolingAt,
  DAY,
  ETT_TARGET,
  FABRIC_COLS,
  FABRIC_ROWS,
  HOUR,
  INLET_CRITICAL,
  INLET_WATCH,
  jobAt,
  MIN,
  POSITIONS,
  powerAt,
  powerMean,
  rackName,
  ROW_LETTERS,
  ROWS,
  SEC,
  stamp,
  WATCH_MW,
  type Interruption,
  type RackCell,
  type Sim,
  type Switch,
} from "@/components/dashboards/GpuCluster.sim";

export type HallView = "power" | "temp" | "errors";
export type FabricView = "congestion" | "errors";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const surface = (m: ChartMode) => (m === "dark" ? "#14161d" : "#ffffff");
const ink = (m: ChartMode) => (m === "dark" ? "#e8ebf2" : "#14161d");
const muted = (m: ChartMode) => (m === "dark" ? "#9098aa" : "#5a6175");
const grid = (m: ChartMode) => (m === "dark" ? "#262a35" : "#e7eaf1");

export const SERIES = {
  it: { dark: "#8a6cff", light: "#6d4bff" },
  facility: { dark: "#5fdcc0", light: "#0f8f7c" },
  swing: { dark: "#5b8def", light: "#3d6fd8" },
  supply: { dark: "#5b8def", light: "#3d6fd8" },
  ret: { dark: "#ff6b9d", light: "#d63d78" },
  step: { dark: "#8a6cff", light: "#6d4bff" },
  tokens: { dark: "#5fdcc0", light: "#0f8f7c" },
  mwh: { dark: "#5b8def", light: "#3d6fd8" },
  live: { dark: "#8a6cff", light: "#6d4bff" },
  tons: { dark: "#ff6b9d", light: "#d63d78" },
  checkpoint: { dark: "#5fdcc0", light: "#0f8f7c" },
} as const;

export interface Band {
  label: string;
  min: number;
  max: number;
  dark: string;
  light: string;
}

export const HALL_BANDS: Record<HallView, Band[]> = {
  power: [
    { label: "Under 10 kW", min: 0, max: 10, dark: "#1c212c", light: "#eef1f6" },
    { label: "10 to 40", min: 10, max: 40, dark: "#1f3f52", light: "#d3e9ef" },
    { label: "40 to 62", min: 40, max: 62, dark: "#1f6670", light: "#9fd6cc" },
    { label: "62 to 66", min: 62, max: 66, dark: "#239082", light: "#5cbcaa" },
    { label: "66 to 70", min: 66, max: 70, dark: "#3bbfa2", light: "#249a85" },
    { label: "70 kW or more", min: 70, max: 200, dark: "#8ef0d6", light: "#0b6455" },
  ],
  temp: [
    { label: "Under 24 °C", min: 0, max: 24, dark: "#1d3352", light: "#d9e6f7" },
    { label: "24 to 27", min: 24, max: 27, dark: "#244f73", light: "#b3d2ea" },
    { label: "27 to 30", min: 27, max: 30, dark: "#2a7192", light: "#7fb3d3" },
    { label: "30 to 32", min: 30, max: INLET_WATCH, dark: "#3a97a8", light: "#4a93ad" },
    { label: "Watch, over 32 °C", min: INLET_WATCH, max: INLET_CRITICAL, dark: "#f5a623", light: "#e08e0b" },
    { label: "Critical, over 35 °C", min: INLET_CRITICAL, max: 99, dark: "#ff5d6c", light: "#e5384c" },
  ],
  errors: [
    { label: "No errors", min: 0, max: 0.5, dark: "#1c212c", light: "#eef1f6" },
    { label: "Corrected errors", min: 0.5, max: 1.5, dark: "#34497a", light: "#bcc8ee" },
    { label: "50 corrected or more", min: 1.5, max: 2.5, dark: "#7a5ce6", light: "#8068e8" },
    { label: "Uncorrected or reset", min: 2.5, max: 9, dark: "#ff5d6c", light: "#e5384c" },
  ],
};

export const FABRIC_BANDS: Record<FabricView, Band[]> = {
  congestion: [
    { label: "Under 40%", min: 0, max: 40, dark: "#1d3352", light: "#d9e6f7" },
    { label: "40 to 70%", min: 40, max: 70, dark: "#2d6b8f", light: "#8fbfe0" },
    { label: "70 to 90%", min: 70, max: 90, dark: "#6b8cf0", light: "#4c74d9" },
    { label: "Watch, 90% or more", min: 90, max: 101, dark: "#f5a623", light: "#e08e0b" },
  ],
  errors: [
    { label: "No errors", min: 0, max: 0.5, dark: "#1c212c", light: "#eef1f6" },
    { label: "1 to 9", min: 0.5, max: 9.5, dark: "#34497a", light: "#bcc8ee" },
    { label: "10 to 49", min: 9.5, max: 49.5, dark: "#7a5ce6", light: "#8068e8" },
    { label: "50 or more", min: 49.5, max: 1e6, dark: "#ff6b9d", light: "#d63d78" },
  ],
};

export const bandColor = (b: Band, mode: ChartMode) => (mode === "dark" ? b.dark : b.light);

const colorRange = (bands: Band[], mode: ChartMode) => ({
  gradient: "0",
  minValue: "0",
  color: bands.map((b) => ({ code: bandColor(b, mode), minValue: String(b.min), maxValue: String(b.max), label: b.label })),
});

const heatBase = (mode: ChartMode, narrow: boolean) => ({
  ...chartSkin(mode),
  ...DASH_CHART_TEXT,
  animation: "0",
  showLegend: "0",
  showPlotBorder: "1",
  plotBorderColor: surface(mode),
  plotBorderThickness: narrow ? "1" : "2",
  plotBorderAlpha: "100",
  plotFillAlpha: "100",
  plotFillHoverAlpha: "80",
  showHoverEffect: "1",
  chartTopMargin: "2",
  chartLeftMargin: "0",
  chartRightMargin: "2",
  chartBottomMargin: "2",
  labelFontSize: narrow ? "12" : "13",
  valueFontSize: narrow ? "12" : "13",
  valueFontBold: "1",
  valueFontColor: ink(mode),
});

/* Data hall floor ------------------------------------------------------------------------- */

export interface HallInput {
  racks: RackCell[];
  corrected: number[];
  fatal: number[];
  selected: number;
}

function hallValue(view: HallView, h: HallInput, r: number): number {
  if (view === "power") return h.racks[r].kw;
  if (view === "temp") return h.racks[r].inlet;
  return h.fatal[r] > 0 ? 3 : h.corrected[r] >= 50 ? 2 : h.corrected[r] > 0 ? 1 : 0;
}

/** Every rack in its row position. A mark on a cell flags a rack past its alert line, so status never rests on colour alone. */
export function hallSource(view: HallView, h: HallInput, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...heatBase(mode, narrow),
      chartBottomMargin: "30",
      showValues: "1",
    },
    rows: { row: Array.from({ length: ROWS }, (_, i) => ({ id: `r${i}`, label: ROW_LETTERS[i] })) },
    columns: { column: Array.from({ length: POSITIONS }, (_, i) => ({ id: `c${i}`, label: narrow && i % 2 === 1 ? " " : String(i + 1) })) },
    dataset: [
      {
        data: h.racks.map((rack, r) => {
          const value = hallValue(view, h, r);
          const alert = view === "temp" ? rack.inlet > INLET_WATCH : view === "errors" ? h.fatal[r] > 0 : false;
          const mark = r === h.selected ? (alert ? "◆!" : "◆") : alert ? "!" : "";
          return {
            rowid: `r${Math.floor(r / POSITIONS)}`,
            columnid: `c${r % POSITIONS}`,
            value: value.toFixed(2),
            displayValue: mark || " ",
            showValue: mark ? "1" : "0",
            toolText: `<b>Rack ${rackName(r)}</b>{br}Power ${rack.kw.toFixed(1)} kW{br}Inlet ${rack.inlet.toFixed(1)} °C{br}GPU errors, 24 h: ${h.corrected[r]} corrected, ${h.fatal[r]} uncorrected or reset{br}Click for nodes and GPUs`,
          };
        }),
      },
    ],
    colorRange: colorRange(HALL_BANDS[view], mode),
  };
}

/* Training job progress (FusionTime) ------------------------------------------------------- */

export const JOB_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M:%S" },
  { name: "Step time", type: "number" },
  { name: "Throughput", type: "number" },
];

export type JobRowOut = [string, number | null, number | null];

export function jobRows(sim: Pick<Sim, "events">, from: number, to: number, res: number): JobRowOut[] {
  const out: JobRowOut[] = [];
  for (let b = Math.floor(from / res) * res + res; b <= to; b += res) {
    const r = jobAt(sim, b);
    out.push([stamp(b), r.step === null ? null : +r.step.toFixed(3), r.tokens === null ? null : +r.tokens.toFixed(3)]);
  }
  return out;
}

export interface Markers {
  checkpoints: number[];
  interruptions: Interruption[];
  /** Time the markers were drawn up to. An interruption still open at this time is drawn as a point. */
  at: number;
}

export function jobSource(table: unknown, markers: Markers, window: number, mode: ChartMode, narrow: boolean) {
  const text = { "font-family": FONT, fill: muted(mode), "font-size": 13 };
  const marker = (color: string) => ({
    marker: { fill: color, stroke: color },
    "marker:hover": { fill: color, stroke: color },
    "marker-box": { fill: color, stroke: color },
    "marker-box:hover": { fill: color, stroke: ink(mode) },
    "marker-notch": { fill: color, stroke: color },
    "marker-notch:hover": { fill: color, stroke: color },
    "marker-line": { stroke: color, opacity: 0.45 },
    "marker-line:hover": { stroke: color, opacity: 0.9 },
    text: { ...text, fill: ink(mode) },
    "text:hover": { ...text, fill: ink(mode) },
  });
  const bad = statusHex("critical", mode);
  const ok = SERIES.checkpoint[mode];
  const timemarker = [
    ...markers.checkpoints.map((c) => ({ start: stamp(c), timeFormat: "%Y-%m-%d %H:%M:%S", label: `Checkpoint saved{br}${clock(c)}`, style: marker(ok) })),
    ...markers.interruptions.map((e) =>
      e.end <= markers.at
        ? {
            start: stamp(e.start),
            end: stamp(e.end),
            timeFormat: "%Y-%m-%d %H:%M:%S",
            label: `Interruption{br}Click for the root cause`,
            style: { ...marker(bad), "marker-box": { fill: bad, stroke: bad, opacity: 0.16 }, "marker-box:hover": { fill: bad, stroke: bad, opacity: 0.28 } },
          }
        : { start: stamp(e.start), timeFormat: "%Y-%m-%d %H:%M:%S", label: `Node failure{br}Click for the root cause`, style: marker(bad) },
    ),
  ];
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: `${SERIES.step[mode]},${SERIES.tokens[mode]}`,
      multiCanvasTooltip: 1,
      animation: 0,
      style: {
        background: { fill: surface(mode) },
        canvas: { fill: surface(mode), stroke: grid(mode), "stroke-width": 1 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    yAxis: [
      {
        plot: [{ value: "Step time", type: "line", connectnulldata: false, style: { line: { "stroke-width": 1.8 } } }],
        title: narrow ? "" : "Step time",
        format: { suffix: " s" },
        min: 5.5,
        max: 8,
        style: { title: text, label: text },
      },
      {
        plot: [{ value: "Throughput", type: "line", connectnulldata: false, style: { line: { "stroke-width": 1.8 } } }],
        title: narrow ? "" : "Tokens / s",
        format: { suffix: "M" },
        min: 1.8,
        max: 3,
        style: { title: text, label: text },
      },
    ],
    // FusionTime opens a long series on a short window of its own choosing, so the full day is asked for.
    // Shorter windows are left alone: FusionTime then widens its view as rows are fed.
    xAxis: {
      plot: "Time",
      style: { "label-major": text, "label-minor": text, "label-context": text },
      timemarker,
      ...(window >= DAY ? { initialinterval: { from: stamp(markers.at - window), to: stamp(markers.at) } } : {}),
    },
    navigator: { enabled: 0 },
    crossline: { style: { line: { stroke: SERIES.step[mode], opacity: 0.5 } } },
    extensions: { standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    tooltip: {
      style: {
        container: {
          "background-color": mode === "dark" ? "#1b1e27" : "#14161d",
          border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`,
          "border-radius": "6px",
          padding: "8px",
          opacity: 1,
        },
        text: { "font-family": FONT, "font-size": "13px", color: mode === "dark" ? "#c2c8d6" : "#d5dae4" },
        header: { "font-family": FONT, "font-size": "13px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}

/* Real-time streams ----------------------------------------------------------------------- */

export interface StreamSpec {
  window: number;
  res: number;
  label: number;
}

export const POWER_SPEC: Record<TimeRange, StreamSpec> = {
  live: { window: 2 * MIN, res: SEC, label: 20 * SEC },
  "1h": { window: HOUR, res: 10 * SEC, label: 10 * MIN },
  "24h": { window: DAY, res: 5 * MIN, label: 4 * HOUR },
  replay: { window: 10 * MIN, res: 10 * SEC, label: 2 * MIN },
};

export const COOL_SPEC: Record<TimeRange, StreamSpec> = {
  live: { window: 10 * MIN, res: 5 * SEC, label: 2 * MIN },
  "1h": { window: HOUR, res: 30 * SEC, label: 10 * MIN },
  "24h": { window: DAY, res: 5 * MIN, label: 4 * HOUR },
  replay: { window: 10 * MIN, res: 10 * SEC, label: 2 * MIN },
};

export const JOB_SPEC: Record<TimeRange, { window: number; res: number }> = {
  live: { window: 30 * MIN, res: 10 * SEC },
  "1h": { window: HOUR, res: 10 * SEC },
  "24h": { window: DAY, res: MIN },
  replay: { window: 30 * MIN, res: 10 * SEC },
};

/** Bucket times in (from, to]. */
function buckets(from: number, to: number, res: number): number[] {
  const out: number[] = [];
  for (let b = Math.floor(from / res) * res + res; b <= to; b += res) out.push(b);
  return out;
}

const labelOf = (b: number, spec: StreamSpec, narrow: boolean) => (b % (spec.label * (narrow ? 2 : 1)) === 0 ? clock(b, spec.res < MIN) : "");

function streamBase(mode: ChartMode, spec: StreamSpec) {
  return {
    ...chartSkin(mode),
    ...DASH_CHART_TEXT,
    animation: "0",
    refreshInterval: "1",
    updateInterval: "0.5",
    numDisplaySets: String(Math.round(spec.window / spec.res)),
    showRealTimeValue: "0",
    showLegend: "0",
    numDivLines: "4",
    labelDisplay: "none",
    showLabels: "1",
    showToolTip: "0",
    drawAnchors: "0",
    lineThickness: "2",
    chartTopMargin: "10",
    chartLeftMargin: "2",
    chartRightMargin: "2",
    formatNumberScale: "0",
    trendValueFontSize: "13",
    trendValueBgColor: surface(mode),
    trendValueAlpha: "100",
  };
}

export interface PowerPoint {
  t: number;
  it: number;
  facility: number;
  swing: number;
}

export function powerPoints(sim: Pick<Sim, "events">, spec: StreamSpec, from: number, to: number): PowerPoint[] {
  return buckets(from, to, spec.res).map((b) => (spec.res <= SEC ? powerAt(sim, b) : powerMean(sim, b, spec.res)));
}

export function powerSource(points: PowerPoint[], spec: StreamSpec, mode: ChartMode, narrow: boolean) {
  const warn = toneHex("warn", mode);
  const bad = toneHex("bad", mode);
  return {
    chart: {
      ...streamBase(mode, spec),
      chartBottomMargin: "30",
      pYAxisName: narrow ? "" : "Load, MW",
      sYAxisName: narrow ? "" : "Swing, MW",
      pYAxisMinValue: "0",
      pYAxisMaxValue: "25",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "30",
      pYAxisNameFontColor: muted(mode),
      sYAxisNameFontColor: SERIES.swing[mode],
      decimals: "1",
      sDecimals: "1",
    },
    // The panel is half the row, so its time labels are spaced as on a phone.
    categories: [{ category: points.map((p) => ({ label: labelOf(p.t, spec, true) })) }],
    dataset: [
      { seriesname: "IT load", color: SERIES.it[mode], data: points.map((p) => ({ value: p.it.toFixed(2) })) },
      { seriesname: "Facility load", color: SERIES.facility[mode], data: points.map((p) => ({ value: p.facility.toFixed(2) })) },
      { seriesname: "Swing", parentYAxis: "S", color: SERIES.swing[mode], lineThickness: "1", alpha: "80", dashed: "1", data: points.map((p) => ({ value: p.swing.toFixed(2) })) },
    ],
    trendlines: [
      {
        line: [
          { startValue: String(CONTRACT_MW), color: bad, alpha: "70", dashed: "1", thickness: "1", displayValue: narrow ? " " : "Contract", valueOnRight: "0" },
          { startValue: WATCH_MW.toFixed(2), color: warn, alpha: "60", dashed: "1", thickness: "1", displayValue: " " },
        ],
      },
    ],
  };
}

export function powerFeed(points: PowerPoint[], spec: StreamSpec): string {
  return `&label=${points.map((p) => labelOf(p.t, spec, true)).join(",")}&value=${[
    points.map((p) => p.it.toFixed(2)).join(","),
    points.map((p) => p.facility.toFixed(2)).join(","),
    points.map((p) => p.swing.toFixed(2)).join(","),
  ].join("|")}`;
}

export interface CoolPoint {
  t: number;
  supply: number;
  ret: number;
}

export function coolPoints(sim: Pick<Sim, "events">, spec: StreamSpec, from: number, to: number): CoolPoint[] {
  return buckets(from, to, spec.res).map((b) => {
    const cdus = coolingAt(sim, b);
    return { t: b, supply: cdus.reduce((a, c) => a + c.supply, 0) / cdus.length, ret: cdus.reduce((a, c) => a + c.ret, 0) / cdus.length };
  });
}

export function coolSource(points: CoolPoint[], spec: StreamSpec, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...streamBase(mode, spec),
      chartBottomMargin: "30",
      yAxisMinValue: "25",
      yAxisMaxValue: "45",
      numberSuffix: "°",
      decimals: "1",
    },
    categories: [{ category: points.map((p) => ({ label: labelOf(p.t, spec, narrow) })) }],
    dataset: [
      { seriesname: "Supply", color: SERIES.supply[mode], data: points.map((p) => ({ value: p.supply.toFixed(2) })) },
      { seriesname: "Return", color: SERIES.ret[mode], data: points.map((p) => ({ value: p.ret.toFixed(2) })) },
    ],
    trendlines: [{ line: [{ startValue: String(CDU_WATCH), color: toneHex("warn", mode), alpha: "60", dashed: "1", thickness: "1", displayValue: narrow ? " " : "Watch" }] }],
  };
}

export function coolFeed(points: CoolPoint[], spec: StreamSpec, narrow: boolean): string {
  return `&label=${points.map((p) => labelOf(p.t, spec, narrow)).join(",")}&value=${points.map((p) => p.supply.toFixed(2)).join(",")}|${points.map((p) => p.ret.toFixed(2)).join(",")}`;
}

/* Gauges ---------------------------------------------------------------------------------- */

const gaugeBase = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...DASH_CHART_TEXT,
  animation: "1",
  animationDuration: "0.4",
  showGaugeBorder: "0",
  gaugeFillMix: "{light-0}",
  gaugeFillRatio: "100",
  majorTMColor: muted(mode),
  minorTMColor: muted(mode),
  majorTMAlpha: "70",
  minorTMAlpha: "45",
  showValue: "0",
});

export function ettSource(value: number, mode: ChartMode) {
  return {
    chart: {
      ...gaugeBase(mode),
      lowerLimit: "80",
      upperLimit: "100",
      numberSuffix: "%",
      gaugeInnerRadius: "78%",
      majorTMNumber: "5",
      minorTMNumber: "4",
      majorTMHeight: "7",
      minorTMHeight: "4",
      tickValueDistance: "6",
      pivotRadius: "6",
      pivotFillColor: ink(mode),
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "4",
      chartBottomMargin: "30",
      plotToolText: "Effective training time, last 24 h <b>$value%</b>",
    },
    colorRange: {
      color: [
        { minValue: "80", maxValue: String(ETT_TARGET), code: toneHex("warn", mode), alpha: "85" },
        { minValue: String(ETT_TARGET), maxValue: "100", code: toneHex("ok", mode), alpha: "85" },
      ],
    },
    dials: { dial: [{ value: value.toFixed(2), bgColor: ink(mode), borderAlpha: "0", baseWidth: "7", topWidth: "1", rearExtension: "0" }] },
  };
}

export const valueFeed = (v: number) => `&value=${v.toFixed(2)}`;

/* Interruptions by cause ------------------------------------------------------------------ */

export function paretoSource(counts: number[], highlight: number | null, mode: ChartMode, narrow: boolean, compact: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      chartBottomMargin: "30",
      animation: "1",
      showCumulativeLine: "1",
      lineColor: SERIES.facility[mode],
      lineThickness: "2",
      anchorBgColor: SERIES.facility[mode],
      anchorBorderColor: surface(mode),
      anchorRadius: "3",
      showLineValues: "0",
      sYAxisMaxValue: "100",
      sNumberSuffix: "%",
      numDivLines: "4",
      plotSpacePercent: "35",
      labelDisplay: compact ? "rotate" : "auto",
      slantLabels: "1",
      showValues: narrow ? "0" : "1",
      valueFontColor: ink(mode),
      placeValuesInside: "0",
      plotToolText: "<b>$label</b>{br}$dataValue interruptions",
      chartTopMargin: "14",
    },
    data: CAUSES.map((c, i) => ({ label: c.label, value: String(counts[i]), color: i === highlight ? toneHex("bad", mode) : SERIES.it[mode] })),
  };
}

/* Network fabric -------------------------------------------------------------------------- */

export function fabricSource(view: FabricView, switches: Switch[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...heatBase(mode, narrow),
      chartBottomMargin: "30",
      showValues: "1",
    },
    rows: { row: FABRIC_ROWS.map((label, i) => ({ id: `f${i}`, label })) },
    columns: { column: Array.from({ length: FABRIC_COLS }, (_, i) => ({ id: `s${i}`, label: narrow && i % 2 === 1 ? " " : String(i + 1) })) },
    dataset: [
      {
        data: switches.map((s, i) => {
          const row = Math.floor(i / FABRIC_COLS);
          const watch = s.congestion >= 90;
          const value = view === "congestion" ? s.congestion : s.errors;
          return {
            rowid: `f${row}`,
            columnid: `s${i % FABRIC_COLS}`,
            value: value.toFixed(1),
            displayValue: view === "congestion" && watch ? "!" : " ",
            showValue: view === "congestion" && watch ? "1" : "0",
            toolText: `<b>${FABRIC_ROWS[row]}, switch ${(i % FABRIC_COLS) + 1}</b>{br}Busiest link ${Math.round(s.congestion)}%{br}Link errors, last hour: ${s.errors}`,
          };
        }),
      },
    ],
    colorRange: colorRange(FABRIC_BANDS[view], mode),
  };
}
