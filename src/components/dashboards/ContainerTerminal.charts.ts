import type { TimeRange } from "@/components/dashboards/kit";
import { mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  blockName,
  CRANE_COUNT,
  CRANE_TARGET,
  DAY,
  dayDate,
  DEP_TOLERANCE,
  cranesOf,
  deviation,
  estDep,
  etaLevel,
  fmtTemp,
  HOUR,
  LINES,
  MODES,
  quayText,
  REEFER_DEV,
  SECTION_M,
  SECTIONS,
  series,
  span,
  when,
  WIND_CAUTION,
  WIND_LIMIT,
  YARD_COLS,
  YARD_CRITICAL,
  YARD_ROWS,
  YARD_WATCH,
  type Call,
  type Clash,
  type GateHour,
  type Level,
  type ReberthTest,
  type SeriesKey,
  type Sim,
} from "@/components/dashboards/ContainerTerminal.sim";
import { ANCHORAGE, PORT, project, type Point } from "@/components/dashboards/ContainerTerminal.geo";
import type { PortQuarter } from "@/components/dashboards/ContainerTerminal.data";

/** Bottom margin that keeps the trial watermark clear of axis labels and data. */
const WATERMARK = "28";
const surface = (m: ChartMode) => (m === "dark" ? "#14161d" : "#ffffff");
const ink = (m: ChartMode) => (m === "dark" ? "#e8ebf2" : "#14161d");
const dim = (m: ChartMode) => (m === "dark" ? "#9098aa" : "#5a6175");
const grid = (m: ChartMode) => (m === "dark" ? "#262a35" : "#e7eaf1");
const head = (m: ChartMode) => (m === "dark" ? "#1b1e27" : "#f3f5f9");

export const SERIES = {
  teal: { dark: "#5fdcc0", light: "#0f8f7c" },
  violet: { dark: "#8a6cff", light: "#6d4bff" },
  lilac: { dark: "#b9a8ff", light: "#8a6cff" },
  blue: { dark: "#5b8def", light: "#3d6fd8" },
  pink: { dark: "#ff6b9d", light: "#d63d78" },
  amber: { dark: "#f5a623", light: "#c77700" },
  muted: { dark: "#4a5163", light: "#c3c9d5" },
  quiet: { dark: "#353b4a", light: "#dde2ec" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
} as const;

/** Status colours, the same hex values as the kit, so charts and badges agree. */
export function levelHex(level: Level, mode: ChartMode): string {
  const dark = mode === "dark";
  if (level === "critical") return dark ? "#ff5d6c" : "#e5384c";
  if (level === "watch") return dark ? "#f5a623" : "#e08e0b";
  if (level === "normal") return dark ? "#3dd68c" : "#1fae6a";
  return dark ? "#6b7385" : "#8b93a7";
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Simulated minute to the Gantt date format. Minute 0 is midnight on the replayed quarter's middle Thursday. */
function ganttDate(t: number): string {
  const day = Math.floor(t / DAY);
  const m = Math.round(t - day * DAY);
  const date = dayDate(day);
  return `${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}/${date.getUTCFullYear()} ${pad(Math.floor(m / 60))}:${pad(m % 60)}:00`;
}

/* ---------- Streams ---------- */

export interface StreamSpec {
  window: number;
  res: number;
  label: number;
}

export const STREAM: Record<TimeRange, StreamSpec> = {
  live: { window: 30, res: 1, label: 10 },
  "1h": { window: 60, res: 1, label: 15 },
  "24h": { window: DAY, res: 15, label: 4 * HOUR },
  replay: { window: 60, res: 1, label: 15 },
};

/** Bucket ends in (from, to] for a spec. */
export function buckets(from: number, to: number, res: number): number[] {
  const out: number[] = [];
  for (let b = Math.floor(from / res) * res + res; b <= to; b += res) out.push(b);
  return out;
}

const clockOf = (t: number) => `${pad(Math.floor((((t % DAY) + DAY) % DAY) / 60))}:${pad((((t % DAY) + DAY) % DAY) % 60)}`;
const streamLabel = (b: number, spec: StreamSpec, narrow: boolean) => (b % (spec.label * (narrow ? 2 : 1)) === 0 ? clockOf(b) : "");

/** Mean of a series over a bucket ending at `b`. */
function bucketMean(s: Sim, key: SeriesKey, b: number, res: number): number {
  const v = series(s, key, b - res, b);
  if (!v.length) return 0;
  let a = 0;
  for (const x of v) a += x;
  return a / v.length;
}

function bucketMax(s: Sim, key: SeriesKey, b: number, res: number): number {
  const v = series(s, key, b - res, b);
  let a = 0;
  for (const x of v) if (x > a) a = x;
  return a;
}

function streamBase(mode: ChartMode, spec: StreamSpec, narrow: boolean) {
  return {
    ...chartSkin(mode),
    animation: "0",
    refreshInterval: "1",
    updateInterval: "1",
    numDisplaySets: String(Math.round(spec.window / spec.res)),
    showRealTimeValue: "0",
    showLegend: "0",
    numDivLines: "3",
    labelDisplay: "none",
    showLabels: "1",
    drawAnchors: "0",
    lineThickness: "2",
    chartTopMargin: "8",
    chartLeftMargin: "2",
    chartRightMargin: narrow ? "4" : "8",
    chartBottomMargin: WATERMARK,
    yAxisNameFontSize: "11",
    formatNumberScale: "0",
    trendValueFontSize: "11",
    trendValueBgColor: surface(mode),
    trendValueAlpha: "100",
    showToolTip: "1",
    plotToolText: "$label $seriesName <b>$dataValue</b>",
  };
}

function streamCats(points: number[], spec: StreamSpec, narrow: boolean) {
  return [{ category: points.map((b) => ({ label: streamLabel(b, spec, narrow) })) }];
}

function feedOf(points: number[], spec: StreamSpec, narrow: boolean, values: number[][], digits = 1): string {
  return `&label=${points.map((b) => streamLabel(b, spec, narrow)).join(",")}&value=${values.map((v) => v.map((x) => x.toFixed(digits)).join(",")).join("|")}`;
}

/* Crane rate stream: one crane's moves an hour over a rolling 15 min, against the terminal's average. */

function craneRateAt(s: Sim, crane: number, b: number, res: number): number {
  const width = res >= 15 ? 60 : 15;
  const v = series(s, `m${crane}` as SeriesKey, b - width, b);
  let a = 0;
  for (const x of v) a += x;
  return v.length ? (a * 60) / width : 0;
}

function avgRateAt(s: Sim, b: number, res: number): number {
  let total = 0;
  let n = 0;
  for (let k = 0; k < CRANE_COUNT; k++) {
    const r = craneRateAt(s, k, b, res);
    if (r > 0) {
      total += r;
      n += 1;
    }
  }
  return n ? total / n : 0;
}

export function craneStreamSource(s: Sim, crane: number, spec: StreamSpec, mode: ChartMode, narrow: boolean) {
  const points = buckets(s.t - spec.window, s.t, spec.res);
  return {
    chart: {
      ...streamBase(mode, spec, narrow),
      yAxisMinValue: "0",
      yAxisMaxValue: "50",
      adjustDiv: "0",
      numDivLines: "4",
      yAxisName: narrow ? "" : "Moves an hour",
      decimals: "0",
      plotToolText: "$label $seriesName <b>$dataValue</b> moves an hour",
    },
    categories: streamCats(points, spec, narrow),
    dataset: [
      { seriesname: `QC${pad(crane + 1)}`, color: SERIES.violet[mode], lineThickness: "2.5", data: points.map((b) => ({ value: craneRateAt(s, crane, b, spec.res).toFixed(1) })) },
      { seriesname: "Crane average", color: SERIES.muted[mode], lineThickness: "1.5", dashed: "1", dashLen: "4", dashGap: "3", data: points.map((b) => ({ value: avgRateAt(s, b, spec.res).toFixed(1) })) },
    ],
    trendlines: [{ line: [{ startValue: String(CRANE_TARGET), color: levelHex("normal", mode), alpha: "80", dashed: "1", thickness: "1", displayValue: narrow ? " " : `Target ${CRANE_TARGET}`, valueOnRight: "1" }] }],
  };
}

export function craneStreamFeed(s: Sim, crane: number, spec: StreamSpec, narrow: boolean, points: number[]): string {
  return feedOf(points, spec, narrow, [points.map((b) => craneRateAt(s, crane, b, spec.res)), points.map((b) => avgRateAt(s, b, spec.res))]);
}

/* Wind stream: peak gust and mean wind at crane height, with the caution zone and stop limit. */

export function windSource(s: Sim, spec: StreamSpec, mode: ChartMode, narrow: boolean) {
  const points = buckets(s.t - spec.window, s.t, spec.res);
  return {
    chart: {
      ...streamBase(mode, spec, narrow),
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      adjustDiv: "0",
      numDivLines: "4",
      yAxisName: narrow ? "" : "km/h",
      decimals: "0",
      plotToolText: "$label $seriesName <b>$dataValue km/h</b>",
    },
    categories: streamCats(points, spec, narrow),
    dataset: [
      { seriesname: "Peak gust", color: SERIES.blue[mode], lineThickness: "2.5", data: points.map((b) => ({ value: bucketMax(s, "gust", b, spec.res).toFixed(1) })) },
      { seriesname: "Mean wind", color: SERIES.muted[mode], lineThickness: "1.5", data: points.map((b) => ({ value: bucketMean(s, "mean", b, spec.res).toFixed(1) })) },
    ],
    trendlines: [
      {
        line: [
          { startValue: String(WIND_CAUTION), endValue: String(WIND_LIMIT), isTrendZone: "1", color: levelHex("watch", mode), alpha: mode === "dark" ? "14" : "18", displayValue: narrow ? " " : "Caution", valueOnRight: "1" },
          { startValue: String(WIND_LIMIT), color: levelHex("critical", mode), alpha: "90", thickness: "1.5", dashed: "1", displayValue: narrow ? " " : `Stop ${WIND_LIMIT}`, valueOnRight: "1" },
        ],
      },
    ],
  };
}

export function windFeed(s: Sim, spec: StreamSpec, narrow: boolean, points: number[]): string {
  return feedOf(points, spec, narrow, [points.map((b) => bucketMax(s, "gust", b, spec.res)), points.map((b) => bucketMean(s, "mean", b, spec.res))]);
}

/* Reefer stream: reefers over 2 °C off set-point and reefers without power. */

export function reeferStreamSource(s: Sim, spec: StreamSpec, mode: ChartMode, narrow: boolean) {
  const points = buckets(s.t - spec.window, s.t, spec.res);
  return {
    chart: {
      ...streamBase(mode, spec, narrow),
      yAxisMinValue: "0",
      yAxisMaxValue: "6",
      adjustDiv: "0",
      numDivLines: "2",
      yAxisName: narrow ? "" : "Reefers",
      decimals: "0",
      yAxisValueDecimals: "0",
      plotToolText: "$label $seriesName <b>$dataValue</b>",
    },
    categories: streamCats(points, spec, narrow),
    dataset: [
      { seriesname: `Over ${REEFER_DEV} °C off`, color: SERIES.amber[mode], lineThickness: "2.5", data: points.map((b) => ({ value: bucketMax(s, "rDev", b, spec.res).toFixed(0) })) },
      { seriesname: "No power", color: SERIES.pink[mode], lineThickness: "2", dashed: "1", dashLen: "4", dashGap: "3", data: points.map((b) => ({ value: bucketMax(s, "rPow", b, spec.res).toFixed(0) })) },
    ],
  };
}

export function reeferFeed(s: Sim, spec: StreamSpec, narrow: boolean, points: number[]): string {
  return feedOf(points, spec, narrow, [points.map((b) => bucketMax(s, "rDev", b, spec.res)), points.map((b) => bucketMax(s, "rPow", b, spec.res))], 0);
}

/* Automated fleet stream, stacked. */

export const FLEET_PARTS = [
  { key: "fWork" as SeriesKey, label: "Working", color: SERIES.teal },
  { key: "fIdle" as SeriesKey, label: "Idle", color: SERIES.quiet },
  { key: "fCharge" as SeriesKey, label: "Charging", color: SERIES.blue },
  { key: "fFault" as SeriesKey, label: "Faulted", color: SERIES.pink },
];

export function fleetSource(s: Sim, spec: StreamSpec, mode: ChartMode, narrow: boolean) {
  const points = buckets(s.t - spec.window, s.t, spec.res);
  return {
    chart: {
      ...streamBase(mode, spec, narrow),
      yAxisMinValue: "0",
      yAxisMaxValue: "72",
      adjustDiv: "0",
      numDivLines: "3",
      yAxisName: narrow ? "" : "Vehicles",
      decimals: "0",
      plotFillAlpha: "88",
      showPlotBorder: "0",
      plotToolText: "$label $seriesName <b>$dataValue</b>",
    },
    categories: streamCats(points, spec, narrow),
    dataset: FLEET_PARTS.map((p) => ({ seriesname: p.label, color: p.color[mode], data: points.map((b) => ({ value: Math.round(bucketMean(s, p.key, b, spec.res)).toString() })) })),
  };
}

export function fleetFeed(s: Sim, spec: StreamSpec, narrow: boolean, points: number[]): string {
  return feedOf(
    points,
    spec,
    narrow,
    FLEET_PARTS.map((p) => points.map((b) => Math.round(bucketMean(s, p.key, b, spec.res)))),
    0,
  );
}

/* ---------- Crane bullets ---------- */

export function bulletSource(rate: number, level: Level, assigned: boolean, mode: ChartMode) {
  const dark = mode === "dark";
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      animationDuration: "0.5",
      lowerLimit: "0",
      upperLimit: "45",
      showValue: "0",
      showTickMarks: "0",
      showTickValues: "0",
      showLimits: "0",
      plotFillColor: assigned ? (level === "normal" ? SERIES.teal[mode] : levelHex(level, mode)) : SERIES.muted[mode],
      plotFillAlpha: "100",
      targetColor: ink(mode),
      targetThickness: "2",
      targetCapStyle: "round",
      plotFillPercent: "40",
      targetFillPercent: "78",
      showShadow: "0",
      chartTopMargin: "2",
      chartBottomMargin: "20",
      chartLeftMargin: "0",
      chartRightMargin: "2",
      plotToolText: `Gross moves an hour <b>$value</b>, target ${CRANE_TARGET}`,
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "22", code: dark ? "#1e222d" : "#eef1f6" },
        { minValue: "22", maxValue: String(CRANE_TARGET), code: dark ? "#262b38" : "#e3e7ef" },
        { minValue: String(CRANE_TARGET), maxValue: "45", code: dark ? "#2f3545" : "#d5dbe6" },
      ],
    },
    value: rate.toFixed(1),
    target: String(CRANE_TARGET),
  };
}

export const valueFeed = (v: number, digits = 1) => `&value=${v.toFixed(digits)}`;

/* ---------- Vessel progress ---------- */

export interface ProgressRow {
  call: Call;
  dep: number;
  level: Level;
  word: string;
  selected: boolean;
}

export function progressSource(rows: ProgressRow[], s: Sim, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "0",
      numDivLines: "3",
      yAxisMaxValue: "100",
      yAxisMinValue: "0",
      numberSuffix: "%",
      adjustDiv: "0",
      plotSpacePercent: narrow ? "38" : "45",
      labelFontSize: narrow ? "10" : "11",
      labelFontColor: ink(mode),
      showSum: "0",
      chartRightMargin: "10",
      chartTopMargin: "4",
      chartLeftMargin: "0",
      chartBottomMargin: WATERMARK,
      plotToolText: "<b>$label</b>{br}$seriesName $displayValue",
      showHoverEffect: "1",
    },
    categories: [{ category: rows.map((r) => ({ label: narrow ? r.call.vessel.split(" ")[1] : r.call.vessel })) }],
    dataset: [
      {
        seriesname: "Done",
        data: rows.map((r) => {
          const pct = (r.call.done / r.call.moves) * 100;
          return {
            value: pct.toFixed(1),
            displayValue: `${r.call.done.toLocaleString("en-US")} moves, ${pct.toFixed(0)}%`,
            color: r.level === "normal" ? SERIES.teal[mode] : levelHex(r.level, mode),
            alpha: r.selected ? "100" : "80",
          };
        }),
      },
      {
        seriesname: "Remaining",
        data: rows.map((r) => {
          const left = r.call.moves - r.call.done;
          return {
            value: ((left / r.call.moves) * 100).toFixed(1),
            displayValue: `${left.toLocaleString("en-US")} moves, done by ${when(r.dep - 60, s.t)}`,
            color: SERIES.quiet[mode],
            alpha: "100",
          };
        }),
      },
    ],
  };
}

/* ---------- Berth plan Gantt ---------- */

export interface GanttWindow {
  from: number;
  to: number;
}

/** How many days the berth plan shows at a measured width. */
export function ganttDays(width: number, narrow: boolean): number {
  if (narrow || (width > 0 && width < 560)) return 2;
  if (width > 0 && width < 900) return 4;
  return 7;
}

export function ganttWindow(t: number, days: number): GanttWindow {
  if (days <= 2) {
    const from = Math.floor((t - 6 * HOUR) / (3 * HOUR)) * 3 * HOUR;
    return { from, to: from + days * DAY };
  }
  const back = days >= 7 ? DAY : 12 * HOUR;
  const from = Math.floor((t - back) / (6 * HOUR)) * 6 * HOUR;
  return { from, to: from + days * DAY };
}

/** Row pitch, header and bottom margin of the Gantt in pixels. The component sizes the chart from them. */
export const ganttRowPx = (narrow: boolean) => (narrow ? 30 : 34);
export const GANTT_HEAD = 60;
export const GANTT_FOOT = 34;
/** Width of the quay column on the left, in pixels. */
const ganttLabelPx = (narrow: boolean) => (narrow ? 46 : 76);

export type CallKind = "departed" | "alongside" | "inbound";

function callKind(c: Call): CallKind {
  return c.state === "departed" ? "departed" : c.state === "alongside" || c.state === "sailing" ? "alongside" : "inbound";
}

/** Block fills. Light mode uses lighter tints so the dark labels on them stay readable. */
export const GANTT_COLORS = {
  departed: (m: ChartMode) => (m === "dark" ? "#59617a" : "#aab2c2"),
  alongside: (m: ChartMode) => (m === "dark" ? "#5fdcc0" : "#62cdb5"),
  inbound: (m: ChartMode) => (m === "dark" ? "#5b8def" : "#8eaef0"),
  plan: (m: ChartMode) => (m === "dark" ? "#e8ebf2" : "#14161d"),
  test: (m: ChartMode) => SERIES.lilac[m],
};

/** Opacity of each kind of block, 0 to 100. Sailed calls stay faint so the live plan reads first. */
export const GANTT_ALPHA: Record<CallKind, number> = { departed: 28, alongside: 92, inbound: 88 };

export interface GanttInput {
  s: Sim;
  win: GanttWindow;
  mode: ChartMode;
  narrow: boolean;
  width: number;
  selected: string | null;
  levels: Map<string, Level>;
  clashList: Clash[];
  test: ReberthTest | null;
  testCall: Call | null;
}

/** Gap above and below each vessel block, as a share of a row. */
const EDGE = 16;

/** Vertical placement of a block's row, so rows of one vessel join into a single block with space around it. */
function rowBox(row: number, first: number, len: number): { topPadding: string; height: string } {
  // FusionCharts reads a zero padding as "not set" and centres the bar, so joined edges use a hair above zero.
  const top = row === first ? EDGE : 0.01;
  const bottom = row === first + len - 1 ? EDGE : 0;
  return { topPadding: `${top}%`, height: `${100 - top - bottom}%` };
}

/** Task ids name the call and the quay row: "v<n>r<row>" for the vessel, "p" for its plan line, "x" for a clash, "q" for a test. */
export function ganttSource({ s, win, mode, narrow, width, selected, levels, clashList, test, testCall }: GanttInput) {
  const skin = chartSkin(mode);
  const spanMin = win.to - win.from;
  const labelPx = ganttLabelPx(narrow);
  const pct = Math.max(70, Math.min(95, (1 - labelPx / Math.max(1, width)) * 100));
  const pxPerMin = (width * (pct / 100)) / spanMin;
  const tasks: object[] = [];
  const marks: object[] = [];
  const overlays: object[] = [];
  const milestones: object[] = [];
  const clip = (a: number, b: number): [number, number] | null => {
    const lo = Math.max(a, win.from);
    const hi = Math.min(b, win.to);
    return hi - lo >= 5 ? [lo, hi] : null;
  };
  const onBar = "#0c0b14";
  const short = (name: string) => name.split(" ").slice(-1)[0];
  const sel = s.calls.find((c) => c.id === selected) ?? null;
  const tint = mode === "dark" ? "#231e3f" : "#ece8ff";

  for (const c of s.calls) {
    const start = c.berth;
    const end = estDep(s, c);
    const real = clip(start, end);
    const plan = clip(c.planBerth, c.planDep);
    if (!real && !plan) continue;
    const kind = callKind(c);
    const level = kind === "departed" ? "normal" : (levels.get(c.id) ?? "normal");
    const isSel = c.id === selected;
    const mid = c.sec + Math.floor((c.len - 1) / 2);
    const late = c.eta - c.planEta;
    const widthPx = real ? (real[1] - real[0]) * pxPerMin : 0;
    const flag = level === "critical" ? " ■" : level === "watch" ? " ▲" : "";
    const lateText = kind === "inbound" && late > 60 ? ` ${deviation(late)}` : "";
    const full = `${c.vessel}${lateText}${flag}${c.moved ? " ⇄" : ""}`;
    const label = widthPx > full.length * 6.4 + 16 ? full : widthPx > short(c.vessel).length * 6.4 + 20 ? `${short(c.vessel)}${flag}` : widthPx > 26 ? flag.trim() : "";
    const tip =
      `<b>${c.vessel}</b>, ${LINES[c.line].name}{br}${c.teu.toLocaleString("en-US")} TEU, ${c.loa} m, ${quayText(c.sec, c.len)}{br}` +
      `${kind === "departed" ? "Alongside" : kind === "alongside" ? "Alongside since" : "Berths"} ${when(start, s.t)}, ${kind === "departed" ? "sailed" : "sails"} ${when(end, s.t)}{br}` +
      `Planned ${when(c.planBerth, s.t)} to ${when(c.planDep, s.t)}{br}` +
      `${c.done.toLocaleString("en-US")} of ${c.moves.toLocaleString("en-US")} moves done` +
      (kind === "alongside" ? `{br}Cranes ${cranesOf(s, c).map((i) => s.cranes[i].id).join(" ") || "none yet"}` : "") +
      (late > 15 && kind === "inbound" ? `{br}Arriving ${deviation(late)} against plan` : "") +
      (c.moved ? `{br}Re-berthed from ${quayText(c.moved.sec, c.len)}` : "") +
      (kind !== "departed" ? "{br}Click to open. Drag to test a re-berth" : "");
    if (real) {
      for (let row = c.sec; row < c.sec + c.len; row++) {
        tasks.push({
          processId: `s${row}`,
          id: `v${c.n}r${row}`,
          start: ganttDate(real[0]),
          end: ganttDate(real[1]),
          color: GANTT_COLORS[kind](mode),
          alpha: String(isSel ? Math.min(100, GANTT_ALPHA[kind] + 8) : GANTT_ALPHA[kind]),
          ...rowBox(row, c.sec, c.len),
          label: row === mid ? label : "",
          fontColor: kind === "departed" ? dim(mode) : onBar,
          showBorder: "0",
          toolText: tip,
        });
      }
      // A status line along the bottom of the block, so a problem shows without a heavy border.
      if (level !== "normal") {
        const last = c.sec + c.len - 1;
        marks.push({
          processId: `s${last}`,
          id: `m${c.n}r${last}`,
          start: ganttDate(real[0]),
          end: ganttDate(real[1]),
          color: levelHex(level, mode),
          alpha: "100",
          topPadding: `${100 - EDGE - 10}%`,
          height: "10%",
          label: "",
          showBorder: "0",
          toolText: tip,
        });
      }
    }
    // The plan window as a thin line just above the block.
    if (plan && kind !== "departed") {
      tasks.push({
        processId: `s${c.sec}`,
        id: `p${c.n}r${c.sec}`,
        start: ganttDate(plan[0]),
        end: ganttDate(plan[1]),
        color: GANTT_COLORS.plan(mode),
        alpha: isSel ? "90" : "55",
        topPadding: "4%",
        height: "7%",
        label: "",
        showBorder: "0",
        toolText: `<b>${c.vessel}</b> plan{br}${when(c.planBerth, s.t)} to ${when(c.planDep, s.t)}`,
      });
    }
    // Milestones: all three for the open vessel, and only the ones that need attention for the rest.
    if (real && kind !== "departed") {
      const taskId = `v${c.n}r${mid}`;
      const r = narrow ? "4" : "5";
      const etaLvl = etaLevel(late);
      const inbound = c.state === "inbound" || c.state === "anchor";
      if (inbound && c.eta >= win.from && c.eta <= win.to && (isSel || etaLvl !== "normal"))
        milestones.push({ date: ganttDate(c.eta), taskId, shape: "polygon", numSides: "3", startAngle: "270", radius: r, color: levelHex(etaLvl, mode), borderColor: surface(mode), borderThickness: "1.5", toolText: `<b>${c.vessel}</b> ETA ${when(c.eta, s.t)}, ${deviation(late)}` });
      if (isSel && start >= win.from && start <= win.to) milestones.push({ date: ganttDate(start), taskId, shape: "polygon", numSides: "2", radius: narrow ? "3" : "3.5", color: ink(mode), borderColor: surface(mode), borderThickness: "1.5", toolText: `<b>${c.vessel}</b> all fast ${when(start, s.t)}` });
      const miss = end - c.planDep > DEP_TOLERANCE;
      if ((isSel || miss) && end >= win.from && end <= win.to)
        milestones.push({ date: ganttDate(end), taskId, shape: "star", numSides: "5", radius: r, color: miss ? levelHex("critical", mode) : ink(mode), borderColor: surface(mode), borderThickness: "1.5", toolText: `<b>${c.vessel}</b> sails ${when(end, s.t)}${miss ? `, ${span(end - c.planDep)} after its window` : ""}` });
    }
  }

  clashList.forEach((x, k) => {
    const part = clip(x.from, x.to);
    if (!part) return;
    const mid = x.sec + Math.floor((x.len - 1) / 2);
    for (let row = x.sec; row < x.sec + x.len; row++) {
      overlays.push({
        processId: `s${row}`,
        id: `x${k}r${row}`,
        start: ganttDate(part[0]),
        end: ganttDate(part[1]),
        color: levelHex("critical", mode),
        alpha: "88",
        ...rowBox(row, x.sec, x.len),
        label: row === mid && (part[1] - part[0]) * pxPerMin > 44 ? "Clash" : "",
        fontColor: mode === "dark" ? onBar : "#ffffff",
        showBorder: "0",
        toolText: `<b>Berth clash</b>, ${quayText(x.sec, x.len)}{br}${x.a.vessel} and ${x.b.vessel} overlap for ${span(x.to - x.from)}{br}From ${when(x.from, s.t)}`,
      });
    }
  });

  if (test && testCall) {
    const part = clip(test.from, test.to);
    if (part) {
      const mid = test.sec + Math.floor((test.len - 1) / 2);
      const good = test.ok;
      for (let row = test.sec; row < test.sec + test.len; row++) {
        overlays.push({
          processId: `s${row}`,
          id: `q${testCall.n}r${row}`,
          start: ganttDate(part[0]),
          end: ganttDate(part[1]),
          color: good ? GANTT_COLORS.test(mode) : levelHex("critical", mode),
          alpha: "50",
          ...rowBox(row, test.sec, test.len),
          label: row === mid ? (good ? "Test, clear" : test.blocked ? "Test, not possible" : "Test, clashes") : "",
          fontColor: ink(mode),
          showBorder: "0",
          toolText: `<b>Re-berth test, ${testCall.vessel}</b>{br}${quayText(test.sec, test.len)}, ${when(test.from, s.t)} to ${when(test.to, s.t)}{br}${good ? "No clash" : test.blocked ?? `Clashes with ${test.clashes.map((h) => h.vessel).join(" and ")}`}`,
        });
      }
    }
  }

  const rowBg = (row: number) => (sel && row >= sel.sec && row < sel.sec + sel.len ? tint : row % 2 ? surface(mode) : head(mode));

  return {
    chart: {
      ...skin,
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn",
      ganttWidthPercent: pct.toFixed(2),
      canvasBorderAlpha: "0",
      showTaskLabels: "1",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showPercentLabel: "0",
      showSlackAsFill: "0",
      taskBarRoundRadius: "0",
      taskLabelsPadding: String(-Math.round(ganttRowPx(narrow) / 2 + 6)),
      taskBarFillMix: "{light+0}",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: dim(mode),
      fontColor: ink(mode),
      categoryBgColor: head(mode),
      ganttLineColor: grid(mode),
      ganttLineAlpha: "70",
      gridBorderColor: grid(mode),
      gridBorderAlpha: "100",
      gridResizeBarColor: grid(mode),
      gridResizeBarThickness: "1",
      gridResizeBarAlpha: "100",
      showAlternateHGridColor: "0",
      ganttPaneDuration: String(Math.round(spanMin)),
      ganttPaneDurationUnit: "mn",
      showHoverEffect: "1",
      plotHoverEffect: "1",
      chartTopMargin: "0",
      chartBottomMargin: String(GANTT_FOOT - 4),
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showToolTip: "1",
      animation: "0",
    },
    categories: [
      {
        bgColor: head(mode),
        fontColor: ink(mode),
        fontSize: narrow ? "10" : "11",
        align: "center",
        category: dayCells(win, narrow).map((c) => ({ start: ganttDate(c.start), end: ganttDate(c.end), label: c.label, bgColor: head(mode), fontColor: ink(mode) })),
      },
      {
        bgColor: head(mode),
        fontColor: dim(mode),
        fontSize: "10",
        align: "center",
        category: hourCells(win, [3 * HOUR, 6 * HOUR, 12 * HOUR].find((st) => st * pxPerMin >= 28) ?? 12 * HOUR).map((c) => ({ start: ganttDate(c.start), end: ganttDate(c.end), label: c.label, bgColor: head(mode), fontColor: dim(mode) })),
      },
    ],
    processes: {
      headerText: narrow ? "m" : "Quay, m",
      headerBgColor: head(mode),
      headerFontColor: ink(mode),
      headerFontSize: narrow ? "10" : "11",
      headerAlign: "left",
      headerVAlign: "middle",
      bgColor: surface(mode),
      fontColor: ink(mode),
      fontSize: narrow ? "10" : "11",
      align: "left",
      isBold: "0",
      process: Array.from({ length: SECTIONS }, (_, row) => ({ id: `s${row}`, label: narrow ? String(row * SECTION_M) : `${row * SECTION_M}–${(row + 1) * SECTION_M}`, bgColor: rowBg(row) })),
    },
    tasks: { task: [...tasks, ...marks, ...overlays] },
    milestones: { milestone: milestones },
    trendlines: s.t > win.from && s.t < win.to ? [{ line: [{ start: ganttDate(s.t), displayValue: "Now", color: SERIES.violet[mode], thickness: "2", alpha: "95", showOnTop: "1" }] }] : [],
  };
}

function hourCells(w: GanttWindow, step: number): { start: number; end: number; label: string }[] {
  const out: { start: number; end: number; label: string }[] = [];
  let t = Math.floor(w.from / step) * step;
  while (t < w.to) {
    const start = Math.max(t, w.from);
    const end = Math.min(t + step, w.to);
    const m = ((t % DAY) + DAY) % DAY;
    if (end > start) out.push({ start, end, label: end - start >= step * 0.6 ? pad(Math.floor(m / 60)) : "" });
    t += step;
  }
  return out;
}

/** Day header cells of the Gantt, also used to read its time scale back off the drawn chart. */
export function dayCells(w: GanttWindow, narrow: boolean): { start: number; end: number; label: string }[] {
  const out: { start: number; end: number; label: string }[] = [];
  let d = Math.floor(w.from / DAY);
  while (d * DAY < w.to) {
    const start = Math.max(d * DAY, w.from);
    const end = Math.min((d + 1) * DAY, w.to);
    const date = dayDate(d);
    const label = narrow
      ? date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" })
      : date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    out.push({ start, end, label: end - start >= 8 * HOUR ? label : "" });
    d += 1;
  }
  return out;
}

/* ---------- Approaching vessels map ---------- */

export interface VesselMark {
  call: Call;
  lat: number;
  lon: number;
  level: Level;
  dev: number;
  beyond: boolean;
  /** The lane still to sail, in map base units. */
  path: Point[];
}

const SHAPE: Record<Level, string> = { normal: "circle", watch: "triangle", critical: "diamond", offline: "circle" };

export function vesselMarker(v: VesselMark, s: Sim, mode: ChartMode, selected: boolean) {
  const p = project(v.lat, v.lon);
  return {
    id: v.call.id,
    shapeid: SHAPE[v.level],
    x: p.x.toFixed(2),
    y: p.y.toFixed(2),
    label: "",
    fillcolor: levelHex(v.level, mode),
    fillalpha: "100",
    radius: selected ? "7" : v.level === "normal" ? "4.5" : "6",
    bordercolor: selected ? ink(mode) : surface(mode),
    borderthickness: selected ? "2.5" : "1.5",
    borderalpha: "100",
    tooltext: `<b>${v.call.vessel}</b>, ${LINES[v.call.line].name}{br}${v.call.teu.toLocaleString("en-US")} TEU{br}ETA ${when(v.call.eta, s.t)}, ${deviation(v.dev)} against plan{br}Berth ${quayText(v.call.sec, v.call.len)}, ${when(v.call.berth, s.t)}`,
  };
}

export function mapSource(marks: VesselMark[], s: Sim, mode: ChartMode, selected: string | null) {
  const dark = mode === "dark";
  const port = project(PORT.lat, PORT.lon);
  const anchor = project(ANCHORAGE.lat, ANCHORAGE.lon);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLabels: "0",
      showLegend: "0",
      showEntityToolTip: "0",
      // The countries are a backdrop without data, so they never react to the pointer.
      ...mapHover(mode),
      entityFillColor: dark ? "#232837" : "#e4e8f0",
      entityFillAlpha: "100",
      entityBorderColor: dark ? "#3a4152" : "#c7cdd9",
      entityBorderThickness: "0.6",
      entityBorderAlpha: "100",
      nullEntityColor: dark ? "#232837" : "#e4e8f0",
      nullEntityAlpha: "100",
      bgColor: dark ? "#10131a" : "#f4f7fb",
      bgAlpha: "100",
      canvasBgColor: dark ? "#10131a" : "#f4f7fb",
      canvasBgAlpha: "100",
      showMarkerLabels: "0",
      markerBgColor: SERIES.teal[mode],
      showCanvasBorder: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      baseFontColor: dim(mode),
      showToolTip: "1",
      useHoverColor: "0",
    },
    data: [],
    markers: {
      shapes: [{ id: "port", type: "polygon", sides: "4", startangle: "45", fillcolor: SERIES.violet[mode], bordercolor: surface(mode), borderthickness: "2", radius: "8" }],
      items: [
        { id: "port", shapeid: "port", x: port.x.toFixed(2), y: port.y.toFixed(2), label: "", tooltext: "<b>Westmaas Gateway Terminal</b>{br}Fictional terminal, port of Rotterdam{br}1,000 m quay, 8 cranes" },
        { id: "anchor", shapeid: "circle", x: anchor.x.toFixed(2), y: anchor.y.toFixed(2), label: "", radius: "3", fillcolor: dim(mode), fillalpha: "60", bordercolor: dim(mode), borderthickness: "1", tooltext: "Pilot station and anchorage" },
        ...marks.map((v) => vesselMarker(v, s, mode, v.call.id === selected)),
      ],
    },
  };
}

/* ---------- Yard heat map ---------- */

export const YARD_BANDS = [
  { min: 0, max: 70, label: "Under 70%", dark: "#22324a", light: "#dbe6f4" },
  { min: 70, max: YARD_WATCH, label: `70 to ${YARD_WATCH}%`, dark: "#245a5c", light: "#bfe5dc" },
  { min: YARD_WATCH, max: YARD_CRITICAL, label: `${YARD_WATCH} to ${YARD_CRITICAL}%, watch ▲`, dark: "#87581a", light: "#f6cf87" },
  { min: YARD_CRITICAL, max: 100.1, label: `Over ${YARD_CRITICAL}%, critical ■`, dark: "#8c2a38", light: "#f2a1aa" },
];

export const yardColor = (i: number, mode: ChartMode) => (mode === "dark" ? YARD_BANDS[i].dark : YARD_BANDS[i].light);

export function yardSource(values: number[], selected: number | null, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: narrow ? "1" : "2",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      plotFillHoverAlpha: "80",
      showHoverEffect: "1",
      chartTopMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartBottomMargin: WATERMARK,
      xAxisPosition: "top",
      labelFontSize: narrow ? "10" : "11",
      labelFontColor: dim(mode),
      valueFontSize: narrow ? "9" : "11",
      valueFontColor: ink(mode),
      showValues: "1",
    },
    rows: { row: YARD_ROWS.map((r, i) => ({ id: `r${i}`, label: narrow ? r.id : `${r.id}  ${r.kind}` })) },
    columns: { column: Array.from({ length: YARD_COLS }, (_, c) => ({ id: `c${c}`, label: pad(c + 1) })) },
    dataset: [
      {
        data: values.map((v, i) => {
          const row = Math.floor(i / YARD_COLS);
          const col = i % YARD_COLS;
          const mark = v > YARD_CRITICAL ? "■" : v > YARD_WATCH ? "▲" : "";
          const text = narrow ? `${Math.round(v)}` : `${Math.round(v)}${mark ? ` ${mark}` : ""}`;
          return {
            rowid: `r${row}`,
            columnid: `c${col}`,
            value: v.toFixed(1),
            displayValue: i === selected ? `[${text}]` : text,
            toolText: `<b>Block ${blockName(i)}</b>, ${YARD_ROWS[row].kind.toLowerCase()}{br}${v.toFixed(1)}% full${mark ? (v > YARD_CRITICAL ? ", critical" : ", watch") : ""}{br}Click for stacks${YARD_ROWS[row].kind === "Reefer" ? " and reefers" : ""}`,
          };
        }),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "0",
      color: YARD_BANDS.map((b) => ({ code: mode === "dark" ? b.dark : b.light, minValue: String(b.min), maxValue: String(b.max), label: b.label })),
    },
  };
}

/* ---------- Reefer thermometer ---------- */

export function thermoSource(id: string, setpoint: number, temp: number, mode: ChartMode) {
  const off = Math.abs(temp - setpoint) > REEFER_DEV;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      animationDuration: "0.5",
      lowerLimit: String(Math.floor(setpoint - 4)),
      upperLimit: String(Math.ceil(setpoint + 8)),
      numberSuffix: " °C",
      decimals: "1",
      showValue: "0",
      thmFillColor: off ? levelHex("watch", mode) : SERIES.teal[mode],
      thmGlassColor: mode === "dark" ? "#2a2f3d" : "#e9edf5",
      showGaugeBorder: "0",
      thmBulbRadius: "14",
      majorTMNumber: "4",
      minorTMNumber: "1",
      majorTMHeight: "5",
      minorTMHeight: "3",
      majorTMColor: dim(mode),
      minorTMColor: dim(mode),
      tickValueDistance: "3",
      chartTopMargin: "10",
      chartBottomMargin: "6",
      chartLeftMargin: "2",
      chartRightMargin: "2",
      plotToolText: `Reefer ${id} <b>$value °C</b>, set-point ${fmtTemp(setpoint)}`,
    },
    value: temp.toFixed(1),
    trendpoints: {
      point: [
        { startValue: String(setpoint), color: ink(mode), thickness: "2", alpha: "90", displayValue: "Set" },
        { startValue: String(setpoint + REEFER_DEV), color: levelHex("watch", mode), thickness: "1", dashed: "1", alpha: "90", displayValue: `+${REEFER_DEV}` },
      ],
    },
  };
}

/* ---------- Truck gate ---------- */

export function gateBoxSource(hours: GateHour[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisName: narrow ? "" : "Turnaround, min",
      yAxisMinValue: "0",
      numDivLines: "3",
      showMean: "0",
      showAllOutliers: "0",
      plotSpacePercent: "40",
      upperBoxColor: SERIES.blue[mode],
      lowerBoxColor: SERIES.teal[mode],
      upperBoxAlpha: "85",
      lowerBoxAlpha: "85",
      upperWhiskerColor: dim(mode),
      lowerWhiskerColor: dim(mode),
      upperWhiskerThickness: "1.5",
      lowerWhiskerThickness: "1.5",
      medianColor: ink(mode),
      medianThickness: "2",
      showValues: "0",
      labelFontSize: "10",
      plotToolText: "<b>$label</b>{br}Median $median min{br}Middle half $Q1 to $Q3 min{br}Longest $maxDataValue min",
      chartTopMargin: "8",
      chartBottomMargin: WATERMARK,
    },
    categories: [{ category: hours.map((h) => ({ label: `${pad(((h.h % 24) + 24) % 24)}${h.partial ? "*" : ""}` })) }],
    dataset: [{ seriesname: "Turnaround", data: hours.map((h) => ({ value: h.values.join(",") })) }],
    trendlines: [{ line: [{ startValue: "45", color: levelHex("watch", mode), alpha: "80", dashed: "1", thickness: "1", displayValue: narrow ? " " : "Watch 45", valueOnRight: "1" }] }],
  };
}

export function adherenceSource(hours: GateHour[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisName: narrow ? "" : "In slot, %",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      adjustDiv: "0",
      numDivLines: "2",
      numberSuffix: "%",
      showValues: "0",
      decimals: "0",
      plotSpacePercent: "40",
      labelFontSize: "10",
      plotToolText: "<b>$label</b>{br}$dataValue of trucks arrived in their slot",
      chartTopMargin: "12",
      chartBottomMargin: WATERMARK,
    },
    data: hours.map((h) => ({ label: pad(((h.h % 24) + 24) % 24), value: h.adherence.toFixed(0), color: h.adherence < 75 ? levelHex("watch", mode) : SERIES.violet[mode], toolText: `<b>${pad(((h.h % 24) + 24) % 24)}:00 to ${pad((((h.h % 24) + 24) % 24))}:59</b>{br}${h.adherence.toFixed(0)}% of ${h.trucks} trucks arrived in their slot` })),
    trendlines: [{ line: [{ startValue: "80", color: dim(mode), alpha: "70", dashed: "1", thickness: "1", displayValue: narrow ? " " : "Goal 80%", valueOnRight: "1" }] }],
  };
}

/* ---------- Modal split ---------- */

export const MODE_COLORS = [SERIES.blue, SERIES.violet, SERIES.teal];

export function modalSource(today: number[], lastWeek: number[], mode: ChartMode, radius: number) {
  const total = (v: number[]) => v.reduce((a, x) => a + x, 0) || 1;
  const tt = total(today);
  const lw = total(lastWeek);
  const ring = (v: number[], t: number, tint: boolean, who: string) =>
    MODES.map((name, i) => ({
      label: name,
      value: String(v[i]),
      color: MODE_COLORS[i][mode],
      alpha: tint ? "55" : "100",
      tooltext: `<b>${name}, ${who}</b>{br}${v[i].toLocaleString("en-US")} boxes, ${((v[i] / t) * 100).toFixed(1)}%`,
    }));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      pieRadius: String(radius),
      showLabels: "0",
      showValues: "0",
      showToolTip: "1",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "2",
      hoverFillColor: SERIES.lilac[mode],
      useHoverColor: "0",
      plotFillAlpha: "100",
      showHoverEffect: "1",
      chartTopMargin: "4",
      chartBottomMargin: WATERMARK,
    },
    category: [
      {
        label: "Boxes",
        color: surface(mode),
        value: String(tt + lw),
        tooltext: "Today and the same time last week, each split by mode",
        category: [
          { label: "Today", color: mode === "dark" ? "#454c63" : "#bcc3d1", value: String(tt), tooltext: `<b>Today so far</b>{br}${tt.toLocaleString("en-US")} boxes`, category: ring(today, tt, false, "today") },
          { label: "Last week", color: mode === "dark" ? "#2a2f3d" : "#e3e7ef", value: String(lw), tooltext: `<b>Same time last week</b>{br}${lw.toLocaleString("en-US")} boxes`, category: ring(lastWeek, lw, true, "last week") },
        ],
      },
    ],
  };
}

/* ---------- Dwell ---------- */

export function dwellSource(rows: { line: string; code: string; days: number; boxes: number; mean: number }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showCumulativeLine: "1",
      lineColor: SERIES.pink[mode],
      lineThickness: "2",
      anchorBgColor: SERIES.pink[mode],
      anchorBorderColor: surface(mode),
      anchorRadius: "3",
      showLineValues: "0",
      sYAxisMaxValue: "100",
      sNumberSuffix: "%",
      numDivLines: "3",
      plotSpacePercent: "30",
      labelFontSize: narrow ? "9" : "10",
      labelDisplay: "none",
      rotateLabels: "0",
      showValues: "0",
      formatNumberScale: "1",
      numberScaleValue: "1000",
      numberScaleUnit: "k",
      decimals: "1",
      plotToolText: "<b>$label</b>{br}$dataValue container-days",
      chartTopMargin: "10",
      chartBottomMargin: WATERMARK,
    },
    data: rows.map((r) => ({ label: r.code, value: String(r.days), color: SERIES.violet[mode], tooltext: `<b>${r.line}</b>{br}${r.boxes.toLocaleString("en-US")} import boxes, ${r.mean.toFixed(1)} days on average{br}${r.days.toLocaleString("en-US")} container-days` })),
  };
}


/* ---------- Port of Rotterdam, real ---------- */

/** Column colour for each year, so the seasons line up by colour. */
export const YEAR_COLORS: Record<string, { dark: string; light: string }> = { "2024": SERIES.blue, "2025": SERIES.teal, "2026": SERIES.violet };
export const EUROSTAT_COLOR = SERIES.amber;

const teuText = (thousands: number) => `${(thousands / 1000).toFixed(2)}M TEU`;

/** Real TEU per quarter: the port's count as columns, Eurostat's as a line. The replayed quarter is solid. */
export function portSource(quarters: PortQuarter[], selected: string, mode: ChartMode, narrow: boolean) {
  const yearAgo = (q: PortQuarter) => quarters.find((p) => p.id === `${Number(q.id.slice(0, 4)) - 1}${q.id.slice(4)}`);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisName: narrow ? "" : "TEU per quarter",
      yAxisMinValue: "0",
      yAxisMaxValue: "4000000",
      adjustDiv: "0",
      numDivLines: "3",
      formatNumberScale: "1",
      numberScaleValue: "1000,1000",
      numberScaleUnit: "K,M",
      decimals: "1",
      showValues: "0",
      plotSpacePercent: narrow ? "30" : "40",
      labelFontSize: narrow ? "9" : "10",
      labelDisplay: narrow ? "rotate" : "auto",
      slantLabel: "1",
      lineThickness: "2",
      anchorRadius: "3",
      anchorBorderThickness: "2",
      drawCrossLine: "0",
      chartTopMargin: "12",
      chartBottomMargin: WATERMARK,
    },
    categories: [{ category: quarters.map((q) => ({ label: narrow ? `${q.label.slice(0, 2)} ${q.label.slice(5)}` : q.label })) }],
    dataset: [
      {
        seriesname: "Port of Rotterdam",
        renderAs: "column",
        data: quarters.map((q) => {
          const prior = yearAgo(q);
          const change = prior ? `{br}${q.port >= prior.port ? "+" : "−"}${Math.abs((q.port / prior.port - 1) * 100).toFixed(1)}% on ${prior.label}` : "";
          const on = q.id === selected;
          return {
            value: String(q.port * 1000),
            color: YEAR_COLORS[q.id.slice(0, 4)][mode],
            alpha: on ? "100" : "55",
            showBorder: "1",
            borderColor: on ? ink(mode) : surface(mode),
            borderThickness: on ? "2" : "0",
            toolText: `<b>${q.label}${on ? ", replayed" : ""}</b>{br}Port of Rotterdam: ${teuText(q.port)}${change}`,
          };
        }),
      },
      {
        seriesname: "Eurostat",
        renderAs: "line",
        color: EUROSTAT_COLOR[mode],
        anchorBgColor: EUROSTAT_COLOR[mode],
        anchorBorderColor: surface(mode),
        data: quarters.map((q) =>
          q.eurostat === null
            ? { value: "" }
            : { value: String(q.eurostat * 1000), toolText: `<b>${q.label}</b>{br}Eurostat: ${teuText(q.eurostat)}{br}${((1 - q.eurostat / q.port) * 100).toFixed(1)}% below the port's count` },
        ),
      },
    ],
  };
}
