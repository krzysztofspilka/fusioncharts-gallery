/**
 * Geography for Earthquake Watch: the FusionMaps California map, its counties,
 * the fault zones the simulation draws events from, critical sites and stations.
 *
 * The California map is a Mercator projection in a 605 by 700 base space.
 * `project` turns latitude and longitude into that space; it was fitted to the
 * county outlines of the map definition and is accurate to about one base unit.
 */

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

function latOf(y: number): number {
  return unmerc((BY - y) / KY);
}

/** Kilometres per base unit at a given map height. Mercator is conformal, so it holds in every direction. */
export function kmPerUnit(y: number): number {
  return (111.32 * Math.cos(latOf(y) * RAD)) / KX;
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

export interface Zone {
  name: string;
  /** Relative share of background events. */
  weight: number;
  depth: [number, number];
  /** Spread around the trace, km. */
  spread: number;
  /** People who might report shaking, relative. */
  people: number;
  path: [lat: number, lon: number][];
}

/** Where background earthquakes happen. Real fault traces, simplified. */
export const ZONES: Zone[] = [
  { name: "San Andreas fault", weight: 1.6, depth: [3, 14], spread: 4, people: 1.4, path: [[40.25, -124.3], [39.0, -123.7], [38.3, -123.05], [37.75, -122.55], [37.25, -122.1], [36.85, -121.55]] },
  { name: "San Andreas creeping section", weight: 2.6, depth: [2, 12], spread: 3, people: 0.4, path: [[36.85, -121.55], [36.4, -121.0], [35.95, -120.5], [35.7, -120.28]] },
  { name: "San Andreas fault", weight: 1.4, depth: [4, 15], spread: 4, people: 1.2, path: [[35.7, -120.28], [35.1, -119.6], [34.82, -118.9], [34.55, -118.1], [34.3, -117.45], [34.0, -116.85], [33.7, -116.2], [33.35, -115.75]] },
  { name: "Hayward fault", weight: 1.6, depth: [3, 12], spread: 2.5, people: 3, path: [[38.05, -122.35], [37.87, -122.25], [37.6, -122.0], [37.45, -121.85]] },
  { name: "Calaveras fault", weight: 2, depth: [3, 12], spread: 2.5, people: 2.2, path: [[37.8, -121.95], [37.45, -121.75], [37.1, -121.5], [36.85, -121.4]] },
  { name: "San Jacinto fault", weight: 2.6, depth: [4, 16], spread: 4, people: 1, path: [[34.2, -117.45], [33.75, -116.95], [33.5, -116.55], [33.2, -116.15], [32.9, -115.8]] },
  { name: "Salton Trough", weight: 1.8, depth: [2, 10], spread: 6, people: 0.6, path: [[33.25, -115.62], [32.95, -115.5], [32.72, -115.38]] },
  { name: "Eastern shear zone", weight: 2, depth: [2, 10], spread: 6, people: 0.3, path: [[36.05, -117.85], [35.75, -117.6], [35.45, -117.4], [34.8, -116.7], [34.35, -116.45]] },
  { name: "Garlock fault", weight: 0.6, depth: [3, 12], spread: 3, people: 0.4, path: [[34.85, -118.85], [35.15, -118.2], [35.45, -117.4]] },
  { name: "Newport and Inglewood fault", weight: 0.8, depth: [4, 14], spread: 3, people: 3, path: [[34.02, -118.4], [33.8, -118.2], [33.6, -117.9]] },
  { name: "The Geysers", weight: 2.4, depth: [1, 4], spread: 5, people: 0.5, path: [[38.79, -122.78], [38.8, -122.74]] },
  { name: "Long Valley caldera", weight: 1.2, depth: [3, 9], spread: 8, people: 0.3, path: [[37.66, -118.95], [37.6, -118.8]] },
  { name: "Offshore Cape Mendocino", weight: 1.2, depth: [5, 25], spread: 6, people: 0.2, path: [[40.35, -124.42], [40.42, -124.1]] },
];

export type SiteType = "hospital" | "power" | "dam" | "bridge" | "rail";

export const SITE_TYPES: Record<SiteType, { label: string; trigger: number; median: number }> = {
  hospital: { label: "Hospital", trigger: 6, median: 8.2 },
  power: { label: "Power plant", trigger: 6, median: 8 },
  dam: { label: "Dam", trigger: 5, median: 8.6 },
  bridge: { label: "Bridge", trigger: 6, median: 7.8 },
  rail: { label: "Rail", trigger: 5, median: 7.4 },
};

export interface SiteDef {
  id: string;
  name: string;
  type: SiteType;
  lat: number;
  lon: number;
}

/** Fictional critical sites, placed where such sites would plausibly be. */
export const SITES: SiteDef[] = [
  { id: "harbor", name: "Harbor General Hospital", type: "hospital", lat: 37.805, lon: -122.27 },
  { id: "strait", name: "Strait Crossing Bridge", type: "bridge", lat: 38.06, lon: -122.23 },
  { id: "kettle", name: "Kettle Point Power Station", type: "power", lat: 38.03, lon: -121.87 },
  { id: "bayshore", name: "Bayshore Rail Hub", type: "rail", lat: 37.66, lon: -122.4 },
  { id: "mission", name: "Mission Ridge Hospital", type: "hospital", lat: 37.34, lon: -121.89 },
  { id: "alder", name: "Alder Creek Dam", type: "dam", lat: 37.42, lon: -121.7 },
  { id: "juniper", name: "Juniper Flats Dam", type: "dam", lat: 34.61, lon: -118.33 },
  { id: "canyon", name: "Canyon Pass Viaduct", type: "bridge", lat: 34.36, lon: -118.5 },
  { id: "crest", name: "Pacific Crest Medical Center", type: "hospital", lat: 34.06, lon: -118.29 },
  { id: "gateway", name: "Harbor Gateway Bridge", type: "bridge", lat: 33.76, lon: -118.23 },
  { id: "junction", name: "Junction Nine Rail Yard", type: "rail", lat: 34.07, lon: -117.32 },
  { id: "sunmesa", name: "Sun Mesa Hospital", type: "hospital", lat: 33.83, lon: -116.53 },
];

export interface StationDef {
  code: string;
  name: string;
  lat: number;
  lon: number;
}

/** Fictional seismic stations shown on the seismograph. */
export const STATIONS: StationDef[] = [
  { code: "BH1", name: "Bay hills", lat: 37.88, lon: -122.17 },
  { code: "CR4", name: "Coast ranges", lat: 36.45, lon: -121.05 },
  { code: "MJ2", name: "Mojave", lat: 34.75, lon: -117.6 },
  { code: "ST3", name: "Salton", lat: 33.3, lon: -115.95 },
];

export type ScenarioId = "hayward" | "andreas" | "inglewood";

export interface ScenarioDef {
  id: ScenarioId;
  label: string;
  fault: string;
  mag: number;
  depth: number;
  lat: number;
  lon: number;
  rupture: [lat: number, lon: number][];
  people: number;
}

export const SCENARIOS: Record<ScenarioId, ScenarioDef> = {
  hayward: {
    id: "hayward",
    label: "Hayward",
    fault: "Hayward fault",
    mag: 7.0,
    depth: 9,
    lat: 37.71,
    lon: -122.1,
    rupture: [[37.98, -122.33], [37.87, -122.25], [37.6, -122.0], [37.48, -121.87]],
    people: 3,
  },
  andreas: {
    id: "andreas",
    label: "San Andreas",
    fault: "San Andreas fault",
    mag: 7.4,
    depth: 11,
    lat: 34.5,
    lon: -118.0,
    rupture: [[34.8, -118.82], [34.55, -118.1], [34.3, -117.45]],
    people: 2,
  },
  inglewood: {
    id: "inglewood",
    label: "Inglewood",
    fault: "Newport and Inglewood fault",
    mag: 6.6,
    depth: 10,
    lat: 33.86,
    lon: -118.25,
    rupture: [[34.0, -118.38], [33.8, -118.2], [33.68, -118.02]],
    people: 3.4,
  },
};

export const SCENARIO_ORDER: ScenarioId[] = ["hayward", "andreas", "inglewood"];
