/**
 * The live model behind the airline operations control dashboard. Every one of the
 * ~4,000 daily flights is simulated minute by minute: own delays, delays carried by
 * the aircraft from leg to leg, ground delay programmes when a hub loses arrival
 * rate, diversions, unserviceable aircraft, crew duty limits and missed connections.
 *
 * Outside the scenario the hub figures are real: each minute adds that minute of BTS
 * flights at the eight hubs on 22 June 2025, and the airline's own delays follow each
 * hub's real share of late departures. The airline itself stays simulated.
 *
 * The state is immutable from React's point of view: `advance` copies the arrays it
 * changes once and then works on the copy. Randomness comes from hashes of the day
 * and flight, so re-running from an earlier state gives the same history. Replay uses that.
 */
import {
  AIRPORTS,
  baseRate,
  DAY,
  dutyLimit,
  FLEETS,
  flightName,
  h01,
  HUB_CODES,
  HUB_COUNT,
  HUBS,
  LEGS,
  MCT,
  NET,
  OPS_START,
  TAIL_COUNT,
} from "@/components/dashboards/AirlineOcc.net";
import { lateShare, REAL_DAY, realAt, type RealMetric } from "@/components/dashboards/AirlineOcc.real";

export const TICK_MS = 1000;
export const SCENARIO_TICK_MS = 250;
export const SCENARIO_SECONDS = 90;
/** The hub the winter storm hits in the scenario: Chicago. */
const STORM_HUB = 1;
/** Live starts in the late afternoon of the real day, as the evening peak builds. */
const LIVE_START = 16 * 60 + 40;
const SCENARIO_START = 10 * 60 + 30;

/* Leg status */
const SCHED = 0;
export const OUT = 1;
export const IN = 2;
export const CNX = 3;
export const DIV = 4;

/* Leg flags */
const F_ASSIGNED = 1;
export const F_SWAP = 2;
const F_MEAL = 4;
const F_RESERVE = 8;
const F_DEICE = 16;
export const F_AUTO = 32;

export const CAUSES = ["Weather", "ATC", "Technical", "Crew", "Ground handling", "Late aircraft"] as const;
const C_WX = 1;
const C_ATC = 2;
const C_TECH = 3;
const C_CREW = 4;
const C_GROUND = 5;

/* Bucket metrics: one row per hub plus a network row, ten minutes each. */
export const M_DEP = 0;
/** Departures that left less than 15 minutes late. */
export const M_D0 = 1;
export const M_ARR = 2;
export const M_A14 = 3;
export const M_CNX = 4;
export const M_DIV = 5;
export const M_REB = 6;
export const M_HOTEL = 7;
export const M_MEAL = 8;
export const M_CAUSE = 9;
const M_DELAY = 15;
export const M_CAP = 16;
export const METRICS = 17;
export const NETWORK = HUB_COUNT;
const ROWS = HUB_COUNT + 1;
const BUCKET = 10;
const KEEP_BUCKETS = 2 * 144 + 6;

const MIN_TURN_NARROW = 35;
const MIN_TURN_WIDE = 75;
const SERIES_EVERY = 5;
const SERIES_KEEP = 300;

export type Level = "normal" | "watch" | "critical";

interface LogEntry {
  id: string;
  t: number;
  level: Level;
  title: string;
  detail: string;
  hub: number | null;
  ref?: LegRef;
}

export interface LegRef {
  d: number;
  leg: number;
}

export interface Day {
  d: number;
  dep: Int16Array;
  arr: Int16Array;
  st: Uint8Array;
  fl: Uint8Array;
  own: Int16Array;
  cause: Uint8Array;
  gdp: Int16Array;
  hold: Int16Array;
  wx: Int16Array;
  crew: Int16Array;
  tail: Uint16Array;
  chains: Int32Array[] | null;
  report: Int16Array;
  reserves: Uint16Array;
  act: number;
  open: number;
}

interface Scenario {
  hub: number;
  start: number;
  stop: number | null;
  done: boolean;
  cancelled: boolean;
}

export type Action = { t: number; kind: "swap"; d: number; leg: number; to: number } | { t: number; kind: "stop" };

/** Point-in-time readings every five minutes, one value per hub plus the network. */
interface Series {
  t: number[];
  risk: Float32Array[];
  crew: Float32Array[];
  oos: Float32Array[];
}

export interface Sim {
  t: number;
  origin: number;
  days: Day[];
  cap: Float32Array;
  wxUntil: Int32Array;
  wxKind: Uint8Array;
  aog: Int32Array;
  aogAt: Int16Array;
  buckets: Float32Array[];
  b0: number;
  series: Series;
  hubAlert: Uint8Array;
  /** Hubs with a ground delay programme running. */
  gdpOn: Uint8Array;
  log: LogEntry[];
  actions: Action[];
  scenario: Scenario | null;
  /** Bumped when flights move between aircraft, so views that depend on rows rebuild. */
  rev: number;
  /** True when the hub figures come from the real day. The scenario is simulated throughout. */
  real: boolean;
}

/* ---------- Time ---------- */

export const dayOf = (t: number) => Math.floor((t - OPS_START) / DAY);
export const dayStart = (d: number) => d * DAY + OPS_START;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function clock(t: number): string {
  const m = ((Math.round(t) % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** The calendar date of a minute. Day 0 is the real day, Sunday 22 June 2025. */
export function dateLabel(t: number): string {
  const d = Math.floor(t / DAY);
  return `${WEEKDAYS[((d % 7) + 7) % 7]} ${REAL_DAY.day + d} ${REAL_DAY.month}`;
}

export function span(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}

/* ---------- Leg helpers ---------- */

const isWide = (tail: number) => FLEETS[NET.tails[tail].fleet].wide;
const minTurn = (tail: number) => (isWide(tail) ? MIN_TURN_WIDE : MIN_TURN_NARROW);
/** Minutes gained or lost in the air against the schedule, fixed per flight and day. */
const enroute = (d: number, leg: number) => Math.round(-5 + (h01(d, leg, 7) - 0.5) * 14);

const schedDep = (day: Day, leg: number) => day.d * DAY + NET.dep[leg];
const schedArr = (day: Day, leg: number) => day.d * DAY + NET.arr[leg];
export const estDep = (day: Day, leg: number) => day.d * DAY + NET.dep[leg] + day.dep[leg];
export const estArr = (day: Day, leg: number) => day.d * DAY + NET.arr[leg] + day.arr[leg];

export function chainOf(day: Day, tail: number): Int32Array {
  return day.chains?.[tail] ?? NET.chains[tail];
}

export function findDay(s: Sim, d: number): Day | null {
  for (const day of s.days) if (day.d === d) return day;
  return null;
}

export const currentDay = (s: Sim) => s.days[s.days.length - 1];

/* ---------- Creation ---------- */

function newDay(d: number): Day {
  const n = LEGS;
  const day: Day = {
    d,
    dep: new Int16Array(n),
    arr: new Int16Array(n),
    st: new Uint8Array(n),
    fl: new Uint8Array(n),
    own: new Int16Array(n),
    cause: new Uint8Array(n),
    gdp: new Int16Array(n),
    hold: new Int16Array(n),
    wx: new Int16Array(n),
    crew: new Int16Array(n),
    tail: Uint16Array.from(NET.tail),
    chains: null,
    report: Int16Array.from(NET.duties.map((x) => x.report)),
    reserves: new Uint16Array(HUB_COUNT),
    act: 0,
    open: n,
  };
  for (let i = 0; i < n; i++) day.arr[i] = enroute(d, i);
  return day;
}

function emptySeries(): Series {
  return { t: [], risk: [], crew: [], oos: [] };
}

function bare(t: number, real: boolean): Sim {
  return {
    t,
    origin: t,
    days: [newDay(dayOf(t))],
    cap: new Float32Array(HUB_COUNT).fill(1),
    wxUntil: new Int32Array(HUB_COUNT),
    wxKind: new Uint8Array(HUB_COUNT),
    aog: new Int32Array(TAIL_COUNT),
    aogAt: new Int16Array(TAIL_COUNT),
    buckets: [],
    b0: Math.floor(t / BUCKET),
    series: emptySeries(),
    hubAlert: new Uint8Array(HUB_COUNT),
    gdpOn: new Uint8Array(HUB_COUNT),
    log: [],
    actions: [],
    scenario: null,
    rev: 0,
    real,
  };
}

/** A fresh run plus hourly checkpoints of the history it simulated, for replay. */
export function boot(scenario: boolean): { sim: Sim; checkpoints: Sim[] } {
  let s = bare(OPS_START, !scenario);
  if (scenario) s.scenario = { hub: STORM_HUB, start: SCENARIO_START, stop: null, done: false, cancelled: false };
  const end = scenario ? SCENARIO_START : LIVE_START;
  const checkpoints: Sim[] = [s];
  while (s.t < end) {
    s = advanceTo(s, Math.min(end, (Math.floor(s.t / 60) + 1) * 60));
    checkpoints.push(s);
  }
  return { sim: s, checkpoints };
}

/** Where the scenario clock should be after `elapsed` real seconds: the storm day slowly, the night fast. */
export function scenarioTarget(elapsed: number): number {
  const e = Math.max(0, Math.min(SCENARIO_SECONDS, elapsed));
  const split = 62;
  if (e <= split) return SCENARIO_START + Math.round((e * (19 * 60 - SCENARIO_START)) / split);
  return 19 * 60 + Math.round(((e - split) * (DAY + 7 * 60 - 19 * 60)) / (SCENARIO_SECONDS - split));
}

/* ---------- Copy on write ---------- */

function cloneDay(day: Day): Day {
  return {
    ...day,
    dep: day.dep.slice(),
    arr: day.arr.slice(),
    st: day.st.slice(),
    fl: day.fl.slice(),
    own: day.own.slice(),
    cause: day.cause.slice(),
    gdp: day.gdp.slice(),
    hold: day.hold.slice(),
    wx: day.wx.slice(),
    crew: day.crew.slice(),
    tail: day.tail.slice(),
    chains: day.chains ? day.chains.slice() : null,
    report: day.report.slice(),
    reserves: day.reserves.slice(),
  };
}

function clone(s: Sim): Sim {
  const buckets = s.buckets.slice();
  if (buckets.length) buckets[buckets.length - 1] = buckets[buckets.length - 1].slice();
  return {
    ...s,
    days: s.days.map((d) => (d.open > 0 || d === s.days[s.days.length - 1] ? cloneDay(d) : d)),
    cap: s.cap.slice(),
    wxUntil: s.wxUntil.slice(),
    wxKind: s.wxKind.slice(),
    aog: s.aog.slice(),
    aogAt: s.aogAt.slice(),
    buckets,
    hubAlert: s.hubAlert.slice(),
    gdpOn: s.gdpOn.slice(),
    log: s.log.slice(),
    actions: s.actions.slice(),
    scenario: s.scenario ? { ...s.scenario } : null,
    series: s.series,
  };
}

/* ---------- Buckets ---------- */

function bucketFor(w: Sim, t: number): Float32Array {
  const b = Math.floor(t / BUCKET);
  while (w.b0 + w.buckets.length <= b) w.buckets.push(new Float32Array(ROWS * METRICS));
  if (w.buckets.length > KEEP_BUCKETS) {
    const drop = w.buckets.length - KEEP_BUCKETS;
    w.buckets = w.buckets.slice(drop);
    w.b0 += drop;
  }
  return w.buckets[b - w.b0];
}

/** Hub figures the real day supplies. The model's own values for them are dropped outside the scenario. */
const REAL_METRICS: [RealMetric, number][] = [
  ["dep", M_DEP],
  ["d15", M_D0],
  ["delay", M_DELAY],
  ["cnx", M_CNX],
  ["arr", M_ARR],
  ["a14", M_A14],
  ["div", M_DIV],
  ["weather", M_CAUSE],
  ["nas", M_CAUSE + 1],
  ["carrier", M_CAUSE + 2],
  ["security", M_CAUSE + 3],
  ["late", M_CAUSE + 5],
];
const FROM_REAL = new Set([...REAL_METRICS.map(([, m]) => m), M_CAUSE + 4]);

function add(w: Sim, row: number, metric: number, v: number) {
  if (row < 0 || (w.real && FROM_REAL.has(metric))) return;
  const b = bucketFor(w, w.t);
  b[row * METRICS + metric] += v;
  if (row !== NETWORK && metric !== M_DEP && metric !== M_D0 && metric !== M_ARR && metric !== M_A14 && metric !== M_DELAY) b[NETWORK * METRICS + metric] += v;
}

/** Sums of every metric over [from, to), per row. */
export function sums(s: Sim, from: number, to: number): Float64Array {
  const out = new Float64Array(ROWS * METRICS);
  const lo = Math.max(s.b0, Math.floor(from / BUCKET));
  const hi = Math.min(s.b0 + s.buckets.length - 1, Math.floor((to - 1) / BUCKET));
  for (let b = lo; b <= hi; b++) {
    const arr = s.buckets[b - s.b0];
    for (let k = 0; k < arr.length; k++) out[k] += arr[k];
  }
  return out;
}

export const at = (v: Float64Array | Float32Array, row: number, metric: number) => v[row * METRICS + metric];

/** One metric per bucket over [from, to), for trends. */
export function bucketSeries(s: Sim, from: number, to: number, row: number, pick: (b: Float32Array, row: number) => number): number[] {
  const lo = Math.max(s.b0, Math.floor(from / BUCKET));
  const hi = Math.min(s.b0 + s.buckets.length - 1, Math.floor((to - 1) / BUCKET));
  const out: number[] = [];
  for (let b = lo; b <= hi; b++) out.push(pick(s.buckets[b - s.b0], row));
  return out;
}

/* ---------- Log ---------- */

function note(w: Sim, level: Level, title: string, detail: string, hub: number | null = null, ref?: LegRef) {
  w.log.push({ id: `${w.t}-${w.log.length}-${title.length}`, t: w.t, level, title, detail, hub, ref });
  if (w.log.length > 40) w.log = w.log.slice(-40);
}

/* ---------- Capacity ---------- */

/** Storm capacity profile, by minutes since the scenario started. */
function stormCap(rel: number): number {
  if (rel < 30) return 1;
  if (rel < 60) return 1 - ((rel - 30) / 30) * 0.5;
  if (rel < 420) return 0.5;
  if (rel < 540) return 0.75;
  return 1;
}

function stormOn(sc: Scenario | null, h: number, t: number): boolean {
  return !!sc && sc.hub === h && sc.stop === null && t - sc.start >= 30 && t - sc.start < 540;
}

/** Arrival rate factor a hub expects at minute `t`, as the OCC sees the forecast now. */
function capAt(s: Sim, h: number, t: number): number {
  const sc = s.scenario;
  if (sc && sc.hub === h && sc.stop === null && !sc.done && s.t - sc.start >= 10) return stormCap(t - sc.start);
  if (t <= s.t) return s.cap[h];
  return t < s.wxUntil[h] ? s.cap[h] : 1;
}

/** Hour of the operating day's date, 0 to 29, for a minute. */
export function hourOf(t: number): number {
  const d = dayOf(t);
  return Math.floor((t - d * DAY) / 60);
}

export function allowedRate(s: Sim, h: number, t: number): number {
  return baseRate(NET, h, hourOf(t)) * capAt(s, h, t);
}

const WX_WORD = ["Clear", "Low cloud", "Snow", "Fog"];

function weather(w: Sim) {
  const sc = w.scenario;
  for (let h = 0; h < HUB_COUNT; h++) {
    if (sc && sc.hub === h && !sc.done) {
      if (sc.stop === null) {
        w.cap[h] = stormCap(w.t - sc.start);
        w.wxKind[h] = stormOn(sc, h, w.t) ? 2 : 0;
      } else {
        w.cap[h] = Math.min(1, w.cap[h] + 0.05);
        w.wxKind[h] = w.cap[h] < 1 ? 2 : 0;
      }
      continue;
    }
    if (w.wxUntil[h] > w.t) continue;
    if (w.cap[h] < 1) {
      w.cap[h] = Math.min(1, w.cap[h] + 0.05);
      if (w.cap[h] >= 1) w.wxKind[h] = 0;
      continue;
    }
    if (h01(w.t, h, 5) < 0.0032 && w.t % 10 === 0) {
      const kind = h01(w.t, h, 6) < 0.5 ? 1 : 3;
      w.cap[h] = 0.72 + h01(w.t, h, 8) * 0.12;
      w.wxKind[h] = kind;
      w.wxUntil[h] = w.t + 60 + Math.round(h01(w.t, h, 9) * 90);
      note(w, "watch", `${WX_WORD[kind]} at ${HUB_CODES[h]}`, `Arrival rate cut to ${Math.round(w.cap[h] * 100)}% until about ${clock(w.wxUntil[h])}`, h);
    }
  }
}

/* ---------- Ground delay programme ---------- */

function constrained(w: Sim, h: number): boolean {
  for (let m = 0; m <= 360; m += 30) if (capAt(w, h, w.t + m) < 0.97) return true;
  return false;
}

/** Clears ground delays and holding once a hub has its full arrival rate again. */
function release(w: Sim, h: number) {
  for (const day of w.days) {
    if (day.open === 0) continue;
    const list = NET.inbound[h];
    for (let k = 0; k < list.length; k++) {
      const leg = list[k];
      if (day.st[leg] === SCHED) day.gdp[leg] = 0;
      else if (day.st[leg] === OUT && day.hold[leg] > 0) {
        day.arr[leg] -= day.hold[leg];
        day.hold[leg] = 0;
      }
    }
  }
}

function gdp(w: Sim, h: number) {
  if (!constrained(w, h)) {
    if (w.gdpOn[h]) {
      w.gdpOn[h] = 0;
      release(w, h);
    }
    return;
  }
  w.gdpOn[h] = 1;
  const cand: { day: Day; leg: number; eta: number; air: boolean }[] = [];
  for (const day of w.days) {
    if (day.open === 0) continue;
    const list = NET.inbound[h];
    for (let k = 0; k < list.length; k++) {
      const leg = list[k];
      const sa = schedArr(day, leg);
      if (sa < w.t - 180) continue;
      if (sa > w.t + 540) break;
      const st = day.st[leg];
      if (st === SCHED) {
        if (schedDep(day, leg) + day.dep[leg] - day.gdp[leg] < w.t + 5) continue;
        cand.push({ day, leg, eta: sa + day.dep[leg] - day.gdp[leg] + enroute(day.d, leg), air: false });
      } else if (st === OUT) cand.push({ day, leg, eta: estArr(day, leg) - day.hold[leg], air: true });
    }
  }
  cand.sort((a, b) => a.eta - b.eta || Number(b.air) - Number(a.air));
  let free = w.t;
  for (const c of cand) {
    const slot = Math.max(c.eta, free);
    const rate = Math.max(1, allowedRate(w, h, slot));
    free = slot + 60 / rate;
    const delay = Math.round(slot - c.eta);
    if (c.air) {
      const add = Math.min(delay, 75) - c.day.hold[c.leg];
      c.day.hold[c.leg] += add;
      c.day.arr[c.leg] += add;
    } else c.day.gdp[c.leg] = delay < 4 ? 0 : delay;
  }
}

/* ---------- Flights ---------- */

function assignOwn(w: Sim, day: Day, leg: number) {
  const d = day.d;
  day.fl[leg] |= F_ASSIGNED;
  const oh = AIRPORTS[NET.org[leg]].hub;
  const dh = AIRPORTS[NET.dst[leg]].hub;
  const rough = (oh >= 0 && w.cap[oh] < 0.9) || (dh >= 0 && w.cap[dh] < 0.9);
  // Outside the scenario, a flight runs late about as often as real flights did at its hub that hour.
  const real = w.real ? Math.min(0.45, Math.max(0.05, 0.8 * lateShare(HUB_CODES[oh >= 0 ? oh : dh], d * DAY + NET.dep[leg]))) : 0.16;
  const p = rough ? 0.3 : real;
  if (h01(d, leg, 1) >= p) return;
  const r = h01(d, leg, 2);
  const cause = rough ? (r < 0.4 ? C_WX : r < 0.6 ? C_ATC : r < 0.8 ? C_GROUND : C_TECH) : r < 0.12 ? C_WX : r < 0.3 ? C_ATC : r < 0.56 ? C_GROUND : r < 0.84 ? C_TECH : C_CREW;
  const mean = cause === C_TECH ? 26 : 14;
  day.own[leg] = Math.min(rough ? 240 : 150, 4 + Math.round(-Math.log(1 - h01(d, leg, 3) * 0.999) * mean));
  day.cause[leg] = cause;
}

function recoverPax(w: Sim, leg: number, pax: number, late: boolean) {
  const row = NET.hub[leg];
  add(w, row, M_REB, Math.round(pax * 0.22));
  add(w, row, M_HOTEL, Math.round(pax * (late ? 0.22 : 0.04)));
  add(w, row, M_MEAL, Math.round(pax * 0.3));
}

function cancel(w: Sim, day: Day, leg: number) {
  if (day.st[leg] !== SCHED) return false;
  day.st[leg] = CNX;
  day.open -= 1;
  add(w, NET.hub[leg], M_CNX, 1);
  recoverPax(w, leg, NET.pax[leg], NET.dep[leg] >= 17 * 60);
  return true;
}

function depart(w: Sim, day: Day, leg: number) {
  day.st[leg] = OUT;
  const dep = day.dep[leg];
  const oh = AIRPORTS[NET.org[leg]].hub;
  for (const row of oh >= 0 ? [oh, NETWORK] : [NETWORK]) {
    add(w, row, M_DEP, 1);
    if (dep < 15) add(w, row, M_D0, 1);
    add(w, row, M_DELAY, Math.max(0, dep));
  }
  if (dep > 0) {
    let left = dep;
    const parts: [number, number][] = [
      [day.cause[leg], day.own[leg]],
      [C_ATC, day.gdp[leg]],
      [C_WX, day.wx[leg]],
      [C_CREW, day.crew[leg]],
    ];
    for (const [c, m] of parts) {
      if (!c || m <= 0 || left <= 0) continue;
      const take = Math.min(left, m);
      add(w, NET.hub[leg], M_CAUSE + c - 1, take);
      left -= take;
    }
    if (left > 0) add(w, NET.hub[leg], M_CAUSE + 5, left);
  }
  if (dep >= 180 && !(day.fl[leg] & F_MEAL)) {
    day.fl[leg] |= F_MEAL;
    add(w, NET.hub[leg], M_MEAL, NET.pax[leg]);
  }
}

function arrive(w: Sim, day: Day, leg: number, tail: number) {
  const dh = AIRPORTS[NET.dst[leg]].hub;
  const sc = w.scenario;
  const storm = dh >= 0 && stormOn(sc, dh, w.t);
  const divertP = dh < 0 ? 0 : (storm ? 0.015 : 0) + (day.hold[leg] >= 30 && (w.cap[dh] < 0.7 || storm) ? 0.15 : 0);
  if (divertP > 0 && h01(day.d, leg, 12) < divertP) {
    day.st[leg] = DIV;
    day.open -= 1;
    add(w, NET.hub[leg], M_DIV, 1);
    add(w, NET.hub[leg], M_REB, Math.round(NET.pax[leg] * 0.25));
    const alt = alternateFor(dh, day.d + leg);
    note(w, "watch", `${flightName(leg)} diverted to ${AIRPORTS[alt].code}`, `Held ${day.hold[leg]} min for ${HUB_CODES[dh]}. Ship ${NET.tails[tail].ship} ferries back in about 2 h 30 min`, dh, { d: day.d, leg });
    return;
  }
  day.st[leg] = IN;
  day.open -= 1;
  const late = day.arr[leg];
  for (const row of dh >= 0 ? [dh, NETWORK] : [NETWORK]) {
    add(w, row, M_ARR, 1);
    if (late <= 14) add(w, row, M_A14, 1);
  }
  if (dh >= 0) missedConnections(w, day, leg, dh);

  // Now and then an aircraft arrives unserviceable.
  if (h01(day.d, leg, 11) < 0.002 && w.aog[tail] <= w.t) breakdown(w, day, leg, tail);
}

const ALTERNATES: Record<string, string[]> = {
  ATL: ["BNA", "CLT"],
  ORD: ["MKE", "IND", "GRR"],
  DFW: ["AUS", "OKC"],
  DEN: ["ABQ", "OMA"],
  JFK: ["BOS", "PHL", "ALB"],
  LAX: ["SAN", "LAS"],
  SEA: ["PDX", "BOI"],
  MIA: ["TPA", "MCO"],
};

function alternateFor(h: number, salt: number): number {
  const list = ALTERNATES[HUB_CODES[h]];
  const code = list[salt % list.length];
  return AIRPORTS.findIndex((a) => a.code === code);
}

function missedConnections(w: Sim, day: Day, leg: number, hub: number) {
  const inAt = estArr(day, leg);
  for (let k = NET.linkStart[leg]; k < NET.linkStart[leg + 1]; k++) {
    const out = NET.linkOut[k];
    if (day.st[out] === CNX) continue;
    const gone = day.st[out] !== SCHED;
    const slack = estDep(day, out) - inAt;
    if (!gone && slack >= MCT - 15) continue;
    const pax = NET.linkPax[k];
    add(w, hub, M_REB, pax);
    const next = NET.nextSame[out];
    if (next < 0 || day.st[next] === CNX) add(w, hub, M_HOTEL, pax);
  }
}

function breakdown(w: Sim, day: Day, leg: number, tail: number) {
  const station = NET.dst[leg];
  const hours = 2 + h01(day.d, leg, 13) * 6;
  w.aog[tail] = w.t + Math.round(hours * 60);
  w.aogAt[tail] = station;
  const ship = NET.tails[tail].ship;
  const hub = AIRPORTS[station].hub;
  const spare = hub >= 0 ? idleSpare(w, day, NET.tails[tail].fleet, station) : -1;
  if (spare >= 0) {
    const next = nextPending(day, tail);
    if (next >= 0 && swapInPlace(w, day, next, spare, true)) {
      note(w, "normal", `Spare ship ${NET.tails[spare].ship} swapped in at ${AIRPORTS[station].code}`, `Ship ${ship} is unserviceable. The spare takes its remaining flights`, hub, { d: day.d, leg: next });
      return;
    }
  }
  const where = AIRPORTS[station].code;
  note(w, hub >= 0 ? "watch" : "critical", `Ship ${ship} unserviceable at ${where}`, `Technical fault, back in about ${span(hours * 60)}${hub >= 0 ? "" : ". No spare at the outstation"}`, hub >= 0 ? hub : NET.hub[leg], { d: day.d, leg });
  if (hub < 0 && hours > 4) {
    // The aircraft flies home late once fixed. The OCC cancels its next round trip from the hub to win the time back.
    const chain = chainOf(day, tail);
    const first = chain.findIndex((l) => day.st[l] === SCHED);
    const a = chain[first + 1];
    const b = chain[first + 2];
    if (first >= 0 && a !== undefined && b !== undefined && NET.org[a] === NET.dst[b] && cancel(w, day, a) && cancel(w, day, b)) {
      note(w, "watch", `2 flights cancelled for ship ${ship}`, `${flightName(a)} and ${flightName(b)} dropped while it is stuck at ${where}`, NET.hub[a]);
    }
  }
}

function nextPending(day: Day, tail: number): number {
  const chain = chainOf(day, tail);
  for (let k = 0; k < chain.length; k++) if (day.st[chain[k]] === SCHED) return chain[k];
  return -1;
}

/** Where a tail is now: the station after its last finished flight, or -1 while airborne. */
export function locationOf(s: Sim, day: Day, tail: number): number {
  if (s.aog[tail] > s.t) return s.aogAt[tail];
  const chain = chainOf(day, tail);
  let at = chain.length ? NET.org[chain[0]] : AIRPORTS.findIndex((a) => a.hub === NET.tails[tail].base);
  for (let k = 0; k < chain.length; k++) {
    const leg = chain[k];
    const st = day.st[leg];
    if (st === OUT) return -1;
    if (st === IN) at = NET.dst[leg];
    else if (st === DIV) at = NET.dst[leg];
    else if (st === SCHED) break;
  }
  return at;
}

function idleSpare(w: Sim, day: Day, fleet: number, station: number): number {
  for (let i = 0; i < TAIL_COUNT; i++) {
    const t = NET.tails[i];
    if (t.role !== "spare" || t.fleet !== fleet || w.aog[i] > w.t) continue;
    if (chainOf(day, i).length) continue;
    if (AIRPORTS[station].hub !== t.base) continue;
    return i;
  }
  return -1;
}

/* ---------- Propagation ---------- */

/**
 * Walks every aircraft's flights in order. Unflown flights take the later of their own
 * delay and the time the aircraft and crew are ready. With `events`, flights also depart,
 * arrive or divert when their time comes.
 */
function propagate(w: Sim, day: Day, events: boolean, only?: number[]) {
  const base = day.d * DAY;
  const tm = w.t - base;
  const tails = only ?? null;
  const count = tails ? tails.length : TAIL_COUNT;
  for (let k = 0; k < count; k++) {
    const tail = tails ? tails[k] : k;
    const chain = chainOf(day, tail);
    if (!chain.length) continue;
    let ready = -1e9;
    const turn = minTurn(tail);
    const aogUntil = w.aog[tail] > w.t ? w.aog[tail] - base : -1e9;
    for (let c = 0; c < chain.length; c++) {
      const leg = chain[c];
      const st = day.st[leg];
      if (st === CNX) continue;
      if (st === IN) {
        ready = NET.arr[leg] + day.arr[leg] + turn;
        continue;
      }
      if (st === DIV) {
        ready = NET.arr[leg] + day.arr[leg] + 150 + turn;
        continue;
      }
      if (st === OUT) {
        const ea = NET.arr[leg] + day.arr[leg];
        if (events && ea <= tm) {
          arrive(w, day, leg, tail);
          if (day.st[leg] === DIV) {
            ready = ea + 150 + turn;
            continue;
          }
        }
        ready = Math.max(ea + turn, w.aog[tail] > w.t ? w.aog[tail] - base : -1e9);
        continue;
      }
      const own = day.own[leg] + day.gdp[leg] + day.wx[leg] + day.crew[leg];
      const free = Math.max(ready, aogUntil);
      const dep = Math.max(0, own, free - NET.dep[leg]);
      day.dep[leg] = dep;
      day.arr[leg] = dep + enroute(day.d, leg) + day.hold[leg];
      if (events && NET.dep[leg] + dep <= tm) depart(w, day, leg);
      ready = NET.arr[leg] + day.arr[leg] + turn;
    }
  }
}

function crewCheck(w: Sim, day: Day) {
  const base = day.d * DAY;
  const tm = w.t - base;
  const duties = NET.duties;
  for (let k = 0; k < duties.length; k++) {
    const duty = duties[k];
    let next = -1;
    let lastArr = -1;
    for (const leg of duty.legs) {
      const st = day.st[leg];
      if (st === CNX) continue;
      if (st === SCHED && next < 0) next = leg;
      lastArr = NET.arr[leg] + day.arr[leg];
    }
    if (next < 0 || day.fl[next] & F_RESERVE) continue;
    const eta = NET.dep[next] + day.dep[next];
    if (eta - tm > 200) continue;
    const wide = isWide(day.tail[next]);
    const report = day.report[k];
    const margin = report + dutyLimit(report, wide) - (lastArr + 15);
    if (margin >= 70) continue;
    const hub = duty.base;
    if (day.reserves[hub] < NET.reserves[hub]) {
      // A reserve crew needs an hour to report, and reports an hour before departure.
      const wait = Math.max(0, tm + 120 - eta);
      day.reserves[hub] += 1;
      day.fl[next] |= F_RESERVE;
      day.crew[next] = Math.max(day.crew[next], day.dep[next] + wait);
      day.report[k] = Math.max(tm + 60, eta + wait - 60);
      if (day.reserves[hub] % 8 === 1 && day.reserves[hub] > 1) note(w, "watch", `Reserve crews called at ${HUB_CODES[hub]}`, `${day.reserves[hub]} of ${NET.reserves[hub]} used today`, hub, { d: day.d, leg: next });
    } else if (margin < 0 && eta - tm <= 60) {
      // No reserves left and the crew would break the limit: a crew deadheads in from another base.
      const wait = Math.max(0, tm + 150 - eta);
      day.fl[next] |= F_RESERVE;
      day.crew[next] = Math.max(day.crew[next], day.dep[next] + wait);
      day.report[k] = eta + wait - 60;
      if (day.reserves[hub] === NET.reserves[hub]) {
        day.reserves[hub] += 1;
        note(w, "critical", `${HUB_CODES[hub]} out of reserve crews`, `Crews now come in from other bases. ${flightName(next)} waits about ${span(wait)}`, hub, { d: day.d, leg: next });
      }
    }
  }
}

/* ---------- Scenario ---------- */

function stormCancellations(w: Sim, sc: Scenario) {
  const day = currentDay(w);
  const h = sc.hub;
  const from = sc.start + 120 - day.d * DAY;
  const to = sc.start + 420 - day.d * DAY;
  const pairs: { a: number; b: number; score: number }[] = [];
  for (let tail = 0; tail < TAIL_COUNT; tail++) {
    const chain = chainOf(day, tail);
    for (let c = 0; c + 1 < chain.length; c++) {
      const a = chain[c];
      const b = chain[c + 1];
      if (NET.org[a] !== NET.dst[b] || NET.dst[a] !== NET.org[b]) continue;
      const touches = AIRPORTS[NET.org[a]].hub === h || AIRPORTS[NET.dst[a]].hub === h;
      if (!touches || NET.dep[a] < from || NET.dep[a] > to) continue;
      if (day.st[a] !== SCHED || day.st[b] !== SCHED) continue;
      const fleet = FLEETS[NET.tails[tail].fleet];
      if (fleet.wide) continue;
      pairs.push({ a, b, score: fleet.seats + NET.block[a] * 0.6 + h01(day.d, a, 21) * 40 });
    }
  }
  pairs.sort((x, y) => x.score - y.score);
  let n = 0;
  for (const p of pairs) {
    if (n >= 40) break;
    if (day.st[p.a] !== SCHED || day.st[p.b] !== SCHED) continue;
    cancel(w, day, p.a);
    cancel(w, day, p.b);
    n += 2;
  }
  note(w, "watch", `OCC cancelled ${n} flights at ${HUB_CODES[h]}`, "Short hops cancelled early to match the reduced arrival rate", h);
}

function scenarioScript(w: Sim) {
  const sc = w.scenario;
  if (!sc || sc.done || sc.stop !== null) return;
  const rel = w.t - sc.start;
  const code = HUB_CODES[sc.hub];
  if (rel === 10) note(w, "watch", `Winter storm forecast at ${code}`, "Heavy snow from 11:00. Arrival rate expected to halve", sc.hub);
  if (rel === 45) note(w, "critical", `${code} arrival rate cut to 50%`, `Snow and de-icing. ${Math.round(allowedRate(w, sc.hub, w.t + 60))} arrivals an hour allowed`, sc.hub);
  if (rel === 75 && !sc.cancelled) {
    sc.cancelled = true;
    stormCancellations(w, sc);
  }
  if (rel === 420) note(w, "normal", `Snow easing at ${code}`, "Arrival rate back to 75%", sc.hub);
  if (rel === 540) note(w, "normal", `${code} back to full arrival rate`, "Storm over. Recovery running overnight", sc.hub);
}

function deice(w: Sim, day: Day) {
  const base = day.d * DAY;
  for (let h = 0; h < HUB_COUNT; h++) {
    if (w.wxKind[h] !== 2) continue;
    const ap = HUBS[h];
    for (let i = 0; i < LEGS; i++) {
      if (day.st[i] !== SCHED || day.fl[i] & F_DEICE || AIRPORTS[NET.org[i]] !== ap) continue;
      const due = base + NET.dep[i] + day.dep[i] - w.t;
      if (due > 50) continue;
      day.fl[i] |= F_DEICE;
      day.wx[i] = 15 + Math.round(h01(day.d, i, 31) * 30);
    }
  }
}

/* ---------- Step ---------- */

function minute(w: Sim, actions: Action[]) {
  w.t += 1;
  const t = w.t;
  const d = dayOf(t);
  if (d > currentDay(w).d) {
    w.days.push(newDay(d));
    w.days = w.days.filter((x) => x.d >= d - 1);
    note(w, "normal", "New operating day", `${LEGS.toLocaleString("en-US")} flights scheduled for ${dateLabel(t)}`);
  }
  scenarioScript(w);
  if (t % 5 === 0) weather(w);
  const bucket = bucketFor(w, t);
  for (let h = 0; h < HUB_COUNT; h++) bucket[h * METRICS + M_CAP] = w.cap[h];
  if (w.real) {
    // The real flights of the minute just gone.
    for (let h = 0; h < HUB_COUNT; h++) {
      for (const [name, metric] of REAL_METRICS) {
        const v = realAt(HUB_CODES[h], name, t - 1);
        if (!v) continue;
        bucket[h * METRICS + metric] += v;
        bucket[NETWORK * METRICS + metric] += v;
      }
    }
  }
  if (t % 15 === 0) for (let h = 0; h < HUB_COUNT; h++) gdp(w, h);
  for (const day of w.days) {
    if (day.open === 0) continue;
    const tm = t - day.d * DAY;
    while (day.act < LEGS && NET.dep[NET.byDep[day.act]] - 120 <= tm) {
      const leg = NET.byDep[day.act];
      if (!(day.fl[leg] & F_ASSIGNED)) assignOwn(w, day, leg);
      day.act += 1;
    }
    if (t % 5 === 0) deice(w, day);
    if (t % 5 === 0) crewCheck(w, day);
    propagate(w, day, true);
  }
  for (const a of actions) {
    if (a.t !== t) continue;
    apply(w, a);
    for (const day of w.days) if (day.open > 0) propagate(w, day, false);
  }
  if (t % 10 === 0) hubAlerts(w);
  if (t % SERIES_EVERY === 0) record(w);
  const sc = w.scenario;
  if (sc && !sc.done && t >= dayStart(dayOf(sc.start) + 1) + 180) sc.done = true;
}

function apply(w: Sim, a: Action) {
  if (a.kind === "stop") {
    if (w.scenario && w.scenario.stop === null) {
      w.scenario.stop = w.t;
      note(w, "normal", "Scenario stopped", "Storm cleared. Normal running resumes", w.scenario.hub);
    }
    return;
  }
  const day = findDay(w, a.d);
  if (day && swapInPlace(w, day, a.leg, a.to, false)) {
    note(w, "normal", `Swap applied, ${flightName(a.leg)} to ship ${NET.tails[a.to].ship}`, "Remaining flights of both aircraft exchanged", NET.hub[a.leg], { d: a.d, leg: a.leg });
  }
}

/** Advances by whole minutes. `actions` are replayed at their minute, for re-runs from a checkpoint. */
export function advance(s: Sim, minutes: number, actions: Action[] = []): Sim {
  if (minutes <= 0) return s;
  const w = clone(s);
  for (let i = 0; i < minutes; i++) minute(w, actions);
  return w;
}

export function advanceTo(s: Sim, t: number, actions: Action[] = []): Sim {
  return advance(s, Math.round(t - s.t), actions);
}

/* ---------- Swaps ---------- */

export interface SwapPlan {
  ok: boolean;
  reason: string;
  from: number;
  to: number;
  /** Delay minutes summed over both aircraft's remaining flights. */
  before: number;
  after: number;
  moved: number;
  changes: { leg: number; before: number; after: number; tail: number }[];
}

function splitOf(day: Day, tail: number, leg: number, time: number): { k: number; at: number } {
  const chain = chainOf(day, tail);
  let k = chain.length;
  for (let c = 0; c < chain.length; c++) {
    const l = chain[c];
    if (day.st[l] === SCHED && NET.dep[l] >= time - 90 && l !== leg) {
      k = c;
      break;
    }
  }
  let at = chain.length ? NET.org[chain[0]] : AIRPORTS.findIndex((a) => a.hub === NET.tails[tail].base);
  for (let c = 0; c < k; c++) if (day.st[chain[c]] !== CNX) at = NET.dst[chain[c]];
  return { k, at };
}

function swapInPlace(w: Sim, day: Day, leg: number, to: number, auto: boolean): boolean {
  const from = day.tail[leg];
  if (from === to || day.st[leg] !== SCHED) return false;
  const cx = chainOf(day, from);
  const kx = cx.indexOf(leg);
  if (kx < 0) return false;
  const time = NET.dep[leg];
  const ys = splitOf(day, to, leg, time);
  if (ys.at !== NET.org[leg]) return false;
  const cy = chainOf(day, to);
  const nx = Int32Array.from([...cx.slice(0, kx), ...cy.slice(ys.k)]);
  const ny = Int32Array.from([...cy.slice(0, ys.k), ...cx.slice(kx)]);
  const chains = day.chains ? day.chains.slice() : NET.chains.slice();
  chains[from] = nx;
  chains[to] = ny;
  day.chains = chains;
  for (const l of nx) if (day.tail[l] !== from) {
    day.tail[l] = from;
    day.fl[l] |= F_SWAP | (auto ? F_AUTO : 0);
  }
  for (const l of ny) if (day.tail[l] !== to) {
    day.tail[l] = to;
    day.fl[l] |= F_SWAP | (auto ? F_AUTO : 0);
  }
  w.rev += 1;
  return true;
}

/** Tests moving `leg` and everything after it to aircraft `to`, which hands its own later flights back. */
export function planSwap(s: Sim, ref: LegRef, to: number): SwapPlan {
  const base: SwapPlan = { ok: false, reason: "", from: -1, to, before: 0, after: 0, moved: 0, changes: [] };
  const day = findDay(s, ref.d);
  if (!day) return { ...base, reason: "That flight is no longer in the plan" };
  const from = day.tail[ref.leg];
  base.from = from;
  if (from === to) return { ...base, reason: "Already on that aircraft" };
  if (day.st[ref.leg] !== SCHED) return { ...base, reason: "Only flights that have not left can move" };
  const ys = splitOf(day, to, ref.leg, NET.dep[ref.leg]);
  const where = AIRPORTS[NET.org[ref.leg]].code;
  if (ys.at !== NET.org[ref.leg]) return { ...base, reason: `Ship ${NET.tails[to].ship} will be at ${AIRPORTS[ys.at]?.code ?? "another station"}, not ${where}` };
  const legs = [...chainOf(day, from), ...chainOf(day, to)].filter((l) => day.st[l] === SCHED);
  const before = new Map(legs.map((l) => [l, day.dep[l]]));
  const w = clone(s);
  const wd = findDay(w, ref.d) as Day;
  swapInPlace(w, wd, ref.leg, to, false);
  propagate(w, wd, false, [from, to]);
  const changes = legs.map((l) => ({ leg: l, before: before.get(l) ?? 0, after: wd.dep[l], tail: wd.tail[l] }));
  const sum = (k: "before" | "after") => changes.reduce((a, c) => a + Math.max(0, c[k]), 0);
  const moved = chainOf(wd, to).filter((l) => day.tail[l] !== to).length;
  const changed = changes.filter((c) => c.before !== c.after).sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before));
  return { ...base, ok: true, reason: "", before: sum("before"), after: sum("after"), moved, changes: changed };
}

export function swapAction(s: Sim, ref: LegRef, to: number): Action {
  return { t: s.t, kind: "swap", d: ref.d, leg: ref.leg, to };
}

/** Applies a user action now and records it, so replay can re-run it. */
export function act(s: Sim, a: Action): Sim {
  const w = clone(s);
  apply(w, a);
  for (const day of w.days) if (day.open > 0) propagate(w, day, false);
  w.actions.push(a);
  return w;
}

/* ---------- Derived views ---------- */

/** Delay minutes left before a crew runs out of duty time, for each duty of a day. */
export function crewMargins(day: Day): { margin: Int16Array; end: Int16Array; active: Uint8Array } {
  const n = NET.duties.length;
  const margin = new Int16Array(n);
  const end = new Int16Array(n);
  const active = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const duty = NET.duties[k];
    let last = -1;
    let open = false;
    for (const leg of duty.legs) {
      const st = day.st[leg];
      if (st === CNX) continue;
      last = NET.arr[leg] + day.arr[leg];
      if (st === SCHED || st === OUT) open = true;
    }
    if (last < 0) continue;
    const wide = isWide(day.tail[duty.first]);
    const report = day.report[k];
    end[k] = last + 15;
    margin[k] = report + dutyLimit(report, wide) - end[k];
    active[k] = open ? 2 : 1;
  }
  return { margin, end, active };
}

export interface CrewWatch {
  near: number;
  perBase: number[];
  critical: number[];
}

/** Crews within an hour of their limit, and how many of those are on delayed flights. */
export function crewWatch(s: Sim): CrewWatch {
  const perBase = HUBS.map(() => 0);
  const critical = HUBS.map(() => 0);
  let near = 0;
  for (const day of s.days) {
    if (day.open === 0) continue;
    const { margin, active } = crewMargins(day);
    NET.duties.forEach((duty, k) => {
      if (active[k] !== 2 || margin[k] >= 60) return;
      near += 1;
      perBase[duty.base] += 1;
      const delayed = duty.legs.some((l) => (day.st[l] === SCHED || day.st[l] === OUT) && day.dep[l] >= 15);
      if (delayed) critical[duty.base] += 1;
    });
  }
  return { near, perBase, critical };
}

export interface Risk {
  pax: number;
  perHub: number[];
}

/** Connecting passengers whose connection is now shorter than the minimum, over the next three hours. */
export function misconnectRisk(s: Sim): Risk {
  const perHub = HUBS.map(() => 0);
  for (const day of s.days) {
    if (day.open === 0) continue;
    for (let h = 0; h < HUB_COUNT; h++) {
      const list = NET.inbound[h];
      for (let k = 0; k < list.length; k++) {
        const leg = list[k];
        const st = day.st[leg];
        if (st !== SCHED && st !== OUT) continue;
        const ea = estArr(day, leg);
        if (ea > s.t + 180) continue;
        for (let j = NET.linkStart[leg]; j < NET.linkStart[leg + 1]; j++) {
          const out = NET.linkOut[j];
          if (day.st[out] !== SCHED) continue;
          if (estDep(day, out) - ea < MCT) perHub[h] += NET.linkPax[j];
        }
      }
    }
  }
  return { pax: perHub.reduce((a, v) => a + v, 0), perHub };
}

function unserviceable(s: Sim): number[] {
  const out: number[] = [];
  for (let i = 0; i < TAIL_COUNT; i++) if (s.aog[i] > s.t) out.push(i);
  return out;
}

function record(w: Sim) {
  const r = misconnectRisk(w);
  const c = crewWatch(w);
  const risk = Float32Array.from([...r.perHub, r.pax]);
  const crew = Float32Array.from([...c.perBase, c.near]);
  const oos = new Float32Array(ROWS);
  for (const i of unserviceable(w)) {
    oos[NET.tails[i].base] += 1;
    oos[NETWORK] += 1;
  }
  const cut = <T,>(a: T[]) => (a.length >= SERIES_KEEP ? a.slice(1) : a.slice());
  const series: Series = { t: cut(w.series.t), risk: cut(w.series.risk), crew: cut(w.series.crew), oos: cut(w.series.oos) };
  series.t.push(w.t);
  series.risk.push(risk);
  series.crew.push(crew);
  series.oos.push(oos);
  w.series = series;
}

/** Readings of one series for one row over [from, to]. */
export function seriesOf(s: Sim, key: "risk" | "crew" | "oos", row: number, from: number, to: number): number[] {
  const out: number[] = [];
  const list = s.series[key];
  for (let i = 0; i < s.series.t.length; i++) {
    const t = s.series.t[i];
    if (t >= from && t <= to) out.push(list[i][row]);
  }
  return out;
}

/** Re-runs history from a checkpoint to minute `t`, replaying the actions taken after it. */
export function replayFrom(cp: Sim, t: number, pending: Action[]): Sim {
  let s = cp;
  const now = pending.filter((a) => a.t <= cp.t);
  if (now.length) {
    const w = clone(cp);
    for (const a of now) apply(w, a);
    for (const day of w.days) if (day.open > 0) propagate(w, day, false);
    s = w;
  }
  return advanceTo(s, t, pending.filter((a) => a.t > cp.t));
}

/** On-time departure shares, within 15 minutes, that raise a hub alert. */
export const D15_CRITICAL = 55;
export const D15_WATCH = 70;

function hubAlerts(w: Sim) {
  const v = sums(w, w.t - 90, w.t + 1);
  for (let h = 0; h < HUB_COUNT; h++) {
    const deps = at(v, h, M_DEP);
    if (deps < 8) {
      w.hubAlert[h] = 0;
      continue;
    }
    const d0 = (at(v, h, M_D0) / deps) * 100;
    const was = w.hubAlert[h];
    let next = was;
    if (d0 < D15_CRITICAL) next = 2;
    else if (d0 < D15_WATCH) next = was === 2 && d0 < D15_CRITICAL + 3 ? 2 : 1;
    else if (d0 >= D15_WATCH + 3) next = 0;
    else next = was === 0 ? 0 : 1;
    w.hubAlert[h] = next;
  }
}

export interface HubNow {
  /** Average departure delay over the last hour and the next half hour. */
  delay: number;
  level: Level;
  d0: number;
  a14: number;
  airborne: number;
}

export function hubNow(s: Sim): HubNow[] {
  const sum = HUBS.map(() => 0);
  const n = HUBS.map(() => 0);
  const air = HUBS.map(() => 0);
  for (const day of s.days) {
    if (day.open === 0 && day.d < currentDay(s).d) continue;
    for (let i = 0; i < LEGS; i++) {
      const st = day.st[i];
      if (st === CNX) continue;
      if (st === OUT) {
        const dh = AIRPORTS[NET.dst[i]].hub;
        const oh = AIRPORTS[NET.org[i]].hub;
        if (dh >= 0) air[dh] += 1;
        if (oh >= 0 && oh !== dh) air[oh] += 1;
      }
      const oh = AIRPORTS[NET.org[i]].hub;
      if (oh < 0) continue;
      const ed = estDep(day, i);
      if (ed < s.t - 60 || ed > s.t + 30) continue;
      sum[oh] += Math.max(0, day.dep[i]);
      n[oh] += 1;
    }
  }
  const v = sums(s, s.t - 60, s.t + 1);
  return HUBS.map((_, h) => {
    const deps = at(v, h, M_DEP);
    // Real hubs: the average delay of the departures in the last hour.
    const delay = s.real ? (deps ? at(v, h, M_DELAY) / deps : 0) : n[h] ? sum[h] / n[h] : 0;
    const arrs = at(v, h, M_ARR);
    return {
      delay,
      level: delay >= 40 ? "critical" : delay >= 15 ? "watch" : "normal",
      d0: deps ? (at(v, h, M_D0) / deps) * 100 : 100,
      a14: arrs ? (at(v, h, M_A14) / arrs) * 100 : 100,
      airborne: air[h],
    };
  });
}

export interface FleetCounts {
  service: number;
  spare: number;
  check: number;
  down: number;
}

export function fleetCounts(s: Sim, hub: number | null): FleetCounts {
  const day = currentDay(s);
  const out: FleetCounts = { service: 0, spare: 0, check: 0, down: 0 };
  NET.tails.forEach((t, i) => {
    if (hub !== null && t.base !== hub) return;
    if (s.aog[i] > s.t) out.down += 1;
    else if (t.role === "check") out.check += 1;
    else if (t.role === "spare" && chainOf(day, i).length === 0) out.spare += 1;
    else out.service += 1;
  });
  return out;
}

/** Scheduled flights leaving in [from, to), from one hub or the whole network. */
export function scheduledIn(from: number, to: number, hub: number | null): number {
  const slots = hub === null ? NET.depSlots : NET.depSlotsHub[hub];
  let n = 0;
  for (let d = dayOf(from) - 1; d <= dayOf(to); d++) {
    const base = d * DAY;
    for (let k = 0; k < slots.length; k++) {
      const t0 = base + k * 10;
      if (t0 >= from && t0 < to) n += slots[k];
    }
  }
  return n;
}

/** Flights scheduled in an operating day, from one hub or the whole network. */
export function scheduledDay(hub: number | null): number {
  const slots = hub === null ? NET.depSlots : NET.depSlotsHub[hub];
  return slots.reduce((a, v) => a + v, 0);
}

export interface Airborne {
  leg: number;
  d: number;
  org: number;
  dst: number;
  p: number;
  late: number;
}

export function airborne(s: Sim, hub: number | null): Airborne[] {
  const out: Airborne[] = [];
  for (const day of s.days) {
    if (day.open === 0) continue;
    for (let i = 0; i < LEGS; i++) {
      if (day.st[i] !== OUT) continue;
      if (hub !== null && AIRPORTS[NET.org[i]].hub !== hub && AIRPORTS[NET.dst[i]].hub !== hub) continue;
      const ed = estDep(day, i);
      const ea = estArr(day, i);
      const p = Math.max(0, Math.min(1, (s.t - ed) / Math.max(1, ea - ed)));
      out.push({ leg: i, d: day.d, org: NET.org[i], dst: NET.dst[i], p, late: day.arr[i] });
    }
  }
  return out;
}

export interface Alert {
  id: string;
  level: Level;
  t: number;
  title: string;
  detail: string;
  hub: number | null;
  ref?: LegRef;
}

export function alerts(s: Sim, nowHubs: HubNow[], crew: CrewWatch): Alert[] {
  const list: Alert[] = [];
  const v = sums(s, s.t - 90, s.t + 1);
  for (let h = 0; h < HUB_COUNT; h++) {
    const lvl = s.hubAlert[h];
    if (!lvl) continue;
    const deps = at(v, h, M_DEP);
    const d0 = deps ? Math.round((at(v, h, M_D0) / deps) * 100) : 0;
    list.push({ id: `d0-${h}`, level: lvl === 2 ? "critical" : "watch", t: s.t, title: `${HUB_CODES[h]} on-time departures ${d0}%`, detail: `Below ${lvl === 2 ? D15_CRITICAL : D15_WATCH}% over the last 90 min. Average delay ${Math.round(nowHubs[h].delay)} min`, hub: h });
  }
  crew.critical.forEach((n, h) => {
    if (!n) return;
    list.push({ id: `crew-${h}`, level: "critical", t: s.t, title: `${n} ${n === 1 ? "crew" : "crews"} at ${HUB_CODES[h]} near the duty limit`, detail: "Within 60 min of the legal limit on delayed flights", hub: h });
  });
  const day = currentDay(s);
  for (let i = 0; i < TAIL_COUNT; i++) {
    if (s.aog[i] <= s.t) continue;
    const at0 = s.aogAt[i];
    if (AIRPORTS[at0].hub >= 0) continue;
    const next = nextPending(day, i);
    list.push({
      id: `aog-${i}`,
      level: "critical",
      t: s.t,
      title: `Ship ${NET.tails[i].ship} unserviceable at ${AIRPORTS[at0].code}`,
      detail: `No spare at the outstation. Back in ${span(s.aog[i] - s.t)}`,
      hub: NET.tails[i].base,
      ref: next >= 0 ? { d: day.d, leg: next } : undefined,
    });
  }
  for (let h = 0; h < HUB_COUNT; h++) {
    if (s.cap[h] >= 0.97) continue;
    list.push({
      id: `cap-${h}`,
      level: s.cap[h] <= 0.6 ? "critical" : "watch",
      t: s.t,
      title: `${HUB_CODES[h]} arrival rate ${Math.round(s.cap[h] * 100)}%`,
      detail: `${WX_WORD[s.wxKind[h]] ?? "Weather"}. ${Math.round(allowedRate(s, h, s.t))} an hour allowed against ${NET.arrHour[h][hourOf(s.t)]} scheduled`,
      hub: h,
    });
  }
  const rank = { critical: 0, watch: 1, normal: 2 } as const;
  list.sort((a, b) => rank[a.level] - rank[b.level]);
  const events = s.log
    .slice()
    .reverse()
    .map((e) => ({ id: `log-${e.id}`, level: e.level, t: e.t, title: e.title, detail: e.detail, hub: e.hub, ref: e.ref }));
  return [...list.slice(0, 8), ...events].slice(0, 14);
}

/* ---------- Connections ---------- */

export interface Link {
  k: number;
  d: number;
  inLeg: number;
  outLeg: number;
  pax: number;
  slack: number;
}

/** Tight connections at a hub over the next three hours. Slack below zero means the passengers will miss it. */
export function tightLinks(s: Sim, h: number): Link[] {
  const out: Link[] = [];
  for (const day of s.days) {
    if (day.open === 0) continue;
    const list = NET.inbound[h];
    for (let k = 0; k < list.length; k++) {
      const leg = list[k];
      const st = day.st[leg];
      if (st !== SCHED && st !== OUT) continue;
      const ea = estArr(day, leg);
      if (ea > s.t + 180) continue;
      for (let j = NET.linkStart[leg]; j < NET.linkStart[leg + 1]; j++) {
        const o = NET.linkOut[j];
        if (day.st[o] !== SCHED) continue;
        const slack = estDep(day, o) - ea;
        if (slack < MCT) out.push({ k: j, d: day.d, inLeg: leg, outLeg: o, pax: NET.linkPax[j], slack });
      }
    }
  }
  return out;
}

export interface PaxGroup {
  ref: string;
  size: number;
  tier: string;
  options: string[];
}

const TIERS = ["Member", "Member", "Silver", "Gold", "Member", "Platinum", "Silver", "Member"];
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function bookingRef(seed: number): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += i % 3 === 2 ? String(hashDigit(seed, i)) : LETTERS[Math.floor(h01(seed, i, 41) * LETTERS.length)];
  return out;
}

function hashDigit(seed: number, i: number) {
  return Math.floor(h01(seed, i, 43) * 10);
}

/** The bookings behind a tight connection, with the next flights they could move to. */
export function paxOf(s: Sim, link: Link): PaxGroup[] {
  const day = findDay(s, link.d);
  if (!day) return [];
  const options: string[] = [];
  const ea = estArr(day, link.inLeg);
  let next = NET.nextSame[link.outLeg];
  while (next >= 0 && options.length < 2) {
    if (day.st[next] === SCHED && estDep(day, next) - ea >= MCT) {
      const seats = Math.floor(h01(link.d, next, 51) * 18);
      if (seats > 0) options.push(`${flightName(next)} at ${clock(estDep(day, next))}, ${seats} seats`);
    }
    next = NET.nextSame[next];
  }
  if (!options.length) options.push("First flight tomorrow, hotel voucher");
  const groups: PaxGroup[] = [];
  let left = link.pax;
  let i = 0;
  while (left > 0 && groups.length < 40) {
    const size = Math.min(left, 1 + Math.floor(h01(link.k, i, 61) * (h01(link.k, i, 62) < 0.6 ? 1 : 4)));
    groups.push({ ref: bookingRef(link.k * 97 + i), size, tier: TIERS[Math.floor(h01(link.k, i, 63) * TIERS.length)], options });
    left -= size;
    i += 1;
  }
  return groups;
}

export const shipOf = (tail: number) => NET.tails[tail].ship;
