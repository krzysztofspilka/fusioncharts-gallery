/**
 * The storm model for the hurricane tracker: a fictional hurricane, Mara, and the advisories
 * issued on it every six hours. Pure and deterministic, no React.
 *
 * Time is hours since the first advisory. The best track is what really happened; each
 * advisory's forecast blends it with an eastward path the early forecasts believed in, so the
 * cone swings west from one advisory to the next while Mara strengthens.
 */

import { bearing, COAST, distKm, inPolygon, merc, onLand, RAD, STATE_ORDER, STATES, unmerc, type LatLon, type StateCode } from "./HurricaneTracker.geo";

export const STORM = "Mara";
const STEP_H = 6;
export const ADVISORIES = 21;
const LAST_H = (ADVISORIES - 1) * STEP_H;
/** The replay holds on the last advisory this long before it starts again. */
export const END_H = LAST_H + 9;

const KT_MPH = 1.15078;
export const mph = (kt: number) => Math.round((kt * KT_MPH) / 5) * 5;
/* Clock ------------------------------------------------------------------------------------------ */

const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const START_HOUR = 10;

function hourText(hour: number, minute = 0): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? "am" : "pm";
  return minute ? `${h12}:${String(minute).padStart(2, "0")} ${ampm}` : `${h12} ${ampm}`;
}

/** "Sun 4 pm" for an hour mark, "Sun 4:20 pm" in between. Central daylight time. */
export function clockText(h: number, exact = false): string {
  const total = Math.round((START_HOUR + h) * 60);
  const day = Math.floor(total / 1440);
  const minute = total - day * 1440;
  const hh = Math.floor(minute / 60);
  const mm = exact ? 0 : minute % 60;
  return `${DAYS[((day % 7) + 7) % 7]} ${hourText(hh, mm - (mm % 10))}`;
}

export const advisoryHour = (n: number) => (n - 1) * STEP_H;
export const advisoryAt = (h: number) => Math.max(1, Math.min(ADVISORIES, Math.floor(h / STEP_H + 1e-6) + 1));

/* Strength --------------------------------------------------------------------------------------- */

export type Letter = "D" | "S" | "H" | "M";

export function letterOf(kt: number): Letter {
  if (kt >= 96) return "M";
  if (kt >= 64) return "H";
  if (kt >= 34) return "S";
  return "D";
}

const LETTER_NAME: Record<Letter, string> = {
  D: "Tropical depression",
  S: "Tropical storm",
  H: "Hurricane",
  M: "Major hurricane",
};

/** Saffir-Simpson category, 0 below hurricane strength. */
export function categoryOf(kt: number): number {
  if (kt >= 137) return 5;
  if (kt >= 113) return 4;
  if (kt >= 96) return 3;
  if (kt >= 83) return 2;
  if (kt >= 64) return 1;
  return 0;
}

export function strengthText(kt: number): string {
  const cat = categoryOf(kt);
  return cat ? `Category ${cat} hurricane` : LETTER_NAME[letterOf(kt)];
}

const pressureOf = (kt: number) => Math.round(1013 - 0.00435 * kt * kt);

/** Radius of maximum winds, then the radius out to which winds reach `threshold` knots. */
const rmw = (kt: number) => Math.max(28, Math.min(75, 95 - 0.6 * kt));

export function radiusKm(kt: number, threshold: number): number {
  if (kt < threshold) return 0;
  return rmw(kt) * (kt / threshold) ** (1 / 0.7);
}

function windAt(kt: number, km: number): number {
  const r = rmw(kt);
  return km <= r ? kt : kt * (r / km) ** 0.7;
}

/* Tracks ----------------------------------------------------------------------------------------- */

/** Best track: hour, latitude, longitude, maximum sustained wind in knots before landfall. */
const BEST: [number, number, number, number][] = [
  [-12, 17.75, -78.9, 25],
  [-6, 18.05, -79.55, 28],
  [0, 18.4, -80.2, 30],
  [6, 18.7, -80.95, 35],
  [12, 19.0, -81.7, 40],
  [18, 19.3, -82.5, 45],
  [24, 19.7, -83.3, 50],
  [30, 20.2, -84.0, 55],
  [36, 20.8, -84.6, 60],
  [42, 21.6, -85.2, 75],
  [48, 22.5, -85.8, 90],
  [54, 23.5, -86.4, 105],
  [60, 24.6, -86.9, 115],
  [66, 25.7, -87.3, 120],
  [72, 26.8, -87.6, 125],
  [78, 27.8, -87.8, 120],
  [84, 28.8, -88.02, 115],
  [90, 29.75, -88.16, 110],
  [96, 30.68, -88.24, 110],
  [102, 31.55, -88.08, 110],
  [108, 32.45, -87.65, 110],
  [114, 33.35, -87.15, 110],
  [120, 34.2, -86.45, 110],
  [126, 35.0, -85.6, 110],
  [132, 35.8, -84.6, 110],
  [138, 36.6, -83.4, 110],
  [144, 37.3, -82.1, 110],
  [150, 38.0, -80.7, 110],
  [156, 38.7, -79.2, 110],
  [162, 39.4, -77.6, 110],
  [168, 40.1, -75.9, 110],
  [174, 40.8, -74.1, 110],
  [180, 41.5, -72.3, 110],
];

/** Where the early forecasts sent Mara: north into Florida's Big Bend, then across Georgia. */
const EAST: [number, number, number][] = [
  [36, 20.8, -84.6],
  [42, 21.8, -84.9],
  [48, 22.9, -85.0],
  [54, 24.1, -85.0],
  [60, 25.3, -85.1],
  [66, 26.5, -85.0],
  [72, 27.6, -84.85],
  [78, 28.6, -84.55],
  [84, 29.45, -84.2],
  [90, 30.2, -83.8],
  [96, 31.15, -83.0],
  [102, 32.05, -82.4],
  [108, 32.95, -81.7],
  [114, 33.85, -80.9],
  [120, 34.75, -80.0],
  [126, 35.6, -79.0],
  [132, 36.45, -77.9],
  [138, 37.3, -76.7],
  [144, 38.1, -75.4],
  [150, 38.8, -74.0],
  [156, 39.5, -72.5],
  [162, 40.2, -70.9],
  [168, 40.9, -69.2],
  [174, 41.6, -67.4],
  [180, 42.3, -65.5],
];

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function along(rows: number[][], h: number): LatLon {
  const first = rows[0][0];
  const last = rows[rows.length - 1][0];
  const t = Math.max(first, Math.min(last, h));
  let i = Math.min(rows.length - 2, Math.floor((t - first) / STEP_H));
  if (i < 0) i = 0;
  const f = (t - rows[i][0]) / STEP_H;
  const a = rows[Math.max(0, i - 1)];
  const b = rows[i];
  const c = rows[i + 1];
  const d = rows[Math.min(rows.length - 1, i + 2)];
  return [catmull(a[1], b[1], c[1], d[1], f), catmull(a[2], b[2], c[2], d[2], f)];
}

const bestAt = (h: number) => along(BEST, h);
const eastAt = (h: number) => (h <= 36 ? bestAt(h) : along(EAST, h));

/** Wind the storm could reach over open water, in knots. */
function oceanWind(h: number): number {
  const t = Math.max(BEST[0][0], Math.min(BEST[BEST.length - 1][0], h));
  const i = Math.min(BEST.length - 2, Math.floor((t - BEST[0][0]) / STEP_H));
  const f = (t - BEST[i][0]) / STEP_H;
  return BEST[i][3] + (BEST[i + 1][3] - BEST[i][3]) * f;
}

/** Inland decay after landfall (after Kaplan and DeMaria): towards 20 kt with a 10-hour e-folding time. */
const decay = (atLandfall: number, hours: number) => 20 + (0.9 * atLandfall - 20) * Math.exp(-0.095 * hours);

/** The hour Mara crosses the coast, found once. */
export const LANDFALL_H: number = (() => {
  let lo = 84;
  let hi = 100;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const [la, lo2] = bestAt(mid);
    if (onLand(la, lo2)) hi = mid;
    else lo = mid;
  }
  return hi;
})();

const LANDFALL: LatLon = bestAt(LANDFALL_H);

/** Observed wind at any hour, in knots. */
function observedWind(h: number): number {
  return h <= LANDFALL_H ? oceanWind(h) : decay(oceanWind(LANDFALL_H), h - LANDFALL_H);
}

export interface Fix {
  h: number;
  lat: number;
  lon: number;
  wind: number;
  pressure: number;
}

/** Where Mara is at any hour, between advisories too. */
export function fixAt(h: number): Fix {
  const [lat, lon] = bestAt(h);
  const wind = observedWind(h);
  return { h, lat, lon, wind, pressure: pressureOf(wind) };
}

export function motionAt(h: number): { dir: string; mph: number } {
  const a = bestAt(h - 3);
  const b = bestAt(h + 3);
  const km = distKm(a[0], a[1], b[0], b[1]) / 6;
  const deg = bearing(a[0], a[1], b[0], b[1]);
  const points = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return { dir: points[Math.round(deg / 22.5) % 16], mph: Math.round(km / 1.609) };
}

/* Advisories ------------------------------------------------------------------------------------- */

const LEADS = [12, 24, 36, 48, 60, 72, 96, 120];
/** The forecast landfall marker shows once landfall is this close. */
const LANDFALL_WINDOW = 42;
/** Cone radius in nautical miles by forecast hour, the Atlantic values for the 2025 season. */
const CONE_NM: [number, number][] = [
  [0, 10],
  [12, 26],
  [24, 39],
  [36, 53],
  [48, 67],
  [60, 81],
  [72, 99],
  [96, 145],
  [120, 205],
];

function coneKm(lead: number): number {
  for (let i = 1; i < CONE_NM.length; i++) {
    if (lead <= CONE_NM[i][0]) {
      const [l0, r0] = CONE_NM[i - 1];
      const [l1, r1] = CONE_NM[i];
      return (r0 + ((r1 - r0) * (lead - l0)) / (l1 - l0)) * 1.852;
    }
  }
  return 205 * 1.852;
}

/** How much each advisory still believes in the eastern path. */
function eastWeight(h: number): number {
  if (h <= 30) return 1;
  if (h <= 36) return 0.9;
  if (h <= 42) return 0.55;
  if (h <= 48) return 0.22;
  if (h <= 54) return 0.04;
  return 0;
}

/** The early forecasts did not see the rapid strengthening coming. */
function windCap(h: number): number {
  if (h <= 24) return 70;
  if (h <= 30) return 75;
  if (h <= 36) return 80;
  if (h <= 42) return 95;
  if (h <= 48) return 110;
  return Infinity;
}

interface ForecastPoint {
  lead: number;
  h: number;
  lat: number;
  lon: number;
  wind: number;
  pressure: number;
  letter: Letter;
}

export type Warn = 0 | 1 | 2 | 3 | 4;
const WARN_NONE: Warn = 0;
const WARN_TS_WATCH: Warn = 1;
const WARN_TS_WARNING: Warn = 2;
const WARN_H_WATCH: Warn = 3;
const WARN_H_WARNING: Warn = 4;
export const WARN_ORDER: Warn[] = [4, 3, 2, 1];

export const WARN_NAME: Record<Warn, string> = {
  0: "No watch or warning",
  1: "Tropical storm watch",
  2: "Tropical storm warning",
  3: "Hurricane watch",
  4: "Hurricane warning",
};

interface CoastRun {
  warn: Warn;
  points: LatLon[];
}

interface PeopleByWarn {
  4: number;
  3: number;
  2: number;
  1: number;
}

export interface Advisory {
  n: number;
  h: number;
  fix: Fix;
  forecast: ForecastPoint[];
  cone: LatLon[];
  /** Where the forecast track crosses the coast, when that is less than two days away. */
  landfall: ForecastPoint | null;
  /** Warning for each county, by state. */
  warn: Record<StateCode, Record<string, Warn>>;
  /** Counties whose centre lies inside the cone, by state. */
  inCone: Record<StateCode, Record<string, boolean>>;
  /** The highest warning anywhere in each state, keyed by the US map's state ids. */
  stateWarn: Record<string, Warn>;
  people: PeopleByWarn;
  /** People living in counties inside the cone, by state. */
  conePeople: Record<StateCode, number>;
  coast: CoastRun[];
  coastKm: PeopleByWarn;
  /** Plain-English summary of the warnings, for example "Hurricane warning from Bay St. Louis to Destin". */
  stretches: Stretch[];
}

export interface Stretch {
  warn: Warn;
  from: string;
  to: string;
  /** Mean longitude, to tell whether a watch moved west. */
  lon: number;
}

function runKm(r: CoastRun): number {
  let km = 0;
  for (let i = 1; i < r.points.length; i++) km += distKm(r.points[i - 1][0], r.points[i - 1][1], r.points[i][0], r.points[i][1]);
  return km;
}

/** An hour-by-hour forecast track: positions linear between forecast points, as NHC draws them. */
interface Sample {
  lead: number;
  lat: number;
  lon: number;
  wind: number;
}

function forecastFor(h: number, n: number): { points: ForecastPoint[]; samples: Sample[]; landfall: Sample | null } {
  const w = eastWeight(h);
  const [b0, b1] = bestAt(h);
  const [e0, e1] = eastAt(h);
  const errLat = 0.22 * Math.sin(n * 1.7) * (h < LANDFALL_H - 30 ? 1 : 0.3);
  const errLon = 0.28 * Math.cos(n * 2.3) * (h < LANDFALL_H - 30 ? 1 : 0.3);
  const posAt = (lead: number): LatLon => {
    const [bl, bo] = bestAt(h + lead);
    const [el, eo] = eastAt(h + lead);
    const k = lead / 120;
    return [bl + w * (el - bl - (e0 - b0)) + errLat * k, bo + w * (eo - bo - (e1 - b1)) + errLon * k];
  };
  const cap = windCap(h);
  const now = observedWind(h);
  // Hourly along the forecast track, with land decay from wherever the forecast track goes ashore.
  const hourly: Sample[] = [];
  let landedAt: number | null = h > LANDFALL_H ? 0 : null;
  let atLandfall = h > LANDFALL_H ? now / 0.9 : 0;
  let landfall: Sample | null = null;
  for (let lead = 0; lead <= 120; lead++) {
    const [lat, lon] = posAt(lead);
    let wind: number;
    if (landedAt === null && lead > 0 && onLand(lat, lon)) {
      landedAt = lead;
      atLandfall = hourly[lead - 1].wind;
      landfall = { lead, lat, lon, wind: atLandfall };
    }
    if (landedAt !== null) wind = h > LANDFALL_H ? decay(atLandfall, lead + (h - LANDFALL_H)) : decay(atLandfall, lead - landedAt);
    else wind = lead === 0 ? now : Math.min(cap, oceanWind(h + lead));
    if (lead > 0 && wind < 25) break;
    hourly.push({ lead, lat, lon, wind });
  }
  // Forecast points at the NHC lead times, then the samples redrawn straight between them.
  const keep = [0, ...LEADS].filter((lead) => lead < hourly.length);
  const points = keep.map((lead) => {
    const s = hourly[lead];
    return { lead, h: h + lead, lat: s.lat, lon: s.lon, wind: s.wind, pressure: pressureOf(s.wind), letter: letterOf(s.wind) };
  });
  const samples: Sample[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    for (let lead = a.lead; lead < b.lead; lead++) {
      const f = (lead - a.lead) / (b.lead - a.lead);
      samples.push({ lead, lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f, wind: hourly[lead].wind });
    }
  }
  const lastPoint = points[points.length - 1];
  samples.push({ lead: lastPoint.lead, lat: lastPoint.lat, lon: lastPoint.lon, wind: lastPoint.wind });
  if (landfall) {
    // Refine the crossing on the straight-line track the map draws.
    const s0 = samples[Math.max(0, landfall.lead - 1)];
    const s1 = samples[Math.min(samples.length - 1, landfall.lead)];
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (onLand(s0.lat + (s1.lat - s0.lat) * mid, s0.lon + (s1.lon - s0.lon) * mid)) hi = mid;
      else lo = mid;
    }
    landfall = { lead: s0.lead + hi * (s1.lead - s0.lead), lat: s0.lat + (s1.lat - s0.lat) * hi, lon: s0.lon + (s1.lon - s0.lon) * hi, wind: landfall.wind };
  }
  return { points, samples, landfall };
}

/* The cone: the union of circles along the forecast track, outlined with marching squares in the Mercator plane. */

function coneOutline(samples: Sample[]): LatLon[] {
  const circles = samples.map((s) => ({ x: s.lon, y: merc(s.lat), r: coneKm(s.lead) / (111.32 * Math.cos(s.lat * RAD)) }));
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const c of circles) {
    x0 = Math.min(x0, c.x - c.r);
    x1 = Math.max(x1, c.x + c.r);
    y0 = Math.min(y0, c.y - c.r);
    y1 = Math.max(y1, c.y + c.r);
  }
  const cell = 0.06;
  x0 -= 2 * cell;
  y0 -= 2 * cell;
  const nx = Math.ceil((x1 - x0) / cell) + 3;
  const ny = Math.ceil((y1 - y0) / cell) + 3;
  const f = new Float32Array(nx * ny).fill(1);
  for (const c of circles) {
    const i0 = Math.max(0, Math.floor((c.x - c.r - x0) / cell) - 2);
    const i1 = Math.min(nx - 1, Math.ceil((c.x + c.r - x0) / cell) + 2);
    const j0 = Math.max(0, Math.floor((c.y - c.r - y0) / cell) - 2);
    const j1 = Math.min(ny - 1, Math.ceil((c.y + c.r - y0) / cell) + 2);
    for (let j = j0; j <= j1; j++) {
      const dy = y0 + j * cell - c.y;
      for (let i = i0; i <= i1; i++) {
        const dx = x0 + i * cell - c.x;
        const v = Math.sqrt(dx * dx + dy * dy) - c.r;
        const k = j * nx + i;
        if (v < f[k]) f[k] = v;
      }
    }
  }
  // Marching squares: one or two segments per cell, endpoints keyed by the edge they sit on.
  const val = (i: number, j: number) => f[j * nx + i];
  const edgePoint = (key: string): [number, number] => {
    const [kind, si, sj] = key.split(":");
    const i = Number(si);
    const j = Number(sj);
    const a = val(i, j);
    if (kind === "h") {
      const b = val(i + 1, j);
      const t = a / (a - b);
      return [x0 + (i + t) * cell, y0 + j * cell];
    }
    const b = val(i, j + 1);
    const t = a / (a - b);
    return [x0 + i * cell, y0 + (j + t) * cell];
  };
  const links = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    (links.get(a) ?? links.set(a, []).get(a)!).push(b);
    (links.get(b) ?? links.set(b, []).get(b)!).push(a);
  };
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const bl = val(i, j) < 0 ? 1 : 0;
      const br = val(i + 1, j) < 0 ? 2 : 0;
      const tr = val(i + 1, j + 1) < 0 ? 4 : 0;
      const tl = val(i, j + 1) < 0 ? 8 : 0;
      const code = bl | br | tr | tl;
      if (code === 0 || code === 15) continue;
      const bottom = `h:${i}:${j}`;
      const top = `h:${i}:${j + 1}`;
      const left = `v:${i}:${j}`;
      const right = `v:${i + 1}:${j}`;
      switch (code) {
        case 1:
        case 14:
          link(left, bottom);
          break;
        case 2:
        case 13:
          link(bottom, right);
          break;
        case 3:
        case 12:
          link(left, right);
          break;
        case 4:
        case 11:
          link(top, right);
          break;
        case 6:
        case 9:
          link(bottom, top);
          break;
        case 7:
        case 8:
          link(left, top);
          break;
        case 5:
          link(left, top);
          link(bottom, right);
          break;
        case 10:
          link(left, bottom);
          link(top, right);
          break;
      }
    }
  }
  // Walk the longest loop.
  const seen = new Set<string>();
  let best: string[] = [];
  for (const start of links.keys()) {
    if (seen.has(start)) continue;
    const loop = [start];
    seen.add(start);
    let prev = "";
    let cur = start;
    for (;;) {
      const next = (links.get(cur) ?? []).find((k) => k !== prev && !seen.has(k));
      if (!next) break;
      seen.add(next);
      loop.push(next);
      prev = cur;
      cur = next;
    }
    if (loop.length > best.length) best = loop;
  }
  const pts = simplify(best.map(edgePoint), 0.012);
  return pts.map(([x, y]) => [unmerc(y), x]);
}

function simplify(pts: [number, number][], eps: number): [number, number][] {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const len = Math.hypot(bx - ax, by - ay) || 1e-9;
    let worst = -1;
    let dmax = 0;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
      if (d > dmax) {
        dmax = d;
        worst = i;
      }
    }
    if (dmax > eps && worst > 0) {
      keep[worst] = 1;
      stack.push([a, worst], [worst, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/* Watches and warnings ---------------------------------------------------------------------------- */

/** Highest wind expected at a place within 36 and within 48 hours, allowing for track uncertainty. */
function expected(samples: Sample[], points: LatLon[], friction = 1): { in36: number; in48: number } {
  let in36 = 0;
  let in48 = 0;
  for (const s of samples) {
    if (s.lead > 48) break;
    const slack = 0.55 * coneKm(s.lead);
    const kx = 111.32 * Math.cos(s.lat * RAD);
    for (const [la, lo] of points) {
      const dy = (la - s.lat) * 110.6;
      const dx = (lo - s.lon) * kx;
      if (Math.abs(dy) > 900 || Math.abs(dx) > 900) continue;
      const d = Math.max(0, Math.sqrt(dx * dx + dy * dy) - slack);
      const w = windAt(s.wind, d) * friction;
      if (s.lead <= 36 && w > in36) in36 = w;
      if (w > in48) in48 = w;
    }
  }
  return { in36, in48 };
}

function warnFor(e: { in36: number; in48: number }): Warn {
  if (e.in36 >= 64) return WARN_H_WARNING;
  if (e.in48 >= 64) return WARN_H_WATCH;
  if (e.in36 >= 34) return WARN_TS_WARNING;
  if (e.in48 >= 34) return WARN_TS_WATCH;
  return WARN_NONE;
}

/** Named points along the coast, used to describe each stretch under a watch or warning. */
const BREAKPOINTS: { name: string; lat: number; lon: number }[] = [
  { name: "Sabine Pass", lat: 29.7, lon: -93.85 },
  { name: "Cameron", lat: 29.78, lon: -93.32 },
  { name: "Intracoastal City", lat: 29.79, lon: -92.15 },
  { name: "Morgan City", lat: 29.6, lon: -91.2 },
  { name: "Grand Isle", lat: 29.24, lon: -90.0 },
  { name: "the mouth of the Mississippi", lat: 29.05, lon: -89.25 },
  { name: "the Pearl River", lat: 30.18, lon: -89.6 },
  { name: "Bay St. Louis", lat: 30.31, lon: -89.33 },
  { name: "Pascagoula", lat: 30.35, lon: -88.55 },
  { name: "Bayou La Batre", lat: 30.4, lon: -88.25 },
  { name: "Dauphin Island", lat: 30.25, lon: -88.11 },
  { name: "Gulf Shores", lat: 30.25, lon: -87.7 },
  { name: "Pensacola", lat: 30.35, lon: -87.2 },
  { name: "Destin", lat: 30.39, lon: -86.5 },
  { name: "Panama City Beach", lat: 30.17, lon: -85.8 },
  { name: "Mexico Beach", lat: 29.94, lon: -85.42 },
  { name: "Apalachicola", lat: 29.72, lon: -85.0 },
  { name: "the Ochlockonee River", lat: 29.97, lon: -84.38 },
  { name: "the Suwannee River", lat: 29.3, lon: -83.15 },
  { name: "Yankeetown", lat: 29.03, lon: -82.72 },
  { name: "Anclote River", lat: 28.17, lon: -82.78 },
  { name: "Tampa Bay", lat: 27.6, lon: -82.75 },
  { name: "Englewood", lat: 26.95, lon: -82.35 },
  { name: "Bonita Beach", lat: 26.33, lon: -81.85 },
  { name: "Flamingo", lat: 25.14, lon: -80.92 },
  { name: "Miami", lat: 25.77, lon: -80.15 },
  { name: "Jupiter Inlet", lat: 26.94, lon: -80.07 },
  { name: "Sebastian Inlet", lat: 27.86, lon: -80.45 },
  { name: "Ponte Vedra Beach", lat: 30.24, lon: -81.38 },
  { name: "Altamaha Sound", lat: 31.32, lon: -81.3 },
  { name: "Savannah", lat: 32.03, lon: -80.85 },
];

function nearestPlace(lat: number, lon: number): string {
  let best = BREAKPOINTS[0];
  let d = Infinity;
  for (const b of BREAKPOINTS) {
    const dd = distKm(lat, lon, b.lat, b.lon);
    if (dd < d) {
      d = dd;
      best = b;
    }
  }
  return best.name;
}

/* Building and caching advisories ----------------------------------------------------------------- */

const cache = new Map<number, Advisory>();

export function advisory(n: number): Advisory {
  const key = Math.max(1, Math.min(ADVISORIES, n));
  const hit = cache.get(key);
  if (hit) return hit;
  const adv = build(key);
  cache.set(key, adv);
  return adv;
}

function build(n: number): Advisory {
  const h = advisoryHour(n);
  const { points, samples, landfall } = forecastFor(h, n);
  const cone = coneOutline(samples);
  const warn = {} as Record<StateCode, Record<string, Warn>>;
  const inCone = {} as Record<StateCode, Record<string, boolean>>;
  const conePeople = {} as Record<StateCode, number>;
  const stateWarn: Record<string, Warn> = {};
  const people: PeopleByWarn = { 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const code of STATE_ORDER) {
    const st = STATES[code];
    const w: Record<string, Warn> = {};
    const c: Record<string, boolean> = {};
    let top: Warn = 0;
    let inside = 0;
    for (const county of st.counties) {
      // Inland, friction takes the edge off the wind: about 15 percent.
      const v = warnFor(expected(samples, county.samples, 0.85));
      w[county.id] = v;
      if (v > top) top = v;
      if (v) people[v as 1 | 2 | 3 | 4] += county.people;
      const hit = inPolygon(county.lat, county.lon, cone);
      c[county.id] = hit;
      if (hit) inside += county.people;
    }
    warn[code] = w;
    inCone[code] = c;
    conePeople[code] = inside;
    stateWarn[code] = top;
  }
  // The coast, vertex by vertex, split into runs of one warning type.
  const coast: CoastRun[] = [];
  const coastKm: PeopleByWarn = { 4: 0, 3: 0, 2: 0, 1: 0 };
  const stretches: Advisory["stretches"] = [];
  for (const [code, line] of COAST) {
    let run: CoastRun | null = null;
    let prev: LatLon | null = null;
    for (const p of line) {
      const v = warnFor(expected(samples, [p]));
      if (!(code in STATES) && v > (stateWarn[code] ?? 0)) stateWarn[code] = v;
      if (prev && run && v === run.warn && v) coastKm[v as 1 | 2 | 3 | 4] += distKm(prev[0], prev[1], p[0], p[1]);
      if (!run || v !== run.warn) {
        if (run && run.warn) coast.push(run);
        run = { warn: v, points: prev && run && v ? [prev, p] : [p] };
      } else run.points.push(p);
      prev = p;
    }
    if (run && run.warn) coast.push(run);
  }
  // Join runs that continue across a state line, then describe each stretch.
  const joined: CoastRun[] = [];
  for (const r of coast) {
    const last = joined[joined.length - 1];
    const tail = last?.points[last.points.length - 1];
    if (last && last.warn === r.warn && tail && distKm(tail[0], tail[1], r.points[0][0], r.points[0][1]) < 40) last.points.push(...r.points);
    else joined.push({ warn: r.warn, points: [...r.points] });
  }
  // One stretch per warning type: from the first to the last point of that type along the coast, ignoring slivers.
  for (const v of WARN_ORDER) {
    const runs = joined.filter((r) => r.warn === v && runKm(r) >= 15);
    if (!runs.length) continue;
    const longest = runs.reduce((a, b) => (runKm(b) > runKm(a) ? b : a));
    const a = longest.points[0];
    const b = longest.points[longest.points.length - 1];
    const lon = longest.points.reduce((sum, p) => sum + p[1], 0) / longest.points.length;
    stretches.push({ warn: v, from: nearestPlace(a[0], a[1]), to: nearestPlace(b[0], b[1]), lon });
  }
  const lf = landfall && landfall.lead <= LANDFALL_WINDOW && h < LANDFALL_H ? landfall : null;
  return {
    n,
    h,
    fix: fixAt(h),
    forecast: points,
    cone,
    landfall: lf ? { lead: lf.lead, h: h + lf.lead, lat: lf.lat, lon: lf.lon, wind: lf.wind, pressure: pressureOf(lf.wind), letter: letterOf(lf.wind) } : null,
    warn,
    inCone,
    stateWarn,
    people,
    conePeople,
    coast: joined,
    coastKm,
    stretches,
  };
}

const totalPeople = (p: PeopleByWarn) => p[4] + p[3] + p[2] + p[1];

/* The advisory log ------------------------------------------------------------------------------- */

export interface LogEntry {
  id: string;
  h: number;
  level: "info" | "watch" | "warning";
  title: string;
  detail?: string;
}

const WARN_LEVEL: Record<Warn, LogEntry["level"]> = { 0: "info", 1: "watch", 2: "watch", 3: "watch", 4: "warning" };

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** "The Pearl River to Pensacola", or "Near Tampa Bay" for a short stretch. */
export const stretchText = (s: Stretch) => (s.from === s.to ? `Near ${s.from}` : cap(`${s.from} to ${s.to}`));

const logCache = new Map<number, LogEntry[]>();

/** What changed at each advisory, plus landfall. */
export function logFor(n: number): LogEntry[] {
  const hit = logCache.get(n);
  if (hit) return hit;
  const adv = advisory(n);
  const prev = n > 1 ? advisory(n - 1) : null;
  const out: LogEntry[] = [];
  const name = (kt: number) => (letterOf(kt) === "D" ? "Tropical Depression Fourteen" : `${LETTER_NAME[letterOf(kt)]} ${STORM}`);
  if (!prev) out.push({ id: `a${n}-form`, h: adv.h, level: "info", title: "Tropical Depression Fourteen forms", detail: "South of the Cayman Islands" });
  else {
    const was = letterOf(prev.fix.wind);
    const is = letterOf(adv.fix.wind);
    const catWas = categoryOf(prev.fix.wind);
    const catIs = categoryOf(adv.fix.wind);
    if (was === "D" && is === "S") out.push({ id: `a${n}-named`, h: adv.h, level: "watch", title: `Tropical Storm ${STORM} forms`, detail: `Winds ${mph(adv.fix.wind)} mph` });
    else if (catIs > catWas && catIs > 0) out.push({ id: `a${n}-up`, h: adv.h, level: catIs >= 3 ? "warning" : "watch", title: `${STORM} is now a ${strengthText(adv.fix.wind).toLowerCase()}`, detail: `Winds ${mph(adv.fix.wind)} mph, pressure ${adv.fix.pressure} mb` });
    else if (is !== was && adv.fix.wind < prev.fix.wind) out.push({ id: `a${n}-down`, h: adv.h, level: "info", title: `${name(adv.fix.wind)} weakens inland`, detail: `Winds ${mph(adv.fix.wind)} mph` });
    if (prev.h < LANDFALL_H && adv.h >= LANDFALL_H)
      out.push({ id: `a${n}-landfall`, h: LANDFALL_H, level: "warning", title: `${STORM} makes landfall near ${nearestPlace(LANDFALL[0], LANDFALL[1])}, Alabama`, detail: `${strengthText(observedWind(LANDFALL_H))}, ${mph(observedWind(LANDFALL_H))} mph` });
    for (const s of adv.stretches) {
      const same = prev.stretches.find((p) => p.warn === s.warn);
      const watch = s.warn === WARN_H_WARNING ? prev.stretches.find((p) => p.warn === WARN_H_WATCH) : s.warn === WARN_TS_WARNING ? prev.stretches.find((p) => p.warn === WARN_TS_WATCH) : undefined;
      let title: string;
      if (!same && watch) title = `${WARN_NAME[s.warn - 1 as Warn]} upgraded to a warning`;
      else if (!same) title = `${WARN_NAME[s.warn]} issued`;
      else if (same.from === s.from && same.to === s.to) continue;
      else if (s.lon < same.lon - 0.3) title = `${WARN_NAME[s.warn]} moves west`;
      else title = `${WARN_NAME[s.warn]} adjusted`;
      if (s.warn < WARN_TS_WARNING && out.length >= 3) continue;
      out.push({ id: `a${n}-w${s.warn}`, h: adv.h, level: WARN_LEVEL[s.warn], title, detail: stretchText(s) });
    }
    if (totalPeople(prev.people) > 0 && totalPeople(adv.people) === 0) out.push({ id: `a${n}-clear`, h: adv.h, level: "info", title: "All watches and warnings discontinued" });
  }
  if (adv.landfall && !prev?.landfall) out.push({ id: `a${n}-lf`, h: adv.h, level: "warning", title: `Landfall forecast ${clockText(adv.landfall.h, true)}`, detail: `Near ${nearestPlace(adv.landfall.lat, adv.landfall.lon)} as a ${strengthText(adv.landfall.wind).toLowerCase()}` });
  logCache.set(n, out);
  return out;
}
