/**
 * Geography for the grand tour stage: the FusionMaps France departments map, the route
 * from Pau to Superbagnères, its waypoints and its elevation profile.
 *
 * FusionMaps ships no projection with its map definitions. The departments map is a
 * generalised outline, so a single fit for all of France is several kilometres out in the
 * Pyrenees. This one is a local fit: Mercator followed by an affine fitted to five outline
 * features near the stage (the Bidasoa and Adour mouths, the Somport, the Val d'Aran notch
 * and the tip of the Luchon valley). Every town on the route lands in its own department,
 * and the route crosses the drawn borders where the real road does.
 */

export interface Point {
  x: number;
  y: number;
}

/** FusionMaps alias of the base map. */
export const MAP_ALIAS = "francedepartment";

/** Base size of the map definition, in map units. One unit is about 1.9 km in the Pyrenees. */
export const BASE = { w: 674, h: 554 };

/** The part of the map the stage sits in, in map units. The box shows this window, cropped from a larger chart. */
export const WINDOW = { x0: 249, y0: 442.2, w: 50, h: 41 };
/** On phones the window is narrower, so the route fills the width. */
export const WINDOW_NARROW = { x0: 250, y0: 442.5, w: 44.5, h: 39.5 };

const RAD = Math.PI / 180;
const T = [43.21327, -4.883224, 35.835215, 0.420835, 44.976749, 2609.333694] as const;

/** Latitude and longitude to map units. */
function project(lat: number, lon: number): Point {
  const v = -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;
  return { x: T[0] * lon + T[1] * v + T[2], y: T[3] * lon + T[4] * v + T[5] };
}

/* Departments on screen. Entity ids are the map definition's own. */

export interface Department {
  id: string;
  name: string;
  /** Where to print the name, in map units. */
  label: Point;
}

export const DEPARTMENTS: Department[] = [
  { id: "FR.PA", name: "Pyrénées-Atlantiques", label: { x: 249.5, y: 455.5 } },
  { id: "FR.HP", name: "Hautes-Pyrénées", label: { x: 272.5, y: 450.5 } },
  { id: "FR.HG", name: "Haute-Garonne", label: { x: 297.5, y: 462 } },
  { id: "FR.GE", name: "Gers", label: { x: 285, y: 439.5 } },
  { id: "FR.AG", name: "Ariège", label: { x: 309.5, y: 476 } },
  { id: "FR.LD", name: "Landes", label: { x: 238, y: 432 } },
];

/** Where the route enters each department, by km. Measured against the map's own outlines. */
export const DEPT_SPANS: { id: string; from: number; to: number }[] = [
  { id: "FR.PA", from: 0, to: 29.4 },
  { id: "FR.HP", from: 29.4, to: 147.5 },
  { id: "FR.HG", from: 147.5, to: 181.3 },
];

/* The route. Key points carry the official distance; shaping points between them follow the road. */

export const STAGE_KM = 181.3;

const ROUTE: [lat: number, lon: number, km: number | null][] = [
  [43.2951, -0.3708, 0],
  [43.284, -0.345, null],
  [43.262, -0.318, null],
  [43.25, -0.3, null],
  [43.215, -0.275, null],
  [43.1797, -0.2522, 18],
  [43.168, -0.233, null],
  [43.145, -0.225, null],
  [43.1253, -0.2106, 27],
  [43.1031, -0.1553, null],
  [43.105, -0.114, null],
  [43.099, -0.08, null],
  [43.0947, -0.0459, 43],
  [43.065, -0.05, null],
  [43.035, -0.075, null],
  [43.0031, -0.0989, 56],
  [42.98, -0.085, null],
  [42.9575, -0.0758, 61],
  [42.93, -0.055, null],
  [42.9, -0.03, null],
  [42.8728, -0.0028, 73],
  [42.88, 0.025, null],
  [42.89, 0.045, null],
  [42.8961, 0.0656, 81],
  [42.905, 0.105, null],
  [42.902, 0.125, null],
  [42.9086, 0.1453, 92],
  [42.9106, 0.1806, 96],
  [42.925, 0.198, null],
  [42.937, 0.217, null],
  [42.96, 0.223, null],
  [42.9853, 0.2233, 109],
  [42.965, 0.255, null],
  [42.9375, 0.2933, 116],
  [42.945, 0.31, null],
  [42.9428, 0.3283, 121.8],
  [42.93, 0.34, null],
  [42.92, 0.355, null],
  [42.9058, 0.3578, 134.3],
  [42.885, 0.385, null],
  [42.87, 0.4, null],
  [42.856, 0.409, null],
  [42.83, 0.425, null],
  [42.81, 0.44, null],
  // The col sits on the Hautes-Pyrénées and Haute-Garonne border; nudged east onto the map's border line.
  [42.7972, 0.4745, 147.5],
  [42.808, 0.511, null],
  [42.804, 0.559, null],
  [42.7906, 0.5939, 162.8],
  [42.776, 0.598, null],
  [42.772, 0.58, null],
  [42.769, 0.562, null],
  [42.764, 0.548, null],
  [42.7578, 0.5303, STAGE_KM],
];

/** Route vertices in map units with their km along the stage. */
const ROUTE_PTS: { x: number; y: number; km: number }[] = (() => {
  const pts = ROUTE.map(([lat, lon]) => project(lat, lon));
  const dist = [0];
  for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const keys = ROUTE.map((r, i) => (r[2] === null ? -1 : i)).filter((i) => i >= 0);
  const km = new Array<number>(pts.length).fill(0);
  for (let k = 0; k < keys.length - 1; k++) {
    const a = keys[k];
    const b = keys[k + 1];
    const ka = ROUTE[a][2] as number;
    const kb = ROUTE[b][2] as number;
    for (let i = a; i <= b; i++) km[i] = dist[b] > dist[a] ? ka + ((kb - ka) * (dist[i] - dist[a])) / (dist[b] - dist[a]) : ka;
  }
  return pts.map((p, i) => ({ x: p.x, y: p.y, km: km[i] }));
})();

/** Point on the route at a distance, in map units. */
export function routeAt(km: number): Point {
  const k = Math.max(0, Math.min(STAGE_KM, km));
  let i = 1;
  while (i < ROUTE_PTS.length - 1 && ROUTE_PTS[i].km < k) i++;
  const a = ROUTE_PTS[i - 1];
  const b = ROUTE_PTS[i];
  const f = b.km > a.km ? (k - a.km) / (b.km - a.km) : 0;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** The route between two distances as a list of points, both ends included. */
export function routeBetween(from: number, to: number): Point[] {
  const a = Math.max(0, Math.min(from, to));
  const b = Math.min(STAGE_KM, Math.max(from, to));
  const out = [routeAt(a)];
  for (const p of ROUTE_PTS) if (p.km > a && p.km < b) out.push(p);
  out.push(routeAt(b));
  return out;
}

/* Waypoints. */

type Category = "HC" | "1" | "2" | "3" | "4";
type PlaceKind = "start" | "sprint" | "climb" | "feed" | "finish" | "town";

export interface Place {
  id: string;
  name: string;
  /** Short name for the map label. */
  short: string;
  kind: PlaceKind;
  km: number;
  lat: number;
  lon: number;
  /** Climbs only. */
  climb?: Climb;
}

interface Climb {
  category: Category;
  /** Distance where the climb starts. */
  foot: number;
  length: number;
  /** Altitude at the summit, m. */
  top: number;
  /** Average gradient, %. */
  avg: number;
  /** Gradient of each kilometre, %, for the climb profile. */
  gradients: number[];
  /** Points for the first riders over the top. */
  points: number[];
}

const CLIMBS: Record<string, Climb> = {
  tourmalet: { category: "HC", foot: 73, length: 19, top: 2115, avg: 7.4, gradients: [], points: [20, 15, 12, 10, 8, 6, 4, 2] },
  aspin: { category: "1", foot: 109, length: 12.8, top: 1489, avg: 4.9, gradients: [], points: [10, 8, 6, 4, 2, 1] },
  peyresourde: { category: "1", foot: 134.3, length: 13.2, top: 1569, avg: 6.5, gradients: [], points: [10, 8, 6, 4, 2, 1] },
  superbagneres: { category: "HC", foot: 162.8, length: 18.5, top: 1804, avg: 6.3, gradients: [], points: [20, 15, 12, 10, 8, 6, 4, 2] },
};

export const PLACES: Place[] = [
  { id: "pau", name: "Pau", short: "Pau", kind: "start", km: 0, lat: 43.2951, lon: -0.3708 },
  { id: "lourdes", name: "Lourdes", short: "Lourdes", kind: "sprint", km: 43, lat: 43.0947, lon: -0.0459 },
  { id: "argeles", name: "Argelès-Gazost", short: "Argelès", kind: "town", km: 56, lat: 43.0031, lon: -0.0989 },
  { id: "luz", name: "Luz-Saint-Sauveur", short: "Luz", kind: "town", km: 73, lat: 42.8728, lon: -0.0028 },
  { id: "tourmalet", name: "Col du Tourmalet", short: "Tourmalet", kind: "climb", km: 92, lat: 42.9086, lon: 0.1453, climb: CLIMBS.tourmalet },
  { id: "saintemarie", name: "Sainte-Marie-de-Campan", short: "Ste-Marie", kind: "feed", km: 109, lat: 42.9853, lon: 0.2233 },
  { id: "aspin", name: "Col d'Aspin", short: "Aspin", kind: "climb", km: 121.8, lat: 42.9428, lon: 0.3283, climb: CLIMBS.aspin },
  { id: "arreau", name: "Arreau", short: "Arreau", kind: "town", km: 134.3, lat: 42.9058, lon: 0.3578 },
  { id: "peyresourde", name: "Col de Peyresourde", short: "Peyresourde", kind: "climb", km: 147.5, lat: 42.7972, lon: 0.4745, climb: CLIMBS.peyresourde },
  { id: "luchon", name: "Bagnères-de-Luchon", short: "Luchon", kind: "town", km: 162.8, lat: 42.7906, lon: 0.5939 },
  { id: "superbagneres", name: "Superbagnères", short: "Superbagnères", kind: "finish", km: STAGE_KM, lat: 42.7578, lon: 0.5303, climb: CLIMBS.superbagneres },
];

export const PLACE_BY_ID = new Map(PLACES.map((p) => [p.id, p]));
export const CLIMB_PLACES = PLACES.filter((p) => p.climb);

/* Elevation. Valley altitudes are interpolated; each climb follows its own kilometre gradients. */

const VALLEY: [km: number, alt: number][] = [
  [0, 205],
  [8, 228],
  [18, 252],
  [27, 300],
  [31, 330],
  [43, 400],
  [56, 462],
  [61, 500],
  [67, 640],
  [73, 710],
  [92, 2115],
  [96, 1800],
  [101, 1330],
  [109, 857],
  [121.8, 1489],
  [126, 1210],
  [134.3, 705],
  [147.5, 1569],
  [152, 1210],
  [158, 860],
  [162.8, 630],
  [STAGE_KM, 1804],
];

const RAW_GRADIENTS: Record<string, number[]> = {
  tourmalet: [4.5, 5.5, 6.5, 7, 7.5, 7.5, 7, 8, 7.5, 6.5, 7, 7.5, 8, 8.5, 8.5, 9, 8.5, 9, 9.5],
  aspin: [2.5, 3.5, 4, 4.5, 4, 3, 3.5, 6.5, 7, 7.5, 7, 6.5, 6],
  peyresourde: [3, 4, 5, 6, 7, 7.5, 7.5, 8, 8, 7.5, 7, 6.5, 6, 5],
  superbagneres: [5, 6, 6.5, 7, 7.5, 7.5, 7, 7, 6.5, 6, 6.5, 7, 7.5, 7, 6, 5, 5.5, 6, 5],
};

/** Altitude every 100 m along the route. */
const ALT_STEP = 0.1;
const ALTITUDE: number[] = (() => {
  const n = Math.round(STAGE_KM / ALT_STEP) + 1;
  const out = new Array<number>(n);
  const valley = (km: number) => {
    let i = 1;
    while (i < VALLEY.length - 1 && VALLEY[i][0] < km) i++;
    const [k0, a0] = VALLEY[i - 1];
    const [k1, a1] = VALLEY[i];
    const f = k1 > k0 ? (km - k0) / (k1 - k0) : 0;
    // Smooth the valley floor and descents a little so the profile does not look ruled.
    return a0 + (a1 - a0) * (f * f * (3 - 2 * f) * 0.35 + f * 0.65);
  };
  for (let i = 0; i < n; i++) out[i] = valley(i * ALT_STEP);
  // Climbs: scale each climb's kilometre gradients to its real height gain, then integrate.
  for (const [id, raw] of Object.entries(RAW_GRADIENTS)) {
    const c = CLIMBS[id];
    const footAlt = valley(c.foot);
    const gain = c.top - footAlt;
    const weights = raw.map((g, k) => g * Math.min(1, c.length - k));
    const sum = weights.reduce((a, b) => a + b, 0);
    c.gradients = raw.map((g) => Math.round(((g * gain) / (sum * 10)) * 10) / 10);
    let alt = footAlt;
    const i0 = Math.round(c.foot / ALT_STEP);
    const i1 = Math.round((c.foot + c.length) / ALT_STEP);
    for (let i = i0; i <= i1 && i < n; i++) {
      out[i] = alt;
      const k = Math.min(raw.length - 1, Math.floor((i - i0) * ALT_STEP));
      alt += (weights[k] / Math.min(1, c.length - k) / sum) * gain * ALT_STEP;
    }
  }
  return out;
})();

export function altitudeAt(km: number): number {
  const f = Math.max(0, Math.min(STAGE_KM, km)) / ALT_STEP;
  const i = Math.floor(f);
  const a = ALTITUDE[i];
  const b = ALTITUDE[Math.min(ALTITUDE.length - 1, i + 1)];
  return a + (b - a) * (f - i);
}

/** Gradient in % over the 500 m ahead of a point. */
export function gradientAt(km: number): number {
  const a = Math.max(0, Math.min(STAGE_KM - 0.5, km));
  return (altitudeAt(a + 0.5) - altitudeAt(a)) / 5;
}

/** The next categorised climb whose summit is still ahead of a point. */
export function nextClimb(km: number): Place | null {
  return CLIMB_PLACES.find((p) => p.km > km + 0.05) ?? null;
}

/** The climb a point is on, if any. */
export function climbAt(km: number): Place | null {
  return CLIMB_PLACES.find((p) => p.climb && km >= p.climb.foot && km <= p.km) ?? null;
}
