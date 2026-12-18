import type { Status } from "@/components/dashboards/kit";
import { rng } from "@/lib/data";
import {
  BEARING,
  CARRIERS,
  CLOSED_TODAY,
  compassWord,
  DANGER_WORD,
  HOURS_AT_START,
  INSPECT_LIMIT,
  LIFT_INDEX,
  LIFTS,
  liftLabel,
  SECTORS,
  SENSORS,
} from "@/components/dashboards/SkiResort.data";

/**
 * A seeded model of a day on the mountain. One tick is one second on screen: ten seconds of resort time
 * in normal running and one minute while the scenario plays. Pure functions only, so React state holds it.
 */

export const TICK_MS = 1000;
const LIVE_DT = 10;
const SCEN_DT = 60;
export const SCENARIO_TICKS = 90;
export const DAY = 86400;
const OPEN_AT = 8.5 * 3600;
const CLOSE_AT = 16.5 * 3600;
const START = 11 * 3600 + 40 * 60;
const SCENARIO_START = 12 * 3600 + 50 * 60;
export const WATCH_WIND = 12;
export const HOLD_WIND = 15;
const COLD_CLOSE = -30;
export const QUEUE_WATCH = 15;
export const EVAC_DECISION = 45 * 60;
/** Hours of the day on the queue heat map. */
export const HEAT_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];
const FOEHN_PEAK = 20;
export const REDUCED = 0.65;

const UP_TO_REDUCED = 13.5;
const UP_TO_FULL = 10.5;
const CALM_S = 300;
const FRAME_CAP = 900;
const MINUTE_CAP = 1500;
const LOG_CAP = 40;
const RIDES_PER_HOUR = 1.25;
/** Small fixed turn of the wind at each lift, degrees. */
const DEFLECT = [0, 4, -6, 5, -4, 3, -5, 6, 2, -3, 4, -2, -4, 5, -6, 3, -3, 2, -5, 4, 0, -2, 3, -4];
/** Share of new arrivals in the valley that ride each lift first. */
const ARRIVAL_SHARE: Record<string, number> = { G2: 0.24, G3: 0.18, G4: 0.2, C2: 0.14, C1: 0.1, T1: 0.05, T3: 0.05 };

export type Stage = "full" | "reduced" | "hold";
export type LiftState = "full" | "reduced" | "hold" | "stopped" | "closed";

export interface LiftView {
  state: LiftState;
  /** Why a closed lift is closed. */
  why: string | null;
  /** Wind policy: 0 full speed, 1 reduced, 2 hold. */
  wl: 0 | 1 | 2;
  /** Seconds the crosswind has stayed under the step-up threshold. */
  calm: number;
  manual: Stage;
  wind: number;
  cross: number;
  /** Gust factor at the critical tower. */
  g: number;
  speed: number;
  power: number;
  demand: number;
  avail: number;
  thr: number;
  queue: number;
  wait: number | null;
  onLine: number;
  riders: number;
  /** When the lift stopped with carriers on the line. */
  stopAt: number | null;
  estopUntil: number | null;
  hours: number;
  qAlarm: boolean;
  /** Rides and stops so far today. */
  rides: number;
  stops: number;
}

export interface Mark {
  t: number;
  lift: number;
  label: string;
}

export interface Frame {
  t: number;
  k: number;
  dt: number;
  lifts: LiftView[];
  U: number;
  un: number;
  dir: number;
  dn: number;
  foehn: number;
  tBase: number;
  tSummit: number;
  tn: number;
  snow: number;
  aval: number;
  skiers: number;
  sn: number;
  scans: number;
  avgWait: number;
  guns: number;
  water: number;
  gunsPaused: boolean;
  /** Skiers per sector, refreshed every 5 minutes. */
  sectors: number[];
  sectorMix: number[];
  /** Longest wait per lift in each hour of today, refreshed every minute. */
  heat: (number | null)[][];
  /** Snow and weather panel values, refreshed every 10 minutes. */
  weather: { snow: number; tBase: number; tSummit: number; aval: number };
  rev: { sector: number; weather: number; minute: number };
  scMin: number | null;
  marks: Mark[];
}

export interface MinuteRow {
  t: number;
  cross: number[];
  speed: number[];
  power: number[];
  U: number;
  dir: number;
  skiers: number;
  scans: number;
  avgWait: number;
  maxCross: number;
  open: number;
  alarms: number;
  guns: number;
  water: number;
  /** MW for gondolas, chairlifts, T-bars and snowmaking. */
  mw: [number, number, number, number];
  aval: number;
  snow: number;
}

interface LogEntry {
  id: string;
  t: number;
  status: Status;
  title: string;
  detail?: string;
  lift?: number;
}

export interface SkiState {
  seed: number;
  frames: Frame[];
  minutes: MinuteRow[];
  log: LogEntry[];
  sc: { k: number } | null;
  seq: number;
}

// ---------------------------------------------------------------- helpers

const mod = (v: number, n: number) => ((v % n) + n) % n;
const tod = (t: number) => mod(t, DAY);
export const dayOf = (t: number) => Math.floor(t / DAY);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (x: number) => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};
const pad = (n: number) => String(n).padStart(2, "0");

export function clock(t: number): string {
  const s = Math.floor(tod(t));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}`;
}

/** Minutes and seconds, or hours and minutes past an hour. */
export function span(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s >= 3600) return `${Math.floor(s / 3600)} h ${pad(Math.floor((s % 3600) / 60))} min`;
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}

function curve(knots: [number, number][], x: number): number {
  if (x <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) {
    const [x1, y1] = knots[i];
    if (x <= x1) {
      const [x0, y0] = knots[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return knots[knots.length - 1][1];
}

function lerpAngle(a: number, b: number, f: number): number {
  const d = mod(b - a + 540, 360) - 180;
  return mod(a + d * f, 360);
}

function gauss(rand: () => number): number {
  const u = Math.max(1e-9, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** Exact Ornstein-Uhlenbeck step towards zero with time constant tau and stationary spread sd. */
function ou(x: number, dt: number, tau: number, sd: number, rand: () => number): number {
  const a = Math.exp(-dt / tau);
  return x * a + sd * Math.sqrt(1 - a * a) * gauss(rand);
}

// ---------------------------------------------------------------- the day

const SKIERS: [number, number][] = [
  [8, 0],
  [8.5, 3500],
  [9.5, 15000],
  [10.5, 23000],
  [11.5, 27000],
  [13, 27800],
  [14, 26000],
  [15, 19000],
  [16, 8500],
  [16.5, 2500],
  [17, 0],
];
const BASE_TF: [number, number][] = [
  [8.5, 0.8],
  [11, 0.8],
  [14.5, 0.75],
  [15.5, 0.4],
];
const UPPER_TF: [number, number][] = [
  [8.5, 0.7],
  [10.5, 0.95],
  [11.5, 1],
];

/** Föhn strength by scenario minute: arrives at 13:00, peaks by 13:22, eases from 13:42. */
function foehnAt(m: number): number {
  if (m < 10) return 0;
  if (m < 32) return smooth((m - 10) / 22);
  if (m < 52) return 1;
  if (m < 68) return 1 - 0.8 * smooth((m - 52) / 16);
  if (m < 72) return 0.2 - (0.1 * (m - 68)) / 4;
  return Math.max(0.04, 0.1 - (0.06 * (m - 72)) / 18);
}

export const liftStatus = (v: LiftView): Status =>
  v.state === "closed" ? "offline" : v.state === "stopped" || v.state === "hold" ? "critical" : v.state === "reduced" ? "watch" : "normal";

export const windStatus = (cross: number): Status => (cross > HOLD_WIND ? "critical" : cross > WATCH_WIND ? "watch" : "normal");

export const STATE_WORD: Record<LiftState, string> = { full: "Full speed", reduced: "Reduced", hold: "Wind hold", stopped: "Stopped", closed: "Closed" };

const running = (v: LiftView) => v.state === "full" || v.state === "reduced";

/** Riders sitting on the uphill side, from how loaded the lift was. */
function ridersOf(i: number, thr: number): number {
  const l = LIFTS[i];
  return Math.round((CARRIERS[i] / 2) * l.seats * clamp(thr / l.cap, 0, 1));
}

function plannedClosure(i: number, t: number): string | null {
  const c = CLOSED_TODAY[i];
  if (!c || dayOf(t) !== 0) return null;
  if (c.until === null || tod(t) < c.until) return c.reason;
  return null;
}

function topTemp(i: number, tSummit: number): number {
  return tSummit + (3050 - LIFTS[i].altTop) * 0.0065;
}

// ---------------------------------------------------------------- alarms

export interface Active {
  status: Status;
  title: string;
  lift?: number;
}

/** Conditions that need the desk's attention right now. */
export function activeAlarms(fr: Frame): Active[] {
  const out: Active[] = [];
  fr.lifts.forEach((v, i) => {
    const name = liftLabel(i);
    if (v.state === "stopped") out.push({ status: "critical", title: `${name} emergency stop`, lift: i });
    else if (v.wl === 2 && v.state !== "closed") out.push({ status: "critical", title: `${name} on wind hold`, lift: i });
    else if (v.wl === 1 && v.state !== "closed") out.push({ status: "watch", title: `${name} reduced for wind`, lift: i });
    if (v.why?.startsWith("Too cold")) out.push({ status: "critical", title: `${name} closed by cold`, lift: i });
    if (v.qAlarm) out.push({ status: "watch", title: `Queue at ${LIFTS[i].id} over ${QUEUE_WATCH} min`, lift: i });
  });
  if (fr.aval >= 3) out.push({ status: fr.aval >= 4 ? "critical" : "watch", title: `Avalanche danger ${fr.aval}, ${DANGER_WORD[fr.aval].toLowerCase()}` });
  return out.sort((a, b) => (a.status === b.status ? 0 : a.status === "critical" ? -1 : 1));
}

// ---------------------------------------------------------------- one step

interface StepOut {
  fr: Frame;
  events: Omit<LogEntry, "id">[];
}

function initialLifts(t: number): LiftView[] {
  return LIFTS.map((l, i) => ({
    state: "closed",
    why: "Outside opening hours",
    wl: 0,
    calm: 0,
    manual: "full",
    wind: 0,
    cross: 0,
    g: 1,
    speed: 0,
    power: 0,
    demand: 0,
    avail: 0,
    thr: 0,
    queue: 0,
    wait: null,
    onLine: l.detach ? 0 : CARRIERS[i],
    riders: 0,
    stopAt: null,
    estopUntil: null,
    hours: HOURS_AT_START[i] - (dayOf(t) < 0 ? 8 : 0),
    qAlarm: false,
    rides: 0,
    stops: 0,
  }));
}

function emptyHeat(): (number | null)[][] {
  return LIFTS.map(() => HEAT_HOURS.map(() => null));
}

function initialFrame(t: number): Frame {
  return {
    t,
    k: 0,
    dt: 60,
    lifts: initialLifts(t),
    U: 8,
    un: 0,
    dir: 300,
    dn: 0,
    foehn: 0,
    tBase: -6,
    tSummit: -15,
    tn: 0,
    snow: 214.6,
    aval: 2,
    skiers: 0,
    sn: 0,
    scans: 0,
    avgWait: 0,
    guns: 150,
    water: 1100,
    gunsPaused: false,
    sectors: SECTORS.map(() => 0),
    sectorMix: SECTORS.map(() => 1 / SECTORS.length),
    heat: emptyHeat(),
    weather: { snow: 214.6, tBase: -6, tSummit: -15, aval: 2 },
    rev: { sector: 0, weather: 0, minute: 0 },
    scMin: null,
    marks: [],
  };
}

function advance(prev: Frame, dt: number, rand: () => number, scMin: number | null, quiet: boolean): StepOut {
  const t = prev.t + dt;
  const h = tod(t) / 3600;
  const events: Omit<LogEntry, "id">[] = [];
  const log = (status: Status, title: string, detail?: string, lift?: number) => {
    if (!quiet) events.push({ t, status, title, detail, lift });
  };

  // Weather.
  const target = scMin === null ? 0 : foehnAt(scMin);
  const foehn = scMin === null ? prev.foehn + (target - prev.foehn) * Math.min(1, dt / 120) : target;
  const un = ou(prev.un, dt, 1200, 0.7, rand);
  const dn = ou(prev.dn, dt, 900, 17, rand);
  const tn = ou(prev.tn, dt, 3600, 0.5, rand);
  const sn = ou(prev.sn, dt, 1800, 0.012, rand);
  const uNorm = Math.max(2, 8 + 0.6 * Math.sin((2 * Math.PI * (h - 9)) / 24) + un);
  const U = uNorm * (1 - foehn) + FOEHN_PEAK * foehn;
  const dir = lerpAngle(mod(300 + dn, 360), 255, Math.min(1, foehn * 1.4));
  const tBase = -5 + 2.5 * Math.sin((2 * Math.PI * (h - 9)) / 24) + tn + 6.5 * foehn;
  const tSummit = tBase - 9 + 0.3 * Math.sin(t / 2400);
  const snow = prev.snow - (dt / 3600) * (0.03 + 2.2 * foehn);
  const aval = scMin !== null && scMin >= 35 ? 3 : scMin !== null ? prev.aval : 2;
  if (aval > prev.aval) log("watch", `Avalanche danger raised to ${aval}`, `${DANGER_WORD[aval]}. Föhn wind slabs above 2,600 m`);
  if (aval < prev.aval) log("normal", `Avalanche danger back to ${aval}`, DANGER_WORD[aval]);
  if (scMin === 10) log("watch", "Föhn front reaching the summit", `Warm wind from the southwest, ${U.toFixed(0)} m/s and rising`);

  const dayOpen = tod(t) >= OPEN_AT && tod(t) < CLOSE_AT;
  const wasOpen = tod(prev.t) >= OPEN_AT && tod(prev.t) < CLOSE_AT;
  if (dayOpen && !wasOpen) log("normal", "Lifts open for the day", `${SECTORS.length} sectors, ${LIFTS.length} lifts`);
  if (!dayOpen && wasOpen) log("normal", "Lifts closed for the day", "Sweep teams clearing the pistes");

  // Skiers on the mountain, and new arrivals who ride a valley lift first.
  const skiers = Math.max(0, curve(SKIERS, h) * (1 - 0.05 * foehn) * (1 + sn));
  const arrivals = Math.max(0, (curve(SKIERS, h + 0.25) - curve(SKIERS, h - 0.25)) * 2);
  const rides = skiers * RIDES_PER_HOUR;

  // Pass 1: wind, policy, state, speed.
  const lifts: LiftView[] = prev.lifts.map((p, i) => {
    const l = LIFTS[i];
    const g = 1 + ou(p.g - 1, dt, 60, 0.045, rand);
    const wind = U * l.exposure * g;
    const cross = wind * Math.abs(Math.sin(((dir + DEFLECT[i] - BEARING[i]) * Math.PI) / 180));
    let wl = p.wl;
    let calm = p.calm;
    if (cross > HOLD_WIND) {
      wl = 2;
      calm = 0;
    } else if (cross > WATCH_WIND && wl < 1) {
      wl = 1;
      calm = 0;
    } else if (wl === 2) {
      calm = cross < UP_TO_REDUCED ? calm + dt : 0;
      if (calm >= CALM_S) {
        wl = 1;
        calm = 0;
      }
    } else if (wl === 1) {
      calm = cross < UP_TO_FULL ? calm + dt : 0;
      if (calm >= CALM_S) {
        wl = 0;
        calm = 0;
      }
    }

    const cold = topTemp(i, tSummit) <= COLD_CLOSE ? `Too cold, ${topTemp(i, tSummit).toFixed(0)} °C at the top` : null;
    const why = !dayOpen ? "Outside opening hours" : (plannedClosure(i, t) ?? cold);
    let estopUntil = p.estopUntil !== null && p.estopUntil > t ? p.estopUntil : null;
    const hazard = l.type === "gondola" ? 0 : 1 / 26000;
    if (!quiet && scMin === null && !why && estopUntil === null && running(p) && rand() < hazard * dt) estopUntil = t + 90 + Math.round(rand() * 240);
    const cap = Math.max(wl, p.manual === "hold" ? 2 : p.manual === "reduced" ? 1 : 0);
    const state: LiftState = why ? "closed" : estopUntil !== null ? "stopped" : cap === 2 ? "hold" : cap === 1 ? "reduced" : "full";
    const targetSpeed = state === "full" ? l.speed : state === "reduced" ? l.speed * REDUCED : 0;
    const speed = state === "stopped" ? 0 : p.speed + clamp(targetSpeed - p.speed, -0.6 * dt, 0.3 * dt);
    const avail = (l.cap * speed) / l.speed;

    // Events for this lift.
    const name = liftLabel(i);
    if (!why || p.state !== "closed") {
      if (wl === 1 && p.wl === 0) log("watch", `${name} to reduced speed`, `Crosswind ${cross.toFixed(1)} m/s at tower ${l.critical}, over ${WATCH_WIND}`, i);
      if (wl === 2 && p.wl < 2) log("critical", `${name} on wind hold`, `Crosswind ${cross.toFixed(1)} m/s at tower ${l.critical}. ${p.onLine || CARRIERS[i]} carriers on the line`, i);
      if (wl === 1 && p.wl === 2) log("normal", `${name} restarted at reduced speed`, p.stopAt !== null ? `Held ${Math.round((t - p.stopAt) / 60)} min, carriers coming in` : undefined, i);
      if (wl === 0 && p.wl === 1) log("normal", `${name} back to full speed`, `Crosswind ${cross.toFixed(1)} m/s`, i);
    }
    if (state === "stopped" && p.state !== "stopped") log("critical", `${name} emergency stop`, `${p.onLine} carriers on the line, about ${ridersOf(i, p.thr)} riders`, i);
    if (p.state === "stopped" && state !== "stopped" && p.stopAt !== null) log("normal", `${name} restarted`, `Stopped for ${span(t - p.stopAt)}`, i);
    if (state !== "closed" && p.state === "closed" && dayOpen && wasOpen) log("normal", `${name} open`, p.why === CLOSED_TODAY[i]?.reason && CLOSED_TODAY[i]?.until ? "Avalanche control done" : undefined, i);
    if (cold && !p.why?.startsWith("Too cold")) log("critical", `${name} closed by cold`, cold, i);

    const held = state === "hold" || state === "stopped";
    const onLine = state === "closed" ? (l.detach ? 0 : CARRIERS[i]) : CARRIERS[i];
    const stopAt = held ? (p.stopAt ?? t) : null;
    if (held && stopAt !== null && p.stopAt !== null && l.type === "gondola") {
      const was = prev.t - p.stopAt;
      const now = t - stopAt;
      if (was < 15 * 60 && now >= 15 * 60) log("watch", `${l.id} held 15 min`, `Evacuation teams at the line. ${CARRIERS[i]} cabins on the rope`, i);
      if (was < 30 * 60 && now >= 30 * 60) log("critical", `${l.id} held 30 min`, `Evacuation decision at ${EVAC_DECISION / 60} min`, i);
    }
    const riders = held ? (p.stopAt !== null ? p.riders : ridersOf(i, p.thr)) : state === "full" || state === "reduced" ? ridersOf(i, p.thr) : 0;
    const hours = p.hours + (state === "full" || state === "reduced" ? dt / 3600 : 0);
    const newDay = dayOf(t) !== dayOf(prev.t);
    const stops = (newDay ? 0 : p.stops) + (held && !(p.state === "hold" || p.state === "stopped") ? 1 : 0);
    return { ...p, state, why, wl, calm, g, wind, cross, speed, avail, onLine, riders, stopAt, estopUntil, hours, stops, rides: newDay ? 0 : p.rides };
  });

  // Pass 2: demand. Stopped lifts send their skiers to the alternative, or spread them over the lifts that run.
  const tf = lifts.map((_, i) => curve(LIFTS[i].base ? BASE_TF : UPPER_TF, h));
  const weight = lifts.map((v, i) => (v.state === "closed" ? 0 : LIFTS[i].cap * LIFTS[i].attract * tf[i]));
  const total = weight.reduce((a, w) => a + w, 0) || 1;
  const demand = weight.map((w, i) => (rides * w) / total + arrivals * (ARRIVAL_SHARE[LIFTS[i].id] ?? 0));
  const moving = lifts.map((v) => running(v));
  const movingWeight = weight.reduce((a, w, i) => a + (moving[i] ? w : 0), 0) || 1;
  const spill = lifts.map(() => 0);
  lifts.forEach((v, i) => {
    if (v.state !== "hold" && v.state !== "stopped") return;
    const d = demand[i];
    demand[i] = 0;
    const alt = LIFTS[i].alt ? LIFT_INDEX[LIFTS[i].alt!] : -1;
    const toAlt = alt >= 0 && moving[alt] ? 0.92 : 0;
    if (toAlt) spill[alt] += d * toAlt;
    weight.forEach((w, j) => {
      if (moving[j]) spill[j] += (d * (1 - toAlt) * w) / movingWeight;
    });
  });

  // Pass 3: queues, throughput, power.
  const leftQueue = lifts.map(() => 0);
  const out = lifts.map((v, i) => {
    const l = LIFTS[i];
    const p = prev.lifts[i];
    const lambda0 = demand[i] + spill[i];
    const balk = 1 - clamp(((p.wait ?? 0) - 20) / 40, 0, 0.3);
    const lambda = lambda0 * balk;
    let queue = p.queue;
    let thr = 0;
    let wait: number | null = null;
    if (running(v) && v.avail > 1) {
      queue = Math.max(0, queue + ((lambda - v.avail) * dt) / 3600);
      if ((p.wait ?? 0) > 20) queue -= (queue * dt) / 3600;
      thr = queue > 1 ? v.avail : Math.min(lambda, v.avail);
      const rho = Math.min(1, lambda / v.avail);
      wait = ((queue + (v.avail / 60) * (0.6 + 3.6 * rho * rho)) / v.avail) * 60;
    } else if (v.state === "closed") {
      queue = 0;
    } else {
      const leave = queue * Math.min(1, dt / 180);
      queue -= leave;
      leftQueue[i] = leave;
    }
    const pFric = 0.35 * 0.000245 * l.cap * (l.altTop - l.altBottom) + (l.type === "gondola" ? 60 : l.type === "chair" ? 25 : 15);
    const power = v.state === "closed" ? 0 : Math.max(running(v) ? 0 : 4, (pFric * v.speed) / l.speed + 0.000245 * thr * (l.altTop - l.altBottom)) * (1 + 0.008 * gauss(rand));
    const qAlarm = wait !== null && (p.qAlarm ? wait > 10 : wait > QUEUE_WATCH);
    if (qAlarm && !p.qAlarm) log("watch", `Queue at ${l.id} ${l.name} over ${QUEUE_WATCH} min`, `${Math.round(queue)} skiers waiting at the bottom station`, i);
    if (!qAlarm && p.qAlarm && wait !== null) log("normal", `Queue at ${l.id} back under 10 min`, undefined, i);
    return { ...v, demand: lambda, thr, queue, wait, power, qAlarm: wait === null ? false : qAlarm, rides: v.rides + (thr * dt) / 3600 };
  });
  leftQueue.forEach((leave, i) => {
    const alt = LIFTS[i].alt ? LIFT_INDEX[LIFTS[i].alt!] : -1;
    if (leave > 0 && alt >= 0 && running(out[alt])) out[alt] = { ...out[alt], queue: out[alt].queue + leave * 0.85 };
  });
  // Once a lift runs again, skiers who queued at its alternative walk back to it.
  out.forEach((v, i) => {
    const alt = LIFTS[i].alt ? LIFT_INDEX[LIFTS[i].alt!] : -1;
    if (alt < 0 || !running(v) || !running(out[alt])) return;
    if ((out[alt].wait ?? 0) < (v.wait ?? 0) + 5) return;
    const move = out[alt].queue * 0.6 * Math.min(1, dt / 900);
    out[alt] = { ...out[alt], queue: out[alt].queue - move };
    out[i] = { ...out[i], queue: out[i].queue + move };
  });

  // Totals.
  const scans = out.reduce((a, v) => a + v.thr, 0);
  const waited = out.filter((v) => v.wait !== null && v.thr > 0);
  const avgWait = waited.length ? waited.reduce((a, v) => a + (v.wait ?? 0) * v.thr, 0) / (waited.reduce((a, v) => a + v.thr, 0) || 1) : 0;

  // Snowmaking runs all night and on a few slopes by day, while it is cold enough.
  const tMid = (tBase + tSummit) / 2;
  const night = tod(t) < 8 * 3600 || tod(t) >= 17 * 3600;
  const plan = night ? 160 : 42;
  const gunsTarget = plan * clamp((-1.5 - tMid) / 3.5, 0, 1);
  const guns = prev.guns + (gunsTarget - prev.guns) * Math.min(1, dt / 600);
  const water = guns * 7.2 * (1 + 0.015 * gauss(rand));
  const gunsPaused = !night && gunsTarget < plan * 0.5;
  if (gunsPaused && !prev.gunsPaused) log("watch", "Snowmaking paused on the lower slopes", `Too warm, ${tMid.toFixed(1)} °C at mid-mountain`);
  if (!gunsPaused && prev.gunsPaused && !night) log("normal", "Snowmaking back on", `${Math.round(gunsTarget)} guns planned`);

  // Slow panels.
  const minute = Math.floor(t / 60) > Math.floor(prev.t / 60);
  const sectorTick = Math.floor(t / 300) > Math.floor(prev.t / 300);
  const weatherTick = Math.floor(t / 600) > Math.floor(prev.t / 600);
  const bySector = SECTORS.map(() => 0);
  out.forEach((v, i) => (bySector[LIFTS[i].sector] += v.thr));
  const sum = bySector.reduce((a, v) => a + v, 0);
  const a = Math.min(1, dt / 900);
  const sectorMix = sum > 0 ? prev.sectorMix.map((m, s) => m + (bySector[s] / sum - m) * a) : prev.sectorMix;
  const mixSum = sectorMix.reduce((x, v) => x + v, 0) || 1;
  const sectors = sectorTick ? sectorMix.map((m) => Math.round((skiers * m) / mixSum)) : prev.sectors;

  let heat = prev.heat;
  if (dayOf(t) !== dayOf(prev.t)) heat = emptyHeat();
  else if (minute) {
    const col = HEAT_HOURS.indexOf(Math.floor(h));
    if (col >= 0) {
      heat = heat.map((row, i) => {
        const w = out[i].wait;
        if (w === null) return row;
        const cur = row[col];
        if (cur !== null && cur >= w) return row;
        const next = row.slice();
        next[col] = w;
        return next;
      });
    }
  }

  let marks = prev.marks;
  out.forEach((v, i) => {
    const p = prev.lifts[i];
    if (LIFTS[i].type === "gondola" && p.wl === 2 && v.wl === 1) marks = [...marks, { t, lift: i, label: `${LIFTS[i].id} line check after wind hold` }];
  });

  const fr: Frame = {
    t,
    k: prev.k + 1,
    dt,
    lifts: out,
    U,
    un,
    dir,
    dn,
    foehn,
    tBase,
    tSummit,
    tn,
    snow,
    aval,
    skiers,
    sn,
    scans,
    avgWait,
    guns,
    water,
    gunsPaused,
    sectors,
    sectorMix,
    heat,
    weather: weatherTick || aval !== prev.aval ? { snow, tBase, tSummit, aval } : prev.weather,
    rev: {
      sector: prev.rev.sector + (sectorTick ? 1 : 0),
      weather: prev.rev.weather + (weatherTick || aval !== prev.aval ? 1 : 0),
      minute: prev.rev.minute + (minute ? 1 : 0),
    },
    scMin,
    marks,
  };
  return { fr, events };
}

function minuteRow(fr: Frame): MinuteRow {
  const mw: [number, number, number, number] = [0, 0, 0, 0];
  fr.lifts.forEach((v, i) => {
    const k = LIFTS[i].type === "gondola" ? 0 : LIFTS[i].type === "chair" ? 1 : 2;
    mw[k] += v.power / 1000;
  });
  mw[3] = (fr.guns * 21 + fr.water * 1.1) / 1000;
  const open = fr.lifts.filter((v) => running(v)).length;
  return {
    t: Math.floor(fr.t / 60) * 60,
    cross: fr.lifts.map((v) => v.cross),
    speed: fr.lifts.map((v) => v.speed),
    power: fr.lifts.map((v) => v.power),
    U: fr.U,
    dir: fr.dir,
    skiers: fr.skiers,
    scans: fr.scans,
    avgWait: fr.avgWait,
    maxCross: Math.max(...fr.lifts.map((v) => (v.state === "closed" ? 0 : v.cross))),
    open,
    alarms: activeAlarms(fr).length,
    guns: fr.guns,
    water: fr.water,
    mw,
    aval: fr.aval,
    snow: fr.snow,
  };
}

// ---------------------------------------------------------------- state

function push(s: SkiState, fr: Frame, events: Omit<LogEntry, "id">[], keepFrame: boolean): SkiState {
  const prev = s.frames[s.frames.length - 1];
  let minutes = s.minutes;
  if (Math.floor(fr.t / 60) > Math.floor(prev.t / 60)) {
    minutes = minutes.length >= MINUTE_CAP ? minutes.slice(minutes.length - MINUTE_CAP + 1) : minutes.slice();
    minutes.push(minuteRow(fr));
  }
  let frames: Frame[];
  if (keepFrame) {
    frames = s.frames.length >= FRAME_CAP ? s.frames.slice(s.frames.length - FRAME_CAP + 1) : s.frames.slice();
    frames.push(fr);
  } else frames = [fr];
  let seq = s.seq;
  const log = events.length ? [...events.map((e) => ({ ...e, id: `e${++seq}` })).reverse(), ...s.log].slice(0, LOG_CAP) : s.log;
  return { ...s, frames, minutes, log, seq };
}

/** A day of history up to `startTod` today, then live ticks. */
export function createSki(seed: number, startTod = START, scenario = false): SkiState {
  const t0 = startTod - DAY;
  let s: SkiState = { seed, frames: [initialFrame(t0)], minutes: [], log: [], sc: null, seq: 0 };
  const coarse = Math.floor((DAY - 1800) / 60);
  for (let k = 0; k < coarse; k++) {
    const prev = s.frames[s.frames.length - 1];
    const { fr, events } = advance(prev, 60, rng(seed * 7919 + k * 104729 + 17), null, prev.t < -3600);
    s = push(s, fr, events, false);
  }
  for (let k = 0; k < 180; k++) {
    const prev = s.frames[s.frames.length - 1];
    const { fr, events } = advance(prev, LIVE_DT, rng(seed * 7919 + (coarse + k) * 104729 + 17), null, false);
    s = push(s, fr, events, true);
  }
  return scenario ? { ...s, sc: { k: 0 } } : s;
}

export function startScenario(seed: number): SkiState {
  return createSki(seed, SCENARIO_START, true);
}

export function stepSki(s: SkiState): SkiState {
  const prev = s.frames[s.frames.length - 1];
  const rand = rng(s.seed * 7919 + (prev.k + 5000) * 104729);
  if (s.sc) {
    const k = s.sc.k + 1;
    const { fr, events } = advance(prev, SCEN_DT, rand, k, false);
    const next = push(s, fr, events, true);
    return k >= SCENARIO_TICKS ? normalize(next) : { ...next, sc: { k } };
  }
  const { fr, events } = advance(prev, LIVE_DT, rand, null, false);
  return push(s, fr, events, true);
}

/** Ends the scenario: the front clears, operator settings reset and the lifts step back up on the next tick. */
export function normalize(s: SkiState): SkiState {
  const last = s.frames[s.frames.length - 1];
  const lifts = last.lifts.map((v): LiftView => ({ ...v, manual: "full", wl: 0, calm: 0 }));
  const fr: Frame = { ...last, lifts, foehn: Math.min(last.foehn, 0.05), scMin: null, aval: 2, weather: { ...last.weather, aval: 2 } };
  const ended: Omit<LogEntry, "id"> = { t: last.t, status: "normal", title: "Scenario ended, normal running", detail: "Föhn front cleared the summit" };
  const frames = s.frames.slice(0, -1).concat(fr);
  return { ...s, frames, sc: null, log: [{ ...ended, id: `e${s.seq + 1}` }, ...s.log].slice(0, LOG_CAP), seq: s.seq + 1 };
}

/** The operator sets a lift's speed stage. Wind policy can still hold it lower. */
export function setStage(s: SkiState, lift: number, stage: Stage): SkiState {
  const last = s.frames[s.frames.length - 1];
  if (last.lifts[lift].manual === stage) return s;
  const lifts = last.lifts.map((v, i) => (i === lift ? { ...v, manual: stage } : v));
  const fr: Frame = { ...last, lifts };
  const word = stage === "full" ? "full speed" : stage === "reduced" ? "reduced speed" : "hold";
  const entry: LogEntry = { id: `e${s.seq + 1}`, t: last.t, status: stage === "hold" ? "watch" : "normal", title: `${liftLabel(lift)} set to ${word}`, detail: "By the operator from the lift card", lift };
  return { ...s, frames: s.frames.slice(0, -1).concat(fr), log: [entry, ...s.log].slice(0, LOG_CAP), seq: s.seq + 1 };
}

// ---------------------------------------------------------------- readings for panels

export interface SensorReading {
  name: string;
  speed: number;
  critical: boolean;
}

/** Wind at each anemometer on a lift. Deterministic jitter so the list does not flicker. */
export function sensorReadings(i: number, v: LiftView, t: number): SensorReading[] {
  return SENSORS[i].map((s, k) => ({
    name: s.name,
    speed: v.wind * s.factor * (1 + 0.03 * Math.sin(t / 37 + k * 1.7 + i)),
    critical: !!s.critical,
  }));
}

export const inspectLimit = (i: number) => INSPECT_LIMIT[LIFTS[i].type];

/** Six lifts closest to their inspection limit, closest first. */
export function nearestInspection(lifts: LiftView[]): number[] {
  return lifts
    .map((v, i) => ({ i, r: v.hours / inspectLimit(i) }))
    .sort((a, b) => b.r - a.r)
    .slice(0, 6)
    .map((x) => x.i);
}

export interface Headline {
  status: Status;
  title: string;
  detail: string;
}

export function headline(fr: Frame): Headline {
  const wind = `Summit wind ${fr.U.toFixed(0)} m/s from the ${compassWord(fr.dir)}`;
  if (tod(fr.t) < OPEN_AT || tod(fr.t) >= CLOSE_AT) return { status: "offline", title: "Lifts closed for the night", detail: `${wind}. Snowmaking on ${Math.round(fr.guns)} guns` };
  const held = fr.lifts.map((v, i) => ({ v, i })).filter(({ v }) => v.state === "hold");
  const stopped = fr.lifts.map((v, i) => ({ v, i })).filter(({ v }) => v.state === "stopped");
  const reduced = fr.lifts.filter((v) => v.state === "reduced").length;
  if (held.length) {
    const { v, i } = held[0];
    const since = v.stopAt !== null ? span(fr.t - v.stopAt) : "0:00";
    return {
      status: "critical",
      title: `${liftLabel(i)} on wind hold`,
      detail: `Crosswind ${v.cross.toFixed(1)} m/s. Held ${since} with ${v.onLine} carriers on the line${reduced ? `. ${reduced} more at reduced speed` : ""}`,
    };
  }
  if (stopped.length) {
    const { v, i } = stopped[0];
    return { status: "critical", title: `${liftLabel(i)} emergency stop`, detail: `Stopped ${v.stopAt !== null ? span(fr.t - v.stopAt) : "0:00"}. ${v.onLine} carriers on the line` };
  }
  if (reduced) return { status: "watch", title: `${reduced} ${reduced === 1 ? "lift" : "lifts"} at reduced speed`, detail: wind };
  if (fr.foehn > 0.2) return { status: "watch", title: "Föhn wind building at the summit", detail: wind };
  return { status: "normal", title: "All open lifts at full speed", detail: wind };
}
