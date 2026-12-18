/**
 * Follow the sun: the clock, exchange sessions, local business hours and simulated index moves.
 * Pure functions, no React. Everything is derived from the simulated UTC time `t`, so the
 * scrubber can jump anywhere and the same moment always looks the same.
 */

import { rng } from "@/lib/data";
import { COUNTRIES, weekendOf } from "./FollowTheSun.geo";
import { COUNTRY_EXCHANGE, EXCHANGE_BY_ID, EXCHANGES, HANDOVERS, type Exchange } from "./FollowTheSun.markets";

export const TICK_MS = 250;
const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

/* ---------------------------------------------------------------- local time */

const formats = new Map<string, Intl.DateTimeFormat>();
const offsets = new Map<string, number>();

/** UTC offset of a time zone at `t`, in ms. Cached per quarter hour, which is when offsets change. */
function offsetMs(zone: string, t: number): number {
  const bucket = Math.floor(t / 900_000);
  const key = `${zone}|${bucket}`;
  const hit = offsets.get(key);
  if (hit !== undefined) return hit;
  let f = formats.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
    formats.set(zone, f);
  }
  const at = bucket * 900_000;
  const p: Record<string, number> = {};
  for (const part of f.formatToParts(at)) if (part.type !== "literal") p[part.type] = Number(part.value);
  const local = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute);
  const value = local - Math.floor(at / MINUTE) * MINUTE;
  if (offsets.size > 40_000) offsets.clear();
  offsets.set(key, value);
  return value;
}

export interface Local {
  /** Local date as days since 1 January 1970. */
  day: number;
  /** Minutes after local midnight. */
  minute: number;
  /** 0 is Sunday. */
  weekday: number;
}

function localAt(zone: string, t: number): Local {
  const lt = t + offsetMs(zone, t);
  const day = Math.floor(lt / DAY);
  return { day, minute: Math.floor((lt - day * DAY) / MINUTE), weekday: (((day + 4) % 7) + 7) % 7 };
}

/** UTC time of a local clock reading. */
export function utcOf(zone: string, day: number, minute: number): number {
  const guess = day * DAY + minute * MINUTE;
  return guess - offsetMs(zone, guess - offsetMs(zone, guess));
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");

export const clockText = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
export const weekdayName = (weekday: number) => WEEKDAYS[weekday];
export const dayLabel = (day: number) => {
  const d = new Date(day * DAY);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
const isoDay = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

/** "Wed 17 Dec, 14:05 UTC" */
export function utcStamp(t: number, seconds = false): string {
  const d = new Date(t);
  const time = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${seconds ? `:${pad(d.getUTCSeconds())}` : ""}`;
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${time} UTC`;
}

/** "2h 14m", "14m", or "14m 05s" when `seconds`. */
export function countdown(ms: number, seconds = false): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0) return `${h}h ${pad(m)}m`;
  if (seconds) return `${m}m ${pad(s)}s`;
  return m > 0 ? `${m}m` : "under 1m";
}

/* ---------------------------------------------------------------- trading window */

/**
 * The scrubber covers one global trading day: 22:00 UTC the evening before to 22:00 UTC,
 * which takes in Sydney's open and New York's close in every season.
 */
const WINDOW_OFFSET = 2 * HOUR;

export const windowDay = (t: number) => Math.floor((t + WINDOW_OFFSET) / DAY);
export const windowStart = (day: number) => day * DAY - WINDOW_OFFSET;

/* ---------------------------------------------------------------- exchanges */

export type MarketPhase = "pre" | "open" | "lunch" | "post" | "closed";

interface Session {
  /** Local date of the session. */
  day: number;
  /** UTC start and end of each part of the session. */
  parts: [number, number][];
  /** Trading minutes in the whole session. */
  minutes: number;
}

const trades = (ex: Exchange, weekday: number) => ex.days.includes(weekday);

function sessionOn(ex: Exchange, day: number): Session {
  const parts = ex.sessions.map(([a, b]) => [utcOf(ex.zone, day, a), utcOf(ex.zone, day, b)] as [number, number]);
  return { day, parts, minutes: ex.sessions.reduce((n, [a, b]) => n + b - a, 0) };
}

/** The latest session that has started by `t`, or the one before when today has not opened yet. */
function latestSession(ex: Exchange, t: number): Session {
  const today = localAt(ex.zone, t).day;
  for (let d = today; d > today - 8; d--) {
    if (!trades(ex, (((d + 4) % 7) + 7) % 7)) continue;
    const s = sessionOn(ex, d);
    if (s.parts[0][0] <= t) return s;
  }
  return sessionOn(ex, today);
}

function nextSession(ex: Exchange, t: number): Session {
  const today = localAt(ex.zone, t).day;
  for (let d = today; d < today + 9; d++) {
    if (!trades(ex, (((d + 4) % 7) + 7) % 7)) continue;
    const s = sessionOn(ex, d);
    if (s.parts[0][0] > t) return s;
  }
  return sessionOn(ex, today + 1);
}

export interface MarketStatus {
  ex: Exchange;
  phase: MarketPhase;
  /** The next open, close, lunch break or reopening. */
  next: { kind: "open" | "close" | "lunch" | "resume"; at: number };
  /** The session the index move belongs to. */
  session: Session;
  /** Trading minutes done in that session. */
  done: number;
  /** Simulated index move against the previous close, as a fraction. */
  move: number;
  /** Simulated index level. */
  level: number;
  local: Local;
  /** True when `session` falls on the scenario's sell-off day. */
  selloff: boolean;
}

function marketAt(ex: Exchange, t: number, selloffDay: number | null): MarketStatus {
  const local = localAt(ex.zone, t);
  const session = latestSession(ex, t);
  const { parts } = session;
  let phase: MarketPhase = "closed";
  let next: MarketStatus["next"] | null = null;
  let done = 0;
  const started = parts[0][0] <= t;
  if (started && session.day === local.day) {
    for (let i = 0; i < parts.length; i++) {
      const [a, b] = parts[i];
      if (t < a) {
        phase = "lunch";
        next = { kind: "resume", at: a };
        break;
      }
      if (t < b) {
        phase = "open";
        done += (t - a) / MINUTE;
        next = { kind: i < parts.length - 1 ? "lunch" : "close", at: b };
        break;
      }
      done += (b - a) / MINUTE;
    }
    if (!next) phase = "post";
  } else if (started) {
    done = session.minutes;
    phase = "closed";
  }
  if (!started) done = 0;
  if (!next) next = { kind: "open", at: nextSession(ex, t).parts[0][0] };
  if (phase === "closed" && trades(ex, local.weekday) && next.at - t < 24 * HOUR && localAt(ex.zone, next.at).day === local.day) phase = "pre";
  if (phase === "post" || phase === "closed" || phase === "pre") done = started ? session.minutes : 0;
  const selloff = selloffDay !== null && session.day === selloffDay;
  const path = pathFor(ex, session, selloff);
  const i = Math.max(0, Math.min(path.n, done));
  const lo = Math.floor(i);
  const frac = i - lo;
  const lp = lo >= path.n ? path.logp[path.n] : path.logp[lo] * (1 - frac) + path.logp[lo + 1] * frac;
  const level = started ? path.prev * Math.exp(lp) : path.prev;
  return { ex, phase, next, session, done: started ? i : 0, move: started ? Math.exp(lp) - 1 : 0, level, local, selloff };
}

export function marketsAt(t: number, selloffDay: number | null): MarketStatus[] {
  return EXCHANGES.map((ex) => marketAt(ex, t, selloffDay));
}

/** Exchanges whose first session of the day starts after `from` and at or before `to`. */
function opensBetween(from: number, to: number): string[] {
  if (to <= from || to - from > 6 * HOUR) return [];
  const out: string[] = [];
  for (const ex of EXCHANGES) {
    const today = localAt(ex.zone, to).day;
    for (const d of [today - 1, today]) {
      if (!trades(ex, (((d + 4) % 7) + 7) % 7)) continue;
      const open = utcOf(ex.zone, d, ex.sessions[0][0]);
      if (open > from && open <= to) out.push(ex.id);
    }
  }
  return out;
}

/* ---------------------------------------------------------------- simulated index paths */

/** How hard the scripted sell-off hits each exchange, as a fraction of its index. */
const SHOCK: Record<string, number> = {
  syd: -0.005,
  tyo: -0.029,
  sin: -0.016,
  sha: -0.022,
  hkg: -0.032,
  bom: -0.019,
  ruh: -0.012,
  jnb: -0.018,
  fra: -0.024,
  lon: -0.02,
  gru: -0.015,
  nyc: -0.017,
};

interface Path {
  n: number;
  /** Log price against the previous close at each trading minute, 0 to n. */
  logp: Float64Array;
  /** Simulated volume per trading minute. */
  vol: Float64Array;
  prev: number;
}

const paths = new Map<string, Path>();

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function gauss(r: () => number): number {
  return (r() + r() + r() + r() + r() + r() - 3) / 0.7071;
}

function pathFor(ex: Exchange, session: Session, selloff: boolean): Path {
  const key = `${ex.id}:${session.day}:${selloff ? 1 : 0}`;
  const hit = paths.get(key);
  if (hit) return hit;
  const r = rng(hash(`${ex.id}:${session.day}`));
  const n = Math.max(1, session.minutes);
  const seed = hash(ex.id) / 4294967296;
  const prev = ex.level * Math.exp(0.035 * Math.sin(session.day * 0.21 + seed * 6.3) + 0.018 * Math.sin(session.day * 0.057 + seed * 11));
  const step = (ex.vol / Math.sqrt(n)) * 0.95;
  const logp = new Float64Array(n + 1);
  const vol = new Float64Array(n + 1);
  const shock = selloff ? Math.log(1 + (SHOCK[ex.id] ?? -0.015)) : 0;
  let x = gauss(r) * ex.vol * (selloff ? 0.15 : 0.3) + shock * 0.55;
  logp[0] = x;
  for (let i = 1; i <= n; i++) {
    const p = i / n;
    const drift = selloff ? (p < 0.4 ? (shock * 0.45) / (0.4 * n) : (-shock * 0.08) / (0.6 * n)) : 0;
    x += gauss(r) * step * (selloff ? 0.8 : 1) + drift - (selloff ? 0 : x * 0.0008);
    logp[i] = x;
  }
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const u = 1 + 1.4 * (Math.exp(-p * 9) + Math.exp(-(1 - p) * 11));
    vol[i] = (ex.level / 40) * u * (0.7 + r() * 0.6) * (selloff ? 2.1 + Math.exp(-p * 4) : 1);
  }
  if (paths.size > 600) paths.clear();
  const path = { n, logp, vol, prev };
  paths.set(key, path);
  return path;
}

export interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** Five-minute candles of the market's latest session, up to now, stamped in the exchange's local time. */
export function candlesOf(m: MarketStatus): Candle[] {
  const { ex, session } = m;
  const path = pathFor(ex, session, m.selloff);
  const upto = Math.min(path.n, Math.floor(m.done));
  const out: Candle[] = [];
  const date = isoDay(session.day);
  const localMinute = (i: number) => {
    let rest = i;
    for (const [a, b] of ex.sessions) {
      if (rest < b - a) return a + rest;
      rest -= b - a;
    }
    const last = ex.sessions[ex.sessions.length - 1];
    return last[1];
  };
  for (let s = 0; s < upto; s += 5) {
    const e = Math.min(s + 5, upto);
    let hi = -Infinity;
    let lo = Infinity;
    let v = 0;
    for (let i = s; i <= e; i++) {
      const p = path.logp[i];
      if (p > hi) hi = p;
      if (p < lo) lo = p;
      if (i < e) v += path.vol[i];
    }
    const lm = localMinute(s);
    const px = (lp: number) => Math.round(path.prev * Math.exp(lp) * 100) / 100;
    out.push({ time: `${date} ${clockText(lm)}`, open: px(path.logp[s]), high: px(hi), low: px(lo), close: px(path.logp[e]), volume: Math.round(v * 10) / 10 });
  }
  return out;
}

/* ---------------------------------------------------------------- countries */

export type BusinessState = "rest" | "before" | "open" | "lunch" | "after";

export const STATE_ORDER: BusinessState[] = ["rest", "before", "open", "lunch", "after"];

const OFFICE: [number, number][] = [[9 * 60, 17 * 60]];
const DAWN = 7 * 60;
const DUSK = 20 * 60;

/** Local business state of a country: office hours, or its exchange's session where it has one. */
export function businessState(id: string, zone: string, t: number): { state: BusinessState; local: Local; weekend: boolean } {
  const local = localAt(zone, t);
  const ex = COUNTRY_EXCHANGE.get(id);
  const weekend = ex ? !ex.days.includes(local.weekday) : weekendOf(id).includes(local.weekday);
  if (weekend) return { state: "rest", local, weekend };
  const sessions = ex ? ex.sessions : OFFICE;
  const m = local.minute;
  const open = sessions[0][0];
  const close = sessions[sessions.length - 1][1];
  let state: BusinessState;
  if (m < Math.min(DAWN, open) || m >= Math.max(DUSK, close)) state = "rest";
  else if (m < open) state = "before";
  else if (m >= close) state = "after";
  else state = sessions.some(([a, b]) => m >= a && m < b) ? "open" : "lunch";
  return { state, local, weekend };
}

/** Business state of every map entity, as one character per entity so changes are cheap to spot. */
export function countryStates(t: number): string {
  let s = "";
  for (const [id, , zone] of COUNTRIES) s += STATE_ORDER.indexOf(businessState(id, zone, t).state);
  return s;
}

/* ---------------------------------------------------------------- clock */

export type SpeedId = "1" | "60" | "600" | "3600";

interface Run {
  from: number;
  to: number;
  /** Seconds of the 60-second scenario played so far. */
  elapsed: number;
}

export interface Clock {
  t: number;
  playing: boolean;
  speed: SpeedId;
  run: Run | null;
  /** Local date of the scripted sell-off, kept after the run ends so the day can be replayed. */
  selloff: number | null;
  /** Real milliseconds of play so far. Pulses fade on this clock, whatever the speed. */
  real: number;
  /** When each handover line last pulsed, on the `real` clock, keyed by the exchange that opened. */
  pulses: Record<string, number>;
}

export const SCENARIO_SECONDS = 60;
const PULSE_MS = 3200;

export function createClock(now: number): Clock {
  return { t: Math.floor(now / 1000) * 1000, playing: true, speed: "60", run: null, selloff: null, real: 0, pulses: {} };
}

export function step(c: Clock): Clock {
  if (!c.playing) return c;
  const real = c.real + TICK_MS;
  let t: number;
  let run = c.run;
  if (run) {
    const elapsed = Math.min(SCENARIO_SECONDS, run.elapsed + TICK_MS / 1000);
    t = run.from + (run.to - run.from) * (elapsed / SCENARIO_SECONDS);
    run = elapsed >= SCENARIO_SECONDS ? null : { ...run, elapsed };
  } else t = c.t + TICK_MS * Number(c.speed);
  const opened = opensBetween(c.t, t);
  let pulses = c.pulses;
  if (opened.length) {
    pulses = { ...pulses };
    for (const id of opened) pulses[id] = real;
  }
  return { ...c, t, run, real, pulses };
}

/** The sell-off replays a whole trading day in 60 seconds: the next Monday to Thursday, so every exchange trades. */
export function startRun(c: Clock): Clock {
  let day = windowDay(c.t);
  while (![1, 2, 3, 4].includes((((day + 4) % 7) + 7) % 7)) day++;
  const nyc = EXCHANGE_BY_ID.get("nyc")!;
  const from = windowStart(day) + 30 * MINUTE;
  const to = utcOf(nyc.zone, day, nyc.sessions[0][1]) + 20 * MINUTE;
  return { ...c, t: from, playing: true, run: { from, to, elapsed: 0 }, selloff: day, pulses: {} };
}

/** Handover lines into an exchange that opened within the last pulse, with how far the pulse has faded (1 fresh, 0 gone). */
export function pulseLevels(c: Clock): Map<string, number> {
  const out = new Map<string, number>();
  for (const [from, to] of HANDOVERS) {
    const at = c.pulses[to];
    if (at === undefined) continue;
    const age = c.real - at;
    if (age >= 0 && age < PULSE_MS) out.set(`${from}-${to}`, 1 - age / PULSE_MS);
  }
  return out;
}
