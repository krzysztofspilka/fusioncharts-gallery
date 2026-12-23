/**
 * The journeys as a model the page can play: every stop's time since the start, the drawn path between stops, and where
 * each traveller was at any hour. Pure functions of `RouteMap.data`.
 */
import { project, type Point } from "./FollowTheSun.geo";
import { JOURNEYS, type Journey, type JourneyId, type Mode, type Stop } from "./RouteMap.data";

const RAD = Math.PI / 180;
const EARTH_KM = 6371;

/** Hours since 1970 for a local time and its UTC offset. */
function hoursOf(local: string, utc: number): number {
  const [d, t] = local.split(" ");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  return Date.UTC(y, mo - 1, da, h, mi) / 3_600_000 - utc;
}

/** A stop's UTC offset: its own, or local solar time from its longitude. */
const offsetOf = (s: Stop) => s.utc ?? s.lon / 15;

function distanceKm(a: Stop | LatLon, b: Stop | LatLon): number {
  const p1 = a.lat * RAD;
  const p2 = b.lat * RAD;
  const dp = p2 - p1;
  const dl = (b.lon - a.lon) * RAD;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

interface LatLon {
  lat: number;
  lon: number;
}

/** A point `f` of the way along the great circle from `a` to `b`. */
function along(a: LatLon, b: LatLon, f: number): LatLon {
  const d = distanceKm(a, b) / EARTH_KM;
  if (d < 1e-9) return { lat: a.lat, lon: a.lon };
  const A = Math.sin((1 - f) * d) / Math.sin(d);
  const B = Math.sin(f * d) / Math.sin(d);
  const [p1, l1, p2, l2] = [a.lat * RAD, a.lon * RAD, b.lat * RAD, b.lon * RAD];
  const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
  const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
  const z = A * Math.sin(p1) + B * Math.sin(p2);
  return { lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lon: Math.atan2(y, x) / RAD };
}

/** One sample of a drawn path: where it is, how far along and when the traveller passed. */
export interface PathPoint extends Point {
  lat: number;
  lon: number;
  km: number;
  hours: number;
}

/** A stop that is not just a waypoint, with its times in hours since the journey's start. */
interface PlacedStop extends Stop {
  index: number;
  at: Point;
  /** Hours since the start: arrival (0 at the start) and departure (the finish's arrival at the end). */
  in: number;
  out: number;
  /** Day of the journey on arrival, from 1. */
  day: number;
  /** Distance along the drawn route on arrival. */
  km: number;
}

interface Leg {
  from: PlacedStop;
  to: PlacedStop;
  mode: Mode;
  /** Hours moving, from departure to arrival. */
  travel: number;
  /** Hours waiting at the stop it reaches; 0 at the finish. */
  wait: number;
  km: number;
}

export interface JourneyModel {
  journey: Journey;
  stops: PlacedStop[];
  legs: Leg[];
  /** The whole path, sampled about every 300 km, with its legs' modes. */
  path: PathPoint[];
  /** Mode of the segment that ends at each path point (the first is the start). */
  modes: Mode[];
  hours: number;
  km: number;
}

const STEP_KM = 300;

function buildModel(journey: Journey): JourneyModel {
  const real = journey.stops.filter((s) => !s.via);
  const t0 = hoursOf(real[0].depart!, offsetOf(real[0]));
  const path: PathPoint[] = [];
  const modes: Mode[] = [];
  const stops: PlacedStop[] = [];
  let km = 0;
  // Walk the stops in order; between two real stops the time is shared out by distance, waypoints included.
  for (let r = 0; r < real.length; r++) {
    const stop = real[r];
    const placed: PlacedStop = {
      ...stop,
      index: r,
      at: project(stop.lat, stop.lon),
      in: stop.arrive ? hoursOf(stop.arrive, offsetOf(stop)) - t0 : 0,
      out: stop.depart ? hoursOf(stop.depart, offsetOf(stop)) - t0 : 0,
      day: 1,
      km: 0,
    };
    if (!stop.depart) placed.out = placed.in;
    placed.day = Math.floor(placed.in / 24) + 1;
    if (r === 0) {
      path.push({ ...placed.at, lat: stop.lat, lon: stop.lon, km: 0, hours: 0 });
      modes.push(stop.mode ?? "ship");
      stops.push(placed);
      continue;
    }
    const from = stops[r - 1];
    const startIdx = journey.stops.indexOf(real[r - 1]);
    const endIdx = journey.stops.indexOf(stop);
    const chain = journey.stops.slice(startIdx, endIdx + 1);
    const legKm = chain.slice(1).reduce((s, c, i) => s + distanceKm(chain[i], c), 0);
    const mode = stop.mode ?? "ship";
    let done = 0;
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1];
      const b = chain[i];
      const d = distanceKm(a, b);
      const n = Math.max(1, Math.ceil(d / STEP_KM));
      for (let k = 1; k <= n; k++) {
        const p = along(a, b, k / n);
        const dk = done + (d * k) / n;
        const xy = project(p.lat, p.lon);
        path.push({ ...xy, lat: p.lat, lon: p.lon, km: km + dk, hours: from.out + (placed.in - from.out) * (legKm ? dk / legKm : 1) });
        modes.push(mode);
      }
      done += d;
    }
    km += legKm;
    placed.km = km;
    stops.push(placed);
  }
  const legs: Leg[] = stops.slice(1).map((to, i) => {
    const from = stops[i];
    return { from, to, mode: to.mode ?? "ship", travel: to.in - from.out, wait: to.depart ? to.out - to.in : 0, km: to.km - from.km };
  });
  const last = stops[stops.length - 1];
  return { journey, stops, legs, path, modes, hours: last.in, km };
}

export const MODELS: Record<JourneyId, JourneyModel> = Object.fromEntries(JOURNEYS.map((j) => [j.id, buildModel(j)])) as Record<JourneyId, JourneyModel>;

/** The longest journey, in days: the clock runs to here. */
export const MAX_DAYS = Math.ceil(Math.max(...Object.values(MODELS).map((m) => m.hours)) / 24);

/** Where a traveller is `hours` after their start, and what they are doing. */
export interface Position {
  at: PathPoint;
  /** The stop they are at, or null between stops. */
  stop: PlacedStop | null;
  /** The leg they are on or have just finished. */
  leg: number;
  done: boolean;
  /** Index of the last path point passed. */
  passed: number;
}

export function positionAt(m: JourneyModel, hours: number): Position {
  const h = Math.max(0, Math.min(hours, m.hours));
  let i = 0;
  while (i + 1 < m.path.length && m.path[i + 1].hours <= h) i++;
  const stop = m.stops.find((s) => h >= s.in && h <= s.out) ?? null;
  if (stop) return { at: { ...stop.at, lat: stop.lat, lon: stop.lon, km: stop.km, hours: h }, stop, leg: Math.max(0, stop.index - 1), done: h >= m.hours, passed: i };
  const a = m.path[i];
  const b = m.path[Math.min(i + 1, m.path.length - 1)];
  const f = b.hours > a.hours ? (h - a.hours) / (b.hours - a.hours) : 1;
  const next = m.stops.find((s) => s.in > h);
  // Crossing the map's edge, the traveller jumps sides rather than sliding across the whole map.
  const at = Math.abs(b.x - a.x) > 900 ? (f < 0.5 ? a : b) : { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f, km: a.km + (b.km - a.km) * f };
  return { at: { ...at, hours: h }, stop: null, leg: Math.max(0, (next?.index ?? m.stops.length - 1) - 1), done: false, passed: i };
}

/** The path split where it leaves one edge of the map and comes back at the other. */
export function pathRuns(points: PathPoint[]): PathPoint[][] {
  const runs: PathPoint[][] = [[]];
  points.forEach((p, i) => {
    const prev = points[i - 1];
    if (prev && Math.abs(p.x - prev.x) > 900) {
      // Close the run at the edge it leaves and open the next at the edge it enters, at the latitude halfway.
      const lat = (prev.lat + p.lat) / 2;
      const east = prev.x > p.x;
      const out = project(lat, east ? 189.99 : -170);
      const back = project(lat, east ? -170 : 189.99);
      runs[runs.length - 1].push({ ...p, ...out });
      runs.push([{ ...p, ...back }]);
    }
    runs[runs.length - 1].push(p);
  });
  return runs;
}

/**
 * Distance covered by the end of each day of the journey, days 1 to `MAX_DAYS`, up to the moment `hours` on the clock:
 * the day under way ends at the traveller's current position. Null for days after the finish or still to come.
 */
export function dailyKm(m: JourneyModel, hours: number): (number | null)[] {
  return Array.from({ length: MAX_DAYS }, (_, i) => {
    const start = i * 24;
    if (start > hours || start > m.hours) return null;
    return positionAt(m, Math.min((i + 1) * 24, hours)).at.km;
  });
}

/** Day of the journey at `hours` on the clock, from day 1. */
export const dayOf = (hours: number) => Math.floor(hours / 24) + 1;

export const fmtDays = (hours: number) => {
  const d = Math.floor(hours / 24);
  const h = Math.round(hours - d * 24);
  return d ? `${d} d ${h} h` : `${h} h`;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "22 Nov 1889" from a local "1889-11-22 02:30". */
export function dateText(local: string | undefined): string {
  if (!local) return "";
  const [y, m, d] = local.split(" ")[0].split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
