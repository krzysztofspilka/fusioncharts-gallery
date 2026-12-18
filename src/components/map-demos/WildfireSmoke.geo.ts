/**
 * Geography for the wildfire example: the US map and the state maps it drills into, their
 * projections, the counties the air-quality model follows, and the points wind is reported at.
 *
 * FusionMaps ships no projection. Every map here is Mercator in its own base units, fitted to the
 * map's outlines (see `WildfireSmoke.data.ts`): `toMap` turns latitude and longitude into the units
 * that markers and the annotation group use.
 */

import { STATE_MAPS, US_MAP, type CountyRow } from "./WildfireSmoke.data";

export const RAD = Math.PI / 180;
const EARTH_KM = 6371;

const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;

export type LatLon = [lat: number, lon: number];

export interface Proj {
  a: number;
  b: number;
  kx: number;
  ky: number;
  /** Base width and height of the map definition. */
  w: number;
  h: number;
}

export interface Pt {
  x: number;
  y: number;
}

export function toMap(p: Proj, lat: number, lon: number): Pt {
  return { x: p.a + p.kx * lon, y: p.b - p.ky * merc(lat) };
}

export const US_ALIAS = "usa";
export const US_PROJ: Proj = { a: US_MAP.a, b: US_MAP.b, kx: US_MAP.k, ky: US_MAP.k, w: US_MAP.w, h: US_MAP.h };

export function distKm(a: LatLon, b: LatLon): number {
  const dLat = (b[0] - a[0]) * RAD;
  const dLon = (b[1] - a[1]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Moves a point `km` along a compass bearing. Flat-earth step: fine for the few kilometres a tick moves. */
export function move(p: LatLon, bearing: number, km: number): LatLon {
  const north = km * Math.cos(bearing * RAD);
  const east = km * Math.sin(bearing * RAD);
  return [p[0] + north / 111.2, p[1] + east / (111.2 * Math.cos(p[0] * RAD))];
}

const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

/** "east", "south-east" and so on, for a bearing in degrees. */
export function compass(bearing: number): string {
  return COMPASS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];
}

/* States ------------------------------------------------------------------------------------------- */

export type DetailCode = keyof typeof STATE_MAPS;
export const isDetail = (code: string): code is DetailCode => code in STATE_MAPS;

export interface StateInfo {
  code: string;
  name: string;
  /** FusionMaps alias of the state's county map. */
  alias: string;
  /** People, thousands. */
  people: number;
  /** Centre and box from the US map: lat, lon, then south, west, north, east. Alaska and Hawaii are insets. */
  geo: [number, number, number, number, number, number];
}

type StateRow = [name: string, people: number, geo: StateInfo["geo"]];

const STATE_ROWS: Record<string, StateRow> = {
  AL: ["Alabama", 5157, [32.81, -86.86, 30.18, -88.58, 35.03, -84.97]],
  AK: ["Alaska", 740, [28.02, -117.36, 21.42, -124.79, 32.28, -110.94]],
  AZ: ["Arizona", 7583, [34.34, -111.7, 31.32, -114.85, 37.03, -109.06]],
  AR: ["Arkansas", 3089, [34.94, -92.43, 33.07, -94.55, 36.51, -89.6]],
  CA: ["California", 39431, [37.33, -119.67, 32.52, -124.3, 42.05, -114.15]],
  CO: ["Colorado", 5957, [39.02, -105.51, 37.0, -109.05, 41.03, -101.93]],
  CT: ["Connecticut", 3675, [41.58, -72.74, 40.88, -73.62, 42.13, -71.79]],
  DE: ["Delaware", 1051, [39.02, -75.43, 38.35, -75.81, 39.85, -74.97]],
  DC: ["District of Columbia", 702, [38.59, -77.01, 38.46, -77.29, 38.75, -76.8]],
  FL: ["Florida", 23372, [28.7, -82.54, 25.09, -87.57, 31.04, -79.99]],
  GA: ["Georgia", 11180, [32.68, -83.47, 30.36, -85.62, 35.03, -80.93]],
  HI: ["Hawaii", 1446, [24.59, -104.85, 23.71, -111.3, 28.0, -103.87]],
  ID: ["Idaho", 2002, [44.47, -114.72, 42.01, -117.26, 48.99, -111.07]],
  IL: ["Illinois", 12710, [40.1, -89.19, 36.96, -91.52, 42.56, -87.48]],
  IN: ["Indiana", 6924, [39.93, -86.26, 37.75, -88.1, 41.81, -84.73]],
  IA: ["Iowa", 3241, [42.09, -93.5, 40.32, -96.65, 43.5, -90.15]],
  KS: ["Kansas", 2970, [38.5, -98.36, 36.99, -102.03, 40.03, -94.6]],
  KY: ["Kentucky", 4588, [37.5, -85.32, 36.5, -89.52, 39.12, -82.08]],
  LA: ["Louisiana", 4598, [31.06, -92.0, 29.0, -94.08, 33.07, -89.03]],
  ME: ["Maine", 1405, [45.34, -69.22, 43.03, -71.11, 47.41, -67.01]],
  MD: ["Maryland", 6263, [38.97, -76.66, 37.2, -79.51, 39.74, -75.06]],
  MA: ["Massachusetts", 7137, [42.21, -71.65, 41.27, -73.52, 43.17, -69.75]],
  MI: ["Michigan", 10140, [44.4, -85.45, 41.67, -90.21, 47.51, -82.37]],
  MN: ["Minnesota", 5793, [46.35, -94.28, 43.48, -97.23, 49.31, -88.5]],
  MS: ["Mississippi", 2943, [32.8, -89.65, 30.16, -91.52, 35.03, -88.06]],
  MO: ["Missouri", 6245, [38.4, -92.5, 35.96, -95.76, 40.68, -89.17]],
  MT: ["Montana", 1137, [47.03, -109.67, 44.38, -116.11, 48.93, -104.05]],
  NE: ["Nebraska", 2005, [41.53, -99.82, 39.98, -104.03, 43.04, -95.27]],
  NV: ["Nevada", 3267, [39.42, -116.7, 35.11, -120.07, 42.02, -114.06]],
  NH: ["New Hampshire", 1409, [43.68, -71.55, 42.63, -72.54, 45.31, -70.67]],
  NJ: ["New Jersey", 9500, [40.17, -74.63, 38.97, -75.45, 41.28, -73.88]],
  NM: ["New Mexico", 2130, [34.45, -106.15, 31.28, -109.1, 37.0, -103.09]],
  NY: ["New York", 19867, [42.95, -75.45, 40.53, -79.79, 45.06, -71.97]],
  NC: ["North Carolina", 11046, [35.55, -79.31, 33.84, -84.29, 36.63, -75.62]],
  ND: ["North Dakota", 797, [47.43, -100.45, 45.91, -104.05, 48.93, -96.51]],
  OH: ["Ohio", 11883, [40.28, -82.79, 38.35, -84.83, 41.92, -80.54]],
  OK: ["Oklahoma", 4095, [35.6, -97.54, 33.64, -103.09, 37.0, -94.37]],
  OR: ["Oregon", 4273, [43.95, -120.57, 41.92, -124.51, 46.25, -116.54]],
  PA: ["Pennsylvania", 13079, [40.87, -77.81, 39.65, -80.59, 42.24, -74.68]],
  RI: ["Rhode Island", 1112, [41.62, -71.56, 41.22, -71.89, 41.99, -71.1]],
  SC: ["South Carolina", 5479, [33.89, -80.9, 31.98, -83.33, 35.22, -78.53]],
  SD: ["South Dakota", 925, [44.43, -100.2, 42.58, -104.03, 45.93, -96.38]],
  TN: ["Tennessee", 7227, [35.85, -86.26, 35.03, -90.2, 36.63, -81.57]],
  TX: ["Texas", 31291, [31.55, -99.36, 25.86, -106.63, 36.48, -93.52]],
  UT: ["Utah", 3504, [39.35, -111.71, 36.99, -114.1, 42.01, -109.05]],
  VT: ["Vermont", 648, [44.1, -72.64, 42.61, -73.47, 45.09, -71.45]],
  VA: ["Virginia", 8812, [37.53, -78.77, 36.52, -83.45, 39.35, -75.87]],
  WA: ["Washington", 7958, [47.39, -120.41, 45.52, -124.78, 49.05, -116.95]],
  WV: ["West Virginia", 1770, [38.61, -80.62, 37.17, -82.62, 40.56, -77.62]],
  WI: ["Wisconsin", 5960, [44.67, -90.03, 42.48, -92.88, 46.89, -87.04]],
  WY: ["Wyoming", 587, [43.02, -107.56, 40.93, -111.05, 45.01, -104.03]],
};

export const STATES: Record<string, StateInfo> = Object.fromEntries(
  Object.entries(STATE_ROWS).map(([code, [name, people, geo]]) => [code, { code, name, alias: name.toLowerCase().replace(/[^a-z]/g, ""), people, geo }]),
);

/** States in alphabetical order, for the state picker. */
export const STATE_LIST: StateInfo[] = Object.values(STATES).sort((a, b) => a.name.localeCompare(b.name));

/** Projection of a state's county map, when the example knows it. */
export function stateProj(code: string): Proj | null {
  if (!isDetail(code)) return null;
  const m = STATE_MAPS[code];
  return { a: m.a, b: m.b, kx: m.kx, ky: m.ky, w: m.w, h: m.h };
}

/* Counties ------------------------------------------------------------------------------------------- */

export interface County {
  /** Index into `COUNTIES`. */
  i: number;
  /** State code plus county id, for example "CA067". */
  key: string;
  state: DetailCode;
  /** Entity id on the state map. */
  id: string;
  name: string;
  people: number;
  centroid: LatLon;
  /** Where the air is sampled, with weights: the main town first when the county is much larger than it. */
  samples: { at: LatLon; w: number }[];
}

function county(state: DetailCode, row: CountyRow, i: number): County {
  const [id, name, lat, lon, k, tLat, tLon] = row;
  const centroid: LatLon = [lat, lon];
  const samples = tLat !== undefined && tLon !== undefined ? [{ at: [tLat, tLon] as LatLon, w: 0.7 }, { at: centroid, w: 0.3 }] : [{ at: centroid, w: 1 }];
  return { i, key: `${state}${id}`, state, id, name, people: Math.round(k * 1000), centroid, samples };
}

export const COUNTIES: County[] = [];
export const COUNTIES_BY_STATE = {} as Record<DetailCode, County[]>;
for (const code of Object.keys(STATE_MAPS) as DetailCode[]) {
  COUNTIES_BY_STATE[code] = STATE_MAPS[code].rows.map((row) => {
    const c = county(code, row, COUNTIES.length);
    COUNTIES.push(c);
    return c;
  });
}
export const COUNTY_BY_KEY: Record<string, County> = Object.fromEntries(COUNTIES.map((c) => [c.key, c]));

/** "Sacramento County", "Carson City", "Doña Ana County". */
export function countyName(name: string, state?: string): string {
  const full = /city$/i.test(name) ? name : `${name} County`;
  return state ? `${full}, ${state}` : full;
}

/* Wind points ------------------------------------------------------------------------------------- */

/** National view: one point near the middle of each state, leaving out the small north-eastern ones. */
const SMALL = new Set(["AK", "HI", "DC", "RI", "DE", "CT", "NJ", "MA", "NH", "VT", "MD"]);
export const US_WIND_POINTS: { id: string; at: LatLon }[] = Object.values(STATES)
  .filter((s) => !SMALL.has(s.code))
  .map((s) => ({ id: s.code, at: [s.geo[0], s.geo[1]] as LatLon }));

/** A state view: a grid over the state, kept to points that sit near a county, so none fall outside it. */
export function stateWindPoints(code: string): { id: string; at: LatLon }[] {
  const s = STATES[code];
  if (!s || code === "AK" || code === "HI") return [];
  if (!isDetail(code)) return [{ id: `${code}0`, at: [s.geo[0], s.geo[1]] }];
  const [, , south, west, north, east] = s.geo;
  const span = Math.max(north - south, (east - west) * Math.cos(((north + south) / 2) * RAD));
  const step = span / 4.2;
  const lonStep = step / Math.cos(((north + south) / 2) * RAD);
  const list = COUNTIES_BY_STATE[code];
  const out: { id: string; at: LatLon }[] = [];
  for (let lat = south + step / 2; lat < north; lat += step) {
    for (let lon = west + lonStep / 2; lon < east; lon += lonStep) {
      let best = Infinity;
      for (const c of list) best = Math.min(best, distKm([lat, lon], c.centroid));
      if (best < step * 111 * 0.42) out.push({ id: `${code}${out.length}`, at: [lat, lon] });
    }
  }
  return out;
}
