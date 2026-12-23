import { chartSkin, type ChartMode } from "@/lib/skins";
import { ganttDate } from "@/lib/data";
import { statusHex, type Status } from "@/components/dashboards/kit";
import { CORNERS, OUTLINE, pointAt, PROFILE_LAP, sampleAt, SECTOR_AT, TRACK_M, type TelemetrySample } from "@/components/dashboards/F1PitWall.track";
import {
  boundaryAt,
  BRAKE_WINDOW,
  brakeStatusOf,
  cleanLap,
  clock,
  COMPOUNDS,
  DRIVERS,
  distAt,
  inPitAt,
  LAPS,
  lapClock,
  lapTime,
  leaderCross,
  OURS,
  SC_LAP,
  SECTORS,
  START_SEC,
  trackAt,
  tyreStatusOf,
  type Compound,
  type Energy,
  type Race,
  type Track,
  type Weather,
} from "@/components/dashboards/F1PitWall.sim";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

type Pair = Record<ChartMode, string>;

/** Series colours. Driver A teal, driver B violet, the rival amber, everyone else quiet. */
export const COLOR = {
  a: { dark: "#5fdcc0", light: "#0f9e8f" },
  b: { dark: "#a48bff", light: "#6d4bff" },
  rival: { dark: "#f5a623", light: "#c77700" },
  field: { dark: "#4a5066", light: "#c3c9d6" },
  blue: { dark: "#5b8def", light: "#3b6fd8" },
  pink: { dark: "#ff6b9d", light: "#d6457a" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#9098aa", light: "#5a6175" },
  grid: { dark: "#262a35", light: "#e6e8ee" },
  surface: { dark: "#14161d", light: "#ffffff" },
  track: { dark: "#2b303d", light: "#d9dde6" },
} satisfies Record<string, Pair>;

export const COMPOUND_COLOR: Record<Compound, Pair> = {
  S: { dark: "#ff5d6c", light: "#e5384c" },
  M: { dark: "#f5c623", light: "#d29b00" },
  H: { dark: "#e8ebf2", light: "#8b93a7" },
  I: { dark: "#3dd68c", light: "#1fae6a" },
  W: { dark: "#5b8def", light: "#3b6fd8" },
};

export const SECTOR_COLOR = {
  fastest: { dark: "#b39dff", light: "#b9a8ff" },
  pb: { dark: "#3dd68c", light: "#7ee0ad" },
  slower: { dark: "#f5c623", light: "#ffd75e" },
  none: { dark: "#8b93a7", light: "#d5d9e2" },
} satisfies Record<string, Pair>;

export const carColor = (i: number, rival: number, mode: ChartMode) =>
  i === OURS[0] ? COLOR.a[mode] : i === OURS[1] ? COLOR.b[mode] : i === rival ? COLOR.rival[mode] : COLOR.field[mode];

const ink = (mode: ChartMode) => COLOR.ink[mode];

/* ------------------------------------------------------------------ */
/* Race trace, FusionTime                                              */
/* ------------------------------------------------------------------ */

const DAY = "2026-12-13";
const TIME_FORMAT = "%Y-%m-%d %H:%M:%S";

/** Race time as a FusionTime date string on race day. */
function stamp(t: number): string {
  const s = Math.max(0, Math.floor(START_SEC + t));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${DAY} ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

/** The same instant as milliseconds in local time, the way FusionTime parses it. */
export function stampMs(t: number): number {
  const s = Math.max(0, Math.floor(START_SEC + t));
  return new Date(2026, 11, 13, Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60).getTime();
}

export const TRACE_SCHEMA = [
  { name: "Time", type: "date", format: TIME_FORMAT },
  { name: "Driver", type: "string" },
  { name: "Gap", type: "number" },
];

export type FieldView = "top" | "all";

/** Cars shown on the trace: the top ten at T plus both Vantor cars and the rival, or everyone. */
export function traceCars(r: Race, order: number[], view: FieldView, rival: number): number[] {
  const first = [OURS[0], OURS[1], rival];
  const rest = (view === "top" ? order.slice(0, 10) : order).filter((i) => !first.includes(i));
  return [...first, ...rest];
}

/** One row per car per boundary, gap to the leader at that boundary. The x value is the leader's time there. */
export function traceRows(r: Race, T: number, cars: number[]): (string | number)[][] {
  const lead = leaderCross(r, T);
  const rows: (string | number)[][] = [];
  for (let k = 1; k < lead.length; k++) {
    const x = stamp(lead[k]);
    for (const i of cars) {
      const v = r.cars[i].cross[k];
      if (v === undefined || v > T) continue;
      rows.push([x, DRIVERS[i].code, Math.round((v - lead[k]) * 100) / 100]);
    }
  }
  return rows;
}

export function traceSource(
  table: unknown,
  r: Race,
  T: number,
  cars: number[],
  rival: number,
  windowFrom: number,
  windowTo: number,
  replay: number | null,
  mode: ChartMode,
  narrow: boolean,
) {
  const text = { "font-family": FONT, fill: COLOR.muted[mode], "font-size": 11 };
  const strong = { ...text, fill: ink(mode) };
  const marker = (color: string) => ({
    marker: { fill: color, stroke: color },
    "marker:hover": { fill: color, stroke: color },
    "marker-box": { fill: color, stroke: color },
    "marker-box:hover": { fill: color, stroke: color },
    "marker-notch": { fill: color, stroke: color },
    "marker-notch:hover": { fill: color, stroke: color },
    "marker-line": { stroke: color, opacity: 0.4 },
    "marker-line:hover": { stroke: color, opacity: 0.9 },
    text: strong,
    "text:hover": strong,
  });
  const band = (color: string) => ({ ...marker(color), "marker-line": { stroke: color, opacity: 0.12 }, "marker-line:hover": { stroke: color, opacity: 0.2 } });
  const palette = cars.map((i) => carColor(i, rival, mode));
  const shown = new Set(cars);
  const markers: object[] = [];
  for (const p of r.periods) {
    if (p.s !== "sc" && p.s !== "vsc") continue;
    if (p.from > T) continue;
    const end = Math.min(p.to ?? T, T);
    markers.push({
      start: stamp(p.from),
      end: stamp(Math.max(end, p.from + 1)),
      label: p.s === "sc" ? `Safety car from lap ${p.lap}` : `Virtual safety car from lap ${p.lap}`,
      timeFormat: TIME_FORMAT,
      type: "full",
      style: band(COLOR.rival[mode]),
    });
  }
  for (const p of r.pits) {
    if (p.t > T || !(p.car === OURS[0] || p.car === OURS[1] || p.car === rival)) continue;
    const pos = p.after === null ? `from P${p.before}` : p.after === p.before ? `held P${p.after}` : `P${p.before} to P${p.after}`;
    markers.push({
      start: stamp(p.t),
      label: `${DRIVERS[p.car].code} pit, lap ${p.lap}{br}${p.still.toFixed(1)} s stationary{br}${pos}`,
      timeFormat: TIME_FORMAT,
      style: marker(carColor(p.car, rival, mode)),
    });
  }
  for (const p of r.penalties) {
    if (p.t > T || !shown.has(p.car)) continue;
    markers.push({ start: stamp(p.t), label: `${p.secs} s penalty, ${DRIVERS[p.car].code}{br}Track limits`, timeFormat: TIME_FORMAT, style: marker(statusHex("watch", mode)) });
  }
  if (replay !== null) markers.push({ start: stamp(T), label: `Replay, end of lap ${replay}`, timeFormat: TIME_FORMAT, style: marker(ink(mode)) });
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: palette.join(","),
      animation: "0",
      style: { background: { fill: COLOR.surface[mode] }, canvas: { fill: COLOR.surface[mode], stroke: COLOR.grid[mode], "stroke-width": 1 } },
    },
    caption: { text: "" },
    legend: { enabled: "0" },
    series: "Driver",
    yAxis: [
      {
        plot: [{ value: "Gap", type: "line", connectNullData: true, style: { line: { "stroke-width": narrow ? 1.4 : 1.8 } } }],
        title: narrow ? "" : "Gap to leader",
        format: { suffix: " s" },
        style: { title: text, "tick-text": text, "grid-line": { stroke: COLOR.grid[mode] } },
      },
    ],
    xAxis: {
      plot: "Time",
      timemarker: markers,
      initialInterval: { from: stamp(windowFrom), to: stamp(windowTo) },
      outputTimeFormat: { second: "%H:%M:%S", minute: "%H:%M", hour: "%H:%M" },
      // Sectors land 28 to 35 s apart, so bins under a minute would leave some empty and break the lines.
      binning: { second: [], minute: [1, 2, 5, 10, 15, 30], hour: [1] },
      style: { "tick-text": text, "tick-mark": { stroke: COLOR.grid[mode] }, "label-context": { ...text, "font-size": 10 } },
    },
    navigator: {
      enabled: narrow ? 0 : 1,
      height: 46,
      outputTimeFormat: { minute: "%H:%M", hour: "%H:%M" },
      scrollbar: {
        style: {
          track: { fill: COLOR.grid[mode] },
          scroller: { fill: COLOR.track[mode] },
          button: { fill: COLOR.grid[mode] },
          arrow: { fill: COLOR.muted[mode] },
          grip: { fill: COLOR.muted[mode] },
        },
      },
      window: {
        style: {
          handle: { fill: COLOR.track[mode] },
          "handle-grip": { fill: COLOR.muted[mode] },
          mask: { fill: COLOR.b[mode], opacity: 0.08, stroke: COLOR.b[mode], "stroke-width": 1 },
        },
      },
    },
    crossline: { style: { line: { stroke: COLOR.b[mode], opacity: 0.5 } } },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" } },
    tooltip: {
      outputTimeFormat: { second: "%H:%M:%S", minute: "%H:%M:%S" },
      style: {
        container: {
          "background-color": mode === "dark" ? "#1b1e27" : "#14161d",
          border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`,
          "border-radius": "6px",
          padding: "8px",
          opacity: 1,
        },
        text: { "font-family": FONT, "font-size": "12px", color: "#e8ebf2" },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}

/* ------------------------------------------------------------------ */
/* Telemetry                                                           */
/* ------------------------------------------------------------------ */

/** Telemetry for a car at a share of the lap, shaped by its pace and the track status. */
function teleSample(pace: number, frac: number, track: Track, inPit: boolean, wobble: number): TelemetrySample {
  if (inPit) {
    const s = sampleAt(frac, 0.5, 80, wobble);
    return { ...s, speed: Math.min(80, s.speed), throttle: 22, brake: 0 };
  }
  if (track === "sc" || track === "red") return sampleAt(frac, (PROFILE_LAP / SC_LAP) * 1.05, 205, wobble);
  if (track === "vsc") return sampleAt(frac, 0.78, 240, wobble);
  return sampleAt(frac, pace, Infinity, wobble);
}

/** Current pace multiplier for a car, from its last green lap. */
function paceFactor(r: Race, i: number, T: number): number {
  const c = r.cars[i];
  const done = Math.floor(Math.max(0, boundaryAt(c, T)) / SECTORS);
  for (let lap = done; lap >= Math.max(2, done - 6); lap--) {
    if (!cleanLap(r, c, lap)) continue;
    const t = lapTime(c, lap);
    if (t) return PROFILE_LAP / t;
  }
  return PROFILE_LAP / 92.5;
}

export function liveSample(r: Race, i: number, dist: number, T: number): TelemetrySample & { frac: number } {
  const c = r.cars[i];
  const frac = (dist % SECTORS) / SECTORS;
  const pit = inPitAt(r, c, T);
  const lap = Math.floor(dist / SECTORS);
  return { ...teleSample(paceFactor(r, i, T), frac, trackAt(r, T), pit, ((lap * 37 + i * 11) % 13) / 13), frac };
}

/** Label a reading every 12.5 race seconds, or 25 on phones, so the history and the live feed line up. */
const teleLabelAt = (raceT: number, narrow: boolean) => (Math.round(raceT * 2) % (narrow ? 50 : 25) === 0 ? "1" : "0");

export function teleFeed(s: TelemetrySample, raceT: number, narrow: boolean): string {
  return `&label=${clock(raceT)}&showLabel=${teleLabelAt(raceT, narrow)}&value=${s.speed.toFixed(0)}|${s.throttle.toFixed(0)}|${s.brake.toFixed(0)}`;
}

export const TELE_POINTS = 150;

export function teleSource(history: { s: TelemetrySample; t: number }[], focus: number, mode: ChartMode, narrow: boolean) {
  const color = focus === OURS[0] ? COLOR.a[mode] : COLOR.b[mode];
  return {
    chart: {
      ...chartSkin(mode),
      // Room in the bottom 30 px for the trial watermark, clear of axis labels and data.
      chartBottomMargin: "30",
      animation: "0",
      refreshInterval: "0.1",
      updateInterval: "0.1",
      numDisplaySets: String(TELE_POINTS),
      showRealTimeValue: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "1.6",
      numDivLines: "3",
      labelDisplay: "none",
      pYAxisMinValue: "0",
      pYAxisMaxValue: "350",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "100",
      pYAxisName: narrow ? "" : "km/h",
      sYAxisName: narrow ? "" : "%",
      sNumberSuffix: "%",
      paletteColors: [color, COLOR.blue[mode], COLOR.pink[mode]].join(","),
      chartTopMargin: "8",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category: history.map((h) => ({ label: clock(h.t), showLabel: teleLabelAt(h.t, narrow) })) }],
    dataset: [
      { seriesname: "Speed", parentYAxis: "P", data: history.map((h) => ({ value: h.s.speed.toFixed(0) })) },
      { seriesname: "Throttle", parentYAxis: "S", data: history.map((h) => ({ value: h.s.throttle.toFixed(0) })) },
      { seriesname: "Brake", parentYAxis: "S", data: history.map((h) => ({ value: h.s.brake.toFixed(0) })) },
    ],
  };
}

export const RPM_COLOR: Pair = { dark: "#6b7385", light: "#9aa1b2" };

export type CornerView = "lap" | (typeof ZOOM_CORNERS)[number]["id"];

/** The five slowest corners, offered as zoom targets. */
export const ZOOM_CORNERS = [...CORNERS]
  .sort((a, b) => a.kmh - b.kmh)
  .slice(0, 5)
  .sort((a, b) => a.at - b.at);

function lapRange(view: CornerView): { from: number; to: number; step: number } {
  if (view === "lap") return { from: 0, to: 1, step: 50 / TRACK_M };
  const corner = CORNERS.find((c) => c.id === view) ?? CORNERS[0];
  const half = 320 / TRACK_M;
  return { from: corner.at - half, to: corner.at + half, step: 10 / TRACK_M };
}

export interface LapTraceInput {
  focus: number;
  lap: number | null;
  lapTime: number | null;
  lapTrack: Track;
  rival: number;
  rivalLap: number | null;
  rivalTime: number | null;
}

/** Speed, pedals, gear and RPM against distance for the focus car's last lap, with the rival's fastest lap on speed. */
export function lapTraceSource(input: LapTraceInput, view: CornerView, mode: ChartMode, narrow: boolean) {
  const { from, to, step } = lapRange(view);
  const points: number[] = [];
  for (let f = from; f <= to + 1e-9; f += step) points.push(f);
  const pace = input.lapTime ? PROFILE_LAP / input.lapTime : 1;
  const mine = points.map((f) => teleSample(pace, f, input.lapTrack, false, ((input.lap ?? 0) * 37 + input.focus * 11) % 13 / 13));
  const theirs = input.rivalTime ? points.map((f) => teleSample(PROFILE_LAP / (input.rivalTime ?? 92), f, "green", false, ((input.rivalLap ?? 0) * 37 + input.rival * 11) % 13 / 13)) : [];
  const meters = (f: number) => Math.round((((f % 1) + 1) % 1) * TRACK_M);
  const labelEvery = view === "lap" ? 20 : 16;
  const color = input.focus === OURS[0] ? COLOR.a[mode] : COLOR.b[mode];
  const me = DRIVERS[input.focus].code;
  const axisText = { titleFontColor: COLOR.muted[mode], axisLineColor: COLOR.grid[mode], tickColor: COLOR.grid[mode], divLineAlpha: "0" };
  return {
    chart: {
      ...chartSkin(mode),
      // Room in the bottom 30 px for the trial watermark, clear of axis labels and data.
      chartBottomMargin: "30",
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "1.6",
      labelDisplay: "none",
      allowSelection: "0",
      showAlternateHGridColor: "0",
      divLineAlpha: "6",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "10",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: [
      {
        category: points.map((f, n) => ({ label: `${meters(f)} m`, showLabel: n % labelEvery === 0 ? "1" : "0" })),
      },
    ],
    axis: [
      {
        title: narrow ? "" : "Speed, km/h",
        titlePos: "left",
        minValue: "0",
        maxValue: "350",
        numDivLines: "4",
        color,
        ...axisText,
        dataset: [
          { seriesname: input.lap ? `${me} lap ${input.lap}` : me, color, lineThickness: "2", data: mine.map((s) => ({ value: s.speed.toFixed(0) })) },
          ...(theirs.length
            ? [
                {
                  seriesname: `${DRIVERS[input.rival].code} fastest, lap ${input.rivalLap}`,
                  color: COLOR.rival[mode],
                  dashed: "1",
                  dashLen: "4",
                  lineThickness: "1.6",
                  data: theirs.map((s) => ({ value: s.speed.toFixed(0) })),
                },
              ]
            : []),
        ],
      },
      {
        title: narrow ? "" : "RPM",
        axisOnLeft: "1",
        minValue: "9000",
        maxValue: "12500",
        setAdaptiveYMin: "1",
        numDivLines: "3",
        color: COLOR.field[mode],
        ...axisText,
        showAxis: narrow ? "0" : "1",
        dataset: [{ seriesname: "RPM", color: RPM_COLOR[mode], alpha: "70", lineThickness: "1", data: mine.map((s) => ({ value: s.rpm.toFixed(0) })) }],
      },
      {
        title: narrow ? "" : "Pedals, %",
        axisOnLeft: "0",
        minValue: "0",
        maxValue: "100",
        numDivLines: "4",
        color: COLOR.blue[mode],
        ...axisText,
        showAxis: narrow ? "0" : "1",
        dataset: [
          { seriesname: "Throttle", color: COLOR.blue[mode], alpha: "75", lineThickness: "1.2", data: mine.map((s) => ({ value: s.throttle.toFixed(0) })) },
          { seriesname: "Brake", color: COLOR.pink[mode], alpha: "75", lineThickness: "1.2", data: mine.map((s) => ({ value: s.brake.toFixed(0) })) },
        ],
      },
      {
        title: narrow ? "" : "Gear",
        axisOnLeft: "0",
        minValue: "0",
        maxValue: "8",
        numDivLines: "3",
        color: COLOR.muted[mode],
        ...axisText,
        showAxis: narrow ? "0" : "1",
        dataset: [{ seriesname: "Gear", color: COLOR.muted[mode], lineThickness: "1.2", data: mine.map((s) => ({ value: String(s.gear) })) }],
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Tyre strategy Gantt                                                 */
/* ------------------------------------------------------------------ */

export function ganttSource(r: Race, T: number, order: number[], focus: number, rival: number, replay: boolean, mode: ChartMode, narrow: boolean) {
  const skin = chartSkin(mode);
  const lead = leaderCross(r, T);
  const nowLap = Math.min(LAPS, Math.floor((lead.length - 1) / SECTORS) + 1);
  const headBg = mode === "dark" ? "#1b1e27" : "#f4f5f8";
  const rows = order;
  const tasks: object[] = [];
  const milestones: object[] = [];
  rows.forEach((i, n) => {
    const c = r.cars[i];
    const pid = `p${i}`;
    const lapsDone = Math.floor(Math.max(0, boundaryAt(c, T)) / SECTORS);
    const endLap = c.out !== null && c.outT !== null && c.outT <= T ? c.out : Math.max(lapsDone, 0);
    c.stints.forEach((s, k) => {
      if (s.from > endLap + 1) return;
      const to = Math.min(s.to ?? endLap, endLap);
      if (to < s.from - 1) return;
      const color = COMPOUND_COLOR[s.c][mode];
      tasks.push({
        processId: pid,
        id: `${pid}s${k}`,
        start: ganttDate(s.from - 1),
        end: ganttDate(Math.max(to, s.from - 1) + (to < s.from ? 0.4 : 0)),
        color,
        alpha: "100",
        borderColor: color,
        tooltext: `${DRIVERS[i].name}{br}${COMPOUNDS[s.c].name}, laps ${s.from} to ${to}`,
      });
    });
    const running = c.out === null || (c.outT !== null && c.outT > T);
    if (!replay && running && !c.done) {
      // Predicted stints from the current plan, drawn faint with a star at each planned stop.
      let from = endLap + 1;
      let comp = c.stints[c.stints.length - 1].c;
      const plan = c.plan.filter((p) => p.lap >= endLap);
      for (const p of plan) {
        if (p.lap >= from) {
          tasks.push({ processId: pid, id: `${pid}f${p.lap}a`, start: ganttDate(from - 1), end: ganttDate(p.lap), color: COMPOUND_COLOR[comp][mode], alpha: "28", borderColor: COMPOUND_COLOR[comp][mode], borderAlpha: "70", tooltext: `Predicted: ${COMPOUNDS[comp].name} to lap ${p.lap}` });
        }
        milestones.push({ date: ganttDate(p.lap), taskId: `${pid}f${p.lap}a`, shape: "star", numSides: "5", radius: narrow ? "5" : "6", color: ink(mode), borderColor: COLOR.surface[mode], tooltext: `Predicted stop, lap ${p.lap}, to ${COMPOUNDS[p.c].name}` });
        from = p.lap + 1;
        comp = p.c;
      }
      if (from <= LAPS) {
        tasks.push({ processId: pid, id: `${pid}f${from}b`, start: ganttDate(from - 1), end: ganttDate(LAPS), color: COMPOUND_COLOR[comp][mode], alpha: "28", borderColor: COMPOUND_COLOR[comp][mode], borderAlpha: "70", tooltext: `Predicted: ${COMPOUNDS[comp].name} to the flag` });
      }
    }
    void n;
  });
  // Milestones need a task on the same row: pin them to the first predicted task.
  const valid = new Set(tasks.map((t) => (t as { id: string }).id));
  const ms = milestones.filter((m) => valid.has((m as { taskId: string }).taskId));
  const label = (i: number, n: number) => `${n + 1}  ${DRIVERS[i].code}${i === focus ? "  ◀" : ""}`;
  return {
    chart: {
      ...skin,
      // Room in the bottom 30 px for the trial watermark, clear of axis labels and data.
      chartBottomMargin: "30",
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "dd",
      ganttPaneDuration: String(LAPS),
      ganttPaneDurationUnit: "d",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showTaskName: "0",
      taskBarRoundRadius: "2",
      taskBarFillMix: "{light+0}",
      taskBarFillRatio: "100",
      showSlackAsFill: "0",
      categoryBgColor: headBg,
      gridBorderColor: COLOR.grid[mode],
      gridBorderAlpha: "100",
      gridResizeBarColor: COLOR.grid[mode],
      gridResizeBarThickness: "1",
      canvasBorderAlpha: "0",
      vGridColor: COLOR.grid[mode],
      vGridAlpha: "60",
      hoverBandAlpha: "0",
      showHoverEffect: "0",
      plottooltext: "$processName, $start to $end",
      animation: "0",
      baseFontSize: narrow ? "10" : "11",
    },
    categories: [
      {
        bgColor: headBg,
        fontColor: skin.labelFontColor,
        fontSize: narrow ? "10" : "11",
        align: "center",
        category: Array.from({ length: Math.ceil(LAPS / 10) }, (_, n) => {
          const a = n * 10;
          const b = Math.min(LAPS, a + 10);
          return { start: ganttDate(a), end: ganttDate(b), label: narrow ? String(a + 1) : `${a + 1} to ${b}`, bgColor: headBg, fontColor: skin.labelFontColor };
        }),
      },
    ],
    processes: {
      headerText: "Pos",
      headerBgColor: headBg,
      headerFontColor: skin.labelFontColor,
      headerFontSize: "11",
      headerAlign: "left",
      bgColor: headBg,
      fontColor: skin.valueFontColor,
      fontSize: narrow ? "10" : "11",
      align: "left",
      process: rows.map((i, n) => ({
        label: label(i, n),
        id: `p${i}`,
        bgColor: i === focus ? (mode === "dark" ? "#22263a" : "#ecebff") : headBg,
        fontColor: i === OURS[0] ? COLOR.a[mode] : i === OURS[1] ? COLOR.b[mode] : i === rival ? COLOR.rival[mode] : skin.valueFontColor,
        isBold: i === OURS[0] || i === OURS[1] ? "1" : "0",
      })),
    },
    tasks: { showLabels: "0", task: tasks },
    milestones: { milestone: ms },
    trendlines: [{ line: [{ start: ganttDate(nowLap - 1), displayValue: replay ? `Lap ${nowLap - 1}` : `Lap ${nowLap}`, color: ink(mode), thickness: "1", dashed: "1", alpha: "60" }] }],
  };
}

/* ------------------------------------------------------------------ */
/* Tyre and brake temperatures                                         */
/* ------------------------------------------------------------------ */

const TEMP_CODE_COLORS = (mode: ChartMode) => [
  { code: statusHex("critical", mode), minValue: "0.5", maxValue: "1.5", label: "Critical cold" },
  { code: statusHex("watch", mode), minValue: "1.5", maxValue: "2.5", label: "Watch cold" },
  { code: mode === "dark" ? "#2f6f58" : "#bfeedb", minValue: "2.5", maxValue: "3.5", label: "Just below" },
  { code: mode === "dark" ? "#1f9d63" : "#7ee0ad", minValue: "3.5", maxValue: "4.5", label: "In window" },
  { code: mode === "dark" ? "#2f6f58" : "#bfeedb", minValue: "4.5", maxValue: "5.5", label: "Just above" },
  { code: statusHex("watch", mode), minValue: "5.5", maxValue: "6.5", label: "Watch hot" },
  { code: statusHex("critical", mode), minValue: "6.5", maxValue: "7.5", label: "Critical hot" },
];

function tempCode(v: number, lo: number, hi: number, status: Status): number {
  const cold = v < lo;
  if (status === "critical") return cold ? 1 : 7;
  if (status === "watch") return cold ? 2 : 6;
  if (v < lo) return 3;
  if (v > hi) return 5;
  return 4;
}

const WHEELS = ["Front left", "Front right", "Rear left", "Rear right"];
const ZONES = ["Inner", "Middle", "Outer"];

export function tyreHeatSource(tyre: number[], compound: Compound, mode: ChartMode, narrow: boolean) {
  const [lo, hi] = COMPOUNDS[compound].window;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "1",
      valueFontColor: "#0b0c10",
      valueFontSize: narrow ? "11" : "12",
      valueFontBold: "1",
      showPlotBorder: "1",
      plotBorderThickness: "3",
      plotBorderColor: COLOR.surface[mode],
      plotBorderAlpha: "100",
      mapByPercent: "0",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      plotToolText: "<b>$rowLabel, $columnLabel</b>{br}$displayValue",
    },
    rows: { row: WHEELS.map((label, i) => ({ id: `w${i}`, label: narrow ? ["FL", "FR", "RL", "RR"][i] : label })) },
    columns: { column: ZONES.map((label, i) => ({ id: `z${i}`, label })) },
    dataset: [
      {
        data: tyre.map((v, n) => {
          const status = tyreStatusOf(v, compound);
          const arrow = v < lo ? "▼ " : v > hi ? "▲ " : "";
          return {
            rowid: `w${Math.floor(n / 3)}`,
            columnid: `z${n % 3}`,
            value: String(tempCode(v, lo, hi, status)),
            displayValue: `${arrow}${Math.round(v)}°`,
            tooltext: `<b>${WHEELS[Math.floor(n / 3)]}, ${ZONES[n % 3].toLowerCase()}</b>{br}${Math.round(v)} °C, window ${lo} to ${hi} °C{br}${status === "normal" ? (v < lo ? "Slightly cold" : v > hi ? "Slightly hot" : "In window") : status === "watch" ? "Watch" : "Critical"}`,
          };
        }),
      },
    ],
    colorRange: { gradient: "0", mapByCategory: "0", color: TEMP_CODE_COLORS(mode) },
  };
}

/** The four brake discs as one column chart over the operating window. */
export function brakesSource(brakes: number[], mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "1",
      valueFontColor: ink(mode),
      valueFontSize: "11",
      numberSuffix: "°",
      decimals: "0",
      yAxisMinValue: "200",
      yAxisMaxValue: "1300",
      numDivLines: "3",
      showYAxisValues: "0",
      divLineAlpha: "0",
      plotSpacePercent: "45",
      chartTopMargin: "14",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: brakes.map((v, w) => {
      const status = brakeStatusOf(v);
      return {
        label: ["FL", "FR", "RL", "RR"][w],
        value: String(Math.round(v)),
        color: status === "normal" ? (mode === "dark" ? "#1f9d63" : "#1fae6a") : statusHex(status, mode),
        tooltext: `${WHEELS[w]} disc, ${Math.round(v)} °C`,
      };
    }),
    trendlines: [
      {
        line: [{ startValue: String(BRAKE_WINDOW[0]), endValue: String(BRAKE_WINDOW[1]), isTrendZone: "1", color: COLOR.muted[mode], alpha: "14", displayValue: " " }],
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Sector matrix                                                       */
/* ------------------------------------------------------------------ */

export interface SectorCell {
  value: number | null;
  kind: "fastest" | "pb" | "slower" | "none";
}

/** Latest sector and lap times at T for every car, with fastest overall and personal bests up to T. */
export function sectorMatrix(r: Race, T: number, order: number[]): SectorCell[][] {
  const best: number[] = [Infinity, Infinity, Infinity, Infinity];
  const pb = new Map<number, number[]>();
  for (const c of r.cars) {
    const mine = [Infinity, Infinity, Infinity, Infinity];
    const k = boundaryAt(c, T);
    for (let b = 1; b <= k; b++) {
      const lap = Math.ceil(b / SECTORS);
      if (lap < 2) continue;
      const v = c.cross[b] - c.cross[b - 1];
      const s = (b - 1) % SECTORS;
      if (v < mine[s]) mine[s] = v;
      if (b % SECTORS === 0) {
        const lt = lapTime(c, lap);
        if (lt !== null && lt < mine[3]) mine[3] = lt;
      }
    }
    pb.set(c.i, mine);
    mine.forEach((v, s) => {
      if (v < best[s]) best[s] = v;
    });
  }
  return order.map((i) => {
    const c = r.cars[i];
    const k = boundaryAt(c, T);
    const mine = pb.get(i) ?? [];
    const cells: SectorCell[] = [];
    for (let s = 0; s < 4; s++) {
      let v: number | null = null;
      if (s < 3) {
        // The most recent completed sector with this index.
        for (let b = k; b >= 1; b--) {
          if ((b - 1) % SECTORS === s) {
            v = c.cross[b] - c.cross[b - 1];
            break;
          }
        }
      } else {
        const lap = Math.floor(k / SECTORS);
        v = lap >= 1 ? lapTime(c, lap) : null;
      }
      const out = c.outT !== null && c.outT <= T;
      if (v === null || out || v > (s < 3 ? 60 : 200)) {
        cells.push({ value: out ? null : v, kind: "none" });
        continue;
      }
      const kind = Math.abs(v - best[s]) < 0.0005 ? "fastest" : Math.abs(v - (mine[s] ?? Infinity)) < 0.0005 ? "pb" : "slower";
      cells.push({ value: v, kind });
    }
    return cells;
  });
}

const KIND_CODE = { fastest: 1, pb: 2, slower: 3, none: 4 } as const;
const KIND_LABEL = { fastest: "Fastest overall", pb: "Personal best", slower: "Slower than personal best", none: "No time" } as const;

export function sectorSource(cells: SectorCell[][], order: number[], focus: number, rival: number, mode: ChartMode, narrow: boolean) {
  const cols = ["S1", "S2", "S3", "Lap"];
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "1",
      valueFontColor: "#0b0c10",
      valueFontSize: narrow ? "10" : "11",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      plotBorderColor: COLOR.surface[mode],
      plotBorderAlpha: "100",
      mapByPercent: "0",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      labelFontSize: narrow ? "10" : "11",
      plotToolText: "<b>$rowLabel, $columnLabel</b>{br}$tlLabel",
    },
    rows: {
      row: order.map((i, n) => ({
        id: `r${i}`,
        label: `${n + 1} ${DRIVERS[i].code}${i === focus ? " ◀" : ""}`,
        color: i === OURS[0] ? COLOR.a[mode] : i === OURS[1] ? COLOR.b[mode] : i === rival ? COLOR.rival[mode] : undefined,
      })),
    },
    columns: { column: cols.map((label, s) => ({ id: `c${s}`, label })) },
    dataset: [
      {
        data: cells.flatMap((row, n) =>
          row.map((cell, s) => ({
            rowid: `r${order[n]}`,
            columnid: `c${s}`,
            value: String(KIND_CODE[cell.kind]),
            displayValue: cell.value === null ? "Out" : s === 3 ? lapClock(cell.value) : cell.value.toFixed(3),
            tlLabel: `${cell.value === null ? "No time" : s === 3 ? lapClock(cell.value) : `${cell.value.toFixed(3)} s`}, ${KIND_LABEL[cell.kind].toLowerCase()}`,
          })),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      color: [
        { code: SECTOR_COLOR.fastest[mode], minValue: "0.5", maxValue: "1.5", label: "Fastest overall" },
        { code: SECTOR_COLOR.pb[mode], minValue: "1.5", maxValue: "2.5", label: "Personal best" },
        { code: SECTOR_COLOR.slower[mode], minValue: "2.5", maxValue: "3.5", label: "Slower" },
        { code: SECTOR_COLOR.none[mode], minValue: "3.5", maxValue: "4.5", label: "No time" },
      ],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Pace consistency                                                    */
/* ------------------------------------------------------------------ */

/** Clean lap times per car over the laps in [fromLap, toLap]. */
export function paceSpread(r: Race, T: number, order: number[], laps: number): { car: number; times: number[] }[] {
  return order.map((i) => {
    const c = r.cars[i];
    const done = Math.floor(Math.max(0, boundaryAt(c, T)) / SECTORS);
    const times: number[] = [];
    for (let lap = done; lap >= 2 && times.length < laps && lap > done - laps - 6; lap--) {
      if (!cleanLap(r, c, lap)) continue;
      const t = lapTime(c, lap);
      if (t !== null) times.push(t);
    }
    return { car: i, times: times.reverse() };
  });
}

export function paceSource(rows: { car: number; times: number[] }[], focus: number, mode: ChartMode, narrow: boolean) {
  const color = focus === OURS[0] ? COLOR.a[mode] : COLOR.b[mode];
  return {
    chart: {
      ...chartSkin(mode),
      // Room in the bottom 30 px for the trial watermark, clear of axis labels and data.
      chartBottomMargin: "30",
      animation: "0",
      showLegend: "0",
      decimals: "2",
      numberSuffix: " s",
      showMean: "1",
      // A box plot scrolls by itself once a box gets narrower than 40 px. Every driver stays in view instead.
      numVisiblePlot: String(rows.length),
      setAdaptiveYMin: "1",
      meanIconShape: "polygon",
      meanIconSides: "2",
      meanIconRadius: "0",
      showAllOutliers: "1",
      outlierIconShape: "circle",
      outlierIconRadius: "2.5",
      upperBoxColor: mode === "dark" ? "#5b8def" : "#7ea6f2",
      lowerBoxColor: mode === "dark" ? "#3b5fae" : "#3b6fd8",
      upperWhiskerColor: COLOR.muted[mode],
      lowerWhiskerColor: COLOR.muted[mode],
      medianColor: ink(mode),
      plotSpacePercent: narrow ? "30" : "40",
      labelDisplay: narrow ? "rotate" : "auto",
      slantLabel: "1",
      labelFontSize: narrow ? "9" : "11",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      yAxisName: narrow ? "" : "Lap time",
      plotToolText: "<b>$label</b>{br}Median $median{br}Quartiles $Q1 to $Q3{br}Range $minDataValue to $maxDataValue",
    },
    categories: [{ category: rows.map((row) => ({ label: DRIVERS[row.car].code, ...(row.car === focus ? { labelFontColor: color, labelFontBold: "1" } : {}) })) }],
    dataset: [
      {
        seriesname: "Clean laps",
        data: rows.map((row) => ({ value: row.times.length >= 2 ? row.times.map((t) => t.toFixed(3)).join(",") : "" })),
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Energy                                                              */
/* ------------------------------------------------------------------ */

export function energySource(rows: Energy[], focus: number, mode: ChartMode, narrow: boolean) {
  const color = focus === OURS[0] ? COLOR.a[mode] : COLOR.b[mode];
  return {
    chart: {
      ...chartSkin(mode),
      // Room in the bottom 30 px for the trial watermark, clear of axis labels and data.
      chartBottomMargin: "30",
      animation: "0",
      showLegend: "0",
      decimals: "1",
      pYAxisName: narrow ? "" : "MJ per lap",
      sYAxisName: narrow ? "" : "Battery",
      sNumberSuffix: "%",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "100",
      pYAxisMinValue: "-10",
      pYAxisMaxValue: "10",
      numDivLines: "3",
      plotSpacePercent: "30",
      labelStep: rows.length > 24 ? String(Math.ceil(rows.length / 12)) : "1",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      drawAnchors: "0",
      lineThickness: "2",
      plotToolText: "Lap $label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category: rows.map((e) => ({ label: String(e.lap) })) }],
    dataset: [
      { seriesname: "Harvest, braking", color: mode === "dark" ? "#3dd68c" : "#1fae6a", data: rows.map((e) => ({ value: e.brake.toFixed(2) })) },
      { seriesname: "Harvest, lift and coast", color: mode === "dark" ? "#1f8f60" : "#7ee0ad", data: rows.map((e) => ({ value: e.coast.toFixed(2) })) },
      { seriesname: "Deployed", color: COLOR.pink[mode], data: rows.map((e) => ({ value: (-e.deploy).toFixed(2) })) },
      {
        seriesname: "Battery at lap end",
        parentYAxis: "S",
        renderAs: "line",
        color,
        lineThickness: "2.5",
        drawAnchors: "1",
        anchorRadius: "3",
        anchorBgColor: color,
        anchorBorderColor: COLOR.surface[mode],
        data: rows.map((e) => ({ value: e.soc.toFixed(0) })),
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Pit rejoin predictor                                                */
/* ------------------------------------------------------------------ */

export const REJOIN_MAX = 10;

export const rejoinStatus = (gap: number): Status => (Math.abs(gap) < 1 ? "critical" : Math.abs(gap) < 2.5 ? "watch" : "normal");
export const REJOIN_WORD: Record<Status, string> = { critical: "Traffic", watch: "Close", normal: "Clear", offline: "No data" };


/* ------------------------------------------------------------------ */
/* Track position                                                      */
/* ------------------------------------------------------------------ */

const OUTLINE_POINTS = OUTLINE.filter((_, i) => i % 4 === 0).concat([OUTLINE[0]]);

export function trackSource(r: Race, T: number, order: number[], focus: number, rival: number, mode: ChartMode, narrow: boolean) {
  const lead = order[0];
  const pos = new Map(order.map((i, n) => [i, n + 1]));
  const items = r.cars
    .filter((c) => !(c.outT !== null && c.outT <= T))
    .map((c) => {
      const d = distAt(c, T, r.t);
      const frac = (d % SECTORS) / SECTORS;
      const pit = inPitAt(r, c, T);
      const p = pointAt(pit ? Math.min(frac, 0.06) - 0.03 : frac, pit ? 2.6 : 0);
      return { c, p, pit };
    });
  const mark = (i: number) => i === OURS[0] || i === OURS[1] || i === rival || i === lead;
  const car = (x: (typeof items)[number], color: string, radius: number) => ({
    x: x.p.x.toFixed(2),
    y: x.p.y.toFixed(2),
    displayValue: mark(x.c.i) ? DRIVERS[x.c.i].code : " ",
    tooltext: `P${pos.get(x.c.i)} ${DRIVERS[x.c.i].name}${x.pit ? ", in the pit lane" : ""}`,
    anchorBgColor: color,
    anchorBorderColor: COLOR.surface[mode],
    anchorRadius: String(radius),
    id: `car${x.c.i}`,
  });
  const sectorMarks = SECTOR_AT.slice(0, 3).map((f, s) => {
    const p = pointAt(f);
    return { x: p.x.toFixed(2), y: p.y.toFixed(2), displayValue: s === 0 ? "Start" : `S${s + 1}`, tooltext: s === 0 ? "Start and finish, sector 1 begins" : `Sector ${s + 1} begins` };
  });
  const field = items.filter((x) => !(x.c.i === OURS[0] || x.c.i === OURS[1] || x.c.i === rival));
  const highlight = items.filter((x) => x.c.i === OURS[0] || x.c.i === OURS[1] || x.c.i === rival).sort((a) => (a.c.i === focus ? 1 : -1));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "100",
      yAxisMinValue: "0",
      yAxisMaxValue: "63",
      showYAxisValues: "0",
      showXAxisValues: "0",
      numDivLines: "0",
      numVDivLines: "0",
      divLineAlpha: "0",
      vDivLineAlpha: "0",
      showValues: "1",
      valueFontSize: narrow ? "10" : "11",
      valueFontBold: "1",
      valueFontColor: ink(mode),
      valuePosition: "above",
      chartTopMargin: "4",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      canvasPadding: "6",
      showFormBtn: "0",
      showRestoreBtn: "0",
      drawCrossLine: "0",
      plotToolText: "$displayValue",
    },
    dataset: [
      {
        seriesname: "Track",
        drawLine: "1",
        lineThickness: narrow ? "7" : "10",
        color: COLOR.track[mode],
        anchorRadius: "0",
        anchorAlpha: "0",
        showValues: "0",
        data: OUTLINE_POINTS.map((p) => ({ x: p.x.toFixed(2), y: p.y.toFixed(2), tooltext: " " })),
      },
      {
        seriesname: "Sectors",
        anchorSides: "4",
        anchorRadius: "4",
        anchorBgColor: COLOR.muted[mode],
        anchorBorderColor: COLOR.surface[mode],
        valueFontColor: COLOR.muted[mode],
        data: sectorMarks,
      },
      { seriesname: "Field", anchorSides: "36", data: field.map((x) => car(x, x.c.i === lead ? ink(mode) : mode === "dark" ? "#7b8296" : "#8b93a7", narrow ? 4 : 5)) },
      { seriesname: "Watched", anchorSides: "36", data: highlight.map((x) => car(x, carColor(x.c.i, rival, mode), x.c.i === focus ? (narrow ? 7 : 8) : narrow ? 5 : 6)) },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Weather                                                             */
/* ------------------------------------------------------------------ */

export function wxFeed(w: Weather): string {
  return `&label=${clock(w.t).slice(0, 5)}&value=${w.air.toFixed(1)}|${w.track.toFixed(1)}|${w.rain.toFixed(0)}`;
}

export function wxSource(rows: Weather[], mode: ChartMode, narrow: boolean) {
  const every = Math.max(1, Math.round(rows.length / (narrow ? 4 : 7)));
  return {
    chart: {
      ...chartSkin(mode),
      // Room in the bottom 30 px for the trial watermark, clear of axis labels and data.
      chartBottomMargin: "30",
      animation: "0",
      refreshInterval: "30",
      updateInterval: "30",
      numDisplaySets: String(Math.max(rows.length, 10)),
      showRealTimeValue: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      numDivLines: "3",
      labelDisplay: "none",
      pYAxisMinValue: "10",
      pYAxisMaxValue: "50",
      sYAxisMinValue: "0",
      sYAxisMaxValue: "100",
      pNumberSuffix: "°",
      sNumberSuffix: "%",
      pYAxisName: narrow ? "" : "°C",
      sYAxisName: narrow ? "" : "Rain chance",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category: rows.map((w, n) => ({ label: clock(w.t).slice(0, 5), showLabel: n % every === 0 ? "1" : "0" })) }],
    dataset: [
      { seriesname: "Air", parentYAxis: "P", color: COLOR.blue[mode], data: rows.map((w) => ({ value: w.air.toFixed(1) })) },
      { seriesname: "Track", parentYAxis: "P", color: COLOR.rival[mode], data: rows.map((w) => ({ value: w.track.toFixed(1) })) },
      { seriesname: "Rain next 30 min", parentYAxis: "S", color: COLOR.b[mode], dashed: "1", data: rows.map((w) => ({ value: w.rain.toFixed(0) })) },
    ],
  };
}

/** Weather samples in the window ending at T, thinned to keep the chart light. */
export function wxWindow(all: Weather[], T: number, seconds: number): Weather[] {
  const from = T - seconds;
  const rows = all.filter((w) => w.t <= T && w.t >= from);
  if (rows.length <= 140) return rows;
  const step = Math.ceil(rows.length / 140);
  return rows.filter((_, n) => n % step === 0 || n === rows.length - 1);
}
