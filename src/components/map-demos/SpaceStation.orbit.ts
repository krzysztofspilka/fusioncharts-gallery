/**
 * Orbits for the space station example: a simulated space station, a space telescope and an
 * Earth-observation satellite on circular orbits with real-world numbers, the slow decay of
 * their altitude, reboost burns, and the passes a city can see. Pure functions of time, no React.
 *
 * Each orbit is a circle around a spherical Earth that turns under it. Two real effects are kept
 * because they shape the map: the orbit plane swings west a few degrees a day (Earth's
 * equatorial bulge), and a lower orbit is a faster one, so decay and reboosts move the station
 * ahead of or behind its predicted track. Altitude is measured above the flattened Earth, so it
 * rises by about 13 km between the equator and the station's highest latitude, as on real trackers.
 */

import { rng } from "@/lib/data";
import { RAD, sunAltitude, sunAt, type LatLon, type Sun } from "./SpaceStation.geo";

const MU = 398_600.4418; // km³/s²
const R_EQ = 6378.137; // km
const R_MEAN = 6371; // km, the radius "altitude" is quoted from
const J2 = 1.08263e-3;
const FLAT = 1 / 298.257;
const DAY = 86_400_000;
const MIN = 60_000;

/** Orbit elements are counted from here. */
const EPOCH = Date.UTC(2026, 0, 1);

export type CraftId = "station" | "telescope" | "eo";

interface Profile {
  /** Days between reboosts, or null for a craft with no engine. */
  cycle: [number, number] | null;
  /** Height lost per day, km. */
  decay: [number, number];
  /** Mean altitude just after a reboost, km. */
  top: [number, number];
  /** Length of a burn, minutes. */
  burn: number;
  /** Smallest planned reboost, km. */
  minGain: number;
}

export interface Craft {
  id: CraftId;
  name: string;
  /** In a sentence: "the space station". */
  noun: string;
  /** Orbit inclination, degrees. */
  inc: number;
  /** Typical altitude, km: the orbit's reference size. */
  alt: number;
  raan0: number;
  u0: number;
  profile: Profile;
  seed: number;
  /** Lowest elevation counted as a pass, degrees. */
  minEl: number;
}

/** Inclination that keeps an orbit at `alt` km in step with the sun: the plane turns once a year. */
function sunSynchronous(alt: number): number {
  const a = R_MEAN + alt;
  const n = Math.sqrt(MU / a ** 3);
  const rate = (2 * Math.PI) / (365.2422 * 86_400);
  return Math.acos(-rate / (1.5 * n * J2 * (R_EQ / a) ** 2)) / RAD;
}

export const CRAFTS: Craft[] = [
  {
    id: "station",
    name: "Space station",
    noun: "the space station",
    inc: 51.64,
    alt: 417,
    raan0: 134.2,
    u0: 41,
    profile: { cycle: [11, 23], decay: [0.055, 0.1], top: [416.5, 420.5], burn: 14, minGain: 0.8 },
    seed: 2026,
    minEl: 10,
  },
  {
    id: "telescope",
    name: "Space telescope",
    noun: "the space telescope",
    inc: 28.47,
    alt: 512,
    raan0: 302.5,
    u0: 188,
    profile: { cycle: null, decay: [0.012, 0.012], top: [514.2, 514.2], burn: 0, minGain: 0 },
    seed: 7,
    minEl: 10,
  },
  {
    id: "eo",
    name: "Earth-observation satellite",
    noun: "the Earth-observation satellite",
    inc: sunSynchronous(705),
    alt: 705,
    // Crosses the equator heading south at about 10:30 local time, like most imaging satellites.
    raan0: 78.5,
    u0: 270,
    profile: { cycle: [24, 40], decay: [0.002, 0.004], top: [705.05, 705.2], burn: 3, minGain: 0.04 },
    seed: 99,
    minEl: 10,
  },
];

export const CRAFT_BY_ID = new Map(CRAFTS.map((c) => [c.id, c]));

/** A reboost the reader starts with the scenario. It lasts until the next planned reboost, which is cut back to match. */
export interface Burn {
  /** Start, UTC ms. */
  at: number;
  /** Length, ms. */
  dur: number;
  /** Height gained, km. */
  gain: number;
  /** Speed added, m/s. */
  dv: number;
}

/* ---------------------------------------------------------------- altitude over time */

interface Cycle {
  start: number;
  /** Mean altitude just before the cycle's burn and just after it. */
  from: number;
  top: number;
  /** Decay, km per ms. */
  decay: number;
  burnMs: number;
  /** Altitude at the end of the burn. */
  peak: number;
  /** Integral of (altitude − reference) from the epoch to the cycle start, km·s. */
  sum: number;
}

interface Model {
  craft: Craft;
  cycles: Cycle[];
  a: number;
  /** Mean motion with the bulge's along-track drift, rad/s. */
  n: number;
  /** Plane swing, rad/s. */
  raanRate: number;
}

const HORIZON = Date.UTC(2032, 0, 1);

/** The next planned reboost is kept at least this far from the moment the page opened, so the reader's own reboost has room to show. */
const QUIET = 5 * DAY;

function buildModel(craft: Craft, opened: number): Model {
  const rand = rng(craft.seed);
  const p = craft.profile;
  const pick = ([lo, hi]: [number, number]) => lo + (hi - lo) * rand();
  const cycles: Cycle[] = [];
  let start = EPOCH - 40 * DAY;
  let from = pick(p.top);
  let sum = 0;
  while (start < HORIZON) {
    const top = cycles.length === 0 ? from : Math.max(pick(p.top), from + p.minGain);
    const decay = pick(p.decay) / DAY;
    const burnMs = cycles.length === 0 ? 0 : p.burn * MIN;
    const peak = top - decay * burnMs;
    let len = p.cycle ? pick(p.cycle) * DAY : HORIZON - start + DAY;
    if (start <= opened && start + len > opened) len = Math.max(len, opened + QUIET - start);
    cycles.push({ start, from, top, decay, burnMs, peak, sum });
    const end = top - decay * len;
    // Integral of the altitude over the cycle: the burn ramp, then the straight decay.
    sum += (((from + peak) / 2 - craft.alt) * burnMs + ((peak + end) / 2 - craft.alt) * (len - burnMs)) / 1000;
    start += len;
    from = end;
  }
  // Shift the sums so the integral is zero at the epoch.
  const at0 = integralBase(cycles, craft.alt, EPOCH);
  for (const c of cycles) c.sum -= at0;
  const a = R_MEAN + craft.alt;
  const n0 = Math.sqrt(MU / a ** 3);
  const k = J2 * (R_EQ / a) ** 2;
  const ci = Math.cos(craft.inc * RAD);
  return { craft, cycles, a, n: n0 * (1 + 0.75 * k * (8 * ci * ci - 2)), raanRate: -1.5 * n0 * k * ci };
}

function cycleIndex(cycles: Cycle[], t: number): number {
  let lo = 0;
  let hi = cycles.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cycles[mid].start <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function altitudeBase(cycles: Cycle[], t: number): number {
  const c = cycles[cycleIndex(cycles, t)];
  const tau = Math.max(0, t - c.start);
  if (tau < c.burnMs) return c.from + ((c.peak - c.from) * tau) / c.burnMs;
  return c.top - c.decay * tau;
}

function integralBase(cycles: Cycle[], ref: number, t: number): number {
  const c = cycles[cycleIndex(cycles, t)];
  const tau = Math.max(0, t - c.start);
  if (tau <= c.burnMs) {
    const h = c.burnMs ? c.from + ((c.peak - c.from) * tau) / c.burnMs : c.top;
    return c.sum + (((c.from + h) / 2 - ref) * tau) / 1000;
  }
  const h = c.top - c.decay * tau;
  return c.sum + (((c.from + c.peak) / 2 - ref) * c.burnMs + ((c.peak + h) / 2 - ref) * (tau - c.burnMs)) / 1000;
}

const models = new Map<CraftId, Model>();
function model(id: CraftId): Model {
  let m = models.get(id);
  if (!m) {
    m = buildModel(CRAFT_BY_ID.get(id)!, Date.now());
    models.set(id, m);
  }
  return m;
}

/** When the scenario's extra height is handed back: the next planned reboost, which is made smaller. */
function burnEnd(m: Model, b: Burn): { off: number; offMs: number } {
  const i = cycleIndex(m.cycles, b.at + b.dur);
  const next = m.cycles[i + 1];
  if (!next) return { off: Infinity, offMs: 0 };
  return { off: next.start, offMs: next.burnMs || MIN };
}

/** The scenario burn's extra height at `t`, km. */
function extraAt(m: Model, b: Burn | null, t: number): number {
  if (!b || t <= b.at) return 0;
  if (t < b.at + b.dur) return (b.gain * (t - b.at)) / b.dur;
  const { off, offMs } = burnEnd(m, b);
  if (t < off) return b.gain;
  if (t < off + offMs) return b.gain * (1 - (t - off) / offMs);
  return 0;
}

/** Integral of the extra height from the burn's start to `t`, km·s. */
function extraIntegral(m: Model, b: Burn | null, t: number): number {
  if (!b || t <= b.at) return 0;
  const ramp = Math.min(t, b.at + b.dur) - b.at;
  let s = (b.gain * ramp * ramp) / (2 * b.dur);
  if (t <= b.at + b.dur) return s / 1000;
  const { off, offMs } = burnEnd(m, b);
  s += b.gain * (Math.min(t, off) - (b.at + b.dur));
  if (t > off) {
    const d = Math.min(t, off + offMs) - off;
    s += b.gain * (d - (d * d) / (2 * offMs));
  }
  return s / 1000;
}

/** Mean altitude, km. */
export function meanAltitude(id: CraftId, t: number, burn: Burn | null = null): number {
  const m = model(id);
  return altitudeBase(m.cycles, t) + (id === "station" ? extraAt(m, burn, t) : 0);
}

/** Orbital period, minutes, at the current height. */
export function periodMin(id: CraftId, t: number, burn: Burn | null = null): number {
  const m = model(id);
  const a = R_MEAN + meanAltitude(id, t, burn);
  return (2 * Math.PI) / (Math.sqrt(MU / a ** 3) * (m.n / Math.sqrt(MU / m.a ** 3))) / 60;
}

export interface Reboost {
  at: number;
  /** Height gained, km. */
  gain: number;
  /** True for the burn the reader started. */
  scenario: boolean;
}

/** Reboosts between two times, oldest first. */
export function reboosts(id: CraftId, from: number, to: number, burn: Burn | null): Reboost[] {
  const m = model(id);
  const out: Reboost[] = [];
  for (const c of m.cycles) {
    if (c.burnMs && c.start >= from && c.start <= to) {
      let gain = c.top - c.from;
      // A planned burn right after the scenario's is smaller by what the scenario already added.
      if (burn && id === "station" && burnEnd(m, burn).off === c.start) gain -= burn.gain;
      if (gain > 0.02) out.push({ at: c.start, gain, scenario: false });
    }
  }
  if (burn && id === "station" && burn.at >= from && burn.at <= to) out.push({ at: burn.at, gain: burn.gain, scenario: true });
  return out.sort((a, b) => a.at - b.at);
}

/* ---------------------------------------------------------------- position */

export interface Fix {
  t: number;
  /** Point under the craft, geocentric latitude. */
  lat: number;
  lon: number;
  /** Position in Earth-fixed axes, km. */
  x: number;
  y: number;
  z: number;
  /** Height above the flattened Earth, km. */
  alt: number;
  meanAlt: number;
  /** Speed through space, km/h. */
  speed: number;
  /** In sunlight, not in Earth's shadow. */
  sunlit: boolean;
}

const gmst = (t: number) => ((280.46061837 + 360.98564736629 * (t / DAY + 2440587.5 - 2451545.0)) % 360) * RAD;

interface Pos {
  lat: number;
  lon: number;
  x: number;
  y: number;
  z: number;
  a: number;
  meanAlt: number;
}

function posAt(m: Model, b: Burn | null, t: number): Pos {
  const c = m.craft;
  const meanAlt = altitudeBase(m.cycles, t) + extraAt(m, b, t);
  const a = R_MEAN + meanAlt;
  const dt = (t - EPOCH) / 1000;
  // A higher orbit is a slower one: the phase lags by 1.5 n/a times the height gained, integrated over time.
  const lag = ((1.5 * m.n) / m.a) * (integralBase(m.cycles, c.alt, t) + extraIntegral(m, b, t));
  const u = c.u0 * RAD + m.n * dt - lag;
  const raan = c.raan0 * RAD + m.raanRate * dt;
  const i = c.inc * RAD;
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const ci = Math.cos(i);
  const xi = Math.cos(raan) * cu - Math.sin(raan) * su * ci;
  const yi = Math.sin(raan) * cu + Math.cos(raan) * su * ci;
  const zi = su * Math.sin(i);
  const th = gmst(t);
  const ux = xi * Math.cos(th) + yi * Math.sin(th);
  const uy = -xi * Math.sin(th) + yi * Math.cos(th);
  return { lat: Math.asin(zi) / RAD, lon: Math.atan2(uy, ux) / RAD, x: a * ux, y: a * uy, z: a * zi, a, meanAlt };
}

/** True when a point in Earth-fixed axes is outside Earth's shadow. */
function inSunlight(x: number, y: number, z: number, sun: Sun): boolean {
  const sx = Math.cos(sun.lat * RAD) * Math.cos(sun.lon * RAD);
  const sy = Math.cos(sun.lat * RAD) * Math.sin(sun.lon * RAD);
  const sz = Math.sin(sun.lat * RAD);
  const d = x * sx + y * sy + z * sz;
  return d > 0 || Math.hypot(x - d * sx, y - d * sy, z - d * sz) > R_MEAN;
}

const burnFor = (id: CraftId, burn: Burn | null) => (id === "station" ? burn : null);

/** Where a craft is at time `t`. */
export function fixAt(id: CraftId, t: number, burn: Burn | null = null): Fix {
  const p = posAt(model(id), burnFor(id, burn), t);
  const sl = Math.sin(p.lat * RAD);
  return {
    t,
    lat: p.lat,
    lon: p.lon,
    x: p.x,
    y: p.y,
    z: p.z,
    alt: p.a - R_EQ * (1 - FLAT * sl * sl),
    meanAlt: p.meanAlt,
    speed: Math.sqrt(MU / p.a) * 3600,
    sunlit: inSunlight(p.x, p.y, p.z, sunAt(t)),
  };
}

/** Points along the track every `step` ms, from `from` to `to`. */
export function trackPoints(id: CraftId, from: number, to: number, step: number, burn: Burn | null = null): LatLon[] {
  const out: LatLon[] = [];
  const m = model(id);
  const b = burnFor(id, burn);
  for (let t = from; t < to; t += step) {
    const p = posAt(m, b, t);
    out.push({ lat: p.lat, lon: p.lon });
  }
  const p = posAt(m, b, to);
  out.push({ lat: p.lat, lon: p.lon });
  return out;
}

/** Angular radius of the ground the craft can be seen from, at `minEl` degrees above the horizon. */
export function footprintRadius(alt: number, minEl = 0): number {
  const e = minEl * RAD;
  return (Math.acos((R_MEAN * Math.cos(e)) / (R_MEAN + alt)) - e) / RAD;
}

/* ---------------------------------------------------------------- looking up from the ground */

export interface Site {
  lat: number;
  lon: number;
}

interface Observer {
  ox: number;
  oy: number;
  oz: number;
  ux: number;
  uy: number;
  uz: number;
  ex: number;
  ey: number;
  nx: number;
  ny: number;
  nz: number;
}

function observer(s: Site): Observer {
  const p = s.lat * RAD;
  const l = s.lon * RAD;
  const ux = Math.cos(p) * Math.cos(l);
  const uy = Math.cos(p) * Math.sin(l);
  const uz = Math.sin(p);
  return {
    ox: R_MEAN * ux,
    oy: R_MEAN * uy,
    oz: R_MEAN * uz,
    ux,
    uy,
    uz,
    ex: -Math.sin(l),
    ey: Math.cos(l),
    nx: -Math.sin(p) * Math.cos(l),
    ny: -Math.sin(p) * Math.sin(l),
    nz: Math.cos(p),
  };
}

export interface Look {
  /** Elevation above the horizon, degrees. */
  el: number;
  /** Compass bearing, degrees. */
  az: number;
  /** Distance, km. */
  range: number;
}

function lookFrom(o: Observer, x: number, y: number, z: number): Look {
  const rx = x - o.ox;
  const ry = y - o.oy;
  const rz = z - o.oz;
  const range = Math.hypot(rx, ry, rz);
  const up = rx * o.ux + ry * o.uy + rz * o.uz;
  const east = rx * o.ex + ry * o.ey;
  const north = rx * o.nx + ry * o.ny + rz * o.nz;
  return { el: Math.asin(up / range) / RAD, az: (Math.atan2(east, north) / RAD + 360) % 360, range };
}

/** How a site sees a craft right now. */
export function look(site: Site, f: Fix): Look {
  return lookFrom(observer(site), f.x, f.y, f.z);
}

export type SkyState = "visible" | "up" | "below";

/**
 * Whether a site can see the craft now: above 10° in a dark sky while the craft is still in
 * sunlight ("visible"), above the horizon but not visible ("up"), or below the horizon.
 */
export function skyState(site: Site, f: Fix, sun: Sun, minEl = 10): SkyState {
  const l = look(site, f);
  if (l.el < 0) return "below";
  if (l.el >= minEl && f.sunlit && sunAltitude(sun, site.lat, site.lon) < -6) return "visible";
  return "up";
}

export type PartKind = "visible" | "day" | "shadow";

export interface Pass {
  rise: number;
  set: number;
  peak: number;
  maxEl: number;
  riseAz: number;
  setAz: number;
  /** Stretches of the pass by what a person on the ground sees. */
  parts: { from: number; to: number; kind: PartKind }[];
  /** Time the craft can be seen, ms. */
  visibleMs: number;
}

const PASS_STEP = 20_000;

/**
 * Every pass above `minEl` degrees between two times. Elevations are sampled every 20 s; rise,
 * set, the highest point and the moment the craft enters Earth's shadow are then refined to
 * well under a second, so a reboost's few seconds of delay show up in the timings.
 */
export function passes(id: CraftId, site: Site, from: number, to: number, burn: Burn | null = null): Pass[] {
  const minEl = CRAFT_BY_ID.get(id)!.minEl;
  const m = model(id);
  const b = burnFor(id, burn);
  const o = observer(site);
  const elAt = (t: number) => {
    const f = posAt(m, b, t);
    return lookFrom(o, f.x, f.y, f.z).el;
  };
  const kindAt = (t: number): PartKind => {
    const f = posAt(m, b, t);
    const sun = sunAt(t);
    return !inSunlight(f.x, f.y, f.z, sun) ? "shadow" : sunAltitude(sun, site.lat, site.lon) < -6 ? "visible" : "day";
  };
  /** The moment `test` changes between `a` (false) and `b` (true). */
  const edge = (a: number, z: number, test: (t: number) => boolean) => {
    let lo = a;
    let hi = z;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      if (test(mid)) hi = mid;
      else lo = mid;
    }
    return (lo + hi) / 2;
  };
  const out: Pass[] = [];
  let cur: Pass | null = null;
  let prevT = from;
  let kind: PartKind | null = null;
  // Samples sit on a fixed grid, so the same pass comes out the same whatever window is asked for.
  for (let t = Math.ceil(from / PASS_STEP) * PASS_STEP; t <= to; t += PASS_STEP) {
    const f = posAt(m, b, t);
    const l = lookFrom(o, f.x, f.y, f.z);
    if (l.el >= minEl) {
      const k = kindAt(t);
      if (!cur) {
        const rise = t > from ? edge(prevT, t, (x) => elAt(x) >= minEl) : t;
        cur = { rise, set: t, peak: t, maxEl: l.el, riseAz: l.az, setAz: l.az, parts: [{ from: rise, to: t, kind: k }], visibleMs: 0 };
        kind = k;
      } else {
        const last = cur.parts[cur.parts.length - 1];
        if (k === kind) last.to = t;
        else {
          const was = kind;
          const at = edge(prevT, t, (x) => kindAt(x) !== was);
          last.to = at;
          cur.parts.push({ from: at, to: t, kind: k });
          kind = k;
        }
        if (l.el > cur.maxEl) {
          cur.maxEl = l.el;
          cur.peak = t;
        }
      }
      cur.set = t;
      cur.setAz = l.az;
    } else if (cur) {
      const set = edge(prevT, t, (x) => elAt(x) < minEl);
      cur.set = set;
      cur.parts[cur.parts.length - 1].to = set;
      // The highest point lies within one step of the highest sample.
      let lo = Math.max(cur.rise, cur.peak - PASS_STEP);
      let hi = Math.min(set, cur.peak + PASS_STEP);
      for (let i = 0; i < 14; i++) {
        const a = lo + (hi - lo) / 3;
        const z = hi - (hi - lo) / 3;
        if (elAt(a) < elAt(z)) lo = a;
        else hi = z;
      }
      cur.peak = (lo + hi) / 2;
      cur.maxEl = elAt(cur.peak);
      cur.visibleMs = cur.parts.reduce((s, p) => s + (p.kind === "visible" ? p.to - p.from : 0), 0);
      out.push(cur);
      cur = null;
      kind = null;
    }
    prevT = t;
    if (l.el < -40 && !cur) {
      // The craft is on the far side of the Earth: it cannot rise for several minutes.
      t += PASS_STEP * 6;
    }
  }
  return out;
}

/** Visible passes for many sites at once, used to pick a city with a pass coming up. */
export function firstVisible(id: CraftId, sites: Site[], from: number, to: number, step = 30_000): (number | null)[] {
  const minEl = CRAFT_BY_ID.get(id)!.minEl;
  const obs = sites.map(observer);
  const found: (number | null)[] = sites.map(() => null);
  let left = sites.length;
  const m = model(id);
  for (let t = from; t <= to && left > 0; t += step) {
    const f = posAt(m, null, t);
    let sun: Sun | null = null;
    for (let i = 0; i < obs.length; i++) {
      if (found[i] !== null) continue;
      const l = lookFrom(obs[i], f.x, f.y, f.z);
      if (l.el < minEl) continue;
      sun ??= sunAt(t);
      if (!inSunlight(f.x, f.y, f.z, sun)) break;
      if (sunAltitude(sun, sites[i].lat, sites[i].lon) < -6) {
        found[i] = t;
        left--;
      }
    }
  }
  return found;
}

/* ---------------------------------------------------------------- formatting */

