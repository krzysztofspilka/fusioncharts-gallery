/* Where the sun is, for the maps that draw day and night. */

import { RAD, wrap180 } from "@/lib/geo/projections";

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
