/**
 * Westmaas Gateway Terminal: a seeded simulation of a fictional automated deep-sea container terminal in the
 * port of Rotterdam. The port's real volume for the replayed quarter sets how busy it is.
 *
 * One step is one minute. The model keeps a berth plan for a 1,000 m quay split into ten
 * 100 m sections, eight ship-to-shore cranes, 60 yard blocks, 1,500 reefer plugs, the truck
 * gate, rail and barge flows, the automated vehicle fleet and the wind at crane height.
 *
 * `step` is pure: everything random comes from the seed in the state. Minute-by-minute history
 * goes into an append-only log shared by consecutive states. A step writes the slot for its
 * own minute, so running the same step twice writes the same values.
 */
import { rng } from "@/lib/data";
import { PORT_QUARTERS, REPLAY_QUARTER, type PortQuarter } from "@/components/dashboards/ContainerTerminal.data";

export type Level = "normal" | "watch" | "critical" | "offline";

/* ---------- Time ---------- */

export const HOUR = 60;
export const DAY = 1440;
/** Live start: 08:00 on the replayed quarter's middle Thursday. Minute 0 is midnight that day. */
export const T_LIVE = 8 * HOUR;
/** Live pace: one tick a second, one simulated minute a tick. */
export const TICK_MS = 1000;
export const SCENARIO_SECONDS = 90;
export const SCENARIO_TICK_MS = 250;
/** Minutes of history built before the live start, so 24 h and Replay have something to show. */
const HISTORY = DAY;

/* ---------- Real port volume ---------- */

export const quarterOf = (id: string): PortQuarter => PORT_QUARTERS.find((q) => q.id === id) ?? (PORT_QUARTERS.find((q) => q.id === REPLAY_QUARTER) as PortQuarter);
const perDay = (q: PortQuarter) => q.port / q.days;

/** The terminal's volume against the quarter it is tuned to, Q3 2025: from about 0.9 to 1.0. */
const volumeOf = (id: string) => perDay(quarterOf(id)) / perDay(quarterOf(REPLAY_QUARTER));

/** Day 0 of the clock, the replayed quarter's middle Thursday. `bootWithHistory` sets it. */
let day0 = quarterOf(REPLAY_QUARTER).day;

/** The calendar date of day `d` of the clock. */
export const dayDate = (d: number) => new Date(Date.UTC(day0[0], day0[1] - 1, day0[2] + d));

/* ---------- Terminal ---------- */

export const TERMINAL = "Westmaas Gateway Terminal";
export const SECTIONS = 10;
export const SECTION_M = 100;
export const CRANE_COUNT = 8;
export const CRANE_TARGET = 30;
/** Average gross moves per hour of a working crane. */
const CRANE_RATE = 29;
/** Gross moves per crane hour the planners use for projections. */
const PLAN_RATE = 28;
export const WIND_LIMIT = 72;
export const WIND_CAUTION = 54;
/** Minutes the gusts must stay under the limit before cranes restart. */
const RESUME_CALM = 6;
export const YARD_WATCH = 85;
export const YARD_CRITICAL = 92;
export const REEFER_DEV = 2;
export const REEFER_PLUGS = 1500;
export const FLEET_SIZE = 72;
const ASC_COUNT = 54;
const EQUIPMENT = CRANE_COUNT + ASC_COUNT + FLEET_SIZE;
/** A call that will leave more than this many minutes after its planned departure misses its window. */
export const DEP_TOLERANCE = 180;
const ETA_WATCH = 60;
export const ETA_CRITICAL = 240;
export const TRUCK_WATCH = 45;
export const TRUCK_CRITICAL = 60;
export const FLEET_WATCH = 4;
/** Boxes through the gate per truck visit, drop-off plus pick-up. */
const TX_PER_VISIT = 1.55;

export const LINES = [
  { name: "Aurelis Ocean", code: "AUR" },
  { name: "Norvane Shipping", code: "NVS" },
  { name: "Kestrane Line", code: "KST" },
  { name: "Halvard Lines", code: "HVL" },
  { name: "Corvel Sea", code: "CVS" },
  { name: "Tidewell Feeders", code: "TDW" },
  { name: "Brennic Container", code: "BRC" },
  { name: "Osterly Maritime", code: "OSM" },
];

interface Template {
  name: string;
  line: number;
  teu: number;
  loa: number;
}

const NORTH: Template[] = [
  { name: "Norvane Solstice", line: 1, teu: 20000, loa: 399 },
  { name: "Aurelis Vega", line: 0, teu: 24000, loa: 400 },
  { name: "Kestrane Atlas", line: 2, teu: 15000, loa: 366 },
  { name: "Brennic Horizon", line: 6, teu: 18300, loa: 399 },
  { name: "Osterly Crown", line: 7, teu: 19200, loa: 399 },
  { name: "Halvard Sovereign", line: 3, teu: 16000, loa: 366 },
  { name: "Corvel Orion", line: 4, teu: 21000, loa: 400 },
  { name: "Aurelis Lyra", line: 0, teu: 23500, loa: 400 },
];

const MID: Template[] = [
  { name: "Kestrane Pioneer", line: 2, teu: 9400, loa: 299 },
  { name: "Corvel Mistral", line: 4, teu: 8800, loa: 300 },
  { name: "Norvane Equinox", line: 1, teu: 9000, loa: 300 },
  { name: "Brennic Tide", line: 6, teu: 6800, loa: 277 },
  { name: "Osterly Rowan", line: 7, teu: 8200, loa: 299 },
  { name: "Aurelis Wren", line: 0, teu: 6500, loa: 275 },
  { name: "Halvard Aspen", line: 3, teu: 7000, loa: 280 },
];

const SOUTH: Template[] = [
  { name: "Halvard Juniper", line: 3, teu: 7500, loa: 294 },
  { name: "Tidewell Puffin", line: 5, teu: 1800, loa: 168 },
  { name: "Corvel Sirocco", line: 4, teu: 6000, loa: 275 },
  { name: "Tidewell Tern", line: 5, teu: 1400, loa: 155 },
  { name: "Osterly Finch", line: 7, teu: 5200, loa: 262 },
  { name: "Tidewell Gannet", line: 5, teu: 2200, loa: 175 },
  { name: "Brennic Spray", line: 6, teu: 4800, loa: 255 },
];

const LANES = [
  { name: "North", sec: 0, pool: NORTH, cranes: 4, gap: [180, 420] as const },
  { name: "Middle", sec: 4, pool: MID, cranes: 2, gap: [150, 330] as const },
  { name: "South", sec: 7, pool: SOUTH, cranes: 2, gap: [120, 300] as const },
];

/** Where each crane parks when it has no vessel, in quay sections, and the berth it belongs to. */
const HOME = [0.5, 1.5, 2.5, 3.5, 4.75, 6.25, 7.75, 9.25];
const HOME_LANE = [0, 0, 0, 0, 1, 1, 2, 2];
const SKILL = [1.04, 0.97, 1.02, 0.95, 1.06, 0.99, 0.96, 1.01];

/* ---------- Yard ---------- */

export const YARD_ROWS = [
  { id: "A", kind: "Import" },
  { id: "B", kind: "Import" },
  { id: "C", kind: "Export" },
  { id: "D", kind: "Export" },
  { id: "R", kind: "Reefer" },
  { id: "E", kind: "Empty" },
] as const;
export const YARD_COLS = 10;
const BLOCK_COUNT = YARD_ROWS.length * YARD_COLS;
const ROW_BASE = [0.81, 0.81, 0.8, 0.8, 0.85, 0.74];
export const blockName = (i: number) => `${YARD_ROWS[Math.floor(i / YARD_COLS)].id}${String((i % YARD_COLS) + 1).padStart(2, "0")}`;

/** Fixed offset of each block from its row, so the heat map has texture. */
const BLOCK_OFFSET = (() => {
  const r = rng(907);
  return Array.from({ length: BLOCK_COUNT }, () => (r() - 0.55) * 0.2);
})();

/* ---------- Types ---------- */

type CallState = "inbound" | "anchor" | "alongside" | "sailing" | "departed";

export interface Call {
  id: string;
  n: number;
  vessel: string;
  line: number;
  teu: number;
  loa: number;
  lane: number;
  /** First quay section and how many it takes. */
  sec: number;
  len: number;
  planEta: number;
  planBerth: number;
  planDep: number;
  /** Estimated time of arrival at the pilot station, or the actual time once there. */
  eta: number;
  /** Estimated all-fast time, or the actual time once alongside. */
  berth: number;
  moves: number;
  done: number;
  planCranes: number;
  state: CallState;
  finished: number | null;
  dep: number | null;
  route: number;
  bays: number;
  byCrane: number[];
  /** Set when a planner re-berthed it: where and when it was planned before. */
  moved: { sec: number; berth: number } | null;
  /** True once it has had to wait at anchor for its berth to clear. */
  held: boolean;
}

type CraneState = "working" | "idle" | "moving" | "paused" | "fault";

export interface Crane {
  id: string;
  /** The berth it belongs to: 0 north, 1 middle, 2 south. */
  home: number;
  pos: number;
  target: number;
  call: string | null;
  /** A call on another berth it has been lent to while its own berth is empty. */
  lend: string | null;
  state: CraneState;
  faultUntil: number;
}

interface ReeferIssue {
  id: string;
  block: number;
  slot: number;
  setpoint: number;
  dev: number;
  peak: number;
  kind: "temp" | "power";
  since: number;
  fixAt: number;
}

export type Ref = { kind: "call"; id: string } | { kind: "crane"; i: number } | { kind: "block"; i: number } | { kind: "reefer"; id: string } | { kind: "wind" } | { kind: "gate" } | { kind: "fleet" };

interface LogEntry {
  id: string;
  t: number;
  level: Level;
  title: string;
  detail: string;
  ref?: Ref;
}

const SERIES_KEYS = [
  "m0",
  "m1",
  "m2",
  "m3",
  "m4",
  "m5",
  "m6",
  "m7",
  "gust",
  "mean",
  "util",
  "rDev",
  "rPow",
  "plugged",
  "fWork",
  "fIdle",
  "fCharge",
  "fFault",
  "gN",
  "gM",
  "gS",
  "gA",
  "mT",
  "mR",
  "mB",
  "avail",
  "berthed",
  "pmh",
  "paused",
] as const;
export type SeriesKey = (typeof SERIES_KEYS)[number];

/** Minute-by-minute history. Entry i belongs to minute t0 + i. */
interface Log {
  t0: number;
  s: Record<SeriesKey, number[]>;
}

interface Scenario {
  start: number;
  stop: number | null;
}

export interface Sim {
  t: number;
  seed: number;
  nextN: number;
  pick: number[];
  calls: Call[];
  cranes: Crane[];
  wind: { mean: number; gust: number; paused: number | null; calm: number };
  rows: number[];
  wobble: number[];
  reefer: { plugged: number; issues: ReeferIssue[]; next: number };
  fleet: { charging: number; faults: number[]; asc: number };
  gate: { q: number };
  dwell: { boxes: number[]; days: number[] };
  log: Log;
  events: LogEntry[];
  scenario: Scenario | null;
  /** Bumped whenever the plan changes shape, so the berth plan knows to redraw. */
  rev: number;
  /** The real quarter replayed, such as "2025-Q3", and its volume against Q3 2025. */
  quarter: string;
  volume: number;
}

/* ---------- Small helpers ---------- */

const pad = (n: number) => String(n).padStart(2, "0");

export function clock(t: number): string {
  const m = ((Math.round(t) % DAY) + DAY) % DAY;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

function dayOf(t: number): number {
  return Math.floor(t / DAY);
}

const dateOf = (t: number) => dayDate(dayOf(t));

export function dateLabel(t: number): string {
  return dateOf(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

function weekday(t: number): string {
  return dateOf(t).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
}

/** "14:20" today, "Fri 04:20" on another day. */
export function when(t: number, now: number): string {
  return dayOf(t) === dayOf(now) ? clock(t) : `${weekday(t)} ${clock(t)}`;
}

/** "3 h 20 min", "45 min". */
export function span(minutes: number): string {
  const m = Math.round(Math.abs(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h >= 24 && r === 0) return `${h} h`;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/** "+10 h", "−40 min", "on time". */
export function deviation(minutes: number): string {
  if (Math.abs(minutes) < 15) return "on time";
  const sign = minutes > 0 ? "+" : "−";
  const m = Math.abs(minutes);
  return m < 90 ? `${sign}${Math.round(m)} min` : `${sign}${(m / 60).toFixed(m < 600 ? 1 : 0).replace(/\.0$/, "")} h`;
}

function gauss(r: () => number): number {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

function poisson(r: () => number, lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gauss(r)));
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = r();
  while (p > limit) {
    k += 1;
    p *= r();
  }
  return k;
}

const between = (r: () => number, lo: number, hi: number) => lo + (hi - lo) * r();
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const laneOf = (sec: number) => (sec < 4 ? 0 : sec < 7 ? 1 : 2);

/** Quay metres a call takes, as text. */
export function quayText(sec: number, len: number): string {
  return `${sec * SECTION_M}–${(sec + len) * SECTION_M} m`;
}

/* ---------- Plan ---------- */

function sectionsFor(loa: number): number {
  return loa <= 180 ? 2 : loa <= 300 ? 3 : 4;
}

function workMinutes(moves: number, cranes: number): number {
  return Math.round((moves / (cranes * PLAN_RATE)) * 60);
}

/** Moves for a call, scaled by the replayed quarter's real volume. */
function movesFor(r: () => number, lane: number, tpl: Template, volume: number): number {
  const [lo, hi] = lane === 0 ? [3600, 4800] : lane === 1 ? [1300, 2000] : tpl.loa <= 180 ? [500, 800] : [1000, 1500];
  return Math.round((between(r, lo, hi) * volume) / 10) * 10;
}

function makeCall(n: number, lane: number, tpl: Template, planBerth: number, moves: number, route: number): Call {
  const L = LANES[lane];
  const len = sectionsFor(tpl.loa);
  const planDep = planBerth + workMinutes(moves, L.cranes) + 60;
  return {
    id: `c${n}`,
    n,
    vessel: tpl.name,
    line: tpl.line,
    teu: tpl.teu,
    loa: tpl.loa,
    lane,
    sec: L.sec,
    len,
    planEta: planBerth - 60,
    planBerth,
    planDep,
    eta: planBerth - 60,
    berth: planBerth,
    moves,
    done: 0,
    planCranes: L.cranes,
    state: "inbound",
    finished: null,
    dep: null,
    route,
    bays: len === 4 ? 24 : len === 3 ? 18 : 10,
    byCrane: new Array(CRANE_COUNT).fill(0),
    moved: null,
    held: false,
  };
}

/** Picks the next template for a lane, skipping vessels already in the recent plan. */
function nextTemplate(lane: number, pick: number[], recent: Set<string>): Template {
  const pool = LANES[lane].pool;
  for (let k = 0; k < pool.length; k++) {
    const tpl = pool[(pick[lane] + k) % pool.length];
    if (!recent.has(tpl.name)) {
      pick[lane] = (pick[lane] + k + 1) % pool.length;
      return tpl;
    }
  }
  const tpl = pool[pick[lane] % pool.length];
  pick[lane] = (pick[lane] + 1) % pool.length;
  return tpl;
}

/**
 * The berth plan around `anchor`. The three calls alongside at `anchor` and the ones that
 * follow are fixed, so the scenario always starts from the same picture. Earlier and later
 * calls come from the seed.
 */
function makePlan(anchor: number, r: () => number, volume: number): { calls: Call[]; nextN: number; pick: number[] } {
  let n = 0;
  const calls: Call[] = [];
  const pick = [3, 2, 2];
  const byName = (pool: Template[], name: string) => pool.find((p) => p.name === name) as Template;
  const route = () => Math.floor(r() * 5);

  // Fixed calls.
  const n0Work = workMinutes(3900, 4);
  const north = [
    makeCall(0, 0, byName(NORTH, "Norvane Solstice"), anchor - 120 - 60 - n0Work, 3900, 0),
    makeCall(0, 0, byName(NORTH, "Aurelis Vega"), anchor + 60, 4400, 0),
  ];
  north.push(makeCall(0, 0, byName(NORTH, "Kestrane Atlas"), north[1].planDep + 240, 3800, 1));
  const mid = [makeCall(0, 1, byName(MID, "Kestrane Pioneer"), anchor - 480, 1500, 1)];
  mid.push(makeCall(0, 1, byName(MID, "Corvel Mistral"), mid[0].planDep + 180, 1700, 3));
  const south = [makeCall(0, 2, byName(SOUTH, "Halvard Juniper"), anchor - 240, 1300, 2)];
  south.push(makeCall(0, 2, byName(SOUTH, "Tidewell Puffin"), south[0].planDep + 150, 620, 2));
  const lanes = [north, mid, south];

  lanes.forEach((list, lane) => {
    const recent = new Set(list.map((c) => c.vessel));
    // Backwards to three days before the anchor.
    let first = list[0];
    while (first.planBerth > anchor - 3 * DAY) {
      const tpl = nextTemplate(lane, pick, recent);
      recent.add(tpl.name);
      const moves = movesFor(r, lane, tpl, volume);
      const L = LANES[lane];
      const end = first.planBerth - Math.round(between(r, L.gap[0], L.gap[1]));
      const c = makeCall(0, lane, tpl, end - 60 - workMinutes(moves, L.cranes), moves, route());
      list.unshift(c);
      first = c;
      if (recent.size > 5) recent.delete([...recent][0]);
    }
    // Forwards to eight days after.
    let last = list[list.length - 1];
    const fwd = new Set(list.slice(-4).map((c) => c.vessel));
    while (last.planBerth < anchor + 8 * DAY) {
      const tpl = nextTemplate(lane, pick, fwd);
      fwd.add(tpl.name);
      if (fwd.size > 4) fwd.delete([...fwd][0]);
      const moves = movesFor(r, lane, tpl, volume);
      const L = LANES[lane];
      const c = makeCall(0, lane, tpl, last.planDep + Math.round(between(r, L.gap[0], L.gap[1])), moves, route());
      list.push(c);
      last = c;
    }
  });

  for (const c of [...north, ...mid, ...south].sort((a, b) => a.planBerth - b.planBerth)) {
    c.n = n;
    c.id = `c${n}`;
    n += 1;
    calls.push(c);
  }
  return { calls, nextN: n, pick };
}

/* ---------- Log ---------- */

function emptyLog(t0: number): Log {
  const s = {} as Record<SeriesKey, number[]>;
  for (const k of SERIES_KEYS) s[k] = [];
  return { t0, s };
}

/** Values of a series for minutes in (from, to], never past the state's own time. */
export function series(sim: Sim, key: SeriesKey, from: number, to: number): number[] {
  const arr = sim.log.s[key];
  const a = Math.max(0, Math.floor(from) + 1 - sim.log.t0);
  const b = Math.min(arr.length - 1, Math.floor(Math.min(to, sim.t)) - sim.log.t0);
  return b >= a ? arr.slice(a, b + 1) : [];
}

/** One value of a series at minute t, or null if not logged. */
export function valueAt(sim: Sim, key: SeriesKey, t: number): number | null {
  const i = Math.floor(t) - sim.log.t0;
  if (t > sim.t || i < 0 || i >= sim.log.s[key].length) return null;
  return sim.log.s[key][i];
}

export function sumOver(sim: Sim, key: SeriesKey, minutes: number, at = sim.t): number {
  const v = series(sim, key, at - minutes, at);
  let total = 0;
  for (const x of v) total += x;
  return total;
}

/** A rolling sum over `width` minutes, sampled every `every` minutes in (from, to]. */
export function rolling(sim: Sim, key: SeriesKey, width: number, from: number, to: number, every: number): number[] {
  const out: number[] = [];
  const start = Math.ceil((from + 1) / every) * every;
  for (let t = start; t <= Math.min(to, sim.t); t += every) out.push(sumOver(sim, key, width, t));
  return out;
}

/** Samples of a series every `every` minutes in (from, to]. Averages each step when `mean` is set. */
export function sampled(sim: Sim, key: SeriesKey, from: number, to: number, every: number, mean = false): number[] {
  const out: number[] = [];
  const start = Math.ceil((from + 1) / every) * every;
  for (let t = start; t <= Math.min(to, sim.t); t += every) {
    if (mean && every > 1) {
      const v = series(sim, key, t - every, t);
      if (v.length) out.push(v.reduce((a, x) => a + x, 0) / v.length);
    } else {
      const v = valueAt(sim, key, t);
      if (v !== null) out.push(v);
    }
  }
  return out;
}

/* ---------- Boot ---------- */

function initialState(t0: number, anchor: number, scenario: boolean, quarter: string): Sim {
  const r = rng(scenario ? 2207 : 1712);
  const volume = volumeOf(quarter);
  const plan = makePlan(anchor, r, volume);
  for (const c of plan.calls) {
    if (c.planDep <= t0) {
      c.state = "departed";
      c.finished = c.planDep - 60;
      c.dep = c.planDep;
      c.done = c.moves;
      c.eta = c.planEta + Math.round(gauss(r) * 25);
      c.berth = c.planBerth;
    } else if (c.planBerth <= t0) {
      c.state = "alongside";
      c.berth = c.planBerth;
      c.eta = c.planEta;
      const f = clamp((t0 - c.planBerth) / Math.max(1, c.planDep - 60 - c.planBerth), 0, 0.98);
      c.done = Math.round(c.moves * f);
      const share = c.done / c.planCranes;
      for (let k = 0; k < c.planCranes; k++) c.byCrane[c.lane === 0 ? k : c.lane === 1 ? 4 + k : 6 + k] = Math.round(share);
    } else {
      const far = c.planBerth > t0 + HISTORY + 180;
      const late = far && r() < 0.22 ? between(r, 65, 95) : gauss(r) * (far ? 15 : 5);
      c.eta = c.planEta + Math.round(late);
      c.berth = Math.max(c.planBerth, c.eta + 60);
    }
  }
  if (scenario) {
    const vega = plan.calls.find((c) => c.vessel === "Aurelis Vega" && c.planBerth === anchor + 60);
    if (vega) {
      vega.eta = vega.planEta + 25;
      vega.berth = Math.max(vega.planBerth, vega.eta + 60);
    }
  }
  const cranes: Crane[] = HOME.map((pos, i) => ({ id: `QC${pad(i + 1)}`, home: HOME_LANE[i], pos, target: pos, call: null, lend: null, state: "idle", faultUntil: 0 }));
  const lineBoxes = [3100, 2700, 2300, 1900, 1600, 1100, 800, 500];
  const lineDays = [3.1, 4.6, 3.4, 5.2, 2.8, 3.9, 6.1, 4.2];
  return {
    t: t0,
    seed: (scenario ? 4242 : 1217) >>> 0,
    nextN: plan.nextN,
    pick: plan.pick,
    calls: plan.calls,
    cranes,
    wind: { mean: 26, gust: 33, paused: null, calm: 0 },
    rows: ROW_BASE.map((b) => b - 0.01),
    wobble: new Array(BLOCK_COUNT).fill(0),
    reefer: { plugged: 1350, issues: [], next: 1 },
    fleet: { charging: 13, faults: [], asc: 2 },
    gate: { q: 0.32 },
    dwell: { boxes: lineBoxes, days: lineDays },
    log: emptyLog(t0 + 1),
    events: [],
    scenario: null,
    rev: 0,
    quarter,
    volume,
  };
}

/** Like `boot`, and also returns a state every 5 minutes of the history, for Replay. */
export function bootWithHistory(now: number, scenario: boolean, quarter = REPLAY_QUARTER): { sim: Sim; snaps: Sim[] } {
  day0 = quarterOf(quarter).day;
  const anchor = scenario ? now : now - 150;
  let s = initialState(now - HISTORY, anchor, scenario, quarter);
  const snaps: Sim[] = [];
  while (s.t < now) {
    s = step(s);
    if (s.t % 5 === 0 && s.t < now) snaps.push(s);
  }
  s = { ...s, events: s.events.filter((e) => e.t > now - 6 * HOUR).slice(0, 30) };
  if (scenario) {
    const calls = s.calls.map((c) =>
      c.vessel === "Aurelis Vega" && c.planBerth === anchor + 60 && (c.state === "inbound" || c.state === "anchor") ? { ...c, state: "inbound" as CallState, eta: c.planEta + 20, berth: c.planBerth + 20 } : c,
    );
    s = { ...s, calls, scenario: { start: now, stop: null } };
  }
  snaps.push(s);
  return { sim: s, snaps };
}

export function advanceTo(s: Sim, target: number): Sim {
  let x = s;
  while (x.t < target) x = step(x);
  return x;
}

export function stopScenario(s: Sim): Sim {
  if (!s.scenario || s.scenario.stop !== null) return s;
  return { ...s, scenario: { ...s.scenario, stop: s.t } };
}

/** Simulated minutes since the scenario started, for each second of the 90 s run. */
export function scenarioMinutes(elapsed: number): number {
  if (elapsed <= 12) return elapsed * 5;
  if (elapsed <= 48) return 60 + (elapsed - 12) * 1.5;
  return 114 + (elapsed - 48) * 5;
}

/** Simulated minutes per real second at this point of the scenario. */
export function scenarioPace(elapsed: number): number {
  return elapsed > 12 && elapsed <= 48 ? 1.5 : 5;
}

/* ---------- Step ---------- */

function scripted(s: Sim, t: number): number | null {
  const sc = s.scenario;
  if (!sc || (sc.stop !== null && t > sc.stop)) return null;
  return t - sc.start;
}

/** Gust at crane height during the scripted front, km/h, or null outside it. */
function frontGust(m: number): number | null {
  if (m < 50 || m >= 104) return null;
  if (m < 66) return 44 + (m - 50) * 1.8;
  if (m < 100) return 79 + 6 * Math.sin((m - 66) / 4.5);
  return 70 - (m - 100) * 6;
}

function addEvent(events: LogEntry[], e: LogEntry): LogEntry[] {
  return [e, ...events].slice(0, 40);
}

export function step(s: Sim): Sim {
  const r = rng(s.seed);
  const t = s.t + 1;
  const m = scripted(s, t);
  let events = s.events;
  let rev = s.rev;
  let count = 0;
  const log = (level: Level, title: string, detail: string, ref?: Ref) => {
    count += 1;
    events = addEvent(events, { id: `e${t}-${count}`, t, level, title, detail, ref });
  };

  /* Wind. */
  const hourOfDay = (t % DAY) / 60;
  const windTarget = 27 + 6 * Math.sin(((hourOfDay - 9) / 24) * 2 * Math.PI);
  let mean = clamp(s.wind.mean + 0.03 * (windTarget - s.wind.mean) + gauss(r) * 1.1, 6, 70);
  let gust = mean * (1.22 + 0.12 * r()) + (r() < 0.02 ? 6 * r() : 0);
  const front = m !== null ? frontGust(m) : null;
  if (front !== null) {
    gust = front + gauss(r) * 1.2;
    mean = gust / 1.3;
  } else if (m !== null && m >= 104 && m < 106) mean = 34;
  let paused = s.wind.paused;
  let calm = s.wind.calm;
  if (gust > WIND_LIMIT) {
    if (paused === null) {
      paused = t;
      log("critical", "All cranes paused for wind", `Gust ${Math.round(gust)} km/h at crane height, limit ${WIND_LIMIT} km/h`, { kind: "wind" });
    }
    calm = 0;
  } else if (paused !== null) {
    calm += 1;
    if (calm >= RESUME_CALM) {
      log("normal", "Cranes back at work", `Wind under the limit for ${RESUME_CALM} min. Paused for ${span(t - paused)}`, { kind: "wind" });
      paused = null;
      calm = 0;
    }
  }
  const windStop = paused !== null;

  /* Calls: arrivals, ETA updates, berthing, completion and departure. */
  const calls = s.calls.map((c) => ({ ...c }));
  const byId = new Map(calls.map((c) => [c.id, c]));

  if (m === 2) {
    const vega = calls.find((c) => c.vessel === "Aurelis Vega" && (c.state === "inbound" || c.state === "anchor"));
    if (vega) {
      vega.eta = vega.planEta + 600;
      vega.berth = Math.max(vega.planBerth, vega.eta + 60);
      rev += 1;
      log("critical", "Aurelis Vega now 10 h late", `New ETA ${when(vega.eta, t)} after a delay at the previous port. Its berth window now runs into the next call`, { kind: "call", id: vega.id });
    }
  }
  if (m === 15) {
    log("normal", "Exports for Aurelis Vega held in the yard", "About 2,800 boxes stay 10 h longer than planned while trucks keep delivering", { kind: "block", i: 2 * YARD_COLS + 3 });
  }

  const occupied = (c: Call) => calls.some((o) => o !== c && (o.state === "alongside" || o.state === "sailing") && o.sec < c.sec + c.len && c.sec < o.sec + o.len);

  for (const c of calls) {
    if (c.state === "inbound") {
      if (t % 5 === 0 && t < c.eta - 30) {
        const dev = c.eta - c.planEta;
        let shift = Math.round(gauss(r) * 1.2 - (Math.abs(dev) < 150 ? 0.004 * dev : 0));
        if (r() < 0.0006 && m === null) {
          const big = Math.round(between(r, 40, 90)) * (r() < 0.7 ? 1 : -1);
          shift += big;
          if (Math.abs(big) >= 60) log(big > 0 ? "watch" : "normal", `${c.vessel} ETA ${big > 0 ? "later" : "earlier"}`, `Now ${when(c.eta + shift, t)}, ${deviation(c.eta + shift - c.planEta)} against plan`, { kind: "call", id: c.id });
        }
        if (shift) {
          c.eta = Math.max(t + 10, c.eta + shift);
          c.berth = Math.max(c.planBerth, c.eta + 60);
          if (Math.abs(shift) > 20) rev += 1;
        }
      }
      if (t >= c.eta) {
        c.state = "anchor";
        c.eta = t;
        c.berth = Math.max(c.berth, t + 45);
      }
    }
    if (c.state === "anchor" && t >= c.berth) {
      if (occupied(c)) {
        if (!c.held) log("watch", `${c.vessel} waiting at anchor`, `${quayText(c.sec, c.len)} is still occupied`, { kind: "call", id: c.id });
        c.held = true;
        c.berth = t + 1;
      } else {
        c.state = "alongside";
        c.berth = t;
        rev += 1;
        log("normal", `${c.vessel} all fast`, `Alongside at ${quayText(c.sec, c.len)}, ${c.moves.toLocaleString("en-US")} moves to work`, { kind: "call", id: c.id });
      }
    }
    if (c.state === "sailing" && c.finished !== null && t >= c.finished + 60) {
      c.state = "departed";
      c.dep = t;
      rev += 1;
      const late = t - c.planDep;
      log(late > DEP_TOLERANCE ? "watch" : "normal", `${c.vessel} sailed`, late > 15 ? `${span(late)} after its planned departure` : "On schedule", { kind: "call", id: c.id });
    }
  }

  /* Cranes. Each crane serves the vessel on its own berth. An idle one can be lent to a neighbour. */
  const cranes = s.cranes.map((q) => ({ ...q }));
  const working = calls.filter((c) => c.state === "alongside");
  const onLane = (lane: number) => working.find((c) => laneOf(c.sec) === lane) ?? null;
  for (const q of cranes) {
    if (q.state === "fault" && t >= q.faultUntil) {
      q.state = "idle";
      log("normal", `${q.id} back in service`, "Repair finished", { kind: "crane", i: cranes.indexOf(q) });
    }
  }

  // Scripted: two cranes left idle by the late arrival go across to the middle berth.
  if (m === 12) {
    const pioneer = working.find((c) => c.vessel === "Kestrane Pioneer");
    if (pioneer && !onLane(0)) {
      cranes[2].lend = pioneer.id;
      cranes[3].lend = pioneer.id;
      log("normal", "QC03 and QC04 moved across", `Idle while Aurelis Vega is late, they now work ${pioneer.vessel} at ${quayText(pioneer.sec, pioneer.len)}`, { kind: "crane", i: 2 });
      rev += 1;
    }
  }

  let returned = 0;
  cranes.forEach((q) => {
    const own = onLane(q.home);
    if (q.lend && (own || !working.some((c) => c.id === q.lend))) {
      if (own) returned += 1;
      q.lend = null;
    }
    q.call = q.state === "fault" ? null : (own?.id ?? q.lend);
  });
  if (returned) log("normal", `${returned === 1 ? "A lent crane" : `${returned} lent cranes`} back on the north berth`, `${onLane(0)?.vessel ?? "The next vessel"} is alongside`, { kind: "crane", i: 2 });

  // Spread each vessel's cranes evenly along it, then keep them in rail order with room between.
  for (const c of working) {
    const mine = cranes.filter((q) => q.call === c.id);
    mine.forEach((q, k) => {
      q.target = c.sec + ((k + 0.5) * c.len) / mine.length;
    });
  }
  for (const q of cranes) if (!q.call) q.target = onLane(q.home) ? q.pos : HOME[cranes.indexOf(q)];
  for (let i = 1; i < CRANE_COUNT; i++) cranes[i].target = Math.max(cranes[i].target, cranes[i - 1].target + 0.4);
  for (let i = CRANE_COUNT - 2; i >= 0; i--) cranes[i].target = Math.min(cranes[i].target, cranes[i + 1].target - 0.4);
  for (const q of cranes) q.target = clamp(q.target, 0.2, SECTIONS - 0.2);

  let movesNow = 0;
  const perCrane = new Array(CRANE_COUNT).fill(0);
  cranes.forEach((q, i) => {
    if (q.state === "fault") return;
    if (windStop) {
      q.state = q.call ? "paused" : "idle";
      return;
    }
    const gap = q.target - q.pos;
    if (Math.abs(gap) > 0.02) {
      q.pos += Math.sign(gap) * Math.min(0.25, Math.abs(gap));
      q.state = "moving";
      return;
    }
    q.pos = q.target;
    if (!q.call) {
      q.state = "idle";
      return;
    }
    const c = byId.get(q.call);
    if (!c) return;
    q.state = "working";
    const slow = s.rows.reduce((a, v) => a + v, 0) / s.rows.length > 0.9 ? 0.9 : 1;
    const ramp = s.wind.paused === null && paused === null && valueAt(s, "paused", t - 5) === 1 ? 0.7 : 1;
    const k = Math.min(poisson(r, (CRANE_RATE / 60) * SKILL[i] * slow * ramp), c.moves - c.done);
    c.done += k;
    c.byCrane = c.byCrane.map((v, j) => (j === i ? v + k : v));
    perCrane[i] = k;
    movesNow += k;
    if (r() < 0.00022) {
      q.state = "fault";
      q.call = null;
      q.lend = null;
      q.faultUntil = t + Math.round(between(r, 15, 45));
      log("watch", `${q.id} fault`, `Spreader fault while working ${c.vessel}. Technicians on the way`, { kind: "crane", i });
    }
  });

  for (const c of working) {
    if (c.done >= c.moves) {
      c.state = "sailing";
      c.finished = t;
      rev += 1;
      log("normal", `${c.vessel} completed`, `${c.moves.toLocaleString("en-US")} moves done. Sailing in about 1 h`, { kind: "call", id: c.id });
      for (const q of cranes) if (q.call === c.id) q.call = null;
    }
  }

  /* Plan upkeep, once an hour. */
  let nextN = s.nextN;
  let pick = s.pick;
  let list = calls;
  if (t % 60 === 0) {
    list = calls.filter((c) => !(c.state === "departed" && (c.dep ?? 0) < t - 2 * DAY));
    pick = [...s.pick];
    LANES.forEach((L, lane) => {
      let last = list.filter((c) => c.lane === lane).reduce<Call | null>((a, c) => (!a || c.planBerth > a.planBerth ? c : a), null);
      const recent = new Set(list.filter((c) => c.lane === lane).slice(-4).map((c) => c.vessel));
      while (last && last.planBerth < t + 8 * DAY) {
        const tpl = nextTemplate(lane, pick, recent);
        recent.add(tpl.name);
        const moves = movesFor(r, lane, tpl, s.volume);
        const c = makeCall(nextN, lane, tpl, last.planDep + Math.round(between(r, L.gap[0], L.gap[1])), moves, Math.floor(r() * 5));
        c.eta = c.planEta + Math.round(gauss(r) * 20);
        nextN += 1;
        list.push(c);
        last = c;
        rev += 1;
      }
    });
  }

  /* Yard. */
  const craneShare = movesNow / (CRANE_COUNT * (CRANE_RATE / 60));
  const truckLambda = 4.17 * s.volume * truckProfile(hourOfDay) * (windStop ? 0.75 : 1);
  const lateExports = m !== null && calls.some((c) => c.vessel === "Aurelis Vega" && (c.state === "inbound" || c.state === "anchor") && c.eta - c.planEta > 300) ? 1 : 0;
  const rows = s.rows.map((u, i) => {
    const kind = YARD_ROWS[i].kind;
    let flow = 0;
    if (kind === "Import") flow = 0.0006 * (craneShare * 1.15 - (windStop ? 0.15 : 0.85) * (truckLambda / (4.17 * s.volume))) + 0.0005 * Math.max(0, s.gate.q - 0.5);
    else if (kind === "Export") flow = 0.0007 * ((truckLambda / (4.17 * s.volume)) * 0.95 + lateExports * 0.45 - craneShare * 1.1);
    else if (kind === "Reefer") flow = 0.0002 * (s.reefer.plugged / REEFER_PLUGS - 0.9) * 10;
    else flow = 0.0002 * gauss(r) + 0.0003 * lateExports;
    const target = ROW_BASE[i] + lateExports * (kind === "Export" ? 0.11 : kind === "Empty" ? 0.1 : kind === "Import" ? 0.06 : 0);
    return clamp(u + flow + 0.006 * (target - u) + gauss(r) * 0.0004, 0.35, 0.965);
  });
  const wobble = s.wobble.map((w) => clamp(w * 0.995 + gauss(r) * 0.0025, -0.06, 0.06));
  const util = yardUtilOf(rows, wobble);

  /* Reefers. */
  let plugged = Math.round(clamp(s.reefer.plugged + 0.02 * (1350 - s.reefer.plugged) + gauss(r) * 2.2, 1200, 1490));
  let nextReefer = s.reefer.next;
  let issues = s.reefer.issues
    .filter((x) => t < x.fixAt)
    .map((x) => {
      const rise = x.kind === "power" ? 0.06 : 0.07;
      return { ...x, dev: Math.min(x.peak, x.dev + rise * (0.6 + r() * 0.8)) };
    });
  const newIssue = (kind: "temp" | "power", block: number, slot: number) => {
    const sp = r();
    const setpoint = sp < 0.3 ? -18 : sp < 0.75 ? 2 : sp < 0.9 ? 13.3 : 5;
    const issue: ReeferIssue = {
      id: `R${pad(block + 1)}-${String(slot).padStart(3, "0")}`,
      block,
      slot,
      setpoint,
      dev: 0.3,
      peak: kind === "power" ? between(r, 2.4, 5.5) : between(r, 1.2, 4.6),
      kind,
      since: t,
      fixAt: t + Math.round(kind === "power" ? between(r, 25, 60) : between(r, 45, 130)),
    };
    nextReefer += 1;
    return issue;
  };
  if (r() < 1 / 85) issues.push(newIssue("temp", Math.floor(r() * 10), 1 + Math.floor(r() * 150)));
  if (r() < 1 / 260) {
    const block = Math.floor(r() * 10);
    const slot = 1 + Math.floor(r() * 140);
    const n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) issues.push(newIssue("power", block, slot + k));
    log("watch", `Power lost on ${n} reefer ${n === 1 ? "plug" : "plugs"}`, `Block R${pad(block + 1)}, electricians called`, { kind: "reefer", id: issues[issues.length - 1].id });
  }
  for (const x of issues) {
    const was = s.reefer.issues.find((y) => y.id === x.id);
    if (x.dev > REEFER_DEV && (!was || was.dev <= REEFER_DEV)) log("watch", `Reefer ${x.id} over ${REEFER_DEV} °C off set-point`, `Set-point ${fmtTemp(x.setpoint)}. Reefer technician assigned`, { kind: "reefer", id: x.id });
  }
  issues = issues.slice(-14);
  const rDev = issues.filter((x) => x.dev > REEFER_DEV).length;
  const rPow = issues.filter((x) => x.kind === "power").length;
  plugged -= rPow;

  /* Automated fleet. */
  const faults = s.fleet.faults.filter((until) => until > t);
  if (r() < 0.009) {
    faults.push(t + Math.round(between(r, 20, 95)));
    if (faults.length >= FLEET_WATCH) log("watch", `${faults.length} automated vehicles faulted`, "Workshop queue building", { kind: "fleet" });
  }
  const workingCranes = cranes.filter((q) => q.state === "working").length;
  const charging = Math.round(clamp(s.fleet.charging + 0.08 * (13 - s.fleet.charging) + gauss(r) * 0.8 + (windStop ? 0.25 : 0), 8, 22));
  const available = FLEET_SIZE - faults.length - charging;
  const fWork = Math.min(available, Math.round(7 + 6 * workingCranes + gauss(r)));
  const fIdle = Math.max(0, available - fWork);
  const asc = Math.round(clamp(s.fleet.asc + (r() < 0.02 ? (r() < 0.5 ? 1 : -1) : 0), 1, 4));

  /* Gate, rail and barge. */
  const qTarget = 0.3 + Math.max(0, util / 100 - 0.8) * 4 + (windStop ? 1.8 : 0) + 0.12 * (truckLambda / (4.17 * s.volume) - 1);
  const q = clamp(s.gate.q + 0.06 * (qTarget - s.gate.q) + gauss(r) * 0.01, 0.1, 2.2);
  const gN = poisson(r, truckLambda);
  const gM = 24 + 20 * q + gauss(r) * 0.8;
  const gS = 0.2 + 0.18 * q;
  const gA = clamp(0.885 - 0.1 * q + gauss(r) * 0.03, 0.4, 0.99);
  const mod = t % 180;
  const mR = mod >= 30 && mod < 80 ? poisson(r, 2.2 * s.volume * (windStop ? 0.5 : 1)) : 0;
  const mB = poisson(r, 1.9 * s.volume * (windStop ? 0.3 : 1));

  /* Dwell, once an hour. */
  let dwell = s.dwell;
  if (t % 60 === 0) {
    dwell = {
      boxes: s.dwell.boxes.map((b) => Math.round(clamp(b * (1 + gauss(r) * 0.015), 300, 4200))),
      days: s.dwell.days.map((d) => clamp(d + gauss(r) * 0.04, 1.8, 7.5)),
    };
  }

  /* Port moves per hour, average over calls alongside. */
  const along = list.filter((c) => c.state === "alongside" && t - c.berth >= 30);
  const pmh = along.length ? along.reduce((a, c) => a + c.done / ((t - c.berth) / 60), 0) / along.length : 0;

  const down = cranes.filter((x) => x.state === "fault").length + asc + faults.length;
  const avail = (1 - down / EQUIPMENT) * 100;

  /* Threshold crossings. */
  const prevUtil = valueAt(s, "util", s.t);
  if (prevUtil !== null) {
    if (prevUtil <= YARD_WATCH && util > YARD_WATCH) log("watch", `Yard above ${YARD_WATCH}%`, `Utilization ${util.toFixed(1)}%. Export blocks filling fastest`, { kind: "block", i: worstBlock(rows, wobble) });
    if (prevUtil <= YARD_CRITICAL && util > YARD_CRITICAL) log("critical", `Yard above ${YARD_CRITICAL}%`, `Utilization ${util.toFixed(1)}%`, { kind: "block", i: worstBlock(rows, wobble) });
  }
  if (m === 90) log("watch", "Truck turnaround widening", "Stacking cranes stopped in the wind, so trucks wait in the yard", { kind: "gate" });

  /* Log. */
  let L = s.log;
  const i0 = t - L.t0;
  if (i0 >= 4 * DAY) {
    const cut = i0 - 2 * DAY;
    const s2 = {} as Record<SeriesKey, number[]>;
    for (const k of SERIES_KEYS) s2[k] = L.s[k].slice(cut, i0);
    L = { t0: L.t0 + cut, s: s2 };
  }
  const i = t - L.t0;
  const put = (k: SeriesKey, v: number) => {
    L.s[k][i] = v;
  };
  perCrane.forEach((v, k) => put(`m${k}` as SeriesKey, v));
  put("gust", Math.round(gust * 10) / 10);
  put("mean", Math.round(mean * 10) / 10);
  put("util", Math.round(util * 100) / 100);
  put("rDev", rDev);
  put("rPow", rPow);
  put("plugged", plugged);
  put("fWork", fWork);
  put("fIdle", fIdle);
  put("fCharge", charging);
  put("fFault", faults.length);
  put("gN", gN);
  put("gM", Math.round(gM * 10) / 10);
  put("gS", Math.round(gS * 1000) / 1000);
  put("gA", Math.round(gA * 1000) / 1000);
  put("mT", gN);
  put("mR", mR);
  put("mB", mB);
  put("avail", Math.round(avail * 100) / 100);
  put("berthed", list.filter((c) => c.state === "alongside" || c.state === "sailing").length);
  put("pmh", Math.round(pmh * 10) / 10);
  put("paused", windStop ? 1 : 0);

  return {
    t,
    seed: Math.floor(r() * 4294967296) >>> 0,
    nextN,
    pick,
    calls: list,
    cranes,
    wind: { mean, gust, paused, calm },
    rows,
    wobble,
    reefer: { plugged, issues, next: nextReefer },
    fleet: { charging, faults, asc },
    gate: { q },
    dwell,
    log: L,
    events,
    scenario: s.scenario,
    rev,
    quarter: s.quarter,
    volume: s.volume,
  };
}

function truckProfile(h: number): number {
  // Quiet nights, a morning peak and a long afternoon. Averages 1 over the day.
  const base = 0.42 + 0.95 * Math.exp(-((h - 10.5) ** 2) / 10) + 0.75 * Math.exp(-((h - 15.5) ** 2) / 9);
  return base / 0.808;
}

export function fmtTemp(c: number): string {
  return `${c > 0 ? "+" : c < 0 ? "−" : ""}${Math.abs(c).toFixed(1)} °C`;
}

/* ---------- Yard ---------- */

function blockUtil(rows: number[], wobble: number[], i: number): number {
  const row = Math.floor(i / YARD_COLS);
  return clamp(rows[row] + BLOCK_OFFSET[i] + wobble[i], 0.25, 0.995) * 100;
}

function yardUtilOf(rows: number[], wobble: number[]): number {
  let total = 0;
  for (let i = 0; i < BLOCK_COUNT; i++) total += blockUtil(rows, wobble, i);
  return total / BLOCK_COUNT;
}

function worstBlock(rows: number[], wobble: number[]): number {
  let best = 0;
  for (let i = 1; i < BLOCK_COUNT; i++) if (blockUtil(rows, wobble, i) > blockUtil(rows, wobble, best)) best = i;
  return best;
}

export function blocks(s: Sim): number[] {
  return Array.from({ length: BLOCK_COUNT }, (_, i) => blockUtil(s.rows, s.wobble, i));
}

export function yardLevel(u: number): Level {
  return u > YARD_CRITICAL ? "critical" : u > YARD_WATCH ? "watch" : "normal";
}

/** Stack heights of a block, bays by rows, 0 to 5 high. Deterministic for a block and fill. */
export function stacks(i: number, util: number): number[][] {
  const r = rng(7919 * (i + 1) + Math.round(util));
  const bays = 12;
  const rowsN = 6;
  const want = Math.round((util / 100) * bays * rowsN * 5);
  const grid = Array.from({ length: bays }, () => new Array(rowsN).fill(0));
  let placed = 0;
  let guard = 0;
  while (placed < want && guard++ < 5000) {
    const b = Math.floor(r() * bays);
    const k = Math.floor(r() * rowsN);
    if (grid[b][k] < 5) {
      grid[b][k] += 1;
      placed += 1;
    }
  }
  return grid;
}

/** Reefers in a reefer block: the ones with an issue first, then a few healthy plugs. */
export function blockReefers(s: Sim, i: number): { id: string; setpoint: number; temp: number; dev: number; kind: "ok" | "temp" | "power" }[] {
  const row = Math.floor(i / YARD_COLS);
  if (YARD_ROWS[row].kind !== "Reefer") return [];
  const block = i % YARD_COLS;
  const out: { id: string; setpoint: number; temp: number; dev: number; kind: "ok" | "temp" | "power" }[] = s.reefer.issues
    .filter((x) => x.block === block)
    .map((x) => ({ id: x.id, setpoint: x.setpoint, temp: x.setpoint + x.dev, dev: x.dev, kind: x.kind }));
  const r = rng(31 * (block + 1));
  while (out.length < 6) {
    const slot = 1 + Math.floor(r() * 150);
    const id = `R${pad(block + 1)}-${String(slot).padStart(3, "0")}`;
    if (out.some((x) => x.id === id)) continue;
    const sp = r();
    const setpoint = sp < 0.3 ? -18 : sp < 0.75 ? 2 : sp < 0.9 ? 13.3 : 5;
    const dev = Math.round((r() - 0.5) * 6) / 10;
    out.push({ id, setpoint, temp: setpoint + dev, dev, kind: "ok" });
  }
  return out;
}

export function reeferById(s: Sim, id: string) {
  const issue = s.reefer.issues.find((x) => x.id === id);
  if (issue) return { id, setpoint: issue.setpoint, temp: issue.setpoint + issue.dev, dev: issue.dev, kind: issue.kind as "temp" | "power", block: issue.block, since: issue.since };
  const block = Number(id.slice(1, 3)) - 1;
  const found = blockReefers(s, YARD_COLS * 4 + Math.max(0, block)).find((x) => x.id === id);
  return found ? { ...found, block, since: null as number | null } : null;
}

/* ---------- Calls ---------- */

export function cranesOf(s: Sim, c: Call): number[] {
  return s.cranes.map((q, i) => (q.call === c.id ? i : -1)).filter((i) => i >= 0);
}

/** Estimated departure. */
export function estDep(s: Sim, c: Call): number {
  if (c.state === "departed") return c.dep ?? c.planDep;
  if (c.state === "sailing") return (c.finished ?? s.t) + 60;
  if (c.state === "alongside") {
    const n = Math.max(1, cranesOf(s, c).length);
    const pausedFor = s.wind.paused !== null ? RESUME_CALM : 0;
    return s.t + pausedFor + Math.round(((c.moves - c.done) / (n * PLAN_RATE)) * 60) + 60;
  }
  return c.berth + workMinutes(c.moves - c.done, c.planCranes) + 60;
}

/** Start of the time a call holds its quay sections. */
const holdFrom = (c: Call) => c.berth;

export interface Clash {
  a: Call;
  b: Call;
  from: number;
  to: number;
  sec: number;
  len: number;
}

function overlapOf(s: Sim, a: Call, b: Call, aFrom = holdFrom(a), aTo = estDep(s, a), aSec = a.sec): Clash | null {
  const bFrom = holdFrom(b);
  const bTo = estDep(s, b);
  const from = Math.max(aFrom, bFrom);
  const to = Math.min(aTo, bTo);
  const s0 = Math.max(aSec, b.sec);
  const s1 = Math.min(aSec + a.len, b.sec + b.len);
  if (to - from < 1 || s1 <= s0) return null;
  return { a, b, from, to, sec: s0, len: s1 - s0 };
}

const active = (c: Call) => c.state !== "departed";

export function clashes(s: Sim): Clash[] {
  const list = s.calls.filter(active);
  const out: Clash[] = [];
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const x = overlapOf(s, list[i], list[j]);
      if (x) out.push(x);
    }
  return out;
}

export interface CallStatus {
  level: Level;
  word: string;
  missBy: number;
}

export function callStatus(s: Sim, c: Call, clashList: Clash[]): CallStatus {
  const dep = estDep(s, c);
  const missBy = dep - c.planDep;
  const clash = clashList.some((x) => x.a.id === c.id || x.b.id === c.id);
  if (c.state === "departed") return { level: "normal", word: missBy > DEP_TOLERANCE ? "Sailed late" : "Sailed", missBy };
  if (missBy > DEP_TOLERANCE) return { level: "critical", word: "Misses window", missBy };
  if (clash) return { level: "critical", word: "Berth clash", missBy };
  if (missBy > 30) return { level: "watch", word: "Behind plan", missBy };
  if (c.eta - c.planEta > ETA_WATCH && (c.state === "inbound" || c.state === "anchor")) return { level: "watch", word: "Late arrival", missBy };
  return { level: "normal", word: c.state === "alongside" ? "On plan" : c.state === "sailing" ? "Completed" : "On time", missBy };
}

export function etaLevel(dev: number): Level {
  return dev > ETA_CRITICAL ? "critical" : dev > ETA_WATCH ? "watch" : "normal";
}

/* ---------- Re-berth ---------- */

export interface Reberth {
  id: string;
  sec: number;
  shift: number;
}

export interface ReberthTest {
  ok: boolean;
  /** Why it cannot be done at all. */
  blocked: string | null;
  from: number;
  to: number;
  sec: number;
  len: number;
  clashes: { vessel: string; id: string; minutes: number }[];
  /** Clashes this call has now, that the move would clear. */
  cleared: string[];
}

export function canMove(c: Call): boolean {
  return c.state === "inbound" || c.state === "anchor";
}

export function testReberth(s: Sim, p: Reberth): ReberthTest | null {
  const c = s.calls.find((x) => x.id === p.id);
  if (!c) return null;
  const sec = clamp(p.sec, 0, SECTIONS - c.len);
  const from = c.berth + p.shift;
  const to = estDep(s, c) + p.shift;
  const base = { from, to, sec, len: c.len };
  if (!canMove(c)) return { ...base, ok: false, blocked: "Already alongside, it cannot be moved", clashes: [], cleared: [] };
  if (from < c.eta + 45) return { ...base, ok: false, blocked: `It cannot berth before ${when(c.eta + 45, s.t)}, it is not here yet`, clashes: [], cleared: [] };
  if (from < s.t) return { ...base, ok: false, blocked: "That time has passed", clashes: [], cleared: [] };
  const hits: { vessel: string; id: string; minutes: number }[] = [];
  for (const o of s.calls) {
    if (o.id === c.id || !active(o)) continue;
    const x = overlapOf(s, c, o, from, to, sec);
    if (x) hits.push({ vessel: o.vessel, id: o.id, minutes: x.to - x.from });
  }
  const now = clashes(s)
    .filter((x) => x.a.id === c.id || x.b.id === c.id)
    .map((x) => (x.a.id === c.id ? x.b.vessel : x.a.vessel));
  const cleared = now.filter((v) => !hits.some((h) => h.vessel === v));
  return { ...base, ok: hits.length === 0, blocked: null, clashes: hits, cleared };
}

export function applyReberth(s: Sim, p: Reberth): Sim {
  const test = testReberth(s, p);
  if (!test || test.blocked) return s;
  const calls = s.calls.map((c) => {
    if (c.id !== p.id) return c;
    const dur = c.planDep - c.planBerth;
    return {
      ...c,
      moved: c.moved ?? { sec: c.sec, berth: c.planBerth },
      sec: test.sec,
      lane: laneOf(test.sec),
      planBerth: test.from,
      planDep: test.from + dur,
      berth: test.from,
    };
  });
  const c = calls.find((x) => x.id === p.id) as Call;
  const entry: LogEntry = {
    id: `e${s.t}-reberth-${c.id}-${s.rev}`,
    t: s.t,
    level: test.ok ? "normal" : "watch",
    title: `${c.vessel} re-berthed`,
    detail: `${quayText(c.sec, c.len)} from ${when(c.planBerth, s.t)}${test.ok ? "" : `, still clashes with ${test.clashes.map((h) => h.vessel).join(" and ")}`}`,
    ref: { kind: "call", id: c.id },
  };
  return { ...s, calls, rev: s.rev + 1, events: addEvent(s.events, entry) };
}

/* ---------- Headline numbers ---------- */

export interface Metrics {
  berthed: number;
  inbound24: number;
  craneHour: number;
  pmh: number;
  util: number;
  plugged: number;
  reeferDev: number;
  reeferPower: number;
  truckMedian: number;
  gateHour: number;
  avail: number;
  gust: number;
  mean: number;
  paused: boolean;
  fleet: { work: number; idle: number; charge: number; fault: number };
}

/** Weighted median turnaround of the trucks that finished in the window. */
function truckMedian(s: Sim, minutes: number, at = s.t): number {
  const n = series(s, "gN", at - minutes, at);
  const m = series(s, "gM", at - minutes, at);
  let a = 0;
  let w = 0;
  for (let i = 0; i < n.length; i++) {
    a += n[i] * m[i];
    w += n[i];
  }
  return w ? a / w : m.length ? m[m.length - 1] : 0;
}

export function metrics(s: Sim): Metrics {
  const last = (k: SeriesKey) => valueAt(s, k, s.t) ?? 0;
  let craneHour = 0;
  for (let k = 0; k < CRANE_COUNT; k++) craneHour += sumOver(s, `m${k}` as SeriesKey, 60);
  return {
    berthed: last("berthed"),
    inbound24: s.calls.filter((c) => (c.state === "inbound" || c.state === "anchor") && c.berth <= s.t + DAY).length,
    craneHour,
    pmh: last("pmh"),
    util: last("util"),
    plugged: last("plugged"),
    reeferDev: last("rDev"),
    reeferPower: last("rPow"),
    truckMedian: truckMedian(s, 60),
    gateHour: sumOver(s, "gN", 60) * TX_PER_VISIT,
    avail: last("avail"),
    gust: last("gust"),
    mean: last("mean"),
    paused: s.wind.paused !== null,
    fleet: { work: last("fWork"), idle: last("fIdle"), charge: last("fCharge"), fault: last("fFault") },
  };
}

export function craneRate(s: Sim, i: number, minutes = 60, at = s.t): number {
  return (sumOver(s, `m${i}` as SeriesKey, minutes, at) * 60) / minutes;
}

/* ---------- Gate by hour ---------- */

const Z = [-1.6, -0.9, -0.45, 0, 0.45, 0.9, 1.6];

export interface GateHour {
  h: number;
  values: number[];
  adherence: number;
  trucks: number;
  partial: boolean;
}

/** Turnaround samples and appointment adherence for each hour in the window. */
export function gateHours(s: Sim, hours: number): GateHour[] {
  const out: GateHour[] = [];
  const nowHour = Math.floor(s.t / 60);
  for (let h = nowHour - hours + 1; h <= nowHour; h++) {
    const from = h * 60 - 1;
    const to = Math.min(s.t, h * 60 + 59);
    const n = series(s, "gN", from, to);
    const m = series(s, "gM", from, to);
    const sp = series(s, "gS", from, to);
    const a = series(s, "gA", from, to);
    if (!n.length) continue;
    const values: number[] = [];
    for (let k = 0; k < n.length; k += 5) {
      let mm = 0;
      let ss = 0;
      let c = 0;
      for (let j = k; j < Math.min(n.length, k + 5); j++) {
        mm += m[j];
        ss += sp[j];
        c += 1;
      }
      mm /= c;
      ss /= c;
      for (const z of Z) values.push(Math.round(mm * Math.exp(ss * z)));
    }
    let trucks = 0;
    let adh = 0;
    for (let j = 0; j < n.length; j++) {
      trucks += n[j];
      adh += n[j] * a[j];
    }
    out.push({ h, values, adherence: trucks ? (adh / trucks) * 100 : 0, trucks, partial: to < h * 60 + 59 });
  }
  return out;
}

/* ---------- Modal split ---------- */

export const MODES = ["Truck", "Rail", "Barge"] as const;
const MODE_KEYS: SeriesKey[] = ["mT", "mR", "mB"];

/** Expected boxes a minute for each mode at a minute of the day, at the quarter it is tuned to. */
function modeRate(mode: number, minute: number): number {
  if (mode === 0) return 4.17 * truckProfile(minute / 60);
  if (mode === 1) return minute % 180 >= 30 && minute % 180 < 80 ? 2.2 : 0;
  return 1.9;
}

/** Boxes by mode since midnight. */
export function modalToday(s: Sim): number[] {
  const from = dayOf(s.t) * DAY - 1;
  return MODE_KEYS.map((k) => series(s, k, from, s.t).reduce((a, v) => a + v, 0));
}

/** The same day last week, to the same time of day. A fixed profile with a little seeded noise. */
export function modalLastWeek(s: Sim): number[] {
  const minute = s.t % DAY;
  const r = rng(53 + dayOf(s.t));
  const tilt = [1 + (r() - 0.5) * 0.08, 1.06 + (r() - 0.5) * 0.12, 0.95 + (r() - 0.5) * 0.1];
  return MODE_KEYS.map((_, i) => {
    let total = 0;
    for (let t = 0; t <= minute; t += 1) total += modeRate(i, t);
    return Math.round(total * tilt[i] * s.volume);
  });
}

/* ---------- Dwell ---------- */

export function dwellByLine(s: Sim): { line: string; code: string; days: number; boxes: number; mean: number }[] {
  return LINES.map((l, i) => ({ line: l.name, code: l.code, boxes: s.dwell.boxes[i], mean: s.dwell.days[i], days: Math.round(s.dwell.boxes[i] * s.dwell.days[i]) })).sort((a, b) => b.days - a.days);
}

/* ---------- Alerts ---------- */

export interface AlertItem {
  id: string;
  level: Level;
  t: number;
  title: string;
  detail: string;
  ref?: Ref;
  rule: boolean;
}

const RANK: Record<Level, number> = { critical: 3, watch: 2, normal: 1, offline: 0 };

export function alerts(s: Sim, met: Metrics, clashList: Clash[]): AlertItem[] {
  const out: AlertItem[] = [];
  if (met.paused && s.wind.paused !== null)
    out.push({ id: "r-wind", level: "critical", t: s.wind.paused, title: "All cranes paused for wind", detail: `Gust ${Math.round(met.gust)} km/h, limit ${WIND_LIMIT} km/h. Paused for ${span(s.t - s.wind.paused)}`, ref: { kind: "wind" }, rule: true });
  for (const x of clashList) {
    const later = x.a.berth > x.b.berth ? x.a : x.b;
    const earlier = later === x.a ? x.b : x.a;
    out.push({
      id: `r-clash-${x.a.id}-${x.b.id}`,
      level: "critical",
      t: x.from,
      title: `Berth clash at ${quayText(x.sec, x.len)}`,
      detail: `${earlier.vessel} overlaps ${later.vessel} for ${span(x.to - x.from)} from ${when(x.from, s.t)}. Drag a vessel in the berth plan to test a re-berth`,
      ref: { kind: "call", id: later.id },
      rule: true,
    });
  }
  for (const c of s.calls) {
    if (c.state === "departed") continue;
    const miss = estDep(s, c) - c.planDep;
    if (miss > DEP_TOLERANCE) out.push({ id: `r-miss-${c.id}`, level: "critical", t: c.planDep, title: `${c.vessel} will miss its departure window`, detail: `Projected to sail ${when(estDep(s, c), s.t)}, ${span(miss)} after plan`, ref: { kind: "call", id: c.id }, rule: true });
  }
  if (met.util > YARD_WATCH) out.push({ id: "r-yard", level: met.util > YARD_CRITICAL ? "critical" : "watch", t: s.t, title: `Yard at ${met.util.toFixed(1)}%`, detail: `Above the ${met.util > YARD_CRITICAL ? YARD_CRITICAL : YARD_WATCH}% line. Fullest block ${blockName(worstBlock(s.rows, s.wobble))}`, ref: { kind: "block", i: worstBlock(s.rows, s.wobble) }, rule: true });
  for (const x of s.reefer.issues) {
    if (x.dev > REEFER_DEV) out.push({ id: `r-reefer-${x.id}`, level: "watch", t: x.since, title: `Reefer ${x.id} ${x.dev.toFixed(1)} °C off`, detail: `${x.kind === "power" ? "No power. " : ""}Set-point ${fmtTemp(x.setpoint)}`, ref: { kind: "reefer", id: x.id }, rule: true });
  }
  if (met.truckMedian > TRUCK_WATCH) out.push({ id: "r-truck", level: met.truckMedian > TRUCK_CRITICAL ? "critical" : "watch", t: s.t, title: `Trucks take ${Math.round(met.truckMedian)} min`, detail: `Median turnaround, last hour. Normal is about 30 min`, ref: { kind: "gate" }, rule: true });
  if (met.fleet.fault >= FLEET_WATCH) out.push({ id: "r-fleet", level: "watch", t: s.t, title: `${met.fleet.fault} automated vehicles faulted`, detail: "Fewer vehicles to feed the cranes", ref: { kind: "fleet" }, rule: true });
  for (const c of s.calls) {
    if (c.state !== "inbound" && c.state !== "anchor") continue;
    const dev = c.eta - c.planEta;
    if (dev > ETA_WATCH && c.eta < s.t + 3 * DAY && !out.some((a) => a.ref?.kind === "call" && a.ref.id === c.id && a.level === "critical"))
      out.push({ id: `r-eta-${c.id}`, level: etaLevel(dev), t: c.eta, title: `${c.vessel} arriving ${deviation(dev)}`, detail: `ETA ${when(c.eta, s.t)}, planned ${when(c.planEta, s.t)}`, ref: { kind: "call", id: c.id }, rule: true });
  }
  const ORDER: Record<string, number> = { wind: 0, clash: 1, miss: 2, yard: 3, truck: 4, eta: 5, reefer: 6, fleet: 7 };
  const orderOf = (a: AlertItem) => ORDER[a.id.split("-")[1]] ?? 9;
  out.sort((a, b) => RANK[b.level] - RANK[a.level] || orderOf(a) - orderOf(b) || a.t - b.t);
  const refKey = (x?: Ref) => (!x ? "" : x.kind === "call" || x.kind === "reefer" ? `${x.kind}:${x.id}` : x.kind === "wind" || x.kind === "block" || x.kind === "gate" ? x.kind : "");
  const ruleRefs = new Set(out.map((a) => refKey(a.ref)).filter(Boolean));
  const ruleTitles = new Set(out.map((a) => a.title));
  // The log: anything older than an hour, or about a reefer already fixed, is history and shows as normal.
  const fixed = (e: LogEntry) => e.ref?.kind === "reefer" && !s.reefer.issues.some((x) => e.ref?.kind === "reefer" && x.id === e.ref.id);
  const recent = s.events
    .filter((e) => s.t - e.t < 4 * HOUR && !ruleTitles.has(e.title) && !(e.level !== "normal" && ruleRefs.has(refKey(e.ref))))
    .filter((e, i, list) => !(fixed(e) && list.findIndex((x) => fixed(x)) !== i))
    .slice(0, 10)
    .map((e) => ({ ...e, rule: false, level: s.t - e.t > HOUR || fixed(e) ? ("normal" as Level) : e.level === "critical" ? ("watch" as Level) : e.level }));
  return [...out, ...recent].slice(0, 16);
}

export function worstLevel(items: { level: Level }[]): Level {
  let best: Level = "normal";
  for (const a of items) if (RANK[a.level] > RANK[best]) best = a.level;
  return best;
}
