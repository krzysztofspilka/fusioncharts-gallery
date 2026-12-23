/**
 * The scenario model behind the What if? view. Pure functions, no React. Every number it gives is a model estimate,
 * not a forecast.
 *
 * Shaking: Atkinson, Worden and Wald (2014), "Intensity prediction equations for North America", Bulletin of the
 * Seismological Society of America 104(6), 3084–3093, doi:10.1785/0120140178. USGS draws this equation, for the
 * western US, on its Did You Feel It? pages for California quakes.
 *   MMI = c1 + c2·M + c3·log10(R) + c4·R + c5·B + c6·M·log10(R)
 *   R = √(D² + 14²), where D is the distance in km from the rupture at the quake's depth, and B = max(0, log10(R / 50)).
 *   c1 = 0.309, c2 = 1.864, c3 = −1.627, c4 = −0.00219, c5 = 1.77, c6 = −0.383.
 *   These coefficients reproduce the USGS curves for three California quakes, M5.5, M6.0 and M7.1, to 0.0001.
 *
 * Rupture length: Wells and Coppersmith (1994), Bulletin of the Seismological Society of America 84(4), 974–1002,
 * Table 2A, surface rupture length for strike-slip faults: log10(L) = −3.55 + 0.74·M, L in km, fitted on M5.6 to 8.1.
 *
 * Waves and warning time: P waves at 6.0 km/s and S waves at 3.5 km/s, the speeds in USGS ShakeAlert summaries.
 * Warning time is the S-wave arrival minus the alert time, as USGS defines it. ShakeAlert needs the P wave at four
 * stations before it alerts; here they sit within 15 km of the epicentre, and processing and delivery add 5 s. That
 * gives about 8 s for a quake 10 km deep, as ShakeAlert achieved for Ridgecrest in 2019.
 *
 * Energy: radiated energy grows by a factor of 10^(1.5·ΔM).
 */

import { PEOPLE } from "@/components/dashboards/EarthquakeWatch.data";
import {
  CITIES,
  distanceKm,
  kmPerUnit,
  nearestFault,
  toPolyline,
  unproject,
  type City,
  type FaultHit,
  type Point,
  type Preset,
  type PresetId,
} from "@/components/dashboards/EarthquakeWatch.geo";

const C = { c1: 0.309, c2: 1.864, c3: -1.627, c4: -0.00219, c5: 1.77, c6: -0.383 };
const H = 14;

export const V_P = 6.0;
export const V_S = 3.5;
/** Seconds of real time per second on screen while a scenario plays. */
export const TIME_SCALE = 10;
const STATION_KM = 15;
const PROCESSING_S = 5;
/** How far an epicentre snaps to a mapped fault, in km. */
const SNAP_KM = 15;
export const MAG_MIN = 4;
export const MAG_MAX = 8;
const NORTHRIDGE_MAG = 6.7;

/** Modified Mercalli intensity at `dKm` from the rupture, for a quake of magnitude `mag` at `depth` km. */
export function mmiAt(mag: number, dKm: number, depth: number): number {
  const d = Math.hypot(dKm, depth);
  const r = Math.sqrt(d * d + H * H);
  const lr = Math.log10(r);
  const b = Math.max(0, Math.log10(r / 50));
  const mmi = C.c1 + C.c2 * mag + C.c3 * lr + C.c4 * r + C.c5 * b + C.c6 * mag * lr;
  return Math.min(10, Math.max(1, mmi));
}

/** Distance from the rupture, in km, at which shaking falls to `mmi`. Zero when it never reaches it. */
export function radiusKm(mag: number, depth: number, mmi: number): number {
  if (mmiAt(mag, 0, depth) < mmi) return 0;
  let lo = 0;
  let hi = 4000;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (mmiAt(mag, mid, depth) >= mmi) lo = mid;
    else hi = mid;
  }
  return lo;
}

const ruptureKm = (mag: number) => 10 ** (-3.55 + 0.74 * mag);

/** Energy compared with Northridge, as a factor. */
export const energyVsNorthridge = (mag: number) => 10 ** (1.5 * (mag - NORTHRIDGE_MAG));

/** Seconds after the quake starts that ShakeAlert's alert goes out. */
export const alertSeconds = (depth: number) => Math.hypot(STATION_KM, depth) / V_P + PROCESSING_S;

const arrival = (dKm: number, depth: number, v: number) => Math.hypot(dKm, depth) / v;

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const WORDS = ["Not felt", "Weak", "Weak", "Light", "Moderate", "Strong", "Very strong", "Severe", "Violent", "Extreme"];

export const level = (mmi: number) => Math.min(10, Math.max(1, Math.floor(mmi + 0.5)));
export const roman = (mmi: number) => ROMAN[level(mmi) - 1];
export const shakingWord = (mmi: number) => WORDS[level(mmi) - 1];

/* Building a scenario. */

export interface Scenario {
  mag: number;
  depth: number;
  epicentre: Point;
  lat: number;
  lon: number;
  /** The fault's name, or null when no mapped fault is near. */
  fault: string | null;
  /** How far the epicentre was from the mapped trace, in km. */
  faultKm: number;
  /** The rupture, in base units. */
  rupture: Point[];
  ruptureKm: number;
  preset: PresetId | null;
}

/** Walks `want` base units along a line from segment `seg`, point `from`, forwards or backwards. */
function walk(line: Point[], seg: number, from: Point, forward: boolean, want: number): { points: Point[]; left: number } {
  const points: Point[] = [];
  let cur = from;
  let left = want;
  let i = forward ? seg + 1 : seg;
  while (left > 0 && i >= 0 && i < line.length) {
    const next = line[i];
    const d = Math.hypot(next.x - cur.x, next.y - cur.y);
    if (d >= left) {
      const f = left / d;
      points.push({ x: cur.x + (next.x - cur.x) * f, y: cur.y + (next.y - cur.y) * f });
      return { points, left: 0 };
    }
    points.push(next);
    left -= d;
    cur = next;
    i += forward ? 1 : -1;
  }
  return { points, left };
}

/** Unit vector along the plate boundary, towards the south-east (N38°W reversed). */
const STRIKE: Point = { x: Math.sin((142 * Math.PI) / 180), y: -Math.cos((142 * Math.PI) / 180) };

const along = (p: Point, dir: Point, len: number): Point => ({ x: p.x + dir.x * len, y: p.y + dir.y * len });

function unit(a: Point, b: Point): Point {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
}

/**
 * The rupture: along the mapped fault when there is one, otherwise a straight line parallel to the plate boundary.
 * A rupture longer than the mapped trace carries on straight past the trace's end.
 */
function ruptureLine(start: Point, hit: FaultHit | null, lengthKm: number, direction: Preset["direction"]): Point[] {
  const units = lengthKm / kmPerUnit(start.y);
  if (!hit) return [along(start, STRIKE, -units / 2), along(start, STRIKE, units / 2)];
  const { line, seg } = hit;
  const forwardIsSouthEast = line[line.length - 1].y - line[0].y + (line[line.length - 1].x - line[0].x) > 0;
  const share = direction === "southeast" ? 0.85 : 0.5;
  const ahead = walk(line, seg, start, forwardIsSouthEast, units * share);
  const behind = walk(line, seg, start, !forwardIsSouthEast, units * (1 - share) + ahead.left);
  const rear = behind.points;
  if (behind.left > 0) {
    const end = rear[rear.length - 1] ?? start;
    const prev = rear[rear.length - 2] ?? (rear.length ? start : (line[forwardIsSouthEast ? seg + 1 : seg] ?? start));
    rear.push(along(end, unit(prev, end), behind.left));
  }
  return [...rear.reverse(), start, ...ahead.points];
}

export function buildScenario({ mag, depth, at, preset }: { mag: number; depth: number; at: Point; preset: Preset | null }): Scenario {
  const hit = nearestFault(at, SNAP_KM);
  // A dropped epicentre moves onto the fault. A historic one stays where it was, and its rupture starts on the fault.
  const epicentre = preset ? at : (hit?.point ?? at);
  const { lat, lon } = unproject(epicentre);
  const km = ruptureKm(mag);
  return {
    mag,
    depth,
    epicentre,
    lat,
    lon,
    fault: preset ? preset.fault : (hit?.fault.name ?? null),
    faultKm: hit?.km ?? 0,
    rupture: ruptureLine(hit?.point ?? epicentre, hit, km, preset?.direction ?? "both"),
    ruptureKm: km,
    preset: preset?.id ?? null,
  };
}

/** Shortest distance from `p` to the rupture, in km. */
function ruptureDistanceKm(sc: Scenario, p: Point): number {
  return toPolyline(p, sc.rupture) * kmPerUnit((p.y + sc.epicentre.y) / 2);
}

export const mmiAtPoint = (sc: Scenario, p: Point) => mmiAt(sc.mag, ruptureDistanceKm(sc, p), sc.depth);

/* What the scenario does. */

interface Zone {
  level: number;
  /** Distance from the rupture to the zone's outer edge, in km. */
  km: number;
}

/** Shaking zones from weak (III) up, each reaching out to where shaking drops below its level. */
function zonesOf(sc: Scenario): Zone[] {
  const out: Zone[] = [];
  for (let lv = 3; lv <= 10; lv++) {
    const km = radiusKm(sc.mag, sc.depth, lv - 0.5);
    if (km > 0.5) out.push({ level: lv, km });
  }
  return out;
}

interface CityImpact {
  city: City;
  /** Distance from the epicentre, km. */
  km: number;
  mmi: number;
  /** Seconds after the quake starts. */
  pArrival: number;
  sArrival: number;
  /** Seconds between the alert and the S wave. Zero or less means the shaking arrives first. */
  warning: number;
}

export interface Impact {
  zones: Zone[];
  /** People at each shaking level, index 1 to 10. */
  people: number[];
  /** Area at MMI VI or above, km². */
  strongArea: number;
  alert: number;
  /** Radius of the late-alert zone, where shaking comes before the alert, km. */
  lateKm: number;
  cities: CityImpact[];
  energy: number;
}

/** Area within `r` km of a line `len` km long. */
const bufferArea = (r: number, len: number) => 2 * r * len + Math.PI * r * r;

export function impactOf(sc: Scenario): Impact {
  const zones = zonesOf(sc);
  const people = Array<number>(11).fill(0);
  for (let i = 0; i < PEOPLE.length; i += 3) {
    const lv = level(mmiAtPoint(sc, { x: PEOPLE[i], y: PEOPLE[i + 1] }));
    people[lv] += PEOPLE[i + 2];
  }
  const strong = zones.find((z) => z.level === 6);
  const alert = alertSeconds(sc.depth);
  const cities = CITIES.map((city) => {
    const km = distanceKm(sc.epicentre, city);
    const sArrival = arrival(km, sc.depth, V_S);
    return { city, km, mmi: mmiAtPoint(sc, city), pArrival: arrival(km, sc.depth, V_P), sArrival, warning: sArrival - alert };
  }).sort((a, b) => a.km - b.km);
  const lateKm = Math.sqrt(Math.max(0, (alert * V_S) ** 2 - sc.depth ** 2));
  return {
    zones,
    people,
    strongArea: strong ? bufferArea(strong.km, sc.ruptureKm) : 0,
    alert,
    lateKm,
    cities,
    energy: energyVsNorthridge(sc.mag),
  };
}

/** How long a run lasts in real seconds: until the S wave has passed the moderate-shaking edge and the sixth city. */
export function runSeconds(sc: Scenario, impact: Impact): number {
  const moderate = impact.zones.find((z) => z.level === 5)?.km ?? 40;
  const sixth = impact.cities[Math.min(5, impact.cities.length - 1)]?.km ?? 0;
  return Math.min(140, arrival(Math.max(moderate + sc.ruptureKm / 2, sixth), sc.depth, V_S) + 4);
}
