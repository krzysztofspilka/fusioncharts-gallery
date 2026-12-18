import { rng } from "@/lib/data";
import {
  CRUSHERS,
  crusherIndex,
  LOW_RAMP,
  MINES,
  PITS,
  pointAt,
  RAIL_KM,
  SHOVELS,
  TRUCKS,
  type Route,
} from "@/components/dashboards/AutonomousMine.geo";

/**
 * The Ardena Iron operations model. One step is one simulated minute; a dashboard tick runs
 * one step live and four during the scenario. Haul trucks drive real routes on each pit map,
 * queue at shovels, dump at crushers and waste dumps; crushed ore fills each mine's load-out,
 * trains carry it 500 km to port and ships draw the port stockpiles down.
 *
 * Pure functions: a step copies what it changes, and every draw is seeded from the seed and
 * the minute, so React can call a step twice and get the same answer.
 */

export const TICK_MS = 2000;
const SCENARIO_DT = 4;
export const SCENARIO_TICKS = 45;
export const SCENARIO_SECONDS = (SCENARIO_TICKS * TICK_MS) / 1000;
const DAY = 1440;
/** Thursday 17 December, 14:00, in minutes from Wednesday 00:00. */
const START = DAY + 14 * 60;
const HISTORY = DAY;
const FRAMES = 8 * 60;
const RECENT_CYCLES = 900;
const SENSOR_EVERY = 5;
const SENSOR_KEEP = 24;
const ALERTS = 40;

export const NOMINAL_PAYLOAD = 230;
export const UNDER_LOAD = NOMINAL_PAYLOAD * 0.9;
export const OVER_LOAD = NOMINAL_PAYLOAD * 1.1;
export const QUEUE_WATCH = 4;
/** A pit moving under 80% of its planned tonnes an hour is on Watch. */
const BEHIND = 0.8;
export const DAYS_WATCH = 3;
const TRAIN_PAYLOAD = 28_000;
export const TRAINS = 40;
const TRAINS_IN_SHOP = 6;
const TRAIN_LOADED_KMH = 50;
const TRAIN_EMPTY_KMH = 58;
const TRAIN_LOAD_MIN = 120;
const TRAIN_UNLOAD_MIN = 100;

/** Speeds in map units a minute (a unit is about 50 m). */
const SPEED = { loaded: { ramp: 4.2, road: 8.6 }, empty: { ramp: 8.6, road: 11.6 } };
const RAIN_SPEED = 0.6;
const DIG_RATE = 78;
const GAP = 2.4;
const LV_RADIUS = 9;

/** Planned tonnes an hour per mine, its target haul cycle by phase and its train headway. Set from long runs of this model. */
export const PLAN_RATE = [18_600, 16_500, 12_900, 10_400];
export const PARTS = ["Queue at shovel", "Loading", "Loaded haul", "Dumping", "Empty return"] as const;
export const TARGET_PARTS: number[][] = [
  [1.4, 3.4, 13.6, 1.8, 8.1],
  [1.4, 3.4, 12.8, 1.8, 7.5],
  [1.4, 3.4, 13.0, 1.8, 7.7],
  [1.4, 3.4, 13.5, 1.8, 8.2],
];
export const targetCycle = (mine: number | null) => {
  const list = mine === null ? TARGET_PARTS : [TARGET_PARTS[mine]];
  return list.reduce((a, p) => a + p.reduce((x, y) => x + y, 0), 0) / list.length;
};
/** Fe target for each mine's product, in %. The band is half a point either side. */
export const FE_TARGET = [62.3, 61.8, 60.6, 62.5];
export const FE_BAND = 0.5;
export const FE_LIMIT = 1.0;
const TRAIN_HEADWAY = [141, 168, 273, 234];
/** Ships load this many tonnes a day of each grade. */
export const SHIP_RATE = TRAIN_HEADWAY.map((h) => (TRAIN_PAYLOAD * DAY) / h);
const PORT_START_DAYS = [4.1, 3.7, 4.6, 5.0];
export const PORT_CAPACITY = [1_900_000, 1_500_000, 1_200_000, 1_200_000];
const SHIP_NAMES = ["Ardena Pearl", "Cape Opal", "Wren Star", "Mulga Spirit", "Kite Venture", "Ochre Dawn", "Silver Gull", "Red Heron"];

type TruckState = "queue" | "load" | "held" | "haul" | "dump" | "ret" | "fault" | "maint";
export type MapState = "loaded" | "empty" | "queue" | "load" | "dump" | "stopped" | "fault";
export const MAP_STATES: MapState[] = ["loaded", "empty", "queue", "load", "dump", "stopped", "fault"];
export const MAP_LABEL: Record<MapState, string> = {
  loaded: "Loaded",
  empty: "Empty",
  queue: "Queuing",
  load: "Loading",
  dump: "Dumping",
  stopped: "Stopped",
  fault: "Fault",
};
export const FLEET = ["Hauling", "Queuing", "Delayed", "In maintenance"] as const;

export type Status = "normal" | "watch" | "critical";

interface CycleRec {
  t: number;
  mine: number;
  shovel: number;
  truck: number;
  parts: number[];
  payload: number;
}

export interface Truck {
  st: TruckState;
  /** Route used for the current trip: 0 main, 1 south ramp. */
  route: 0 | 1;
  /** Distance along the route, from the shovel. */
  d: number;
  timer: number;
  payload: number;
  /** 0 moving, 1 stopped behind a fault, 2 stopped for a manned vehicle. */
  stop: 0 | 1 | 2;
  cyc: number[];
  eng: number;
  tyre: number;
  vib: number;
  /** A developing problem: 0 none, 1 engine, 2 tyre, 3 vibration, with how far it has gone. */
  issue: 0 | 1 | 2 | 3;
  wear: number;
  sens: { t: number; e: number; p: number; v: number }[];
  last: { t: number; total: number; payload: number }[];
  /** Payload of the last loaded trip, for its cycle record. */
  trip: number;
  why: string;
}

interface Shovel {
  route: 0 | 1;
  loading: number;
  timer: number;
  queue: number[];
  held: number[];
  /** Share of the last hour spent loading, 0 to 1. */
  util: number;
  /** Tonnes an hour, last half hour. */
  rate: number;
  tonnes: number;
}

type TrainState = "wait" | "load" | "loaded" | "unload" | "empty" | "shop";

interface Train {
  name: string;
  mine: number;
  st: TrainState;
  km: number;
  timer: number;
  held: boolean;
  why: string;
}

interface Pit {
  rain: boolean;
  moved: number;
  shift: number;
  safety: number;
  /** Ore waiting at the train load-out, in tonnes. */
  stock: number;
  lastDepart: number;
  railed: number;
  /** Today's completed cycles: count and minutes by phase. */
  dayN: number;
  daySums: number[];
  /** Blended Fe of ore crushed, rolling. */
  fe: number;
  short: boolean;
  /** Tonnes an hour moved, smoothed over about half an hour. */
  rate: number;
}

interface Port {
  stock: number[];
  ships: number[];
  nominated: { name: string; grade: number; eta: number; tonnes: number }[];
}

interface Lv {
  mine: number;
  x: number;
  y: number;
  until: number;
  name: string;
}

export interface Sample {
  t: number;
  moved: number[];
  shift: number[];
  op: number[];
  fleet: number[][];
  cycle: number[];
  util: number[];
  crush: number[];
  fe: number[];
  transit: number[];
  held: number[];
  railed: number[];
  days: number[];
  stock: number[];
  safety: number[];
  queue: number[];
  rate: number[];
}

export interface Frame {
  t: number;
  /** Per truck: x, y, map state index (or -1 off the map), mine. */
  pos: Float32Array;
  lv: Lv | null;
  routes: number[];
}

interface MineAlert {
  id: string;
  t: number;
  status: Status;
  title: string;
  detail: string;
  mine: number | null;
  truck?: number;
  shovel?: number;
}

interface Script {
  tick: number;
  fault: number | null;
  train: number | null;
  rerouted: boolean;
}

export interface MineSim {
  seed: number;
  t: number;
  tick: number;
  trucks: Truck[];
  shovels: Shovel[];
  crush: number[];
  pits: Pit[];
  trains: Train[];
  port: Port;
  lv: Lv | null;
  nextLv: number;
  nextFault: number;
  samples: Sample[];
  frames: Frame[];
  recent: CycleRec[];
  alerts: MineAlert[];
  flags: Record<string, boolean>;
  script: Script | null;
  /** Set when a scenario finished, so the screen can say so. */
  ended: number | null;
  seq: number;
}

/* Small helpers -------------------------------------------------------------------------------- */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function gauss(r: () => number): number {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

function append<T>(list: T[], item: T, cap: number): T[] {
  const next = list.length >= cap ? list.slice(list.length - cap + 1) : list.slice();
  next.push(item);
  return next;
}

const DAYS = ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"];

/** Days of shipping to one decimal, rounded down so 2.98 never reads as 3.0 next to an under 3 days warning. */
export const fmtDays = (d: number) => (Math.floor(d * 10) / 10).toFixed(1);

export function clock(t: number): string {
  const m = ((t % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
}

export function dayClock(t: number): string {
  return `${DAYS[Math.floor(t / DAY) % 7]} ${clock(t)}`;
}

/** Timestamp for FusionTime, from the simulated minute. */
export function stamp(t: number): string {
  const d = new Date(Date.UTC(2026, 11, 16, 0, 0) + t * 60_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

export const shiftStart = (t: number) => {
  const m = ((t % DAY) + DAY) % DAY;
  const base = t - m;
  return m >= 18 * 60 ? base + 18 * 60 : m >= 6 * 60 ? base + 6 * 60 : base - 6 * 60;
};
const dayStart = (t: number) => t - (((t % DAY) + DAY) % DAY);
export const shiftName = (t: number) => {
  const m = ((t % DAY) + DAY) % DAY;
  return m >= 6 * 60 && m < 18 * 60 ? "Day shift" : "Night shift";
};

const routeOf = (truck: number, route: 0 | 1): Route => PITS[TRUCKS[truck].mine].shovels[SHOVELS[TRUCKS[truck].shovel].local].routes[route] ?? PITS[TRUCKS[truck].mine].shovels[SHOVELS[TRUCKS[truck].shovel].local].routes[0];
const shovelRoute = (shovel: number, route: 0 | 1): Route => {
  const g = PITS[SHOVELS[shovel].mine].shovels[SHOVELS[shovel].local];
  return g.routes[route] ?? g.routes[0];
};

function kindAt(route: Route, d: number): "ramp" | "road" {
  for (const r of route.ranges) if (d >= r.from && d < r.to) return r.kind;
  return "road";
}

/* Sensors -------------------------------------------------------------------------------------- */

export type Sensor = "eng" | "tyre" | "vib";
export const SENSORS: { key: Sensor; label: string; unit: string }[] = [
  { key: "eng", label: "Engine temp", unit: "°C" },
  { key: "tyre", label: "Tyre pressure", unit: "psi" },
  { key: "vib", label: "Vibration", unit: "mm/s" },
];

/** 0 to 100: under 60 normal, 60 to 79 watch, 80 and up critical. */
export function sensorScore(key: Sensor, v: number): number {
  const ramp = (x: number, a: number, b: number, lo: number, hi: number) => lo + ((clamp(x, a, b) - a) / (b - a)) * (hi - lo);
  if (key === "eng") return v < 102 ? ramp(v, 82, 102, 0, 59) : v < 107 ? ramp(v, 102, 107, 60, 79) : ramp(v, 107, 116, 80, 100);
  if (key === "tyre") {
    const off = Math.abs(v - 100);
    return off < 8 ? ramp(off, 0, 8, 0, 59) : off < 14 ? ramp(off, 8, 14, 60, 79) : ramp(off, 14, 24, 80, 100);
  }
  return v < 7 ? ramp(v, 1, 7, 0, 59) : v < 10 ? ramp(v, 7, 10, 60, 79) : ramp(v, 10, 15, 80, 100);
}

export const scoreStatus = (score: number): Status => (score >= 80 ? "critical" : score >= 60 ? "watch" : "normal");

export function truckHealth(t: Truck): { score: number; key: Sensor } {
  const all = SENSORS.map((s) => ({ key: s.key, score: sensorScore(s.key, t[s.key]) }));
  return all.reduce((a, b) => (b.score > a.score ? b : a));
}

/* Creation ------------------------------------------------------------------------------------- */

const created = new Map<number, MineSim>();

/** The model after a day of warm-up. Cached: the state is never changed in place, so it can be shared. */
export function createMine(seed: number): MineSim {
  const hit = created.get(seed);
  if (hit) return hit;
  const s = build(seed);
  created.set(seed, s);
  return s;
}

function build(seed: number): MineSim {
  const r = rng(seed);
  const trucks: Truck[] = TRUCKS.map((ref, i) => {
    const route = routeOf(i, 0);
    const phase = r();
    const len = route.path.len;
    const base = {
      route: 0 as const,
      timer: 0,
      payload: 0,
      stop: 0 as const,
      cyc: [0, 0, 0, 0, 0],
      eng: 90 + gauss(r) * 2.5,
      tyre: 100 + gauss(r) * 2,
      vib: 3.2 + r() * 1.4,
      issue: 0 as const,
      wear: 0,
      sens: [],
      last: [],
      trip: 0,
      why: "",
    };
    void ref;
    if (phase < 0.55) return { ...base, st: "haul", d: phase / 0.55 * len * 0.98, payload: NOMINAL_PAYLOAD - 2 + gauss(r) * 6 };
    if (phase < 0.92) return { ...base, st: "ret", d: ((phase - 0.55) / 0.37) * len * 0.98 + 0.5 };
    return { ...base, st: "queue", d: 0 };
  });
  // A few trucks start in the workshop.
  for (let k = 0; k < 7; k++) {
    const i = Math.floor(r() * trucks.length);
    trucks[i] = { ...trucks[i], st: "maint", timer: 60 + r() * 240, d: 0, payload: 0 };
  }
  const shovels: Shovel[] = SHOVELS.map(() => ({ route: 0, loading: -1, timer: 0, queue: [], held: [], util: 0.82, rate: 3300, tonnes: 0 }));
  trucks.forEach((tr, i) => {
    if (tr.st === "queue") shovels[TRUCKS[i].shovel].queue.push(i);
  });

  const t0 = START - DAY;
  const pits: Pit[] = MINES.map((_, m) => ({
    rain: false,
    moved: 0,
    shift: 0,
    safety: 0,
    stock: 120_000 + r() * 60_000,
    lastDepart: t0 - Math.floor(r() * TRAIN_HEADWAY[m]),
    railed: 0,
    dayN: 0,
    daySums: [0, 0, 0, 0, 0],
    fe: FE_TARGET[m],
    short: false,
    rate: PLAN_RATE[m],
  }));
  // Counters at the start of the warm-up, as if the day had run to plan.
  const mins = t0 - dayStart(t0);
  const shiftMins = t0 - shiftStart(t0);
  pits.forEach((p, m) => {
    p.moved = (PLAN_RATE[m] / 60) * mins * (0.985 + r() * 0.03);
    p.shift = (PLAN_RATE[m] / 60) * shiftMins * (0.985 + r() * 0.03);
    p.railed = Math.floor(mins / TRAIN_HEADWAY[m]) * TRAIN_PAYLOAD;
    p.safety = Math.floor(r() * 3);
    const fleet = MINES[m].shovels.reduce((a, x) => a + x.trucks, 0);
    p.dayN = Math.max(1, Math.round((fleet * 0.93 * mins) / targetCycle(m)));
    p.daySums = TARGET_PARTS[m].map((v) => v * p.dayN * (1 + (r() - 0.5) * 0.04));
  });

  // Trains: spread along each mine's cycle, newest departure first.
  const trains: Train[] = [];
  const perMine = [12, 9, 6, 7];
  let n = 0;
  perMine.forEach((count, m) => {
    const loaded = (RAIL_KM[m] / TRAIN_LOADED_KMH) * 60;
    const empty = (RAIL_KM[m] / TRAIN_EMPTY_KMH) * 60;
    for (let k = 0; k < count; k++) {
      const e = (t0 - pits[m].lastDepart) + k * TRAIN_HEADWAY[m];
      const name = `T${String(++n).padStart(2, "0")}`;
      let tr: Train;
      if (e < loaded) tr = { name, mine: m, st: "loaded", km: (e / 60) * TRAIN_LOADED_KMH, timer: 0, held: false, why: "" };
      else if (e < loaded + TRAIN_UNLOAD_MIN) tr = { name, mine: m, st: "unload", km: RAIL_KM[m], timer: loaded + TRAIN_UNLOAD_MIN - e, held: false, why: "" };
      else if (e < loaded + TRAIN_UNLOAD_MIN + empty) tr = { name, mine: m, st: "empty", km: RAIL_KM[m] - ((e - loaded - TRAIN_UNLOAD_MIN) / 60) * TRAIN_EMPTY_KMH, timer: 0, held: false, why: "" };
      else tr = { name, mine: m, st: "wait", km: 0, timer: 0, held: false, why: "" };
      trains.push(tr);
    }
  });
  for (let k = 0; k < TRAINS_IN_SHOP; k++) trains.push({ name: `T${String(++n).padStart(2, "0")}`, mine: k % 4, st: "shop", km: 0, timer: 0, held: false, why: "" });

  const port: Port = {
    stock: SHIP_RATE.map((rate, g) => rate * PORT_START_DAYS[g]),
    ships: [1, 1, 1, 1],
    nominated: [],
  };

  let s: MineSim = {
    seed,
    t: t0,
    tick: 0,
    trucks,
    shovels,
    crush: CRUSHERS.map(() => 6500),
    pits,
    trains,
    port,
    lv: null,
    nextLv: t0 + 90 + Math.floor(r() * 120),
    nextFault: t0 + 200 + Math.floor(r() * 160),
    samples: [],
    frames: [],
    recent: [],
    alerts: [],
    flags: {},
    script: null,
    ended: null,
    seq: 0,
  };
  s = { ...s, port: { ...s.port, nominated: nominations(seed, s.t) } };
  // Run a day so every history has something in it.
  for (let k = 0; k < DAY; k++) s = minute(s);
  return { ...s, tick: 0 };
}

function nominations(seed: number, t: number): Port["nominated"] {
  const out: Port["nominated"] = [];
  const day0 = dayStart(t);
  for (let g = 0; g < MINES.length; g++) {
    const r = rng(seed * 31 + g * 977 + Math.floor(t / DAY));
    let eta = day0 + 120 + Math.floor(r() * 300);
    for (let k = 0; k < 6; k++) {
      const tonnes = 160_000 + Math.round(r() * 30) * 1000;
      out.push({ name: SHIP_NAMES[(g * 3 + k) % SHIP_NAMES.length], grade: g, eta, tonnes });
      eta += Math.round((tonnes / SHIP_RATE[g]) * DAY * (0.85 + r() * 0.3));
    }
  }
  return out;
}

/* Stepping ------------------------------------------------------------------------------------- */

/** One dashboard tick: one minute live, four during the scenario. */
export function step(prev: MineSim): MineSim {
  let s = prev;
  if (s.script) {
    s = scriptTick(s);
    if (!s.script) return { ...s, tick: s.tick + 1 };
    for (let k = 0; k < SCENARIO_DT; k++) s = minute(s);
    return { ...s, tick: s.tick + 1, script: s.script ? { ...s.script, tick: s.script.tick + 1 } : null };
  }
  return { ...minute(s), tick: s.tick + 1 };
}

function clone(p: MineSim): MineSim {
  return {
    ...p,
    trucks: p.trucks.map((x) => ({ ...x, cyc: x.cyc.slice() })),
    shovels: p.shovels.map((x) => ({ ...x, queue: x.queue.slice(), held: x.held.slice() })),
    crush: p.crush.slice(),
    pits: p.pits.map((x) => ({ ...x, daySums: x.daySums.slice() })),
    trains: p.trains.map((x) => ({ ...x })),
    port: { ...p.port, stock: p.port.stock.slice(), ships: p.port.ships.slice() },
    flags: { ...p.flags },
    script: p.script ? { ...p.script } : null,
  };
}

function alert(s: MineSim, a: Omit<MineAlert, "id" | "t">): void {
  s.seq += 1;
  s.alerts = [{ ...a, id: `a${s.seq}`, t: s.t }, ...s.alerts].slice(0, ALERTS);
}

interface Block {
  road: string;
  pos: number;
  loaded: boolean;
  mine: number;
}

/** Where a block sits on a route, in route distance, or null if the route does not pass it. */
function blockOn(route: Route, b: Block): number | null {
  for (const r of route.ranges) {
    if (r.id !== b.road) continue;
    const off = b.pos - r.local;
    if (off >= 0 && off <= r.to - r.from) return r.from + off;
  }
  return null;
}

function blocksOf(s: MineSim): Block[] {
  const out: Block[] = [];
  s.trucks.forEach((tr, i) => {
    if (tr.st !== "fault") return;
    const route = routeOf(i, tr.route);
    for (const r of route.ranges) {
      if (tr.d >= r.from && tr.d <= r.to) {
        out.push({ road: r.id, pos: r.local + (tr.d - r.from), loaded: tr.payload > 0, mine: TRUCKS[i].mine });
        break;
      }
    }
  });
  return out;
}

export function shovelBlocked(s: MineSim, shovel: number, route: 0 | 1 = s.shovels[shovel].route): boolean {
  const mine = SHOVELS[shovel].mine;
  const path = shovelRoute(shovel, route);
  return blocksOf(s).some((b) => b.mine === mine && b.loaded && (blockOn(path, b) ?? -1) > 0.5);
}

function minute(prev: MineSim): MineSim {
  const s = clone(prev);
  s.t += 1;
  const t = s.t;
  const r = rng((s.seed * 7919 + t * 104729) >>> 0);
  const m = ((t % DAY) + DAY) % DAY;

  if (m === 0) {
    s.pits.forEach((p) => {
      p.moved = 0;
      p.railed = 0;
      p.safety = 0;
      p.dayN = 0;
      p.daySums = [0, 0, 0, 0, 0];
    });
    s.port.nominated = nominations(s.seed, t);
  }
  if (m === 6 * 60 || m === 18 * 60) s.pits.forEach((p) => (p.shift = 0));

  if (s.script) scriptMinute(s, r);
  else randomEvents(s, r);

  moveTrucks(s, r);
  runShovels(s, r);
  sensors(s, r);
  runRail(s, r);
  runPort(s, r);
  record(s, r);
  watch(s);
  return s;
}

/* Random events in normal running ------------------------------------------------------------- */

function randomEvents(s: MineSim, r: () => number): void {
  const t = s.t;
  // A light vehicle strays into an autonomous zone now and then.
  if (s.lv && t >= s.lv.until) {
    alert(s, { status: "normal", title: `${MINES[s.lv.mine].name}: zone clear`, detail: `${s.lv.name} has left the autonomous zone. Trucks are moving again`, mine: s.lv.mine });
    s.lv = null;
  }
  if (!s.lv && t >= s.nextLv) {
    const mine = Math.floor(r() * MINES.length);
    const candidates = s.trucks.map((tr, i) => ({ tr, i })).filter(({ tr, i }) => TRUCKS[i].mine === mine && (tr.st === "haul" || tr.st === "ret"));
    const pick = candidates[Math.floor(r() * candidates.length)];
    if (pick) {
      const p = truckPoint(pick.i, pick.tr);
      const name = `LV-${String(10 + Math.floor(r() * 40))}`;
      s.lv = { mine, x: p.x + 3, y: p.y + 2, until: t + 5 + Math.floor(r() * 4), name };
      s.pits[mine].safety += 1;
      alert(s, { status: "critical", title: `${MINES[mine].name}: manned vehicle in autonomous zone`, detail: `${name} entered a haul road without clearance. Trucks within 450 m stopped`, mine });
    }
    s.nextLv = t + 150 + Math.floor(r() * 170);
  }
  // A truck fault on a haul road, cleared by a tow after half an hour or so.
  if (t >= s.nextFault) {
    const candidates = s.trucks.map((tr, i) => ({ tr, i })).filter(({ tr }) => tr.st === "haul" && tr.d > 6);
    const pick = candidates[Math.floor(r() * candidates.length)];
    if (pick) faultTruck(s, pick.i, 12 + Math.floor(r() * 9), r() < 0.5 ? "Hydraulic fault" : "Steering sensor fault");
    s.nextFault = t + 300 + Math.floor(r() * 240);
  }
  // Obstacle stops count as safety interactions but need no action.
  if (r() < 0.004) s.pits[Math.floor(r() * MINES.length)].safety += 1;
  // Trucks rotate through the workshop.
  const inShop = s.trucks.filter((x) => x.st === "maint").length;
  if (inShop < 7 && r() < 0.03) {
    const waiting = s.trucks.map((tr, i) => ({ tr, i })).filter(({ tr }) => tr.st === "queue");
    const pick = waiting[Math.floor(r() * waiting.length)];
    if (pick) toShop(s, pick.i, 150 + Math.floor(r() * 210));
  }
}

function faultTruck(s: MineSim, i: number, minutes: number, why: string): void {
  const tr = s.trucks[i];
  tr.st = "fault";
  tr.timer = minutes;
  tr.stop = 0;
  tr.why = why;
  if (why.startsWith("Engine")) tr.eng = 113;
  const ref = TRUCKS[i];
  const route = routeOf(i, tr.route);
  const onRamp = kindAt(route, tr.d) === "ramp";
  const road = route.ranges.find((x) => tr.d >= x.from && tr.d <= x.to)?.id ?? "";
  const where = road === "main" ? "the main ramp" : road === "south" ? "the south ramp" : onRamp ? "a ramp" : "a haul road";
  alert(s, {
    status: "critical",
    title: `${ref.name} fault on ${where}, ${MINES[ref.mine].name}`,
    detail: `${why}. The ${tr.payload > 0 ? "loaded" : "empty"} lane is blocked behind it`,
    mine: ref.mine,
    truck: i,
  });
}

function toShop(s: MineSim, i: number, minutes: number): void {
  const tr = s.trucks[i];
  const sh = s.shovels[TRUCKS[i].shovel];
  sh.queue = sh.queue.filter((x) => x !== i);
  sh.held = sh.held.filter((x) => x !== i);
  if (sh.loading === i) sh.loading = -1;
  tr.st = "maint";
  tr.timer = minutes;
  tr.stop = 0;
  tr.payload = 0;
  tr.issue = 0;
  tr.wear = 0;
}

/* Trucks --------------------------------------------------------------------------------------- */

function truckPoint(i: number, tr: Truck, rank = 0): { x: number; y: number } {
  const route = routeOf(i, tr.route);
  const lane = (p: ReturnType<typeof pointAt>, side: number) => ({ x: p.x - p.dy * side, y: p.y + p.dx * side });
  switch (tr.st) {
    case "haul":
    case "fault":
      return lane(pointAt(route.path, tr.d), tr.payload > 0 ? 0.9 : -0.9);
    case "ret":
      return lane(pointAt(route.path, tr.d), -0.9);
    case "dump":
      return lane(pointAt(route.path, route.path.len - 0.6), 1.8);
    case "load": {
      const p = pointAt(route.path, 0.2);
      return lane(p, 1.9);
    }
    case "held":
      return lane(pointAt(route.path, 2.2 + rank * GAP), 1);
    case "queue":
      return lane(pointAt(route.path, 2.2 + rank * GAP), -1);
    default:
      return { x: -100, y: -100 };
  }
}

function moveTrucks(s: MineSim, r: () => number): void {
  const dumped: { c: number; tonnes: number }[] = [];
  const moved = s.pits.map(() => 0);
  const blocks = blocksOf(s);
  // Trucks heading for each block line up behind it, nearest first.
  const stopAt = new Map<number, number>();
  blocks.forEach((b) => {
    const lane: { i: number; gap: number; at: number }[] = [];
    s.trucks.forEach((tr, i) => {
      if (TRUCKS[i].mine !== b.mine) return;
      const moving = b.loaded ? tr.st === "haul" : tr.st === "ret";
      if (!moving) return;
      const at = blockOn(routeOf(i, tr.route), b);
      if (at === null) return;
      const gap = b.loaded ? at - tr.d : tr.d - at;
      if (gap > 0.05) lane.push({ i, gap, at });
    });
    lane.sort((a, c) => a.gap - c.gap);
    lane.forEach((x, k) => {
      const stop = b.loaded ? x.at - GAP * (k + 1) : x.at + GAP * (k + 1);
      const old = stopAt.get(x.i);
      if (old === undefined || (b.loaded ? stop < old : stop > old)) stopAt.set(x.i, stop);
    });
  });

  s.trucks.forEach((tr, i) => {
    const ref = TRUCKS[i];
    const pit = s.pits[ref.mine];
    const rain = pit.rain ? RAIN_SPEED : 1;
    const route = routeOf(i, tr.route);
    const len = route.path.len;
    const lvStop =
      s.lv && s.lv.mine === ref.mine && (tr.st === "haul" || tr.st === "ret")
        ? (() => {
            const p = truckPoint(i, tr);
            return Math.hypot(p.x - s.lv!.x, p.y - s.lv!.y) < LV_RADIUS;
          })()
        : false;

    switch (tr.st) {
      case "haul": {
        tr.cyc[2] += 1;
        if (lvStop) {
          tr.stop = 2;
          break;
        }
        let d = tr.d;
        for (let h = 0; h < 2; h++) d += (SPEED.loaded[kindAt(route, d)] * rain) / 2;
        const limit = stopAt.get(i);
        if (limit !== undefined && d >= limit) {
          tr.d = Math.max(tr.d, limit);
          tr.stop = 1;
          break;
        }
        tr.stop = 0;
        if (d >= len) {
          tr.d = len;
          tr.st = "dump";
          tr.timer = 1 + r() * 0.5;
          const dest = MINES[ref.mine].shovels[SHOVELS[ref.shovel].local].dest;
          pit.moved += tr.payload;
          pit.shift += tr.payload;
          moved[ref.mine] += tr.payload;
          if (dest !== "D") {
            const c = crusherIndex(ref.mine, dest);
            pit.stock += tr.payload;
            pit.fe = pit.fe + (SHOVELS[ref.shovel].def.fe + gauss(r) * 0.25 - pit.fe) * 0.12;
            dumped.push({ c, tonnes: tr.payload });
          }
        } else tr.d = d;
        break;
      }
      case "dump":
        tr.cyc[3] += 1;
        tr.timer -= 1;
        if (tr.timer <= 0) {
          tr.st = "ret";
          tr.payload = 0;
          tr.route = s.shovels[ref.shovel].route;
          tr.d = routeOf(i, tr.route).path.len;
        }
        break;
      case "ret": {
        tr.cyc[4] += 1;
        if (lvStop) {
          tr.stop = 2;
          break;
        }
        let d = tr.d;
        for (let h = 0; h < 2; h++) d -= (SPEED.empty[kindAt(route, Math.max(0, d))] * rain) / 2;
        const limit = stopAt.get(i);
        if (limit !== undefined && d <= limit) {
          tr.d = Math.min(tr.d, limit);
          tr.stop = 1;
          break;
        }
        tr.stop = 0;
        if (d <= 0) {
          tr.d = 0;
          closeCycle(s, i);
          tr.st = "queue";
          s.shovels[ref.shovel].queue.push(i);
        } else tr.d = d;
        break;
      }
      case "queue":
      case "held":
        tr.cyc[0] += 1;
        break;
      case "load":
        tr.cyc[1] += 1;
        break;
      case "fault":
        tr.timer -= 1;
        if (tr.timer <= 0) {
          alert(s, { status: "normal", title: `${ref.name} towed clear, ${MINES[ref.mine].name}`, detail: "The road is open again. The truck is in the workshop", mine: ref.mine, truck: i });
          toShop(s, i, 120 + Math.floor(r() * 120));
        }
        break;
      case "maint":
        tr.timer -= 1;
        if (tr.timer <= 0) {
          tr.st = "queue";
          tr.d = 0;
          tr.route = s.shovels[ref.shovel].route;
          tr.cyc = [0, 0, 0, 0, 0];
          tr.eng = 89 + gauss(r);
          tr.tyre = 100 + gauss(r);
          tr.vib = 3 + r();
          s.shovels[ref.shovel].queue.push(i);
        }
        break;
    }
  });

  // Crusher feed rates, smoothed over about a quarter of an hour.
  const fed = CRUSHERS.map(() => 0);
  for (const x of dumped) fed[x.c] += x.tonnes;
  s.crush = s.crush.map((rate, c) => rate + (fed[c] * 60 - rate) * 0.045);
  s.pits.forEach((p, m) => (p.rate += (moved[m] * 60 - p.rate) / 30));
}

function closeCycle(s: MineSim, i: number): void {
  const tr = s.trucks[i];
  const ref = TRUCKS[i];
  const total = tr.cyc.reduce((a, b) => a + b, 0);
  // Only complete cycles count: a truck back from the workshop starts mid-way.
  if (tr.cyc[1] > 0 && tr.cyc[2] > 0 && tr.cyc[4] > 0 && total < 240) {
    const rec: CycleRec = { t: s.t, mine: ref.mine, shovel: ref.shovel, truck: i, parts: tr.cyc.slice(), payload: tr.trip };
    s.recent = append(s.recent, rec, RECENT_CYCLES);
    const pit = s.pits[ref.mine];
    pit.dayN += 1;
    pit.daySums = pit.daySums.map((v, k) => v + tr.cyc[k]);
    tr.last = [{ t: s.t, total, payload: rec.payload }, ...tr.last].slice(0, 6);
  }
  tr.cyc = [0, 0, 0, 0, 0];
}

/* Shovels -------------------------------------------------------------------------------------- */

function runShovels(s: MineSim, r: () => number): void {
  s.shovels.forEach((sh, si) => {
    const ref = SHOVELS[si];
    const rain = s.pits[ref.mine].rain;
    let busy = 0;
    let loaded = 0;
    if (sh.loading >= 0) {
      busy = 1;
      sh.timer -= 1;
      if (sh.timer <= 0) {
        const i = sh.loading;
        const tr = s.trucks[i];
        const fill = r();
        tr.payload = NOMINAL_PAYLOAD - 2 + gauss(r) * (rain ? 9 : 6.5) + (fill < 0.04 ? -26 : fill > 0.985 ? 27 : 0);
        tr.trip = tr.payload;
        loaded = tr.payload;
        sh.loading = -1;
        if (shovelBlocked(s, si)) {
          tr.st = "held";
          sh.held.push(i);
        } else {
          tr.st = "haul";
          tr.route = sh.route;
          tr.d = 0;
        }
      }
    }
    // Held trucks leave one a minute once the road is open.
    if (sh.held.length && !shovelBlocked(s, si)) {
      const i = sh.held.shift()!;
      const tr = s.trucks[i];
      tr.st = "haul";
      tr.route = sh.route;
      tr.d = 0;
    }
    if (sh.loading < 0 && sh.queue.length) {
      const i = sh.queue.shift()!;
      sh.loading = i;
      sh.timer = (NOMINAL_PAYLOAD / DIG_RATE) * (rain ? 1.12 : 1) * (0.9 + r() * 0.25);
      s.trucks[i].st = "load";
      busy = 1;
    }
    sh.util += (busy - sh.util) / 60;
    sh.rate += (loaded * 60 - sh.rate) / 30;
    sh.tonnes += loaded;
  });
}

/* Sensors -------------------------------------------------------------------------------------- */

function sensors(s: MineSim, r: () => number): void {
  const sample = s.t % SENSOR_EVERY === 0;
  s.trucks.forEach((tr, i) => {
    if (tr.st === "maint") return;
    const loadedClimb = tr.st === "haul" && kindAt(routeOf(i, tr.route), tr.d) === "ramp" && tr.stop === 0;
    const rain = s.pits[TRUCKS[i].mine].rain;
    if (tr.issue === 0 && r() < 0.00012) {
      tr.issue = (1 + Math.floor(r() * 3)) as 1 | 2 | 3;
      tr.wear = 0;
    }
    if (tr.issue) tr.wear = Math.min(1.4, tr.wear + 0.004 + r() * 0.004);
    const engTarget = 89 + (loadedClimb ? 5 : 0) - (rain ? 2 : 0) + (tr.issue === 1 ? tr.wear * 18 : 0);
    if (tr.st !== "fault") tr.eng += (engTarget - tr.eng) * 0.15 + gauss(r) * 0.4;
    const tyreTarget = 100 - (tr.issue === 2 ? tr.wear * 16 : 0);
    tr.tyre += (tyreTarget - tr.tyre) * 0.1 + gauss(r) * 0.3;
    const vibTarget = 3.2 + (tr.st === "haul" || tr.st === "ret" ? 0.8 : 0) + (tr.issue === 3 ? tr.wear * 6.5 : 0);
    tr.vib = Math.max(0.6, tr.vib + (vibTarget - tr.vib) * 0.2 + gauss(r) * 0.15);
    if (sample) tr.sens = append(tr.sens, { t: s.t, e: tr.eng, p: tr.tyre, v: tr.vib }, SENSOR_KEEP);
    // Badly worn trucks go to the workshop when they next reach their shovel.
    if (tr.wear > 0.95 && tr.st === "queue") toShop(s, i, 120 + Math.floor(r() * 90));
  });
}

/* Rail ----------------------------------------------------------------------------------------- */

function runRail(s: MineSim, r: () => number): void {
  void r;
  const t = s.t;
  s.pits.forEach((p) => (p.short = false));
  s.trains.forEach((tr) => {
    const pit = s.pits[tr.mine];
    switch (tr.st) {
      case "wait": {
        const due = t - pit.lastDepart >= TRAIN_HEADWAY[tr.mine] - TRAIN_LOAD_MIN;
        const loading = s.trains.some((x) => x !== tr && x.mine === tr.mine && x.st === "load");
        if (due && !loading && !tr.held) {
          const first = s.trains.find((x) => x.mine === tr.mine && x.st === "wait" && !x.held);
          if (first !== tr) break;
          if (pit.stock >= TRAIN_PAYLOAD) {
            pit.stock -= TRAIN_PAYLOAD;
            tr.st = "load";
            tr.timer = TRAIN_LOAD_MIN;
          } else pit.short = true;
        }
        break;
      }
      case "load":
        if (tr.held) break;
        tr.timer -= 1;
        if (tr.timer <= 0) {
          tr.st = "loaded";
          tr.km = 0;
          pit.lastDepart = t;
          pit.railed += TRAIN_PAYLOAD;
        }
        break;
      case "loaded":
        if (tr.held) break;
        tr.km += TRAIN_LOADED_KMH / 60;
        if (tr.km >= RAIL_KM[tr.mine]) {
          tr.km = RAIL_KM[tr.mine];
          tr.st = "unload";
          tr.timer = TRAIN_UNLOAD_MIN;
        }
        break;
      case "unload":
        tr.timer -= 1;
        s.port.stock[tr.mine] = Math.min(PORT_CAPACITY[tr.mine], s.port.stock[tr.mine] + TRAIN_PAYLOAD / TRAIN_UNLOAD_MIN);
        if (tr.timer <= 0) tr.st = "empty";
        break;
      case "empty":
        tr.km -= TRAIN_EMPTY_KMH / 60;
        if (tr.km <= 0) {
          tr.km = 0;
          tr.st = "wait";
        }
        break;
      case "shop":
        break;
    }
  });
  // Waiting trains with nothing to load are held at the load-out.
  s.pits.forEach((p, m) => {
    const key = `short${m}`;
    if (p.short && !s.flags[key]) alert(s, { status: "watch", title: `${MINES[m].name} load-out short of ore`, detail: `The next train waits for ${Math.round((TRAIN_PAYLOAD - p.stock) / 1000)} kt more crushed ore`, mine: m });
    s.flags[key] = p.short;
  });
}

/* Port ----------------------------------------------------------------------------------------- */

function runPort(s: MineSim, r: () => number): void {
  s.port.stock = s.port.stock.map((stock, g) => {
    const days = stock / SHIP_RATE[g];
    const out = (SHIP_RATE[g] / DAY) * shipPace(g, s.port.ships[g], days) * (0.92 + r() * 0.16);
    return Math.max(0, stock - out);
  });
}

/** A shiploader runs at 10 kt an hour. One ship at berth loads at the grade's daily average, nudged to keep stock near four days. */
const SHIPLOADER = 10_000;
function shipPace(g: number, ships: number, days: number): number {
  return ships > 1 ? (ships * SHIPLOADER * 24) / SHIP_RATE[g] : days > 5 ? 1.08 : days < 3.4 ? 0.92 : 1;
}

/* Script --------------------------------------------------------------------------------------- */

const SCENARIO_MINE = 1;
const SCENARIO_SHOVEL = SHOVELS.findIndex((x) => x.mine === SCENARIO_MINE && x.def.deep);
const FAULT_TICK = 8;
const REROUTE_TICK = 22;
const HOLD_TICK = 24;
/** The tick where Kite Fines would cross three days if no train were held. */
const CROSS_TICK = 30;

export const SCENARIO_BEATS = [
  { tick: 0, text: "Rain over Red Kite" },
  { tick: FAULT_TICK, text: "Truck fault on the main ramp" },
  { tick: REROUTE_TICK, text: "Supervisor reroutes" },
  { tick: HOLD_TICK, text: "Train held" },
  { tick: SCENARIO_TICKS, text: "Back to normal" },
];

export function startScenario(prev: MineSim): MineSim {
  const s = clone(prev);
  const k = SCENARIO_MINE;
  // Clear what is going on so the story runs on its own.
  s.trucks.forEach((tr, i) => {
    if (tr.st === "fault") toShop(s, i, 90);
  });
  s.lv = null;
  s.pits[k].rain = true;
  // Two ships are loading Kite Fines, faster than trains can refill the stockpile, so it only falls.
  // Its level is set so that, with the trains already on their way, it would cross three days
  // shortly after the train is held. Holding the train only brings that forward.
  s.port.ships[k] = 2;
  const cross = CROSS_TICK * SCENARIO_DT;
  const unload = TRAIN_PAYLOAD / TRAIN_UNLOAD_MIN;
  let inflow = 0;
  s.trains.forEach((tr) => {
    if (tr.mine !== k) return;
    if (tr.st === "unload") inflow += unload * Math.min(tr.timer, cross);
    if (tr.st === "loaded") {
      const arrive = ((RAIL_KM[k] - tr.km) / TRAIN_LOADED_KMH) * 60;
      inflow += unload * Math.max(0, Math.min(TRAIN_UNLOAD_MIN, cross - arrive));
    }
  });
  const outflow = (SHIP_RATE[k] / DAY) * shipPace(k, 2, 0) * cross;
  s.port.stock[k] = SHIP_RATE[k] * DAYS_WATCH + outflow - inflow;
  s.script = { tick: 0, fault: null, train: null, rerouted: false };
  s.ended = null;
  alert(s, { status: "watch", title: "Rain over Red Kite pit", detail: "Autonomous trucks drop to restricted speed, 60% of normal", mine: k });
  return s;
}

export function stopScenario(prev: MineSim): MineSim {
  if (!prev.script) return prev;
  const s = clone(prev);
  endScenario(s);
  return s;
}

function endScenario(s: MineSim): void {
  const k = SCENARIO_MINE;
  s.pits[k].rain = false;
  s.port.ships[k] = 1;
  const f = s.script?.fault;
  if (f !== null && f !== undefined && s.trucks[f].st === "fault") {
    alert(s, { status: "normal", title: `${TRUCKS[f].name} towed clear, Red Kite`, detail: "The main ramp is open again", mine: k, truck: f });
    toShop(s, f, 150);
  }
  if (s.shovels[SCENARIO_SHOVEL].route !== 0) s.shovels[SCENARIO_SHOVEL].route = 0;
  s.trains.forEach((tr) => {
    if (tr.held) {
      tr.held = false;
      tr.why = "";
    }
  });
  alert(s, { status: "normal", title: "Rain has cleared, back to normal running", detail: "Red Kite trucks are back at full speed on the main ramp", mine: k });
  s.script = null;
  s.ended = s.t;
  // Random events were held back during the scenario: give the screen a quiet spell after it.
  s.nextLv = Math.max(s.nextLv, s.t + 90);
  s.nextFault = Math.max(s.nextFault, s.t + 150);
}

/** Things that happen at the start of a scenario tick. */
function scriptTick(prev: MineSim): MineSim {
  const sc = prev.script!;
  if (sc.tick >= SCENARIO_TICKS) {
    const s = clone(prev);
    endScenario(s);
    return s;
  }
  if (sc.tick === REROUTE_TICK && !sc.rerouted) return reroute(prev, SCENARIO_SHOVEL, "Supervisor");
  if (sc.tick === HOLD_TICK && sc.train === null) {
    const s = clone(prev);
    const k = SCENARIO_MINE;
    const loaded = s.trains.map((tr, i) => ({ tr, i })).filter(({ tr }) => tr.mine === k && tr.st === "loaded");
    const pick = loaded.sort((a, b) => b.tr.km - a.tr.km)[0] ?? s.trains.map((tr, i) => ({ tr, i })).find(({ tr }) => tr.mine === k && (tr.st === "load" || tr.st === "wait"));
    if (pick) {
      const tr = s.trains[pick.i];
      tr.held = true;
      tr.why = tr.st === "loaded" ? "Track inspection after the storm" : "Load-out short of ore";
      s.script!.train = pick.i;
      const where = tr.st === "loaded" ? `${Math.round(RAIL_KM[k] - tr.km)} km from Port Ardena` : "at the Red Kite load-out";
      alert(s, { status: "watch", title: `Train ${tr.name} held ${where}`, detail: `${tr.why}. Kite Fines due at port is delayed`, mine: k });
    }
    return s;
  }
  return prev;
}

function scriptMinute(s: MineSim, r: () => number): void {
  void r;
  const sc = s.script!;
  if (sc.tick >= FAULT_TICK && sc.fault === null) {
    // The fault lands on a loaded Red Kite S1 truck low on the main ramp.
    const g = PITS[SCENARIO_MINE].shovels[SHOVELS[SCENARIO_SHOVEL].local];
    const range = g.routes[0].ranges.find((x) => x.id === "main")!;
    const ramp = PITS[SCENARIO_MINE].ramp;
    const lo = range.from + ramp.cum[LOW_RAMP[0]];
    const hi = range.from + ramp.cum[LOW_RAMP[1]];
    const pick = s.trucks.findIndex((tr, i) => TRUCKS[i].shovel === SCENARIO_SHOVEL && tr.st === "haul" && tr.route === 0 && tr.d >= lo && tr.d <= hi);
    if (pick >= 0) {
      faultTruck(s, pick, 999, "Engine overheat, stopped");
      sc.fault = pick;
    }
  }
}

/** Sends a floor shovel's trucks up the other ramp, or back. */
export function reroute(prev: MineSim, shovel: number, who = "Supervisor"): MineSim {
  const g = PITS[SHOVELS[shovel].mine].shovels[SHOVELS[shovel].local];
  if (!g.routes[1]) return prev;
  const s = clone(prev);
  const sh = s.shovels[shovel];
  sh.route = sh.route === 0 ? 1 : 0;
  const ref = SHOVELS[shovel];
  if (s.script && shovel === SCENARIO_SHOVEL) s.script.rerouted = true;
  alert(s, {
    status: "normal",
    title: `${who} rerouted ${ref.name} via the ${sh.route === 1 ? "south" : "main"} ramp`,
    detail: sh.route === 1 ? `Loaded trucks leave by the south ramp. About ${Math.round((g.routes[1]!.path.len - g.routes[0].path.len) * 0.05 * 10) / 10} km longer each way` : "Trucks are back on the main ramp",
    mine: ref.mine,
    shovel,
  });
  return s;
}

/* Recording ------------------------------------------------------------------------------------ */

function record(s: MineSim, r: () => number): void {
  const t = s.t;
  const nm = MINES.length;
  const op = Array(nm).fill(0);
  const fleet = MINES.map(() => [0, 0, 0, 0]);
  s.trucks.forEach((tr, i) => {
    const m = TRUCKS[i].mine;
    if (tr.st !== "maint" && tr.st !== "fault") op[m] += 1;
    const k = tr.st === "maint" ? 3 : tr.st === "fault" || tr.stop > 0 ? 2 : tr.st === "queue" || tr.st === "held" ? 1 : 0;
    fleet[m][k] += 1;
  });
  const cycSum = Array(nm).fill(0);
  const cycN = Array(nm).fill(0);
  for (let k = s.recent.length - 1; k >= 0; k--) {
    const c = s.recent[k];
    if (c.t < t - 60) break;
    cycSum[c.mine] += c.parts.reduce((a, b) => a + b, 0);
    cycN[c.mine] += 1;
  }
  const last = s.samples[s.samples.length - 1];
  const util = MINES.map((_, m) => {
    const list = s.shovels.filter((_, si) => SHOVELS[si].mine === m);
    return (list.reduce((a, x) => a + x.util, 0) / list.length) * 100;
  });
  const sample: Sample = {
    t,
    moved: s.pits.map((p) => p.moved),
    shift: s.pits.map((p) => p.shift),
    op,
    fleet,
    cycle: cycSum.map((v, m) => (cycN[m] ? v / cycN[m] : (last?.cycle[m] ?? targetCycle(m)))),
    util,
    crush: s.crush.slice(),
    // Assays scatter a little around the blend.
    fe: s.pits.map((p) => p.fe + gauss(r) * 0.1),
    transit: MINES.map((_, m) => s.trains.filter((x) => x.mine === m && (x.st === "loaded" || x.st === "empty")).length),
    held: MINES.map((_, m) => s.trains.filter((x) => x.mine === m && x.held).length),
    railed: s.pits.map((p) => p.railed),
    days: s.port.stock.map((v, g) => v / SHIP_RATE[g]),
    stock: s.port.stock.slice(),
    safety: s.pits.map((p) => p.safety),
    queue: s.shovels.map((x) => x.queue.length + x.held.length),
    rate: s.shovels.map((x) => x.rate),
  };
  s.samples = append(s.samples, sample, HISTORY);

  const pos = new Float32Array(TRUCKS.length * 4);
  s.trucks.forEach((tr, i) => {
    const rank = tr.st === "queue" ? s.shovels[TRUCKS[i].shovel].queue.indexOf(i) : tr.st === "held" ? s.shovels[TRUCKS[i].shovel].held.indexOf(i) : 0;
    const p = truckPoint(i, tr, Math.max(0, rank));
    pos[i * 4] = p.x;
    pos[i * 4 + 1] = p.y;
    pos[i * 4 + 2] = mapStateIndex(tr);
    pos[i * 4 + 3] = tr.payload;
  });
  s.frames = append(s.frames, { t, pos, lv: s.lv ? { ...s.lv } : null, routes: s.shovels.map((x) => x.route) }, FRAMES);
}

export function mapStateIndex(tr: Truck): number {
  if (tr.st === "maint") return -1;
  if (tr.st === "fault") return MAP_STATES.indexOf("fault");
  if (tr.stop > 0) return MAP_STATES.indexOf("stopped");
  switch (tr.st) {
    case "haul":
      return MAP_STATES.indexOf("loaded");
    case "ret":
      return MAP_STATES.indexOf("empty");
    case "queue":
    case "held":
      return MAP_STATES.indexOf("queue");
    case "load":
      return MAP_STATES.indexOf("load");
    case "dump":
      return MAP_STATES.indexOf("dump");
  }
  return -1;
}

/* Alert rules ---------------------------------------------------------------------------------- */

function watch(s: MineSim): void {
  const t = s.t;
  s.shovels.forEach((sh, si) => {
    const q = sh.queue.length + sh.held.length;
    const key = `q${si}`;
    const ref = SHOVELS[si];
    if (q > QUEUE_WATCH && !s.flags[key]) {
      s.flags[key] = true;
      alert(s, { status: "watch", title: `${ref.name} queue at ${q} trucks, ${MINES[ref.mine].name}`, detail: sh.held.length ? `${sh.held.length} loaded trucks cannot leave the shovel` : "More trucks are waiting than the shovel can load", mine: ref.mine, shovel: si });
    } else if (q <= 2 && s.flags[key]) s.flags[key] = false;
  });
  s.port.stock.forEach((stock, g) => {
    const days = stock / SHIP_RATE[g];
    const key = `p${g}`;
    if (days < DAYS_WATCH && !s.flags[key]) {
      s.flags[key] = true;
      alert(s, { status: "watch", title: `${MINES[g].grade} below ${DAYS_WATCH} days at port`, detail: `${fmtDays(days)} days of shipping left at ${PORT_NAME[g]}`, mine: g });
    } else if (days > DAYS_WATCH + 0.15 && s.flags[key]) s.flags[key] = false;
  });
  s.pits.forEach((p, m) => {
    const key = `fe${m}`;
    const off = Math.abs(p.fe - FE_TARGET[m]) > FE_BAND;
    if (off && !s.flags[key] && t % 5 === 0) {
      s.flags[key] = true;
      alert(s, { status: "watch", title: `${MINES[m].name} ore grade out of band`, detail: `Blend at ${p.fe.toFixed(2)}% Fe against ${FE_TARGET[m].toFixed(1)}% target`, mine: m });
    } else if (!off && Math.abs(p.fe - FE_TARGET[m]) < FE_BAND * 0.6) s.flags[key] = false;
  });
  // Falling behind: the pit's hourly rate under 80% of plan, checked every 5 minutes.
  if (t % 5 === 0) {
    s.pits.forEach((p, m) => {
      const key = `plan${m}`;
      const ratio = p.rate / PLAN_RATE[m];
      if (ratio < BEHIND && !s.flags[key]) {
        s.flags[key] = true;
        const short = planShift(m, t) - p.shift;
        alert(s, {
          status: "watch",
          title: `${MINES[m].name} falling behind plan`,
          detail: `Moving ${(Math.round(p.rate / 100) * 100).toLocaleString("en-US")} t/h against ${PLAN_RATE[m].toLocaleString("en-US")} planned. ${short > 1000 ? `The shift is ${Math.round(short / 1000)} kt behind` : "The shift total is still on plan"}`,
          mine: m,
        });
      } else if (ratio > 0.92 && s.flags[key]) s.flags[key] = false;
    });
  }
}

const PORT_NAME = MINES.map((m) => (m.port === 0 ? "Port Ardena" : "Cape Wren"));

/* Reading the state ---------------------------------------------------------------------------- */

export function planMoved(mine: number, t: number): number {
  return (PLAN_RATE[mine] / 60) * (t - dayStart(t));
}

function planShift(mine: number, t: number): number {
  return (PLAN_RATE[mine] / 60) * (t - shiftStart(t));
}

export function planRailed(mine: number, t: number): number {
  return ((t - dayStart(t)) / TRAIN_HEADWAY[mine]) * TRAIN_PAYLOAD;
}

export interface Condition {
  status: Status;
  text: string;
  mine: number;
}

/** What needs attention right now, worst first. */
export function conditions(s: MineSim, mine: number | null): Condition[] {
  const out: Condition[] = [];
  const inMine = (m: number) => mine === null || mine === m;
  s.trucks.forEach((tr, i) => {
    if (tr.st === "fault" && inMine(TRUCKS[i].mine)) out.push({ status: "critical", text: `${TRUCKS[i].name} in fault, route blocked`, mine: TRUCKS[i].mine });
  });
  if (s.lv && inMine(s.lv.mine)) out.push({ status: "critical", text: `Manned vehicle in autonomous zone at ${MINES[s.lv.mine].name}`, mine: s.lv.mine });
  s.pits.forEach((p, m) => {
    if (p.rain && inMine(m)) out.push({ status: "watch", text: `Rain at ${MINES[m].name}, restricted speed`, mine: m });
  });
  s.shovels.forEach((sh, si) => {
    const q = sh.queue.length + sh.held.length;
    if (q > QUEUE_WATCH && inMine(SHOVELS[si].mine)) out.push({ status: "watch", text: `${SHOVELS[si].name} queue at ${q} trucks`, mine: SHOVELS[si].mine });
  });
  s.trains.forEach((tr) => {
    if (tr.held && inMine(tr.mine)) out.push({ status: "watch", text: `Train ${tr.name} held`, mine: tr.mine });
  });
  s.port.stock.forEach((stock, g) => {
    if (stock / SHIP_RATE[g] < DAYS_WATCH && inMine(g)) out.push({ status: "watch", text: `${MINES[g].grade} under ${DAYS_WATCH} days at port`, mine: g });
  });
  s.pits.forEach((p, m) => {
    if (!inMine(m)) return;
    if (p.rate < PLAN_RATE[m] * BEHIND) out.push({ status: "watch", text: `${MINES[m].name} ${Math.round((1 - p.rate / PLAN_RATE[m]) * 100)}% under plan rate`, mine: m });
  });
  return out.sort((a, b) => (a.status === b.status ? 0 : a.status === "critical" ? -1 : 1));
}

export function scenarioProgress(s: MineSim): number {
  return s.script ? Math.min(1, s.script.tick / SCENARIO_TICKS) : 0;
}

