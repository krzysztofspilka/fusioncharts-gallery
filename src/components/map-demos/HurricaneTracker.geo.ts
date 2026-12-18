/**
 * Projections and places for the hurricane tracker.
 *
 * Every FusionMaps definition used here is a Mercator projection. Each one was fitted to known
 * state extents and is accurate to about one base unit: x = a + k * longitude and
 * y = b - k * mercator(latitude). `toMap` turns latitude and longitude into a map's base units,
 * which is all FusionMaps markers and the annotation group need.
 */

import { COAST, COUNTY_ROWS, LAND, type CountyRow } from "./HurricaneTracker.data";

export const RAD = Math.PI / 180;
const EARTH_KM = 6371;

export const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;
export const unmerc = (m: number) => (2 * Math.atan(Math.exp(m * RAD)) - Math.PI / 2) / RAD;

export type LatLon = [lat: number, lon: number];

export interface Projection {
  a: number;
  b: number;
  k: number;
}

export interface Pt {
  x: number;
  y: number;
}

export function toMap(p: Projection, lat: number, lon: number): Pt {
  return { x: p.a + p.k * lon, y: p.b - p.k * merc(lat) };
}

export function distKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compass bearing from one point to another, degrees clockwise from north. */
export function bearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin((lon2 - lon1) * RAD) * Math.cos(lat2 * RAD);
  const x = Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD) - Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos((lon2 - lon1) * RAD);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

/** A circle of `km` around a point, as latitude and longitude. */
export function ring(lat: number, lon: number, km: number, steps = 64): LatLon[] {
  const d = km / EARTH_KM;
  const la = lat * RAD;
  const lo = lon * RAD;
  const out: LatLon[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * 2 * Math.PI;
    const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(t));
    const lo2 = lo + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    out.push([la2 / RAD, lo2 / RAD]);
  }
  return out;
}

/** Ray casting in the Mercator plane, so it agrees with what the maps draw. */
export function inPolygon(lat: number, lon: number, poly: LatLon[]): boolean {
  const y = merc(lat);
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = merc(poly[i][0]);
    const yj = merc(poly[j][0]);
    const xi = poly[i][1];
    const xj = poly[j][1];
    if (yi > y !== yj > y && lon < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const LAND_BOXES = Object.values(LAND).map((poly) => {
  let s = 90;
  let n = -90;
  let w = 180;
  let e = -180;
  for (const [la, lo] of poly) {
    s = Math.min(s, la);
    n = Math.max(n, la);
    w = Math.min(w, lo);
    e = Math.max(e, lo);
  }
  return { poly, s, n, w, e };
});

/** True over US land (the southern and eastern states the storm can reach). */
export function onLand(lat: number, lon: number): boolean {
  for (const b of LAND_BOXES) {
    if (lat < b.s || lat > b.n || lon < b.w || lon > b.e) continue;
    if (inPolygon(lat, lon, b.poly)) return true;
  }
  return false;
}

export { COAST };

/* The US map, with its view stretched south to take in the north-west Caribbean. */

export const US_PROJ: Projection = { a: 1559.65, b: 715.485, k: 12.4529 };
/** The US map's own extent ends near 21.5° N. An invisible marker here moves the view south so the storm's start is on the map. */
export const US_ANCHORS: LatLon[] = [[17.2, -80.2]];

/* Drill-down states. */

export type StateCode = "FL" | "AL" | "MS" | "LA" | "GA";

interface County {
  id: string;
  name: string;
  lat: number;
  lon: number;
  people: number;
  /** Centroid, then the four extremes: where the strongest wind in the county is likely to be felt. */
  samples: LatLon[];
}

export interface StateDef {
  code: StateCode;
  name: string;
  alias: string;
  proj: Projection;
  /** Two corners of the drill-down view, so the sea off the coast stays in frame. */
  anchors: LatLon[];
  counties: County[];
  people: number;
}

const tidy = (name: string) => name.replace(/^St\.(?=\S)/, "St. ").replace(/^Mc(i|d)/, (m) => `Mc${m[2].toUpperCase()}`);

function counties(rows: CountyRow[]): County[] {
  return rows.map(([id, name, lat, lon, k, ex]) => ({
    id,
    name: tidy(name),
    lat,
    lon,
    people: k * 1000,
    samples: [[lat, lon], [ex[0], ex[1]], [ex[2], ex[3]], [ex[4], ex[5]], [ex[6], ex[7]]],
  }));
}

function state(code: StateCode, name: string, alias: keyof typeof COUNTY_ROWS, proj: Projection, anchors: LatLon[]): StateDef {
  const list = counties(COUNTY_ROWS[alias]);
  return { code, name, alias, proj, anchors, counties: list, people: list.reduce((s, c) => s + c.people, 0) };
}

export const STATES: Record<StateCode, StateDef> = {
  FL: state("FL", "Florida", "florida", { a: 7004.519, b: 2608.26, k: 79.7974 }, [[24.2, -88.2], [31.1, -79.8]]),
  AL: state("AL", "Alabama", "alabama", { a: 13361.855, b: 5652.418, k: 150.9686 }, [[29.45, -88.6], [35.05, -84.85]]),
  MS: state("MS", "Mississippi", "mississippi", { a: 13863.965, b: 5664.169, k: 151.1915 }, [[29.5, -91.7], [35.05, -88.05]]),
  LA: state("LA", "Louisiana", "louisiana", { a: 11547.72, b: 4297.652, k: 122.5317 }, [[28.4, -94.1], [33.05, -88.75]]),
  GA: state("GA", "Georgia", "georgia", { a: 10465.713, b: 4573.052, k: 122.1648 }, [[30.3, -85.65], [35.05, -80.6]]),
};

export const STATE_ORDER: StateCode[] = ["LA", "MS", "AL", "FL", "GA"];

export const isStateCode = (id: string): id is StateCode => id in STATES;

/** State names for tooltips on the US map, including states the storm never reaches. */
export const US_STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware",
  DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
  PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

/** Sea names, placed by latitude and longitude. */
export const SEA_LABELS: { text: string; lat: number; lon: number }[] = [
  { text: "Gulf of Mexico", lat: 25.6, lon: -91.2 },
  { text: "Caribbean Sea", lat: 18.4, lon: -84.6 },
  { text: "Atlantic Ocean", lat: 29.5, lon: -74.5 },
];
