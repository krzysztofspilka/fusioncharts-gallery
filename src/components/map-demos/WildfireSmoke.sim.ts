/**
 * The wildfire model: five fictional fires, satellite detections every 10 minutes, a wind field,
 * smoke carried downwind as puffs, and hourly air quality for every county the example follows.
 *
 * Everything is worked out once, for a fixed 72-hour window (24 hours of history, then the 48 hours
 * the scrubber covers), so any moment can be shown at once and scrubbing back is free. Fires,
 * detections, smoke and AQI values are simulated; states, counties and populations are real.
 */

import { rng } from "@/lib/data";
import {
  COUNTIES,
  COUNTIES_BY_STATE,
  countyName,
  distKm,
  isDetail,
  move,
  STATES,
  type County,
  type DetailCode,
  type LatLon,
} from "./WildfireSmoke.geo";

/* Time --------------------------------------------------------------------------------------------- */

export const PASS_MIN = 10;
export const PER_HOUR = 60 / PASS_MIN;
/** Hours the scrubber covers. Position 0 is Thursday 06:00 PDT. */
const HOURS = 48;
export const PASSES = HOURS * PER_HOUR;
/** Hours of history before the scrubber starts, so the first frame already has a day of detections. */
export const WARM_H = 24;
const WARM = WARM_H * PER_HOUR;
/** Thursday 20 August 2026, 06:00 PDT. */
const START_UTC = Date.UTC(2026, 7, 20, 13, 0);
const PDT = -7;

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function local(pass: number): Date {
  return new Date(START_UTC + pass * PASS_MIN * 60_000 + PDT * 3_600_000);
}

const two = (n: number) => String(n).padStart(2, "0");

/** "Thu 20 Aug, 06:00 PDT" */
export function stamp(pass: number): string {
  const d = local(pass);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} Aug, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} PDT`;
}

/** "06:40" for a pass. */
export function timeOf(pass: number): string {
  const d = local(pass);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}

/** "06:00" for an hour index. */
export function clock(h: number): string {
  const d = local(h * PER_HOUR);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}

/** Local solar hour at a longitude, 0 to 24. `t` is hours since the scrubber's start. */
function solar(t: number, lon: number): number {
  const utc = 13 + t + lon / 15;
  return ((utc % 24) + 24) % 24;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* Wind ---------------------------------------------------------------------------------------------- */

export interface Wind {
  /** Where the wind blows from, degrees clockwise from north. */
  from: number;
  mph: number;
}

/** The overnight wind event over Northern California, 0 to 1. Hours since the scrubber's start. */
function eventLevel(t: number): number {
  return smooth(12, 17, t) * (1 - smooth(25, 32, t));
}

/** Where the event wind blows towards: west winds in the evening veer north-west after midnight. */
function eventBearing(t: number): number {
  return 92 + 40 * smooth(14, 22, t) + 6 * smooth(22, 28, t);
}

const EVENT_AT: LatLon = [39.0, -121.6];

/** Wind vector (towards east, towards north) in mph. `t` is hours since the scrubber's start. */
function windVec(lat: number, lon: number, t: number): [number, number] {
  const sh = solar(t, lon);
  const diurnal = 0.7 + 0.5 * Math.max(0, Math.sin((Math.PI * (sh - 8)) / 12));
  // Westerlies, stronger in the north, with a slow wave along them.
  let to = 84 + 16 * Math.sin((lon + 100) * 0.07 + t * 0.03) - 10 * Math.cos(lat * 0.2);
  let mph = (4 + 9 * Math.min(1, Math.max(0, (lat - 30) / 18))) * diurnal;
  // Gulf moisture: light southerlies over the South-East.
  const se = smooth(37, 33, lat) * smooth(-97, -92, lon);
  to = to * (1 - se) + 20 * se;
  mph = mph * (1 - se) + 5 * diurnal * se;
  // South-west: afternoon south-westerlies.
  const sw = smooth(38, 35, lat) * smooth(-103, -106, lon);
  to = to * (1 - sw) + 50 * sw;
  mph = mph * (1 - sw) + 9 * diurnal * diurnal * sw;
  let u = mph * Math.sin(to * (Math.PI / 180));
  let v = mph * Math.cos(to * (Math.PI / 180));
  // The overnight event over Northern California.
  const dk = distKm([lat, lon], EVENT_AT);
  const w = Math.exp(-(dk * dk) / (2 * 330 * 330)) * eventLevel(t);
  if (w > 0.001) {
    const eb = eventBearing(t) * (Math.PI / 180);
    const es = 12 + 11 * smooth(15, 20, t) * (1 - smooth(24, 30, t));
    u = u * (1 - w) + es * Math.sin(eb) * w;
    v = v * (1 - w) + es * Math.cos(eb) * w;
  }
  return [u, v];
}

export function windAt(lat: number, lon: number, t: number): Wind {
  const [u, v] = windVec(lat, lon, t);
  const to = (Math.atan2(u, v) * 180) / Math.PI;
  return { from: (to + 180 + 360) % 360, mph: Math.hypot(u, v) };
}

/* Fires ---------------------------------------------------------------------------------------------- */

export interface FireDef {
  id: string;
  name: string;
  short: string;
  state: DetailCode;
  county: string;
  at: LatLon;
  prescribed: boolean;
  /** Detections per 10-minute pass at activity 1. */
  rate: number;
  /** Head spread, km an hour at activity 1 in a 10 mph wind. */
  ros: number;
  /** Size when the window opens, km. */
  len0: number;
  wid0: number;
  /** Typical fire radiative power of one detection, MW. */
  frp: number;
  /** Containment, percent, at the start and end of the window. */
  contain: [number, number];
  started: string;
}

export const FIRES: FireDef[] = [
  { id: "elk", name: "Elk Hollow Fire", short: "Elk Hollow", state: "CA", county: "Lake", at: [39.42, -122.78], prescribed: false, rate: 3.2, ros: 0.2, len0: 9, wid0: 4.5, frp: 22, contain: [15, 22], started: "Tue 18 Aug" },
  { id: "lookout", name: "Lookout Fork Fire", short: "Lookout Fork", state: "OR", county: "Lane", at: [43.72, -122.3], prescribed: false, rate: 2.3, ros: 0.05, len0: 9, wid0: 5, frp: 22, contain: [35, 44], started: "Sat 15 Aug" },
  { id: "granite", name: "Granite Gulch Fire", short: "Granite Gulch", state: "ID", county: "Idaho", at: [46.1, -114.95], prescribed: false, rate: 2.4, ros: 0.06, len0: 10, wid0: 6, frp: 20, contain: [10, 16], started: "Sun 16 Aug" },
  { id: "rimrock", name: "Rimrock Fire", short: "Rimrock", state: "AZ", county: "Coconino", at: [34.42, -111.15], prescribed: false, rate: 1.5, ros: 0.05, len0: 4, wid0: 2, frp: 14, contain: [55, 70], started: "Mon 17 Aug" },
  { id: "okefenokee", name: "Okefenokee prescribed burn", short: "Prescribed burn", state: "GA", county: "Charlton", at: [30.88, -82.3], prescribed: true, rate: 1, ros: 0.03, len0: 2, wid0: 1.5, frp: 8, contain: [0, 0], started: "Thu 20 Aug" },
];

export const HERO = 0;

/** How hard a fire is burning, roughly 0.3 at night to 1.3 in the afternoon; the hero's overnight run reaches 4.5. */
export function activity(f: number, t: number): number {
  const fire = FIRES[f];
  const sh = solar(t, fire.at[1]);
  if (fire.prescribed) {
    // Planned burns: lit mid-morning on burn days, out by evening.
    const day = Math.floor((t + 13 + fire.at[1] / 15) / 24);
    if (day % 2 === 1 && t > -10) return 0;
    return sh > 10 && sh < 17.5 ? 1.1 * Math.sin((Math.PI * (sh - 10)) / 7.5) : 0;
  }
  const diurnal = 0.32 + 1 * Math.max(0, Math.sin((Math.PI * (sh - 9)) / 12)) ** 1.3;
  if (f !== HERO) return diurnal;
  const run = smooth(13, 17.5, t) * (1 - smooth(25, 31, t));
  // Once it has run, a bigger fire stays more active.
  return diurnal * (1 + 0.6 * smooth(20, 30, t)) + 4.2 * run;
}

/* The precomputed model -------------------------------------------------------------------------------- */

export interface Detection {
  f: number;
  /** Pass index; 0 is the scrubber's start. */
  p: number;
  lat: number;
  lon: number;
  /** Fire radiative power, MW. */
  frp: number;
}

interface FireTrack {
  /** Head of the fire after each pass, from the start of history. Index p + WARM. */
  head: LatLon[];
  /** Spread direction after each pass, degrees. */
  heading: number[];
  /** Burned area after each pass, acres. */
  acres: number[];
}

/** One puff of smoke, emitted every 20 minutes from each fire. */
interface Puff {
  f: number;
  /** Emission step, 20-minute steps from the start of history. */
  e: number;
  q: number;
  /** Positions and distance travelled at each step since emission. */
  lat: Float32Array;
  lon: Float32Array;
  km: Float32Array;
}

export const AQI_CATS = [
  { name: "Good", short: "Good", lo: 0, hi: 50, pmLo: 0, pmHi: 9 },
  { name: "Moderate", short: "Moderate", lo: 51, hi: 100, pmLo: 9.1, pmHi: 35.4 },
  { name: "Unhealthy for sensitive groups", short: "Sensitive groups", lo: 101, hi: 150, pmLo: 35.5, pmHi: 55.4 },
  { name: "Unhealthy", short: "Unhealthy", lo: 151, hi: 200, pmLo: 55.5, pmHi: 125.4 },
  { name: "Very unhealthy", short: "Very unhealthy", lo: 201, hi: 300, pmLo: 125.5, pmHi: 225.4 },
  { name: "Hazardous", short: "Hazardous", lo: 301, hi: 500, pmLo: 225.5, pmHi: 325.4 },
] as const;

export type Cat = 0 | 1 | 2 | 3 | 4 | 5;
const UNHEALTHY: Cat = 3;

/** US AQI for a PM2.5 concentration, with the 2024 breakpoints. */
export function aqiOf(pm: number): number {
  const c = Math.max(0, Math.floor(pm * 10) / 10);
  for (const k of AQI_CATS) {
    if (c <= k.pmHi) return Math.round(((k.hi - k.lo) / (k.pmHi - k.pmLo)) * (c - k.pmLo) + k.lo);
  }
  return 500;
}

export function catOf(aqi: number): Cat {
  for (let i = 0; i < AQI_CATS.length; i++) if (aqi <= AQI_CATS[i].hi) return i as Cat;
  return 5;
}

/** Air for one hour: NowCast-style PM2.5 (weighted over three hours), AQI and category for every county. */
export interface AirHour {
  pm: Float32Array;
  aqi: Uint16Array;
  cat: Uint8Array;
}

export interface StateAir {
  /** People in each AQI category. */
  people: number[];
  /** Counties in each category; zero for states the example does not follow county by county. */
  counties: number[];
  worst: { county: County; aqi: number } | null;
}

type EventKind = "worse" | "better" | "fire";

interface ModelEvent {
  h: number;
  kind: EventKind;
  /** 0 normal, 1 watch, 2 critical. */
  level: 0 | 1 | 2;
  title: string;
  detail: string;
  county?: string;
  fire?: number;
  /** For sorting within an hour. */
  weight: number;
}

export interface Model {
  detections: Detection[];
  /** Index of the first detection of each pass, for passes -WARM..PASSES (and one past the end). */
  passStart: Int32Array;
  tracks: FireTrack[];
  /** Detections and summed FRP per fire per hour, index h + WARM_H. */
  hourCount: number[][];
  hourFrp: number[][];
  puffs: Puff[][];
  /** Air for hours -WARM_H + 2 .. HOURS, index h + WARM_H. */
  air: AirHour[];
  states: Record<string, StateAir>[];
  events: ModelEvent[];
}

const STEP_H = 1 / 3;
const STEPS_PER_HOUR = 3;
const PUFF_LIFE = 30 * STEPS_PER_HOUR;
const KM_PER_MI = 1.609;

function gauss(r: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
}

function buildFires(r: () => number) {
  const detections: Detection[] = [];
  const passStart = new Int32Array(WARM + PASSES + 2);
  const tracks: FireTrack[] = FIRES.map((fire) => {
    const t0 = -WARM_H;
    const w0 = windAt(fire.at[0], fire.at[1], t0);
    const heading0 = (w0.from + 180) % 360;
    return { head: [move(fire.at, heading0, fire.len0 * 0.6)], heading: [heading0], acres: [Math.round((Math.PI / 4) * fire.len0 * fire.wid0 * 247.1)] };
  });
  const travelled = FIRES.map(() => 0);
  const hourCount = FIRES.map(() => new Array(WARM_H + HOURS + 1).fill(0));
  const hourFrp = FIRES.map(() => new Array(WARM_H + HOURS + 1).fill(0));

  for (let p = -WARM; p <= PASSES; p++) {
    passStart[p + WARM] = detections.length;
    const t = (p * PASS_MIN) / 60;
    FIRES.forEach((fire, f) => {
      const tr = tracks[f];
      const k = tr.head.length - 1;
      const head = tr.head[k];
      const w = windAt(head[0], head[1], t);
      const heading = (w.from + 180) % 360;
      const a = activity(f, t);
      // Spread: the head runs downwind, faster in a strong wind.
      const step = (fire.ros * a * (0.4 + w.mph / 12)) / PER_HOUR;
      const next = move(head, heading, step);
      travelled[f] += step;
      const len = fire.len0 + travelled[f];
      const wid = fire.wid0 + 0.38 * travelled[f];
      if (p > -WARM) {
        tr.head.push(next);
        tr.heading.push(heading);
        tr.acres.push(Math.round((Math.PI / 4) * len * wid * 247.1));
      }
      // Detections from this pass.
      const mean = fire.rate * a;
      let n = Math.floor(mean * (0.65 + 0.7 * r()));
      if (r() < mean - Math.floor(mean)) n++;
      const hi = Math.floor(p / PER_HOUR) + WARM_H;
      for (let d = 0; d < n; d++) {
        const roll = r();
        let at: LatLon;
        let power = fire.frp * Math.pow(Math.max(0.2, a), 0.4) * Math.exp(0.55 * gauss(r));
        const path = tr.head;
        if (roll < 0.55) {
          // The head.
          at = move(move(next, heading, 0.5 * gauss(r)), heading + 90, wid * 0.16 * gauss(r));
          power *= 1.6;
        } else if (roll < 0.88) {
          // The flanks, along the last twelve hours of the head's path.
          const back = Math.min(path.length - 1, Math.floor(r() * 12 * PER_HOUR));
          const j = path.length - 1 - back;
          const side = r() < 0.5 ? -1 : 1;
          at = move(move(path[j], tr.heading[j] + 90 * side, (wid / 2) * (0.75 + 0.4 * r())), tr.heading[j], 0.4 * gauss(r));
          power *= 0.8;
        } else {
          // Smouldering inside the burned area.
          const j = Math.floor(r() * path.length);
          at = move(path[j], tr.heading[j] + 90, (wid / 2) * 0.7 * (2 * r() - 1));
          power *= 0.35;
        }
        const frp = Math.min(900, Math.max(1.5, power));
        detections.push({ f, p, lat: at[0], lon: at[1], frp });
        if (hi >= 0 && hi < hourCount[f].length) {
          hourCount[f][hi]++;
          hourFrp[f][hi] += frp;
        }
      }
    });
  }
  passStart[WARM + PASSES + 1] = detections.length;
  return { detections, passStart, tracks, hourCount, hourFrp };
}

/** Smoke puffs: emitted every 20 minutes at each fire's head, carried by the wind for up to 30 hours. */
function buildPuffs(detections: Detection[], passStart: Int32Array, tracks: FireTrack[]): Puff[][] {
  const totalSteps = (WARM_H + HOURS) * STEPS_PER_HOUR + 1;
  return FIRES.map((fire, f) => {
    const list: Puff[] = [];
    for (let e = 0; e < totalSteps; e++) {
      // Two passes per step.
      const p0 = e * 2 - WARM;
      let q = 0;
      for (let p = p0; p < p0 + 2 && p <= PASSES; p++) {
        for (let i = passStart[p + WARM]; i < passStart[p + WARM + 1]; i++) if (detections[i].f === f) q += detections[i].frp;
      }
      if (q <= 0) continue;
      if (fire.prescribed) q *= 0.6;
      const head = tracks[f].head[Math.min(tracks[f].head.length - 1, Math.max(0, p0 + WARM))];
      const n = Math.min(PUFF_LIFE + 1, totalSteps - e + 12 * STEPS_PER_HOUR);
      const lat = new Float32Array(n);
      const lon = new Float32Array(n);
      const km = new Float32Array(n);
      let pos: LatLon = [head[0], head[1]];
      let dist = 0;
      for (let s = 0; s < n; s++) {
        lat[s] = pos[0];
        lon[s] = pos[1];
        km[s] = dist;
        const t = ((e + s) * STEP_H) - WARM_H;
        const [u, v] = windVec(pos[0], pos[1], t);
        // Smoke aloft rides a little faster than the surface wind.
        const ku = 1.15 * KM_PER_MI * STEP_H;
        pos = [pos[0] + (v * ku) / 111.2, pos[1] + (u * ku) / (111.2 * Math.cos(pos[0] * (Math.PI / 180)))];
        dist += Math.hypot(u, v) * ku;
      }
      list.push({ f, e, q, lat, lon, km });
    }
    return list;
  });
}

/** Puff spread, km: wider as it travels and ages. */
const sigma = (km: number, steps: number) => 4 + 0.12 * km + 0.5 * steps * STEP_H;

/** Smoke scale: µg/m³ of PM2.5 per MW of emitted fire power, after spreading. */
const K = 4.8;

function inversion(t: number, lon: number): number {
  const sh = solar(t, lon);
  return 1 + 0.3 * Math.max(0, Math.cos((Math.PI * (sh - 3)) / 12)) - 0.15 * Math.max(0, Math.sin((Math.PI * (sh - 9)) / 12));
}

/** Smoke PM2.5 from one puff at a point, at 20-minute step `s`. */
function puffAt(pf: Puff, s: number, lat: number, lon: number): number {
  const a = s - pf.e;
  if (a < 1 || a >= pf.lat.length) return 0;
  const sg = sigma(pf.km[a], a);
  const dy = (lat - pf.lat[a]) * 111.2;
  const dx = (lon - pf.lon[a]) * 111.2 * Math.cos(lat * (Math.PI / 180));
  const d2 = dx * dx + dy * dy;
  if (d2 > 16 * sg * sg) return 0;
  return ((K * pf.q) / (sg * sg)) * Math.exp(-d2 / (2 * sg * sg)) * Math.exp(-(a * STEP_H) / 20);
}

/** Background PM2.5: cleaner in the country, a little worse in big cities and at rush hour. */
function background(c: County, t: number): number {
  const sh = solar(t, c.centroid[1]);
  const rush = 0.12 * Math.exp(-((sh - 8) ** 2) / 3) + 0.1 * Math.exp(-((sh - 19) ** 2) / 4);
  const seed = ((c.i * 2654435761) >>> 0) / 4294967296;
  return (2.6 + 1.5 * Math.log10(1 + c.people / 20000) + 1.6 * seed) * (1 + rush) + 0.4 * Math.sin(t * 0.4 + c.i);
}

/** Hourly raw PM2.5 for every county, then NowCast-style smoothing. */
function buildAir(puffs: Puff[][]): AirHour[] {
  const n = COUNTIES.length;
  const raw: Float32Array[] = [];
  // Which puffs can reach which counties: a box per puff per hour, checked before the exponent.
  for (let hi = 0; hi <= WARM_H + HOURS; hi++) {
    const t = hi - WARM_H;
    const s = hi * STEPS_PER_HOUR;
    const pm = new Float32Array(n);
    for (let i = 0; i < n; i++) pm[i] = background(COUNTIES[i], t);
    for (const list of puffs) {
      for (const pf of list) {
        const a = s - pf.e;
        if (a < 1 || a >= pf.lat.length) continue;
        const reach = (4 * sigma(pf.km[a], a)) / 111.2;
        const plat = pf.lat[a];
        const plon = pf.lon[a];
        const lonReach = reach / Math.cos(plat * (Math.PI / 180));
        for (let i = 0; i < n; i++) {
          const c = COUNTIES[i];
          if (Math.abs(c.centroid[0] - plat) > reach + 1.2 || Math.abs(c.centroid[1] - plon) > lonReach + 1.6) continue;
          let v = 0;
          for (const sm of c.samples) v += sm.w * puffAt(pf, s, sm.at[0], sm.at[1]);
          if (v > 0) pm[i] += v * inversion(t, c.centroid[1]);
        }
      }
    }
    raw.push(pm);
  }
  return raw.map((pm, hi) => {
    const a = raw[Math.max(0, hi - 1)];
    const b = raw[Math.max(0, hi - 2)];
    const now = new Float32Array(n);
    const aqi = new Uint16Array(n);
    const cat = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      now[i] = 0.5 * pm[i] + 0.3 * a[i] + 0.2 * b[i];
      aqi[i] = aqiOf(now[i]);
      cat[i] = catOf(aqi[i]);
    }
    return { pm: now, aqi, cat };
  });
}

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};

/** States the example does not follow county by county: clean air, with a little Moderate in places. */
function quietShare(code: string, t: number): number {
  const sh = solar(t, STATES[code].geo[1]);
  return 0.02 + 0.13 * hash(code) + 0.05 * Math.exp(-((sh - 8) ** 2) / 4);
}

function buildStates(air: AirHour[]): Record<string, StateAir>[] {
  return air.map((hour, hi) => {
    const t = hi - WARM_H;
    const out: Record<string, StateAir> = {};
    for (const s of Object.values(STATES)) {
      if (isDetail(s.code)) {
        const people = [0, 0, 0, 0, 0, 0];
        const counties = [0, 0, 0, 0, 0, 0];
        let worst: StateAir["worst"] = null;
        for (const c of COUNTIES_BY_STATE[s.code]) {
          const k = hour.cat[c.i];
          people[k] += c.people;
          counties[k]++;
          if (!worst || hour.aqi[c.i] > worst.aqi) worst = { county: c, aqi: hour.aqi[c.i] };
        }
        // Scale to the state's full population: county figures are rounded.
        const sum = people.reduce((x, y) => x + y, 0) || 1;
        out[s.code] = { people: people.map((p) => (p * s.people * 1000) / sum), counties, worst };
      } else {
        const m = quietShare(s.code, t);
        const total = s.people * 1000;
        out[s.code] = { people: [total * (1 - m), total * m, 0, 0, 0, 0], counties: [0, 0, 0, 0, 0, 0], worst: null };
      }
    }
    return out;
  });
}

export const fmtPeople = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(Math.round(n));

export const fmtAcres = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");

function buildEvents(air: AirHour[], tracks: FireTrack[], hourCount: number[][]): ModelEvent[] {
  const events: ModelEvent[] = [];
  for (let hi = 3; hi < air.length; hi++) {
    const h = hi - WARM_H;
    const now = air[hi];
    const before = air[hi - 1];
    const up: ModelEvent[] = [];
    const down: ModelEvent[] = [];
    for (const c of COUNTIES) {
      const a = before.cat[c.i];
      const b = now.cat[c.i];
      if (a === b || Math.max(a, b) < 2) continue;
      const name = countyName(c.name, c.state);
      if (b > a) {
        up.push({
          h,
          kind: "worse",
          level: b >= UNHEALTHY ? 2 : 1,
          title: `${name} is now ${AQI_CATS[b].name}`,
          detail: `AQI ${now.aqi[c.i]}, up from ${AQI_CATS[a].name}. ${fmtPeople(c.people)} people`,
          county: c.key,
          weight: c.people * (1 + b),
        });
      } else {
        down.push({
          h,
          kind: "better",
          level: b >= UNHEALTHY ? 2 : b === 2 ? 1 : 0,
          title: `${name} improves to ${AQI_CATS[b].name}`,
          detail: `AQI ${now.aqi[c.i]}, down from ${AQI_CATS[a].name}`,
          county: c.key,
          weight: c.people * 0.5,
        });
      }
    }
    up.sort((x, y) => y.weight - x.weight);
    down.sort((x, y) => y.weight - x.weight);
    events.push(...up.slice(0, 3), ...down.slice(0, 1));
    // Fire milestones.
    FIRES.forEach((fire, f) => {
      if (fire.prescribed) return;
      const step = f === HERO ? 10000 : 5000;
      const p = hi * PER_HOUR;
      const prev = tracks[f].acres[Math.max(0, p - PER_HOUR)];
      const cur = tracks[f].acres[Math.min(tracks[f].acres.length - 1, p)];
      if (Math.floor(cur / step) > Math.floor(prev / step)) {
        const mark = Math.floor(cur / step) * step;
        events.push({ h, kind: "fire", level: f === HERO ? 2 : 1, title: `${fire.name} passes ${mark.toLocaleString("en-US")} acres`, detail: `${hourCount[f][hi]} detections in the last hour`, fire: f, weight: 1e9 });
      }
      const counts = hourCount[f];
      const record = Math.max(0, ...counts.slice(0, hi));
      if (f === HERO && counts[hi] >= 60 && counts[hi] >= record * 1.15 + 3) {
        events.push({ h, kind: "fire", level: 2, title: `${fire.name}: ${counts[hi]} detections in an hour`, detail: "The most since it started", fire: f, weight: 2e9 });
      }
    });
  }
  return events;
}

let cached: Model | null = null;

export function getModel(): Model {
  if (cached) return cached;
  const r = rng(20260820);
  const fires = buildFires(r);
  const puffs = buildPuffs(fires.detections, fires.passStart, fires.tracks);
  const air = buildAir(puffs);
  const states = buildStates(air);
  const events = buildEvents(air, fires.tracks, fires.hourCount);
  cached = { ...fires, puffs, air, states, events };
  return cached;
}

/* Reading the model at a moment --------------------------------------------------------------------- */

/** Hour index containing a pass. */
export const hourOf = (pass: number) => Math.floor(pass / PER_HOUR);

export function airAt(m: Model, h: number): AirHour {
  return m.air[Math.min(m.air.length - 1, Math.max(0, h + WARM_H))];
}

export function statesAt(m: Model, h: number): Record<string, StateAir> {
  return m.states[Math.min(m.states.length - 1, Math.max(0, h + WARM_H))];
}

/** Detections between two passes, inclusive. */
export function detectionsBetween(m: Model, from: number, to: number): Detection[] {
  const a = m.passStart[Math.max(0, from + WARM)];
  const b = m.passStart[Math.min(m.passStart.length - 1, to + WARM + 1)];
  return m.detections.slice(a, b);
}

export function acresAt(m: Model, f: number, pass: number): number {
  const a = m.tracks[f].acres;
  return a[Math.min(a.length - 1, Math.max(0, pass + WARM))];
}

export function headAt(m: Model, f: number, pass: number): LatLon {
  const a = m.tracks[f].head;
  return a[Math.min(a.length - 1, Math.max(0, pass + WARM))];
}

/** Detections per hour for one fire (or all, with f = -1), the 24 hours up to the current pass. */
export function hourly(m: Model, f: number, pass: number): { h: number; count: number; frp: number }[] {
  const end = hourOf(pass);
  const out: { h: number; count: number; frp: number }[] = [];
  const within = pass - end * PER_HOUR;
  for (let h = end - 23; h <= end; h++) {
    let count = 0;
    let frp = 0;
    if (h === end) {
      // The current hour, counted up to this pass.
      for (const d of detectionsBetween(m, h * PER_HOUR, h * PER_HOUR + within)) {
        if (f >= 0 && d.f !== f) continue;
        count++;
        frp += d.frp;
      }
    } else {
      const fs = f >= 0 ? [f] : FIRES.map((_, i) => i);
      for (const i of fs) {
        count += m.hourCount[i][h + WARM_H] ?? 0;
        frp += m.hourFrp[i][h + WARM_H] ?? 0;
      }
    }
    out.push({ h, count, frp });
  }
  return out;
}

/* The smoke forecast: where each fire's smoke will be over the next 12 hours, as outlines. -------- */

export interface SmokeShape {
  f: number;
  /** 0: light smoke, 1: heavy smoke. */
  level: 0 | 1;
  rings: LatLon[][];
}

const SMOKE_LEVELS = [5, 35.5];

const shapeCache = new Map<number, SmokeShape[]>();

/** Joins marching-squares segments into closed rings. */
function joinSegments(segs: [number, number, number, number][]): [number, number][][] {
  const key = (x: number, y: number) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;
  const byStart = new Map<string, number[]>();
  segs.forEach((s, i) => {
    const k = key(s[0], s[1]);
    const list = byStart.get(k);
    if (list) list.push(i);
    else byStart.set(k, [i]);
  });
  const used = new Uint8Array(segs.length);
  const rings: [number, number][][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    const ring: [number, number][] = [[segs[i][0], segs[i][1]]];
    let cur = i;
    for (let guard = 0; guard < segs.length; guard++) {
      used[cur] = 1;
      const [, , x, y] = segs[cur];
      ring.push([x, y]);
      const next = (byStart.get(key(x, y)) ?? []).find((j) => !used[j]);
      if (next === undefined) break;
      cur = next;
    }
    if (ring.length > 4) rings.push(ring);
  }
  return rings;
}

/** Marching squares on a grid that is zero along its edges, so every contour closes. */
function contour(grid: Float32Array, nx: number, ny: number, level: number): [number, number][][] {
  const segs: [number, number, number, number][] = [];
  const v = (i: number, j: number) => grid[j * nx + i];
  const lerp = (a: number, b: number) => (level - a) / (b - a);
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = v(i, j);
      const b = v(i + 1, j);
      const c = v(i + 1, j + 1);
      const d = v(i, j + 1);
      const code = (a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const top: [number, number] = [i + lerp(a, b), j];
      const right: [number, number] = [i + 1, j + lerp(b, c)];
      const bottom: [number, number] = [i + lerp(d, c), j + 1];
      const left: [number, number] = [i, j + lerp(a, d)];
      // Segments run with the inside on their right, so rings come out consistently wound.
      const add = (p: [number, number], q: [number, number]) => segs.push([p[0], p[1], q[0], q[1]]);
      switch (code) {
        case 1: add(bottom, left); break;
        case 2: add(right, bottom); break;
        case 3: add(right, left); break;
        case 4: add(top, right); break;
        case 5: add(top, left); add(bottom, right); break;
        case 6: add(top, bottom); break;
        case 7: add(top, left); break;
        case 8: add(left, top); break;
        case 9: add(bottom, top); break;
        case 10: add(left, bottom); add(right, top); break;
        case 11: add(right, top); break;
        case 12: add(left, right); break;
        case 13: add(bottom, right); break;
        case 14: add(left, bottom); break;
      }
    }
  }
  return joinSegments(segs);
}

function chaikin(ring: LatLon[]): LatLon[] {
  const out: LatLon[] = [];
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) {
    const p = ring[i];
    const q = ring[i + 1];
    out.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]);
  }
  out.push(out[0]);
  return out;
}

/** Smoke expected over the next 12 hours: the most each grid cell sees at any point in the window. */
export function smokeShapes(m: Model, h: number): SmokeShape[] {
  const hit = shapeCache.get(h);
  if (hit) return hit;
  const out: SmokeShape[] = [];
  const snaps = [0, 2, 4, 6, 8, 10, 12].map((d) => (h + d + WARM_H) * STEPS_PER_HOUR);
  FIRES.forEach((fire, f) => {
    // Puffs alive in the window, at each snapshot.
    const live: { lat: number; lon: number; sg: number; amp: number }[][] = snaps.map(() => []);
    let s0 = 90;
    let n0 = -90;
    let w0 = 180;
    let e0 = -180;
    for (const pf of m.puffs[f]) {
      snaps.forEach((s, k) => {
        const a = s - pf.e;
        if (a < 1 || a >= pf.lat.length) return;
        const sg = sigma(pf.km[a], a);
        const amp = ((K * pf.q) / (sg * sg)) * Math.exp(-(a * STEP_H) / 20) * 1.15;
        if (amp < SMOKE_LEVELS[0] * 0.6) return;
        live[k].push({ lat: pf.lat[a], lon: pf.lon[a], sg, amp });
        const r = (2.5 * sg) / 111.2;
        s0 = Math.min(s0, pf.lat[a] - r);
        n0 = Math.max(n0, pf.lat[a] + r);
        w0 = Math.min(w0, pf.lon[a] - r * 1.4);
        e0 = Math.max(e0, pf.lon[a] + r * 1.4);
      });
    }
    if (n0 <= s0) return;
    const cell = f === HERO ? 0.06 : 0.08;
    const cosLat = Math.cos(((s0 + n0) / 2) * (Math.PI / 180));
    const lonCell = cell / cosLat;
    const nx = Math.min(140, Math.ceil((e0 - w0) / lonCell) + 3);
    const ny = Math.min(140, Math.ceil((n0 - s0) / cell) + 3);
    const west = w0 - lonCell;
    const north = n0 + cell;
    const grid = new Float32Array(nx * ny);
    const snap = new Float32Array(nx * ny);
    for (const list of live) {
      snap.fill(0);
      for (const pz of list) {
        const reach = (3 * pz.sg) / 111.2;
        const i0 = Math.max(1, Math.floor((pz.lon - reach / cosLat - west) / lonCell));
        const i1 = Math.min(nx - 2, Math.ceil((pz.lon + reach / cosLat - west) / lonCell));
        const j0 = Math.max(1, Math.floor((north - pz.lat - reach) / cell));
        const j1 = Math.min(ny - 2, Math.ceil((north - pz.lat + reach) / cell));
        for (let j = j0; j <= j1; j++) {
          const lat = north - j * cell;
          const dy = (lat - pz.lat) * 111.2;
          for (let i = i0; i <= i1; i++) {
            const dx = (west + i * lonCell - pz.lon) * 111.2 * cosLat;
            snap[j * nx + i] += pz.amp * Math.exp(-(dx * dx + dy * dy) / (2 * pz.sg * pz.sg));
          }
        }
      }
      for (let k = 0; k < grid.length; k++) if (snap[k] > grid[k]) grid[k] = snap[k];
    }
    SMOKE_LEVELS.forEach((level, li) => {
      const rings = contour(grid, nx, ny, level)
        .map((ring) => chaikin(chaikin(ring.map(([i, j]) => [north - j * cell, west + i * lonCell] as LatLon))))
        .filter((ring) => ring.length > 8);
      if (rings.length) out.push({ f, level: li as 0 | 1, rings });
    });
  });
  if (shapeCache.size > 80) shapeCache.clear();
  shapeCache.set(h, out);
  return out;
}

/* Summaries for the header ---------------------------------------------------------------------------- */

