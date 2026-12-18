/**
 * Geography for the space station example: the FusionMaps world map's projection, the country
 * and sea under a point, the sun, and the shapes drawn over the map in latitude and longitude
 * (ground tracks, footprints and the night side).
 *
 * `worldwithcountries` is a Miller cylindrical projection in a 2560 by 1120 base space that runs
 * from 170° W to 190° E, so Chukotka is drawn whole east of the date line. The same fitted
 * projection is used by Follow the sun (about 2 base units of error, a third of a degree).
 * The map wraps at 170° W, so that is where a ground track is split.
 */

import type { MapScale } from "@/components/dashboards/kit";
import { GRID_BOTTOM, GRID_STEP, GRID_TOP, IDS, NAMES, ROWS } from "./SpaceStation.countries";

export const MAP_ALIAS = "worldwithcountries";
export const MAP_TYPE = "maps/worldwithcountries";

/** Base size of the map definition. */
export const BASE_W = 2560;
export const BASE_H = 1120;

/** The part of the base space the page shows: 360° of longitude, 84° N to 58° S. */
export const WINDOW = { x: 0, y: 40, w: 2126, h: 1066 };

const K = 5.904;
const X0 = 1003.63;
const Y0 = 725.79;
/** The map's western edge. */
const WEST = -170;
/** 360° of longitude in base units. */
const TURN = 360 * K;

export const RAD = Math.PI / 180;

export interface Point {
  x: number;
  y: number;
}

export interface LatLon {
  lat: number;
  lon: number;
}

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

const miller = (lat: number) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD;

/** Longitude folded into the map's 360° window, 170° W to 190° E. */
function mapLon(lon: number): number {
  let l = lon;
  while (l < WEST) l += 360;
  while (l >= WEST + 360) l -= 360;
  return l;
}

/** Latitude and longitude to base units. */
export function project(lat: number, lon: number): Point {
  return projectRaw(lat, mapLon(lon));
}

/** Latitude and longitude to base units without folding the longitude: for shapes that cross the map's edge. */
function projectRaw(lat: number, lon: number): Point {
  return { x: X0 + K * lon, y: Y0 - K * miller(Math.max(-85, Math.min(85, lat))) };
}

/** Longitude under a base-unit x, -180 to 180. */
export function lonAt(x: number): number {
  return wrap180((x - X0) / K);
}

/** Latitude under a base-unit y. */
export function latAt(y: number): number {
  const m = ((Y0 - y) / K) * RAD;
  return (2.5 * Math.atan(Math.exp(0.8 * m)) - 0.625 * Math.PI) / RAD;
}

/* ---------------------------------------------------------------- what is under a point */

const COLS = Math.round(360 / GRID_STEP);
let grid: Uint8Array | null = null;

function decoded(): Uint8Array {
  if (grid) return grid;
  const g = new Uint8Array(COLS * ROWS.length);
  ROWS.forEach((row, r) => {
    let c = 0;
    for (let i = 0; i + 3 < row.length; i += 4) {
      const v = parseInt(row.slice(i, i + 2), 36);
      const n = parseInt(row.slice(i + 2, i + 4), 36);
      if (v) g.fill(v, r * COLS + c, r * COLS + c + n);
      c += n;
    }
  });
  grid = g;
  return g;
}

export interface Country {
  /** Entity id on the map. */
  id: string;
  name: string;
}

/** The country of the map under a point, or null over the sea. Half-degree cells, built from the map's own outlines. */
export function countryAt(lat: number, lon: number): Country | null {
  if (lat >= GRID_TOP || lat <= GRID_BOTTOM) return null;
  const r = Math.floor((GRID_TOP - lat) / GRID_STEP);
  const c = Math.floor((wrap180(lon) + 180) / GRID_STEP) % COLS;
  const v = decoded()[r * COLS + c];
  return v ? { id: IDS[v - 1], name: NAMES[v - 1] } : null;
}

/** A rough name for the sea at a point. Only asked when no country is under it. */
function seaAt(lat: number, lon: number): string {
  const l = wrap180(lon);
  if (lat <= -68 || (lat <= -64 && l > -68 && l < -56)) return "Antarctica";
  if (lat <= -60) return "the Southern Ocean";
  if (lat >= 66) return "the Arctic Ocean";
  if (lat > 30 && lat < 46 && l > -6 && l < 37) return "the Mediterranean Sea";
  if (lat > 40 && lat < 47 && l > 27 && l < 42) return "the Black Sea";
  if (lat > 36 && lat < 47.5 && l > 46.5 && l < 55) return "the Caspian Sea";
  if (lat > 12 && lat < 30 && l > 32 && l < 44) return "the Red Sea";
  if (lat > 23 && lat < 30.5 && l > 47 && l < 57) return "the Persian Gulf";
  if (lat > 53 && lat < 66 && l > 9 && l < 30) return "the Baltic Sea";
  if (lat > 50 && lat < 66 && l > -96 && l < -76) return "Hudson Bay";
  if (lat > 17 && lat < 31 && l > -98 && l < -80) return "the Gulf of Mexico";
  if (lat > 9 && lat < 22 && l > -88 && l < -60) return "the Caribbean Sea";
  if (l >= 20 && l < 100 && lat < 31) return "the Indian Ocean";
  if (l >= 100 && l < 147 && lat < -8 && (l < 130 || lat < -30)) return "the Indian Ocean";
  const atlanticWest = lat < 8 ? -68 : lat < 18 ? -83 : lat < 50 ? -100 : -130;
  if (l > atlanticWest && l < 20) return "the Atlantic Ocean";
  return "the Pacific Ocean";
}

/** "Brazil" or "the Pacific Ocean": what lies under a point. */
export function placeAt(lat: number, lon: number): { name: string; country: Country | null } {
  const country = countryAt(lat, lon);
  return { name: country ? country.name : seaAt(lat, lon), country };
}

/* ---------------------------------------------------------------- the sun */

export interface Sun {
  /** Subsolar latitude, the declination. */
  lat: number;
  /** Subsolar longitude, -180 to 180. */
  lon: number;
}

/** Where the sun is overhead at time `t` (UTC ms). Low-precision solar position, good to about 0.1°. */
export function sunAt(t: number): Sun {
  const n = t / 86_400_000 + 2440587.5 - 2451545.0;
  const L = 280.46 + 0.9856474 * n;
  const g = (357.528 + 0.9856003 * n) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) / RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / RAD;
  const gmst = 280.46061837 + 360.98564736629 * n;
  return { lat: dec, lon: wrap180(ra - gmst) };
}

/** Sun altitude in degrees at a place. */
export function sunAltitude(sun: Sun, lat: number, lon: number): number {
  const d = sun.lat * RAD;
  const p = lat * RAD;
  const h = (lon - sun.lon) * RAD;
  return Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(h)) / RAD;
}

/** Twilight levels drawn as nested bands: sunset, then dark enough to see the station. */
export const TWILIGHT = [-0.833, -6];

const LAT_TOP = 86;
const LAT_BOTTOM = -64;
const STEP = 2;

/**
 * Where the sun is below `h` degrees, as polygons in base units. Same method as Follow the sun:
 * on each meridian the dark part is one stretch of latitude, and neighbouring meridians are
 * joined into one polygon per unbroken run.
 */
export function darkPolygons(sun: Sun, h: number): Point[][] {
  const A = Math.sin(sun.lat * RAD);
  const s = Math.sin(h * RAD);
  const runs: [lon: number, lo: number, hi: number][][] = [];
  let run: [number, number, number][] | null = null;
  for (let lon = WEST; lon <= WEST + 360 + 1e-9; lon += STEP) {
    const B = Math.cos(sun.lat * RAD) * Math.cos((lon - sun.lon) * RAD);
    const R = Math.hypot(A, B);
    let lo = 0;
    let hi = -1;
    if (R > 1e-9) {
      const ratio = s / R;
      if (ratio >= 1) {
        lo = -90;
        hi = 90;
      } else if (ratio > -1) {
        const w = 90 + Math.asin(ratio) / RAD;
        const c = wrap180(270 - Math.atan2(B, A) / RAD);
        lo = Math.max(-90, c - w);
        hi = Math.min(90, c + w);
      }
    }
    lo = Math.max(LAT_BOTTOM, lo);
    hi = Math.min(LAT_TOP, hi);
    if (hi > lo) {
      if (!run) {
        run = [];
        runs.push(run);
      }
      run.push([lon, lo, hi]);
    } else run = null;
  }
  return runs
    .filter((r) => r.length > 1)
    .map((r) => {
      const top = r.map(([lon, , hi]) => projectRaw(hi, lon));
      const bottom = r.map(([lon, lo]) => projectRaw(lo, lon)).reverse();
      return [...top, ...bottom];
    });
}

/* ---------------------------------------------------------------- shapes in pixels */

export const toPx = (p: Point, sc: MapScale): Point => ({ x: sc.tx + sc.s * p.x, y: sc.ty + sc.s * p.y });

const f1 = (v: number) => v.toFixed(1);

/** An empty path: annotations keep their ids, so unused ones are sent this instead of being removed. */
export const EMPTY = "M0,0";

/** Closed polygons in base units as one SVG path in pixels. */
export function polyPath(polys: Point[][], sc: MapScale, dx = 0): string {
  let out = "";
  for (const p of polys) {
    if (p.length < 2) continue;
    // "Z M", not "ZM": FusionCharts reads a run of letters as one command.
    out += "M" + p.map((q) => `${f1(sc.tx + sc.s * (q.x + dx))},${f1(sc.ty + sc.s * q.y)}`).join("L") + "Z ";
  }
  return out || EMPTY;
}

/** Open lines in base units as one SVG path in pixels. */
export function linePath(lines: Point[][], sc: MapScale): string {
  let out = "";
  for (const p of lines) {
    if (p.length < 2) continue;
    out += "M" + p.map((q) => `${f1(sc.tx + sc.s * q.x)},${f1(sc.ty + sc.s * q.y)}`).join("L");
  }
  return out || EMPTY;
}

/**
 * A ground track as lines in base units, split where it leaves the map: on this map that is
 * 170° W, where the map wraps. The point on the edge is interpolated so each piece ends exactly there.
 */
export function splitTrack(points: LatLon[]): Point[][] {
  const lines: Point[][] = [];
  let line: Point[] = [];
  let prev: LatLon | null = null;
  for (const p of points) {
    const lon = mapLon(p.lon);
    if (prev) {
      const pl = mapLon(prev.lon);
      const d = lon - pl;
      if (Math.abs(d) > 180) {
        // Crossed the edge: east across 190° E (d < 0) or west across 170° W (d > 0).
        const east = d < 0;
        const lonUnwrapped = east ? lon + 360 : lon - 360;
        const edge = east ? WEST + 360 : WEST;
        const f = (edge - pl) / (lonUnwrapped - pl);
        const lat = prev.lat + f * (p.lat - prev.lat);
        line.push(projectRaw(lat, edge));
        lines.push(line);
        line = [projectRaw(lat, east ? WEST : WEST + 360)];
      }
    }
    line.push(projectRaw(p.lat, lon));
    prev = p;
  }
  if (line.length) lines.push(line);
  return lines;
}

/** The point `dist` degrees from a centre along a bearing, on a sphere. */
function destination(lat: number, lon: number, bearing: number, dist: number): LatLon {
  const p = lat * RAD;
  const b = bearing * RAD;
  const d = dist * RAD;
  const lat2 = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(b));
  const lon2 = lon * RAD + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(lat2));
  return { lat: lat2 / RAD, lon: lon2 / RAD };
}

/**
 * The area within `radius` degrees of a point, as polygons in base units that cover the map's
 * window. A circle that crosses the map's edge is drawn twice, once on each side; one that
 * contains a pole becomes a band closed along the top or bottom of the map.
 */
export function capPolygons(lat: number, lon: number, radius: number, steps = 72): Point[][] {
  const c = mapLon(lon);
  const ring: LatLon[] = [];
  for (let i = 0; i < steps; i++) {
    const q = destination(lat, lon, (i / steps) * 360, radius);
    ring.push({ lat: q.lat, lon: c + wrap180(q.lon - lon) });
  }
  let poly: Point[];
  const north = lat + radius > 90;
  const south = lat - radius < -90;
  if (north || south) {
    // Every meridian crosses the edge once: sort it by longitude and close it along the pole's side.
    // On the far meridian the edge sits at the point reached by going over the pole.
    const far = north ? 180 - lat - radius : -180 - lat + radius;
    const edge = ring.filter((q) => Math.abs(Math.abs(q.lon - c) - 180) > 1e-6).sort((a, b) => a.lon - b.lon);
    const cap = north ? 85 : -85;
    poly = [projectRaw(cap, c - 180), projectRaw(far, c - 180), ...edge.map((q) => projectRaw(q.lat, q.lon)), projectRaw(far, c + 180), projectRaw(cap, c + 180)];
  } else poly = ring.map((q) => projectRaw(q.lat, q.lon));
  let minX = Infinity;
  let maxX = -Infinity;
  for (const q of poly) {
    minX = Math.min(minX, q.x);
    maxX = Math.max(maxX, q.x);
  }
  const left = X0 + K * WEST;
  const right = left + TURN;
  const out = [poly];
  // What runs off one edge of the map comes back in on the other.
  if (minX < left) out.push(poly.map((q) => ({ x: q.x + TURN, y: q.y })));
  if (maxX > right) out.push(poly.map((q) => ({ x: q.x - TURN, y: q.y })));
  return out;
}

/** A circle of `r` pixels around each point, as one path. */
export function dotsPath(points: Point[], r: number): string {
  if (!points.length) return EMPTY;
  return points.map((p) => `M${f1(p.x - r)},${f1(p.y)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z `).join("");
}

/* ---------------------------------------------------------------- places */

export interface City {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  zone: string;
}

const c = (name: string, country: string, lat: number, lon: number, zone: string): City => ({
  id: `c-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
  name,
  country,
  lat,
  lon,
  zone,
});

/** 50 large cities, spread across every continent the station flies over. */
export const CITIES: City[] = [
  c("Tokyo", "Japan", 35.68, 139.69, "Asia/Tokyo"),
  c("Delhi", "India", 28.61, 77.21, "Asia/Kolkata"),
  c("Shanghai", "China", 31.23, 121.47, "Asia/Shanghai"),
  c("São Paulo", "Brazil", -23.55, -46.63, "America/Sao_Paulo"),
  c("Mexico City", "Mexico", 19.43, -99.13, "America/Mexico_City"),
  c("Cairo", "Egypt", 30.04, 31.24, "Africa/Cairo"),
  c("Mumbai", "India", 19.08, 72.88, "Asia/Kolkata"),
  c("Beijing", "China", 39.9, 116.41, "Asia/Shanghai"),
  c("Dhaka", "Bangladesh", 23.81, 90.41, "Asia/Dhaka"),
  c("Osaka", "Japan", 34.69, 135.5, "Asia/Tokyo"),
  c("New York", "United States", 40.71, -74.01, "America/New_York"),
  c("Karachi", "Pakistan", 24.86, 67.01, "Asia/Karachi"),
  c("Buenos Aires", "Argentina", -34.6, -58.38, "America/Argentina/Buenos_Aires"),
  c("Istanbul", "Turkey", 41.01, 28.98, "Europe/Istanbul"),
  c("Kolkata", "India", 22.57, 88.36, "Asia/Kolkata"),
  c("Manila", "Philippines", 14.6, 120.98, "Asia/Manila"),
  c("Lagos", "Nigeria", 6.52, 3.38, "Africa/Lagos"),
  c("Rio de Janeiro", "Brazil", -22.91, -43.17, "America/Sao_Paulo"),
  c("Kinshasa", "DR Congo", -4.44, 15.27, "Africa/Kinshasa"),
  c("Addis Ababa", "Ethiopia", 9.03, 38.74, "Africa/Addis_Ababa"),
  c("Los Angeles", "United States", 34.05, -118.24, "America/Los_Angeles"),
  c("Moscow", "Russia", 55.76, 37.62, "Europe/Moscow"),
  c("Lahore", "Pakistan", 31.55, 74.34, "Asia/Karachi"),
  c("Bengaluru", "India", 12.97, 77.59, "Asia/Kolkata"),
  c("Paris", "France", 48.86, 2.35, "Europe/Paris"),
  c("Bogotá", "Colombia", 4.71, -74.07, "America/Bogota"),
  c("Jakarta", "Indonesia", -6.21, 106.85, "Asia/Jakarta"),
  c("Lima", "Peru", -12.05, -77.04, "America/Lima"),
  c("Bangkok", "Thailand", 13.76, 100.5, "Asia/Bangkok"),
  c("Seoul", "South Korea", 37.57, 126.98, "Asia/Seoul"),
  c("London", "United Kingdom", 51.51, -0.13, "Europe/London"),
  c("Tehran", "Iran", 35.69, 51.39, "Asia/Tehran"),
  c("Chicago", "United States", 41.88, -87.63, "America/Chicago"),
  c("Chengdu", "China", 30.57, 104.07, "Asia/Shanghai"),
  c("Ho Chi Minh City", "Vietnam", 10.82, 106.63, "Asia/Ho_Chi_Minh"),
  c("Luanda", "Angola", -8.84, 13.23, "Africa/Luanda"),
  c("Kuala Lumpur", "Malaysia", 3.14, 101.69, "Asia/Kuala_Lumpur"),
  c("Hong Kong", "China", 22.32, 114.17, "Asia/Hong_Kong"),
  c("Riyadh", "Saudi Arabia", 24.71, 46.68, "Asia/Riyadh"),
  c("Baghdad", "Iraq", 33.31, 44.36, "Asia/Baghdad"),
  c("Santiago", "Chile", -33.45, -70.67, "America/Santiago"),
  c("Madrid", "Spain", 40.42, -3.7, "Europe/Madrid"),
  c("Toronto", "Canada", 43.65, -79.38, "America/Toronto"),
  c("Dar es Salaam", "Tanzania", -6.79, 39.21, "Africa/Dar_es_Salaam"),
  c("Johannesburg", "South Africa", -26.2, 28.05, "Africa/Johannesburg"),
  c("Singapore", "Singapore", 1.35, 103.82, "Asia/Singapore"),
  c("Nairobi", "Kenya", -1.29, 36.82, "Africa/Nairobi"),
  c("Sydney", "Australia", -33.87, 151.21, "Australia/Sydney"),
  c("Berlin", "Germany", 52.52, 13.4, "Europe/Berlin"),
  c("Houston", "United States", 29.76, -95.37, "America/Chicago"),
];

export const CITY_BY_ID = new Map(CITIES.map((x) => [x.id, x]));

export interface GroundStation {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
}

const g = (name: string, country: string, lat: number, lon: number): GroundStation => ({ id: `g-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`, name, country, lat, lon });

/** Tracking stations, named by place only. Polar sites see every orbit of a polar satellite. */
export const GROUND_STATIONS: GroundStation[] = [
  g("Svalbard", "Norway", 78.23, 15.41),
  g("Fairbanks", "United States", 64.86, -147.85),
  g("White Sands", "United States", 32.5, -106.61),
  g("Kauai", "United States", 22.13, -159.67),
  g("Guam", "United States", 13.44, 144.79),
  g("Alice Springs", "Australia", -23.76, 133.88),
  g("Mauritius", "Mauritius", -20.16, 57.5),
  g("Maspalomas", "Spain", 27.76, -15.63),
  g("Ascension Island", "Saint Helena", -7.95, -14.36),
  g("Kourou", "French Guiana", 5.16, -52.65),
  g("Punta Arenas", "Chile", -53.0, -70.85),
];

export const STATION_BY_ID = new Map(GROUND_STATIONS.map((x) => [x.id, x]));

/** Compass point for an azimuth in degrees. */
export function compass(az: number): string {
  const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  return names[Math.round((((az % 360) + 360) % 360) / 45) % 8];
}

export function fmtLat(lat: number): string {
  return `${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? "N" : "S"}`;
}

export function fmtLon(lon: number): string {
  const l = wrap180(lon);
  return `${Math.abs(l).toFixed(1)}° ${l >= 0 ? "E" : "W"}`;
}
