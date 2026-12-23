/**
 * The Live view: a replay of one real day of California earthquakes, 14 April 2025 Pacific time, from USGS ComCat.
 * Pure functions, no React.
 *
 * One tick is half a second of wall time, and the replay clock moves `speed` times as fast. The seismograph is a
 * model: each quake, as it appears, sends P and S waves to four stations at real speed.
 */

import { rng } from "@/lib/data";
import { countyAt, distanceKm, project, STATIONS, type Point } from "@/components/dashboards/EarthquakeWatch.geo";
import { REPLAY_DAY, REPLAY_EVENTS, REPLAY_PLACE_OF, REPLAY_PLACES } from "@/components/dashboards/EarthquakeWatch.replay";
import { V_P, V_S } from "@/components/dashboards/EarthquakeWatch.model";

export const TICK_MS = 500;
const DT = TICK_MS / 1000;
/** Seismograph samples pushed per tick. */
export const SAMPLES = 6;
export const TRACE_LEN = 240;
export const TRACE_SECONDS = (TRACE_LEN / SAMPLES) * DT;
/** Wall seconds a quake keeps shaking the seismograph. */
const TRACE_MEMORY = 200;
const DAY = 86400;

export interface Quake extends Point {
  id: number;
  /** Seconds after midnight, Pacific time. */
  t: number;
  mag: number;
  depth: number;
  place: string;
  county: string;
  /** Index into FAULTS of the nearest mapped fault within 10 km, or -1. */
  fault: number;
  /** Did You Feel It? reports. */
  felt: number;
}

/** Every quake of the day, oldest first. */
export const QUAKES: Quake[] = [];
for (let i = 0, k = 0; i < REPLAY_EVENTS.length; i += 7, k++) {
  const p = { x: REPLAY_EVENTS[i + 1] / 10, y: REPLAY_EVENTS[i + 2] / 10 };
  QUAKES.push({
    id: k + 1,
    t: REPLAY_EVENTS[i] / 10,
    ...p,
    depth: REPLAY_EVENTS[i + 3] / 10,
    mag: REPLAY_EVENTS[i + 4] / 100,
    felt: REPLAY_EVENTS[i + 5],
    fault: REPLAY_EVENTS[i + 6],
    place: REPLAY_PLACES[REPLAY_PLACE_OF[k]],
    county: countyAt(p),
  });
}

const HEADLINE: Quake = QUAKES.reduce((a, b) => (b.mag > a.mag ? b : a));
export const REPLAY_DATE = new Date(`${REPLAY_DAY.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const ZONE = REPLAY_DAY.zone;
/** The replay starts ten minutes before the day's largest quake. */
const START = Math.max(0, HEADLINE.t - 600);

export const STATION_POINTS: Point[] = STATIONS.map((s) => project(s.lat, s.lon));

export interface Shown {
  q: Quake;
  /** Wall seconds when it appeared. */
  wall: number;
}

export interface ReplayState {
  tick: number;
  /** Replay clock, seconds after midnight. */
  t: number;
  /** How many quakes have appeared. */
  n: number;
  /** Wall seconds since the replay started. */
  wall: number;
  seed: number;
  /** Quakes still ringing on the seismograph. */
  ringing: Shown[];
  trace: number[][];
  /** Largest swing per station over the last second, from 0 to 0.95. */
  peaks: number[];
}

export function clock(t: number): string {
  const s = ((Math.floor(t) % DAY) + DAY) % DAY;
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export function ago(seconds: number): string {
  if (seconds < 60) return `${Math.max(0, Math.floor(seconds))} s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  return `${Math.floor(seconds / 3600)} h ago`;
}

/* Seismograph. */

type Rand = () => number;
const NOISE = 0.22;

/**
 * One seismograph sample. Each arriving wave adds an oscillation under a decaying envelope. The display gain is
 * soft-limited on the total envelope, so a strong quake fills the trace's lane without turning into a square wave.
 */
function signal(ringing: Shown[], st: Point, time: number, r: Rand): number {
  let sum = (r() - 0.5) * 2 * NOISE * 0.7 + NOISE * 0.3 * Math.sin(time * 1.3);
  let envelope = NOISE;
  for (const { q, wall } of ringing) {
    const age = time - wall;
    if (age < 0 || q.mag < 1.5) continue;
    const d = Math.hypot(distanceKm(q, st), q.depth);
    const tp = d / V_P;
    if (age < tp) continue;
    const ts = d / V_S;
    const amp = 10 ** (q.mag - 1.11 * Math.log10(d / 100) - 0.00189 * (d - 100) - 3);
    const tau = 2 + 1.5 * 10 ** (0.3 * (q.mag - 2));
    const phase = q.id * 1.7;
    const beat = 0.6 + 0.4 * Math.sin(2 * Math.PI * 0.17 * age + phase);
    const p = 0.3 * amp * Math.exp(-(age - tp) / (0.6 * tau)) * Math.min(1, (age - tp) * 4);
    const s = age >= ts ? amp * Math.exp(-(age - ts) / tau) * Math.min(1, (age - ts) * 3) : 0;
    sum += p * (0.55 * Math.sin(2 * Math.PI * 2.4 * age + phase) + 0.45 * (r() * 2 - 1));
    sum += s * beat * (0.5 * Math.sin(2 * Math.PI * 1.25 * age + phase) + 0.2 * Math.sin(2 * Math.PI * 2.1 * age + 2 * phase) + 0.3 * (r() * 2 - 1));
    envelope += p + s;
  }
  return 0.95 * Math.tanh(0.45 * envelope) * Math.max(-1, Math.min(1, sum / envelope));
}

/** Largest swing over the last second of a trace. */
const peakOf = (trace: number[]) => Math.max(...trace.slice(-SAMPLES * 2).map(Math.abs));

function samples(ringing: Shown[], from: number, r: Rand): number[][] {
  return STATION_POINTS.map((st) => Array.from({ length: SAMPLES }, (_, k) => signal(ringing, st, from + ((k + 1) * DT) / SAMPLES, r)));
}

/* Replay. */

const countUntil = (t: number) => {
  let n = 0;
  while (n < QUAKES.length && QUAKES[n].t <= t) n++;
  return n;
};

export function createReplay(seed: number): ReplayState {
  const r = rng(seed);
  const trace: number[][] = STATION_POINTS.map(() => []);
  for (let k = TRACE_LEN / SAMPLES; k > 0; k--) samples([], -k * DT, r).forEach((c, i) => trace[i].push(...c));
  return { tick: 0, t: START, n: countUntil(START), wall: 0, seed: Math.floor(r() * 2 ** 32), ringing: [], trace, peaks: trace.map(peakOf) };
}

export function step(s: ReplayState, speed: number): ReplayState {
  if (s.t >= DAY) return createReplay(s.seed);
  const r = rng(s.seed);
  const t = Math.min(DAY, s.t + DT * speed);
  let n = s.n;
  const ringing = s.ringing.filter((x) => s.wall - x.wall < TRACE_MEMORY);
  while (n < QUAKES.length && QUAKES[n].t <= t) {
    const q = QUAKES[n];
    ringing.push({ q, wall: s.wall + ((q.t - s.t) / (t - s.t || 1)) * DT });
    n++;
  }
  const fresh = samples(ringing, s.wall, r);
  const trace = s.trace.map((tr, i) => [...tr.slice(SAMPLES), ...fresh[i]]);
  return { tick: s.tick + 1, t, n, wall: s.wall + DT, seed: Math.floor(r() * 2 ** 32), ringing, trace, peaks: trace.map(peakOf) };
}

/** The quakes that have appeared so far, oldest first. */
export const shownQuakes = (s: ReplayState) => QUAKES.slice(0, s.n);

/** The quake the map's shaking rings are about: the strongest M3 or more in the last hour, unless the reader picks one. */
export function autoFocus(s: ReplayState): Quake | null {
  let best: Quake | null = null;
  for (let i = s.n - 1; i >= 0; i--) {
    const q = QUAKES[i];
    if (s.t - q.t > 3600) break;
    if (q.mag >= 3 && (!best || q.mag > best.mag)) best = q;
  }
  return best;
}

/** The latest quake worth a callout: M2.5 or more in the last hour. */
export function latestNotable(s: ReplayState): Quake | null {
  for (let i = s.n - 1; i >= 0; i--) {
    const q = QUAKES[i];
    if (s.t - q.t > 3600) return null;
    if (q.mag >= 2.5) return q;
  }
  return null;
}

export function lastHour(s: ReplayState): number {
  let n = 0;
  for (let i = s.n - 1; i >= 0 && s.t - QUAKES[i].t <= 3600; i--) n++;
  return n;
}

export function largest(s: ReplayState): Quake | null {
  let best: Quake | null = null;
  for (let i = 0; i < s.n; i++) if (!best || QUAKES[i].mag > best.mag) best = QUAKES[i];
  return best;
}

export function feltReports(s: ReplayState): number {
  let n = 0;
  for (let i = 0; i < s.n; i++) n += QUAKES[i].felt;
  return n;
}

/** Quakes per hour of the day so far, with the largest magnitude in each hour. */
export function hourly(s: ReplayState): { count: number; top: number }[] {
  const out = Array.from({ length: 24 }, () => ({ count: 0, top: 0 }));
  for (let i = 0; i < s.n; i++) {
    const h = Math.min(23, Math.floor(QUAKES[i].t / 3600));
    out[h].count += 1;
    out[h].top = Math.max(out[h].top, QUAKES[i].mag);
  }
  return out;
}

/** Quakes that appeared so far on each mapped fault. */
export function faultCounts(s: ReplayState): { counts: Map<number, number>; total: number } {
  const counts = new Map<number, number>();
  for (let i = 0; i < s.n; i++) {
    const f = QUAKES[i].fault;
    if (f >= 0) counts.set(f, (counts.get(f) ?? 0) + 1);
  }
  return { counts, total: s.n };
}

/* Magnitude and frequency. */

export interface GrCurve {
  mags: number[];
  cumulative: number[];
  fit: (number | null)[];
  b: number;
  /** Magnitude above which the catalogue is complete, by maximum curvature. */
  mc: number;
}

const GR_STEPS = Array.from({ length: 12 }, (_, i) => 0.5 + i * 0.5);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Cumulative counts with a Gutenberg-Richter fit: completeness by maximum curvature, b-value by Aki's estimator. */
export function grCurve(mags: number[]): GrCurve {
  const bins = new Map<number, number>();
  for (const m of mags) bins.set(round1(m), (bins.get(round1(m)) ?? 0) + 1);
  let peak = 0.5;
  let best = -1;
  for (const [m] of bins) {
    const smooth = (bins.get(round1(m - 0.1)) ?? 0) + (bins.get(m) ?? 0) + (bins.get(round1(m + 0.1)) ?? 0);
    if (smooth > best) {
      best = smooth;
      peak = m;
    }
  }
  const mc = round1(peak + 0.2);
  const above = mags.filter((m) => m >= mc - 0.05);
  const mean = above.reduce((a, m) => a + m, 0) / (above.length || 1);
  const b = above.length > 5 ? Math.LOG10E / (mean - (mc - 0.05)) : 1;
  const top = mags.reduce((a, m) => Math.max(a, m), 0);
  const cum = (m: number) => mags.filter((x) => x >= m - 1e-6).length;
  const nc = above.length;
  return {
    mags: GR_STEPS,
    cumulative: GR_STEPS.map(cum),
    fit: GR_STEPS.map((m) => (m >= mc - 0.25 && m <= top + 0.5 ? nc * 10 ** (-b * (m - mc)) : null)),
    b,
    mc,
  };
}
