/**
 * Geography for the Earthquake Simulator: the FusionMaps California map, its counties, real fault traces, cities,
 * the plate boundary and the historic quakes the simulator can replay.
 *
 * The California map is a Mercator projection in a 605 by 700 base space. `project` turns latitude and longitude
 * into that space; it was fitted to the county outlines of the map definition and is accurate to about one base unit.
 * The fault, land and population data in EarthquakeWatch.data.ts are stored in the same units.
 */

import { FAULT_DATA, LAND_RINGS } from "@/components/dashboards/EarthquakeWatch.data";

export const MAP_ALIAS = "california";
export const MAP_TYPE = "maps/california";
const AX = 7052.702;
const KX = 56.6198;
const BY = 2618.237;
const KY = 56.3772;

const RAD = Math.PI / 180;
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;
const unmerc = (m: number) => (2 * Math.atan(Math.exp(m * RAD)) - Math.PI / 2) / RAD;

export interface Point {
  x: number;
  y: number;
}

export function project(lat: number, lon: number): Point {
  return { x: AX + KX * lon, y: BY - KY * merc(lat) };
}

export function unproject(p: Point): { lat: number; lon: number } {
  return { lat: unmerc((BY - p.y) / KY), lon: (p.x - AX) / KX };
}

/** Kilometres per base unit at a given map height. Mercator is conformal, so it holds in every direction. */
export function kmPerUnit(y: number): number {
  return (111.32 * Math.cos(unmerc((BY - y) / KY) * RAD)) / KX;
}

export function distanceKm(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y) * kmPerUnit((a.y + b.y) / 2);
}

/** Counties of the map with the centroid of their largest outline, in base units. */
export const COUNTIES: [id: string, name: string, x: number, y: number][] = [
  ["001", "Alameda", 151.1, 324.8],
  ["003", "Alpine", 268.7, 255.6],
  ["005", "Amador", 221.4, 267.3],
  ["007", "Butte", 168.1, 178.6],
  ["009", "Calaveras", 227.2, 284.6],
  ["011", "Colusa", 131.6, 214.3],
  ["013", "Contra Costa", 149.7, 305],
  ["015", "Del Norte", 37.3, 23.8],
  ["017", "El Dorado", 229, 242.8],
  ["019", "Fresno", 277.6, 387.5],
  ["021", "Glenn", 122.8, 182.8],
  ["023", "Humboldt", 38.3, 101.3],
  ["025", "Imperial", 520.4, 643.1],
  ["027", "Inyo", 403.4, 404.2],
  ["029", "Kern", 330.6, 485.7],
  ["031", "Kings", 268.9, 435],
  ["033", "Lake", 101.9, 219.4],
  ["035", "Lassen", 224.9, 104.1],
  ["037", "Los Angeles", 359.4, 553.7],
  ["039", "Madera", 272.2, 354.4],
  ["041", "Marin", 104.3, 293.6],
  ["043", "Mariposa", 263.5, 328.9],
  ["045", "Mendocino", 65.8, 194.1],
  ["047", "Merced", 217.3, 356.9],
  ["049", "Modoc", 217.6, 35.7],
  ["051", "Mono", 320.2, 302.7],
  ["053", "Monterey", 187.8, 424.9],
  ["055", "Napa", 125.5, 262.3],
  ["057", "Nevada", 214.7, 204.8],
  ["059", "Orange", 385.2, 598],
  ["061", "Placer", 219.1, 221.7],
  ["063", "Plumas", 210.9, 153],
  ["065", "Riverside", 485.8, 595.2],
  ["067", "Sacramento", 182.8, 266.2],
  ["069", "San Benito", 197.9, 398.1],
  ["071", "San Bernardino", 474.4, 519.7],
  ["073", "San Diego", 442.6, 643.9],
  ["075", "San Francisco", 119.7, 316.8],
  ["077", "San Joaquin", 186.4, 304.1],
  ["079", "San Luis Obispo", 236.1, 483],
  ["081", "San Mateo", 126.3, 340],
  ["083", "Santa Barbara", 256.7, 528.6],
  ["085", "Santa Clara", 162.2, 353.9],
  ["087", "Santa Cruz", 144.9, 365.9],
  ["089", "Shasta", 142.6, 97.5],
  ["091", "Sierra", 229.2, 184.1],
  ["093", "Siskiyou", 114.3, 35.8],
  ["095", "Solano", 148.9, 278.9],
  ["097", "Sonoma", 94.2, 260.7],
  ["099", "Stanislaus", 201.9, 330.9],
  ["101", "Sutter", 163.2, 224.3],
  ["103", "Tehama", 132, 144.1],
  ["105", "Trinity", 81.2, 105.9],
  ["107", "Tulare", 325.8, 424.5],
  ["109", "Tuolumne", 260.9, 297.2],
  ["111", "Ventura", 310.8, 545.7],
  ["113", "Yolo", 150, 248.7],
  ["115", "Yuba", 181.7, 207],
];

export function countyAt(p: Point): string {
  let best = COUNTIES[0];
  let d = Infinity;
  for (const c of COUNTIES) {
    const dd = (c[2] - p.x) ** 2 + (c[3] - p.y) ** 2;
    if (dd < d) {
      d = dd;
      best = c;
    }
  }
  return best[1];
}

/** Decodes a Google encoded polyline stored at 0.1 base unit. */
function decodeLine(s: string): Point[] {
  const out: Point[] = [];
  let i = 0;
  let x = 0;
  let y = 0;
  const next = () => {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = s.charCodeAt(i++) - 63;
      result |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (i < s.length) {
    x += next();
    y += next();
    out.push({ x: x / 10, y: y / 10 });
  }
  return out;
}

export interface Fault {
  index: number;
  /** USGS Quaternary fault number. */
  id: number;
  name: string;
  label: string;
  lines: Point[][];
  /** Where the label sits: the middle of the fault's longest line, with the line's angle in degrees. */
  anchor: Point & { angle: number };
}

const lineLength = (l: Point[]) => l.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - l[i].x, p.y - l[i].y), 0);

function anchorOf(lines: Point[][]): Point & { angle: number } {
  const line = lines.reduce((a, b) => (lineLength(b) > lineLength(a) ? b : a));
  let left = lineLength(line) / 2;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg || i === line.length - 1) {
      const f = seg ? left / seg : 0;
      let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle };
    }
    left -= seg;
  }
  return { ...line[0], angle: 0 };
}

export const FAULTS: Fault[] = FAULT_DATA.map((f, index) => {
  const lines = f.lines.map(decodeLine);
  return { index, id: f.id, name: f.name, label: f.label, lines, anchor: anchorOf(lines) };
});

export const LAND: Point[][] = LAND_RINGS.map(decodeLine);

/** Nearest point on a polyline, with the segment it lies on. */
function nearestOnLine(p: Point, line: Point[]): { point: Point; d: number; seg: number } {
  let best = { point: line[0], d: Math.hypot(p.x - line[0].x, p.y - line[0].y), seg: 0 };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const q = { x: a.x + t * dx, y: a.y + t * dy };
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d < best.d) best = { point: q, d, seg: i - 1 };
  }
  return best;
}

export interface FaultHit {
  fault: Fault;
  line: Point[];
  point: Point;
  /** Index of the segment of `line` that `point` lies on. */
  seg: number;
  km: number;
}

/** The mapped fault nearest to `p`, within `maxKm`, or null. */
export function nearestFault(p: Point, maxKm: number): FaultHit | null {
  let best: FaultHit | null = null;
  const k = kmPerUnit(p.y);
  for (const fault of FAULTS) {
    for (const line of fault.lines) {
      const hit = nearestOnLine(p, line);
      const km = hit.d * k;
      if (km <= maxKm && (!best || km < best.km)) best = { fault, line, point: hit.point, seg: hit.seg, km };
    }
  }
  return best;
}

/** Shortest distance from `p` to a polyline, in base units. */
export function toPolyline(p: Point, line: Point[]): number {
  return nearestOnLine(p, line).d;
}

/* Cities. */

export interface City extends Point {
  name: string;
  /** 2020 Census population. */
  pop: number;
  /** 1 shows at every size, 2 from tablet width, 3 on wide maps only. */
  rank: 1 | 2 | 3;
  /** Which side of the dot the label goes. */
  side: "left" | "right";
}

/**
 * Major cities with their 2020 Census population, US Census Bureau (decennial count, public domain), matched with the
 * California Department of Finance tabulation of the same count. Positions are the Census Gazetteer points, except
 * the four largest cities, which sit at their city halls: the Gazetteer points there fall in the ocean or the suburbs.
 */
const CITY_DEFS: [name: string, pop: number, lat: number, lon: number, rank: 1 | 2 | 3, side: "left" | "right"][] = [
  ["Los Angeles", 3898747, 34.0537, -118.2427, 1, "left"],
  ["San Diego", 1386932, 32.7157, -117.1611, 1, "left"],
  ["San Jose", 1013240, 37.3377, -121.8863, 1, "right"],
  ["San Francisco", 873965, 37.7793, -122.4193, 1, "left"],
  ["Fresno", 542107, 36.782684, -119.793359, 1, "right"],
  ["Sacramento", 524943, 38.567694, -121.468161, 1, "right"],
  ["Long Beach", 466742, 33.780791, -118.16818, 3, "right"],
  ["Oakland", 440646, 37.769846, -122.22569, 3, "right"],
  ["Bakersfield", 403455, 35.353593, -119.036921, 2, "right"],
  ["Riverside", 314998, 33.938143, -117.393168, 2, "right"],
  ["Santa Rosa", 178127, 38.445824, -122.706181, 3, "left"],
  ["Salinas", 163542, 36.690217, -121.633793, 3, "right"],
  ["Redding", 93611, 40.567432, -122.364827, 2, "right"],
  ["Santa Barbara", 88665, 34.400601, -119.712955, 2, "left"],
  ["Napa", 79246, 38.297872, -122.300741, 3, "right"],
  ["Palm Springs", 44575, 33.803361, -116.53828, 2, "right"],
  ["El Centro", 44322, 32.786351, -115.560206, 3, "right"],
  ["Ridgecrest", 27959, 35.628542, -117.663992, 3, "right"],
  ["Eureka", 26512, 40.793401, -124.155246, 2, "right"],
];

export const CITIES: City[] = CITY_DEFS.map(([name, pop, lat, lon, rank, side]) => ({ name, pop, rank, side, ...project(lat, lon) }));

/* The plate boundary. */

/**
 * The Pacific plate moves north-west past the North American plate at about 5 cm a year: 46 mm a year in the USGS
 * summary, 49.4 ± 0.3 mm a year towards N38°W from GPS in DeMets, Gordon and Argus (2010), Geophys. J. Int. 181.
 * Arrow positions are in base units, either side of the San Andreas fault.
 */
export const PLATE = {
  /** Direction of the Pacific plate's motion, degrees clockwise from north. */
  azimuth: -38,
  pacific: project(35.0, -122.9),
  northAmerica: project(36.75, -118.0),
  triple: project(40.37, -124.6),
};

/* Seismograph stations, for the Live view. */

export interface StationDef {
  code: string;
  name: string;
  lat: number;
  lon: number;
}

/** Fictional seismic stations shown on the seismograph, near the replay day's activity. */
export const STATIONS: StationDef[] = [
  { code: "JL1", name: "Julian hills", lat: 33.12, lon: -116.66 },
  { code: "PS2", name: "Palm Springs", lat: 33.83, lon: -116.55 },
  { code: "LA3", name: "Los Angeles", lat: 34.05, lon: -118.25 },
  { code: "BA4", name: "Bay Area", lat: 37.87, lon: -122.26 },
];

/* Historic quakes for the simulator. */

export type PresetId = "sf1906" | "tejon1857" | "loma1989" | "northridge1994" | "ridgecrest2019" | "napa2014";

export interface Preset {
  id: PresetId;
  label: string;
  year: number;
  mag: number;
  lat: number;
  lon: number;
  depth: number;
  /** The fault as USGS names it. */
  fault: string;
  /** Which way the rupture ran from the epicentre: both ways, or mostly to the south-east. */
  direction: "both" | "southeast";
}

/**
 * Moment magnitude, epicentre and depth from the USGS ComCat event pages, each checked against a second source:
 * the Berkeley Seismological Laboratory for 1906 and 1989, Hauksson, Jones and Hutton (1995) for 1994, SCEDC for
 * 2019 and 1857, and Brocher and others (2015) for 2014. The 1857 epicentre is uncertain: USGS places it near
 * Parkfield, where the foreshocks were felt, and its depth is unknown, so 10 km is assumed.
 */
export const PRESETS: Preset[] = [
  { id: "sf1906", label: "San Francisco", year: 1906, mag: 7.9, lat: 37.75, lon: -122.55, depth: 11.7, fault: "San Andreas fault", direction: "both" },
  { id: "tejon1857", label: "Fort Tejon", year: 1857, mag: 7.9, lat: 35.72, lon: -120.32, depth: 10, fault: "San Andreas fault", direction: "southeast" },
  { id: "loma1989", label: "Loma Prieta", year: 1989, mag: 6.9, lat: 37.036, lon: -121.88, depth: 17.2, fault: "San Andreas fault zone", direction: "both" },
  { id: "northridge1994", label: "Northridge", year: 1994, mag: 6.7, lat: 34.213, lon: -118.537, depth: 18.2, fault: "Northridge blind thrust", direction: "both" },
  { id: "ridgecrest2019", label: "Ridgecrest", year: 2019, mag: 7.1, lat: 35.77, lon: -117.599, depth: 8, fault: "Ridgecrest fault zone", direction: "both" },
  { id: "napa2014", label: "South Napa", year: 2014, mag: 6.0, lat: 38.215, lon: -122.312, depth: 11.1, fault: "West Napa fault", direction: "both" },
];
