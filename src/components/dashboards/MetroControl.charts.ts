/**
 * Chart configuration builders for the metro control centre. Pure functions of the frame,
 * so the component can redraw a chart from any recorded moment.
 */
import { statusHex, toneHex, type Status } from "@/components/dashboards/kit";
import { rng } from "@/lib/data";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  clock,
  DAY,
  demandFactor,
  demandRate,
  LINES,
  loopPos,
  STATIONS,
  SUB_RATING,
  trackOf,
  trainNumber,
  TRAIN_LINE,
  TUNNELS,
  type Line,
} from "@/components/dashboards/MetroControl.net";
import {
  CROWD_SAFE,
  CROWD_WATCH,
  lateStatus,
  SMOKE_ALARM,
  SMOKE_WATCH,
  STEP_IDS,
  TEMP_ALARM,
  TEMP_WATCH,
  tunnelStatus,
  type Bucket,
  type Frame,
  type Headway,
  type Incident,
  type StepId,
  type ToolId,
} from "@/components/dashboards/MetroControl.sim";

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const tile = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const dim = (mode: ChartMode) => (mode === "dark" ? "#9098aa" : "#5a6175");
const rule = (mode: ChartMode) => (mode === "dark" ? "#353b4a" : "#d5dae4");
const pad = (n: number) => String(n).padStart(2, "0");

/** Line identity colours. Kept clear of the status green, amber and red. */
export const LINE_COLORS: Record<ChartMode, string[]> = {
  dark: ["#5b8def", "#a48bff", "#a3abbd", "#e86bd8"],
  light: ["#3f6fd8", "#6d4bff", "#5f6779", "#b8329f"],
};

export const SERIES = {
  entries: { dark: "#5b8def", light: "#3f6fd8" },
  exits: { dark: "#b9a8ff", light: "#7c5cff" },
  planned: { dark: "#6a7186", light: "#9aa1b3" },
  brand: { dark: "#b9a8ff", light: "#6d4bff" },
  detrain: { dark: "#5fdcc0", light: "#0f9f8f" },
} as const;

const quiet = {
  animation: "0",
  showValues: "0",
  showLegend: "0",
  chartTopMargin: "6",
  // The trial watermark sits bottom left. Keep axis labels clear of it.
  chartBottomMargin: "18",
  chartLeftMargin: "2",
  chartRightMargin: "6",
};

/* ---------------------------------------------------------------- schematic */

/** Vertical centre of each line's track on the schematic, in axis units. */
const BAND_Y = [84, 60, 36, 12];
const ROW = 3.6;
const X0 = 8;
const X1 = 98.5;

/** Schematic x of a km position on a line: stations are evenly spaced, trains interpolate between them. */
function schematicX(line: Line, km: number): number {
  const { km: ks, n } = line;
  let a = 0;
  while (a < n - 2 && ks[a + 1] < km) a++;
  const span = ks[a + 1] - ks[a] || 1;
  const f = Math.max(0, Math.min(1, (km - ks[a]) / span));
  return X0 + ((a + f) / (n - 1)) * (X1 - X0);
}

export interface Gap {
  line: number;
  dir: 0 | 1;
  /** Track km where the gap starts and ends. */
  from: number;
  to: number;
  minutes: number;
}

/** Gaps in service: stretches where trains are more than twice the scheduled spacing apart. */
export function gapsOf(frame: Frame): Gap[] {
  const out: Gap[] = [];
  for (const line of LINES) {
    const spacing = (2 * line.length) / line.trains;
    const speed = (2 * line.length) / line.cycle;
    for (const dir of [0, 1] as const) {
      const kms: number[] = [];
      for (let j = 0; j < line.trains; j++) {
        const s = frame.pos[line.trainFrom + j];
        if (Number.isNaN(s)) continue;
        const tr = trackOf(line, s);
        if (tr.dir === dir) kms.push(tr.km);
      }
      kms.sort((a, b) => a - b);
      for (let i = 0; i + 1 < kms.length; i++) {
        const d = kms[i + 1] - kms[i];
        if (d > 2 * spacing) out.push({ line: line.id, dir, from: kms[i], to: kms[i + 1], minutes: d / speed / 60 });
      }
    }
  }
  return out;
}

export interface Picked {
  train: number | null;
  station: number | null;
  tunnel: number | null;
  focus: number;
}

function trainShape(status: Status, held: number, selected: boolean) {
  const grow = selected ? 1.25 : 1;
  if (held) return { shape: "rect", width: String(Math.round(11 * grow)), height: String(Math.round(11 * grow)) };
  if (status === "critical") return { shape: "polygon", numSides: "4", radius: String(Math.round(7.5 * grow)) };
  if (status === "watch") return { shape: "polygon", numSides: "3", radius: String(Math.round(7.5 * grow)) };
  return { shape: "circle", radius: String(Math.round(5.5 * grow)) };
}

const LATE_WORD = (s: number) => (s <= 60 ? "on time" : `${Math.round(s / 60)} min late`);

/** The hero line diagram as a drag-node chart: stations as nodes, sections as links, trains as markers. */
export function schematicSource(frame: Frame, mode: ChartMode, picked: Picked, narrow: boolean) {
  const lineColors = LINE_COLORS[mode];
  const gaps = gapsOf(frame);
  const nodes: object[] = [];
  const labels: object[] = [];
  const connectors: object[] = [];
  const watchHex = statusHex("watch", mode);

  for (const line of LINES) {
    const y0 = BAND_Y[line.id];
    const color = lineColors[line.id];
    const focus = picked.focus === line.id;
    labels.push({
      text: line.code,
      x: "3.2",
      y: String(y0),
      fontSize: narrow ? "10" : "11",
      color: focus ? surface(mode) : color,
      bgColor: focus ? color : undefined,
      borderColor: color,
      borderThickness: "1",
      padding: "3",
      allowDrag: "0",
    });
    for (let a = 0; a < line.n; a++) {
      const st = STATIONS[line.first + a];
      const x = X0 + (a / (line.n - 1)) * (X1 - X0);
      const dOut = frame.dens[st.id * 3];
      const dIn = frame.dens[st.id * 3 + 1];
      const worst = Math.max(dOut, dIn);
      const crowd: Status = worst >= CROWD_SAFE ? "critical" : worst >= CROWD_WATCH ? "watch" : "normal";
      const sel = picked.station === st.id;
      nodes.push({
        id: `s${st.id}`,
        label: "",
        x: x.toFixed(2),
        y: String(y0),
        shape: "circle",
        radius: sel ? "6.5" : crowd !== "normal" ? "5.5" : "4",
        color: crowd === "normal" ? surface(mode) : statusHex(crowd, mode),
        alpha: "100",
        borderColor: sel ? ink(mode) : color,
        borderThickness: sel ? "2.5" : "1.8",
        allowDrag: "0",
        toolText: `<b>${st.name}</b>, ${line.name}{br}Platforms ${dOut.toFixed(1)} and ${dIn.toFixed(1)} people per m²${crowd !== "normal" ? `{br}${crowd === "critical" ? "Above the safe level" : "Busy"}` : ""}{br}Click for crowding, assets and CCTV`,
      });
      // Long lines stagger their labels so neighbours don't touch.
      const low = line.n > 30 && a % 2 === 1;
      labels.push({
        text: st.code,
        x: x.toFixed(2),
        y: String(y0 - (low ? 10.6 : 7.4)),
        fontSize: narrow ? "9" : "9.5",
        color: sel ? ink(mode) : dim(mode),
        allowDrag: "0",
      });
      if (a < line.n - 1) {
        const tunnel = TUNNELS.findIndex((t) => t.line === line.id && t.a === a);
        const isolated = tunnel >= 0 && frame.volt[tunnel] === 0;
        const smoky = tunnel >= 0 && tunnelStatus(frame.smoke[tunnel], frame.temp[tunnel]) === "critical";
        const kmA = line.km[a];
        const kmB = line.km[a + 1];
        const gap = gaps.some((g) => g.line === line.id && g.from <= kmA + 0.05 && g.to >= kmB - 0.05);
        connectors.push({
          from: `s${st.id}`,
          to: `s${st.id + 1}`,
          color: isolated ? statusHex("offline", mode) : smoky ? statusHex("critical", mode) : gap ? watchHex : color,
          alpha: isolated ? "90" : "85",
          strength: smoky ? "2" : gap ? "1.6" : "1",
          dashed: isolated ? "1" : "0",
          dashLen: "4",
          dashGap: "3",
          arrowAtStart: "0",
          arrowAtEnd: "0",
          label: "",
          toolText: `${st.name} to ${STATIONS[st.id + 1].name}${isolated ? "{br}Traction power off" : ""}${gap ? "{br}Gap in service" : ""}`,
        });
      }
    }
  }

  // Gap labels sit in the empty stretch of the train row.
  for (const g of gaps) {
    const line = LINES[g.line];
    const xa = schematicX(line, g.from);
    const xb = schematicX(line, g.to);
    if (xb - xa < (narrow ? 9 : 7)) continue;
    nodes.push({
      id: `g${g.line}-${g.dir}-${g.from.toFixed(1)}`,
      label: `Gap ${Math.round(g.minutes)} min`,
      x: ((xa + xb) / 2).toFixed(2),
      y: String(BAND_Y[g.line] + (g.dir === 0 ? ROW : -ROW)),
      shape: "rect",
      width: "62",
      height: "15",
      radius: "40",
      color: mode === "dark" ? "#3a2a0d" : "#fff1d6",
      alpha: "100",
      borderColor: watchHex,
      borderThickness: "1",
      allowDrag: "0",
      toolText: `Gap in service, ${line.name}{br}About ${Math.round(g.minutes)} min between trains`,
    });
  }

  // Tunnel sections: click one to arm the emergency tools for it.
  TUNNELS.forEach((tun, i) => {
    const line = LINES[tun.line];
    const x = X0 + ((tun.a + 0.5) / (line.n - 1)) * (X1 - X0);
    const status = tunnelStatus(frame.smoke[i], frame.temp[i]);
    const armed = frame.armed === i || picked.tunnel === i;
    const off = frame.volt[i] === 0;
    nodes.push({
      id: `x${i}`,
      label: off ? `${tun.code} off` : tun.code,
      x: x.toFixed(2),
      y: String(BAND_Y[tun.line]),
      shape: "rect",
      width: off ? "38" : "24",
      height: "14",
      radius: "30",
      color: status === "critical" ? (mode === "dark" ? "#5a1d26" : "#fde2e5") : status === "watch" ? (mode === "dark" ? "#3a2a0d" : "#fff1d6") : tile(mode),
      alpha: "100",
      borderColor: armed ? SERIES.brand[mode] : status !== "normal" ? statusHex(status, mode) : rule(mode),
      borderThickness: armed ? "2.2" : "1.2",
      allowDrag: "0",
      toolText: `<b>Tunnel ${tun.code}</b>, ${tun.name}{br}Smoke ${frame.smoke[i].toFixed(1)} %/m, ${frame.temp[i].toFixed(0)} °C${off ? "{br}Traction power off" : ""}{br}Click to arm the emergency tools`,
    });
  });

  // Trains: outbound above the track, inbound below. Shape and colour both carry lateness.
  for (let id = 0; id < frame.pos.length; id++) {
    const s = frame.pos[id];
    if (Number.isNaN(s)) continue;
    const line = LINES[TRAIN_LINE[id]];
    const tr = trackOf(line, s);
    const x = schematicX(line, tr.km);
    const late = frame.late[id];
    const held = frame.held[id];
    const status: Status = held === 2 ? "critical" : lateStatus(late);
    const sel = picked.train === id;
    nodes.push({
      id: `t${id}`,
      label: "",
      x: x.toFixed(2),
      y: String(BAND_Y[line.id] + (tr.dir === 0 ? ROW : -ROW)),
      ...trainShape(status, held, sel),
      color: statusHex(status, mode),
      alpha: "100",
      borderColor: sel ? ink(mode) : surface(mode),
      borderThickness: sel ? "2.5" : "1.2",
      allowDrag: "0",
      toolText: `<b>${trainNumber(id)}</b>, ${line.name}{br}${held === 2 ? "Stopped in the section" : held === 1 ? "Held at a station" : LATE_WORD(late)}, load ${frame.load[id]}%{br}Click for driver and next stops`,
    });
  }

  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      viewMode: "1",
      enableLink: "0",
      showFormBtn: "0",
      showRestoreBtn: "0",
      is3D: "0",
      use3DLighting: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "100",
      yAxisMinValue: "2",
      yAxisMaxValue: "92",
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLimits: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      numVDivLines: "0",
      showVDivLines: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderThickness: "1.8",
      plotBorderAlpha: "100",
      baseFontSize: narrow ? "9" : "10",
      baseFontColor: ink(mode),
      valueFontColor: ink(mode),
      valueFontSize: "9",
      chartTopMargin: "4",
      // The trial watermark sits in the bottom 28 px, under the last line's station codes.
      chartBottomMargin: "28",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      canvasPadding: "0",
    },
    // Drag-node reads border thickness and alpha per dataset, not per node.
    dataset: [{ showPlotBorder: "1", plotBorderThickness: "1.8", plotBorderAlpha: "100", data: nodes }],
    connectors: [{ stdThickness: "4", connector: connectors }],
    labels: { label: labels },
  };
}

/* ---------------------------------------------------------------- train graph */

/** Frame at or just before time t, by binary search. */
export function frameAt(frames: Frame[], t: number): Frame | null {
  let lo = 0;
  let hi = frames.length - 1;
  if (hi < 0 || frames[0].t > t) return null;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return frames[lo];
}

export interface GraphWindow {
  from: number;
  to: number;
  now: number;
  step: number;
}

/** Planned against actual train paths for one line: time across, distance along the line up. */
export function trainGraphSource(frames: Frame[], t0: Float64Array, line: Line, dir: 0 | 1, w: GraphWindow, mode: ChartMode, narrow: boolean) {
  const times: number[] = [];
  for (let t = w.from; t <= w.to + 0.5; t += w.step) times.push(t);
  const picks = times.map((t) => (t <= w.now ? frameAt(frames, t) : null));
  const actual: object[] = [];
  const planned: object[] = [];
  // One direction only: a train's line breaks while it runs the other way.
  const kmOf = (s: number) => {
    const tr = trackOf(line, s);
    return tr.dir === dir ? tr.km.toFixed(2) : "";
  };
  for (let j = 0; j < line.trains; j++) {
    const id = line.trainFrom + j;
    const plan = times.map((t, i) => {
      const f = picks[i];
      const s = f ? f.plan[id] : loopPos(line, t - t0[id]);
      return kmOf(s);
    });
    const act = times.map((_, i) => {
      const f = picks[i];
      if (!f) return "";
      const s = f.pos[id];
      return Number.isNaN(s) ? "" : kmOf(s);
    });
    const last = picks.filter(Boolean).at(-1) as Frame | undefined;
    const status = last && !Number.isNaN(last.pos[id]) ? (last.held[id] === 2 ? "critical" : lateStatus(last.late[id])) : "offline";
    if (plan.every((v) => v === "")) continue;
    planned.push({ seriesname: `${trainNumber(id)} planned`, color: SERIES.planned[mode], alpha: "70", dashed: "1", dashLen: "3", dashGap: "3", lineThickness: "1", data: plan.join("|") });
    if (act.some((v) => v !== "")) actual.push({ seriesname: trainNumber(id), color: status === "normal" ? LINE_COLORS[mode][line.id] : statusHex(status as Status, mode), lineThickness: "2", data: act.join("|") });
  }
  const terminus = line.ends[0];
  const refs = [0, Math.round((line.n - 1) / 4), Math.round((line.n - 1) / 2), Math.round((3 * (line.n - 1)) / 4), line.n - 1];
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      compactDataMode: "1",
      dataSeparator: "|",
      drawAnchors: "0",
      allowPinMode: "0",
      showToolBarButtonTooltext: "1",
      yAxisMinValue: "0",
      yAxisMaxValue: line.length.toFixed(1),
      numDivLines: "5",
      yAxisName: narrow ? "" : `km from ${terminus}`,
      yAxisNameFontSize: "11",
      showYAxisValues: "1",
      forceYAxisValueDecimals: "0",
      showLegend: "0",
      showToolTip: "1",
      plotToolText: "$seriesName, $label, $dataValue km",
      pixelsPerLabel: narrow ? "70" : "84",
      // The whole window on screen at once, so the zoom line never needs its scroll bar until someone zooms in.
      pixelsPerPoint: "0",
      displayStartIndex: "1",
      displayEndIndex: String(times.length),
      // The zoom track can't be hidden. Drawn flat in the panel's own colours, it reads as the zoom control it is.
      scrollColor: rule(mode),
      scrollHeight: "10",
      scrollShowButtons: "0",
      flatScrollBars: "1",
      chartRightMargin: narrow ? "8" : "64",
      chartBottomMargin: "30",
    },
    categories: [{ category: times.map((t) => clock(t)).join("|") }],
    dataset: [...planned, ...actual],
    trendlines: [
      {
        line: refs.map((a) => ({
          startValue: line.km[a].toFixed(2),
          displayValue: narrow ? " " : STATIONS[line.first + a].code,
          color: dim(mode),
          alpha: "35",
          thickness: "1",
          valueOnRight: "1",
        })),
      },
    ],
  };
}

/** For the 24 h view: trains running against the timetable on one line, every 5 minutes. */
export function trainCountSource(buckets: Bucket[], line: Line, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      compactDataMode: "1",
      dataSeparator: "|",
      drawAnchors: "0",
      allowPinMode: "0",
      yAxisMinValue: "0",
      yAxisName: narrow ? "" : "Trains",
      yAxisNameFontSize: "11",
      showLegend: "0",
      plotToolText: "$seriesName, $label, $dataValue trains",
    },
    categories: [{ category: buckets.map((b) => clock(b.t)).join("|") }],
    dataset: [
      { seriesname: "Timetable", color: SERIES.planned[mode], dashed: "1", dashLen: "4", dashGap: "3", lineThickness: "2", data: buckets.map((b) => b.planned[line.id]).join("|") },
      { seriesname: "Running", color: LINE_COLORS[mode][line.id], lineThickness: "2", data: buckets.map((b) => b.running[line.id]).join("|") },
    ],
  };
}

/* ---------------------------------------------------------------- headways */

function sampleValues(values: number[], max = 260): string {
  if (!values.length) return "";
  const stride = Math.max(1, Math.ceil(values.length / max));
  const out: string[] = [];
  for (let i = 0; i < values.length; i += stride) out.push((values[i] / 60).toFixed(2));
  return out.join(",");
}

export interface BoxGroup {
  label: string;
  scheduled: number;
  actual: number[];
}

/** Live and 1 h: one group per line over the window. */
export function headwayGroups(headways: Headway[][], from: number, to: number): BoxGroup[] {
  return LINES.map((line) => ({
    label: line.code,
    scheduled: line.headway,
    actual: headways[line.id].filter((h) => h.t > from && h.t <= to).map((h) => h.v),
  }));
}

/** 24 h: one group per hour for a line. Hours before the page opened come from the day's pattern. */
export function headwayByHour(headways: Headway[][], line: Line, now: number, seed: number): BoxGroup[] {
  const out: BoxGroup[] = [];
  const endHour = Math.floor(now / 3600);
  for (let h = endHour - 23; h <= endHour; h++) {
    const mid = h * 3600 + 1800;
    if (demandRate(mid) <= 0) continue;
    const live = headways[line.id].filter((x) => x.t >= h * 3600 && x.t < (h + 1) * 3600).map((x) => x.v);
    const off = 1 + Math.max(0, 1 - demandFactor(mid)) * 0.9;
    const scheduled = live.length >= 20 ? line.headway : line.headway * off;
    let actual = live;
    if (live.length < 20) {
      const r = rng(seed * 977 + line.id * 131 + ((h % 24) + 24));
      actual = Array.from({ length: 60 }, () => {
        const g = (r() + r() + r() - 1.5) * 0.28;
        return scheduled * Math.max(0.35, 1 + g + (r() < 0.04 ? 0.9 + r() : 0));
      });
    }
    out.push({ label: pad(((h % 24) + 24) % 24), scheduled, actual });
  }
  return out;
}

export function headwaySource(groups: BoxGroup[], mode: ChartMode, narrow: boolean, unit: string) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "0",
      chartBottomMargin: "34",
      yAxisName: narrow ? "" : "Minutes between trains",
      yAxisNameFontSize: "11",
      yAxisMinValue: "0",
      showMean: "0",
      showSD: "0",
      showAllOutliers: "0",
      plotSpacePercent: groups.length > 8 ? "30" : "45",
      // Every group on screen: FusionCharts would otherwise scroll the plot once boxes get narrow. It counts each box, two to a group.
      numVisiblePlot: String(groups.length * 2),
      drawCustomLegendIcon: "0",
      upperWhiskerColor: dim(mode),
      lowerWhiskerColor: dim(mode),
      upperWhiskerThickness: "1",
      lowerWhiskerThickness: "1",
      showPlotBorder: "0",
      plotToolText: `<b>$seriesName, $label ${unit}</b>{br}Median $median min{br}Middle half $Q1 to $Q3 min{br}Range $minDataValue to $maxDataValue min`,
      labelFontSize: narrow ? "10" : "11",
    },
    categories: [{ category: groups.map((g) => ({ label: g.label })) }],
    dataset: [
      {
        seriesname: "Scheduled",
        upperBoxColor: SERIES.planned[mode],
        lowerBoxColor: SERIES.planned[mode],
        data: groups.map((g) => ({ value: [g.scheduled, g.scheduled, g.scheduled, g.scheduled, g.scheduled].map((v) => (v / 60).toFixed(2)).join(",") })),
      },
      {
        seriesname: "Actual",
        upperBoxColor: mode === "dark" ? "#8a6cff" : "#7c5cff",
        lowerBoxColor: mode === "dark" ? "#5b8def" : "#4c7be8",
        data: groups.map((g) => ({ value: sampleValues(g.actual) || (g.scheduled / 60).toFixed(2) })),
      },
    ],
  };
}

/* ---------------------------------------------------------------- crowding heat map */

const HEAT: Record<ChartMode, { code: string; max: number; label: string }[]> = {
  dark: [
    { code: "#1d2334", max: 0.5, label: "Under 0.5" },
    { code: "#273763", max: 1, label: "0.5 to 1" },
    { code: "#3a55a0", max: CROWD_WATCH, label: "1 to 1.5" },
    { code: "#9a6410", max: CROWD_SAFE, label: "1.5 to 2, busy" },
    { code: "#b8303d", max: 9, label: "2 and over, above safe" },
  ],
  light: [
    { code: "#eef1f8", max: 0.5, label: "Under 0.5" },
    { code: "#d3ddf3", max: 1, label: "0.5 to 1" },
    { code: "#a3b7e6", max: CROWD_WATCH, label: "1 to 1.5" },
    { code: "#f6c873", max: CROWD_SAFE, label: "1.5 to 2, busy" },
    { code: "#f19aa3", max: 9, label: "2 and over, above safe" },
  ],
};

export const heatKey = (mode: ChartMode) => HEAT[mode].map((h) => ({ color: h.code, label: h.label }));

export function heatSource(frame: Frame, line: Line, mode: ChartMode, narrow: boolean) {
  const [back, out] = line.ends;
  const kinds = [
    { id: "o", label: narrow ? `To ${out}` : `Platform to ${out}`, offset: 0 },
    { id: "i", label: narrow ? `To ${back}` : `Platform to ${back}`, offset: 1 },
    { id: "h", label: "Ticket hall", offset: 2 },
  ];
  const stations = Array.from({ length: line.n }, (_, a) => STATIONS[line.first + a]);
  const data: object[] = [];
  for (const st of stations) {
    for (const k of kinds) {
      const terminusUnused = (st.idx === 0 && k.offset === 1) || (st.idx === line.n - 1 && k.offset === 0);
      const v = frame.dens[st.id * 3 + k.offset];
      const word = k.offset === 2 ? "" : v >= CROWD_SAFE ? ", above the safe level" : v >= CROWD_WATCH ? ", busy" : "";
      data.push({
        rowid: narrow ? `s${st.id}` : k.id,
        columnid: narrow ? k.id : `s${st.id}`,
        value: terminusUnused ? "0" : v.toFixed(2),
        displayValue: terminusUnused ? " " : v.toFixed(1),
        toolText: terminusUnused ? `<b>${st.name}</b>{br}Terminus, one working platform` : `<b>${st.name}</b>, ${k.label.toLowerCase()}{br}${v.toFixed(2)} people per m²${word}{br}Click for the station card`,
      });
    }
  }
  const rowsOf = kinds.map((k) => ({ id: k.id, label: k.label }));
  const colsOf = stations.map((st) => ({ id: `s${st.id}`, label: st.code }));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "1",
      valueFontColor: mode === "dark" ? "#e8ebf2" : "#14161d",
      valueFontSize: narrow ? "10" : "9",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      plotBorderColor: surface(mode),
      plotBorderAlpha: "100",
      mapByPercent: "0",
      xAxisPosition: "top",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      labelFontSize: "10",
      // Station codes stand upright at every width, so none wraps onto two lines.
      labelDisplay: narrow ? "auto" : "rotate",
      showHoverEffect: "1",
    },
    rows: { row: narrow ? colsOf.map((c, i) => ({ id: c.id, label: `${c.label} ${stations[i].name.length > 12 ? "" : stations[i].name}`.trim() })) : rowsOf },
    columns: { column: narrow ? rowsOf.map((r) => ({ id: r.id, label: r.id === "h" ? "Hall" : r.id === "o" ? "Out" : "Back" })) : colsOf },
    dataset: [{ data }],
    colorRange: {
      gradient: "0",
      minValue: "0",
      code: HEAT[mode][0].code,
      color: HEAT[mode].map((h, i) => ({ code: h.code, minValue: String(i === 0 ? 0 : HEAT[mode][i - 1].max), maxValue: String(h.max), label: h.label })),
    },
  };
}

/* ---------------------------------------------------------------- gate flows */

const cadence = { refreshInterval: "1", updateInterval: "1" };

export function gateSource(buckets: Bucket[], mode: ChartMode, narrow: boolean, live: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      ...cadence,
      numDisplaySets: String(Math.max(6, buckets.length)),
      showRealTimeValue: "0",
      chartBottomMargin: "32",
      yAxisName: narrow ? "" : "Per 5 min",
      yAxisNameFontSize: "11",
      formatNumberScale: "1",
      numberScaleValue: "1000",
      numberScaleUnit: "k",
      decimals: "0",
      yAxisMinValue: "0",
      plotSpacePercent: buckets.length > 30 ? "10" : "35",
      labelDisplay: "auto",
      labelStep: buckets.length > 30 ? "1" : "2",
      plotToolText: "$seriesName, $label{br}$dataValue",
      showLegend: "0",
      ...(live ? {} : { dataStreamUrl: "" }),
    },
    categories: [{ category: buckets.map((b, i) => ({ label: buckets.length > 30 && i % 4 !== 0 ? "" : clock(b.t) })) }],
    dataset: [
      { seriesname: "Entries", color: SERIES.entries[mode], data: buckets.map((b) => ({ value: Math.round(b.entries) })) },
      { seriesname: "Exits", color: SERIES.exits[mode], data: buckets.map((b) => ({ value: Math.round(b.exits) })) },
    ],
  };
}

export const gateFeed = (b: Bucket) => `&label=${clock(b.t)}&value=${Math.round(b.entries)}|${Math.round(b.exits)}`;

/** Half-hour sums for the 24 h view. */
export function halfHours(buckets: Bucket[]): Bucket[] {
  const out: Bucket[] = [];
  for (let i = 0; i < buckets.length; i += 6) {
    const g = buckets.slice(i, i + 6);
    if (!g.length) continue;
    const last = g[g.length - 1];
    out.push({ ...last, entries: g.reduce((a, b) => a + b.entries, 0) / 6, exits: g.reduce((a, b) => a + b.exits, 0) / 6 });
  }
  return out;
}

/* ---------------------------------------------------------------- traction */

export function loadGaugeSource(value: number, mode: ChartMode, label: string) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      lowerLimit: "0",
      upperLimit: "120",
      numberSuffix: "%",
      showValue: "1",
      valueFontSize: "15",
      valueFontColor: ink(mode),
      valueBelowPivot: "1",
      gaugeFillMix: "{light+0}",
      gaugeOuterRadius: "60",
      gaugeInnerRadius: "46",
      pivotRadius: "5",
      pivotFillColor: ink(mode),
      showPivotBorder: "0",
      majorTMNumber: "4",
      minorTMNumber: "2",
      tickValueDistance: "6",
      tickValueStep: "1",
      showTickValues: "1",
      majorTMColor: dim(mode),
      minorTMColor: dim(mode),
      showGaugeBorder: "0",
      chartTopMargin: "4",
      chartBottomMargin: "34",
      toolText: label,
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "85", code: mode === "dark" ? "#2f6b55" : "#a6dcc3" },
        { minValue: "85", maxValue: "100", code: toneHex("warn", mode) },
        { minValue: "100", maxValue: "120", code: toneHex("bad", mode) },
      ],
    },
    dials: { dial: [{ value: value.toFixed(0), bgColor: ink(mode), borderAlpha: "0", baseWidth: "5", radius: "55", toolText: label }] },
  };
}

export function voltGaugeSource(value: number, mode: ChartMode, label: string) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      lowerLimit: "0",
      upperLimit: "750",
      numberSuffix: " V",
      showValue: "1",
      valueFontSize: "15",
      valueFontColor: ink(mode),
      valueBelowPivot: "1",
      gaugeFillMix: "{light+0}",
      gaugeOuterRadius: "60",
      gaugeInnerRadius: "46",
      pivotRadius: "5",
      pivotFillColor: ink(mode),
      showPivotBorder: "0",
      majorTMNumber: "4",
      minorTMNumber: "2",
      tickValueDistance: "6",
      showTickValues: "1",
      majorTMColor: dim(mode),
      minorTMColor: dim(mode),
      showGaugeBorder: "0",
      chartTopMargin: "4",
      chartBottomMargin: "34",
      toolText: label,
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "480", code: mode === "dark" ? "#4a5063" : "#c9ced9" },
        { minValue: "480", maxValue: "560", code: toneHex("warn", mode) },
        { minValue: "560", maxValue: "690", code: mode === "dark" ? "#2f6b55" : "#a6dcc3" },
        { minValue: "690", maxValue: "750", code: toneHex("warn", mode) },
      ],
    },
    dials: { dial: [{ value: value.toFixed(0), bgColor: ink(mode), borderAlpha: "0", baseWidth: "5", radius: "55", toolText: label }] },
  };
}

export const valueFeed = (v: number, digits = 0) => `&value=${v.toFixed(digits)}`;

export function lineLoadSource(points: { t: number; mw: ArrayLike<number> }[], mode: ChartMode, narrow: boolean, live: boolean, labelEvery: number) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      ...cadence,
      numDisplaySets: String(Math.max(10, points.length)),
      showRealTimeValue: "0",
      chartBottomMargin: "32",
      drawAnchors: "0",
      lineThickness: "2",
      yAxisName: narrow ? "" : "MW",
      yAxisNameFontSize: "11",
      yAxisMinValue: "0",
      labelDisplay: "none",
      showLabels: "1",
      decimals: "1",
      plotToolText: "$seriesName, $label{br}$dataValue MW",
      ...(live ? {} : { dataStreamUrl: "" }),
    },
    categories: [{ category: points.map((p, i) => ({ label: i % labelEvery === 0 ? clock(p.t) : "" })) }],
    dataset: LINES.map((l) => ({ seriesname: l.name, color: LINE_COLORS[mode][l.id], data: points.map((p) => ({ value: p.mw[l.id].toFixed(1) })) })),
  };
}

export const lineLoadFeed = (t: number, mw: ArrayLike<number>, showLabel: boolean) =>
  `&label=${showLabel ? clock(t) : ""}&value=${Array.from({ length: LINES.length }, (_, i) => mw[i].toFixed(1)).join("|")}`;

/* ---------------------------------------------------------------- station assets */

export const ASSET_COLORS = (mode: ChartMode) => [statusHex("normal", mode), statusHex("critical", mode), mode === "dark" ? "#6b7385" : "#8b93a7"];

export function assetSource(counts: [number, number, number], mode: ChartMode) {
  const total = counts[0] + counts[1] + counts[2];
  const colors = ASSET_COLORS(mode);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showValues: "0",
      showPercentValues: "0",
      enableSlicing: "0",
      enableRotation: "0",
      startingAngle: "90",
      doughnutRadius: "44",
      pieRadius: "64",
      defaultCenterLabel: `${((counts[0] / total) * 100).toFixed(1)}%{br}available`,
      centerLabel: "$label{br}$value",
      centerLabelBold: "1",
      centerLabelFontSize: "14",
      centerLabelColor: ink(mode),
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "2",
      plotToolText: "$label, $value of $unformattedSum",
      chartTopMargin: "0",
      chartBottomMargin: "30",
    },
    data: [
      { label: "Available", value: String(counts[0]), color: colors[0] },
      { label: "Faulty", value: String(counts[1]), color: colors[1] },
      { label: "Maintenance", value: String(counts[2]), color: colors[2] },
    ],
  };
}

/* ---------------------------------------------------------------- tunnel environment */

/** Calm watch and alarm bands behind the columns. Each section's status badge carries the word. */
const BANDS: Record<ChartMode, [string, string, string]> = {
  dark: ["#24493d", "#6b4a12", "#6e2530"],
  light: ["#cfe9dc", "#f7dca6", "#f6c3c8"],
};

/** One bar per tunnel section for a single measure, over its watch and alarm bands. */
export function tunnelBarSource(kind: "temp" | "smoke", values: ArrayLike<number>, codes: string[], mode: ChartMode, narrow: boolean) {
  const temp = kind === "temp";
  const watch = temp ? TEMP_WATCH : SMOKE_WATCH;
  const alarm = temp ? TEMP_ALARM : SMOKE_ALARM;
  const max = temp ? 80 : 4;
  const [, warn, bad] = BANDS[mode];
  const unit = temp ? " °C" : " %/m";
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      chartBottomMargin: "30",
      showValues: "1",
      valueFontColor: ink(mode),
      valueFontSize: "11",
      decimals: temp ? "1" : "2",
      forceDecimals: "1",
      yAxisValueDecimals: "0",
      chartTopMargin: "12",
      yAxisMinValue: "0",
      yAxisMaxValue: String(max),
      numDivLines: "3",
      plotSpacePercent: narrow ? "30" : "40",
      showAlternateHGridColor: "0",
      plotToolText: `$label, $dataValue${unit}`,
    },
    data: Array.from(values, (v, i) => ({
      label: codes[i],
      value: Math.min(max, v).toFixed(temp ? 1 : 2),
      color: toneHex(v >= alarm ? "bad" : v >= watch ? "warn" : "ok", mode),
    })),
    trendlines: [
      {
        line: [
          { startValue: String(watch), endValue: String(alarm), isTrendZone: "1", color: warn, alpha: "55", displayValue: " ", showOnTop: "0" },
          { startValue: String(alarm), endValue: String(max), isTrendZone: "1", color: bad, alpha: "55", displayValue: " ", showOnTop: "0" },
        ],
      },
    ],
  };
}

/* ---------------------------------------------------------------- emergency tools */

/** Minutes each tool's timer counts towards. Past it the timer bar turns red. */
export const TOOL_TARGET: Record<ToolId, number> = { hold: 20, power: 30, fans: 30, pa: 20, eru: 8, plan: 60 };

export function detrainSource(detrained: number, onboard: number, mode: ChartMode) {
  const max = Math.max(100, Math.ceil(onboard / 100) * 100);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      lowerLimit: "0",
      upperLimit: String(max),
      showValue: "1",
      valueFontSize: "15",
      valueFontColor: ink(mode),
      valueBelowPivot: "1",
      gaugeFillMix: "{light+0}",
      gaugeOuterRadius: "60",
      gaugeInnerRadius: "46",
      pivotRadius: "5",
      pivotFillColor: ink(mode),
      showPivotBorder: "0",
      majorTMNumber: "5",
      minorTMNumber: "1",
      tickValueDistance: "6",
      majorTMColor: dim(mode),
      minorTMColor: dim(mode),
      showGaugeBorder: "0",
      chartTopMargin: "4",
      chartBottomMargin: "34",
      toolText: "Passengers detrained",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: String(Math.round(onboard)), code: mode === "dark" ? "#2b5f73" : "#b4dde7" },
        { minValue: String(Math.round(onboard)), maxValue: String(max), code: mode === "dark" ? "#2a2e3a" : "#e9ecf2" },
      ],
    },
    dials: { dial: [{ value: String(Math.round(detrained)), bgColor: SERIES.detrain[mode], borderAlpha: "0", baseWidth: "5", radius: "55", toolText: "Passengers detrained" }] },
  };
}

/* ---------------------------------------------------------------- incident Gantt */

export const STEP_LABEL: Record<StepId, string> = {
  detect: "Detect",
  hold: "Hold trains",
  off: "Power off",
  evacuate: "Evacuate",
  on: "Power on",
  restore: "Restore",
};

const ganttDate = (t: number) => {
  const day = Math.floor(t / DAY);
  const x = Math.floor(t - day * DAY);
  const date = new Date(Date.UTC(2026, 11, 17 + day));
  return `${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}/${date.getUTCFullYear()} ${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}:${pad(x % 60)}`;
};

export const mmssOf = (sec: number) => `${pad(Math.floor(sec / 60))}:${pad(Math.floor(sec % 60))}`;

export type StepState = "done" | "running" | "waiting" | "skipped";

export function stepState(inc: Incident, id: StepId, at: number): StepState {
  const span = inc.steps[id];
  if (span.start === null || span.start > at) {
    if ((id === "evacuate" && inc.train === null) || (inc.closedAt !== null && inc.closedAt <= at)) return "skipped";
    return "waiting";
  }
  if (span.end !== null && span.end <= at) return "done";
  return "running";
}

export function stepElapsed(inc: Incident, id: StepId, at: number): number | null {
  const span = inc.steps[id];
  if (span.start === null || span.start > at) return null;
  return Math.max(0, Math.min(at, span.end ?? at) - span.start);
}

export const GANTT_ROW = 30;

/** `width` is the chart's measured width: the grid is sized to its longest labels there, so its columns never scroll. */
export function ganttSource(inc: Incident, at: number, mode: ChartMode, narrow: boolean, width: number) {
  const starts = STEP_IDS.map((id) => inc.steps[id].start).filter((x): x is number => x !== null && x <= at);
  const ends = STEP_IDS.map((id) => inc.steps[id].end).filter((x): x is number => x !== null && x <= at);
  const from = Math.floor(((starts.length ? Math.min(...starts) : inc.openedAt) - 60) / 60) * 60;
  const to = Math.ceil((Math.max(at, ...ends) + 150) / 60) * 60;
  const span = to - from;
  const tick = span <= 900 ? 120 : span <= 2400 ? 300 : 600;
  const cats: object[] = [];
  for (let c = Math.floor(from / tick) * tick; c < to; c += tick) {
    const a = Math.max(c, from);
    const b = Math.min(c + tick, to);
    if (b > a) cats.push({ start: ganttDate(a), end: ganttDate(b), label: b - a >= tick * 0.6 ? clock(c) : "" });
  }
  const head = tile(mode);
  const tasks = STEP_IDS.flatMap((id) => {
    const state = stepState(inc, id, at);
    const s0 = inc.steps[id].start;
    if (s0 === null || state === "waiting" || state === "skipped") return [];
    const end = Math.min(at, inc.steps[id].end ?? at);
    const e = Math.max(end, s0 + span / 140);
    const elapsed = mmssOf(end - s0);
    return [
      {
        processId: id,
        id: `k-${id}`,
        start: ganttDate(s0),
        end: ganttDate(e),
        color: state === "done" ? toneHex("ok", mode) : toneHex("warn", mode),
        alpha: "100",
        height: "56%",
        topPadding: "22%",
        showBorder: "0",
        label: "",
        toolText: `<b>${STEP_LABEL[id]}</b>, ${state === "done" ? "done" : "in progress"}{br}${clock(s0, true)} to ${state === "done" ? clock(end, true) : "now"}{br}${elapsed} min`,
      },
    ];
  });
  const stateWord = (id: StepId) => ({ done: "Done", running: "Running", waiting: "Waiting", skipped: "Not needed" })[stepState(inc, id, at)];
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn",
      ganttWidthPercent: String(Math.max(40, Math.floor(100 - ((narrow ? 150 : 260) / Math.max(1, width)) * 100))),
      canvasBorderAlpha: "0",
      showTaskLabels: "0",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showPercentLabel: "0",
      showSlackAsFill: "0",
      taskBarRoundRadius: "3",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: dim(mode),
      fontColor: ink(mode),
      categoryBgColor: head,
      ganttLineColor: rule(mode),
      ganttLineAlpha: "100",
      gridBorderColor: rule(mode),
      gridBorderAlpha: "100",
      gridResizeBarColor: rule(mode),
      gridResizeBarThickness: "1",
      gridResizeBarAlpha: "100",
      showHoverEffect: "1",
      chartTopMargin: "0",
      chartBottomMargin: "16",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showToolTip: "1",
    },
    categories: [{ bgColor: head, fontColor: dim(mode), fontSize: "10", align: "center", category: cats.map((c) => ({ ...c, bgColor: head, fontColor: dim(mode) })) }],
    processes: {
      headerText: "Step",
      headerBgColor: head,
      headerFontColor: ink(mode),
      headerFontSize: "11",
      headerAlign: "left",
      headerVAlign: "middle",
      bgColor: surface(mode),
      fontColor: ink(mode),
      fontSize: narrow ? "10" : "11",
      align: "left",
      isBold: "0",
      process: STEP_IDS.map((id) => ({ id, label: STEP_LABEL[id] })),
    },
    datatable: {
      headerBgColor: head,
      headerFontColor: ink(mode),
      headerFontSize: "11",
      fontColor: ink(mode),
      fontSize: narrow ? "10" : "11",
      bgColor: surface(mode),
      datacolumn: [
        {
          headerText: "Elapsed",
          headerBgColor: head,
          headerFontColor: ink(mode),
          align: "right",
          text: STEP_IDS.map((id) => {
            const e = stepElapsed(inc, id, at);
            return { label: e === null ? "" : mmssOf(e), bgColor: surface(mode), fontColor: ink(mode) };
          }),
        },
        ...(narrow ? [] : [{ headerText: "State", headerBgColor: head, headerFontColor: ink(mode), align: "left", text: STEP_IDS.map((id) => ({ label: stateWord(id), bgColor: surface(mode), fontColor: stepState(inc, id, at) === "running" ? toneHex("warn", mode) : dim(mode) })) }]),
      ],
    },
    tasks: { task: tasks },
    trendlines: [{ line: [{ start: ganttDate(at), displayValue: inc.closedAt !== null && inc.closedAt <= at ? "Closed" : "Now", color: SERIES.brand[mode], thickness: "2", alpha: "90" }] }],
  };
}

/* ---------------------------------------------------------------- small helpers for the view */

export const subPct = (mw: number) => (mw / SUB_RATING) * 100;
;
