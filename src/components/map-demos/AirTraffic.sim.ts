/**
 * Sky over Europe: a seeded, deterministic model of one summer day of European air traffic.
 *
 * Everything is a function of the time of day and whether the storm scenario is on, so the
 * scrubber can jump anywhere and the same picture comes back. Aircraft are a 1-in-10 sample
 * of the network; the counts, rates and delays on screen are at network scale.
 */
import { rng } from "@/lib/data";
import {
  AIRPORT_INDEX,
  AIRPORTS,
  airspaceAt,
  CLOSED,
  COUNTRIES,
  distanceKm,
  greatCircle,
  project,
} from "./AirTraffic.geo";

export const TICK_MS = 2000;
export const DAY = 1440;
/** One aircraft is drawn for every SAMPLE flights. */
export const SAMPLE = 12;
export const START_T = 14 * 60 + 20;

/* The storm scenario: a line of thunderstorms over southern Germany from 15:00. */
const STORM_T0 = 15 * 60;
export const SCENARIO_FROM = 14 * 60 + 50;
export const SCENARIO_TO = 17 * 60 + 10;
export const SCENARIO_SECONDS = 60;

/** Simulated minutes per 2-second tick at each speed. */
export const MINUTES_PER_TICK: Record<1 | 10 | 60, number> = { 1: 1, 10: 10, 60: 60 };

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export function clock(t: number): string {
  const m = ((Math.floor(t) % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/* Daily rhythm: share of the day's departures in each hour. */

const HOURLY = [0.3, 0.18, 0.12, 0.12, 0.25, 0.95, 2.4, 3.5, 3.7, 3.6, 3.5, 3.4, 3.4, 3.5, 3.5, 3.45, 3.5, 3.6, 3.5, 3.2, 2.7, 2.1, 1.4, 0.7];
const HOURLY_SUM = HOURLY.reduce((a, b) => a + b, 0);
const HOUR_SHARE = HOURLY.map((v) => v / HOURLY_SUM);

/** Share of the day's traffic per minute at time t, interpolated between hour centres. */
function rateAt(t: number): number {
  const h = (((t / 60 - 0.5) % 24) + 24) % 24;
  const i = Math.floor(h);
  const f = h - i;
  return (HOUR_SHARE[i] * (1 - f) + HOUR_SHARE[(i + 1) % 24] * f) / 60;
}

/** Share of the day's departures that have left by time t. */
export function cumShare(t: number): number {
  const m = clamp(t, 0, DAY);
  const h = Math.floor(m / 60);
  let s = 0;
  for (let i = 0; i < h && i < 24; i++) s += HOUR_SHARE[i];
  if (h < 24) s += (HOUR_SHARE[h] * (m - h * 60)) / 60;
  return s;
}

const TOTAL_TODAY = 36_820;
export const TOTAL_LAST_YEAR = 35_640;

/* Airlines, all fictional. */

interface Airline {
  code: string;
  name: string;
  hubs: string[];
}

const AIRLINES: Airline[] = [
  { code: "AUR", name: "Aurelia Air", hubs: ["FRA", "MUC", "VIE", "ZRH", "HAM", "DUS"] },
  { code: "LKS", name: "Larkspur", hubs: ["CDG", "ORY", "NCE", "LYS", "MRS", "TLS"] },
  { code: "CBT", name: "Cobalt Air", hubs: ["AMS", "BRU"] },
  { code: "NWD", name: "Northwind", hubs: ["CPH", "OSL", "ARN", "HEL"] },
  { code: "VLA", name: "Vela Airways", hubs: ["MAD", "BCN", "LIS", "PMI", "VLC", "SVQ"] },
  { code: "BLF", name: "Bluefin", hubs: ["LHR", "LGW", "MAN", "EDI", "GLA", "BHX"] },
  { code: "SKL", name: "Skylark", hubs: ["STN", "DUB", "BGY", "AGP", "ALC", "BUD", "WAW", "LTN", "CGN"] },
  { code: "MRJ", name: "Meridian Jet", hubs: ["IST", "SAW", "AYT"] },
  { code: "TSR", name: "Tessera", hubs: ["FCO", "MXP", "LIN", "NAP", "CTA", "VCE"] },
  { code: "HLC", name: "Halcyon", hubs: ["ATH", "OTP", "PRG", "BER"] },
];

const TYPES_SHORT = ["A320neo", "A321neo", "B737-800", "B737 MAX 8", "A220-300", "E195-E2", "A319"];
const TYPES_LONG = ["A330-900", "B787-9", "A350-900", "B777-300ER"];

/* Busiest city pairs, both directions, flights a day. The route layer draws these. */

export interface Route {
  a: string;
  b: string;
  daily: number;
}

const ROUTES: Route[] = [
  { a: "MAD", b: "BCN", daily: 62 },
  { a: "BCN", b: "PMI", daily: 52 },
  { a: "DUB", b: "LHR", daily: 34 },
  { a: "ORY", b: "NCE", daily: 38 },
  { a: "IST", b: "AYT", daily: 30 },
  { a: "SAW", b: "AYT", daily: 22 },
  { a: "LHR", b: "AMS", daily: 30 },
  { a: "OSL", b: "CPH", daily: 24 },
  { a: "ARN", b: "CPH", daily: 22 },
  { a: "ARN", b: "HEL", daily: 20 },
  { a: "OSL", b: "ARN", daily: 20 },
  { a: "FRA", b: "BER", daily: 20 },
  { a: "MUC", b: "BER", daily: 22 },
  { a: "MUC", b: "HAM", daily: 18 },
  { a: "MAD", b: "PMI", daily: 18 },
  { a: "MAD", b: "LIS", daily: 18 },
  { a: "LHR", b: "FRA", daily: 22 },
  { a: "LHR", b: "MAD", daily: 18 },
  { a: "LHR", b: "ZRH", daily: 16 },
  { a: "LHR", b: "MUC", daily: 16 },
  { a: "AMS", b: "CDG", daily: 14 },
  { a: "FCO", b: "LIN", daily: 20 },
  { a: "BCN", b: "FCO", daily: 14 },
  { a: "VIE", b: "FRA", daily: 14 },
  { a: "MUC", b: "VIE", daily: 12 },
  { a: "AMS", b: "BCN", daily: 12 },
  { a: "IST", b: "FRA", daily: 10 },
  { a: "ATH", b: "IST", daily: 10 },
  { a: "MUC", b: "FCO", daily: 12 },
  { a: "ZRH", b: "MUC", daily: 8 },
  { a: "AMS", b: "MUC", daily: 12 },
  { a: "CDG", b: "MUC", daily: 12 },
  // Domestic routes, drawn after drilling into a country.
  { a: "FRA", b: "HAM", daily: 14 },
  { a: "MUC", b: "DUS", daily: 14 },
  { a: "BER", b: "CGN", daily: 10 },
  { a: "STR", b: "HAM", daily: 8 },
  { a: "FRA", b: "MUC", daily: 10 },
  { a: "ORY", b: "TLS", daily: 26 },
  { a: "ORY", b: "MRS", daily: 20 },
  { a: "ORY", b: "BOD", daily: 14 },
  { a: "CDG", b: "LYS", daily: 10 },
  { a: "ORY", b: "AJA", daily: 8 },
  { a: "CDG", b: "MLH", daily: 6 },
  { a: "LHR", b: "EDI", daily: 22 },
  { a: "LHR", b: "GLA", daily: 18 },
  { a: "LGW", b: "EDI", daily: 10 },
  { a: "LHR", b: "BFS", daily: 10 },
  { a: "LTN", b: "BFS", daily: 8 },
  { a: "STN", b: "EDI", daily: 6 },
  { a: "BHX", b: "EDI", daily: 6 },
  { a: "LHR", b: "ABZ", daily: 8 },
  { a: "MAD", b: "AGP", daily: 10 },
  { a: "BCN", b: "IBZ", daily: 14 },
  { a: "MAD", b: "SVQ", daily: 10 },
  { a: "BCN", b: "MAH", daily: 10 },
  { a: "MAD", b: "BIO", daily: 10 },
  { a: "PMI", b: "VLC", daily: 8 },
  { a: "MAD", b: "SCQ", daily: 8 },
  { a: "FCO", b: "CTA", daily: 18 },
  { a: "FCO", b: "PMO", daily: 14 },
  { a: "LIN", b: "NAP", daily: 10 },
  { a: "FCO", b: "CAG", daily: 10 },
  { a: "FCO", b: "VCE", daily: 6 },
  { a: "MXP", b: "BRI", daily: 6 },
  { a: "BGY", b: "CTA", daily: 6 },
];

/** Gates where long-haul flights enter and leave the map. */
const GATES: { lat: number; lon: number; label: string }[] = [
  { lat: 57, lon: -25, label: "North America" },
  { lat: 52, lon: -22, label: "North America" },
  { lat: 33, lon: -18, label: "South America" },
  { lat: 33, lon: 4, label: "Africa" },
  { lat: 34.5, lon: 33, label: "Middle East" },
  { lat: 38.5, lon: 41, label: "Asia" },
];

/* The schedule. */

interface Flight {
  id: number;
  num: string;
  airline: number;
  /** Airport index, or -1 for a gate. */
  org: number;
  dst: number;
  o: [number, number];
  d: [number, number];
  from: string;
  to: string;
  km: number;
  dep: number;
  arr: number;
  type: string;
  /** Minutes of delay given by the storm scenario, 0 otherwise. */
  delay: number;
}

const SEED = 20260724;
const N_FLIGHTS = 3070;
const LONG_HAUL = 0.12;

function pick<T>(items: T[], weights: number[], r: number): T {
  let total = 0;
  for (const w of weights) total += w;
  let x = r * total;
  for (let i = 0; i < items.length; i++) {
    x -= weights[i];
    if (x <= 0) return items[i];
  }
  return items[items.length - 1];
}

function depTime(r: () => number): number {
  const h = pick(
    HOUR_SHARE.map((_, i) => i),
    HOUR_SHARE,
    r(),
  );
  return h * 60 + r() * 60;
}

/** Whether a straight flight would cross a closed airspace. */
function crossesClosed(a: [number, number], b: [number, number]): boolean {
  for (let f = 0.15; f < 0.9; f += 0.15) {
    const [lat, lon] = greatCircle(a[0], a[1], b[0], b[1], f);
    const id = airspaceAt(project("europe", lat, lon));
    if (id && CLOSED.has(id)) return true;
  }
  return false;
}

function airlineFor(org: string, dst: string, r: number): number {
  const weights = AIRLINES.map((al) => (al.hubs.includes(org) ? 6 : 0) + (al.hubs.includes(dst) ? 4 : 0) + (al.code === "SKL" ? 1.2 : 0.25));
  return AIRLINES.indexOf(pick(AIRLINES, weights, r));
}

function makeFlight(id: number, org: number, dst: number, o: [number, number], d: [number, number], from: string, to: string, dep: number, r: () => number, long: boolean): Flight {
  const km = distanceKm(o[0], o[1], d[0], d[1]);
  const airline = airlineFor(from, to, r());
  const minutes = 16 + km / 13.2;
  return {
    id,
    num: `${AIRLINES[airline].code} ${100 + Math.floor(r() * 1800)}`,
    airline,
    org,
    dst,
    o,
    d,
    from,
    to,
    km,
    dep,
    arr: dep + minutes,
    type: long ? TYPES_LONG[Math.floor(r() * TYPES_LONG.length)] : TYPES_SHORT[Math.floor(r() * TYPES_SHORT.length)],
    delay: 0,
  };
}

function buildBase(): Flight[] {
  const r = rng(SEED);
  const out: Flight[] = [];
  const pos = (i: number): [number, number] => [AIRPORTS[i].lat, AIRPORTS[i].lon];

  // Busy routes first, at their own frequency.
  for (const route of ROUTES) {
    const a = AIRPORT_INDEX.get(route.a)!;
    const b = AIRPORT_INDEX.get(route.b)!;
    const n = Math.max(1, Math.round(route.daily / SAMPLE));
    for (let k = 0; k < n; k++) {
      const [org, dst] = k % 2 === 0 ? [a, b] : [b, a];
      out.push(makeFlight(out.length, org, dst, pos(org), pos(dst), AIRPORTS[org].code, AIRPORTS[dst].code, depTime(r), r, false));
    }
  }

  const weights = AIRPORTS.map((a) => a.daily);
  const hubs = AIRPORTS.map((a, i) => i).filter((i) => AIRPORTS[i].daily >= 600);
  let guard = 0;
  while (out.length < N_FLIGHTS && guard++ < N_FLIGHTS * 6) {
    if (r() < LONG_HAUL) {
      const hub = pick(hubs, hubs.map((i) => AIRPORTS[i].daily), r());
      const h = AIRPORTS[hub];
      // Western hubs face the Atlantic and Africa, eastern ones the Middle East and Asia, central ones everything.
      const gates = h.lon < 5 ? GATES.slice(0, 4) : h.lon >= 20 ? GATES.slice(3) : GATES;
      const g = gates[Math.floor(r() * gates.length)];
      const gp: [number, number] = [g.lat, g.lon];
      if (crossesClosed(pos(hub), gp)) continue;
      const outbound = r() < 0.5;
      const f = outbound
        ? makeFlight(out.length, hub, -1, pos(hub), gp, h.code, g.label, depTime(r), r, true)
        : makeFlight(out.length, -1, hub, gp, pos(hub), g.label, h.code, depTime(r), r, true);
      out.push(f);
      continue;
    }
    const org = pick(
      AIRPORTS.map((_, i) => i),
      weights,
      r(),
    );
    const o = AIRPORTS[org];
    const cand: number[] = [];
    const cw: number[] = [];
    for (let j = 0; j < AIRPORTS.length; j++) {
      if (j === org) continue;
      const d = AIRPORTS[j];
      const km = distanceKm(o.lat, o.lon, d.lat, d.lon);
      if (km < 280 || km > 3400) continue;
      const domestic = d.country === o.country;
      cand.push(j);
      cw.push((d.daily * (domestic ? 0.6 : 1)) / Math.pow(km, 0.55));
    }
    const dst = pick(cand, cw, r());
    if (crossesClosed(pos(org), pos(dst))) continue;
    out.push(makeFlight(out.length, org, dst, pos(org), pos(dst), o.code, AIRPORTS[dst].code, depTime(r), r, false));
  }
  return out;
}

/* Storm geometry. */

const STORM_A: [number, number] = [47.55, 8.95];
const STORM_B: [number, number] = [49.05, 12.55];
const DRIFT_LAT = -0.07 / 60;
const DRIFT_LON = 0.42 / 60;
const N_CELLS = 9;

interface CellDef {
  f: number;
  off: number;
  r: number;
  born: number;
  dies: number;
  phase: number;
  phase2: number;
}

const CELLS: CellDef[] = (() => {
  const r = rng(SEED + 7);
  return Array.from({ length: N_CELLS }, (_, i) => ({
    f: i / (N_CELLS - 1) + (r() - 0.5) * 0.06,
    off: (r() - 0.5) * 18,
    r: 34 + r() * 22,
    born: STORM_T0 + 2 + i * 4 + r() * 4,
    dies: STORM_T0 + 125 + i * 3 + r() * 10,
    phase: r() * Math.PI * 2,
    phase2: r() * Math.PI * 2,
  }));
})();

/** Overall storm strength, 0 to 1. */
export function stormIntensity(t: number, storm: boolean): number {
  if (!storm) return 0;
  return smooth((t - STORM_T0) / 45) * (1 - smooth((t - (STORM_T0 + 140)) / 60));
}

/** Storm strength over Munich airport, which the line crosses from about 15:20. */
export function munichImpact(t: number, storm: boolean): number {
  if (!storm) return 0;
  return smooth((t - (STORM_T0 + 15)) / 30) * (1 - smooth((t - (STORM_T0 + 100)) / 50));
}

function storyLine(t: number): { a: [number, number]; b: [number, number] } {
  const dt = Math.max(0, t - STORM_T0);
  return {
    a: [STORM_A[0] + DRIFT_LAT * dt, STORM_A[1] + DRIFT_LON * dt],
    b: [STORM_B[0] + DRIFT_LAT * dt, STORM_B[1] + DRIFT_LON * dt],
  };
}

export interface Cell {
  id: number;
  lat: number;
  lon: number;
  /** Radius in km. */
  r: number;
  /** Outline, as [lat, lon] pairs. */
  outline: [number, number][];
  core: [number, number][] | null;
}

const KM_LAT = 111.2;

/** Thunderstorm cells at time t. Empty when the storm is off. */
export function stormCells(t: number, storm: boolean): Cell[] {
  if (!storm || t < STORM_T0) return [];
  const { a, b } = storyLine(t);
  const angle = Math.atan2((b[0] - a[0]) * KM_LAT, (b[1] - a[1]) * KM_LAT * Math.cos(48.3 * (Math.PI / 180)));
  const out: Cell[] = [];
  for (let i = 0; i < CELLS.length; i++) {
    const c = CELLS[i];
    const grow = smooth((t - c.born) / 30) * (1 - smooth((t - c.dies) / 45));
    const r = c.r * grow;
    if (r < 2) continue;
    const lat0 = a[0] + (b[0] - a[0]) * c.f;
    const lon0 = a[1] + (b[1] - a[1]) * c.f;
    const kmLon = KM_LAT * Math.cos(lat0 * (Math.PI / 180));
    // Offset across the line, then wobble the outline so cells look like radar echoes.
    const nLat = (Math.cos(angle) * c.off) / KM_LAT;
    const nLon = (-Math.sin(angle) * c.off) / kmLon;
    const lat = lat0 + nLat;
    const lon = lon0 + nLon;
    const shape = (scale: number, phase: number): [number, number][] => {
      const pts: [number, number][] = [];
      for (let k = 0; k < 18; k++) {
        const th = (k / 18) * Math.PI * 2;
        const rr = r * scale * (1 + 0.2 * Math.sin(3 * th + phase + t / 40) + 0.09 * Math.sin(5 * th + c.phase2));
        const ex = Math.cos(th) * rr * 1.5;
        const ey = Math.sin(th) * rr * 1.0;
        const x = ex * Math.cos(angle) - ey * Math.sin(angle);
        const y = ex * Math.sin(angle) + ey * Math.cos(angle);
        pts.push([lat + y / KM_LAT, lon + x / kmLon]);
      }
      return pts;
    };
    out.push({ id: i, lat, lon, r, outline: shape(1, c.phase), core: grow > 0.55 ? shape(0.5, c.phase + 1.3) : null });
  }
  return out;
}

/* Avoidance: aircraft fly around the storm line instead of through it. */

interface Zone {
  lat: number;
  lon: number;
  r: number;
}

function stormZones(t: number, storm: boolean): Zone[] {
  const k = stormIntensity(t, storm);
  if (k < 0.15) return [];
  const { a, b } = storyLine(t);
  return [0.15, 0.5, 0.85].map((f) => ({ lat: a[0] + (b[0] - a[0]) * f, lon: a[1] + (b[1] - a[1]) * f, r: 88 * k }));
}

const EXEMPT = new Set(["MUC", "NUE", "STR", "FMM", "FDH", "ZRH", "MLH", "VIE"].map((c) => AIRPORT_INDEX.get(c)!));

function avoid(lat: number, lon: number, f: Flight, zones: Zone[]): [number, number] {
  if (!zones.length || EXEMPT.has(f.org) || EXEMPT.has(f.dst)) return [lat, lon];
  let la = lat;
  let lo = lon;
  for (const z of zones) {
    const kx = KM_LAT * Math.cos(z.lat * (Math.PI / 180));
    const px = (lo - z.lon) * kx;
    const py = (la - z.lat) * KM_LAT;
    if (px * px + py * py >= z.r * z.r) continue;
    // Path direction in the same local frame.
    const ux0 = (f.d[1] - f.o[1]) * kx;
    const uy0 = (f.d[0] - f.o[0]) * KM_LAT;
    const len = Math.hypot(ux0, uy0) || 1;
    const ux = ux0 / len;
    const uy = uy0 / len;
    const along = px * ux + py * uy;
    const across = -px * uy + py * ux;
    const ox = (f.o[1] - z.lon) * kx;
    const oy = (f.o[0] - z.lat) * KM_LAT;
    const side = -ox * uy + oy * ux >= 0 ? 1 : -1;
    const out = Math.sqrt(Math.max(0, z.r * z.r - along * along));
    const b = side * Math.max(Math.abs(across), out);
    const nx = along * ux - b * uy;
    const ny = along * uy + b * ux;
    lo = z.lon + nx / kx;
    la = z.lat + ny / KM_LAT;
  }
  return [la, lo];
}

/* Storm effects on the schedule: Munich departures stop, flights to Munich wait on the ground. */

const MUC = AIRPORT_INDEX.get("MUC")!;
const GROUND_STOP: [number, number] = [STORM_T0 + 30, STORM_T0 + 100];
const REGULATION_FROM = STORM_T0 + 10;
const NEAR_MUNICH_KM = 120;

function buildStorm(base: Flight[]): Flight[] {
  const r = rng(SEED + 99);
  return base.map((f) => {
    let delay = 0;
    if (f.org === MUC && f.dep >= GROUND_STOP[0] - 10 && f.dep < GROUND_STOP[1]) delay = GROUND_STOP[1] - f.dep + 5 + r() * 40;
    else if (f.dst === MUC && f.dep >= REGULATION_FROM && f.arr > STORM_T0 + 20 && f.arr < STORM_T0 + 150) delay = 25 + r() * 55;
    else if (f.org === MUC && f.dep >= STORM_T0 + 10 && f.dep < STORM_T0 + 150) delay = 15 + r() * 30;
    return delay ? { ...f, dep: f.dep + delay, arr: f.arr + delay, delay } : f;
  });
}

let BASE: Flight[] | null = null;
let STORMY: Flight[] | null = null;

function schedule(storm: boolean): Flight[] {
  if (!BASE) BASE = buildBase();
  if (!storm) return BASE;
  if (!STORMY) STORMY = buildStorm(BASE);
  return STORMY;
}

/* Holding over Munich, at network scale. */

export const STACKS: { name: string; lat: number; lon: number; share: number }[] = [
  { name: "North stack", lat: 49.5, lon: 11.45, share: 0.4 },
  { name: "Southeast stack", lat: 47.6, lon: 13.25, share: 0.33 },
  { name: "West stack", lat: 48.5, lon: 9.95, share: 0.27 },
];

/** Aircraft holding over Munich at time t, network scale. */
export function holding(t: number, storm: boolean): number {
  if (!storm) return 0;
  const rise = smooth((t - (STORM_T0 + 18)) / 32);
  const fall = 1 - smooth((t - (STORM_T0 + 95)) / 45);
  return Math.round(17 * rise * fall + (rise * fall > 0.3 ? Math.sin(t / 7) * 1.5 : 0));
}

export function stackCounts(t: number, storm: boolean): number[] {
  const n = holding(t, storm);
  const counts = STACKS.map((s) => Math.floor(n * s.share));
  let left = n - counts.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % counts.length, left--) counts[i]++;
  return counts;
}

/** Munich arrivals diverted to other airports so far. */
export function diverted(t: number, storm: boolean): number {
  if (!storm) return 0;
  return Math.round(7 * smooth((t - (STORM_T0 + 35)) / 50));
}

/* Aircraft positions. */

export interface Plane {
  id: number;
  lat: number;
  lon: number;
  /** Where the aircraft will be 90 seconds later, for its heading on any map. */
  lat2: number;
  lon2: number;
}

function positionAt(f: Flight, t: number, zones: Zone[]): [number, number] {
  const p = clamp((t - f.dep) / (f.arr - f.dep), 0, 1);
  const [lat, lon] = greatCircle(f.o[0], f.o[1], f.d[0], f.d[1], p);
  return avoid(lat, lon, f, zones);
}

/** Every sampled aircraft in the air at time t. Flights joining the Munich stacks are drawn by the stacks instead. */
export function planesAt(t: number, storm: boolean): Plane[] {
  const flights = schedule(storm);
  const zones = stormZones(t, storm);
  const held = holding(t, storm) > 0;
  const out: Plane[] = [];
  for (const f of flights) {
    if (t < f.dep || t >= f.arr) continue;
    const [lat, lon] = positionAt(f, t, zones);
    if (held && f.dst === MUC && distanceKm(lat, lon, AIRPORTS[MUC].lat, AIRPORTS[MUC].lon) < NEAR_MUNICH_KM) continue;
    const ahead = Math.min(f.arr - 0.01, t + 1.5);
    const [lat2, lon2] = ahead > t ? positionAt(f, ahead, zones) : greatCircle(f.o[0], f.o[1], f.d[0], f.d[1], 1);
    out.push({ id: f.id, lat, lon, lat2, lon2 });
  }
  return out;
}

/** Departures and arrivals per airport between two times, for the pulse rings. */
export function movementsBetween(t0: number, t1: number, storm: boolean): Map<number, number> {
  const out = new Map<number, number>();
  if (t1 <= t0) return out;
  for (const f of schedule(storm)) {
    if (f.org >= 0 && f.dep > t0 && f.dep <= t1) out.set(f.org, (out.get(f.org) ?? 0) + 1);
    if (f.dst >= 0 && f.arr > t0 && f.arr <= t1) out.set(f.dst, (out.get(f.dst) ?? 0) + 1);
  }
  return out;
}

/** Sampled flights in the air at t, for the sparkline. */
export function airborneCount(t: number, storm: boolean): number {
  let n = 0;
  for (const f of schedule(storm)) if (t >= f.dep && t < f.arr) n++;
  return n;
}

/* Airports. */

/** How strongly the storm cuts an airport's capacity, 0 to 1. */
const STORM_EXPOSURE: Record<string, number> = { MUC: 1, NUE: 0.45, STR: 0.35, FMM: 0.6, FDH: 0.4, ZRH: 0.2, VIE: 0.15, MLH: 0.1 };

function hourNoise(code: string, h: number): number {
  let s = 0;
  for (let i = 0; i < code.length; i++) s = s * 31 + code.charCodeAt(i);
  const x = Math.sin(s * 12.9898 + h * 78.233) * 43758.5453;
  return 0.92 + (x - Math.floor(x)) * 0.16;
}

export interface AirportNow {
  index: number;
  /** Movements in the last hour, network scale. */
  rate: number;
  /** Declared capacity per hour, after any weather cut. */
  cap: number;
  /** Average departure delay, minutes. */
  delay: number;
  status: "normal" | "watch" | "critical";
}

function capFactor(code: string, t: number, storm: boolean): number {
  const k = STORM_EXPOSURE[code];
  if (!k || !storm) return 1;
  const impact = code === "MUC" ? munichImpact(t, storm) : stormIntensity(t, storm);
  return 1 - 0.7 * k * impact;
}

/** Arrivals and departures per hour at an airport, network scale. */
export function airportHour(index: number, h: number, storm: boolean): { arr: number; dep: number; cap: number } {
  const a = AIRPORTS[index];
  const t = h * 60 + 30;
  const base = (a.daily / 2) * HOUR_SHARE[h] * hourNoise(a.code, h);
  const f = capFactor(a.code, t, storm);
  const capH = a.cap * f;
  let arr = Math.min(base, (capH / 2) * 1.05);
  let dep = Math.min(base * 1.02, (capH / 2) * 1.05);
  if (a.code === "MUC" && storm) {
    const stop = h * 60 + 30 >= GROUND_STOP[0] && h * 60 + 30 < GROUND_STOP[1];
    if (stop) dep = base * 0.08;
    else if (h * 60 >= GROUND_STOP[1] && h * 60 < GROUND_STOP[1] + 120) dep = Math.min(base * 1.4, capH * 0.6);
    arr = Math.min(base, capH * 0.45);
  }
  return { arr: Math.round(arr), dep: Math.round(dep), cap: Math.round(capH) };
}

export function airportNow(index: number, t: number, storm: boolean): AirportNow {
  const a = AIRPORTS[index];
  const h = Math.floor((((t % DAY) + DAY) % DAY) / 60);
  const f = (t % 60) / 60;
  const cur = airportHour(index, h, storm);
  const nxt = airportHour(index, (h + 1) % 24, storm);
  const rate = (cur.arr + cur.dep) * (1 - f) + (nxt.arr + nxt.dep) * f;
  const cap = cur.cap * (1 - f) + nxt.cap * f;
  const load = rate / Math.max(1, a.cap);
  const base = 4 + 9 * load * hourNoise(a.code, 99);
  const exposure = (STORM_EXPOSURE[a.code] ?? 0) * (a.code === "MUC" ? munichImpact(t, storm) : stormIntensity(t, storm));
  const delay = base + 72 * exposure;
  const status = delay >= 30 ? "critical" : delay >= 15 ? "watch" : "normal";
  return { index, rate, cap, delay, status };
}

/* Countries. */

const DELAY_SHAPE = (t: number) => clamp(rateAt(t) * 60 * 24 * 0.9, 0, 1.3);

/** En-route delay generated in a country's airspace over the last hour, minutes, network scale. */
export function countryDelay(id: string, t: number, storm: boolean): number {
  const c = COUNTRIES.find((x) => x.id === id);
  if (!c) return 0;
  const k = stormIntensity(t, storm);
  const extra = id === "014" ? 3900 * k : id === "003" ? 520 * k : id === "040" ? 300 * k : id === "009" ? 220 * k : 0;
  return Math.round(c.delay * DELAY_SHAPE(t) + extra);
}

/** Flights in each country's airspace right now, network scale, from the sampled aircraft. */
export function airspaceCounts(planes: Plane[], t: number, storm: boolean): Map<string, number> {
  const out = new Map<string, number>();
  for (const p of planes) {
    const id = airspaceAt(project("europe", p.lat, p.lon));
    if (!id || CLOSED.has(id)) continue;
    out.set(id, (out.get(id) ?? 0) + SAMPLE);
  }
  const hold = holding(t, storm);
  if (hold) out.set("014", (out.get("014") ?? 0) + hold);
  return out;
}

/* Routes. */

export interface RouteNow {
  route: Route;
  /** Flights per hour, both directions, network scale. */
  perHour: number;
  /** Average delay, minutes. */
  delay: number;
  airline: string;
}

export function routesNow(t: number, storm: boolean, keep: (r: Route) => boolean): RouteNow[] {
  const share = rateAt(t) * 60;
  return ROUTES.filter(keep).map((route) => {
    const a = AIRPORT_INDEX.get(route.a)!;
    const b = AIRPORT_INDEX.get(route.b)!;
    const da = airportNow(a, t, storm).delay;
    const db = airportNow(b, t, storm).delay;
    let perHour = route.daily * share;
    if (storm && (route.a === "MUC" || route.b === "MUC")) perHour *= 1 - 0.65 * munichImpact(t, storm);
    const airline = AIRLINES[airlineFor(route.a, route.b, 0.5)].name;
    return { route, perHour, delay: (da + db) / 2, airline };
  });
}

/* Network totals. */

export function flightsToday(t: number, storm: boolean): number {
  const lost = storm ? 260 * smooth((t - (STORM_T0 + 20)) / 120) : 0;
  return Math.round(TOTAL_TODAY * cumShare(t) - lost);
}

/** Network flights per hour, for today (up to the current hour) and the same day last year. */
export function hourlySeries(t: number, storm: boolean): { today: (number | null)[]; lastYear: number[] } {
  const hNow = Math.floor((((t % DAY) + DAY) % DAY) / 60);
  const today: (number | null)[] = [];
  const lastYear: number[] = [];
  for (let h = 0; h < 24; h++) {
    const noise = hourNoise("NET", h);
    const ly = TOTAL_LAST_YEAR * HOUR_SHARE[h] * hourNoise("LY", h);
    lastYear.push(Math.round(ly));
    if (h > hNow) {
      today.push(null);
      continue;
    }
    let v = TOTAL_TODAY * HOUR_SHARE[h] * noise;
    if (storm) v -= 95 * munichImpact(h * 60 + 30, storm) + 40 * stormIntensity(h * 60 + 30, storm);
    today.push(Math.round(v));
  }
  return { today, lastYear };
}

/* Delay by cause, cumulative minutes today. */

const CAUSES = ["ATC capacity", "ATC staffing", "Weather", "Airport capacity", "Airspace management", "Other"] as const;
export type Cause = (typeof CAUSES)[number];

const CAUSE_DAILY: Record<Cause, number> = {
  "ATC capacity": 25_800,
  "ATC staffing": 13_600,
  Weather: 6_900,
  "Airport capacity": 5_800,
  "Airspace management": 3_100,
  Other: 2_400,
};

let causeTable: { plain: Float64Array[]; storm: Float64Array[] } | null = null;

function buildCauses(storm: boolean): Float64Array[] {
  return CAUSES.map((cause) => {
    const cum = new Float64Array(DAY + 1);
    for (let m = 0; m < DAY; m++) {
      let rate = CAUSE_DAILY[cause] * rateAt(m + 0.5);
      if (cause === "ATC staffing") rate *= m > 17 * 60 ? 1.5 : 0.85;
      if (storm && cause === "Weather") rate += 410 * stormIntensity(m + 0.5, storm);
      if (storm && cause === "Airport capacity") rate += 60 * munichImpact(m + 0.5, storm);
      cum[m + 1] = cum[m] + rate;
    }
    return cum;
  });
}

export function causesAt(t: number, storm: boolean): { cause: Cause; minutes: number }[] {
  if (!causeTable) causeTable = { plain: buildCauses(false), storm: buildCauses(true) };
  const table = storm ? causeTable.storm : causeTable.plain;
  const m = clamp(t, 0, DAY);
  const i = Math.floor(m);
  const f = m - i;
  return CAUSES.map((cause, k) => {
    const cum = table[k];
    const v = i >= DAY ? cum[DAY] : cum[i] * (1 - f) + cum[i + 1] * f;
    return { cause, minutes: Math.round(v) };
  });
}

/* Regulations: the flow measures in force, for the alert rail. */

export interface Regulation {
  id: string;
  from: number;
  to: number;
  status: "normal" | "watch" | "critical";
  title: string;
  detail: string;
}

const BASE_REGULATIONS: Regulation[] = [
  { id: "reims", from: 6 * 60 + 40, to: 11 * 60 + 30, status: "watch", title: "Reims sectors", detail: "ATC capacity. Average delay 12 min." },
  { id: "langen", from: 9 * 60 + 15, to: 20 * 60, status: "watch", title: "Langen sectors", detail: "ATC staffing. Average delay 9 min." },
  { id: "barcelona", from: 10 * 60 + 30, to: 19 * 60, status: "watch", title: "Barcelona sectors", detail: "ATC capacity. Average delay 7 min." },
  { id: "palma", from: 12 * 60, to: 18 * 60, status: "normal", title: "Palma arrivals", detail: "Airport capacity. Average delay 5 min." },
  { id: "marseille", from: 13 * 60 + 10, to: 21 * 60, status: "watch", title: "Marseille sectors", detail: "ATC capacity. Average delay 11 min." },
];

export function regulationsAt(t: number, storm: boolean): Regulation[] {
  const list = [...BASE_REGULATIONS];
  if (storm) {
    const div = diverted(t, storm);
    list.push(
      { id: "muc-arr", from: STORM_T0 + 5, to: STORM_T0 + 150, status: munichImpact(t, storm) > 0.3 ? "critical" : "watch", title: "Munich arrivals", detail: `Thunderstorms. Arrival rate cut to ${Math.round(airportNow(MUC, t, storm).cap / 2)} an hour.` },
      { id: "muc-sec", from: STORM_T0 + 12, to: STORM_T0 + 140, status: "critical", title: "Munich sectors", detail: "Thunderstorms. Average delay 38 min." },
      { id: "muc-stop", from: GROUND_STOP[0], to: GROUND_STOP[1], status: "critical", title: "Munich departures stopped", detail: "Lightning on the airport. Ground stop until the cells pass." },
      { id: "muc-hold", from: STORM_T0 + 25, to: STORM_T0 + 135, status: "watch", title: "Munich holding", detail: div ? `${holding(t, storm)} aircraft holding. ${div} arrivals diverted.` : `${holding(t, storm)} aircraft holding.` },
      { id: "karlsruhe", from: STORM_T0 + 40, to: STORM_T0 + 150, status: "watch", title: "Karlsruhe upper sectors", detail: "Weather. Flights rerouted around the storm line." },
      { id: "vienna", from: STORM_T0 + 65, to: STORM_T0 + 160, status: "watch", title: "Vienna sectors", detail: "Weather. Average delay 14 min." },
    );
  }
  return list.filter((r) => t >= r.from && t < r.to).sort((a, b) => b.from - a.from);
}

/* Projection helpers for the views. */

/** Airports whose storm exposure makes them part of the story. */
export const MUNICH = MUC;