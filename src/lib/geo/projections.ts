/*
 * Projections for the FusionMaps definitions the map demos draw on. FusionMaps ships no projection with its maps, so
 * each fit here was measured against the map's own coastlines; each comment gives how close it lands. Every function
 * gives exactly the numbers of the copies it replaced, so markers stay where they were.
 */

/** Degrees to radians. */
export const RAD = Math.PI / 180;

export interface Point {
  x: number;
  y: number;
}

/** An affine map from a projected plane to a map's base units: x = a u + b v + c, y = d u + e v + f. */
export type Affine = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

/** A point of a projected plane in a map's base units. */
export function affine(t: Affine, u: number, v: number): Point {
  const [a, b, c, d, e, f] = t;
  return { x: a * u + b * v + c, y: d * u + e * v + f };
}

/** The azimuthal equidistant projection centred on a point: latitude and longitude to [u, v] on the unit sphere. */
export function azimuthalEquidistant(lat0: number, lon0: number): (lat: number, lon: number) => [u: number, v: number] {
  const sin0 = Math.sin(lat0 * RAD);
  const cos0 = Math.cos(lat0 * RAD);
  return (lat, lon) => {
    const p = lat * RAD;
    const l = (lon - lon0) * RAD;
    const c = Math.max(-1, Math.min(1, sin0 * Math.sin(p) + cos0 * Math.cos(p) * Math.cos(l)));
    const a = Math.acos(c);
    const k = a < 1e-9 ? 1 : a / Math.sin(a);
    return [k * Math.cos(p) * Math.sin(l), -k * (cos0 * Math.sin(p) - sin0 * Math.cos(p) * Math.cos(l))];
  };
}

/** Mercator's y for a latitude in degrees, on the unit sphere: ln(tan(45° + latitude / 2)). */
export const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));

/** Mercator's y for a latitude, in degrees of the equator, so it shares a scale with longitude. */
export const mercatorDeg = (lat: number) => mercatorY(lat) / RAD;

/** The latitude for a Mercator y in degrees of the equator: the inverse of `mercatorDeg`. */
export const inverseMercatorDeg = (m: number) => (2 * Math.atan(Math.exp(m * RAD)) - Math.PI / 2) / RAD;

/** A longitude in degrees folded into -180 to 180. */
export const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/* The Europe map. */

/** The FusionMaps Europe map is an azimuthal equidistant projection centred on 36° N 2° W, before its affine fit. */
export const europeAeqd = azimuthalEquidistant(36, -2);

/**
 * The affine fit from `europeAeqd` to the Europe map's base units (450 by 440), measured against 160 coastline and
 * border points. The median error is about one base unit, or 9 km.
 */
export const EUROPE_FIT: Affine = [644.792, -13.919, 104.026, 12.214, 651.705, 427.271];

/** Latitude and longitude to the Europe map's base units. */
export function projectEurope(lat: number, lon: number): Point {
  const [u, v] = europeAeqd(lat, lon);
  return affine(EUROPE_FIT, u, v);
}

/*
 * The world map. FusionMaps `worldwithcountries` is a Miller cylindrical projection in a 2560 by 1120 base space. Two
 * demos fitted it on their own, so it has two fits that differ by a few base units. Each stays with its demos, so no
 * marker moves.
 */

/** The x of the prime meridian on the world map, in base units, in the Outbreak fit. */
const WORLD_X0 = 1007.1;
/** Base units per degree of longitude, in the Outbreak fit. */
const WORLD_X_PER_DEGREE = 5.889;
/** The y of the equator on the world map, in base units, in the Outbreak fit. */
const WORLD_Y0 = 726.8;
/**
 * Base units per unit of ln(tan(45° + 0.4 latitude)), Miller's y before its factor of 1.25. It is fitted apart from
 * `WORLD_X_PER_DEGREE`, so it is a little more than 1.25 times that scale in radians.
 */
const WORLD_Y_SCALE = 424.75;

/** Latitude and longitude to world map base units, in the fit Outbreak measured on coastlines: good to a few units. */
export function projectWorld(lat: number, lon: number): Point {
  return { x: WORLD_X0 + WORLD_X_PER_DEGREE * lon, y: WORLD_Y0 - WORLD_Y_SCALE * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD)) };
}

/**
 * The fit Follow the sun measured on 60 coastline extremes and small islands, good to about 2 base units, a third of a
 * degree. Its map runs from 170° W to 190° E, so Chukotka is drawn whole east of the date line.
 */
export const WORLD_360 = {
  /** Base units per degree, on both axes. */
  k: 5.904,
  /** The x of the prime meridian. */
  x0: 1003.63,
  /** The y of the equator. */
  y0: 725.79,
  /** The map's western edge, in degrees. */
  west: -170,
} as const;

/** Miller's y for a latitude, in degrees: 1.25 ln(tan(45° + 0.4 latitude)). */
export const millerDeg = (lat: number) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD;

/** A longitude folded into the world map's 360° window, 170° W to 190° E. */
export function world360Lon(lon: number): number {
  let l = lon;
  while (l < WORLD_360.west) l += 360;
  while (l >= WORLD_360.west + 360) l -= 360;
  return l;
}

/** Latitude and longitude to base units in the 360° fit, without folding the longitude: for shapes over the edge. */
export function projectWorld360Raw(lat: number, lon: number): Point {
  return { x: WORLD_360.x0 + WORLD_360.k * lon, y: WORLD_360.y0 - WORLD_360.k * millerDeg(Math.max(-85, Math.min(85, lat))) };
}

/** Latitude and longitude to base units in the 360° fit. */
export const projectWorld360 = (lat: number, lon: number): Point => projectWorld360Raw(lat, world360Lon(lon));

/** The longitude under a base-unit x in the 360° fit, -180 to 180. */
export const world360LonAt = (x: number) => wrap180((x - WORLD_360.x0) / WORLD_360.k);

/** The latitude under a base-unit y in the 360° fit. */
export function world360LatAt(y: number): number {
  const m = ((WORLD_360.y0 - y) / WORLD_360.k) * RAD;
  return (2.5 * Math.atan(Math.exp(0.8 * m)) - 0.625 * Math.PI) / RAD;
}

/* Distances. */

/** Mean radius of the Earth, km. */
export const EARTH_KM = 6371;

/** Great-circle distance in km, by the haversine formula. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}
