/**
 * Geography for the container terminal: the FusionMaps Europe map, the terminal's
 * position on it and the sea lanes that inbound vessels follow.
 *
 * The Europe map is a Lambert conformal conic projection in a 450 by 440 base space.
 * `project` turns latitude and longitude into that space. It was fitted to the country
 * outlines of the map definition and is accurate to about one base unit around the North Sea.
 */

export const MAP_ALIAS = "europe";
export const MAP_TYPE = "maps/europe";
export const BASE_W = 450;
export const BASE_H = 440;

const R = Math.PI / 180;
const N = 0.7816024468120459;
const F = 1.7638117371334059;
const LON0 = 0.5;
const S = 666.0088642151962;
const AX = 125.08374867421583;
const BY = -264.1059022301341;

export interface Point {
  x: number;
  y: number;
}

export function project(lat: number, lon: number): Point {
  const rho = F / Math.tan(Math.PI / 4 + (lat * R) / 2) ** N;
  const th = N * (lon - LON0) * R;
  return { x: S * rho * Math.sin(th) + AX, y: S * rho * Math.cos(th) + BY };
}

/** Part of the map to show, in base units. */
export interface MapWindow {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

/** Ireland to the Baltic, southern Norway to the Bay of Biscay. */
export const WIDE_WINDOW: MapWindow = { x0: 26, y0: 128, w: 272, h: 176 };
/** The southern North Sea and the Channel, for phones. */
export const NARROW_WINDOW: MapWindow = { x0: 70, y0: 160, w: 160, h: 132 };

/** The fictional terminal, at Maasvlakte, the seaward end of the port of Rotterdam. */
export const PORT = { lat: 51.96, lon: 4.0 };
/** Pilot boarding and the anchorage, a little offshore. */
export const ANCHORAGE = { lat: 52.05, lon: 3.55 };

/** Sea lanes, from far away to the anchorage. Latitude, longitude. */
const ROUTES: { name: string; points: [number, number][] }[] = [
  {
    name: "Channel",
    points: [
      [47.6, -10.5],
      [48.6, -5.6],
      [49.9, -2.0],
      [50.9, 1.3],
      [51.5, 2.6],
      [ANCHORAGE.lat, ANCHORAGE.lon],
    ],
  },
  {
    name: "Northern North Sea",
    points: [
      [61.5, 2.2],
      [58.5, 2.8],
      [55.5, 3.2],
      [53.4, 3.4],
      [ANCHORAGE.lat, ANCHORAGE.lon],
    ],
  },
  {
    name: "Skagerrak",
    points: [
      [56.2, 18.6],
      [55.0, 14.2],
      [55.4, 12.0],
      [57.0, 11.3],
      [57.6, 9.6],
      [56.2, 6.8],
      [54.1, 4.6],
      [ANCHORAGE.lat, ANCHORAGE.lon],
    ],
  },
  {
    name: "Scotland",
    points: [
      [58.8, -4.0],
      [58.1, -1.4],
      [56.0, 0.2],
      [53.6, 2.3],
      [ANCHORAGE.lat, ANCHORAGE.lon],
    ],
  },
  {
    name: "Irish Sea",
    points: [
      [53.9, -5.6],
      [52.0, -5.9],
      [50.6, -5.6],
      [49.9, -3.0],
      [50.9, 1.3],
      [51.5, 2.6],
      [ANCHORAGE.lat, ANCHORAGE.lon],
    ],
  },
];

const KM_PER_DEG = 111.32;

function km(a: [number, number], b: [number, number]): number {
  const dLat = (b[0] - a[0]) * KM_PER_DEG;
  const dLon = (b[1] - a[1]) * KM_PER_DEG * Math.cos(((a[0] + b[0]) / 2) * R);
  return Math.hypot(dLat, dLon);
}

/** Length of each route in km, measured from its far end. */
const LENGTHS = ROUTES.map((r) => {
  let total = 0;
  for (let i = 1; i < r.points.length; i++) total += km(r.points[i - 1], r.points[i]);
  return total;
});

/** Position on a route `remaining` km before the anchorage. Beyond the far end it stays there. */
export function along(route: number, remaining: number): { lat: number; lon: number; beyond: boolean } {
  const r = ROUTES[route % ROUTES.length];
  const total = LENGTHS[route % ROUTES.length];
  let d = Math.max(0, total - remaining);
  const beyond = remaining > total;
  for (let i = 1; i < r.points.length; i++) {
    const seg = km(r.points[i - 1], r.points[i]);
    if (d <= seg || i === r.points.length - 1) {
      const f = seg > 0 ? Math.min(1, d / seg) : 1;
      const [a, b] = [r.points[i - 1], r.points[i]];
      return { lat: a[0] + (b[0] - a[0]) * f, lon: a[1] + (b[1] - a[1]) * f, beyond };
    }
    d -= seg;
  }
  const last = r.points[r.points.length - 1];
  return { lat: last[0], lon: last[1], beyond };
}

/** The part of a route still to sail, from a position to the anchorage, in base units. */
export function remainingPath(route: number, remaining: number): Point[] {
  const r = ROUTES[route % ROUTES.length];
  const total = LENGTHS[route % ROUTES.length];
  const travelled = Math.max(0, total - remaining);
  const out: Point[] = [];
  const here = along(route, remaining);
  out.push(project(here.lat, here.lon));
  let d = 0;
  for (let i = 1; i < r.points.length; i++) {
    d += km(r.points[i - 1], r.points[i]);
    if (d > travelled) out.push(project(r.points[i][0], r.points[i][1]));
  }
  return out;
}

/** Service speed of an inbound vessel, km per hour (16 knots). */
export const SPEED_KMH = 29.6;
