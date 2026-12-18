/**
 * The drought monitor's simulation: two years of weekly drought maps (all simulated), sampled on
 * the US map's cells and, after a drill-down, on a state's counties.
 *
 * Drought is a smooth field over latitude and longitude. A dryness index below 0 is no drought,
 * 0 to 1 is D0, and so on up to D4 from 4. The field is a patchy texture plus a dozen regional
 * drought patterns whose strength follows a scripted calendar: the Southwest's dry spring and
 * monsoon relief, a Northern Plains summer drought, a southern Plains flash drought in June and
 * July, a dry autumn in the Southeast and a wet winter in California. Pure functions, no React.
 */

import { decodeCells, RESERVOIRS, STATES, usToLatLon, type Cells, type CountyShape, type StateFrame, type StateGeo } from "./DroughtMonitor.geo";

/* Weeks ------------------------------------------------------------------------------------------- */

/** Weekly maps, valid each Tuesday from 17 Dec 2024 to 15 Dec 2026. */
export const WEEKS = 105;
/** The year on show starts here; the weeks before it feed the change maps. */
export const YEAR_START = 52;
/** Frames on the scrubber: 53 maps, 52 weeks apart. */
export const FRAMES = WEEKS - YEAR_START;

const FIRST = Date.UTC(2024, 11, 17);
const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const weekTime = (w: number) => FIRST + Math.round(w) * 7 * DAY;

/** "Jul 28, 2026", or "Jul 28" without the year. */
export function dateText(w: number, year = true): string {
  const d = new Date(weekTime(w));
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${year ? `, ${d.getUTCFullYear()}` : ""}`;
}

/** The Thursday each map is released, two days after its valid date. */
export function releaseText(w: number): string {
  const d = new Date(weekTime(w) + 2 * DAY);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export function monthOf(w: number): number {
  return new Date(weekTime(w)).getUTCMonth();
}

const dayOfYear = (w: number) => {
  const d = new Date(weekTime(w));
  return (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY;
};

/** Week index of an ISO date, for the calendar below. */
function wk(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return (Date.UTC(y, m - 1, d) - FIRST) / (7 * DAY);
}

/* Categories -------------------------------------------------------------------------------------- */

/** 0 is no drought, 1 is D0 and so on up to 5 for D4. */
type Cat = 0 | 1 | 2 | 3 | 4 | 5;

export const CAT_CODE = ["None", "D0", "D1", "D2", "D3", "D4"] as const;
export const CAT_NAME = ["No drought", "Abnormally dry", "Moderate drought", "Severe drought", "Extreme drought", "Exceptional drought"] as const;

const catOf = (v: number): Cat => (v < 0 ? 0 : v >= 4 ? 5 : ((1 + Math.floor(v)) as Cat));

/* Noise ------------------------------------------------------------------------------------------- */

function hash(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

const fade = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise in -1 to 1. */
function noise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/* The drought calendar ---------------------------------------------------------------------------- */

interface Pattern {
  lat: number;
  lon: number;
  /** Spread in degrees of longitude and latitude. */
  sx: number;
  sy: number;
  /** 2 for a soft blob, 4 for a flat-topped block with sharp edges. */
  p: number;
  keys: [iso: string, amp: number][];
}

/** Where the southern Plains flash drought sits, for the scenario and the art. */
export const FLASH = { lat: 32.1, lon: -97.7, state: "TX" };
/** Its six weekly frames: from the map valid 16 Jun 2026 to the one valid 28 Jul 2026. */
export const FLASH_FROM = Math.round(wk("2026-06-16"));
export const FLASH_TO = Math.round(wk("2026-07-28"));

const PATTERNS: Pattern[] = [
  // Southwest: dry springs, relief when the monsoon arrives in July, a wet 2026 monsoon.
  { lat: 34.2, lon: -110.6, sx: 4.6, sy: 3.1, p: 2, keys: [["2024-12-17", 2.7], ["2025-03-01", 3.1], ["2025-06-24", 4.2], ["2025-08-26", 3.2], ["2025-12-16", 3.5], ["2026-03-10", 3.9], ["2026-06-16", 5.3], ["2026-07-21", 4.5], ["2026-08-25", 2.8], ["2026-10-13", 1.7], ["2026-12-15", 1.5]] },
  // California: a dry 2025, then atmospheric rivers in January and February 2026.
  { lat: 37.2, lon: -119.9, sx: 2.6, sy: 3.6, p: 2, keys: [["2024-12-17", 0.6], ["2025-04-01", 0.9], ["2025-08-05", 1.9], ["2025-12-16", 2.7], ["2026-01-20", 2.5], ["2026-02-24", 0.7], ["2026-03-24", 0.1], ["2026-07-07", 0.6], ["2026-10-06", 1.4], ["2026-12-15", 1.1]] },
  // Great Basin.
  { lat: 39.6, lon: -115.8, sx: 3.4, sy: 2.4, p: 2, keys: [["2024-12-17", 1.2], ["2025-08-01", 1.9], ["2025-12-16", 1.6], ["2026-03-01", 1.0], ["2026-08-04", 1.7], ["2026-12-15", 1.2]] },
  // Colorado Rockies: low snowpack in 2026.
  { lat: 39.3, lon: -106.6, sx: 2.6, sy: 2.0, p: 2, keys: [["2024-12-17", 1.4], ["2025-06-01", 1.8], ["2025-12-16", 1.6], ["2026-02-17", 2.1], ["2026-06-09", 2.5], ["2026-09-15", 1.5], ["2026-12-15", 1.3]] },
  // Northern Plains: a summer drought builds from June 2026 and lasts the autumn.
  { lat: 47.3, lon: -104.6, sx: 5.2, sy: 2.6, p: 2, keys: [["2024-12-17", 0.4], ["2025-07-01", 1.3], ["2025-10-01", 1.0], ["2025-12-16", 0.6], ["2026-05-05", 0.5], ["2026-06-09", 1.4], ["2026-07-14", 2.6], ["2026-08-25", 3.7], ["2026-10-06", 3.5], ["2026-12-15", 3.0]] },
  // Kansas and Nebraska.
  { lat: 39.4, lon: -100.4, sx: 3.0, sy: 1.9, p: 2, keys: [["2024-12-17", 1.0], ["2025-07-15", 2.0], ["2025-12-16", 1.2], ["2026-05-01", 0.8], ["2026-08-11", 1.8], ["2026-12-15", 1.1]] },
  // Southern Plains flash drought: a block of central Texas and southern Oklahoma, two categories in six weeks.
  { lat: FLASH.lat, lon: FLASH.lon, sx: 2.5, sy: 2.05, p: 4, keys: [["2024-12-17", 0.3], ["2025-06-01", 0.6], ["2025-09-01", 0.9], ["2025-12-16", 0.5], ["2026-06-09", 0.9], ["2026-06-16", 1.15], ["2026-06-23", 1.6], ["2026-06-30", 2.1], ["2026-07-07", 2.65], ["2026-07-14", 3.1], ["2026-07-21", 3.5], ["2026-07-28", 3.75], ["2026-08-25", 3.9], ["2026-09-22", 3.3], ["2026-10-27", 2.6], ["2026-12-15", 2.2]] },
  // South Texas: dry through spring, broken by May rain.
  { lat: 27.9, lon: -99.1, sx: 2.0, sy: 1.6, p: 2, keys: [["2024-12-17", 2.0], ["2025-05-01", 2.4], ["2025-06-17", 1.2], ["2025-09-02", 1.6], ["2025-12-16", 2.2], ["2026-04-07", 2.5], ["2026-05-12", 1.0], ["2026-06-09", 0.6], ["2026-08-04", 1.3], ["2026-12-15", 1.0]] },
  // Southeast: an autumn flash drought in 2026.
  { lat: 33.4, lon: -84.3, sx: 3.2, sy: 2.2, p: 2, keys: [["2024-12-17", 0.4], ["2025-10-01", 1.0], ["2025-12-16", 0.6], ["2026-08-25", 0.3], ["2026-09-15", 1.2], ["2026-10-06", 2.4], ["2026-11-03", 3.1], ["2026-12-01", 2.7], ["2026-12-15", 2.3]] },
  // Pacific Northwest: a low-snow summer, eased by November rain.
  { lat: 46.3, lon: -120.6, sx: 3.2, sy: 2.0, p: 2, keys: [["2024-12-17", 0.8], ["2025-08-05", 2.0], ["2025-11-04", 1.4], ["2025-12-16", 1.0], ["2026-04-07", 1.0], ["2026-06-02", 1.8], ["2026-09-01", 2.8], ["2026-10-20", 2.5], ["2026-12-01", 1.4], ["2026-12-15", 1.2]] },
  // Northeast: a dry autumn in 2025, wiped out by winter.
  { lat: 43.6, lon: -72.1, sx: 2.6, sy: 2.0, p: 2, keys: [["2024-12-17", 0.6], ["2025-09-02", 1.4], ["2025-11-04", 2.4], ["2025-12-16", 2.2], ["2026-02-10", 1.0], ["2026-04-07", 0.2], ["2026-08-04", 0.9], ["2026-10-06", 0.7], ["2026-12-15", 0.4]] },
  // Florida: dry spring, ended by the wet season.
  { lat: 27.6, lon: -81.6, sx: 1.6, sy: 1.8, p: 2, keys: [["2024-12-17", 0.8], ["2025-04-15", 2.0], ["2025-06-17", 0.2], ["2025-12-16", 0.8], ["2026-03-03", 1.6], ["2026-05-05", 2.5], ["2026-06-16", 0.4], ["2026-12-15", 0.6]] },
  // Corn Belt: late summer dryness.
  { lat: 40.6, lon: -88.6, sx: 3.5, sy: 2.0, p: 2, keys: [["2024-12-17", 0.6], ["2025-08-19", 1.6], ["2025-10-14", 1.4], ["2025-12-16", 0.6], ["2026-07-07", 0.6], ["2026-08-18", 1.9], ["2026-10-06", 1.5], ["2026-12-15", 0.8]] },
  // Hawaii's leeward slopes.
  { lat: 20.8, lon: -156.6, sx: 1.3, sy: 0.9, p: 2, keys: [["2024-12-17", 1.8], ["2025-07-15", 2.6], ["2025-12-16", 2.2], ["2026-02-17", 1.6], ["2026-08-11", 2.8], ["2026-12-15", 2.2]] },
  // South-central Alaska.
  { lat: 61.5, lon: -150, sx: 6, sy: 3, p: 2, keys: [["2024-12-17", 0.3], ["2025-07-15", 0.9], ["2025-12-16", 0.4], ["2026-07-14", 1.6], ["2026-12-15", 0.5]] },
];

const NP = PATTERNS.length;

/** Pattern strength by week: linear between the calendar's dates. */
const AMP = (() => {
  const out = new Float32Array(NP * WEEKS);
  PATTERNS.forEach((pat, k) => {
    const keys = pat.keys.map(([iso, a]) => [wk(iso), a] as const);
    for (let w = 0; w < WEEKS; w++) {
      let a = keys[0][1];
      if (w >= keys[keys.length - 1][0]) a = keys[keys.length - 1][1];
      else {
        for (let i = 1; i < keys.length; i++) {
          if (w <= keys[i][0]) {
            const [w0, a0] = keys[i - 1];
            const [w1, a1] = keys[i];
            a = a0 + ((a1 - a0) * (w - w0)) / (w1 - w0);
            break;
          }
        }
      }
      out[k * WEEKS + w] = a;
    }
  });
  return out;
})();

/** Dryness index for many points over every week, laid out point by point: index i * WEEKS + w. */
function dryness(lat: ArrayLike<number>, lon: ArrayLike<number>): Float32Array {
  const n = lat.length;
  const out = new Float32Array(n * WEEKS);
  const g = new Float32Array(NP);
  for (let i = 0; i < n; i++) {
    const la = lat[i];
    const lo = lon[i];
    const base = -0.7 + 0.42 * noise(lo / 1.7, la / 1.4, 11) + 0.22 * noise(lo / 0.55, la / 0.45, 23);
    const d1 = noise(lo / 1.2, la / 1.0, 37);
    const d2 = noise(lo / 0.9, la / 0.8, 41);
    for (let k = 0; k < NP; k++) {
      const pat = PATTERNS[k];
      const dx = Math.abs(lo - pat.lon) / pat.sx;
      const dy = Math.abs(la - pat.lat) / pat.sy;
      const q = pat.p === 4 ? dx ** 4 + dy ** 4 : dx * dx + dy * dy;
      g[k] = q > 18 ? 0 : Math.exp(-0.5 * q);
    }
    for (let w = 0; w < WEEKS; w++) {
      let v = base + 0.3 * (d1 * Math.sin((2 * Math.PI * w) / 17) + d2 * Math.cos((2 * Math.PI * w) / 23));
      for (let k = 0; k < NP; k++) if (g[k] > 0) v += AMP[k * WEEKS + w] * g[k];
      out[i * WEEKS + w] = v;
    }
  }
  return out;
}

function categories(values: Float32Array): Uint8Array {
  const out = new Uint8Array(values.length);
  for (let i = 0; i < values.length; i++) out[i] = catOf(values[i]);
  return out;
}

/* The national model ------------------------------------------------------------------------------ */

export interface Model {
  cells: Cells;
  /** Category of every cell in every week: index cell * WEEKS + w. */
  cat: Uint8Array;
  /** Share of each state's area in each category: index (state * WEEKS + w) * 6 + category. */
  stateShare: Float32Array;
  /** The same for the lower 48: index w * 6 + category. */
  conusShare: Float32Array;
  /** Reservoir levels, percent full: index reservoir * WEEKS + w. */
  levels: Float32Array;
}

let cached: Model | null = null;

export function getModel(): Model {
  if (cached) return cached;
  const cells = decodeCells();
  const cat = categories(dryness(cells.lat, cells.lon));
  const ns = STATES.length;
  const stateShare = new Float32Array(ns * WEEKS * 6);
  const conusShare = new Float32Array(WEEKS * 6);
  const total = new Float32Array(ns);
  let conusTotal = 0;
  for (let i = 0; i < cells.n; i++) {
    const s = cells.state[i];
    const wt = cells.weight[i];
    total[s] += wt;
    const conus = STATES[s].conus;
    if (conus) conusTotal += wt;
    for (let w = 0; w < WEEKS; w++) {
      const c = cat[i * WEEKS + w];
      stateShare[(s * WEEKS + w) * 6 + c] += wt;
      if (conus) conusShare[w * 6 + c] += wt;
    }
  }
  for (let s = 0; s < ns; s++) for (let j = 0; j < WEEKS * 6; j++) stateShare[s * WEEKS * 6 + j] /= total[s] || 1;
  for (let j = 0; j < WEEKS * 6; j++) conusShare[j] /= conusTotal || 1;

  // Reservoirs drain as drought in their basin deepens, with a lag set by `speed`.
  const basin = dryness(
    RESERVOIRS.map((r) => r.basin[0]),
    RESERVOIRS.map((r) => r.basin[1]),
  );
  const levels = new Float32Array(RESERVOIRS.length * WEEKS);
  RESERVOIRS.forEach((r, k) => {
    let e = Math.max(0, basin[k * WEEKS]);
    for (let w = 0; w < WEEKS; w++) {
      e += r.speed * (Math.max(-0.3, basin[k * WEEKS + w]) - e);
      const season = r.swing * Math.cos((2 * Math.PI * (dayOfYear(w) - r.peak)) / 365.25);
      levels[k * WEEKS + w] = Math.max(3, Math.min(99, r.full + season - r.drain * Math.max(0, e)));
    }
  });

  cached = { cells, cat, stateShare, conusShare, levels };
  return cached;
}

/** Share of area in each category, for one state or (null) the lower 48. */
export function shares(model: Model, state: number | null, w: number): number[] {
  const out: number[] = [];
  for (let c = 0; c < 6; c++) out.push(state === null ? model.conusShare[w * 6 + c] : model.stateShare[(state * WEEKS + w) * 6 + c]);
  return out;
}

/** D1 to D4: the area "in drought". */
export const inDrought = (s: number[]) => s[2] + s[3] + s[4] + s[5];
/** D2 to D4: severe drought or worse. */
export const severe = (s: number[]) => s[3] + s[4] + s[5];

export interface Change {
  /** Share of each state's area whose category rose (worse) or fell (better) over the window. */
  worse: Float32Array;
  better: Float32Array;
  conusWorse: number;
  conusBetter: number;
}

const changeCache = new Map<string, Change>();

/** How each state changed between week `w - n` and week `w`. */
export function changeOver(model: Model, w: number, n: number): Change {
  const key = `${w}|${n}`;
  const hit = changeCache.get(key);
  if (hit) return hit;
  const ns = STATES.length;
  const worse = new Float32Array(ns);
  const better = new Float32Array(ns);
  const total = new Float32Array(ns);
  let cw = 0;
  let cb = 0;
  let ct = 0;
  const { cells, cat } = model;
  const from = Math.max(0, w - n);
  for (let i = 0; i < cells.n; i++) {
    const s = cells.state[i];
    const wt = cells.weight[i];
    const d = cat[i * WEEKS + w] - cat[i * WEEKS + from];
    total[s] += wt;
    if (d > 0) worse[s] += wt;
    else if (d < 0) better[s] += wt;
    if (STATES[s].conus) {
      ct += wt;
      if (d > 0) cw += wt;
      else if (d < 0) cb += wt;
    }
  }
  for (let s = 0; s < ns; s++) {
    worse[s] /= total[s] || 1;
    better[s] /= total[s] || 1;
  }
  const out = { worse, better, conusWorse: cw / (ct || 1), conusBetter: cb / (ct || 1) };
  if (changeCache.size > 40) changeCache.clear();
  changeCache.set(key, out);
  return out;
}

/* Counties ---------------------------------------------------------------------------------------- */

export interface CountyModel {
  code: string;
  ids: string[];
  names: string[];
  index: Record<string, number>;
  /** Category of every county in every week: index county * WEEKS + w. */
  cat: Uint8Array;
}

const countyCache = new Map<string, CountyModel>();

/** Drought for every county of a state, sampled where its outline's centre falls on the national field. */
export function countyModel(st: StateGeo, shapes: CountyShape[], frame: StateFrame): CountyModel {
  const hit = countyCache.get(st.code);
  if (hit && hit.ids.length === shapes.length) return hit;
  const lat: number[] = [];
  const lon: number[] = [];
  for (const s of shapes) {
    const p = frame.toUs(s.x, s.y);
    const [la, lo] = usToLatLon(st.code, p.x, p.y);
    lat.push(la);
    lon.push(lo);
  }
  const model: CountyModel = {
    code: st.code,
    ids: shapes.map((s) => s.id),
    names: shapes.map((s) => s.name),
    index: Object.fromEntries(shapes.map((s, i) => [s.id, i])),
    cat: categories(dryness(lat, lon)),
  };
  countyCache.set(st.code, model);
  return model;
}

/** Weeks in a row a county has been in drought (D1 or worse), up to week `w`. */
export function droughtRun(cm: CountyModel, i: number, w: number): number {
  let n = 0;
  for (let t = w; t >= 0 && cm.cat[i * WEEKS + t] >= 2; t--) n++;
  return n;
}

/* Reservoirs -------------------------------------------------------------------------------------- */

export const LOW_LEVEL = 40;

export function level(model: Model, k: number, w: number): number {
  return model.levels[k * WEEKS + w];
}

/* The scenario ------------------------------------------------------------------------------------ */

type Beat = "lead" | "flash" | "countyChange" | "nationalChange" | "reservoirs";

export interface ScenarioStep {
  /** Frame on the scrubber, 0 to FRAMES - 1. */
  pos: number;
  view: "US" | string;
  mode: "current" | "change";
  window: number;
  beat: Beat;
  /** Week of the flash drought, 1 to 6, during the "flash" beat. */
  flashWeek: number;
}

export const SCENARIO_SECONDS = 60;

/**
 * A summer flash drought in 60 seconds: two weeks of lead-in on the national map, then Texas
 * county by county from the map valid 16 June to the one valid 28 July (seven maps, six weeks,
 * about four seconds each), the four-week change map for Texas, then the national change map
 * and the reservoirs.
 */
export function scenarioStep(elapsed: number): ScenarioStep {
  const from = FLASH_FROM - YEAR_START;
  const to = FLASH_TO - YEAR_START;
  const t = Math.max(0, Math.min(SCENARIO_SECONDS, elapsed));
  if (t < 4) return { pos: from - 2 + Math.floor(t / 2), view: "US", mode: "current", window: 4, beat: "lead", flashWeek: 0 };
  if (t < 34) {
    const k = Math.min(to - from, Math.floor(((t - 4) / 30) * (to - from + 1)));
    return { pos: from + k, view: FLASH.state, mode: "current", window: 4, beat: "flash", flashWeek: k };
  }
  if (t < 46) return { pos: to, view: FLASH.state, mode: "change", window: 4, beat: "countyChange", flashWeek: 6 };
  if (t < 53) return { pos: to, view: "US", mode: "change", window: 4, beat: "nationalChange", flashWeek: 6 };
  return { pos: to, view: "US", mode: "current", window: 4, beat: "reservoirs", flashWeek: 6 };
}
