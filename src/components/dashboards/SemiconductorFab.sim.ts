/**
 * Larkspur Fab 2: a fictional 300 mm wafer fab, simulated one minute at a time.
 *
 * Most of the fab is a pure function of time: tool states, chamber fault scores, lot measurements
 * and cleanroom readings come from seeded noise, so any window of history can be rebuilt on demand.
 * The state only carries what the fab decides: drift episodes, tool inhibits, holds, SPC violations,
 * lot results, alerts and one KPI sample a minute. Every step returns a new object and never edits
 * the old one, so React can call it twice and old states stay valid as replay frames.
 */
import type { Status } from "@/components/dashboards/kit";
import { rng } from "@/lib/data";

/* Time ------------------------------------------------------------------------------------- */

export const DAY = 1440;
/** t = 0 is midnight at the start of Thursday 17 December 2026. Times are simulated minutes. */
export const BASE_MS = Date.UTC(2026, 11, 17);
export const LIVE_START = 9 * 60 + 20;
export const LIVE_MS = 1000;
export const SCEN_MS = 250;
/** Simulated minutes per scenario tick: 8 minutes a second, so the scenario covers 12 hours in 90 s. */
export const SCEN_STEPS = 2;
const SCEN_LEN = 720;
const OPEN = 1e9;

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");
const dateOf = (t: number) => new Date(BASE_MS + Math.round(t) * 60000);

export function clock(t: number): string {
  const d = dateOf(t);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
export function dayClock(t: number): string {
  return `${DAYS[dateOf(t).getUTCDay()]} ${clock(t)}`;
}
export function dateLabel(t: number): string {
  const d = dateOf(t);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
export function stamp(t: number): string {
  const d = dateOf(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
/** Simulated minute of a FusionTime timestamp in milliseconds. */
export const minuteOfMs = (ms: number) => (ms - BASE_MS) / 60000;

/* Noise ------------------------------------------------------------------------------------ */

function mix(h: number, v: number): number {
  h = Math.imul(h ^ (v | 0), 0x9e3779b1);
  return h ^ (h >>> 15);
}

/** A stable pseudo-random number in [0, 1) for a tuple of integers. */
function hash(a: number, b = 0, c = 0, d = 0): number {
  let h = 0x811c9dc5;
  h = mix(h, a);
  h = mix(h, b);
  h = mix(h, c);
  h = mix(h, d);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth noise in [0, 1] along x, one knot per unit. */
function vnoise(seed: number, x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const s = f * f * (3 - 2 * f);
  return hash(seed, i, 7) * (1 - s) + hash(seed, i + 1, 7) * s;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* The fab ---------------------------------------------------------------------------------- */

export const FAB = "Larkspur Fab 2";
export const LOT_WAFERS = 25;
const STARTS_PER_MONTH = 50000;
/** Minutes between lot completions: 50,000 wafer starts a month is about 66 lots a day. */
const LOT_GAP = DAY / ((STARTS_PER_MONTH * 12) / 365 / LOT_WAFERS);
const OUTS_PER_DAY = Math.round((STARTS_PER_MONTH * 12) / 365);

export interface Product {
  code: string;
  name: string;
  /** Usual die yield, %. */
  base: number;
  /** Usual cycle time, days. */
  ct: number;
  share: number;
}

export const PRODUCTS: Product[] = [
  { code: "AS", name: "Aster", base: 91.8, ct: 47.6, share: 0.45 },
  { code: "BR", name: "Brio", base: 89.4, ct: 51.2, share: 0.3 },
  { code: "CN", name: "Cinder", base: 93.6, ct: 43.9, share: 0.25 },
];

const pickProduct = (h: number) => (h < PRODUCTS[0].share ? 0 : h < PRODUCTS[0].share + PRODUCTS[1].share ? 1 : 2);

export interface Area {
  name: string;
  prefix: string;
  tools: number;
  chambers: number;
  /** The process step its chambers run in this model. */
  step: string;
}

/** 400 tools and 1,200 chambers. */
export const AREAS: Area[] = [
  { name: "Lithography", prefix: "LT", tools: 40, chambers: 1, step: "Gate litho" },
  { name: "Etch", prefix: "ET", tools: 72, chambers: 4, step: "Gate etch" },
  { name: "Deposition", prefix: "DP", tools: 64, chambers: 4, step: "Liner deposition" },
  { name: "CMP", prefix: "CM", tools: 32, chambers: 3, step: "Oxide CMP" },
  { name: "Implant", prefix: "IM", tools: 16, chambers: 1, step: "Well implant" },
  { name: "Diffusion", prefix: "DF", tools: 40, chambers: 3, step: "Gate oxide" },
  { name: "Wet clean", prefix: "WC", tools: 56, chambers: 4, step: "Pre-gate clean" },
  { name: "Metrology", prefix: "MT", tools: 80, chambers: 2, step: "Inline metrology" },
];

export interface Tool {
  area: number;
  name: string;
  chambers: number;
}

export const TOOLS: Tool[] = AREAS.flatMap((a, area) => Array.from({ length: a.tools }, (_, n) => ({ area, name: `${a.prefix}-${pad(n + 1)}`, chambers: a.chambers })));
const AREA_FIRST = AREAS.map((_, area) => TOOLS.findIndex((t) => t.area === area));
export const TOOL_COUNT = TOOLS.length;
export const CH_LETTERS = "ABCD";

/** A chamber key: tool index times four plus the chamber letter index. */
export const chamberOf = (tool: number, c: number) => tool * 4 + c;
export const toolOf = (ch: number) => ch >> 2;
export const chamberName = (ch: number) => `${TOOLS[ch >> 2].name} ${CH_LETTERS[ch & 3]}`;
const ALL_CHAMBERS: number[] = TOOLS.flatMap((t, i) => Array.from({ length: t.chambers }, (_, c) => chamberOf(i, c)));
export const CHAMBER_COUNT = ALL_CHAMBERS.length;

/** ET-14 chamber C, the chamber that drifts in the scenario. */
export const DRIFT_TOOL = AREA_FIRST[1] + 13;
export const DRIFT_CH = chamberOf(DRIFT_TOOL, 2);

export interface Bay {
  area: number;
  first: number;
  count: number;
  name: string;
  range: string;
}

/** Twelve tools to a bay. */
export const BAYS: Bay[] = AREAS.flatMap((a, area) => {
  const out: Bay[] = [];
  for (let i = 0; i < a.tools; i += 12) {
    const first = AREA_FIRST[area] + i;
    const count = Math.min(12, a.tools - i);
    out.push({ area, first, count, name: `${a.name} bay ${i / 12 + 1}`, range: `${TOOLS[first].name} to ${TOOLS[first + count - 1].name}` });
  }
  return out;
});
export const bayOfTool = (tool: number) => BAYS.findIndex((b) => tool >= b.first && tool < b.first + b.count);

/* Measurements ----------------------------------------------------------------------------- */

export interface Param {
  name: string;
  short: string;
  unit: string;
  target: number;
  sigma: number;
  digits: number;
}

export const PARAMS: Param[] = [
  { name: "Critical dimension", short: "CD", unit: "nm", target: 32, sigma: 0.42, digits: 2 },
  { name: "Overlay", short: "Overlay", unit: "nm", target: 0, sigma: 1.1, digits: 2 },
  { name: "Film thickness", short: "Thickness", unit: "nm", target: 120, sigma: 0.9, digits: 2 },
];

export const ucl = (p: Param) => p.target + 3 * p.sigma;
export const lcl = (p: Param) => p.target - 3 * p.sigma;

export type Rule = "beyond" | "trend" | "twoOfThree";
export const RULE_TEXT: Record<Rule, string> = { beyond: "Outside control limits", trend: "7 points in a row trending", twoOfThree: "2 of 3 points beyond 2 sigma" };
export type ToolState = "run" | "idle" | "eng" | "pm" | "down";
export const TOOL_STATES: ToolState[] = ["run", "idle", "eng", "pm", "down"];
export const STATE_LABEL: Record<ToolState, string> = { run: "Productive", idle: "Standby", eng: "Engineering", pm: "Scheduled down", down: "Unscheduled down" };

export type Sig = "random" | "edge" | "centre" | "ring";
export const SIG_LABEL: Record<Sig, string> = { random: "Random", edge: "Edge ring", centre: "Centre", ring: "Mid ring" };
const SIG_LOSS: Record<Sig, number> = { random: 0, edge: 18, centre: 12, ring: 11 };

interface Episode {
  id: number;
  ch: number;
  /** Which measurement it moves. */
  p: number;
  start: number;
  end: number;
  kind: "drift" | "shift";
  /** Sigma per minute for a drift, sigma for a shift. */
  size: number;
  offset: number;
  scen: boolean;
  /** Rules and fault levels already raised, so each alerts once. */
  flags: string[];
}

export interface Outage {
  id: number;
  ch: number;
  from: number;
  to: number;
  kind: "inhibit" | "clean" | "qual";
  scen: boolean;
}

interface Hold {
  id: number;
  lot: string;
  product: number;
  t: number;
  reason: string;
  ch: number;
  until: number;
  scen: boolean;
}

export interface Violation {
  id: number;
  t: number;
  ch: number;
  p: number;
  k: number;
  rule: Rule;
  until: number;
  scen: boolean;
}

interface LotRef {
  ch: number;
  k: number;
}

interface FabEvent {
  id: number;
  t: number;
  status: Status;
  title: string;
  detail: string;
  ch: number | null;
  lot: LotRef | null;
  key: string;
}

export interface LotRec {
  id: string;
  t: number;
  product: number;
  yield: number;
  base: number;
  sig: Sig;
  sev: number;
  /** Process step, tool and chamber the lot's failure signature traces to. */
  step: string;
  ch: number;
  /** Cycle time in days for lots that left the fab, null for lots tested early. */
  ct: number | null;
  wafers: number;
  exc: boolean;
  seed: number;
}

interface Sample {
  t: number;
  k: number[];
}

interface Scenario {
  start: number;
  /** First drifted lot. */
  t1: number;
  ep: number;
  stage: number;
}

export interface Fab {
  seed: number;
  t: number;
  outs: number;
  nextLot: number;
  lots: LotRec[];
  holds: Hold[];
  episodes: Episode[];
  outages: Outage[];
  violations: Violation[];
  events: FabEvent[];
  samples: Sample[];
  scraps: { t: number; wafers: number }[];
  bursts: { t: number; type: number; n: number }[];
  backlog: number;
  scenario: Scenario | null;
  id: number;
}

/* Tools and chambers ----------------------------------------------------------------------- */

function baseToolState(tool: number, t: number): ToolState {
  if (tool === DRIFT_TOOL) return "run";
  const block = Math.floor((t + hash(tool, 11) * 240) / 240);
  const h = hash(tool, block, 12);
  if (h < 0.022) return "down";
  if (h < 0.062) return "pm";
  if (h < 0.108) return "eng";
  if (h < 0.26) return "idle";
  return "run";
}

function outageOn(f: Fab, tool: number, t: number): Outage | null {
  for (const o of f.outages) if (toolOf(o.ch) === tool && t >= o.from && t < o.to) return o;
  return null;
}

export function toolState(f: Fab, tool: number, t: number): ToolState {
  const o = outageOn(f, tool, t);
  if (o) return o.kind === "qual" ? "eng" : "down";
  return baseToolState(tool, t);
}

/** True while the tool is inhibited, down or in engineering, so the chamber runs no product lots. */
function chamberIdle(f: Fab, ch: number, t: number): boolean {
  const s = toolState(f, toolOf(ch), t);
  return s === "down" || s === "pm" || s === "eng";
}

export const isInhibited = (f: Fab, tool: number, t: number) => outageOn(f, tool, t)?.kind === "inhibit";

/** Minutes between product lots on a chamber. */
const period = (ch: number) => (ch === DRIFT_CH ? 12 : 6 + Math.floor(hash(ch, 21) * 4));
const phaseOf = (ch: number) => Math.floor(hash(ch, 22) * period(ch));
const slotTime = (ch: number, k: number) => phaseOf(ch) + k * period(ch);
const slotAt = (ch: number, t: number) => Math.floor((t - phaseOf(ch)) / period(ch));

function driftZ(e: Episode, t: number): number {
  return e.offset + e.size * (t - e.start);
}

function shiftOf(f: Fab, ch: number, p: number, t: number): { z: number; drifting: boolean } {
  let z = 0;
  let drifting = false;
  for (const e of f.episodes) {
    if (e.ch !== ch || e.p !== p || t < e.start || t >= e.end) continue;
    if (e.kind === "drift") {
      z += driftZ(e, t);
      drifting = true;
    } else z += e.size * Math.min(1, (t - e.start) / 20);
  }
  return { z, drifting };
}

const noise = (ch: number, k: number, p: number) => (hash(ch, k, p, 1) + hash(ch, k, p, 2) + hash(ch, k, p, 3) + hash(ch, k, p, 4) - 2) * 1.3;

export interface Point {
  ch: number;
  k: number;
  t: number;
  lot: string;
  product: number;
  z: number[];
  v: number[];
}

/** The lot a chamber ran in slot k and its three measurements, or null if the chamber was idle. */
export function pointAt(f: Fab, ch: number, k: number): Point | null {
  const t = slotTime(ch, k);
  if (chamberIdle(f, ch, t)) return null;
  const z = [0, 1, 2].map((p) => {
    const s = shiftOf(f, ch, p, t);
    return s.z + noise(ch, k, p) * (s.drifting ? 0.1 : 1);
  });
  const product = pickProduct(hash(ch, k, 31));
  return {
    ch,
    k,
    t,
    lot: `${PRODUCTS[product].code}-${10000 + Math.floor(hash(ch, k, 32) * 89990)}`,
    product,
    z,
    v: z.map((x, p) => PARAMS[p].target + x * PARAMS[p].sigma),
  };
}

/** Every lot a chamber ran between two times, oldest first. */
export function pointsBetween(f: Fab, ch: number, from: number, to: number): Point[] {
  const out: Point[] = [];
  for (let k = slotAt(ch, from) + 1; slotTime(ch, k) <= to; k++) {
    const p = pointAt(f, ch, k);
    if (p) out.push(p);
  }
  return out;
}

/** The last `n` lots a chamber ran up to time t, oldest first. */
export function lastPoints(f: Fab, ch: number, t: number, n: number): Point[] {
  const out: Point[] = [];
  for (let k = slotAt(ch, t), guard = 0; out.length < n && guard < n * 8; k--, guard++) {
    const p = pointAt(f, ch, k);
    if (p) out.unshift(p);
  }
  return out;
}

/** Failure signature a lot carries out of this chamber. */
function lotSignature(f: Fab, pt: Point): { sig: Sig; sev: number } {
  const drift = f.episodes.some((e) => e.ch === pt.ch && e.kind === "drift" && pt.t >= e.start && pt.t < e.end);
  if (drift) return { sig: "edge", sev: clamp((pt.z[0] - 0.6) / 2.4, 0, 1) };
  const h = hash(pt.ch, pt.k, 33);
  const sev = 0.12 + hash(pt.ch, pt.k, 34) * 0.25;
  if (h < 0.04) return { sig: "edge", sev };
  if (h < 0.08) return { sig: "centre", sev };
  if (h < 0.12) return { sig: "ring", sev };
  return { sig: "random", sev: 0 };
}

function lotYield(base: number, sig: Sig, sev: number, seed: number): number {
  return clamp(base + (hash(seed, 3) + hash(seed, 4) + hash(seed, 5) - 1.5) * 2.4 - SIG_LOSS[sig] * sev, 40, 99.5);
}

const lotSeed = (ch: number, k: number) => Math.floor(hash(ch, k, 35) * 2147483647);

/** Fault detection score, 0 to 100. Watch from 50; at 70 the tool is inhibited. */
export function faultAt(f: Fab, ch: number, t: number): number {
  let v: number;
  if (ch === DRIFT_CH) v = 12 + 2 * vnoise(ch * 3 + 1, t / 60);
  else {
    v = 7 + 24 * vnoise(ch * 3 + 1, t / 150) + 7 * vnoise(ch * 3 + 2, t / 23);
    if (hash(ch, 51) < 0.03) v += 16;
  }
  for (const e of f.episodes) {
    if (e.ch !== ch || t < e.start || t >= e.end) continue;
    v += e.kind === "drift" ? 16 * Math.max(0, driftZ(e, t)) : 9 * e.size * Math.min(1, (t - e.start) / 20);
  }
  for (const o of f.outages) if (o.ch === ch && o.kind === "clean" && t >= o.to && t < o.to + 360) v -= 6 * (1 - (t - o.to) / 360);
  return clamp(v, 0, 100);
}

export const FAULT_WATCH = 50;
export const FAULT_CRITICAL = 70;
export const faultStatus = (v: number): Status => (v >= FAULT_CRITICAL ? "critical" : v >= FAULT_WATCH ? "watch" : "normal");

/* Lots leaving the fab --------------------------------------------------------------------- */

const lotTime = (n: number) => Math.floor(n * LOT_GAP + hash(n, 41) * 8);

/** Two past excursions so the 30-day trend has a story: a CMP head and a deposition chamber. */
const PAST = [
  { from: -23 * DAY + 300, to: -23 * DAY + 900, sig: "centre" as Sig, ch: chamberOf(AREA_FIRST[3] + 6, 1) },
  { from: -9 * DAY - 200, to: -9 * DAY + 260, sig: "ring" as Sig, ch: chamberOf(AREA_FIRST[2] + 40, 0) },
];
const SIG_AREA: Record<Sig, number[]> = { edge: [1], centre: [3], ring: [2], random: [4, 6] };

function lotAt(n: number): LotRec {
  const t = lotTime(n);
  const product = pickProduct(hash(n, 42));
  const seed = Math.floor(hash(n, 40) * 2147483647);
  const h = hash(n, 43);
  let sig: Sig = h < 0.02 ? "edge" : h < 0.04 ? "centre" : h < 0.06 ? "ring" : "random";
  let sev = sig === "random" ? 0 : 0.22 + hash(n, 44) * 0.45;
  let ch = -1;
  let exc = false;
  for (const past of PAST) {
    if (t >= past.from && t < past.to && hash(n, 45) < 0.55) {
      sig = past.sig;
      sev = 0.45 + hash(n, 46) * 0.5;
      ch = past.ch;
      exc = true;
    }
  }
  const base = PRODUCTS[product].base;
  const y = lotYield(base, sig, sev, seed);
  if (ch < 0) {
    const areas = SIG_AREA[sig];
    const area = areas[Math.floor(hash(n, 47) * areas.length)];
    const tool = AREA_FIRST[area] + Math.floor(hash(n, 48) * AREAS[area].tools);
    ch = chamberOf(tool, Math.floor(hash(n, 49) * AREAS[area].chambers));
    if (ch === DRIFT_CH) ch = chamberOf(tool, 0);
  }
  const hc = hash(n, 50);
  const ct = PRODUCTS[product].ct + (hash(n, 51) + hash(n, 52) - 1) * 4 + (hc < 0.05 ? -9 : hc > 0.95 ? 7 : 0);
  return {
    id: `${PRODUCTS[product].code}-${60000 + n}`,
    t,
    product,
    yield: y,
    base,
    sig,
    sev,
    step: AREAS[TOOLS[toolOf(ch)].area].step,
    ch,
    ct: +ct.toFixed(1),
    wafers: hash(n, 53) < 0.05 ? 24 : 25,
    exc,
    seed,
  };
}

/** True when a lot lost more than 3 points of die yield against its product's usual yield. */
export const failing = (l: { yield: number; base: number }) => l.yield < l.base - 3;

/* Layers, cleanroom, defects --------------------------------------------------------------- */

export const LAYERS = ["Isolation", "Well", "Gate", "Spacer", "Contact", "Metal 1", "Via 1", "Metal 2", "Via 2", "Top metal"];
export const LAYER_TARGET = [7200, 7800, 8800, 7600, 8400, 8200, 7400, 8000, 7200, 8600];
const GATE = 2;

export function wipByLayer(f: Fab, t: number): number[] {
  const held = f.holds.filter((h) => h.scen).length * LOT_WAFERS;
  return LAYER_TARGET.map((target, i) => {
    let v = target * (1 + 0.075 * (vnoise(300 + i, t / 200) * 2 - 1));
    if (i === GATE) v += f.backlog + held;
    if (i === GATE + 1) v -= f.backlog * 0.7;
    return Math.round(v);
  });
}

export const CLEAN_BAYS = ["Litho", "Etch", "Thin film", "Diffusion"];
const CLEAN_BASE = [1900, 2600, 2300, 2100];
export const PARTICLE_WATCH = 7000;
export const PARTICLE_LIMIT = 10000;
export const TEMP_SET = 22;
export const RH_SET = 43.5;

export interface Clean {
  particles: number;
  temp: number;
  rh: number;
}

/** Cleanroom readings for a bay: particles of 0.1 µm and larger per m³, °C and % relative humidity. */
export function cleanAt(f: Fab, bay: number, t: number): Clean {
  let particles = CLEAN_BASE[bay] * (0.78 + 0.44 * vnoise(400 + bay, t / 18)) + 260 * (hash(bay, Math.floor(t), 401) - 0.5);
  if (bay === 1) {
    for (const o of f.outages) {
      if (o.kind !== "clean" || TOOLS[toolOf(o.ch)].area !== 1) continue;
      const s = t - o.from;
      if (s >= 0 && s < 50) particles += 5600 * Math.sin((Math.PI * s) / 50) ** 2;
    }
  }
  return {
    particles: Math.round(particles),
    temp: +(TEMP_SET + 0.075 * (vnoise(410 + bay, t / 40) * 2 - 1)).toFixed(3),
    rh: +(RH_SET + 1.1 * (vnoise(420 + bay, t / 70) * 2 - 1)).toFixed(2),
  };
}

export const particleStatus = (v: number): Status => (v >= PARTICLE_LIMIT ? "critical" : v >= PARTICLE_WATCH ? "watch" : "normal");
export const tempStatus = (v: number): Status => (Math.abs(v - TEMP_SET) > 0.1 ? "watch" : "normal");
export const rhStatus = (v: number): Status => (Math.abs(v - RH_SET) > 1.5 ? "watch" : "normal");

export const DEFECTS = ["Particles", "Etch residue", "Scratches", "Bridging", "Voids", "Edge defects", "Other"];
const DEFECT_RATE = [15, 8, 6, 4.4, 3.1, 2.3, 1.7];

/** Inline inspection defects by type over the 24 full hours before t. */
export function defects24(f: Fab, t: number): number[] {
  const end = Math.floor(t / 60);
  const counts = DEFECT_RATE.map((rate, type) => {
    let n = 0;
    for (let h = end - 24; h < end; h++) n += Math.round(rate * (0.65 + 0.7 * hash(type, h, 61)));
    return n;
  });
  for (const b of f.bursts) if (b.t >= (end - 24) * 60 && b.t < end * 60) counts[b.type] += b.n;
  return counts;
}

/* Equipment states and OEE ----------------------------------------------------------------- */

/** Tools in each state for every area, in TOOL_STATES order. */
export function equipmentStates(f: Fab, t: number): number[][] {
  const out = AREAS.map(() => TOOL_STATES.map(() => 0));
  TOOLS.forEach((tool, i) => {
    out[tool.area][TOOL_STATES.indexOf(toolState(f, i, t))]++;
  });
  return out;
}

function toolsDown(f: Fab, t: number): number {
  let n = 0;
  for (let i = 0; i < TOOL_COUNT; i++) {
    const s = toolState(f, i, t);
    if (s === "down" || s === "pm") n++;
  }
  return n;
}

const THEORETICAL_MOVES = 52000;

export interface Oee {
  hour: number;
  theoretical: number;
  availability: number;
  speed: number;
  quality: number;
  actual: number;
}

/** Wafer moves in the last full hour, from what the line could do to what it did. */
export function oeeAt(f: Fab, t: number): Oee {
  const hour = Math.floor(t / 60) * 60 - 60;
  let down = 0;
  let idle = 0;
  for (const m of [hour + 10, hour + 30, hour + 50]) {
    for (let i = 0; i < TOOL_COUNT; i++) {
      const s = toolState(f, i, m);
      if (s === "down" || s === "pm" || s === "eng") down++;
      else if (s === "idle") idle++;
    }
  }
  const n = TOOL_COUNT * 3;
  const theoretical = THEORETICAL_MOVES;
  const availability = Math.round(theoretical * (down / n));
  const speed = Math.round(theoretical * (0.045 + 0.45 * (idle / n) + 0.012 * hash(hour, 71)));
  const scenHolds = f.holds.filter((h) => h.scen && h.t < hour + 60).length;
  const quality = Math.round(theoretical * (0.007 + 0.004 * hash(hour, 72) + 0.0016 * scenHolds));
  return { hour, theoretical, availability, speed, quality, actual: theoretical - availability - speed - quality };
}

/* KPIs ------------------------------------------------------------------------------------- */

function dieYieldNow(lots: LotRec[]): number {
  const last = lots.slice(-20);
  return last.reduce((a, l) => a + l.yield, 0) / Math.max(1, last.length);
}

function cycleNow(lots: LotRec[]): number {
  let sum = 0;
  let n = 0;
  for (let i = lots.length - 1; i >= 0 && n < 60; i--) {
    const ct = lots[i].ct;
    if (ct !== null) {
      sum += ct;
      n++;
    }
  }
  return sum / Math.max(1, n);
}

/** Wafer outs today, line yield, die yield, WIP, cycle time, tools down, open SPC violations, lots on hold. */
function kpisOf(f: Fab): number[] {
  const t = f.t;
  const scrapped = f.scraps.filter((s) => s.t > t - 7 * DAY).reduce((a, s) => a + s.wafers, 0);
  const line = 98.72 + 0.14 * (vnoise(500, t / 300) * 2 - 1) - (scrapped / (7 * OUTS_PER_DAY)) * 100;
  const wip = wipByLayer(f, t).reduce((a, b) => a + b, 0);
  return [f.outs, +line.toFixed(2), +dieYieldNow(f.lots).toFixed(2), wip, +cycleNow(f.lots).toFixed(2), toolsDown(f, t), openViolations(f).length, f.holds.length];
}

/** Violations not yet dispositioned. Closed ones stay in the list so charts can still flag them. */
export const openViolations = (f: Fab) => f.violations.filter((v) => v.until > f.t);

/** Wafers the plan expects out by this time today. */
export const planOuts = (t: number) => Math.round((OUTS_PER_DAY * (((t % DAY) + DAY) % DAY)) / DAY);

/* Rules ------------------------------------------------------------------------------------ */

/** The most serious Western Electric style rule the latest point breaks, if any. */
function ruleAt(zs: number[]): Rule | null {
  const n = zs.length;
  if (!n) return null;
  const last = zs[n - 1];
  if (Math.abs(last) > 3) return "beyond";
  if (n >= 7) {
    const tail = zs.slice(-7);
    let up = true;
    let down = true;
    for (let i = 1; i < 7; i++) {
      if (!(tail[i] > tail[i - 1])) up = false;
      if (!(tail[i] < tail[i - 1])) down = false;
    }
    if (up || down) return "trend";
  }
  if (n >= 3 && Math.abs(last) > 2) {
    const side = Math.sign(last);
    if (zs.slice(-3).filter((z) => z * side > 2).length >= 2) return "twoOfThree";
  }
  return null;
}

const ruleStatus = (r: Rule): Status => (r === "beyond" ? "critical" : "watch");

/* Events ----------------------------------------------------------------------------------- */

function addEvent(f: Fab, e: Omit<FabEvent, "id" | "t">): void {
  f.id += 1;
  f.events = [{ ...e, id: f.id, t: f.t }, ...f.events].slice(0, 40);
}

const HOLD_REASONS = ["Metrology recheck", "Queue time exceeded", "Recipe mismatch", "Particle check", "Engineering request", "Wafer count mismatch"];

function addHold(f: Fab, h: Omit<Hold, "id">): void {
  if (f.holds.some((x) => x.lot === h.lot)) return;
  f.id += 1;
  f.holds = [...f.holds, { ...h, id: f.id }];
}

function addRecord(f: Fab, rec: LotRec): void {
  f.lots = [...f.lots, rec];
  if (!failing(rec)) return;
  const prod = PRODUCTS[rec.product];
  const key = `yield|${rec.ch}`;
  const near = f.events.find((e) => e.key === key && f.t - e.t < 180);
  const where = `${rec.step} on ${chamberName(rec.ch)}`;
  if (near) {
    const count = Number(near.title.match(/^(\d+) lots/)?.[1] ?? 1) + 1;
    f.events = f.events.filter((e) => e !== near);
    addEvent(f, { status: "watch", title: `${count} lots more than 3 points below baseline`, detail: `All traced to ${where}. Latest ${rec.id} at ${rec.yield.toFixed(1)}%`, ch: rec.ch, lot: near.lot, key });
  } else {
    addEvent(f, {
      status: "watch",
      title: `Yield drop on lot ${rec.id}`,
      detail: `${prod.name} ${rec.yield.toFixed(1)}% against ${prod.base.toFixed(1)}%, traced to ${where}`,
      ch: rec.ch,
      lot: null,
      key,
    });
  }
}

/* Step ------------------------------------------------------------------------------------- */

function evaluateEpisodes(f: Fab, r: () => number): void {
  const t = f.t;
  const active = f.episodes.filter((e) => t >= e.start && t < e.end);
  for (const e0 of active) {
    const e = { ...e0, flags: [...e0.flags] };
    let changed = false;
    // A new lot on this chamber in the last minute: run the rules on its measurement.
    const k = slotAt(e.ch, t);
    if (slotTime(e.ch, k) > t - 1 && slotTime(e.ch, k) <= t) {
      const pts = lastPoints(f, e.ch, t, 7);
      const latest = pts[pts.length - 1];
      if (latest && latest.k === k) {
        const rule = ruleAt(pts.map((p) => p.z[e.p]));
        const param = PARAMS[e.p];
        if (rule) {
          if (rule === "beyond") {
            addHold(f, { lot: latest.lot, product: latest.product, t, reason: "SPC out of control", ch: e.ch, until: e.scen ? OPEN : t + 240 + Math.floor(r() * 240), scen: e.scen });
            // Outside the scenario the engineer corrects the recipe within about 20 minutes.
            if (!e.scen) e.end = Math.min(e.end, t + 20);
          }
          // One open violation per rule per excursion: the engineer dispositions the chart, not each lot.
          if (!e.flags.includes(rule)) {
            e.flags.push(rule);
            changed = true;
            f.id += 1;
            f.violations = [...f.violations, { id: f.id, t, ch: e.ch, p: e.p, k, rule, until: e.scen ? OPEN : t + 90 + Math.floor(r() * 150), scen: e.scen }];
            addEvent(f, {
              status: ruleStatus(rule),
              title: rule === "beyond" ? `${param.short} outside control limits` : `${param.short} rule: ${RULE_TEXT[rule].toLowerCase()}`,
              detail: rule === "beyond" ? `${chamberName(e.ch)}, lot ${latest.lot} put on hold automatically` : `${chamberName(e.ch)}, lot ${latest.lot} at ${latest.v[e.p].toFixed(param.digits)} ${param.unit}`,
              ch: e.ch,
              lot: { ch: e.ch, k },
              key: `rule|${e.id}|${rule}`,
            });
          }
        }
      }
    }
    // Fault detection on the chamber's sensors.
    const fault = faultAt(f, e.ch, t);
    const tool = toolOf(e.ch);
    if (fault >= FAULT_CRITICAL && !e.flags.includes("inhibit") && !isInhibited(f, tool, t)) {
      e.flags.push("inhibit");
      changed = true;
      f.id += 1;
      const until = e.scen ? OPEN : t + 150;
      f.outages = [...f.outages, { id: f.id, ch: e.ch, from: t, to: until, kind: "inhibit", scen: e.scen }];
      if (!e.scen) e.end = until;
      addEvent(f, {
        status: "critical",
        title: `${TOOLS[tool].name} inhibited`,
        detail: `Chamber ${CH_LETTERS[e.ch & 3]} fault score ${Math.round(fault)}, above ${FAULT_CRITICAL}. No new lots until it is cleared`,
        ch: e.ch,
        lot: null,
        key: `inhibit|${e.id}`,
      });
      if (e.scen) {
        const lots = lastPoints(f, e.ch, t, 12);
        for (const p of lots) addHold(f, { lot: p.lot, product: p.product, t, reason: "Chamber excursion", ch: e.ch, until: OPEN, scen: true });
        // The held lots go to early electrical test, so their die yield is known now.
        for (const p of lots) {
          const lot = lotFromPoint(f, p);
          addRecord(f, { id: lot.id, t, product: lot.product, yield: lot.yield, base: lot.base, sig: lot.sig, sev: lot.sev, step: AREAS[1].step, ch: e.ch, ct: null, wafers: LOT_WAFERS, exc: lot.sig === "edge" && lot.sev > 0.1, seed: lot.seed });
        }
        addEvent(f, {
          status: "critical",
          title: `${lots.length} lots on hold`,
          detail: `Every lot run on ${chamberName(e.ch)} since ${clock(lots[0]?.t ?? t)}`,
          ch: e.ch,
          lot: null,
          key: `holds|${e.id}`,
        });
      }
    } else if (fault >= FAULT_WATCH && !e.flags.includes("fault")) {
      e.flags.push("fault");
      changed = true;
      addEvent(f, { status: "watch", title: `Fault score rising on ${chamberName(e.ch)}`, detail: `Score ${Math.round(fault)}, watch from ${FAULT_WATCH}. Inhibit at ${FAULT_CRITICAL}`, ch: e.ch, lot: null, key: `fault|${e.id}` });
    }
    if (changed || e.end !== e0.end) f.episodes = f.episodes.map((x) => (x.id === e.id ? e : x));
  }
}

function randomEvents(f: Fab, r: () => number, shifts: boolean): void {
  const t = f.t;
  if (shifts && r() < 1 / 70) {
    let ch = ALL_CHAMBERS[Math.floor(r() * ALL_CHAMBERS.length)];
    if (toolOf(ch) === DRIFT_TOOL) ch = ALL_CHAMBERS[0];
    const h = r();
    const size = h < 0.03 ? 3.3 + r() * 0.6 : h < 0.5 ? 1.3 + r() * 0.6 : 0.6 + r() * 0.6;
    f.id += 1;
    f.episodes = [...f.episodes, { id: f.id, ch, p: Math.floor(r() * 3), start: t, end: t + 60 + Math.floor(r() * 120), kind: "shift", size: (r() < 0.5 ? -1 : 1) * size, offset: 0, scen: false, flags: [] }];
  }
  if (r() < 1 / 80) {
    const product = pickProduct(r());
    addHold(f, {
      lot: `${PRODUCTS[product].code}-${10000 + Math.floor(r() * 89990)}`,
      product,
      t,
      reason: HOLD_REASONS[Math.floor(r() * HOLD_REASONS.length)],
      ch: -1,
      until: t + 120 + Math.floor(r() * 600),
      scen: false,
    });
  }
}

function scenarioStep(f: Fab): void {
  const s = f.scenario;
  if (!s) return;
  const t = f.t;
  const S = t - s.start;
  const inhibit = f.outages.find((o) => o.scen && o.kind === "inhibit" && o.to === OPEN);
  let stage = s.stage;
  if (stage === 0 && inhibit) stage = 1;
  if (stage === 1 && S >= 200 && inhibit) {
    f.outages = f.outages.map((o) => (o === inhibit ? { ...o, to: t } : o));
    f.episodes = f.episodes.map((e) => (e.id === s.ep ? { ...e, end: t } : e));
    f.id += 1;
    f.outages = [...f.outages, { id: f.id, ch: DRIFT_CH, from: t, to: t + 140, kind: "clean", scen: true }];
    addEvent(f, { status: "watch", title: `Chamber clean started on ${chamberName(DRIFT_CH)}`, detail: "Wet clean and seasoning, about 2 h 20 min", ch: DRIFT_CH, lot: null, key: "scen|clean" });
    stage = 2;
  }
  const clean = f.outages.find((o) => o.scen && o.kind === "clean");
  if (stage === 2 && clean && t >= clean.to) {
    f.id += 1;
    f.outages = [...f.outages, { id: f.id, ch: DRIFT_CH, from: t, to: t + 30, kind: "qual", scen: true }];
    addEvent(f, { status: "normal", title: `Clean complete on ${chamberName(DRIFT_CH)}`, detail: "Qualification lot running before release", ch: DRIFT_CH, lot: null, key: "scen|qual" });
    stage = 3;
  }
  const qual = f.outages.find((o) => o.scen && o.kind === "qual");
  if (stage === 3 && qual && t >= qual.to) {
    addEvent(f, { status: "normal", title: `${TOOLS[DRIFT_TOOL].name} back in service`, detail: `Chamber C fault score ${Math.round(faultAt(f, DRIFT_CH, t))}, CD back on target`, ch: DRIFT_CH, lot: null, key: "scen|back" });
    stage = 4;
  }
  if (stage === 4 && S >= 520) {
    const held = f.holds.filter((h) => h.scen);
    const scrap = held.slice(-2);
    f.holds = f.holds.filter((h) => !h.scen);
    f.violations = f.violations.map((v) => (v.scen && v.until > t ? { ...v, until: t } : v));
    if (scrap.length) f.scraps = [...f.scraps, { t, wafers: scrap.length * LOT_WAFERS }];
    addEvent(f, {
      status: "normal",
      title: `${held.length - scrap.length} held lots released`,
      detail: `${scrap.length} lots scrapped after review, ${scrap.length * LOT_WAFERS} wafers`,
      ch: DRIFT_CH,
      lot: null,
      key: "scen|release",
    });
    stage = 5;
  }
  if (S >= SCEN_LEN) {
    addEvent(f, { status: "normal", title: "Yield recovered", detail: `Die yield ${dieYieldNow(f.lots).toFixed(1)}% over the last 20 lots, none from ${chamberName(DRIFT_CH)}`, ch: null, lot: null, key: "scen|end" });
    f.scenario = null;
    return;
  }
  if (stage !== s.stage) f.scenario = { ...s, stage };
}

/** One simulated minute. */
export function step(prev: Fab): Fab {
  const f: Fab = { ...prev, t: prev.t + 1 };
  const t = f.t;
  const r = rng((Math.imul(f.seed, 7919) + Math.imul(t, 104729)) >>> 0);
  if (Math.floor(t / DAY) !== Math.floor((t - 1) / DAY)) f.outs = 0;

  // Lots leaving the fab.
  while (lotTime(f.nextLot) <= t) {
    const rec = lotAt(f.nextLot);
    f.outs += rec.wafers;
    addRecord(f, rec);
    f.nextLot += 1;
  }

  // Inline inspection after etch finds edge defects on every drifted lot.
  if (f.scenario) {
    const k = slotAt(DRIFT_CH, t);
    if (slotTime(DRIFT_CH, k) === t) {
      const pt = pointAt(f, DRIFT_CH, k);
      const sig = pt ? lotSignature(f, pt) : null;
      if (sig && sig.sig === "edge" && sig.sev > 0) f.bursts = [...f.bursts, { t, type: 5, n: Math.round(sig.sev * 42) }, { t, type: 1, n: Math.round(sig.sev * 14) }];
    }
  }

  evaluateEpisodes(f, r);
  randomEvents(f, r, !f.scenario);
  scenarioStep(f);

  // Release holds and close violations that have run their course.
  if (f.holds.some((h) => h.until <= t)) f.holds = f.holds.filter((h) => h.until > t);
  for (const o of f.outages) {
    if (!o.scen && o.kind === "inhibit" && o.to === t) {
      addEvent(f, { status: "normal", title: `${TOOLS[toolOf(o.ch)].name} back in service`, detail: `Chamber ${CH_LETTERS[o.ch & 3]} cleaned and requalified`, ch: o.ch, lot: null, key: `back|${o.id}` });
    }
  }

  // Gate etch backlog while the scenario tool is out.
  const out = isInhibited(f, DRIFT_TOOL, t) || toolState(f, DRIFT_TOOL, t) !== "run";
  f.backlog = out ? f.backlog + 1.6 : Math.max(0, f.backlog - 0.9);

  // Forget what no window can show any more.
  if (t % 60 === 0) {
    f.episodes = f.episodes.filter((e) => e.end > t - DAY - 600 || e.scen);
    f.outages = f.outages.filter((o) => o.to > t - DAY - 600);
    f.lots = f.lots.filter((l) => l.t > t - 31 * DAY);
    f.scraps = f.scraps.filter((s) => s.t > t - 8 * DAY);
    f.bursts = f.bursts.filter((b) => b.t > t - DAY - 120);
    f.violations = f.violations.filter((v) => v.t > t - DAY - 600);
  }

  f.samples = [...(prev.samples.length >= 1500 ? prev.samples.slice(-1499) : prev.samples), { t, k: kpisOf(f) }];
  return f;
}

/* Start, scenario ------------------------------------------------------------------------- */

/** A fab with 30 days of lot history and the last day simulated minute by minute. `onFrame` sees a state every 10 minutes of that day. */
export function createFab(seed: number, start = LIVE_START, onFrame?: (f: Fab) => void): Fab {
  const t0 = start - DAY - 240;
  const lots: LotRec[] = [];
  let n = Math.ceil((t0 - 31 * DAY) / LOT_GAP);
  while (lotTime(n) <= t0 - 31 * DAY) n++;
  const midnight = Math.floor(t0 / DAY) * DAY;
  let outs = 0;
  for (; lotTime(n) <= t0; n++) {
    const rec = lotAt(n);
    lots.push(rec);
    if (rec.t >= midnight) outs += rec.wafers;
  }
  const r = rng(seed);
  const holds: Hold[] = Array.from({ length: 7 }, (_, i) => {
    const product = pickProduct(r());
    return { id: i + 1, lot: `${PRODUCTS[product].code}-${10000 + Math.floor(r() * 89990)}`, product, t: t0 - Math.floor(r() * 300), reason: HOLD_REASONS[i % HOLD_REASONS.length], ch: -1, until: t0 + 60 + Math.floor(r() * 500), scen: false };
  });
  let f: Fab = { seed, t: t0, outs, nextLot: n, lots, holds, episodes: [], outages: [], violations: [], events: [], samples: [], scraps: [], bursts: [], backlog: 0, scenario: null, id: 100 };
  while (f.t < start) {
    f = step(f);
    if (onFrame && f.t >= start - DAY && f.t % 10 === 0) onFrame(f);
  }
  return f;
}

/** Starts the scripted incident: ET-14 chamber C begins to drift. */
export function startScenario(prev: Fab): Fab {
  const f: Fab = { ...prev };
  let k = slotAt(DRIFT_CH, f.t + 24);
  if (slotTime(DRIFT_CH, k) < f.t + 24) k += 1;
  const t1 = slotTime(DRIFT_CH, k);
  f.id += 1;
  const rate = 0.55 / period(DRIFT_CH);
  // Lot n of the drift lands at -0.65 + 0.55 (n - 1) sigma: 7 rising lots, then the 8th past the limit.
  f.episodes = [...f.episodes.filter((e) => e.ch !== DRIFT_CH), { id: f.id, ch: DRIFT_CH, p: 0, start: t1 - 5, end: OPEN, kind: "drift", size: rate, offset: -0.65 - rate * 5, scen: true, flags: [] }];
  f.outages = f.outages.filter((o) => toolOf(o.ch) !== DRIFT_TOOL || o.to <= f.t);
  f.scenario = { start: f.t, t1, ep: f.id, stage: 0 };
  return f;
}

/** Stops the scenario early and puts the fab back to normal running. */
export function endScenario(prev: Fab): Fab {
  if (!prev.scenario) return prev;
  const t = prev.t;
  const f: Fab = { ...prev, scenario: null };
  f.episodes = f.episodes.map((e) => (e.scen && e.end > t ? { ...e, end: t } : e));
  f.outages = f.outages.map((o) => (o.scen && o.to > t ? { ...o, to: t } : o));
  f.holds = f.holds.filter((h) => !h.scen);
  f.violations = f.violations.map((v) => (v.scen && v.until > t ? { ...v, until: t } : v));
  addEvent(f, { status: "normal", title: "Scenario stopped", detail: `${chamberName(DRIFT_CH)} back to normal running`, ch: DRIFT_CH, lot: null, key: "scen|stop" });
  return f;
}

/** Scenario progress from 0 to 1. */
export const scenarioProgress = (f: Fab) => (f.scenario ? Math.min(1, (f.t - f.scenario.start) / SCEN_LEN) : 0);

/* Lots and wafer maps ---------------------------------------------------------------------- */

export interface LotView {
  id: string;
  product: number;
  t: number;
  ch: number;
  k: number | null;
  sig: Sig;
  sev: number;
  yield: number;
  base: number;
  seed: number;
  z: number[] | null;
  v: number[] | null;
  hold: Hold | null;
}

export function lotFromPoint(f: Fab, pt: Point): LotView {
  const { sig, sev } = lotSignature(f, pt);
  const seed = lotSeed(pt.ch, pt.k);
  const base = PRODUCTS[pt.product].base;
  return { id: pt.lot, product: pt.product, t: pt.t, ch: pt.ch, k: pt.k, sig, sev, yield: lotYield(base, sig, sev, seed), base, seed, z: pt.z, v: pt.v, hold: f.holds.find((h) => h.lot === pt.lot) ?? null };
}

export function lotFromRecord(f: Fab, rec: LotRec): LotView {
  return { id: rec.id, product: rec.product, t: rec.t, ch: rec.ch, k: null, sig: rec.sig, sev: rec.sev, yield: rec.yield, base: rec.base, seed: rec.seed, z: null, v: null, hold: f.holds.find((h) => h.lot === rec.id) ?? null };
}

export const GRID = 28;
const CENTRE = (GRID - 1) / 2;
const RADIUS = 13.85;

/** Die positions on the wafer, row by row. About 600 dies. */
export const DIE_CELLS: { x: number; y: number; r: number }[] = [];
for (let y = 0; y < GRID; y++)
  for (let x = 0; x < GRID; x++) {
    const d = Math.hypot(x - CENTRE, y - CENTRE);
    if (d <= RADIUS) DIE_CELLS.push({ x, y, r: d / RADIUS });
  }
const DIE_COUNT = DIE_CELLS.length;

export const BINS = ["Pass", "Leakage", "Speed", "Open or short", "Parametric"];

export interface WaferMap {
  bins: number[];
  counts: number[];
  yield: number;
}

/** Test bin of every die on one wafer of a lot: 0 is a pass, 1 to 4 are fail bins. */
export function waferMap(lot: Pick<LotView, "seed" | "sig" | "sev" | "base">, wafer: number): WaferMap {
  const sevW = lot.sev * (0.7 + 0.6 * hash(lot.seed, wafer, 81));
  const loss = (100 - lot.base) / 100;
  const counts = [0, 0, 0, 0, 0];
  const bins = DIE_CELLS.map((d, i) => {
    let p = loss * (0.55 + 1.1 * d.r ** 6) + (hash(lot.seed, wafer, 82) - 0.5) * 0.02;
    let bin = 0;
    if (lot.sig === "edge") p += sevW * 0.95 * Math.min(1, Math.max(0, (d.r - 0.76) / 0.16));
    else if (lot.sig === "centre") p += sevW * 0.75 * Math.exp(-((d.r / 0.27) ** 2));
    else if (lot.sig === "ring") p += sevW * 0.7 * Math.exp(-(((d.r - 0.55) / 0.085) ** 2));
    const h = hash(lot.seed, wafer, i, 83);
    if (h < p) {
      const g = hash(lot.seed, wafer, i, 84);
      if (lot.sig === "edge" && d.r > 0.74) bin = g < 0.6 ? 4 : g < 0.85 ? 1 : 2;
      else if (lot.sig === "centre" && d.r < 0.4) bin = g < 0.7 ? 3 : 4;
      else if (lot.sig === "ring" && Math.abs(d.r - 0.55) < 0.15) bin = g < 0.65 ? 1 : 3;
      else bin = g < 0.3 ? 1 : g < 0.55 ? 2 : g < 0.75 ? 3 : 4;
    }
    counts[bin]++;
    return bin;
  });
  return { bins, counts, yield: (counts[0] / DIE_COUNT) * 100 };
}

/** Die yield of all 25 wafers of a lot. */
export function waferYields(lot: Pick<LotView, "seed" | "sig" | "sev" | "base">): number[] {
  return Array.from({ length: LOT_WAFERS }, (_, w) => waferMap(lot, w).yield);
}

/* Commonality ------------------------------------------------------------------------------ */

export interface Flow {
  from: string;
  to: string;
  value: number;
  lots: string[];
}

const PRODUCT_NODE = (p: number) => `${PRODUCTS[p].name} lots`;

/** Failing lots in a window, traced product to step to tool to chamber. */
export function commonality(lots: LotRec[]): { flows: Flow[]; failing: LotRec[] } {
  const bad = lots.filter(failing);
  const map = new Map<string, Flow>();
  const add = (from: string, to: string, lot: string) => {
    const key = `${from}|${to}`;
    const f = map.get(key) ?? { from, to, value: 0, lots: [] };
    f.value += 1;
    f.lots.push(lot);
    map.set(key, f);
  };
  for (const l of bad) {
    const tool = TOOLS[toolOf(l.ch)].name;
    add(PRODUCT_NODE(l.product), l.step, l.id);
    add(l.step, tool, l.id);
    add(tool, chamberName(l.ch), l.id);
  }
  return { flows: [...map.values()], failing: bad };
}
