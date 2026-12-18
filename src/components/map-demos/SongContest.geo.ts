/**
 * Geography for the song contest map: the FusionMaps Europe map, a projection that puts a
 * latitude and longitude on it, and the part of the map the page shows.
 *
 * FusionMaps ships no projection with its map definitions. The Europe map (450 by 440 base
 * units) matches an azimuthal equidistant projection centred on 36° N 2° W followed by an affine
 * fit, the same fit the power grid example measured against headlands and ports (1 to 2 base
 * units, 10 to 20 km). Every marker on this map is placed with it.
 */
import { COUNTRIES } from "./SongContest.data";

export const MAP_ALIAS = "europe";
export const MAP_TYPE = "maps/europe";
export const BASE_W = 450;
export const BASE_H = 440;

const RAD = Math.PI / 180;
const SIN0 = Math.sin(36 * RAD);
const COS0 = Math.cos(36 * RAD);
const FIT = [644.792, -13.919, 104.026, 12.214, 651.705, 427.271] as const;

export interface Point {
  x: number;
  y: number;
}

/** Latitude and longitude to Europe map base units. */
function project(lat: number, lon: number): Point {
  const p = lat * RAD;
  const l = (lon + 2) * RAD;
  const c = Math.max(-1, Math.min(1, SIN0 * Math.sin(p) + COS0 * Math.cos(p) * Math.cos(l)));
  const a = Math.acos(c);
  const k = a < 1e-9 ? 1 : a / Math.sin(a);
  const u = k * Math.cos(p) * Math.sin(l);
  const v = -k * (COS0 * Math.sin(p) - SIN0 * Math.cos(p) * Math.cos(l));
  const [ta, tb, tc, td, te, tf] = FIT;
  return { x: ta * u + tb * v + tc, y: td * u + te * v + tf };
}

/** Marker positions in base units, one per country taking part. */
export const MARKER_XY: Point[] = COUNTRIES.map((c) => project(c.lat, c.lon));

/**
 * The rows of the map to show, in base units: Reykjavik to the bottom edge. The map keeps its
 * full width and its foot, so FusionMaps keeps every tooltip and its credit line inside the visible
 * area; only Lapland and the Arctic coast are cropped off the top.
 */
interface MapWindow {
  y0: number;
  h: number;
}

const WINDOW: MapWindow = { y0: 62, h: BASE_H - 62 };

export interface MapFit {
  /** Map scale: pixels per base unit. */
  k: number;
  /** Size of the visible box. */
  width: number;
  height: number;
  /** Offset of the full map inside the box; the top is negative because the north is cropped. */
  left: number;
  top: number;
}

/** Fits the map into a box of the given width, no taller than `maxH`. */
export function fitMap(width: number, maxH: number): MapFit {
  const k = Math.max(0.5, Math.floor(Math.min(width / BASE_W, maxH / WINDOW.h) * 100) / 100);
  const mapW = Math.round(BASE_W * k);
  return { k, width: mapW, height: Math.round(WINDOW.h * k), left: 0, top: Math.round(-WINDOW.y0 * k) };
}
