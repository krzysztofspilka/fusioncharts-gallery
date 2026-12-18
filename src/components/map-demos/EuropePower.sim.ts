/**
 * The European power model: weather, demand, a merit-order market in each country and a
 * coupled market that moves power across borders until prices settle or the lines are full.
 *
 * Everything is a pure function of the hour, so history can be replayed, the scrubber can
 * jump anywhere and the forecast is the same model run on noisy weather.
 */

import { COUNTRIES, COUNTRY_INDEX, LINES, PASSENGERS, type CountryDef } from "./EuropePower.geo";

export const SOURCES = ["nuclear", "hydro", "wind", "solar", "other", "gas", "coal"] as const;
export type Source = (typeof SOURCES)[number];

export const SOURCE_LABEL: Record<Source, string> = {
  nuclear: "Nuclear",
  hydro: "Hydro",
  wind: "Wind",
  solar: "Solar",
  other: "Biomass and other",
  gas: "Gas",
  coal: "Coal",
};

/** Hour 0 is Monday 14 December 2026, 00:00 CET. */
export const START_HOUR = 3 * 24 + 12;
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function hourLabel(h: number): string {
  const hh = Math.floor(h);
  const day = Math.floor(hh / 24);
  return `${DAY_NAMES[((day % 7) + 7) % 7]} ${14 + day} Dec ${String(((hh % 24) + 24) % 24).padStart(2, "0")}:00`;
}

export function clockLabel(h: number): string {
  return `${String(((Math.floor(h) % 24) + 24) % 24).padStart(2, "0")}:00`;
}

/* Weather. */

const RAD = Math.PI / 180;
const DECLINATION = -23.35 * RAD;

function hash(n: number): number {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Smooth noise around zero, roughly within ±1. */
function wobble(seed: number, x: number): number {
  let v = 0;
  const periods = [61, 27, 13];
  const amps = [0.55, 0.3, 0.15];
  for (let k = 0; k < 3; k++) v += amps[k] * Math.sin((2 * Math.PI * x) / periods[k] + hash(seed * 7 + k) * 6.283);
  return v;
}

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** How strongly the scenario's storm reaches each country, 0 to 1. */
const STORM: Record<string, number> = {
  UK: 1, IE: 1, DK: 1, NL: 1, BE: 0.9, DE: 0.95, NO: 0.8, SE: 0.85, FI: 0.55, EE: 0.7, LV: 0.7, LT: 0.75, PL: 0.85, FR: 0.3, CZ: 0.5, AT: 0.3, CH: 0.1, SK: 0.3, HU: 0.2,
};

/** Hours after the scenario starts that the front reaches a country, moving west to east. */
function frontDelay(lon: number): number {
  return Math.max(0, (lon + 8) / 7);
}

/** 0 to 1: how far the storm has built over a country at hour h. */
function stormAt(c: CountryDef, h: number, storm: number | null): number {
  if (storm === null) return 0;
  const amp = STORM[c.code] ?? 0;
  if (!amp) return 0;
  const t = h - storm - 1 - frontDelay(c.lon);
  return amp * smooth(t / 4) * (1 - smooth((t - 14) / 8));
}

/** A spell of calm, cold high pressure over the north around the start. */
function calm(c: CountryDef, h: number): number {
  const north = c.lat > 47 ? 1 : 0.45;
  return 1 - 0.62 * north * Math.exp(-(((h - 96) / 30) ** 2));
}

function windCf(c: CountryDef, h: number, storm: number | null, err: number): number {
  const lag = (c.lon + 10) * 0.6;
  const base = c.windCf * Math.exp(0.55 * wobble(100 + Math.round(c.lat / 6), h - lag)) * calm(c, h);
  const cf = Math.min(0.8, Math.max(0.03, base * (1 + err)));
  return cf + (0.72 - cf) * stormAt(c, h, storm);
}

function sunHeight(lat: number, lon: number, h: number): number {
  const utc = (((h % 24) + 24) % 24) - 1;
  const solarTime = utc + lon / 15;
  const ha = (solarTime - 12) * 15 * RAD;
  const p = lat * RAD;
  return Math.sin(p) * Math.sin(DECLINATION) + Math.cos(p) * Math.cos(DECLINATION) * Math.cos(ha);
}

function solarCf(c: CountryDef, h: number, err: number): number {
  const s = sunHeight(c.lat, c.lon, h);
  if (s <= 0) return 0;
  const cloud = 0.62 + 0.38 * (0.5 + 0.5 * wobble(300 + COUNTRY_INDEX.get(c.code)!, h / 2));
  return Math.min(0.75, 1.12 * c.clear * cloud * s ** 1.1 * (1 + err));
}

/* Demand. */

const PROFILE = [0.82, 0.78, 0.76, 0.75, 0.76, 0.8, 0.88, 0.97, 1.03, 1.05, 1.05, 1.04, 1.02, 1.0, 0.99, 0.99, 1.03, 1.1, 1.12, 1.09, 1.04, 0.98, 0.92, 0.87];
const PROFILE_MEAN = PROFILE.reduce((a, b) => a + b, 0) / PROFILE.length;
const NORDIC = new Set(["NO", "SE", "FI"]);

function demandAt(c: CountryDef, h: number, err: number): number {
  const local = (((Math.floor(h) + c.tz) % 24) + 24) % 24;
  // France heats water overnight, so its nights stay high and its evening peak is sharp.
  const swing = NORDIC.has(c.code) ? 0.6 : c.code === "FR" ? 0.8 : 1;
  const shape = 1 + (PROFILE[local] / PROFILE_MEAN - 1) * swing;
  const day = Math.floor(h / 24) % 7;
  const weekend = day === 5 ? 0.93 : day === 6 ? 0.88 : 1;
  const cold = c.lat > 47 ? 1 + 0.05 * Math.exp(-(((h - 96) / 30) ** 2)) : 1;
  const boilers = c.code === "FR" && (local >= 23 || local <= 4) ? 1.07 : 1;
  return c.demand * shape * weekend * cold * boilers * (1 + err);
}

/* Supply curves. */

type BlockKind = "wind" | "solar" | "ror" | "res" | "nuc" | "nucflex" | "lig" | "ligflex" | "hard" | "ccgt" | "peak" | "bio" | "bioflex" | "oil";

const BLOCK_SOURCE: Record<BlockKind, Source> = {
  wind: "wind",
  solar: "solar",
  ror: "hydro",
  res: "hydro",
  nuc: "nuclear",
  nucflex: "nuclear",
  lig: "coal",
  ligflex: "coal",
  hard: "coal",
  ccgt: "gas",
  peak: "gas",
  bio: "other",
  bioflex: "other",
  oil: "other",
};

/** Life-cycle emission factors, gCO₂ per kWh. */
const EMISSION: Record<BlockKind, number> = {
  wind: 11,
  solar: 45,
  ror: 24,
  res: 24,
  nuc: 12,
  nucflex: 12,
  lig: 1050,
  ligflex: 1050,
  hard: 820,
  ccgt: 490,
  peak: 620,
  bio: 230,
  bioflex: 230,
  oil: 720,
};

const RENEWABLE: Record<Source, boolean> = { nuclear: false, hydro: true, wind: true, solar: true, other: true, gas: false, coal: false };

const GAS_ADJUST: Record<string, number> = { UK: 7, IT: 3, ES: -2, GR: 3, IE: 4 };

interface Curve {
  kinds: BlockKind[];
  caps: number[];
  costs: number[];
  /** Cumulative capacity at the end of each block. */
  ends: number[];
}

function curveFor(c: CountryDef, wind: number, solar: number, demand: number): Curve {
  const nucAvail = c.nuclear * (c.code === "FR" ? 0.75 : 0.92);
  const lig = c.coal * c.lignite * 0.85;
  const hard = c.coal * (1 - c.lignite) * 0.85;
  const blocks: [BlockKind, number, number][] = [
    ["wind", c.wind * wind, -3],
    ["solar", c.solar * solar, -2],
    ["ror", c.hydro * c.ror * 0.5, 0],
    ["bio", c.other * 0.5, 2],
    ["nuc", nucAvail * 0.68, 6],
    ["lig", lig * 0.35, -4],
    ["nucflex", nucAvail * 0.32, 38],
    ["res", c.hydro * (1 - c.ror) * 0.85, c.water],
    ["ligflex", lig * 0.65, c.ets ? 82 : 30],
    ["bioflex", c.other * 0.15, 72],
    ["hard", hard, c.ets ? 102 : 48],
    ["ccgt", c.gas * 0.65, 90 + (GAS_ADJUST[c.code] ?? 0)],
    ["peak", c.gas * 0.25, 148],
    ["oil", Math.max(0.05, demand * 0.04), 280],
  ];
  const live = blocks.filter((b) => b[1] > 1e-4).sort((a, b) => a[2] - b[2]);
  const kinds = live.map((b) => b[0]);
  const caps = live.map((b) => b[1]);
  const costs = live.map((b) => b[2]);
  const ends: number[] = [];
  let sum = 0;
  for (const cap of caps) {
    sum += cap;
    ends.push(sum);
  }
  return { kinds, caps, costs, ends };
}

/**
 * Price at which the country's plants produce q GW. Each block's price creeps up across the
 * block, then climbs to the next block's cost over its last few percent. Continuous and rising,
 * so the coupled market settles.
 */
function priceAt(curve: Curve, q: number): number {
  const { caps, costs, ends } = curve;
  const n = caps.length;
  if (q <= 0) return costs[0] + q * 25;
  for (let i = 0; i < n; i++) {
    if (q <= ends[i]) {
      const c = costs[i];
      const next = i + 1 < n ? costs[i + 1] : c * 1.4 + 40;
      const top = Math.min(next, c + Math.max(3, Math.abs(c) * 0.12));
      const frac = 1 - (ends[i] - q) / caps[i];
      return frac < 0.92 ? c + (top - c) * (frac / 0.92) : top + (next - top) * ((frac - 0.92) / 0.08);
    }
  }
  return costs[n - 1] * 1.4 + 40 + (q - ends[n - 1]) * 120;
}

/* The coupled market. */

export interface CountryFrame {
  demand: number;
  gen: Record<Source, number>;
  total: number;
  /** Exports minus imports, GW. */
  net: number;
  imports: number;
  exports: number;
  price: number;
  /** Carbon intensity of what the country consumes, gCO₂/kWh. */
  ci: number;
  /** Carbon intensity of what it produces. */
  ciProd: number;
  /** Renewable share of consumption, %. */
  ren: number;
  top: Source;
  /** Wind and solar capacity factors this hour, for the forecast notes. */
  windCf: number;
  solarCf: number;
  storm: number;
}

export interface Frame {
  h: number;
  /** Hours ahead of the issue time, 0 for actuals. */
  lead: number;
  countries: CountryFrame[];
  /** GW per line, positive from a to b. */
  flows: number[];
  europe: { demand: number; gen: Record<Source, number>; ci: number; ren: number; price: number; exchanged: number };
  /** Passengers' carbon intensity, renewable share and price, by entity id. */
  passengers: Record<string, { ci: number; ren: number; price: number }>;
}

/** €/MWh of price difference per GW of flow. */
const SPREAD = 1.5;

const LINE_A = LINES.map((l) => COUNTRY_INDEX.get(l.a)!);
const LINE_B = LINES.map((l) => COUNTRY_INDEX.get(l.b)!);

function zeroGen(): Record<Source, number> {
  return { nuclear: 0, hydro: 0, wind: 0, solar: 0, other: 0, gas: 0, coal: 0 };
}

interface ForecastNoise {
  issue: number;
  lead: number;
}

function solve(h: number, storm: number | null, fc: ForecastNoise | null): Frame {
  const n = COUNTRIES.length;
  const curves: Curve[] = [];
  const demand: number[] = [];
  const wcf: number[] = [];
  const scf: number[] = [];
  const storms: number[] = [];
  const spread = fc ? Math.min(1, fc.lead / 72) ** 0.8 : 0;
  for (let i = 0; i < n; i++) {
    const c = COUNTRIES[i];
    const ew = fc ? 0.38 * spread * wobble(9000 + i * 13 + fc.issue, h / 3) : 0;
    const es = fc ? 0.3 * spread * wobble(7000 + i * 17 + fc.issue, h / 2) : 0;
    const ed = fc ? 0.035 * spread * wobble(5000 + i * 11 + fc.issue, h) : 0;
    wcf.push(windCf(c, h, storm, ew));
    scf.push(solarCf(c, h, es));
    storms.push(stormAt(c, h, storm));
    demand.push(demandAt(c, h, ed));
    curves.push(curveFor(c, wcf[i], scf[i], demand[i]));
  }

  const flows = new Float64Array(LINES.length);
  const q = demand.slice();
  for (let sweep = 0; sweep < 16; sweep++) {
    for (let l = 0; l < LINES.length; l++) {
      const a = LINE_A[l];
      const b = LINE_B[l];
      const f0 = flows[l];
      const qa = q[a] - f0;
      const qb = q[b] + f0;
      let lo = -LINES[l].ba;
      let hi = LINES[l].ab;
      // A small cost per GW on every line spreads power over parallel paths, the way real flows split, so each line's flow is well defined.
      const gap = (f: number) => priceAt(curves[a], qa + f) - priceAt(curves[b], qb - f) + SPREAD * f;
      let f: number;
      if (gap(hi) <= 0) f = hi;
      else if (gap(lo) >= 0) f = lo;
      else {
        for (let k = 0; k < 18; k++) {
          const mid = (lo + hi) / 2;
          if (gap(mid) > 0) hi = mid;
          else lo = mid;
        }
        f = (lo + hi) / 2;
      }
      flows[l] = f;
      q[a] = qa + f;
      q[b] = qb - f;
    }
  }

  const countries: CountryFrame[] = [];
  const emitProd: number[] = [];
  const renProd: number[] = [];
  const imports = new Array(n).fill(0);
  const exports = new Array(n).fill(0);
  for (let l = 0; l < LINES.length; l++) {
    const f = flows[l];
    if (f >= 0) {
      exports[LINE_A[l]] += f;
      imports[LINE_B[l]] += f;
    } else {
      exports[LINE_B[l]] -= f;
      imports[LINE_A[l]] -= f;
    }
  }
  for (let i = 0; i < n; i++) {
    const curve = curves[i];
    const gen = zeroGen();
    let emit = 0;
    let left = Math.max(0, q[i]);
    for (let k = 0; k < curve.caps.length && left > 0; k++) {
      const take = Math.min(left, curve.caps[k]);
      left -= take;
      gen[BLOCK_SOURCE[curve.kinds[k]]] += take;
      emit += take * EMISSION[curve.kinds[k]];
    }
    const total = Math.max(1e-6, q[i]);
    emitProd.push(emit / total);
    let ren = 0;
    for (const s of SOURCES) if (RENEWABLE[s]) ren += gen[s];
    renProd.push(ren / total);
    let top: Source = "gas";
    let best = -1;
    for (const s of SOURCES) {
      if (gen[s] > best) {
        best = gen[s];
        top = s;
      }
    }
    countries.push({
      demand: demand[i],
      gen,
      total: q[i],
      net: q[i] - demand[i],
      imports: imports[i],
      exports: exports[i],
      price: priceAt(curve, q[i]),
      ci: 0,
      ciProd: emitProd[i],
      ren: 0,
      top,
      windCf: wcf[i],
      solarCf: scf[i],
      storm: storms[i],
    });
  }

  // Flow tracing: each country's power pool mixes its own production with its imports, and exports
  // leave with the pool's mix. A few passes carry power through transit countries.
  let poolEmit = emitProd.slice();
  let poolRen = renProd.slice();
  for (let pass = 0; pass < 4; pass++) {
    const inEmit = new Array(n).fill(0);
    const inRen = new Array(n).fill(0);
    for (let l = 0; l < LINES.length; l++) {
      const f = flows[l];
      const from = f >= 0 ? LINE_A[l] : LINE_B[l];
      const to = f >= 0 ? LINE_B[l] : LINE_A[l];
      inEmit[to] += Math.abs(f) * poolEmit[from];
      inRen[to] += Math.abs(f) * poolRen[from];
    }
    poolEmit = poolEmit.map((_, i) => (Math.max(0, q[i]) * emitProd[i] + inEmit[i]) / Math.max(1e-6, Math.max(0, q[i]) + imports[i]));
    poolRen = poolRen.map((_, i) => (Math.max(0, q[i]) * renProd[i] + inRen[i]) / Math.max(1e-6, Math.max(0, q[i]) + imports[i]));
  }
  for (let i = 0; i < n; i++) {
    countries[i].ci = poolEmit[i];
    countries[i].ren = 100 * poolRen[i];
  }

  const eGen = zeroGen();
  let eDemand = 0;
  let eEmit = 0;
  let eRen = 0;
  let ePrice = 0;
  for (const c of countries) {
    for (const s of SOURCES) eGen[s] += c.gen[s];
    eDemand += c.demand;
    eEmit += c.ci * c.demand;
    eRen += c.ren * c.demand;
    ePrice += c.price * c.demand;
  }
  let exchanged = 0;
  for (let l = 0; l < LINES.length; l++) exchanged += Math.abs(flows[l]);

  const passengers: Frame["passengers"] = {};
  for (const p of PASSENGERS) {
    let ci = 0;
    let ren = 0;
    let price = 0;
    let w = 0;
    for (const [code, share] of p.parents) {
      const c = countries[COUNTRY_INDEX.get(code)!];
      ci += c.ci * share;
      ren += c.ren * share;
      price += c.price * share;
      w += share;
    }
    // Their own plants: gas on Malta, small hydro and waste elsewhere.
    const ownCi = p.id === "025" ? 520 : 60;
    const ownRen = p.id === "025" ? 12 : 85;
    ci += ownCi * p.own;
    ren += ownRen * p.own;
    price = w > 0 ? price / w : 100;
    passengers[p.id] = { ci, ren, price };
  }

  return {
    h,
    lead: fc ? fc.lead : 0,
    countries,
    flows: Array.from(flows),
    europe: { demand: eDemand, gen: eGen, ci: eEmit / eDemand, ren: eRen / eDemand, price: ePrice / eDemand, exchanged },
    passengers,
  };
}

/* Frames, cached: each one is solved once. */

const cache = new Map<string, Frame>();

/** The actual frame for hour h, with a storm that started at `storm` (or none). */
export function frameAt(h: number, storm: number | null): Frame {
  const key = `a${h}|${storm ?? "-"}`;
  let f = cache.get(key);
  if (!f) {
    f = solve(h, storm, null);
    remember(key, f);
  }
  return f;
}

/** The forecast for hour `issue + lead`, as issued at hour `issue`. */
export function forecastAt(issue: number, lead: number, storm: number | null): Frame {
  if (lead <= 0) return frameAt(issue, storm);
  const key = `f${issue}|${lead}|${storm ?? "-"}`;
  let f = cache.get(key);
  if (!f) {
    // The forecast sees the storm coming, but the timing is a little off.
    const shifted = storm === null ? null : storm + Math.min(2, lead / 30) * (hash(issue + 77) - 0.4);
    f = solve(issue + lead, shifted, { issue, lead });
    remember(key, f);
  }
  return f;
}

function remember(key: string, f: Frame) {
  if (cache.size > 600) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(key, f);
}

/* Things worth telling the reader about, found by comparing each hour with the one before. */

type EventLevel = "normal" | "watch" | "critical";

export interface GridEvent {
  id: string;
  h: number;
  level: EventLevel;
  title: string;
  detail: string;
  /** Country to select when the reader clicks it. */
  code?: string;
}

const BIG = new Set(["DE", "FR", "UK", "PL", "IT", "ES", "NL", "DK"]);
/** The border everyone watches: when it turns, it leads the list. */
const KEY_LINES = new Set(LINES.flatMap((l, i) => ((l.a === "FR" && l.b === "DE") || (l.a === "DE" && l.b === "FR") ? [i] : [])));

/** Lines whose flow changed direction between two frames, both sides at least 0.3 GW. */
export function reversedBetween(prev: Frame, next: Frame): number[] {
  const out: number[] = [];
  for (let l = 0; l < LINES.length; l++) {
    const a = prev.flows[l];
    const b = next.flows[l];
    if (Math.abs(a) >= 0.3 && Math.abs(b) >= 0.3 && Math.sign(a) !== Math.sign(b)) out.push(l);
  }
  return out;
}
const RANK: Record<EventLevel, number> = { critical: 0, watch: 1, normal: 2 };

/** At most four per hour: price spikes first, then the biggest reversals, then milestones. */
export function eventsBetween(prev: Frame, next: Frame): GridEvent[] {
  const out: (GridEvent & { weight: number })[] = [];
  const h = next.h;
  // Only the biggest reversal each hour makes the list, and the France and Germany border comes first.
  const turns = reversedBetween(prev, next)
    .filter((l) => Math.abs(next.flows[l]) >= 0.6 || KEY_LINES.has(l))
    .sort((x, y) => Math.abs(next.flows[y]) + (KEY_LINES.has(y) ? 10 : 0) - Math.abs(next.flows[x]) - (KEY_LINES.has(x) ? 10 : 0));
  if (turns.length) {
    const l = turns[0];
    const b = next.flows[l];
    const line = LINES[l];
    const from = b > 0 ? line.a : line.b;
    const to = b > 0 ? line.b : line.a;
    const fromName = COUNTRIES[COUNTRY_INDEX.get(from)!].name;
    const toName = COUNTRIES[COUNTRY_INDEX.get(to)!].name;
    const more = turns.length > 1 ? `. ${turns.length - 1} more ${turns.length === 2 ? "line" : "lines"} turned this hour` : "";
    out.push({ id: `rev-${h}-${l}`, h, level: "watch", weight: Math.abs(b) + (KEY_LINES.has(l) ? 10 : 0), title: `Flow reversed: ${fromName} to ${toName}`, detail: `${fmtMw(Math.abs(b))} now flowing the other way${more}`, code: from });
  }
  COUNTRIES.forEach((c, i) => {
    const p = prev.countries[i];
    const q = next.countries[i];
    if (q.price < 0 && p.price >= 0) out.push({ id: `neg-${h}-${c.code}`, h, level: "watch", weight: 1, title: `Negative price in ${c.name}`, detail: `${Math.round(q.price)} €/MWh as wind outruns demand`, code: c.code });
    if (q.price >= 180 && p.price < 180) out.push({ id: `spike-${h}-${c.code}`, h, level: "critical", weight: 1, title: `Price spike in ${c.name}`, detail: `${Math.round(q.price)} €/MWh with ${fmtGw(q.imports)} coming in`, code: c.code });
    if (BIG.has(c.code)) {
      for (const line of [200, 400]) {
        if (p.ci >= line + 8 && q.ci < line) out.push({ id: `clean-${h}-${c.code}-${line}`, h, level: "normal", weight: 0.5, title: `${c.name} drops below ${line} g`, detail: `Carbon intensity ${Math.round(q.ci)} gCO₂/kWh`, code: c.code });
        if (p.ci < line - 8 && q.ci >= line) out.push({ id: `dirty-${h}-${c.code}-${line}`, h, level: "watch", weight: 0.5, title: `${c.name} rises above ${line} g`, detail: `Carbon intensity ${Math.round(q.ci)} gCO₂/kWh`, code: c.code });
      }
    }
  });
  const solarPrev = prev.europe.gen.solar;
  const solarNext = next.europe.gen.solar;
  if (solarPrev >= 8 && solarNext < 8) out.push({ id: `sunset-${h}`, h, level: "normal", weight: 2, title: "Sunset across Europe", detail: `Solar output down to ${fmtGw(solarNext)}` });
  if (solarPrev < 8 && solarNext >= 8) out.push({ id: `sunrise-${h}`, h, level: "normal", weight: 2, title: "Solar output rising", detail: `${fmtGw(solarNext)} across Europe` });
  for (const line of [60, 100, 140]) {
    if (prev.europe.gen.wind < line && next.europe.gen.wind >= line) out.push({ id: `wind-${h}-${line}`, h, level: "normal", weight: 2, title: `Wind output passes ${line} GW`, detail: `${Math.round(next.europe.ren)}% of Europe's power is renewable` });
  }
  return out
    .sort((x, y) => RANK[x.level] - RANK[y.level] || y.weight - x.weight)
    .slice(0, 4)
    .map((e) => ({ id: e.id, h: e.h, level: e.level, title: e.title, detail: e.detail, code: e.code }));
}

export const fmtGw = (gw: number) => `${gw >= 10 ? Math.round(gw) : gw.toFixed(1)} GW`;
export const fmtMw = (gw: number) => `${Math.round(gw * 1000).toLocaleString("en-US")} MW`;
