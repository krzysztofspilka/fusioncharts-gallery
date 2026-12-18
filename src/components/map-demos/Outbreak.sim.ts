/**
 * The Outbreak model: 400 days of a fictional respiratory virus, worked out once from a seed.
 *
 * Every country follows a first wave that starts with its first imported case, a smaller
 * seasonal wave later on and, in the scenario timeline, a second strain that appears in one
 * hub on day 220. First cases arrive through a travel model: each day a country without
 * cases may import one from any country that has them, in proportion to the travel between
 * them and the cases there. Reported numbers carry a weekly reporting rhythm and noise.
 *
 * Pure and deterministic: no React, no clock. The scrubber can jump to any day because
 * every day is already known.
 */
import { rng } from "@/lib/data";
import { COUNTRIES, ORIGIN, TRAVEL, VARIANT_HUB, type Region } from "@/components/map-demos/Outbreak.geo";
import { REGION_POP } from "@/components/map-demos/Outbreak.regions";

export const DAYS = 400;
export const VARIANT_DAY = 220;
export const VIRUS = "Aster virus";
export const VARIANT = "Aster-B";
const SEED = 20261219;

/** Day 0 of the time-lapse. */
const START = Date.UTC(2031, 0, 13);
const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function dateOf(day: number): string {
  const d = new Date(START + day * DAY_MS);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** ISO date for FusionTime. */
export function isoOf(day: number): string {
  return new Date(START + day * DAY_MS).toISOString().slice(0, 10);
}

/** A run of numbers for one place: the world, a country or a region. */
export interface Series {
  name: string;
  /** People. */
  pop: number;
  /** Reported new cases each day. */
  daily: Float64Array;
  /** Seven-day average of daily cases. */
  avg7: Float64Array;
  /** Cases reported so far. */
  cum: Float64Array;
  /** Deaths reported so far. */
  deaths: Float64Array;
  /** Share of new cases that are the variant, 0 to 1. */
  variant: Float32Array;
}

interface ImportEvent {
  day: number;
  from: number;
  to: number;
  kind: "first" | "variant";
}

export interface Timeline {
  variant: boolean;
  world: Series;
  countries: Series[];
  /** Day of each country's first case, or -1. */
  first: Int16Array;
  firstFrom: Int16Array;
  /** Day of each country's first variant case, or -1. */
  variantFirst: Int16Array;
  variantFrom: Int16Array;
  /** First cases and first variant cases, oldest first. */
  events: ImportEvent[];
  /** Expected daily cases without noise, split by strain, for the regional drill-down. */
  expOriginal: Float32Array[];
  expVariant: Float32Array[];
}

/* Wave shapes. */

/** A bump that rises at `up` per day, peaks at `peak` on day `tp` and falls at `down` per day. */
function bump(t: number, tp: number, peak: number, up: number, down: number): number {
  const k = t < tp ? up : down;
  const e = Math.exp(-k * (t - tp));
  return (peak * 4 * e) / ((1 + e) * (1 + e));
}

/** Days from the first case to the peak, so the curve starts near `start` cases a day. */
function riseDays(peak: number, pop100k: number, up: number, start: number): number {
  return Math.log(Math.max(2, (4 * peak * pop100k) / start)) / up;
}

const PEAK1: Record<Region, number> = { eu: 30, na: 34, la: 28, me: 18, ea: 7, sea: 10, sa: 9, ca: 6, af: 4, oc: 5 };
const VARIANT_GAIN: Record<Region, [number, number]> = {
  eu: [2.4, 3],
  na: [2.2, 2.7],
  la: [1.8, 2.3],
  me: [1.5, 2],
  ea: [1.6, 2.2],
  sea: [1.3, 1.8],
  sa: [1.3, 1.7],
  ca: [1.2, 1.6],
  af: [1.2, 1.6],
  oc: [1.6, 2.2],
};
const CFR: Record<Region, number> = { eu: 0.014, na: 0.013, la: 0.018, me: 0.011, ea: 0.009, sea: 0.012, sa: 0.011, ca: 0.01, af: 0.016, oc: 0.006 };

interface Params {
  pop100k: number;
  p1: number;
  up1: number;
  down1: number;
  p2: number;
  tp2: number;
  up2: number;
  down2: number;
  pv: number;
  upv: number;
  downv: number;
  cfr: number;
}

function paramsFor(seed: number): Params[] {
  const rand = rng(seed);
  const between = (a: number, b: number) => a + (b - a) * rand();
  return COUNTRIES.map((c) => {
    const p1 = PEAK1[c.region] * between(0.6, 1.4);
    const north = c.lat > 23;
    const south = c.lat < -23;
    const [ga, gb] = VARIANT_GAIN[c.region];
    return {
      pop100k: c.pop * 10,
      p1,
      up1: between(0.11, 0.155),
      down1: between(0.035, 0.06),
      p2: p1 * (north ? between(0.35, 0.6) : south ? between(0.2, 0.35) : between(0.2, 0.4)),
      tp2: north ? (c.region === "eu" ? 304 : 318) + between(-14, 18) : south ? 180 + between(-10, 15) : between(250, 350),
      up2: between(0.06, 0.08),
      down2: between(0.045, 0.06),
      pv: p1 * between(ga, gb),
      upv: between(0.15, 0.19),
      downv: between(0.045, 0.06),
      cfr: CFR[c.region] * between(0.8, 1.2),
    };
  });
}

/** Expected daily cases of the first strain, seasonal wave included. */
function expectOriginal(p: Params, first: number, t: number, variantOn: boolean): number {
  if (first < 0 || t < first) return 0;
  const tp1 = first + riseDays(p.p1, p.pop100k, p.up1, 1.5);
  let perK = bump(t, tp1, p.p1, p.up1, p.down1);
  // The seasonal wave only builds where the first wave has had time to pass.
  if (p.tp2 - first > 90) {
    const crowd = variantOn && t >= VARIANT_DAY ? 0.3 + 0.7 * Math.exp(-(t - VARIANT_DAY) / 18) : 1;
    perK += bump(t, p.tp2, p.p2, p.up2, p.down2) * crowd;
  }
  return perK * p.pop100k;
}

function expectVariant(p: Params, arrival: number, t: number, hub: boolean): number {
  if (arrival < 0 || t < arrival) return 0;
  const tp = arrival + riseDays(p.pv, p.pop100k, p.upv, hub ? 60 : 1.5);
  return bump(t, tp, p.pv, p.upv, p.downv) * p.pop100k;
}

/* Deterministic noise per country and day, so both timelines agree before day 220. */

function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function normal(seed: number, c: number, t: number): number {
  return hash(seed, c, t) + hash(seed + 1, c, t) + hash(seed + 2, c, t) - 1.5;
}

function poisson(mean: number, u: number): number {
  let k = 0;
  let p = Math.exp(-mean);
  let sum = p;
  while (u > sum && k < 200) {
    k += 1;
    p = (p * mean) / k;
    sum += p;
  }
  return k;
}

/** Reported numbers dip at weekends and catch up early in the week. */
const WEEKDAY = (() => {
  const raw = [0.72, 0.88, 1.08, 1.1, 1.08, 1.06, 0.94];
  const mean = raw.reduce((a, b) => a + b, 0) / 7;
  return raw.map((v) => v / mean);
})();
const DOW0 = new Date(START).getUTCDay();

function report(expected: number, seed: number, c: number, t: number, weekly: boolean): number {
  const e = weekly ? expected * WEEKDAY[(DOW0 + t) % 7] : expected;
  if (e < 40) return poisson(e, hash(seed + 7, c, t));
  return Math.max(0, Math.round(e * (1 + 0.07 * normal(seed, c, t) * 2)));
}

/* Imported first cases. */

interface Arrivals {
  day: Int16Array;
  from: Int16Array;
}

function sampleSource(contrib: number[], u: number): number {
  let total = 0;
  for (const v of contrib) total += v;
  let acc = 0;
  for (let i = 0; i < contrib.length; i++) {
    acc += contrib[i];
    if (acc >= u * total) return i;
  }
  return contrib.length - 1;
}

/**
 * Walks forward day by day. A country without cases imports its first one with a chance that
 * grows with the travel to it from every country with cases, weighted by their daily cases.
 */
function arrivals(seed: number, start: number, seedCountry: number, scale: number, boost: number, expected: (c: number, arrival: number, t: number) => number): Arrivals {
  const n = COUNTRIES.length;
  const rand = rng(seed);
  const day = new Int16Array(n).fill(-1);
  const from = new Int16Array(n).fill(-1);
  day[seedCountry] = start;
  const contrib = new Array<number>(n).fill(0);
  for (let t = start; t < DAYS - 1; t++) {
    const pressure = new Array<number>(n).fill(0);
    for (let s = 0; s < n; s++) {
      if (day[s] < 0 || day[s] > t) continue;
      pressure[s] = Math.pow(expected(s, day[s], t), 0.75);
      if (s === seedCountry && t < start + 8) pressure[s] += boost;
    }
    for (let c = 0; c < n; c++) {
      if (day[c] >= 0) continue;
      let lambda = 0;
      for (let s = 0; s < n; s++) {
        contrib[s] = pressure[s] * TRAVEL[s][c];
        lambda += contrib[s];
      }
      if (lambda <= 0) continue;
      if (rand() < 1 - Math.exp(-lambda * scale)) {
        day[c] = t + 1;
        from[c] = sampleSource(contrib, rand());
      }
    }
  }
  return { day, from };
}

/* Building a timeline. */

function emptySeries(name: string, pop: number): Series {
  return {
    name,
    pop,
    daily: new Float64Array(DAYS),
    avg7: new Float64Array(DAYS),
    cum: new Float64Array(DAYS),
    deaths: new Float64Array(DAYS),
    variant: new Float32Array(DAYS),
  };
}

/** Fills in the running totals and the seven-day average from `daily`. */
function finishSeries(s: Series, deathsDaily: Float64Array | null): void {
  let cum = 0;
  let dead = 0;
  let week = 0;
  for (let t = 0; t < DAYS; t++) {
    cum += s.daily[t];
    week += s.daily[t] - (t >= 7 ? s.daily[t - 7] : 0);
    if (deathsDaily) dead += deathsDaily[t];
    s.cum[t] = cum;
    s.avg7[t] = week / Math.min(7, t + 1);
    if (deathsDaily) s.deaths[t] = dead;
  }
}

const cache = new Map<string, Timeline>();

export function getTimeline(variant: boolean, seed = SEED): Timeline {
  const key = `${seed}|${variant}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const built = buildTimeline(variant, seed);
  cache.set(key, built);
  return built;
}

function buildTimeline(variantOn: boolean, seed: number): Timeline {
  const n = COUNTRIES.length;
  const params = paramsFor(seed);
  const orig = arrivals(seed + 11, 0, ORIGIN.country, 0.0009, 0, (c, first, t) => expectOriginal(params[c], first, t, false));
  const vari = variantOn
    ? arrivals(seed + 23, VARIANT_DAY, VARIANT_HUB.country, 0.0004, 30, (c, arrival, t) => expectVariant(params[c], arrival, t, c === VARIANT_HUB.country))
    : { day: new Int16Array(n).fill(-1), from: new Int16Array(n).fill(-1) };

  const countries: Series[] = [];
  const expOriginal: Float32Array[] = [];
  const expVariant: Float32Array[] = [];
  const world = emptySeries("World", 0);
  const worldDeaths = new Float64Array(DAYS);
  const worldVariant = new Float64Array(DAYS);

  for (let c = 0; c < n; c++) {
    const p = params[c];
    const s = emptySeries(COUNTRIES[c].name, COUNTRIES[c].pop * 1e6);
    const eo = new Float32Array(DAYS);
    const ev = new Float32Array(DAYS);
    const deaths = new Float64Array(DAYS);
    const first = orig.day[c];
    for (let t = 0; t < DAYS; t++) {
      eo[t] = expectOriginal(p, first, t, variantOn);
      ev[t] = expectVariant(p, vari.day[c], t, c === VARIANT_HUB.country);
      let r = report(eo[t] + ev[t], seed, c, t, true);
      if (t === first) r = Math.max(1, r);
      if (t === vari.day[c]) r = Math.max(1, r);
      s.daily[t] = t < first ? 0 : r;
      const total = eo[t] + ev[t];
      s.variant[t] = total > 0 ? ev[t] / total : 0;
      if (t >= 12) {
        const lagged = (eo[t - 12] + 0.55 * ev[t - 12]) * p.cfr;
        deaths[t] = report(lagged, seed + 31, c, t, true);
      }
      world.daily[t] += s.daily[t];
      worldDeaths[t] += deaths[t];
      worldVariant[t] += ev[t];
    }
    finishSeries(s, deaths);
    countries.push(s);
    expOriginal.push(eo);
    expVariant.push(ev);
  }

  world.pop = COUNTRIES.reduce((a, c) => a + c.pop * 1e6, 0);
  finishSeries(world, worldDeaths);
  for (let t = 0; t < DAYS; t++) {
    let total = 0;
    for (let c = 0; c < n; c++) total += expOriginal[c][t] + expVariant[c][t];
    world.variant[t] = total > 0 ? worldVariant[t] / total : 0;
  }

  const events: ImportEvent[] = [];
  for (let c = 0; c < n; c++) {
    if (orig.day[c] >= 0 && orig.from[c] >= 0) events.push({ day: orig.day[c], from: orig.from[c], to: c, kind: "first" });
    if (vari.day[c] >= 0 && vari.from[c] >= 0) events.push({ day: vari.day[c], from: vari.from[c], to: c, kind: "variant" });
  }
  events.sort((a, b) => a.day - b.day || a.to - b.to);

  return {
    variant: variantOn,
    world,
    countries,
    first: orig.day,
    firstFrom: orig.from,
    variantFirst: vari.day,
    variantFrom: vari.from,
    events,
    expOriginal,
    expVariant,
  };
}

/* Reading a day. */

export const per100k = (s: Series, day: number) => (s.pop > 0 ? (s.avg7[day] * 1e5) / s.pop : 0);

/** Change in the seven-day average against a week earlier, as a fraction. */
export function weekChange(s: Series, day: number): number | null {
  if (day < 7) return null;
  const before = s.avg7[day - 7];
  if (before < 5) return null;
  return s.avg7[day] / before - 1;
}

export interface DaySummary {
  reporting: number;
  rising: number;
  falling: number;
  withVariant: number;
}

export function summarize(tl: Timeline, day: number): DaySummary {
  let reporting = 0;
  let rising = 0;
  let falling = 0;
  let withVariant = 0;
  tl.countries.forEach((s, c) => {
    if (tl.first[c] >= 0 && tl.first[c] <= day) reporting += 1;
    if (tl.variantFirst[c] >= 0 && tl.variantFirst[c] <= day) withVariant += 1;
    const ch = weekChange(s, day);
    if (ch === null || s.avg7[day] < 20) return;
    if (ch > 0.15) rising += 1;
    else if (ch < -0.15) falling += 1;
  });
  return { reporting, rising, falling, withVariant };
}

/* The drill-down: a country's cases shared out over its regions. */

export interface RegionModel {
  country: number;
  ids: string[];
  names: string[];
  series: Series[];
  first: number[];
}

/** Hub regions, where a country's first cases land. Matched against the region name. */
const ENTRY: Record<string, string> = {
  usa: "New York",
  uk: "England",
  germany: "Hesse",
  france: "le-de-France",
  india: "Maharashtra",
  china: "Guangdong",
  japan: "Tokyo",
  brazil: "Sao Paulo",
  canada: "Ontario",
  australia: "New South Wales",
  italy: "Lombard",
  spain: "Madrid",
};

function nameHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Shares a country's reported cases out over the regions of its map. Each region joins the
 * country's waves after its own delay, so the time-lapse carries on region by region.
 */
export function regionModel(tl: Timeline, country: number, entities: { id: string; label: string }[], seed = SEED): RegionModel {
  const c = COUNTRIES[country];
  const rand = rng(seed ^ nameHash(c.name));
  const k = entities.length;
  // Real populations where we have them, otherwise regions of similar size.
  const known = c.alias ? REGION_POP[c.alias] : undefined;
  const weight = entities.map((e) => known?.[e.label.toLowerCase()] ?? (known ? 0.5 : 0.6 + rand()));
  const want = c.alias ? ENTRY[c.alias] : undefined;
  let entry = want ? entities.findIndex((e) => e.label.includes(want)) : -1;
  if (entry < 0) entry = weight.indexOf(Math.max(...weight));
  if (!known) weight[entry] = Math.max(...weight) * 1.25;
  const wSum = weight.reduce((a, b) => a + b, 0);
  // Big regions are better connected, so their first cases tend to come sooner.
  const wMax = Math.max(...weight);
  const lag = entities.map((_, i) => (i === entry ? 0 : Math.round(3 + rand() * 32 * (1.15 - 0.5 * Math.sqrt(weight[i] / wMax)))));
  const lagV = entities.map((_, i) => (i === entry && country === VARIANT_HUB.country ? 0 : Math.round(1 + rand() * 18)));
  const intensity = entities.map(() => 0.45 + Math.pow(rand(), 1.3) * 1.4);
  const eo = tl.expOriginal[country];
  const ev = tl.expVariant[country];
  const total = tl.countries[country];
  const series = entities.map((e, i) => emptySeries(e.label, (total.pop * weight[i]) / wSum));
  const raw = new Float64Array(k);
  const rawV = new Float64Array(k);
  for (let t = 0; t < DAYS; t++) {
    const cases = total.daily[t];
    if (cases <= 0) continue;
    let sum = 0;
    for (let i = 0; i < k; i++) {
      const to = t - lag[i];
      const tv = t - lagV[i];
      raw[i] = to >= 0 ? weight[i] * intensity[i] * eo[to] : 0;
      rawV[i] = tv >= 0 ? weight[i] * intensity[i] * ev[tv] : 0;
      sum += raw[i] + rawV[i];
    }
    if (sum <= 0) {
      series[entry].daily[t] = cases;
      continue;
    }
    for (let i = 0; i < k; i++) {
      const share = (raw[i] + rawV[i]) / sum;
      series[i].daily[t] = Math.round(cases * share);
      series[i].variant[t] = raw[i] + rawV[i] > 0 ? rawV[i] / (raw[i] + rawV[i]) : 0;
    }
  }
  const deathShare = total.deaths;
  series.forEach((s) => {
    finishSeries(s, null);
    // Deaths follow cases: the region's share of the country's cases so far.
    for (let t = 0; t < DAYS; t++) s.deaths[t] = total.cum[t] > 0 ? Math.round((deathShare[t] * s.cum[t]) / total.cum[t]) : 0;
  });
  const first = series.map((s) => s.daily.findIndex((v) => v > 0));
  return { country, ids: entities.map((e) => e.id), names: entities.map((e) => e.label), series, first };
}
