/**
 * Earthquake Watch simulation. Pure functions, no React.
 *
 * One tick is half a second of real time. Background earthquakes come from the
 * fault zones in the geography module with a Gutenberg-Richter magnitude mix.
 * A simulated major quake starts an aftershock sequence whose rate follows a
 * generic Omori decay, and every site, station and forecast reads from the
 * same catalogue.
 */

import { rng } from "@/lib/data";
import {
  countyAt,
  distanceKm,
  project,
  SCENARIOS,
  SITE_TYPES,
  SITES,
  STATIONS,
  ZONES,
  type Point,
  type ScenarioId,
  type SiteDef,
  type Zone,
} from "@/components/dashboards/EarthquakeWatch.geo";

export const TICK_MS = 500;
const DT = TICK_MS / 1000;
/** Seismograph samples pushed per tick. */
export const SAMPLES = 6;
export const TRACE_LEN = 240;
export const TRACE_SECONDS = (TRACE_LEN / SAMPLES) * DT;
const HISTORY_MINUTES = 60;
/** Bins of 0.1 magnitude starting at M1.0. */
const GR_BINS = 71;

const CATALOG_CAP = 170;
const BG_RATE = 1 / 12;
const BG_MAX = 4.8;
const START_CLOCK = 14 * 3600 + 20 * 60;
const LOG_CAP = 40;
const V_P = 6.2;
const V_S = 3.55;
/** Seconds a quake keeps shaking the seismograph. */
const TRACE_MEMORY = 260;

/** Generic aftershock parameters: productivity, b-value, decay and delay in days. */
const RJ = { a: -2, b: 0.91, p: 1.08, c: 0.01 };

export const S_WAVE_KMS = V_S;
export const P_WAVE_KMS = V_P;

type Kind = "background" | "main" | "after";

export interface Quake extends Point {
  id: number;
  t: number;
  mag: number;
  depth: number;
  zone: string;
  county: string;
  kind: Kind;
  /** Felt reports expected once the reports have come in. */
  felt: number;
}

export type Status = "normal" | "inspect" | "enroute" | "inspecting" | "cleared" | "damage";

export interface Site extends SiteDef, Point {
  status: Status;
  /** Strongest shaking that triggered the current inspection. */
  mmi: number;
  since: number;
  until: number;
  damage: boolean;
}

export interface Sequence {
  mainId: number;
  t0: number;
  mag: number;
  mmin: number;
  fault: string;
  scenario: ScenarioId;
  people: number;
  rupture: Point[];
  count: number;
  largest: number;
}

type LogTone = "ok" | "warn" | "bad" | "info" | null;

export interface LogEntry {
  id: number;
  t: number;
  text: string;
  tone: LogTone;
}

export interface QuakeState {
  tick: number;
  t: number;
  seed: number;
  nextId: number;
  quakes: Quake[];
  /** Events per minute, oldest first. The last bin is the current minute. */
  minutes: number[];
  minute: number;
  /** Background events per 0.1 magnitude bin. */
  gr: number[];
  /** Main shock and aftershocks per 0.1 magnitude bin. */
  grSeq: number[];
  total: number;
  trace: number[][];
  /** Largest swing per station over the last second, from 0 to 0.95. */
  peaks: number[];
  sites: Site[];
  sequence: Sequence | null;
  log: LogEntry[];
  logId: number;
}

export const STATION_POINTS: Point[] = STATIONS.map((s) => project(s.lat, s.lon));

const ZONE_WEIGHT = ZONES.reduce((a, z) => a + z.weight, 0);
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const WORDS = ["Not felt", "Weak", "Weak", "Light", "Moderate", "Strong", "Very strong", "Severe", "Violent", "Extreme"];

export const level = (mmi: number) => Math.min(10, Math.max(1, Math.floor(mmi + 0.5)));
export const roman = (mmi: number) => ROMAN[level(mmi) - 1];
export const shakingWord = (mmi: number) => WORDS[level(mmi) - 1];
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Modified Mercalli intensity at a point, from a simple intensity prediction equation. */
export function mmiAt(q: Pick<Quake, "x" | "y" | "mag" | "depth">, p: Point): number {
  const h = Math.max(q.depth, 6);
  return Math.max(1, 1.7 + 1.45 * q.mag - 3 * Math.log10(Math.hypot(distanceKm(q, p), h)));
}

/** Distance in km at which shaking falls to `mmi`. Zero when it never reaches it. */
export function ringKm(mag: number, depth: number, mmi: number): number {
  const h = Math.max(depth, 6);
  const rh = 10 ** ((1.7 + 1.45 * mag - mmi + 0.5) / 3);
  return rh > h ? Math.sqrt(rh * rh - h * h) : 0;
}

export function clock(t: number): string {
  const s = (((Math.floor(START_CLOCK + t) % 86400) + 86400) % 86400);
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

export function feltNow(q: Quake, t: number): number {
  return Math.round(q.felt * (1 - Math.exp(-Math.max(0, t - q.t) / 150)));
}

function feltTotal(mag: number, people: number): number {
  return mag < 2.5 ? 0 : Math.round(10 ** (0.95 * (mag - 2.3)) * people);
}

/** Expected aftershocks at or above `mx` per second, `dt` seconds after the main shock. */
function omoriRate(mag: number, mx: number, dt: number): number {
  return (10 ** (RJ.a + RJ.b * (mag - mx)) * (Math.max(0, dt) / 86400 + RJ.c) ** -RJ.p) / 86400;
}

/** Expected aftershocks at or above `mx` between `t1` and `t2` seconds after the main shock. */
function omoriCount(mag: number, mx: number, t1: number, t2: number): number {
  const f = (s: number) => (Math.max(0, s) / 86400 + RJ.c) ** (1 - RJ.p) / (1 - RJ.p);
  return 10 ** (RJ.a + RJ.b * (mag - mx)) * (f(t2) - f(t1));
}

export interface Forecast {
  active: boolean;
  m3Hour: number;
  m5Day: number;
  m6Week: number;
}

export function forecast(s: QuakeState): Forecast {
  const seq = s.sequence;
  if (!seq) return { active: false, m3Hour: BG_RATE * 3600 * 0.01, m5Day: 0.006, m6Week: 0.004 };
  const el = s.t - seq.t0;
  return {
    active: true,
    m3Hour: omoriCount(seq.mag, 3, el, el + 3600),
    m5Day: 1 - Math.exp(-omoriCount(seq.mag, 5, el, el + 86400)),
    m6Week: 1 - Math.exp(-omoriCount(seq.mag, 6, el, el + 7 * 86400)),
  };
}

/** Expected events in the minute that starts `from` seconds from now. */
export function expectedInMinute(s: QuakeState, from: number): number {
  const seq = s.sequence;
  let n = BG_RATE * 60;
  if (seq) {
    const a = s.t + from - seq.t0;
    const b = a + 60;
    if (b > 0) n += omoriCount(seq.mag, seq.mmin, Math.max(0, a), b);
  }
  return n;
}

/** Seconds into the current minute. */
export function minuteProgress(t: number): number {
  return (((START_CLOCK + t) % 60) + 60) % 60;
}

export interface GrCurve {
  mags: number[];
  cumulative: number[];
  fit: (number | null)[];
  b: number;
  /** Magnitude above which the catalogue is complete, by maximum curvature. */
  mc: number;
}

const GR_STEPS = Array.from({ length: 14 }, (_, i) => 1 + i * 0.5);

/**
 * Cumulative counts with a Gutenberg-Richter fit. With `dropLargest`, the largest event
 * (a main shock) is left out of the b-value, as is usual for aftershock sequences.
 */
export function grCurve(gr: number[], dropLargest = false): GrCurve {
  const cum = (m: number) => gr.reduce((a, n, i) => (1 + i / 10 >= m - 1e-6 ? a + n : a), 0);
  const topBin = gr.reduce((best, n, i) => (n > 0 ? i : best), -1);
  let peak = 0;
  let best = -1;
  gr.forEach((_, i) => {
    const smooth = (gr[i - 1] ?? 0) + gr[i] + (gr[i + 1] ?? 0);
    if (smooth > best) {
      best = smooth;
      peak = i;
    }
  });
  const mc = round1(1 + peak / 10 + 0.1);
  let sum = 0;
  let count = 0;
  let top = 1;
  gr.forEach((n, i) => {
    const m = 1 + i / 10;
    if (n > 0) top = Math.max(top, m);
    const k = dropLargest && i === topBin ? n - 1 : n;
    if (m >= mc - 1e-6) {
      sum += k * m;
      count += k;
    }
  });
  const b = count > 1 ? Math.LOG10E / (sum / count - (mc - 0.05)) : 1;
  const nc = cum(mc);
  return {
    mags: GR_STEPS,
    cumulative: GR_STEPS.map(cum),
    fit: GR_STEPS.map((m) => (m >= mc - 0.25 && m <= top + 0.5 ? nc * 10 ** (-b * (m - mc)) : null)),
    b,
    mc,
  };
}

/* Random helpers. `r` is a seeded stream for one tick or one action. */

type Rand = () => number;

function poisson(r: Rand, lambda: number): number {
  if (lambda <= 0) return 0;
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= r();
  } while (p > limit && k < 50);
  return k - 1;
}

const grMag = (r: Rand, mmin: number, b: number, mmax: number) => round1(Math.min(mmax, mmin - Math.log10(1 - r() * 0.9999) / b));

function jitter(r: Rand, lat: number, lon: number, km: number): [number, number] {
  const a = r() * Math.PI * 2;
  const d = km * Math.sqrt(-2 * Math.log(1 - r() * 0.999)) * 0.6;
  return [lat + (Math.sin(a) * d) / 110.6, lon + (Math.cos(a) * d) / (111.32 * Math.cos((lat * Math.PI) / 180))];
}

function along(path: [number, number][], u: number): [number, number] {
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let left = Math.min(Math.max(u, 0), 1) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const f = lengths[i] ? Math.min(1, left / lengths[i]) : 0;
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
    }
    left -= lengths[i];
  }
  return path[0];
}

function pickZone(r: Rand): Zone {
  let x = r() * ZONE_WEIGHT;
  for (const z of ZONES) {
    x -= z.weight;
    if (x <= 0) return z;
  }
  return ZONES[0];
}

function backgroundQuake(r: Rand, t: number, id: number, mmin = 1): Quake {
  const zone = pickZone(r);
  const [lat0, lon0] = along(zone.path, r());
  const [lat, lon] = jitter(r, lat0, lon0, zone.spread);
  const p = project(lat, lon);
  const mag = grMag(r, mmin, 1, BG_MAX);
  return {
    id,
    t,
    ...p,
    mag,
    depth: round1(zone.depth[0] + r() * (zone.depth[1] - zone.depth[0])),
    zone: zone.name,
    county: countyAt(p),
    kind: "background",
    felt: feltTotal(mag, zone.people),
  };
}

function aftershock(r: Rand, seq: Sequence, t: number, id: number): Quake {
  const path = SCENARIOS[seq.scenario].rupture;
  const [lat0, lon0] = along(path, -0.06 + r() * 1.12);
  const [lat, lon] = jitter(r, lat0, lon0, 5);
  const p = project(lat, lon);
  const mag = grMag(r, seq.mmin, RJ.b, seq.mag - 0.6);
  return { id, t, ...p, mag, depth: round1(2 + r() * 12), zone: seq.fault, county: countyAt(p), kind: "after", felt: feltTotal(mag, seq.people) };
}

const pDamage = (site: Site, mmi: number) => 1 / (1 + Math.exp(-(mmi - SITE_TYPES[site.type].median) / 0.45));

/* Seismograph. */

const NOISE = 0.22;

/**
 * One seismograph sample. Each arriving wave adds an oscillation under a decaying envelope.
 * The display gain is soft-limited on the total envelope, so a strong quake fills the
 * trace's lane without turning into a square wave.
 */
function signal(quakes: Quake[], st: Point, time: number, r: Rand): number {
  let sum = (r() - 0.5) * 2 * NOISE * 0.7 + NOISE * 0.3 * Math.sin(time * 1.3);
  let envelope = NOISE;
  for (let i = quakes.length - 1; i >= 0; i--) {
    const q = quakes[i];
    const age = time - q.t;
    if (age > TRACE_MEMORY) break;
    if (age < 0) continue;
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

function samples(quakes: Quake[], from: number, r: Rand): number[][] {
  return STATION_POINTS.map((st) => Array.from({ length: SAMPLES }, (_, k) => signal(quakes, st, from + ((k + 1) * DT) / SAMPLES, r)));
}

/* State building. */

interface Draft {
  t: number;
  nextId: number;
  quakes: Quake[];
  minutes: number[];
  minute: number;
  gr: number[];
  grSeq: number[];
  total: number;
  sites: Site[];
  sequence: Sequence | null;
  log: LogEntry[];
  logId: number;
}

const minuteOf = (t: number) => Math.floor((START_CLOCK + t) / 60);

function note(d: Draft, t: number, text: string, tone: LogTone) {
  d.logId += 1;
  d.log = [{ id: d.logId, t, text, tone }, ...d.log].slice(0, LOG_CAP);
}

function trim(quakes: Quake[], t: number) {
  while (quakes.length && quakes[0].t < t - 86400 && quakes[0].kind !== "main") quakes.shift();
  while (quakes.length > CATALOG_CAP) {
    const i = quakes.findIndex((q) => q.mag < 2.5 && q.kind !== "main");
    quakes.splice(i < 0 ? 0 : i, 1);
  }
}

function trigger(d: Draft, q: Quake) {
  d.sites = d.sites.map((site) => {
    const mmi = mmiAt(q, site);
    const spec = SITE_TYPES[site.type];
    if (level(mmi) < spec.trigger || site.status === "damage") return site;
    if (site.status === "normal" || site.status === "cleared") {
      note(d, q.t, `Inspection needed at ${site.name}, shaking ${roman(mmi)}`, level(mmi) >= 7 ? "bad" : "warn");
      return { ...site, status: "inspect", mmi, since: q.t, until: 0, damage: false };
    }
    return mmi > site.mmi ? { ...site, mmi } : site;
  });
}

function record(d: Draft, q: Quake, live: boolean) {
  d.quakes.push(q);
  const bin = Math.min(GR_BINS - 1, Math.max(0, Math.round((q.mag - 1) * 10)));
  if (q.kind === "background") d.gr[bin] += 1;
  else d.grSeq[bin] += 1;
  d.total += 1;
  const back = d.minute - minuteOf(q.t);
  if (back >= 0 && back < HISTORY_MINUTES) d.minutes[HISTORY_MINUTES - 1 - back] += 1;
  if (d.sequence && q.kind === "after") d.sequence = { ...d.sequence, count: d.sequence.count + 1, largest: Math.max(d.sequence.largest, q.mag) };
  if (live && q.kind !== "main" && q.mag >= 3.5) {
    note(d, q.t, `M${q.mag.toFixed(1)} ${q.kind === "after" ? "aftershock" : "earthquake"}, ${q.zone}`, q.mag >= 5 ? "bad" : q.mag >= 4 ? "warn" : "info");
  }
  if (q.mag >= 3) trigger(d, q);
}

function draftOf(s: QuakeState): Draft {
  return {
    t: s.t,
    nextId: s.nextId,
    quakes: [...s.quakes],
    minutes: [...s.minutes],
    minute: s.minute,
    gr: [...s.gr],
    grSeq: [...s.grSeq],
    total: s.total,
    sites: s.sites,
    sequence: s.sequence,
    log: s.log,
    logId: s.logId,
  };
}

function freshSites(): Site[] {
  return SITES.map((def) => ({ ...def, ...project(def.lat, def.lon), status: "normal", mmi: 0, since: 0, until: 0, damage: false }));
}

export function createQuakes(seed: number): QuakeState {
  const r = rng(seed);
  const events: Quake[] = [];
  for (let i = 0; i < 60; i++) events.push(backgroundQuake(r, -1500 - r() * 84600, 0));
  const notable = new Map<number, string>();
  /** A felt quake with a few small aftershocks, so the day has some history. */
  const cluster = (zoneName: string, t: number, lat: number, lon: number, mag: number, depth: number, count: number, span: number) => {
    const zone = ZONES.find((z) => z.name === zoneName)!;
    const epi = project(lat, lon);
    events.push({ id: 0, t, ...epi, mag, depth, zone: zone.name, county: countyAt(epi), kind: "background", felt: feltTotal(mag, zone.people) });
    notable.set(t, `M${mag.toFixed(1)} earthquake, ${zone.name}`);
    for (let i = 0; i < count; i++) {
      const [la, lo] = jitter(r, lat, lon, 3);
      const p = project(la, lo);
      const m = grMag(r, 1, 1, mag - 1.1);
      events.push({ id: 0, t: t + 5 + span * r() ** 2, ...p, mag: m, depth: round1(depth - 3 + r() * 6), zone: zone.name, county: countyAt(p), kind: "background", felt: feltTotal(m, zone.people) });
    }
  };
  cluster("Calaveras fault", -25920, 37.36, -121.71, 4.4, 8.2, 22, 10800);
  cluster("San Jacinto fault", -200, 34.03, -117.29, 4.3, 6.5, 6, 180);
  for (let t = -1500; ; ) {
    t += -Math.log(1 - r()) / BG_RATE;
    if (t >= 0) break;
    events.push(backgroundQuake(r, t, 0));
  }
  events.sort((a, b) => a.t - b.t);
  events.forEach((q, i) => {
    q.id = i + 1;
  });

  const d: Draft = {
    t: 0,
    nextId: events.length + 1,
    quakes: [],
    minutes: Array(HISTORY_MINUTES).fill(0),
    minute: minuteOf(0),
    gr: Array(GR_BINS).fill(0),
    grSeq: Array(GR_BINS).fill(0),
    total: 0,
    sites: freshSites(),
    sequence: null,
    log: [],
    logId: 0,
  };
  for (const q of events) {
    const text = notable.get(q.t);
    if (text) note(d, q.t, text, "warn");
    record(d, q, false);
  }
  d.sites = d.sites.map((site) => {
    if (site.status !== "inspect" || site.since + 3600 > -300) return site;
    note(d, site.since + 1200, `Crew sent to ${site.name}`, "info");
    note(d, site.since + 3500, `${site.name} cleared`, "ok");
    return { ...site, status: "cleared", since: site.since + 3500 };
  });
  note(d, -90, "Duty shift started", null);
  d.log = [...d.log].sort((a, b) => b.t - a.t || b.id - a.id);
  trim(d.quakes, 0);

  const trace: number[][] = STATION_POINTS.map(() => []);
  for (let k = TRACE_LEN / SAMPLES; k > 0; k--) {
    const chunk = samples(d.quakes, -k * DT, r);
    chunk.forEach((c, i) => trace[i].push(...c));
  }

  return {
    tick: 0,
    t: 0,
    seed: Math.floor(r() * 2 ** 32),
    nextId: d.nextId,
    quakes: d.quakes,
    minutes: d.minutes,
    minute: d.minute,
    gr: d.gr,
    grSeq: d.grSeq,
    total: d.total,
    trace,
    peaks: trace.map(peakOf),
    sites: d.sites,
    sequence: null,
    log: d.log,
    logId: d.logId,
  };
}

function finish(s: QuakeState, d: Draft, r: Rand, extra: Partial<QuakeState> = {}): QuakeState {
  trim(d.quakes, d.t);
  return {
    ...s,
    t: d.t,
    nextId: d.nextId,
    quakes: d.quakes,
    minutes: d.minutes,
    minute: d.minute,
    gr: d.gr,
    grSeq: d.grSeq,
    total: d.total,
    sites: d.sites,
    sequence: d.sequence,
    log: d.log,
    logId: d.logId,
    seed: Math.floor(r() * 2 ** 32),
    ...extra,
  };
}

export function step(s: QuakeState): QuakeState {
  const r = rng(s.seed);
  const d = draftOf(s);
  const from = s.t;
  d.t = s.t + DT;

  const minute = minuteOf(d.t);
  if (minute > d.minute) {
    const shift = Math.min(HISTORY_MINUTES, minute - d.minute);
    d.minutes = [...d.minutes.slice(shift), ...Array(shift).fill(0)];
    d.minute = minute;
  }

  const born: Quake[] = [];
  if (r() < BG_RATE * DT) born.push(backgroundQuake(r, from + r() * DT, 0));
  const seq = d.sequence;
  if (seq) {
    const n = poisson(r, omoriRate(seq.mag, seq.mmin, d.t - seq.t0) * DT);
    for (let i = 0; i < n; i++) born.push(aftershock(r, seq, from + r() * DT, 0));
  }
  born.sort((a, b) => a.t - b.t);
  for (const q of born) {
    q.id = d.nextId;
    d.nextId += 1;
    record(d, q, true);
  }

  d.sites = d.sites.map((site) => {
    if (site.status === "enroute" && d.t >= site.until) {
      note(d, d.t, `Crew on site at ${site.name}`, "info");
      return { ...site, status: "inspecting", since: d.t, until: d.t + 12 + r() * 14, damage: r() < pDamage(site, site.mmi) };
    }
    if (site.status === "inspecting" && d.t >= site.until) {
      note(d, d.t, site.damage ? `Damage found at ${site.name}` : `${site.name} cleared`, site.damage ? "bad" : "ok");
      return { ...site, status: site.damage ? "damage" : "cleared", since: d.t, until: 0 };
    }
    return site;
  });

  const fresh = samples(d.quakes, from, r);
  const trace = s.trace.map((tr, i) => [...tr.slice(SAMPLES), ...fresh[i]]);
  const peaks = trace.map(peakOf);

  return finish(s, d, r, { tick: s.tick + 1, trace, peaks });
}

/** Starts a major earthquake on the chosen fault, with its aftershock sequence. */
export function simulate(s: QuakeState, id: ScenarioId): QuakeState {
  const r = rng(s.seed ^ 0x9e3779b9);
  const sc = SCENARIOS[id];
  const d = draftOf(s);
  const epi = project(sc.lat, sc.lon);
  const main: Quake = { id: d.nextId, t: s.t, ...epi, mag: sc.mag, depth: sc.depth, zone: sc.fault, county: countyAt(epi), kind: "main", felt: feltTotal(sc.mag, sc.people) };
  d.nextId += 1;
  d.sequence = {
    mainId: main.id,
    t0: s.t,
    mag: sc.mag,
    mmin: Math.max(2, round1(sc.mag - 4.5)),
    fault: sc.fault,
    scenario: id,
    people: sc.people,
    rupture: sc.rupture.map(([lat, lon]) => project(lat, lon)),
    count: 0,
    largest: 0,
  };
  note(d, s.t, `M${sc.mag.toFixed(1)} main shock on the ${sc.fault}`, "bad");
  record(d, main, true);
  return finish(s, d, r);
}

function send(d: Draft, site: Site, r: Rand): Site {
  note(d, d.t, `Crew sent to ${site.name}`, "info");
  return { ...site, status: "enroute", since: d.t, until: d.t + 6 + r() * 10 };
}

export function dispatch(s: QuakeState, id: string): QuakeState {
  const r = rng(s.seed ^ 0x85ebca6b);
  const d = draftOf(s);
  d.sites = d.sites.map((site) => (site.id === id && site.status === "inspect" ? send(d, site, r) : site));
  return finish(s, d, r);
}

export function dispatchAll(s: QuakeState): QuakeState {
  const r = rng(s.seed ^ 0xc2b2ae35);
  const d = draftOf(s);
  const order = [...d.sites].filter((x) => x.status === "inspect").sort((a, b) => b.mmi - a.mmi);
  const sent = new Map(order.map((site) => [site.id, send(d, site, r)]));
  d.sites = d.sites.map((site) => sent.get(site.id) ?? site);
  return finish(s, d, r);
}

/** The quake the map and the site board are about, unless the officer picks another. */
export function autoFocus(s: QuakeState): Quake | null {
  const seq = s.sequence;
  if (seq && s.t - seq.t0 < 1800) {
    const main = s.quakes.find((q) => q.id === seq.mainId);
    if (main) return main;
  }
  let best: Quake | null = null;
  for (let i = s.quakes.length - 1; i >= 0; i--) {
    const q = s.quakes[i];
    if (s.t - q.t > 600) break;
    if (q.mag >= 2.5 && (!best || q.mag > best.mag)) best = q;
  }
  return best ?? s.quakes[s.quakes.length - 1] ?? null;
}

export function lastHour(s: QuakeState): number {
  return s.minutes.reduce((a, n) => a + n, 0);
}

export function largest(s: QuakeState): Quake | null {
  return s.quakes.reduce<Quake | null>((best, q) => (s.t - q.t <= 86400 && (!best || q.mag > best.mag) ? q : best), null);
}
