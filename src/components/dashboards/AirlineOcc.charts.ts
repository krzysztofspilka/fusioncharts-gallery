/** FusionCharts data sources for the airline operations control dashboard. Pure functions of the simulation and the real day. */
import { statusHex, type Status } from "@/components/dashboards/kit";
import { mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { AIRPORTS, baseRate, DAY, FLEETS, flightName, HUB_CODES, HUBS, MCT, NET, TAILS_AT } from "@/components/dashboards/AirlineOcc.net";
import { REAL_DAY, realSum } from "@/components/dashboards/AirlineOcc.real";
import {
  allowedRate,
  at,
  CAUSES,
  chainOf,
  clock,
  CNX,
  currentDay,
  D15_CRITICAL,
  D15_WATCH,
  DIV,
  F_AUTO,
  F_SWAP,
  hourOf,
  IN,
  locationOf,
  M_CAP,
  M_CAUSE,
  M_ARR,
  M_CNX,
  M_DIV,
  M_HOTEL,
  M_MEAL,
  M_REB,
  NETWORK,
  OUT,
  shipOf,
  sums,
  type Day,
  type FleetCounts,
  type HubNow,
  type Link,
  type Sim,
} from "@/components/dashboards/AirlineOcc.sim";

export const SERIES = {
  violet: { dark: "#8a6cff", light: "#6d4bff" },
  teal: { dark: "#28d9c5", light: "#0b8f82" },
  blue: { dark: "#5b8def", light: "#3567d6" },
  pink: { dark: "#ff6b9d", light: "#d6336c" },
  lilac: { dark: "#b9a8ff", light: "#8064e0" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#3a4152", light: "#cfd5e0" },
  grid: { dark: "#262b38", light: "#e3e7ef" },
} as const;

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const tile = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
const ink = (mode: ChartMode) => SERIES.ink[mode];
const dim = (mode: ChartMode) => (mode === "dark" ? "#9098aa" : "#5a6175");
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

const quiet = {
  animation: "0",
  showValues: "0",
  showLegend: "0",
  chartTopMargin: "6",
  // The trial watermark sits in the bottom-left corner. Keep axis labels clear of it.
  chartBottomMargin: "30",
  chartLeftMargin: "2",
  chartRightMargin: "4",
};

/* ---------- Gantt ---------- */

export interface GanttRow {
  id: string;
  label: string;
  group: boolean;
  tail: number;
  fleet: number;
  state: string;
}

export interface Window {
  from: number;
  to: number;
}

/** A manageable slice of the fleet: the aircraft based at one hub, grouped by fleet type. */
export function ganttRows(s: Sim, hub: number, fleet: number | null, narrow: boolean): { rows: GanttRow[]; hidden: number } {
  // Rows stay the same while the clock runs, so the chart is restyled in place rather than rebuilt.
  const rows: GanttRow[] = [];
  let hidden = 0;
  const day = currentDay(s);
  const fleets = fleet === null ? FLEETS.map((_, i) => i) : [fleet];
  for (const f of fleets) {
    const all = TAILS_AT[hub][f];
    if (!all.length) continue;
    const line = all.filter((i) => NET.tails[i].role === "line");
    const spare = all.filter((i) => NET.tails[i].role === "spare");
    const check = all.filter((i) => NET.tails[i].role === "check");
    const wide = FLEETS[f].wide;
    const limit = fleet !== null ? (narrow ? 12 : 26) : narrow ? (wide ? 1 : 2) : wide ? 2 : 4;
    // One heavy-check aircraft is enough to show what a maintenance block looks like.
    const showCheck = fleet !== null || (!narrow && f === fleets.find((x) => TAILS_AT[hub][x].length));
    const picked = [...line.slice(0, limit), ...spare, ...(showCheck ? check.slice(0, 1) : [])];
    hidden += all.length - picked.length;
    rows.push({ id: `g${f}`, label: FLEETS[f].name, group: true, tail: -1, fleet: f, state: `${all.length} at ${HUB_CODES[hub]}` });
    for (const i of picked) rows.push({ id: `p${i}`, label: String(shipOf(i)), group: false, tail: i, fleet: f, state: tailState(s, day, i) });
  }
  return { rows, hidden };
}

function tailState(s: Sim, day: Day, tail: number): string {
  const t = NET.tails[tail];
  if (s.aog[tail] > s.t) return `U/S ${AIRPORTS[s.aogAt[tail]].code}`;
  if (t.role === "check") return "Check";
  if (t.role === "spare" && !chainOf(day, tail).length) return "Spare";
  const at0 = locationOf(s, day, tail);
  return at0 < 0 ? "Airborne" : AIRPORTS[at0].code;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Day 0 of the dashboard: the real day, 22 June 2025. */
const dayDate = (d: number) => new Date(Date.parse(`${REAL_DAY.date}T00:00:00Z`) + d * 86400000);

/** Absolute sim minute to the Gantt date format. */
function ganttDate(t: number): string {
  const day = Math.floor(t / DAY);
  const m = Math.round(t - day * DAY);
  const date = dayDate(day);
  return `${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}/${date.getUTCFullYear()} ${pad(Math.floor(m / 60))}:${pad(m % 60)}:00`;
}

export type LegStatus = "normal" | "watch" | "critical" | "cancelled" | "diverted";

function legStatus(day: Day, leg: number): LegStatus {
  const st = day.st[leg];
  if (st === CNX) return "cancelled";
  if (st === DIV) return "diverted";
  const late = st === IN || st === OUT ? day.arr[leg] : day.dep[leg];
  return late >= 60 ? "critical" : late >= 15 ? "watch" : "normal";
}

const STATUS_WORD: Record<string, string> = { normal: "On time", watch: "Delayed", critical: "Delayed 60+ min", cancelled: "Cancelled", diverted: "Diverted" };

export const GANTT_COLORS = {
  normal: (mode: ChartMode) => statusHex("normal", mode),
  watch: (mode: ChartMode) => statusHex("watch", mode),
  critical: (mode: ChartMode) => statusHex("critical", mode),
  cancelled: (mode: ChartMode) => statusHex("offline", mode),
  diverted: (mode: ChartMode) => statusHex("critical", mode),
  planned: (mode: ChartMode) => SERIES.muted[mode],
  mx: (mode: ChartMode) => SERIES.violet[mode],
  swap: (mode: ChartMode) => SERIES.ink[mode],
};

function hourCells(w: Window, step: number): { start: number; end: number; label: string }[] {
  const out: { start: number; end: number; label: string }[] = [];
  let t = Math.floor(w.from / step) * step;
  while (t < w.to) {
    const start = Math.max(t, w.from);
    const end = Math.min(t + step, w.to);
    const m = ((t % DAY) + DAY) % DAY;
    const label = step >= 60 ? pad(Math.floor(m / 60)) : `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    if (end > start) out.push({ start, end, label: end - start >= step * 0.6 ? label : "" });
    t += step;
  }
  return out;
}

function dayCells(w: Window): { start: number; end: number; label: string }[] {
  const out: { start: number; end: number; label: string }[] = [];
  let d = Math.floor(w.from / DAY);
  while (d * DAY < w.to) {
    const start = Math.max(d * DAY, w.from);
    const end = Math.min((d + 1) * DAY, w.to);
    const date = dayDate(d);
    const label = date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    if (end - start >= 60) out.push({ start, end, label });
    else if (end > start) out.push({ start, end, label: "" });
    d += 1;
  }
  return out;
}

const BAR = 0.62;
const BAR_H = `${Math.round(BAR * 100)}%`;
const BAR_TOP = `${Math.round(((1 - BAR) / 2) * 100)}%`;

/** Row pitch of the Gantt in pixels. The component sizes the chart from it. */
export const ganttRowPx = (narrow: boolean) => (narrow ? 26 : 23);

export interface GanttSelection {
  d: number;
  leg: number;
}

export function ganttSource(s: Sim, rows: GanttRow[], w: Window, mode: ChartMode, narrow: boolean, selected: GanttSelection | null, target: number | null) {
  const skin = chartSkin(mode);
  const head = tile(mode);
  const groupBg = mode === "dark" ? "#232837" : "#e8ebf2";
  const span0 = w.to - w.from;
  const step = span0 <= 300 ? 30 : span0 <= 14 * 60 ? 60 : 120;
  const tasks: object[] = [];
  const ghosts: object[] = [];
  const clip = (a: number, b: number): [number, number] | null => {
    const lo = Math.max(a, w.from);
    const hi = Math.min(b, w.to);
    return hi - lo >= 2 ? [lo, hi] : null;
  };
  const labelFor = (day: Day, leg: number, width: number) => {
    const st = day.st[leg];
    const fno = String(NET.fno[leg]);
    const late = st === IN || st === OUT ? day.arr[leg] : day.dep[leg];
    if (st === CNX) return width > 70 ? `${fno} CNX` : "CNX";
    if (st === DIV) return width > 70 ? `${fno} DIV` : "DIV";
    const swap = day.fl[leg] & F_SWAP ? " ⇄" : "";
    if (late >= 15) return width > 80 ? `${fno} +${late}${swap}` : width > 40 ? `+${late}` : "";
    return width > 40 ? `${fno}${swap}` : "";
  };
  const pxPerMin = (narrow ? 260 : 1100) / span0;

  for (const row of rows) {
    if (row.group) continue;
    const tail = row.tail;
    for (const day of s.days) {
      const chain = chainOf(day, tail);
      for (let c = 0; c < chain.length; c++) {
        const leg = chain[c];
        const sd = day.d * DAY + NET.dep[leg];
        const sa = day.d * DAY + NET.arr[leg];
        const st = day.st[leg];
        const ed = st === CNX ? sd : sd + day.dep[leg];
        const ea = st === CNX ? sa : sa + day.arr[leg];
        const status = legStatus(day, leg);
        const id = `${day.d}_${leg}`;
        const plan = clip(sd, sa);
        if (plan && st !== CNX) {
          ghosts.push({
            processId: row.id,
            id: `p${id}`,
            start: ganttDate(plan[0]),
            end: ganttDate(plan[1]),
            color: GANTT_COLORS.planned(mode),
            alpha: "100",
            height: "84%",
            topPadding: "8%",
            showLabel: "0",
            label: "",
            showBorder: "0",
            toolText: `<b>${flightName(leg)}</b> planned{br}${AIRPORTS[NET.org[leg]].code} to ${AIRPORTS[NET.dst[leg]].code}, ${clock(sd)} to ${clock(sa)}`,
          });
        }
        const real = clip(ed, ea);
        if (!real) continue;
        const isSel = selected?.d === day.d && selected.leg === leg;
        const swapped = (day.fl[leg] & F_SWAP) !== 0;
        const color = GANTT_COLORS[status](mode);
        const late = st === IN || st === OUT ? day.arr[leg] : day.dep[leg];
        const where = `${AIRPORTS[NET.org[leg]].code} to ${AIRPORTS[NET.dst[leg]].code}`;
        const when = st === CNX ? `Was ${clock(sd)} to ${clock(sa)}` : `${clock(ed)} to ${clock(ea)}${late >= 1 ? `, ${late} min late` : ""}`;
        const extra = swapped ? `{br}${day.fl[leg] & F_AUTO ? "Swapped to a spare by the OCC" : "Moved by a tail swap"}` : "";
        tasks.push({
          processId: row.id,
          id: `f${id}`,
          start: ganttDate(real[0]),
          end: ganttDate(real[1]),
          color,
          alpha: st === IN ? "55" : st === CNX ? "45" : "100",
          height: BAR_H,
          topPadding: BAR_TOP,
          label: labelFor(day, leg, (real[1] - real[0]) * pxPerMin),
          fontColor: st === IN || st === CNX ? ink(mode) : "#0c0b14",
          showBorder: isSel || swapped ? "1" : "0",
          borderColor: isSel ? SERIES.violet[mode] : GANTT_COLORS.swap(mode),
          borderThickness: isSel ? "3" : "1.5",
          toolText: `<b>${flightName(leg)}</b>, ${STATUS_WORD[status]}{br}${where}{br}${when}{br}Ship ${shipOf(day.tail[leg])}, ${NET.pax[leg]} passengers${extra}`,
        });
      }
    }
    // Unserviceable until fixed.
    if (s.aog[tail] > s.t) {
      const block = clip(s.t, s.aog[tail]);
      if (block)
        tasks.push({
          processId: row.id,
          id: `u${tail}`,
          start: ganttDate(block[0]),
          end: ganttDate(block[1]),
          color: GANTT_COLORS.critical(mode),
          alpha: "30",
          height: BAR_H,
          topPadding: BAR_TOP,
          showBorder: "1",
          borderColor: GANTT_COLORS.critical(mode),
          borderThickness: "1",
          label: (block[1] - block[0]) * pxPerMin > 50 ? "U/S" : "",
          fontColor: ink(mode),
          toolText: `<b>Ship ${shipOf(tail)} unserviceable</b>{br}At ${AIRPORTS[s.aogAt[tail]].code} until about ${clock(s.aog[tail])}`,
        });
    }
    const role = NET.tails[tail].role;
    if (role === "check") {
      const block = clip(w.from, w.to);
      if (block)
        tasks.push({
          processId: row.id,
          id: `c${tail}`,
          start: ganttDate(block[0]),
          end: ganttDate(block[1]),
          color: GANTT_COLORS.mx(mode),
          alpha: "40",
          height: BAR_H,
          topPadding: BAR_TOP,
          label: "Heavy maintenance check",
          fontColor: ink(mode),
          showBorder: "0",
          toolText: `<b>Ship ${shipOf(tail)}</b>{br}In a scheduled heavy check, out of the plan today`,
        });
    } else {
      // Overnight line maintenance after the last flight of the day.
      for (const day of s.days) {
        const chain = chainOf(day, tail);
        if (!chain.length) continue;
        const last = chain[chain.length - 1];
        if (NET.arr[last] > 23 * 60 || (shipOf(tail) * 7) % 3 !== 0) continue;
        const startT = day.d * DAY + NET.arr[last] + day.arr[last] + 45;
        const block = clip(startT, (day.d + 1) * DAY + 270);
        if (!block) continue;
        tasks.push({
          processId: row.id,
          id: `m${day.d}_${tail}`,
          start: ganttDate(block[0]),
          end: ganttDate(block[1]),
          color: GANTT_COLORS.mx(mode),
          alpha: "40",
          height: BAR_H,
          topPadding: BAR_TOP,
          label: (block[1] - block[0]) * pxPerMin > 40 ? "MX" : "",
          fontColor: ink(mode),
          showBorder: "0",
          toolText: `<b>Ship ${shipOf(tail)}</b>{br}Overnight line maintenance, ${clock(block[0])} to ${clock(day.d * DAY + DAY + 270)}`,
        });
      }
    }
  }

  const selectedRow = target !== null ? `p${target}` : null;
  return {
    chart: {
      ...skin,
      ...quiet,
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn",
      canvasBorderAlpha: "0",
      showTaskLabels: "1",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showPercentLabel: "0",
      showSlackAsFill: "0",
      taskBarRoundRadius: "3",
      // FusionCharts draws task labels above the bar. A negative padding moves them into it.
      taskLabelsPadding: String(-Math.round(0.6 * (narrow ? 10 : 10) + (BAR * ganttRowPx(narrow)) / 2)),
      taskBarFillMix: "{light+0}",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: dim(mode),
      fontColor: ink(mode),
      categoryBgColor: head,
      ganttLineColor: SERIES.grid[mode],
      ganttLineAlpha: "100",
      gridBorderColor: SERIES.grid[mode],
      gridBorderAlpha: "100",
      gridResizeBarColor: SERIES.grid[mode],
      gridResizeBarThickness: "1",
      gridResizeBarAlpha: "100",
      showAlternateHGridColor: "1",
      alternateHGridColor: mode === "dark" ? "#ffffff" : "#0b0c10",
      alternateHGridAlpha: "3",
      ganttPaneDuration: String(Math.round(span0)),
      ganttPaneDurationUnit: "mn",
      showHoverEffect: "1",
      plotHoverEffect: "1",
      chartTopMargin: "0",
      chartBottomMargin: "16",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      toolTipBgColor: skin.toolTipBgColor,
      showToolTip: "1",
    },
    categories: [
      {
        bgColor: head,
        fontColor: ink(mode),
        fontSize: narrow ? "10" : "11",
        align: "left",
        category: dayCells(w).map((c) => ({ start: ganttDate(c.start), end: ganttDate(c.end), label: c.label, bgColor: head, fontColor: ink(mode) })),
      },
      {
        bgColor: head,
        fontColor: dim(mode),
        fontSize: narrow ? "10" : "11",
        align: "center",
        category: hourCells(w, step).map((c) => ({ start: ganttDate(c.start), end: ganttDate(c.end), label: c.label, bgColor: head, fontColor: dim(mode) })),
      },
    ],
    processes: {
      headerText: "Ship",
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
      process: rows.map((r) =>
        r.group
          ? { label: r.label, id: r.id, bgColor: groupBg, fontColor: ink(mode), isBold: "1" }
          : { label: r.label, id: r.id, bgColor: selectedRow === r.id ? (mode === "dark" ? "#2a2350" : "#e6e0ff") : surface(mode), fontColor: ink(mode) },
      ),
    },
    ...(narrow
      ? {}
      : {
          datatable: {
            headerBgColor: head,
            headerFontColor: ink(mode),
            headerFontSize: "11",
            fontColor: dim(mode),
            fontSize: "11",
            bgColor: surface(mode),
            datacolumn: [
              {
                headerText: "Now",
                text: rows.map((r) => ({ label: r.group ? r.state : r.state, bgColor: r.group ? groupBg : selectedRow === r.id ? (mode === "dark" ? "#2a2350" : "#e6e0ff") : surface(mode) })),
              },
            ],
          },
        }),
    tasks: { task: [...ghosts, ...tasks] },
    trendlines: s.t > w.from && s.t < w.to ? [{ line: [{ start: ganttDate(s.t), displayValue: `Now ${clock(s.t)}`, color: SERIES.violet[mode], thickness: "2", alpha: "90" }] }] : [],
  };
}

/* ---------- Network map ---------- */

export interface MarkerItem {
  id: string;
  shapeid: string;
  x: string;
  y: string;
  label: string;
  fillcolor: string;
  radius: string;
  tooltext: string;
  bordercolor: string;
  borderthickness: string;
}

export function hubMarkers(now: HubNow[], mode: ChartMode, selected: number | null): MarkerItem[] {
  return HUBS.map((h, i) => ({
    id: h.code,
    shapeid: "circle",
    x: String(h.x),
    y: String(h.y),
    label: h.code,
    radius: selected === i ? "9" : "7",
    fillcolor: statusHex(now[i].level, mode),
    bordercolor: selected === i ? ink(mode) : surface(mode),
    borderthickness: selected === i ? "3" : "2",
    tooltext: `<b>${h.code}, ${h.city}</b>{br}Average departure delay ${Math.round(now[i].delay)} min{br}${Math.round(now[i].d0)}% left on time in the last hour{br}Click to filter the dashboard`,
  }));
}

export function mapSource(now: HubNow[], mode: ChartMode, selected: number | null) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLabels: "0",
      showLegend: "0",
      entityFillColor: mode === "dark" ? "#262b38" : "#e3e7ef",
      // Every area is empty here, so FusionCharts paints it with the null colour, a mid grey by default.
      nullEntityColor: mode === "dark" ? "#262b38" : "#e3e7ef",
      nullEntityAlpha: "100",
      ...mapHover(mode),
      showEntityToolTip: "0",
      entityBorderColor: surface(mode),
      entityBorderThickness: "0.6",
      showMarkerLabels: "0",
      markerFillAlpha: "100",
      markerBorderAlpha: "100",
      showMarkerToolTip: "1",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      bgAlpha: "0",
      canvasBgAlpha: "0",
    },
    data: [],
    markers: { items: hubMarkers(now, mode, selected) },
  };
}

/* ---------- Hub on-time bullets ---------- */

/** Targets for departures within 15 minutes (D15) and arrivals within 14 minutes (A14), the BTS on-time rule. */
export const D15_TARGET = 80;
export const A14_TARGET = 80;

export const BANDS: Record<ChartMode, Record<"normal" | "watch" | "critical", string>> = {
  dark: { critical: "#4a1f27", watch: "#43361a", normal: "#1c3a2c" },
  light: { critical: "#fadadd", watch: "#fbecd0", normal: "#dcf3e6" },
};

export function otpStatus(value: number, kind: "d15" | "a14"): Status {
  const [lo, mid] = kind === "d15" ? [D15_CRITICAL, D15_WATCH] : [60, 75];
  return value < lo ? "critical" : value < mid ? "watch" : "normal";
}

/* ---------- Delay causes ---------- */

/** BTS's delay causes, in the model's cause slots. The real day has no ground handling slot. */
const REAL_CAUSES = ["Weather", "Air traffic", "Carrier", "Security", "", "Late aircraft"];

export function causeSource(v: Float64Array, hub: number | null, mode: ChartMode, narrow: boolean, real: boolean) {
  const row = hub ?? NETWORK;
  const names = real ? REAL_CAUSES : CAUSES;
  const short = real
    ? ["Weather", narrow ? "Air traffic" : "Air traffic", "Carrier", "Security", "", narrow ? "Late a/c" : "Late aircraft"]
    : ["Weather", "ATC", "Technical", "Crew", narrow ? "Ground" : "Ground handling", narrow ? "Late a/c" : "Late aircraft"];
  const kinds = names.map((name, i) => ({ name, i })).filter((c) => c.name);
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      chartBottomMargin: "30",
      paletteColors: SERIES.violet[mode],
      lineColor: SERIES.teal[mode],
      lineThickness: "2",
      anchorRadius: "3",
      anchorBgColor: SERIES.teal[mode],
      anchorBorderColor: surface(mode),
      showCumulativeLine: "1",
      showSecondaryLimits: "1",
      showDivLineSecondaryValue: "1",
      numDivLines: "3",
      numberSuffix: "",
      sNumberSuffix: "%",
      formatNumberScale: "1",
      labelDisplay: narrow ? "rotate" : "wrap",
      slantLabel: "1",
      labelFontSize: narrow ? "10" : "11",
      plotToolText: "<b>$label</b>{br}$dataValue delay minutes",
      drawCrossLine: "0",
    },
    data: kinds.map(({ name, i }) => ({ label: short[i], value: String(Math.round(at(v, row, M_CAUSE + i))), toolText: `<b>${name}</b>{br}${fmt(at(v, row, M_CAUSE + i))} delay minutes` })),
  };
}

/* ---------- Hub capacity ---------- */

/** Real day: scheduled arrivals as columns against the flights that landed, per hub or per hour. */
function realCapacitySource(s: Sim, hub: number | null, mode: ChartMode, narrow: boolean, base: Record<string, unknown>) {
  const landed = { seriesName: "Landed", renderAs: "line", color: ink(mode), anchorBgColor: ink(mode), anchorBorderColor: surface(mode) };
  if (hub === null) {
    const from = s.t - 60;
    const sched = HUB_CODES.map((c) => Math.round(realSum(c, "arrSched", from, s.t)));
    const v = sums(s, from, s.t);
    return {
      chart: { ...base, plotToolText: "<b>$label</b>{br}$seriesName $dataValue in the last hour" },
      categories: [{ category: HUB_CODES.map((c) => ({ label: c })) }],
      dataset: [
        { seriesName: "Scheduled arrivals", renderAs: "column", data: sched.map((v, h) => ({ value: String(v), color: SERIES.blue[mode], alpha: "100", toolText: `<b>${HUB_CODES[h]}</b>{br}${v} arrivals scheduled in the last hour` })) },
        { ...landed, data: HUBS.map((_, h) => ({ value: String(Math.round(at(v, h, M_ARR))) })) },
      ],
    };
  }
  const now = s.t;
  const first = Math.floor(now / 60) - (narrow ? 2 : 4);
  const hours = Array.from({ length: narrow ? 8 : 12 }, (_, k) => first + k);
  const code = HUB_CODES[hub];
  return {
    chart: { ...base, plotToolText: "<b>$label</b>{br}$seriesName $dataValue" },
    categories: [{ category: hours.map((h) => ({ label: `${pad(((h % 24) + 24) % 24)}:00` })) }],
    dataset: [
      {
        seriesName: "Scheduled arrivals",
        renderAs: "column",
        data: hours.map((h) => ({ value: String(Math.round(realSum(code, "arrSched", h * 60, h * 60 + 60))), color: SERIES.blue[mode], alpha: h * 60 + 60 <= now ? "55" : "100" })),
      },
      { ...landed, data: hours.map((h) => (h * 60 < now ? { value: String(Math.round(at(sums(s, h * 60, Math.min(now, h * 60 + 60)), hub, M_ARR))) } : { value: "" })) },
    ],
  };
}

export function capacitySource(s: Sim, hub: number | null, mode: ChartMode, narrow: boolean) {
  const over = (sched: number, allowed: number) => (sched > allowed * 1.25 ? "critical" : sched > allowed ? "watch" : null);
  const colOf = (st: string | null) => (st === "critical" ? statusHex("critical", mode) : st === "watch" ? statusHex("watch", mode) : SERIES.blue[mode]);
  const base = {
    ...chartSkin(mode),
    ...quiet,
    numDivLines: "3",
    lineThickness: "2",
    anchorRadius: "3",
    drawCrossLine: "1",
    plotSpacePercent: "35",
    labelFontSize: narrow ? "10" : "11",
    yAxisMinValue: "0",
  };
  if (s.real) return realCapacitySource(s, hub, mode, narrow, base);
  if (hub === null) {
    const hour = hourOf(s.t);
    const sched = HUBS.map((_, h) => NET.arrHour[h][Math.min(29, hour)]);
    const allowed = HUBS.map((_, h) => allowedRate(s, h, s.t));
    return {
      chart: { ...base, plotToolText: "<b>$label</b>{br}$seriesName $dataValue an hour" },
      categories: [{ category: HUB_CODES.map((c) => ({ label: c })) }],
      dataset: [
        { seriesName: "Scheduled arrivals", renderAs: "column", data: sched.map((v, h) => ({ value: String(v), color: colOf(over(v, allowed[h])) })) },
        { seriesName: "Allowed rate", renderAs: "line", color: ink(mode), anchorBgColor: ink(mode), anchorBorderColor: surface(mode), data: allowed.map((v) => ({ value: v.toFixed(1) })) },
      ],
    };
  }
  const now = s.t;
  const d0 = Math.floor((now - 240) / DAY);
  const hours: number[] = [];
  const startHour = Math.floor((now - d0 * DAY) / 60) - (narrow ? 2 : 4);
  for (let k = 0; k < (narrow ? 8 : 12); k++) hours.push(startHour + k);
  const bucketCap = (t: number) => {
    const v = sums(s, t, t + 60);
    const n = 6;
    const c = at(v, hub, M_CAP) / n;
    return c > 0 ? c : 1;
  };
  return {
    chart: { ...base, plotToolText: "<b>$label</b>{br}$seriesName $dataValue" },
    categories: [{ category: hours.map((h) => ({ label: `${pad(((h % 24) + 24) % 24)}:00` })) }],
    dataset: [
      {
        seriesName: "Scheduled arrivals",
        renderAs: "column",
        data: hours.map((h) => {
          const t = d0 * DAY + h * 60;
          const sched = NET.arrHour[hub][Math.max(0, Math.min(29, h))];
          const allowed = t + 60 <= now ? baseRate(NET, hub, h) * bucketCap(t) : allowedRate(s, hub, Math.max(now, t + 30));
          return { value: String(sched), color: colOf(over(sched, allowed)), alpha: t + 60 <= now ? "55" : "100" };
        }),
      },
      {
        seriesName: "Allowed rate",
        renderAs: "line",
        color: ink(mode),
        anchorBgColor: ink(mode),
        anchorBorderColor: surface(mode),
        data: hours.map((h) => {
          const t = d0 * DAY + h * 60;
          const v = t + 60 <= now ? baseRate(NET, hub, h) * bucketCap(t) : allowedRate(s, hub, Math.max(now, t + 30));
          return { value: v.toFixed(1) };
        }),
      },
    ],
  };
}

/* ---------- Crew legality ---------- */

export const CREW_BANDS = [
  { key: "over", label: "Over the limit", min: -900, max: 0 },
  { key: "crit", label: "Under 60 min", min: 0, max: 60 },
  { key: "watch", label: "60 to 120 min", min: 60, max: 120 },
  { key: "ok", label: "Over 2 h", min: 120, max: 2000 },
] as const;

export const CREW_FILL: Record<ChartMode, string[]> = {
  dark: ["#7a1022", "#b3261e", "#8a5a00", "#1e5a3f"],
  light: ["#e5384c", "#f6a3ab", "#fbd99a", "#bfe9d1"],
};

export interface CrewCell {
  row: string;
  col: string;
  value: number;
  tip: string;
}

export function crewSource(rows: { id: string; label: string }[], cols: { id: string; label: string }[], cells: CrewCell[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showValues: "1",
      valueFontColor: mode === "dark" ? "#ffffff" : "#14161d",
      valueFontSize: narrow ? "9" : "10",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      labelFontSize: narrow ? "10" : "11",
      chartLeftMargin: "0",
      chartRightMargin: "4",
      chartTopMargin: "4",
      chartBottomMargin: "30",
      showHoverEffect: "1",
      plotFillHoverAlpha: "85",
      xAxisPosition: "top",
    },
    rows: { row: rows.map((r) => ({ id: r.id, label: r.label })) },
    columns: { column: cols.map((c) => ({ id: c.id, label: c.label })) },
    dataset: [
      {
        data: cells.map((c) => ({
          rowid: c.row,
          columnid: c.col,
          value: String(Math.max(-899, Math.min(1999, c.value))),
          displayValue: c.value < 0 ? "Over" : c.value >= 120 ? `${Math.floor(c.value / 60)}h` : `${c.value}m`,
          toolText: c.tip,
        })),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "-900",
      color: CREW_BANDS.map((b, i) => ({ code: CREW_FILL[mode][i], minValue: String(b.min), maxValue: String(b.max), label: b.label })),
    },
  };
}

/* ---------- Connections ---------- */

export interface SankeyView {
  source: object;
  links: { from: string; to: string; key: string; pax: number; link: Link | null }[];
  total: number;
  missing: number;
}

export function sankeySource(links: Link[], hub: number, mode: ChartMode, narrow: boolean): SankeyView {
  const code = HUB_CODES[hub];
  const byIn = new Map<number, number>();
  const byOut = new Map<number, number>();
  let missing = 0;
  for (const l of links) {
    byIn.set(l.inLeg, (byIn.get(l.inLeg) ?? 0) + l.pax);
    if (l.slack < MCT - 15) missing += l.pax;
    else byOut.set(l.outLeg, (byOut.get(l.outLeg) ?? 0) + l.pax);
  }
  const top = (m: Map<number, number>, n: number) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  const nIn = narrow ? 4 : 6;
  const ins = top(byIn, nIn);
  const outs = top(byOut, nIn);
  // Origin first and no "from", so the label fits the narrow space left of the bands.
  const inName = (leg: number) => `${AIRPORTS[NET.org[leg]].code} ${NET.fno[leg]}`;
  const outName = (leg: number) => `${NET.fno[leg]} to ${AIRPORTS[NET.dst[leg]].code}`;
  const otherIn = [...byIn.values()].reduce((a, v) => a + v, 0) - ins.reduce((a, [, v]) => a + v, 0);
  const otherOut = [...byOut.values()].reduce((a, v) => a + v, 0) - outs.reduce((a, [, v]) => a + v, 0);
  const total = [...byIn.values()].reduce((a, v) => a + v, 0);
  const rebook = "Will miss, rebook";
  const flows: SankeyView["links"] = [];
  const firstLink = (pred: (l: Link) => boolean) => links.filter(pred).sort((a, b) => b.pax - a.pax)[0] ?? null;
  for (const [leg, pax] of ins) flows.push({ from: inName(leg), to: code, key: `in${leg}`, pax, link: firstLink((l) => l.inLeg === leg) });
  if (otherIn > 0) flows.push({ from: "Other flights in", to: code, key: "inOther", pax: otherIn, link: null });
  for (const [leg, pax] of outs) flows.push({ from: code, to: outName(leg), key: `out${leg}`, pax, link: firstLink((l) => l.outLeg === leg && l.slack >= MCT - 15) });
  if (otherOut > 0) flows.push({ from: code, to: "Other flights out", key: "outOther", pax: otherOut, link: null });
  if (missing > 0) flows.push({ from: code, to: rebook, key: "miss", pax: missing, link: firstLink((l) => l.slack < MCT - 15) });

  const nodeColor = (label: string) =>
    label === code ? ink(mode) : label === rebook ? statusHex("critical", mode) : label.startsWith("Other") ? SERIES.muted[mode] : flows.some((f) => f.from === label) ? SERIES.blue[mode] : SERIES.teal[mode];
  const names: string[] = [];
  for (const f of flows) {
    if (!names.includes(f.from)) names.push(f.from);
    if (!names.includes(f.to)) names.push(f.to);
  }
  const source = {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      orientation: "horizontal",
      nodeWidth: "10",
      nodeSpacing: narrow ? "8" : "10",
      nodeLabelPosition: "start",
      nodeLabelFontSize: narrow ? "10" : "11",
      nodeLabelFontColor: ink(mode),
      nodeLabelFontBold: "0",
      textOutline: "0",
      showNodeValues: "0",
      linkCurvature: "0.5",
      linkHoverAlpha: "75",
      nodeHoverAlpha: "100",
      enableDrag: "0",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      chartTopMargin: "8",
      chartBottomMargin: "30",
      plotToolText: "$label{br}<b>$value</b> passengers",
    },
    nodes: names.map((label) => ({ label, color: nodeColor(label) })),
    links: flows.map((f) => ({
      from: f.from,
      to: f.to,
      value: String(f.pax),
      color: f.to === rebook ? statusHex("critical", mode) : f.from === code ? SERIES.teal[mode] : SERIES.blue[mode],
      alpha: f.to === rebook ? "45" : mode === "dark" ? "30" : "26",
      tooltext: `${f.from} to ${f.to}{br}<b>${f.pax}</b> passengers on tight connections{br}Click to list them`,
    })),
  };
  return { source, links: flows, total, missing };
}

/* ---------- Fleet status ---------- */

export const FLEET_PARTS = [
  { key: "service", label: "In service" },
  { key: "spare", label: "Spare" },
  { key: "check", label: "Scheduled maintenance" },
  { key: "down", label: "Unserviceable" },
] as const;

export function fleetColor(key: (typeof FLEET_PARTS)[number]["key"], mode: ChartMode): string {
  return key === "service" ? SERIES.teal[mode] : key === "spare" ? SERIES.blue[mode] : key === "check" ? SERIES.violet[mode] : statusHex("critical", mode);
}

export function fleetSource(c: FleetCounts, mode: ChartMode, narrow: boolean) {
  const total = c.service + c.spare + c.check + c.down;
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      chartBottomMargin: "30",
      showLabels: "0",
      showPercentValues: "0",
      enableSlicing: "0",
      enableRotation: "0",
      startingAngle: "90",
      doughnutRadius: narrow ? "52%" : "62%",
      pieRadius: narrow ? "70" : "82",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "2",
      defaultCenterLabel: `${fmt(total)}{br}aircraft`,
      centerLabel: "$label{br}$value",
      centerLabelFontSize: "13",
      centerLabelColor: ink(mode),
      centerLabelBold: "1",
      plotToolText: "<b>$label</b>{br}$value aircraft, $percentValue",
      use3DLighting: "0",
      showShadow: "0",
    },
    data: FLEET_PARTS.map((p) => ({ label: p.label, value: String(c[p.key]), color: fleetColor(p.key, mode) })),
  };
}

/* ---------- Disruption and recovery ---------- */

export function disruptionSource(v: Float64Array, hub: number | null, mode: ChartMode, narrow: boolean) {
  const alpha = (h: number) => (hub === null || hub === h ? "100" : "30");
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      chartBottomMargin: "30",
      numDivLines: "3",
      plotSpacePercent: "40",
      labelFontSize: narrow ? "10" : "11",
      yAxisMinValue: "0",
      adjustDiv: "1",
      plotToolText: "<b>$label</b>{br}$seriesName $dataValue",
    },
    categories: [{ category: HUB_CODES.map((c) => ({ label: c })) }],
    dataset: [
      { seriesName: "Cancelled", color: SERIES.pink[mode], data: HUBS.map((_, h) => ({ value: String(at(v, h, M_CNX)), alpha: alpha(h) })) },
      { seriesName: "Diverted", color: SERIES.blue[mode], data: HUBS.map((_, h) => ({ value: String(at(v, h, M_DIV)), alpha: alpha(h) })) },
    ],
  };
}

export const RECOVERY = [
  { key: M_REB, label: "Rebooked", color: SERIES.violet },
  { key: M_HOTEL, label: "Hotel vouchers", color: SERIES.teal },
  { key: M_MEAL, label: "Meal vouchers", color: SERIES.lilac },
] as const;

export function recoverySource(s: Sim, from: number, to: number, hub: number | null, mode: ChartMode, narrow: boolean) {
  const row = hub ?? NETWORK;
  const total = to - from;
  const step = total <= 90 ? 10 : total <= 14 * 60 ? 60 : 120;
  const cells: { start: number; label: string }[] = [];
  for (let t = Math.floor(from / step) * step; t < to; t += step) cells.push({ start: t, label: step < 60 ? clock(t) : clock(t).slice(0, 2) });
  const max = narrow ? 8 : 14;
  const shown = cells.slice(-max);
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      chartBottomMargin: "30",
      numDivLines: "3",
      plotSpacePercent: "30",
      labelFontSize: narrow ? "10" : "11",
      yAxisMinValue: "0",
      formatNumberScale: "1",
      plotToolText: "<b>$label:00</b>{br}$seriesName $dataValue",
    },
    categories: [{ category: shown.map((c) => ({ label: c.label })) }],
    dataset: RECOVERY.map((r) => ({
      seriesName: r.label,
      color: r.color[mode],
      data: shown.map((c) => ({ value: String(Math.round(at(sums(s, c.start, c.start + step), row, r.key))) })),
    })),
  };
}

