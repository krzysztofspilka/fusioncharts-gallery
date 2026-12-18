import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";

/*
 * Merrow Bank, a fictional offshore wind farm: 84 turbines of 14 MW in seven rows, one offshore
 * substation and a 38 km export cable to the Holloway Point onshore substation.
 *
 * The weather, the maintenance plan and the grid operator's orders are pure functions of time,
 * so any moment in the past can be drawn again. The turbines carry state (their 10-minute wind,
 * gearbox temperature and stop timers), so the farm is stepped one model minute at a time.
 */

export const MIN = 60;
export const HOUR = 3600;
export const DAY = 86_400;

/** One model minute per tick, so live running is 60 times real time. */
export const TICK_MS = 1000;
export const SCENARIO_S = 90;
/** The storm scenario covers nine model hours, so it runs six model minutes a second. */
const SCENARIO_MIN = 540;
export const SPEED = SCENARIO_MIN / SCENARIO_S;

export const FARM = "Merrow Bank";
export const SUBSTATION = "Holloway Point";
export const CABLE_KM = 38;
export const ROWS = 7;
export const COLS = 12;
export const COUNT = ROWS * COLS;
export const RATED = 14;
export const INSTALLED = COUNT * RATED;
/** Grid connection at the onshore substation. The farm is slightly over-planted, so it can hit this in strong wind. */
export const EXPORT_LIMIT = 1100;
const CUT_IN = 3;
export const CUT_OUT = 25;
const RESTART = 22;
export const CTV_HS = 1.5;
export const CABLE_MAX = 90;
export const GBX_WARN = 75;
const GBX_TRIP = 85;
/** Daily energy budget at the export point, MWh. */
export const BUDGET_MWH = 11_400;
export const ROW_NAMES = ["A", "B", "C", "D", "E", "F", "G"];
export const VESSELS = ["Merrow Swift", "Merrow Tern"];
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

/** Reference power curve of the 14 MW turbine, MW, without the cut-out. */
export function curve(v: number): number {
  if (v < CUT_IN) return 0;
  return Math.min(RATED, 14.4 / (1 + Math.exp(-(v - 9) / 1.25)));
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
  /** Free-stream wind at hub height, 10-minute mean, m/s. */
  wind: number;
  gust: number;
  /** Direction the wind comes from, degrees. */
  dir: number;
  /** Significant wave height, m. */
  hs: number;
  /** Peak wave period, s. */
  tp: number;
}

export interface Storm {
  t0: number;
  /** When it ends: the natural end, or the moment the scenario was stopped. */
  t1: number;
  w0: number;
  d0: number;
  h0: number;
}

const PH = (() => {
  const r = rng(SEED);
  return Array.from({ length: 8 }, () => r() * Math.PI * 2);
})();
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (x: number) => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

function smoothWind(t: number): number {
  const h = t / HOUR;
  return 9.7 + 2.6 * Math.sin((TAU * h) / 27 + PH[0]) + 1.6 * Math.sin((TAU * h) / 8.3 + PH[1]) + 0.7 * Math.sin((TAU * h) / 3.1 + PH[2]);
}

function smoothDir(t: number): number {
  const h = t / HOUR;
  return 226 + 18 * Math.sin((TAU * h) / 31 + PH[3]) + 8 * Math.sin((TAU * h) / 6.7 + PH[4]);
}

function smoothHs(t: number): number {
  const w = smoothWind(t - 3 * HOUR);
  return 0.3 + 0.0085 * w * w + 0.12 * Math.sin((TAU * t) / (11 * HOUR) + PH[5]);
}

/** Noise in -0.5..0.5, fixed for each model minute and channel. */
function noise(t: number, ch: number): number {
  return rng((Math.floor(t / MIN) * 7919 + ch * 104_729 + SEED) >>> 0)() - 0.5;
}

function keyframes(frames: [number, number][], m: number): number {
  if (m <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [m1, v1] = frames[i];
    if (m <= m1) {
      const [m0, v0] = frames[i - 1];
      return v0 + (v1 - v0) * ease((m - m0) / (m1 - m0));
    }
  }
  return frames[frames.length - 1][1];
}

/** How much of the storm is in the weather at `t`: one while it blows, easing to zero at its end or after it was stopped. */
function stormWeight(s: Storm, t: number): number {
  const m = (t - s.t0) / MIN;
  if (m < 0) return 0;
  let w = m < 470 ? 1 : 1 - ease((m - 470) / 70);
  if (t > s.t1) w *= 1 - ease((t - s.t1) / (6 * MIN));
  return w;
}

const STORM_WIND = (w0: number): [number, number][] => [
  [0, w0],
  [25, w0 + 1],
  [70, 23.0],
  [95, 24.4],
  [125, 25.9],
  [150, 27.6],
  [175, 28.2],
  [195, 26.8],
  [215, 24.0],
  [235, 22.6],
  [255, 20.8],
  [285, 18.0],
  [320, 15.0],
  [380, 12.4],
  [470, 11.2],
];
const STORM_DIR = (d0: number): [number, number][] => [
  [0, d0],
  [60, 232],
  [150, 262],
  [190, 288],
  [260, 274],
  [360, 248],
  [470, 240],
];
const STORM_HS = (h0: number): [number, number][] => [
  [0, h0],
  [60, h0 + 0.4],
  [130, 3.1],
  [190, 4.3],
  [230, 4.1],
  [300, 3.0],
  [360, 2.0],
  [398, 1.48],
  [450, 1.22],
  [470, 1.2],
];
/** The forecast saw the front coming, but late and too weak to stop the turbines. */
const FORECAST_WIND = (w0: number): [number, number][] => [
  [0, w0],
  [30, w0 + 2.5],
  [80, 19.5],
  [150, 23.8],
  [210, 23.0],
  [280, 17],
  [380, 12.6],
  [470, 11.4],
];

function activeStorms(storms: Storm[], t: number): Storm | null {
  for (let i = storms.length - 1; i >= 0; i--) {
    const s = storms[i];
    if (t >= s.t0 && stormWeight(s, t) > 0) return s;
  }
  return null;
}

interface Mean {
  wind: number;
  dir: number;
  hs: number;
  gustF: number;
  rough: number;
}

/** Weather without the minute-to-minute noise. */
function meanAt(t: number, storms: Storm[]): Mean {
  let wind = smoothWind(t);
  let dir = smoothDir(t);
  let hs = smoothHs(t);
  let gustF = 1.22;
  let rough = 0.5;
  const s = activeStorms(storms, t);
  if (s) {
    const w = stormWeight(s, t);
    const m = (t - s.t0) / MIN;
    wind = wind * (1 - w) + keyframes(STORM_WIND(s.w0), m) * w;
    dir = dir * (1 - w) + keyframes(STORM_DIR(s.d0), m) * w;
    hs = hs * (1 - w) + keyframes(STORM_HS(s.h0), m) * w;
    gustF += 0.07 * w;
    rough += 1.0 * w;
  }
  return { wind, dir, hs, gustF, rough };
}

export function weatherAt(t: number, storms: Storm[]): Weather {
  const a = meanAt(t, storms);
  const wind = Math.max(0.5, a.wind + noise(t, 1) * a.rough);
  return {
    wind,
    gust: wind * (a.gustF + noise(t, 2) * 0.1),
    dir: a.dir + noise(t, 3) * 6,
    hs: Math.max(0.3, a.hs + noise(t, 4) * 0.08),
    tp: 4.2 + 1.55 * a.hs + noise(t, 5) * 0.3,
  };
}

/** The day-ahead forecast, revised when a storm warning comes in. */
export function forecastAt(t: number, storms: Storm[]): { wind: number; hs: number; dir: number } {
  let wind = smoothWind(t + 25 * MIN) * 0.97 + 0.35;
  let hs = smoothHs(t) + 0.08;
  let dir = smoothDir(t + 30 * MIN);
  const s = activeStorms(storms, t);
  if (s) {
    const w = stormWeight(s, t);
    const m = (t - s.t0) / MIN;
    wind = wind * (1 - w) + keyframes(FORECAST_WIND(s.w0), m) * w;
    hs = hs * (1 - w) + (keyframes(STORM_HS(s.h0), m) + 0.04) * w;
    dir = dir * (1 - w) + keyframes(STORM_DIR(s.d0), m) * w;
  }
  return { wind, hs, dir };
}

/** Farm export the forecast expects for a hub-height wind, MW. */
function farmCurve(v: number): number {
  const p = Math.min(EXPORT_LIMIT, INSTALLED * (curve(v * 0.94) / RATED) * 0.955);
  return v > 24 ? p * Math.max(0, 1 - (v - 24) / 3) : p;
}

export const forecastMw = (t: number, storms: Storm[]) => farmCurve(forecastAt(t, storms).wind);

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

/** The repair the storm scenario needs: D07's gearbox, done by the first crew transfer the sea allows. */
function repairJob(s: Storm): Job | null {
  if (s.t1 < s.t0 + SCENARIO_MIN * MIN) return null;
  return {
    id: `r${s.t0}`,
    vessel: 1,
    turbine: D07,
    task: "Gearbox oil pump repair",
    found: s.t0 + 300 * MIN,
    depart: s.t0 + 405 * MIN,
    start: s.t0 + 445 * MIN,
    end: s.t0 + 515 * MIN,
  };
}

/** Jobs from the day before to the day after `t`, plus any storm repairs. */
export function jobsAround(t: number, storms: Storm[]): Job[] {
  const d = Math.floor(t / DAY);
  const out = [...jobsOfDay(d - 1), ...jobsOfDay(d), ...jobsOfDay(d + 1)];
  for (const s of storms) {
    const j = repairJob(s);
    if (j && j.end > t - 2 * DAY) out.push(j);
  }
  return out;
}

export function jobPhase(job: Job, t: number, storms: Storm[]): JobPhase {
  if (job.found !== undefined && job.depart !== undefined) {
    if (t < job.found) return "planned";
    if (t < job.depart) return "waiting";
    if (t < job.start) return "transit";
    return t < job.end ? "working" : "done";
  }
  if (t < job.start) return forecastAt(job.start, storms).hs > CTV_HS ? "risk" : "planned";
  if (weatherAt(job.start, storms).hs > CTV_HS) return "cancelled";
  for (let x = job.start + 15 * MIN; x <= Math.min(t, job.end); x += 15 * MIN) {
    if (weatherAt(x, storms).hs > CTV_HS + 0.25) return "recalled";
  }
  return t < job.end ? "working" : "done";
}

/** When a recalled job's crew left the turbine. */
export function recalledAt(job: Job, storms: Storm[]): number {
  for (let x = job.start + 15 * MIN; x <= job.end; x += 15 * MIN) {
    if (weatherAt(x, storms).hs > CTV_HS + 0.25) return x;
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

/** Grid operator orders: a night-time limit on some days, and the storm's orders after an onshore line trips. */
function ordersAround(t: number, storms: Storm[]): Order[] {
  const d = Math.floor(t / DAY);
  const out: Order[] = [];
  for (let k = d - 1; k <= d + 1; k++) {
    const r = rng(SEED + 9000 + k * 13);
    if (r() < 0.6) {
      const from = k * DAY + (1.5 + r()) * HOUR;
      out.push({ id: `n${k}`, issued: k * DAY - 10 * HOUR, from, to: from + (2 + r() * 1.5) * HOUR, mw: 750 + Math.round(r() * 2) * 50, reason: "Low demand overnight" });
    }
  }
  for (const s of storms) {
    const a = s.t0 + 258 * MIN;
    const b = s.t0 + 375 * MIN;
    const c = s.t0 + 420 * MIN;
    if (s.t1 > a) out.push({ id: `s${s.t0}a`, issued: a - 10 * MIN, from: a, to: Math.min(b, s.t1), mw: 600, reason: "Onshore line tripped in the storm" });
    if (s.t1 > b) out.push({ id: `s${s.t0}b`, issued: b - 10 * MIN, from: b, to: Math.min(c, s.t1), mw: 900, reason: "Line back, limit eased" });
  }
  return out.sort((x, y) => x.from - y.from);
}

/** Orders the farm had received by `t`. */
export const knownOrders = (t: number, storms: Storm[]) => ordersAround(t, storms).filter((o) => o.issued <= t);

function orderAt(t: number, storms: Storm[]): Order | null {
  return ordersAround(t, storms).find((o) => o.from <= t && o.to > t) ?? null;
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
  const wx = weatherAt(t, storms);
  const storm = activeStorms(storms, t);
  const m = storm && t < storm.t1 ? (t - storm.t0) / MIN : null;
  const wake = wakeFor(wx.dir);
  const rough = 0.35 + (storm ? stormWeight(storm, t) : 0) * 0.6;
  const events = eventsAt(t);
  const maint = new Set<number>();
  for (const j of jobs) if (j.start <= t && j.end > t && jobPhase(j, t, storms) === "working") maint.add(j.turbine);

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
    const free = Math.max(0, meanAt(t - lag * MIN, storms).wind * (1 + 0.025 * Math.sin(spec.x / 3.1 + t / 2400)) + noise(t, 100 + i) * rough);
    const v = Math.max(0, free * (1 - wake[i] * thrust(free)));
    rowFree[spec.row] += curve(free);
    rowWaked[spec.row] += curve(v);
    const v10 = w.v10 + (v - w.v10) * 0.2;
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
    if (i === D07 && m !== null) {
      if (m >= 262 && m < 300) heat = 52 * ease((m - 262) / 38);
      if (m >= 280 && m < 300) derate = Math.min(derate, 0.5);
      if (m >= 300 && m < 518) fault = true;
    }
    let st: TState;
    const wasStorm = w.st === "storm";
    const stormStop = wasStorm ? v10 > RESTART || t - w.since < 10 * MIN : v10 > spec.cut;
    if (fault) st = "fault";
    else if (maint.has(i)) st = "maint";
    else if (stormStop) st = "storm";
    else if (v < CUT_IN) st = "idle";
    else if (derate < 1) st = "derate";
    else st = "run";
    const avail = st === "run" || st === "derate" ? curve(v) * eff * Math.min(derate, 1) : 0;
    return { st, v, v10, avail, heat, prev: w, spec };
  });

  const order = orderAt(t, storms);
  const limit = Math.min(EXPORT_LIMIT, order?.mw ?? Infinity);
  const sumAvail = pre.reduce((a, x) => a + x.avail, 0);
  const cap = genFor(limit);
  const f = sumAvail > cap ? cap / sumAvail : 1;

  const turbines: Turbine[] = pre.map(({ st, v, v10, avail, heat, prev: w }) => {
    let state: TState = st;
    const p = avail * f;
    if (state === "run" && f < 0.98) state = "curtail";
    const spinning = state === "run" || state === "curtail" || state === "derate";
    const rpm = spinning ? Math.min(7.9, 2 + 0.62 * v) : state === "idle" ? 0.8 : 0;
    const pitch = spinning ? Math.max(0, (v - 12.5) * 1.7) + (1 - f) * 12 : 86;
    const gbxTarget = 36 + 22 * (p / RATED) + heat;
    const gbx = w.gbx + (gbxTarget - w.gbx) * 0.08;
    return { st: state, p, avail, v, v10, rpm, pitch, gbx, since: state === w.st ? w.since : t };
  });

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
    fc: forecastMw(t, storms),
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
  for (let x = t; x <= t + 3 * HOUR; x += 20 * MIN) peak = Math.max(peak, forecastAt(x, storms).wind * 1.3);
  if (stopped < 3 && peak > (prev.alarms.some((a) => a.key === "storm") ? 27 : 30)) add("storm", -1, "storm", "watch");
  if (farm.order) add(`order-${farm.order.id}`, -1, "order", "watch");
  // Curtailment is ordered and paid for, so only a shortfall in what the farm could make counts against the forecast.
  const had = (key: string) => prev.alarms.some((a) => a.key === key);
  const could = farm.exp + farm.curt * 0.97;
  if (farm.fc - could > 200 && could < farm.fc * (had("fcst") ? 0.8 : 0.7)) add("fcst", -1, "fcst", "watch");
  const waiting = jobs.some((j) => j.found !== undefined && jobPhase(j, t, storms) === "waiting");
  if (waiting) add("access", -1, "access", "watch");
  if (farm.cable > (had("cable") ? 81 : 84)) add("cable", -1, "cable", farm.cable > CABLE_MAX - 2 ? "critical" : "watch");

  farm.turbines.forEach((x, i) => {
    if (x.st === "fault") add(`${i}-${i === D07 && farm.m !== null ? "gbx" : "conv"}`, i, i === D07 && farm.m !== null ? "gbx" : "conv", "critical");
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
function nextWindow(t: number, storms: Storm[]): number | null {
  let run = 0;
  for (let x = t; x < t + 30 * HOUR; x += 15 * MIN) {
    if (forecastAt(x, storms).hs <= CTV_HS) {
      run += 15;
      if (run >= 120) return x - (run - 15) * MIN;
    } else run = 0;
  }
  return null;
}

export function describe(a: Active, farm: Farm, storms: Storm[]): { title: string; detail: string } {
  const id = idOf(a.turbine);
  const x = farm.turbines[a.turbine];
  switch (a.kind) {
    case "wind": {
      if (a.turbine >= 0) return { title: `${id} high-wind stop`, detail: "Restarts below 22 m/s" };
      const n = farm.turbines.filter((y) => y.st === "storm").length;
      return { title: `High-wind cut-out, ${n} turbines stopped`, detail: `Wind ${farm.wx.wind.toFixed(0)} m/s with gusts of ${farm.wx.gust.toFixed(0)}. Each turbine restarts when its 10-minute wind drops below ${RESTART} m/s` };
    }
    case "storm": {
      let peak = 0;
      for (let y = farm.t; y <= farm.t + 3 * HOUR; y += 20 * MIN) peak = Math.max(peak, forecastAt(y, storms).wind * 1.3);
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
      const w = nextWindow(farm.t, storms);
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
function titleOf(a: Active, farm: Farm, storms: Storm[]): string {
  if (a.kind === "wind" && a.turbine < 0) return "High-wind cut-out";
  if (a.kind === "fcst") return "Output below forecast";
  if (a.kind === "access") return "D07 repair waiting for calmer seas";
  return describe(a, farm, storms).title;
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
    log = [...log, { id: nextId, key: a.key, turbine: a.turbine, kind: a.kind, status: a.status, t: farm.t, cleared: null, title: titleOf(a, farm, s.storms) }];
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

export function createSim(now: number): Sim {
  const d = new Date(now);
  const t = DAY + d.getHours() * HOUR + d.getMinutes() * MIN;
  const t0 = t - DAY;
  const wx = weatherAt(t0, []);
  const turbines: Turbine[] = TURBINES.map((spec) => ({ st: "run", p: 0, avail: 0, v: wx.wind, v10: wx.wind, rpm: 0, pitch: 0, gbx: spec.gbx + 20, since: t0 }));
  const farm: Farm = {
    t: t0,
    wx,
    fc: forecastMw(t0, []),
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
  let s: Sim = { farm, mins: [], frames: [], log: [], nextId: 1, storms: [], scenario: null };
  // Warm the day up from the start of yesterday so today's totals start at midnight.
  const warm = (t0 % DAY) / MIN;
  s = { ...s, farm: { ...s.farm, t: t0 - warm * MIN } };
  for (let k = 0; k < warm + DAY / MIN; k++) s = step(s);
  return s;
}

/** Advances the farm. While the scenario runs it catches up with the scenario clock, six model minutes a second. */
export function advance(s: Sim, scenarioMin: number | null): Sim {
  let next = step(s);
  if (!next.scenario || scenarioMin === null) return next;
  const target = Math.min(SCENARIO_MIN, Math.round(scenarioMin));
  for (let k = 0; k < 11 && next.scenario && (next.farm.t - next.scenario.t0) / MIN < target; k++) next = step(next);
  return next;
}

export function startScenario(s: Sim): Sim {
  const base = s.scenario ? stopScenario(s) : s;
  const t0 = base.farm.t;
  const storm: Storm = { t0, t1: t0 + SCENARIO_MIN * MIN, w0: base.farm.wx.wind, d0: base.farm.wx.dir, h0: base.farm.wx.hs };
  return { ...base, storms: [...base.storms, storm], scenario: storm };
}

export function stopScenario(s: Sim): Sim {
  if (!s.scenario) return s;
  const t1 = s.farm.t;
  const storms = s.storms.map((x) => (x === s.scenario ? { ...x, t1 } : x));
  return { ...s, storms, scenario: null };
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

export function compassWord(dir: number): string {
  const words = ["northerly", "north-easterly", "easterly", "south-easterly", "southerly", "south-westerly", "westerly", "north-westerly"];
  return words[Math.round((((dir % 360) + 360) % 360) / 45) % 8];
}
