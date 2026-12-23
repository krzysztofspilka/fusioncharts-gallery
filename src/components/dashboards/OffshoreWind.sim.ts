import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";
import { RECORD_DAY, REAL_FARM, STORM_DAY, type RealDay } from "@/components/dashboards/OffshoreWind.real";

/*
 * Beatrice, a real offshore wind farm of 84 turbines of 7 MW in the outer Moray Firth, replayed from open data
 * (OffshoreWind.real.ts): the farm's metered output from Elexon, ERA5 wind at the site and the waves.
 *
 * The turbines are simulated. Their states, faults and readings come from a model of the farm, then the model is
 * held to the real output every minute: in a storm the windiest turbines stop until the farm makes what the meter
 * says, and the wind at every rotor is scaled so the running turbines add up to it. Crews, vessels and faults are
 * simulated too. Elexon shows no curtailment orders for the farm on either day, so the grid operator sends none.
 *
 * Grid time is seconds from local midnight on the first day of the replay. The storm replay runs from STORM_BASE,
 * so any moment, real day included, can be drawn again from `t` alone.
 */

export const MIN = 60;
export const HOUR = 3600;
export const DAY = 86_400;

/** One model minute per tick, so live running is 60 times real time. */
export const TICK_MS = 1000;
export const SCENARIO_S = 90;
/** The storm replay covers 15 hours, from 16:00 on 3 October 2025, so it runs ten model minutes a second. */
const SCENARIO_MIN = 900;
export const SPEED = SCENARIO_MIN / SCENARIO_S;
/** Where the storm data starts in grid time, far from the record day's. */
const STORM_BASE = 100 * DAY;
/** The record day opens at noon on 25 March 2026, ninety model minutes before the national record. */
const RECORD_START = DAY + 12 * HOUR;
const STORM_START = STORM_BASE + DAY + 16 * HOUR;

export const FARM = REAL_FARM.name;
export const ROWS = 7;
export const COLS = 12;
const COUNT = ROWS * COLS;
export const RATED = REAL_FARM.ratedMw;
const INSTALLED = REAL_FARM.installedMw;
/** The farm's capacity, which its metered output never passes. */
export const EXPORT_LIMIT = INSTALLED;
const CUT_IN = 3;
export const CUT_OUT = 25;
export const CTV_HS = 1.5;
export const CABLE_MAX = 90;
export const GBX_WARN = 75;
const GBX_TRIP = 85;
/** Daily energy budget at the export point, MWh: a 40% capacity factor. Simulated. */
export const BUDGET_MWH = Math.round((INSTALLED * 24 * 0.4) / 100) * 100;
export const ROW_NAMES = ["A", "B", "C", "D", "E", "F", "G"];
export const VESSELS = ["Crew boat A", "Crew boat B"];
const SEED = 20_261_217;
const LOG_SIZE = 700;
const MINS_SIZE = 1500;
const FRAMES_SIZE = 292;

/* Layout ------------------------------------------------------------------------------------ */

export interface Spec {
  id: string;
  row: number;
  col: number;
  /** Kilometres east and north of the farm's south-west corner. */
  x: number;
  y: number;
  /** Share of the reference power curve this turbine delivers. */
  eff: number;
  /** Its own high-wind cut-out, around 25 m/s. */
  cut: number;
  gbx: number;
}

export const D07 = 3 * COLS + 6;
/** Two turbines that run below the power curve all the time, for the performance panel. */
const LOW_PERFORMERS: Record<number, string> = { [2 * COLS + 8]: "Yaw sensor offset suspected", [5 * COLS + 2]: "Leading-edge erosion on blade 2" };

export const TURBINES: Spec[] = (() => {
  const r = rng(SEED + 11);
  const out: Spec[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const i = row * COLS + col;
      out.push({
        id: `${ROW_NAMES[row]}${String(col + 1).padStart(2, "0")}`,
        row,
        col,
        x: col * 1.15 + row * 0.42 + (r() - 0.5) * 0.16,
        y: row * 1.3 + 0.18 * Math.sin((col / 11) * Math.PI) + (r() - 0.5) * 0.12,
        eff: i === 2 * COLS + 8 ? 0.86 : i === 5 * COLS + 2 ? 0.88 : 0.975 + r() * 0.04,
        cut: 24.5 + r() * 1.0,
        gbx: 34 + r() * 6,
      });
    }
  }
  return out;
})();

export const OSS = { x: 7.25, y: 3.25 };
export const SHORE_X = -3.2;

export const idOf = (i: number) => TURBINES[i]?.id ?? "";
export const indexOf = (id: string) => TURBINES.findIndex((t) => t.id === id);

/* Power curve and wakes ---------------------------------------------------------------------- */

/** Reference power curve of the 7 MW turbine, MW, without the cut-out: rated from about 13 m/s. */
export function curve(v: number): number {
  if (v < CUT_IN) return 0;
  return Math.min(RATED, (RATED * 1.03) / (1 + Math.exp(-(v - 9) / 1.25)));
}

/** How strongly a rotor slows the wind behind it, relative to below rated speed. */
function thrust(v: number): number {
  if (v < CUT_IN) return 0;
  if (v <= 10) return 1;
  const ct = 0.8 * Math.pow(10 / v, 2.2);
  return (1 - Math.sqrt(1 - ct)) / (1 - Math.sqrt(0.2));
}

const ROTOR = 0.222;
const wakeCache = new Map<number, Float64Array>();

/** Velocity deficit at each turbine behind the others, for a wind from `dir` degrees, below rated speed. */
function wakeFor(dir: number): Float64Array {
  const key = Math.round((((dir % 360) + 360) % 360) / 2) % 180;
  const hit = wakeCache.get(key);
  if (hit) return hit;
  const out = new Float64Array(COUNT);
  const offsets = [-8, -4, 0, 4, 8];
  for (const o of offsets) {
    const to = ((key * 2 + o + 180) * Math.PI) / 180;
    const ux = Math.sin(to);
    const uy = Math.cos(to);
    for (let j = 0; j < COUNT; j++) {
      const tj = TURBINES[j];
      let sum = 0;
      for (let i = 0; i < COUNT; i++) {
        if (i === j) continue;
        const ti = TURBINES[i];
        const dx = tj.x - ti.x;
        const dy = tj.y - ti.y;
        const s = dx * ux + dy * uy;
        if (s <= 0.05) continue;
        const c = -dx * uy + dy * ux;
        const sig = 0.35 * ROTOR + 0.05 * s;
        const d = 0.3 * (ROTOR / (ROTOR + 0.1 * s)) ** 2 * Math.exp(-(c * c) / (2 * sig * sig));
        sum += d * d;
      }
      out[j] += Math.sqrt(sum) / offsets.length;
    }
  }
  wakeCache.set(key, out);
  return out;
}

/* Weather ----------------------------------------------------------------------------------- */

export interface Weather {
  /** Free-stream wind at hub height, m/s. */
  wind: number;
  gust: number;
  /** Direction the wind comes from, degrees. */
  dir: number;
  /** Significant wave height, m. */
  hs: number;
  /** Mean wave period, s. */
  tp: number;
}

/** The storm replay while it plays: when it started and when it ends, so the scenario's story can follow it. */
export interface Storm {
  t0: number;
  t1: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (x: number) => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

/** The real day that holds `t`, and where it starts in grid time. */
function dayAt(t: number): { d: RealDay; base: number } {
  return t >= STORM_BASE ? { d: STORM_DAY, base: STORM_BASE } : { d: RECORD_DAY, base: 0 };
}

/** The date and time on the replay clock, such as "25 Mar 12:03". */
export function stamp(t: number): string {
  const { d, base } = dayAt(t);
  const k = clamp(Math.floor((t - base) / DAY), 0, d.dates.length - 1);
  const [, m, day] = d.dates[k].split("-").map(Number);
  return `${day} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${clock(t)}`;
}

/** The day the replay at `t` is about, for labels. */
export const dayLabel = (t: number) => (t >= STORM_BASE ? "3 October 2025" : "25 March 2026");

/** Britain's record half hour on the record day, 13:30 to 14:00: 23,880 MW of wind, NESO and Elexon. */
export const isRecord = (t: number) => t >= DAY + 13.5 * HOUR && t < DAY + 14 * HOUR;

/** The last moment the replay holds data for. */
function dataEnd(t: number): number {
  const { d, base } = dayAt(t);
  return base + d.dates.length * DAY - 2 * MIN;
}

/** Linear interpolation through a series sampled every `step` seconds from `t0`. */
function sample(list: readonly number[], t0: number, step: number, t: number): number {
  const x = clamp((t - t0) / step, 0, list.length - 1);
  const i = Math.floor(x);
  const j = Math.min(list.length - 1, i + 1);
  return list[i] + (list[j] - list[i]) * (x - i);
}

/** Interpolates a direction the short way round. */
function angle(list: readonly number[], t0: number, step: number, t: number): number {
  const x = clamp((t - t0) / step, 0, list.length - 1);
  const i = Math.floor(x);
  const j = Math.min(list.length - 1, i + 1);
  const delta = ((((list[j] - list[i]) % 360) + 540) % 360) - 180;
  return (list[i] + delta * (x - i) + 360) % 360;
}

const hourly = (key: "wind" | "gust" | "hs" | "tp" | "fcWind", t: number) => {
  const { d, base } = dayAt(t);
  return sample(d[key], base, HOUR, t);
};

/** Metered output, MW: half-hour averages drawn through the middle of each half hour. */
function realOutput(t: number): number {
  const { d, base } = dayAt(t);
  return Math.max(0, sample(d.output, base + 15 * MIN, 30 * MIN, t));
}

/** Noise in -0.5..0.5, fixed for each model minute and channel. */
function noise(t: number, ch: number): number {
  return rng((Math.floor(t / MIN) * 7919 + ch * 104_729 + SEED) >>> 0)() - 0.5;
}

interface Mean {
  wind: number;
  dir: number;
  hs: number;
  rough: number;
}

/** The real weather at the site: hourly ERA5 and waves, drawn smoothly between the hours. */
function meanAt(t: number): Mean {
  const { d, base } = dayAt(t);
  const wind = sample(d.wind, base, HOUR, t);
  // Turbulence at each rotor grows with the wind. It is simulated, the farm-wide numbers are not.
  return { wind, dir: angle(d.dir, base, HOUR, t), hs: hourly("hs", t), rough: 0.25 + 0.025 * wind };
}

export function weatherAt(t: number): Weather {
  const a = meanAt(t);
  return { wind: a.wind, gust: Math.max(a.wind, hourly("gust", t)), dir: a.dir, hs: a.hs, tp: hourly("tp", t) };
}

/** The previous day's forecast wind. No open wave forecast is archived, so waves ahead are the hindcast. */
export function forecastAt(t: number): { wind: number; hs: number; dir: number } {
  const { d, base } = dayAt(t);
  return { wind: hourly("fcWind", t), hs: hourly("hs", t), dir: angle(d.fcDir, base, HOUR, t) };
}

/** Farm export the forecast expects for a hub-height wind, MW. The farm rode out winds to about 27 m/s at the site. */
function farmCurve(v: number): number {
  const p = Math.min(EXPORT_LIMIT, INSTALLED * (curve(v * 1.1) / RATED) * 0.97);
  return v > 27 ? p * Math.max(0, 1 - (v - 27) / 3) : p;
}

export const forecastMw = (t: number) => farmCurve(forecastAt(t).wind);

/* Maintenance plan, faults and grid orders --------------------------------------------------- */

export type JobPhase = "planned" | "risk" | "waiting" | "transit" | "working" | "done" | "cancelled" | "recalled";

export interface Job {
  id: string;
  vessel: number;
  turbine: number;
  task: string;
  start: number;
  end: number;
  /** For the storm repair: when the fault was found and when the crew could set off. */
  found?: number;
  depart?: number;
}

const TASKS = ["Annual service", "Blade inspection", "Pitch battery swap", "Converter fan swap", "Lightning receptor check", "Yaw brake pads", "Bolt torque check", "Cooling pump swap"];
const dayJobs = new Map<number, Job[]>();

function jobsOfDay(d: number): Job[] {
  const hit = dayJobs.get(d);
  if (hit) return hit;
  const r = rng(SEED + 1000 + d * 31);
  const used = new Set<number>([D07]);
  const pick = () => {
    let i = Math.floor(r() * COUNT);
    while (used.has(i)) i = (i + 7) % COUNT;
    used.add(i);
    return i;
  };
  const plan: [number, number, number][] = [
    [0, 7.5, 4],
    [0, 12.75, 3],
    [1, 8, 3.5],
    [1, 13, 3.25],
  ];
  const jobs = plan.map(([vessel, h, len], k) => ({
    id: `d${d}-${k}`,
    vessel,
    turbine: pick(),
    task: TASKS[Math.floor(r() * TASKS.length)],
    start: d * DAY + h * HOUR,
    end: d * DAY + (h + len) * HOUR,
  }));
  if (dayJobs.size > 12) dayJobs.clear();
  dayJobs.set(d, jobs);
  return jobs;
}

/** Minutes into the storm replay when the farm restarts, 04:00 on 4 October, and D07 does not. Its fault is simulated. */
const FAULT_M = 720;
const windows = new Map<number, number>();

/** The first time from `from` that the sea stays under the transfer limit for two hours, or Infinity if the data has none. */
function firstWindow(from: number): number {
  const hit = windows.get(from);
  if (hit !== undefined) return hit;
  let found = Infinity;
  for (let x = from; x <= dataEnd(from) - 2 * HOUR && found === Infinity; x += 15 * MIN) {
    let ok = true;
    for (let y = x; y < x + 2 * HOUR && ok; y += 15 * MIN) ok = weatherAt(y).hs <= CTV_HS;
    if (ok) found = x;
  }
  windows.set(from, found);
  return found;
}

/** The repair the storm leaves behind: D07's gearbox, done by the first crew transfer the real sea allows. */
function repairJob(s: Storm): Job {
  const found = s.t0 + FAULT_M * MIN;
  const depart = firstWindow(found);
  return { id: `r${s.t0}`, vessel: 1, turbine: D07, task: "Gearbox oil pump repair", found, depart, start: depart + 40 * MIN, end: depart + 110 * MIN };
}

/** Jobs from the day before to the day after `t`, plus any storm repairs. */
export function jobsAround(t: number, storms: Storm[]): Job[] {
  const d = Math.floor(t / DAY);
  const out = [...jobsOfDay(d - 1), ...jobsOfDay(d), ...jobsOfDay(d + 1)];
  for (const s of storms) {
    const j = repairJob(s);
    if (j.end > t - 2 * DAY) out.push(j);
  }
  return out;
}

export function jobPhase(job: Job, t: number): JobPhase {
  if (job.found !== undefined && job.depart !== undefined) {
    if (t < job.found) return "planned";
    if (t < job.depart) return "waiting";
    if (t < job.start) return "transit";
    return t < job.end ? "working" : "done";
  }
  if (t < job.start) return forecastAt(job.start).hs > CTV_HS ? "risk" : "planned";
  if (weatherAt(job.start).hs > CTV_HS) return "cancelled";
  for (let x = job.start + 15 * MIN; x <= Math.min(t, job.end); x += 15 * MIN) {
    if (weatherAt(x).hs > CTV_HS + 0.25) return "recalled";
  }
  return t < job.end ? "working" : "done";
}

/** When a recalled job's crew left the turbine. */
export function recalledAt(job: Job): number {
  for (let x = job.start + 15 * MIN; x <= job.end; x += 15 * MIN) {
    if (weatherAt(x).hs > CTV_HS + 0.25) return x;
  }
  return job.end;
}

type BgKind = "conv" | "pitch" | "yaw" | "gbxw";
interface BgEvent {
  turbine: number;
  kind: BgKind;
  start: number;
  end: number;
}

const dayEvents = new Map<number, BgEvent[]>();
const BG_KINDS: BgKind[] = ["conv", "pitch", "yaw", "gbxw", "conv", "pitch"];

/** Everyday faults: a few short ones each day, scattered over the farm. */
function eventsOfDay(d: number): BgEvent[] {
  const hit = dayEvents.get(d);
  if (hit) return hit;
  const r = rng(SEED + 5000 + d * 17);
  const out: BgEvent[] = [];
  const n = 4 + Math.floor(r() * 2);
  for (let k = 0; k < n; k++) {
    const kind = BG_KINDS[Math.floor(r() * BG_KINDS.length)];
    let turbine = Math.floor(r() * COUNT);
    if (turbine === D07) turbine = (turbine + 5) % COUNT;
    const start = d * DAY + Math.floor(r() * 23 * 60) * MIN;
    const len = kind === "conv" ? 35 + r() * 60 : 25 + r() * 50;
    out.push({ turbine, kind, start, end: start + Math.round(len) * MIN });
  }
  if (dayEvents.size > 12) dayEvents.clear();
  dayEvents.set(d, out);
  return out;
}

function eventsAt(t: number): BgEvent[] {
  const d = Math.floor(t / DAY);
  return [...eventsOfDay(d - 1), ...eventsOfDay(d)].filter((e) => e.start <= t && e.end > t);
}

export interface Order {
  id: string;
  /** When the grid operator sent it. Nothing on screen may show an order before this. */
  issued: number;
  from: number;
  to: number;
  mw: number;
  reason: string;
}

/** Grid operator orders. Elexon shows no bid-offer acceptances on the farm's units on either day, so there are none. */
const ORDERS: Order[] = [];

/** Orders the farm had received by `t`. */
export const knownOrders = (t: number): Order[] => ORDERS.filter((o) => o.issued <= t);

function orderAt(t: number): Order | null {
  return ORDERS.find((o) => o.from <= t && o.to > t) ?? null;
}

/* Turbines and the farm ---------------------------------------------------------------------- */

export type TState = "run" | "idle" | "curtail" | "derate" | "storm" | "fault" | "maint";

export const STATE_LABEL: Record<TState, string> = {
  run: "Generating",
  idle: "Waiting for wind",
  curtail: "Curtailed",
  derate: "Derated",
  storm: "High-wind stop",
  fault: "Fault",
  maint: "Maintenance",
};

export const STATE_STATUS: Record<TState, Status> = {
  run: "normal",
  idle: "normal",
  curtail: "watch",
  derate: "watch",
  storm: "watch",
  fault: "critical",
  maint: "offline",
};

export const STATE_ORDER: TState[] = ["run", "idle", "curtail", "derate", "storm", "fault", "maint"];

interface Turbine {
  st: TState;
  /** Output, MW. */
  p: number;
  /** What it could make now if it were not curtailed, MW. */
  avail: number;
  /** Wind at its rotor after the wakes of the turbines upwind, m/s. */
  v: number;
  v10: number;
  rpm: number;
  pitch: number;
  gbx: number;
  since: number;
}

type Kind = "wind" | "storm" | "order" | "fcst" | "access" | "cable" | "conv" | "gbx" | "gbxw" | "pitch" | "yaw" | "perf";

export interface Active {
  key: string;
  /** Turbine index, or -1 for the farm as a whole. */
  turbine: number;
  kind: Kind;
  status: Status;
  since: number;
}

export interface Farm {
  t: number;
  wx: Weather;
  /** Forecast export now, MW. */
  fc: number;
  turbines: Turbine[];
  order: Order | null;
  limit: number;
  gen: number;
  exp: number;
  /** Sum of what the turbines able to run could make, before curtailment. */
  avail: number;
  curt: number;
  /** Wake loss by row and for the farm, percent of free-stream power. */
  rows: number[];
  wake: number;
  cable: number;
  day: { mwh: number; up: number; all: number };
  alarms: Active[];
  /** Minutes into the storm scenario, or null. */
  m: number | null;
}

export interface Sample {
  t: number;
  gen: number;
  exp: number;
  avail: number;
  fc: number;
  limit: number;
  wind: number;
  gust: number;
  hs: number;
  run: number;
  stopped: number;
  curt: number;
  rows: number[];
  wake: number;
  availability: number;
  cf: number;
  mwh: number;
  alarms: number;
}

interface LogEvent {
  id: number;
  key: string;
  turbine: number;
  kind: Kind;
  status: Status;
  t: number;
  cleared: number | null;
  title: string;
}

export interface Sim {
  farm: Farm;
  mins: Sample[];
  frames: Farm[];
  log: LogEvent[];
  nextId: number;
  storms: Storm[];
  /** The scenario storm while it runs. */
  scenario: Storm | null;
}

const losses = (gen: number) => gen * (0.012 + (0.018 * gen) / INSTALLED);

/** Generation needed for `exp` MW to arrive onshore. */
function genFor(exp: number): number {
  let g = exp;
  for (let k = 0; k < 4; k++) g = exp + losses(g);
  return g;
}

function stepFarm(prev: Farm, storms: Storm[], jobs: Job[]): Farm {
  const t = prev.t + MIN;
  const wx = weatherAt(t);
  const storm = storms.find((x) => t >= x.t0 && t < x.t1) ?? null;
  const m = storm ? (t - storm.t0) / MIN : null;
  const wake = wakeFor(wx.dir);
  const rough = meanAt(t).rough;
  const events = eventsAt(t);
  const maint = new Set<number>();
  for (const j of jobs) if (j.start <= t && j.end > t && jobPhase(j, t) === "working") maint.add(j.turbine);
  // After the storm D07 does not restart until a crew has been out. Its oil runs hot for the last half hour before.
  const d07Down = storms.some((x) => t >= x.t0 + FAULT_M * MIN && t < repairJob(x).end);
  const d07Heat = storms.reduce((h, x) => {
    const k = (t - x.t0) / MIN - (FAULT_M - 40);
    return k >= 0 && k < 40 ? Math.max(h, 52 * ease(k / 30)) : h;
  }, 0);

  const rowFree = new Array(ROWS).fill(0);
  const rowWaked = new Array(ROWS).fill(0);
  // Gusts and fronts cross the farm with the wind, so the turbines downwind see the same weather a little later.
  const to = ((wx.dir + 180) * Math.PI) / 180;
  const ux = Math.sin(to);
  const uy = Math.cos(to);
  const centre = 7.5 * ux + 4 * uy;
  const pace = Math.max(0.35, 0.04 * wx.wind);
  const pre = TURBINES.map((spec, i) => {
    const w = prev.turbines[i];
    const lag = (spec.x * ux + spec.y * uy - centre) / pace;
    const free = Math.max(0, meanAt(t - lag * MIN).wind * (1 + 0.025 * Math.sin(spec.x / 3.1 + t / 2400)) + noise(t, 100 + i) * rough);
    const v = Math.max(0, free * (1 - wake[i] * thrust(free)));
    rowFree[spec.row] += curve(free);
    rowWaked[spec.row] += curve(v);
    const ev = events.filter((e) => e.turbine === i);
    let derate = 1;
    let eff = spec.eff;
    let fault = ev.some((e) => e.kind === "conv");
    let heat = 0;
    if (ev.some((e) => e.kind === "pitch")) derate = Math.min(derate, 0.6);
    if (ev.some((e) => e.kind === "gbxw")) {
      derate = Math.min(derate, 0.7);
      heat = 34;
    }
    if (ev.some((e) => e.kind === "yaw")) eff *= 0.86;
    if (i === D07) {
      heat = Math.max(heat, d07Heat);
      if (d07Heat > 40) derate = Math.min(derate, 0.5);
      if (d07Down) fault = true;
    }
    return { v, derate, eff, fault, heat, maint: maint.has(i), w };
  });

  // Hold the model to the meter. In a gale the farm makes less than its turbines could: the windiest have stopped.
  const need = genFor(realOutput(t));
  const able = pre.map((x, i) => (x.fault || x.maint ? -1 : i)).filter((i) => i >= 0);
  const cap = (i: number) => RATED * pre[i].eff * pre[i].derate;
  const stopped = new Set<number>();
  const capAll = able.reduce((a, i) => a + cap(i), 0);
  if (wx.wind > 20 && need < 0.9 * capAll) {
    const wasStopped = (i: number) => (prev.turbines[i].st === "storm" ? 1 : 0);
    const order = [...able].sort((a, b) => wasStopped(b) - wasStopped(a) || pre[b].v - pre[a].v);
    let left = capAll;
    for (const i of order) {
      if (left <= need * 1.03 + 0.5) break;
      stopped.add(i);
      left -= cap(i);
    }
  }
  // Then the wind at every running rotor is scaled so the farm makes what the meter says.
  const running = able.filter((i) => !stopped.has(i));
  const make = (k: number) => running.reduce((a, i) => a + curve(pre[i].v * k) * pre[i].eff * pre[i].derate, 0);
  // At full output any wind above rated fits, so take the lowest that gets the farm there.
  const target = Math.min(need, 0.995 * running.reduce((a, i) => a + cap(i), 0));
  let k = 1;
  if (running.length) {
    let lo = 0.2;
    let hi = 2.2;
    if (make(hi) <= target) k = hi;
    else if (make(lo) >= target) k = lo;
    else {
      for (let it = 0; it < 18; it++) {
        const mid = (lo + hi) / 2;
        if (make(mid) < target) lo = mid;
        else hi = mid;
      }
      k = (lo + hi) / 2;
    }
  }

  const order = orderAt(t);
  const limit = Math.min(EXPORT_LIMIT, order?.mw ?? Infinity);
  const turbines: Turbine[] = pre.map((x, i) => {
    const w = x.w;
    const vRun = x.v * k;
    const out = curve(vRun) * x.eff * x.derate;
    let state: TState;
    if (x.fault) state = "fault";
    else if (x.maint) state = "maint";
    else if (stopped.has(i)) state = "storm";
    else if (out < 0.05) state = "idle";
    else if (x.derate < 1) state = "derate";
    else state = "run";
    const spinning = state === "run" || state === "derate";
    const v = spinning || state === "idle" ? vRun : x.v;
    const p = spinning ? out : 0;
    const v10 = w.v10 + (v - w.v10) * 0.2;
    const rpm = spinning ? Math.min(11, 3 + 0.65 * v) : state === "idle" ? 0.8 : 0;
    const pitch = spinning ? Math.max(0, (v - 13) * 1.7) : 86;
    const gbxTarget = 36 + 22 * (p / RATED) + x.heat;
    const gbx = w.gbx + (gbxTarget - w.gbx) * 0.08;
    return { st: state, p, avail: p, v, v10, rpm, pitch, gbx, since: state === w.st ? w.since : t };
  });
  const sumAvail = turbines.reduce((a, x) => a + x.avail, 0);

  const gen = turbines.reduce((a, x) => a + x.p, 0);
  const exp = gen - losses(gen);
  const cableTarget = 22 + 56 * (exp / EXPORT_LIMIT) ** 2;
  const cable = prev.cable + (cableTarget - prev.cable) * 0.02;
  const rows = rowFree.map((fr, r) => (fr > 0.5 ? 100 * (1 - rowWaked[r] / fr) : 0));
  const freeAll = rowFree.reduce((a, b) => a + b, 0);
  const wakeAll = freeAll > 0.5 ? 100 * (1 - rowWaked.reduce((a, b) => a + b, 0) / freeAll) : 0;

  const newDay = Math.floor(t / DAY) !== Math.floor(prev.t / DAY);
  const base = newDay ? { mwh: 0, up: 0, all: 0 } : prev.day;
  const up = turbines.filter((x) => x.st !== "fault" && x.st !== "maint").length;
  const day = { mwh: base.mwh + exp / 60, up: base.up + up, all: base.all + COUNT };

  const farm: Farm = {
    t,
    wx,
    fc: forecastMw(t),
    turbines,
    order,
    limit,
    gen,
    exp,
    avail: sumAvail,
    curt: Math.max(0, sumAvail - gen),
    rows,
    wake: wakeAll,
    cable,
    day,
    alarms: [],
    m,
  };
  farm.alarms = alarmsOf(farm, prev, storms, jobs, events);
  return farm;
}

function alarmsOf(farm: Farm, prev: Farm, storms: Storm[], jobs: Job[], events: BgEvent[]): Active[] {
  const t = farm.t;
  const out: Active[] = [];
  const since = (key: string) => prev.alarms.find((a) => a.key === key)?.since ?? t;
  const add = (key: string, turbine: number, kind: Kind, status: Status) => out.push({ key, turbine, kind, status, since: since(key) });

  const stopped = farm.turbines.filter((x) => x.st === "storm").length;
  if (stopped >= 3) add("wind", -1, "wind", stopped >= 20 ? "critical" : "watch");
  let peak = 0;
  for (let x = t; x <= t + 3 * HOUR; x += 20 * MIN) peak = Math.max(peak, forecastAt(x).wind * 1.3);
  if (stopped < 3 && peak > (prev.alarms.some((a) => a.key === "storm") ? 27 : 30)) add("storm", -1, "storm", "watch");
  if (farm.order) add(`order-${farm.order.id}`, -1, "order", "watch");
  // Curtailment is ordered and paid for, so only a shortfall in what the farm could make counts against the forecast.
  const had = (key: string) => prev.alarms.some((a) => a.key === key);
  const could = farm.exp + farm.curt * 0.97;
  if (farm.fc - could > 100 && could < farm.fc * (had("fcst") ? 0.8 : 0.7)) add("fcst", -1, "fcst", "watch");
  const waiting = jobs.some((j) => j.found !== undefined && jobPhase(j, t) === "waiting");
  if (waiting) add("access", -1, "access", "watch");
  if (farm.cable > (had("cable") ? 81 : 84)) add("cable", -1, "cable", farm.cable > CABLE_MAX - 2 ? "critical" : "watch");

  farm.turbines.forEach((x, i) => {
    const gearbox = i === D07 && storms.length > 0;
    if (x.st === "fault") add(`${i}-${gearbox ? "gbx" : "conv"}`, i, gearbox ? "gbx" : "conv", "critical");
    else if (x.gbx > (had(`${i}-gbxw`) ? GBX_WARN - 3 : GBX_WARN)) add(`${i}-gbxw`, i, "gbxw", "watch");
  });
  for (const e of events) {
    if (e.kind === "pitch" || e.kind === "yaw") add(`${e.turbine}-${e.kind}`, e.turbine, e.kind, "watch");
  }
  for (const k of Object.keys(LOW_PERFORMERS)) {
    const i = Number(k);
    const x = farm.turbines[i];
    const band = had(`${i}-perf`) ? [4, 13] : [5.5, 11.5];
    if ((x.st === "run" || x.st === "curtail") && farm.wx.wind > band[0] && farm.wx.wind < band[1]) add(`${i}-perf`, i, "perf", "watch");
  }
  // High-wind stops are listed once for the farm, but each turbine's stop still counts in its alarm history.
  farm.turbines.forEach((x, i) => {
    if (x.st === "storm") out.push({ key: `${i}-wind`, turbine: i, kind: "wind", status: "watch", since: since(`${i}-wind`) });
  });
  return out;
}

/* Words for alarms --------------------------------------------------------------------------- */

export const clock = (t: number) => {
  const m = Math.floor((((t % DAY) + DAY) % DAY) / MIN);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** The first time from `t` that the forecast sea allows crew transfers for at least two hours. */
function nextWindow(t: number): number | null {
  let run = 0;
  for (let x = t; x < t + 30 * HOUR; x += 15 * MIN) {
    if (forecastAt(x).hs <= CTV_HS) {
      run += 15;
      if (run >= 120) return x - (run - 15) * MIN;
    } else run = 0;
  }
  return null;
}

export function describe(a: Active, farm: Farm): { title: string; detail: string } {
  const id = idOf(a.turbine);
  const x = farm.turbines[a.turbine];
  switch (a.kind) {
    case "wind": {
      if (a.turbine >= 0) return { title: `${id} high-wind stop`, detail: "Restarts as the wind eases" };
      const n = farm.turbines.filter((y) => y.st === "storm").length;
      return { title: `High-wind cut-out, ${n} turbines stopped`, detail: `Wind ${farm.wx.wind.toFixed(0)} m/s with gusts of ${farm.wx.gust.toFixed(0)}. They restart as the wind eases` };
    }
    case "storm": {
      let peak = 0;
      for (let y = farm.t; y <= farm.t + 3 * HOUR; y += 20 * MIN) peak = Math.max(peak, forecastAt(y).wind * 1.3);
      return { title: "Storm warning", detail: `Gusts up to ${Math.round(peak)} m/s forecast in the next 3 hours. Crews stay in port` };
    }
    case "order":
      return {
        title: `Grid operator limit of ${farm.order?.mw ?? 0} MW`,
        detail: farm.order ? `${farm.order.reason}. Curtailing ${Math.round(farm.curt)} MW until ${clock(farm.order.to)}` : "",
      };
    case "fcst": {
      const short = farm.fc > 0 ? Math.round((100 * (farm.fc - farm.exp)) / farm.fc) : 0;
      return { title: `Output ${short}% below forecast`, detail: `${Math.round(farm.fc - farm.exp)} MW short of the traded position` };
    }
    case "access": {
      const w = nextWindow(farm.t);
      return { title: "D07 repair waiting for calmer seas", detail: `Waves ${farm.wx.hs.toFixed(1)} m against a ${CTV_HS} m limit for crew transfer. ${w ? `Window forecast from ${clock(w)}` : "No window in the forecast yet"}` };
    }
    case "cable":
      return { title: "Export cable running hot", detail: `Conductor at ${farm.cable.toFixed(0)} °C against a ${CABLE_MAX} °C limit` };
    case "conv":
      return { title: `${id} converter trip`, detail: "Stopped. Remote reset under way" };
    case "gbx":
      return { title: `${id} gearbox fault, stopped`, detail: "Oil pump failed. Needs a technician on the turbine" };
    case "gbxw":
      return { title: `${id} gearbox oil hot`, detail: `${x ? x.gbx.toFixed(0) : "–"} °C, derated. Trips at ${GBX_TRIP} °C` };
    case "pitch":
      return { title: `${id} pitch system warning`, detail: "Running at 60% while the battery is checked" };
    case "yaw":
      return { title: `${id} yaw misalignment`, detail: "Nacelle off the wind, output about 14% low" };
    case "perf":
      return { title: `${id} below power curve`, detail: LOW_PERFORMERS[a.turbine] ?? "Output low for its wind" };
  }
}

/* Stepping, history and the scenario --------------------------------------------------------- */

function sampleOf(f: Farm): Sample {
  const run = f.turbines.filter((x) => x.p > 0.05).length;
  const hours = ((f.t % DAY) + MIN) / HOUR;
  return {
    t: f.t,
    gen: f.gen,
    exp: f.exp,
    avail: f.avail,
    fc: f.fc,
    limit: f.limit,
    wind: f.wx.wind,
    gust: f.wx.gust,
    hs: f.wx.hs,
    run,
    stopped: COUNT - run,
    curt: f.curt,
    rows: f.rows,
    wake: f.wake,
    availability: f.day.all ? (100 * f.day.up) / f.day.all : 100,
    cf: (100 * f.day.mwh) / (INSTALLED * Math.max(1 / 60, hours)),
    mwh: f.day.mwh,
    alarms: countAlarms(f),
  };
}

/** Alarms an operator would count: one farm-wide entry for a high-wind cut-out, not one per turbine. */
function countAlarms(f: Farm): number {
  return f.alarms.filter((a) => !(a.kind === "wind" && a.turbine >= 0)).length;
}

/** The log keeps a title that stays true after the alarm clears, so counts that change while it is open are left out. */
function titleOf(a: Active, farm: Farm): string {
  if (a.kind === "wind" && a.turbine < 0) return "High-wind cut-out";
  if (a.kind === "fcst") return "Output below forecast";
  if (a.kind === "access") return "D07 repair waiting for calmer seas";
  return describe(a, farm).title;
}

function step(s: Sim): Sim {
  const jobs = jobsAround(s.farm.t + MIN, s.storms);
  const farm = stepFarm(s.farm, s.storms, jobs);
  let log = s.log;
  let nextId = s.nextId;
  const before = new Set(s.farm.alarms.map((a) => a.key));
  const after = new Set(farm.alarms.map((a) => a.key));
  for (const a of farm.alarms) {
    if (before.has(a.key)) continue;
    log = [...log, { id: nextId, key: a.key, turbine: a.turbine, kind: a.kind, status: a.status, t: farm.t, cleared: null, title: titleOf(a, farm) }];
    nextId += 1;
  }
  for (const a of s.farm.alarms) {
    if (after.has(a.key)) continue;
    for (let k = log.length - 1; k >= 0; k--) {
      if (log[k].key === a.key && log[k].cleared === null) {
        log = [...log.slice(0, k), { ...log[k], cleared: farm.t }, ...log.slice(k + 1)];
        break;
      }
    }
  }
  // A farm alarm that gets worse keeps its place but takes the new status.
  for (const a of farm.alarms) {
    const was = s.farm.alarms.find((b) => b.key === a.key);
    if (!was || was.status === a.status) continue;
    for (let k = log.length - 1; k >= 0; k--) {
      if (log[k].key === a.key && log[k].cleared === null) {
        log = [...log.slice(0, k), { ...log[k], status: a.status }, ...log.slice(k + 1)];
        break;
      }
    }
  }
  if (log.length > LOG_SIZE) log = log.slice(-LOG_SIZE);
  const mins = [...s.mins, sampleOf(farm)];
  const frames = farm.t % (5 * MIN) === 0 ? [...s.frames, farm] : s.frames;
  const scenario = s.scenario && farm.t >= s.scenario.t1 ? null : s.scenario;
  return {
    ...s,
    farm,
    log,
    nextId,
    mins: mins.length > MINS_SIZE ? mins.slice(-MINS_SIZE) : mins,
    frames: frames.length > FRAMES_SIZE ? frames.slice(-FRAMES_SIZE) : frames,
    scenario,
  };
}

/** A real day at `at`, with every minute since local midnight on the day before stepped through the model. */
export function createSim(which: "record" | "storm" = "record"): Sim {
  const at = which === "storm" ? STORM_START : RECORD_START;
  const base = which === "storm" ? STORM_BASE : 0;
  const t0 = base;
  const wx = weatherAt(t0);
  const turbines: Turbine[] = TURBINES.map((spec) => ({ st: "run", p: 0, avail: 0, v: wx.wind, v10: wx.wind, rpm: 0, pitch: 0, gbx: spec.gbx + 20, since: t0 }));
  const farm: Farm = {
    t: t0 - MIN,
    wx,
    fc: forecastMw(t0),
    turbines,
    order: null,
    limit: EXPORT_LIMIT,
    gen: 0,
    exp: 0,
    avail: 0,
    curt: 0,
    rows: new Array(ROWS).fill(0),
    wake: 0,
    cable: 50,
    day: { mwh: 0, up: 0, all: 0 },
    alarms: [],
    m: null,
  };
  // The storm replay's story, D07's fault included, starts with it.
  const storms: Storm[] = which === "storm" ? [{ t0: at, t1: at + SCENARIO_MIN * MIN }] : [];
  let s: Sim = { farm, mins: [], frames: [], log: [], nextId: 1, storms, scenario: null };
  for (let k = 0; k <= (at - t0) / MIN; k++) s = step(s);
  return which === "storm" ? { ...s, scenario: storms[0] } : s;
}

/** True once the replay has run out of data: the dashboard starts the record day again. */
const finished = (s: Sim) => s.farm.t >= dataEnd(s.farm.t);

/** Advances the farm. While the storm replays it catches up with the scenario clock, ten model minutes a second. */
export function advance(s: Sim, scenarioMin: number | null): Sim {
  if (finished(s)) return createSim("record");
  let next = step(s);
  if (!next.scenario || scenarioMin === null) return next;
  const target = Math.min(SCENARIO_MIN, Math.round(scenarioMin));
  for (let k = 0; k < 14 && next.scenario && (next.farm.t - next.scenario.t0) / MIN < target; k++) next = step(next);
  return next;
}

/** The storm replay: 3 October 2025 from 16:00, with the day before behind it. */
export function startScenario(): Sim {
  return createSim("storm");
}

/** Back to the record day. */
export function stopScenario(): Sim {
  return createSim("record");
}

/* Reading the history ------------------------------------------------------------------------ */

/** The frame nearest to `t`, at or before it. */
export function frameAt(s: Sim, t: number): Farm {
  const f = s.frames;
  if (!f.length || t >= s.farm.t) return s.farm;
  let lo = 0;
  let hi = f.length - 1;
  if (t <= f[0].t) return f[0];
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (f[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return f[lo];
}

export interface Bucket {
  /** End of the bucket. */
  t: number;
  n: number;
  exp: number;
  /** What the farm could have exported without curtailment. */
  could: number;
  fc: number;
  limit: number;
  order: boolean;
  wind: number;
  gust: number;
  hs: number;
}

/** Averages the minute samples into buckets of `size` seconds, from `from` to `to`. Gusts keep their peak, limits their lowest value. */
export function bucketize(samples: Sample[], from: number, to: number, size: number): Bucket[] {
  const out: Bucket[] = [];
  let i = 0;
  while (i < samples.length && samples[i].t <= from) i += 1;
  for (let b = from; b < to; b += size) {
    const end = Math.min(to, b + size);
    let n = 0;
    const acc = { exp: 0, could: 0, fc: 0, wind: 0, hs: 0, gust: 0, limit: Infinity };
    while (i < samples.length && samples[i].t <= end) {
      const x = samples[i];
      n += 1;
      acc.exp += x.exp;
      acc.could += x.exp + x.curt * 0.97;
      acc.fc += x.fc;
      acc.wind += x.wind;
      acc.hs += x.hs;
      acc.gust = Math.max(acc.gust, x.gust);
      acc.limit = Math.min(acc.limit, x.limit);
      i += 1;
    }
    out.push({
      t: end,
      n,
      exp: n ? acc.exp / n : NaN,
      could: n ? acc.could / n : NaN,
      fc: n ? acc.fc / n : NaN,
      limit: n ? acc.limit : NaN,
      order: n > 0 && acc.limit < EXPORT_LIMIT,
      wind: n ? acc.wind / n : NaN,
      gust: n ? acc.gust : NaN,
      hs: n ? acc.hs / n : NaN,
    });
  }
  return out;
}

export type Category = "wind" | "gearbox" | "pitch" | "converter" | "yaw";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "gearbox", label: "Gearbox" },
  { id: "converter", label: "Converter" },
  { id: "pitch", label: "Pitch" },
  { id: "yaw", label: "Yaw and performance" },
  { id: "wind", label: "High-wind stop" },
];

const CATEGORY_OF: Partial<Record<Kind, Category>> = { wind: "wind", gbx: "gearbox", gbxw: "gearbox", conv: "converter", pitch: "pitch", yaw: "yaw", perf: "yaw" };

/** Alarms raised on each turbine between `from` and `to`, the turbines with most first. */
export function alarmsByTurbine(s: Sim, from: number, to: number, top: number): { turbine: number; counts: Record<Category, number>; total: number }[] {
  const map = new Map<number, Record<Category, number>>();
  for (const e of s.log) {
    if (e.turbine < 0 || e.t <= from || e.t > to) continue;
    const c = CATEGORY_OF[e.kind];
    if (!c) continue;
    const row = map.get(e.turbine) ?? { wind: 0, gearbox: 0, pitch: 0, converter: 0, yaw: 0 };
    row[c] += 1;
    map.set(e.turbine, row);
  }
  const weight = (r: Record<Category, number>) => r.gearbox * 3 + r.converter * 3 + r.pitch * 2 + r.yaw * 2 + r.wind;
  return [...map.entries()]
    .map(([turbine, counts]) => ({ turbine, counts, total: counts.wind + counts.gearbox + counts.pitch + counts.converter + counts.yaw, w: weight(counts) }))
    .sort((a, b) => b.w - a.w || b.total - a.total || a.turbine - b.turbine)
    .slice(0, top)
    .map(({ turbine, counts, total }) => ({ turbine, counts, total }));
}

/** The upwind row for the current wind, so the wake panel can say which row takes the wind first. */
export function frontRow(dir: number): number {
  const to = ((dir + 180) * Math.PI) / 180;
  const ux = Math.sin(to);
  const uy = Math.cos(to);
  let best = 0;
  let bestS = Infinity;
  for (let r = 0; r < ROWS; r++) {
    let s = 0;
    for (let c = 0; c < COLS; c++) {
      const sp = TURBINES[r * COLS + c];
      s += sp.x * ux + sp.y * uy;
    }
    if (s < bestS) {
      bestS = s;
      best = r;
    }
  }
  return best;
}

export function compass(dir: number): string {
  const names = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return names[Math.round((((dir % 360) + 360) % 360) / 45) % 8];
}
