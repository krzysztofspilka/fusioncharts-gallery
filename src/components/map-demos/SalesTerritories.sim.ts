/**
 * The territory model: what each rep owns, what that territory is worth, how hard it is to work, and how fair the
 * whole plan is. Pure and seeded: no React, no FusionCharts.
 *
 * A plan assigns units to territories. Units are whole states, except Texas and California, which are assigned
 * county by county so a state can be split between two reps. Time in this example is the plan's edit history:
 * every click, auto-balance move or scenario step is one entry, and the transport bar plays, scrubs and speeds
 * through those entries.
 */

import { rng } from "@/lib/data";
import {
  BORDERS,
  INDUSTRIES,
  METROS,
  NAME_WORDS,
  NEW_TERRITORY,
  POTENTIAL,
  SPLIT_MAPS,
  START_STATES,
  STATE_ROWS,
  TERRITORY_DEFS,
  US_PROJ,
  startCounty,
  type Proj,
} from "./SalesTerritories.data";

const RAD = Math.PI / 180;
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;

export interface Pt {
  x: number;
  y: number;
}

/** Latitude and longitude to a map's own base units. */
export function toMap(p: Proj, lat: number, lon: number): Pt {
  return { x: p.a + p.kx * lon, y: p.b - p.ky * merc(lat) };
}

export type SplitCode = "CA" | "TX";
export const SPLIT_CODES: SplitCode[] = ["CA", "TX"];
export const isSplit = (code: string): code is SplitCode => code === "CA" || code === "TX";

/* Territories ---------------------------------------------------------------------------------------- */

export const TERRITORIES = TERRITORY_DEFS;
export const MAX_REPS = TERRITORIES.length;
const START_REPS = MAX_REPS - 1;
export { NEW_TERRITORY };

/** Visits one rep can make in a month. */
export const CAPACITY = 80;
/** Territories within this share of the target potential are in the band. */
export const BAND = 0.1;

/* Accounts ----------------------------------------------------------------------------------------------- */

interface Account {
  i: number;
  id: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  /** County id, in the split states. */
  county?: string;
  lat: number;
  lon: number;
  /** What the account bought last year, $M. */
  revenue: number;
  /** Visits a month it needs. */
  visits: number;
  /** Index of the unit it sits in. */
  unit: number;
}

function visitsFor(revenue: number): number {
  return revenue >= 2 ? 4 : revenue >= 1 ? 3 : revenue >= 0.5 ? 2 : 1;
}

const ACCOUNT_COUNT = 200;

function buildAccounts(): Omit<Account, "unit">[] {
  const r = rng(20270117);
  // Accounts per metro by largest remainder, so the 200 split exactly by weight.
  const total = METROS.reduce((s, m) => s + m[4], 0);
  const raw = METROS.map((m) => (m[4] / total) * ACCOUNT_COUNT);
  const counts = raw.map(Math.floor);
  let left = ACCOUNT_COUNT - counts.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    counts[i]++;
    left--;
  }
  // Revenue by rank, a long tail, dealt out in a seeded shuffle.
  const revenues = Array.from({ length: ACCOUNT_COUNT }, (_, k) => 3.9 * Math.pow(k + 1, -0.45) * (0.9 + 0.2 * r()));
  for (let k = revenues.length - 1; k > 0; k--) {
    const j = Math.floor(r() * (k + 1));
    [revenues[k], revenues[j]] = [revenues[j], revenues[k]];
  }
  const used = new Set<string>();
  const out: Omit<Account, "unit">[] = [];
  METROS.forEach(([city, state, lat, lon, , county, jit = 0.08], mi) => {
    for (let k = 0; k < counts[mi]; k++) {
      const rad = jit * Math.sqrt(r());
      const th = 2 * Math.PI * r();
      const aLat = lat + rad * Math.cos(th);
      const aLon = lon + (rad * Math.sin(th)) / Math.cos(lat * RAD);
      let name = "";
      let industry = "";
      do {
        industry = INDUSTRIES[Math.floor(r() * INDUSTRIES.length)];
        name = `${NAME_WORDS[Math.floor(r() * NAME_WORDS.length)]} ${industry}`;
      } while (used.has(name));
      used.add(name);
      const i = out.length;
      const revenue = Math.round(revenues[i] * 100) / 100;
      out.push({ i, id: `a${String(i + 1).padStart(3, "0")}`, name, industry, city, state, county, lat: aLat, lon: aLon, revenue, visits: visitsFor(revenue) });
    }
  });
  return out;
}

/* Units ------------------------------------------------------------------------------------------------- */

interface Unit {
  i: number;
  /** "NV", or state plus county id for split states: "TX201". */
  key: string;
  state: string;
  county?: string;
  name: string;
  lat: number;
  lon: number;
  /** Position on the US map, in its base units. */
  x: number;
  y: number;
  /** Position on its own state map, for counties. */
  sx?: number;
  sy?: number;
  /** Area in US map units. */
  area: number;
  people?: number;
  potential: number;
  /** Market outside the key accounts, $M. */
  whiteSpace: number;
  visits: number;
  accounts: number[];
}

/** One prospecting visit a month for this much white space, $M. */
const PROSPECT = 1.0;

function countyName(name: string): string {
  return /city$/i.test(name) ? name : `${name} County`;
}

function build() {
  const raw = buildAccounts();
  const units: Unit[] = [];
  const byKey = new Map<string, number>();
  const add = (u: Omit<Unit, "i" | "potential" | "whiteSpace" | "visits" | "accounts">) => {
    const i = units.length;
    units.push({ ...u, i, potential: 0, whiteSpace: 0, visits: 0, accounts: [] });
    byKey.set(u.key, i);
  };
  for (const [code, [name, cx, cy, area, lat, lon]] of Object.entries(STATE_ROWS)) {
    if (isSplit(code)) continue;
    add({ key: code, state: code, name, lat, lon, x: cx, y: cy, area });
  }
  for (const code of SPLIT_CODES) {
    const m = SPLIT_MAPS[code];
    const k = US_PROJ.kx / m.proj.kx;
    for (const [id, name, lat, lon, cx, cy, area, people] of m.rows) {
      const p = toMap(US_PROJ, lat, lon);
      add({ key: `${code}${id}`, state: code, county: id, name: countyName(name), lat, lon, x: p.x, y: p.y, sx: cx, sy: cy, area: area * k * k, people });
    }
  }
  const accounts: Account[] = raw.map((a) => {
    const unit = byKey.get(a.county ? `${a.state}${a.county}` : a.state);
    if (unit === undefined) throw new Error(`No unit for account ${a.id}`);
    return { ...a, unit };
  });
  for (const a of accounts) {
    const u = units[a.unit];
    u.accounts.push(a.i);
    u.potential += a.revenue;
    u.visits += a.visits;
  }
  // White space: the state's potential less its key accounts, shared among counties by people in split states.
  for (const [code, total] of Object.entries(POTENTIAL)) {
    const list = units.filter((u) => u.state === code);
    const keyRevenue = list.reduce((s, u) => s + u.potential, 0);
    const space = Math.max(total * 0.25, total - keyRevenue);
    const people = list.reduce((s, u) => s + (u.people ?? 1), 0);
    for (const u of list) {
      const w = (space * (u.people ?? 1)) / people;
      u.whiteSpace = w;
      u.potential += w;
      u.visits += w / PROSPECT;
    }
  }
  return { units, accounts, byKey };
}

const BUILT = build();
export const UNITS = BUILT.units;
export const ACCOUNTS = BUILT.accounts;
export const unitIndex = (key: string) => BUILT.byKey.get(key);

export const STATE_CODES = Object.keys(STATE_ROWS).sort((a, b) => STATE_ROWS[a][0].localeCompare(STATE_ROWS[b][0]));
export const stateName = (code: string) => STATE_ROWS[code]?.[0] ?? code;

/** Unit indexes of each state: one for a whole state, one per county for a split state. */
export const STATE_UNITS: Record<string, number[]> = {};
for (const u of UNITS) (STATE_UNITS[u.state] ??= []).push(u.i);

const NEIGHBOURS: Record<string, string[]> = {};
for (const pair of BORDERS.split(" ")) {
  const [a, b] = pair.split("-");
  (NEIGHBOURS[a] ??= []).push(b);
  (NEIGHBOURS[b] ??= []).push(a);
}
const neighboursOf = (code: string) => NEIGHBOURS[code] ?? [];

/** States reached by ferry or plane: never part of a territory's land link, never moved by auto-balance. */
const ISLANDS = new Set(["AK", "HI"]);

/* Plans --------------------------------------------------------------------------------------------- */

export interface Plan {
  /** Reps on the plan: 8, or 9 once the new rep joins. */
  reps: number;
  /** Territory of each unit. */
  owner: number[];
}

function startPlan(): Plan {
  return {
    reps: START_REPS,
    owner: UNITS.map((u) => (u.county && isSplit(u.state) ? startCounty(u.state, SPLIT_MAPS[u.state].rows.find((r) => r[0] === u.county)!) : START_STATES[u.state])),
  };
}

export function assignState(plan: Plan, code: string, t: number): Plan {
  const owner = plan.owner.slice();
  for (const i of STATE_UNITS[code] ?? []) owner[i] = t;
  return { ...plan, owner };
}

export function assignUnit(plan: Plan, unit: number, t: number): Plan {
  const owner = plan.owner.slice();
  owner[unit] = t;
  return { ...plan, owner };
}

/** Who owns how much of a state, largest first, by potential. */
export function stateShares(plan: Plan, code: string): { t: number; potential: number; share: number }[] {
  const by = new Map<number, number>();
  let total = 0;
  for (const i of STATE_UNITS[code] ?? []) {
    const p = UNITS[i].potential;
    by.set(plan.owner[i], (by.get(plan.owner[i]) ?? 0) + p);
    total += p;
  }
  return [...by.entries()].map(([t, potential]) => ({ t, potential, share: total ? potential / total : 0 })).sort((a, b) => b.potential - a.potential);
}

const stateOwner = (plan: Plan, code: string) => stateShares(plan, code)[0]?.t ?? 0;

/* Metrics ----------------------------------------------------------------------------------------- */

export type Band = "in" | "over" | "under" | "empty";

interface Reach {
  account: number;
  miles: number;
  /** Driving time, hours. */
  hours: number;
}

export interface TerritoryStat {
  t: number;
  potential: number;
  visits: number;
  accounts: number;
  revenue: number;
  units: number[];
  /** Whole and part states, by name order. */
  states: string[];
  farthest: Reach | null;
  /** Share above (+) or below (-) the target potential. */
  off: number;
  band: Band;
}

export interface Metrics {
  reps: number;
  stats: TerritoryStat[];
  total: number;
  target: number;
  targetVisits: number;
  score: number;
  inBand: number;
}

const EARTH_MILES = 3958.8;

function miles(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const dLat = (bLat - aLat) * RAD;
  const dLon = (bLon - aLon) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * RAD) * Math.cos(bLat * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Road miles and hours: roads run about a fifth longer than the straight line, at 55 mph door to door. */
export function drive(aLat: number, aLon: number, bLat: number, bLon: number): { miles: number; hours: number } {
  const road = miles(aLat, aLon, bLat, bLon) * 1.2;
  return { miles: road, hours: road / 55 };
}

/**
 * The balance score blends three things for every territory: how far its potential is from a fair share, how
 * far its monthly visits are from a fair share, and how far past a day's drive its farthest account is.
 */
const W_POTENTIAL = 0.6;
const W_VISITS = 0.2;
const W_REACH = 0.2;
/** Drive time a rep can do in a day, hours, and the extra hours that count as fully out of reach. */
const DAY_DRIVE = 10;
const REACH_SPAN = 10;
const STRICT = 1.68;

const TOTAL_POTENTIAL = UNITS.reduce((s, u) => s + u.potential, 0);
const TOTAL_VISITS = UNITS.reduce((s, u) => s + u.visits, 0);

/** Drive hours from each territory's base to the farthest key account in each unit: unit * MAX_REPS + t. */
const UNIT_REACH = new Float64Array(UNITS.length * MAX_REPS);
for (const u of UNITS)
  for (let t = 0; t < MAX_REPS; t++) {
    const b = TERRITORIES[t].base;
    let h = 0;
    for (const ai of u.accounts) h = Math.max(h, drive(b.lat, b.lon, ACCOUNTS[ai].lat, ACCOUNTS[ai].lon).hours);
    UNIT_REACH[u.i * MAX_REPS + t] = h;
  }

interface Sums {
  pot: number[];
  vis: number[];
  reach: number[];
}

function sumsOf(owner: number[]): Sums {
  const pot = new Array(MAX_REPS).fill(0);
  const vis = new Array(MAX_REPS).fill(0);
  const reach = new Array(MAX_REPS).fill(0);
  for (const u of UNITS) {
    const t = owner[u.i];
    pot[t] += u.potential;
    vis[t] += u.visits;
    const h = UNIT_REACH[u.i * MAX_REPS + t];
    if (h > reach[t]) reach[t] = h;
  }
  return { pot, vis, reach };
}

/** Mean distance of each territory from a fair, drivable share: 0 is perfectly even. */
function unevenness({ pot, vis, reach }: Sums, reps: number): number {
  const T = TOTAL_POTENTIAL / reps;
  const V = TOTAL_VISITS / reps;
  let sum = 0;
  for (let t = 0; t < reps; t++) {
    const far = Math.min(1, Math.max(0, reach[t] - DAY_DRIVE) / REACH_SPAN);
    sum += W_POTENTIAL * Math.abs(pot[t] / T - 1) + W_VISITS * Math.abs(vis[t] / V - 1) + W_REACH * far;
  }
  return sum / reps;
}

const scoreOf = (u: number) => Math.max(0, Math.min(100, Math.round(100 * (1 - STRICT * u))));

export function planScore(plan: Plan): number {
  return scoreOf(unevenness(sumsOf(plan.owner), plan.reps));
}

/** Points the plan loses to each part of the score: uneven potential, uneven visits, and drives past a day. */
export function scoreParts(plan: Plan): { potential: number; visits: number; reach: number } {
  const { pot, vis, reach } = sumsOf(plan.owner);
  const T = TOTAL_POTENTIAL / plan.reps;
  const V = TOTAL_VISITS / plan.reps;
  const out = { potential: 0, visits: 0, reach: 0 };
  for (let t = 0; t < plan.reps; t++) {
    out.potential += W_POTENTIAL * Math.abs(pot[t] / T - 1);
    out.visits += W_VISITS * Math.abs(vis[t] / V - 1);
    out.reach += W_REACH * Math.min(1, Math.max(0, reach[t] - DAY_DRIVE) / REACH_SPAN);
  }
  const k = (100 * STRICT) / plan.reps;
  return { potential: out.potential * k, visits: out.visits * k, reach: out.reach * k };
}

export function metrics(plan: Plan): Metrics {
  const { reps } = plan;
  const target = TOTAL_POTENTIAL / reps;
  const stats: TerritoryStat[] = TERRITORIES.slice(0, reps).map((_, t) => ({ t, potential: 0, visits: 0, accounts: 0, revenue: 0, units: [], states: [], farthest: null, off: -1, band: "empty" }));
  const seen = stats.map(() => new Set<string>());
  for (const u of UNITS) {
    const s = stats[plan.owner[u.i]];
    if (!s) continue;
    s.potential += u.potential;
    s.visits += u.visits;
    s.units.push(u.i);
    seen[s.t].add(u.state);
    for (const ai of u.accounts) {
      const a = ACCOUNTS[ai];
      s.accounts++;
      s.revenue += a.revenue;
      const base = TERRITORIES[s.t].base;
      const d = drive(base.lat, base.lon, a.lat, a.lon);
      if (!s.farthest || d.miles > s.farthest.miles) s.farthest = { account: ai, ...d };
    }
  }
  let inBand = 0;
  for (const s of stats) {
    s.states = [...seen[s.t]].sort((a, b) => stateName(a).localeCompare(stateName(b)));
    if (!s.units.length) continue;
    s.off = s.potential / target - 1;
    s.band = Math.abs(s.off) <= BAND ? "in" : s.off > 0 ? "over" : "under";
    if (s.band === "in") inBand++;
  }
  return { reps, stats, total: TOTAL_POTENTIAL, target, targetVisits: TOTAL_VISITS / reps, score: planScore(plan), inBand };
}

/* Label positions ----------------------------------------------------------------------------------- */

interface Piece {
  x: number;
  y: number;
  area: number;
}

function spotOf(pieces: Piece[]): Pt | null {
  if (!pieces.length) return null;
  let a = 0;
  let x = 0;
  let y = 0;
  let biggest = 0;
  for (const p of pieces) {
    a += p.area;
    x += p.x * p.area;
    y += p.y * p.area;
    biggest = Math.max(biggest, p.area);
  }
  const c = { x: x / a, y: y / a };
  let best: Pt | null = null;
  let bestD = Infinity;
  for (const p of pieces) {
    if (p.area < biggest * 0.2) continue;
    const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = { x: p.x, y: p.y };
    }
  }
  return best;
}

/**
 * Where a territory's name goes on the US map: the area-weighted middle of its mainland, moved onto the nearest
 * of its own sizeable pieces so the label never sits in someone else's colour. The counties a territory holds in
 * a split state count as one piece.
 */
export function usLabelSpot(units: number[]): Pt | null {
  const land = units.filter((i) => !ISLANDS.has(UNITS[i].state));
  const list = land.length ? land : units;
  const groups = new Map<string, Piece>();
  for (const i of list) {
    const u = UNITS[i];
    const g = groups.get(u.state) ?? { x: 0, y: 0, area: 0 };
    g.x += u.x * u.area;
    g.y += u.y * u.area;
    g.area += u.area;
    groups.set(u.state, g);
  }
  return spotOf([...groups.values()].map((g) => ({ x: g.x / g.area, y: g.y / g.area, area: g.area })));
}

/** The same on a split state's own map, county by county, in that map's units. */
export function stateLabelSpot(units: number[]): Pt | null {
  return spotOf(units.map((i) => ({ x: UNITS[i].sx ?? 0, y: UNITS[i].sy ?? 0, area: UNITS[i].area })));
}

/* Auto-balance -------------------------------------------------------------------------------------- */

export interface Move {
  plan: Plan;
  /** State code moved. */
  state: string;
  from: number;
  to: number;
}

function homeState(t: number): string {
  return TERRITORIES[t].base.state;
}

/** States a territory touches through owned land, with split states counted for every territory that holds part of them. */
function holds(plan: Plan, t: number, code: string): boolean {
  return (STATE_UNITS[code] ?? []).some((i) => plan.owner[i] === t);
}

/** True when the territory's mainland states still form one connected block without `drop`. */
function connectedWithout(plan: Plan, t: number, drop: string): boolean {
  const mine = STATE_CODES.filter((c) => c !== drop && !ISLANDS.has(c) && holds(plan, t, c));
  if (mine.length <= 1) return true;
  const set = new Set(mine);
  const seen = new Set([mine[0]]);
  const stack = [mine[0]];
  while (stack.length) {
    const c = stack.pop()!;
    for (const n of neighboursOf(c)) {
      if (set.has(n) && !seen.has(n)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return seen.size === set.size;
}

/** For a split state and one of its neighbours: the county nearest that neighbour, whose owner is the one across the border. */
const BORDER_COUNTY: Record<string, number> = {};
for (const code of SPLIT_CODES)
  for (const n of neighboursOf(code)) {
    const [, , , , lat, lon] = STATE_ROWS[n];
    let best = -1;
    let bestD = Infinity;
    for (const i of STATE_UNITS[code]) {
      const d = miles(lat, lon, UNITS[i].lat, UNITS[i].lon);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    BORDER_COUNTY[`${code}>${n}`] = best;
  }

/** Smallest improvement in unevenness worth a move: about two thirds of a balance point. */
const MIN_GAIN = 0.004;

/**
 * Greedy rebalancing: move one whole border state at a time to a neighbouring territory, always the move that
 * evens the plan out most, until no move helps. Split states, island states and each rep's home state stay put,
 * and every territory stays one connected block. A rep with no states first gets their home state.
 */
export function autoBalance(plan: Plan, maxMoves = 24): Move[] {
  const moves: Move[] = [];
  let p = plan;
  for (let t = 0; t < p.reps; t++) {
    if (p.owner.includes(t) || isSplit(homeState(t))) continue;
    const code = homeState(t);
    const from = stateOwner(p, code);
    p = assignState(p, code, t);
    moves.push({ plan: p, state: code, from, to: t });
  }
  for (let k = moves.length; k < maxMoves; k++) {
    const base = unevenness(sumsOf(p.owner), p.reps);
    let best: { code: string; from: number; to: number; gain: number } | null = null;
    const owner = p.owner.slice();
    for (const code of STATE_CODES) {
      if (isSplit(code) || ISLANDS.has(code)) continue;
      const i = STATE_UNITS[code][0];
      const from = p.owner[i];
      if (homeState(from) === code) continue;
      const targets = new Set<number>();
      for (const n of neighboursOf(code)) {
        const j = isSplit(n) ? BORDER_COUNTY[`${n}>${code}`] : STATE_UNITS[n][0];
        if (p.owner[j] !== from && p.owner[j] < p.reps) targets.add(p.owner[j]);
      }
      if (!targets.size || !connectedWithout(p, from, code)) continue;
      for (const to of targets) {
        owner[i] = to;
        const gain = base - unevenness(sumsOf(owner), p.reps);
        owner[i] = from;
        if (gain > MIN_GAIN && (!best || gain > best.gain)) best = { code, from, to, gain };
      }
    }
    if (!best) break;
    p = assignState(p, best.code, best.to);
    moves.push({ plan: p, state: best.code, from: best.from, to: best.to });
  }
  return moves;
}

/* History and the transport clock -------------------------------------------------------------------- */

export type EntryKind = "start" | "state" | "county" | "auto" | "join" | "scenario";

export interface Entry {
  plan: Plan;
  kind: EntryKind;
  title: string;
  detail: string;
  /** Milliseconds at 1x before the playhead moves on to this entry. */
  hold: number;
  score: number;
}

type Speed = 1 | 10 | 60;

export interface Model {
  history: Entry[];
  pos: number;
  playing: boolean;
  speed: Speed;
  /** Milliseconds gathered toward the next entry. */
  acc: number;
  /** History indexes the running scenario covers, or null. */
  scenario: { from: number; to: number } | null;
}

export const TICK_MS = 250;
/** Replay pace of an edit at 1x. */
const EDIT_HOLD = 1500;
export const SCENARIO_SECONDS = 60;

export function entry(plan: Plan, kind: EntryKind, title: string, detail: string, hold = EDIT_HOLD): Entry {
  return { plan, kind, title, detail, hold, score: planScore(plan) };
}

export function initModel(): Model {
  const plan = startPlan();
  return { history: [entry(plan, "start", "Starting plan", "Eight reps, last year's territories", 0)], pos: 0, playing: true, speed: 1, acc: 0, scenario: null };
}

export function step(m: Model): Model {
  const last = m.history.length - 1;
  if (!m.playing || m.pos >= last) return m.scenario && m.pos >= m.scenario.to ? { ...m, scenario: null } : m;
  let acc = m.acc + TICK_MS * m.speed;
  let pos = m.pos;
  while (pos < last && acc >= m.history[pos + 1].hold) {
    acc -= m.history[pos + 1].hold;
    pos++;
  }
  if (pos >= last) acc = 0;
  const scenario = m.scenario && pos >= m.scenario.to ? null : m.scenario;
  return { ...m, pos, acc, scenario };
}

/** Adds entries after the playhead, dropping anything that was ahead of it (like redo after a new edit). */
export function pushEntries(m: Model, entries: Entry[], play: boolean): Model {
  if (!entries.length) return m;
  const history = [...m.history.slice(0, m.pos + 1), ...entries];
  // A single click shows at once; a batch plays out from the playhead.
  if (!play) return { ...m, history, pos: history.length - 1, acc: 0, scenario: null };
  return { ...m, history, acc: 0, playing: true, scenario: null };
}

export function scenarioProgress(m: Model): number {
  if (!m.scenario) return 0;
  let total = 0;
  let done = 0;
  for (let i = m.scenario.from + 1; i <= m.scenario.to; i++) {
    total += m.history[i].hold;
    if (i <= m.pos) done += m.history[i].hold;
  }
  return total ? Math.min(1, (done + m.acc) / total) : 1;
}

/* Wording -------------------------------------------------------------------------------------------- */

export const fmtM = (v: number, digits = 1) => `$${v.toFixed(digits)}M`;

export function hoursText(h: number): string {
  const mins = Math.round(h * 60);
  if (mins < 60) return `${mins} min`;
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  return mm ? `${hh} h ${mm} min` : `${hh} h`;
}

export function bandText(off: number, band: Band): string {
  if (band === "empty") return "No states yet";
  if (band === "in") return "In band";
  return `${Math.round(Math.abs(off) * 100)}% ${off > 0 ? "over" : "under"}`;
}

export function scoreDetail(before: number, after: number): string {
  return before === after ? `Balance stays ${after}` : `Balance ${before} to ${after}`;
}

/* The scenario ---------------------------------------------------------------------------------------- */

/** The carve, state by state: Sofia's home state first, then outward through the two overloaded territories. */
const CARVE = ["VA", "NC", "MD", "DC", "DE", "PA", "SC"];

/**
 * A ninth rep joins, and auto-balance carves a Mid-Atlantic territory out of the Northeast and the Southeast.
 * Starts from the starting plan; the entries' holds add up to about a minute at 1x.
 */
export function scenarioEntries(): Entry[] {
  const t = NEW_TERRITORY;
  const def = TERRITORIES[t];
  let plan: Plan = { ...startPlan(), reps: MAX_REPS };
  const before = planScore(startPlan());
  const out: Entry[] = [];
  out.push(entry(plan, "join", `${def.rep} joins`, `${def.name}, based in ${def.base.city}. ${scoreDetail(before, planScore(plan))}`, 2500));
  let prev = planScore(plan);
  const carve: Entry[] = [];
  for (const code of CARVE) {
    const from = stateOwner(plan, code);
    plan = assignState(plan, code, t);
    const s = planScore(plan);
    carve.push(entry(plan, "scenario", `${stateName(code)} to ${def.name}`, `From ${TERRITORIES[from].name}. ${scoreDetail(prev, s)}`));
    prev = s;
  }
  const polish = autoBalance(plan, 4).map((mv) => {
    const s = planScore(mv.plan);
    const e = entry(mv.plan, "scenario", `${stateName(mv.state)} to ${TERRITORIES[mv.to].name}`, `From ${TERRITORIES[mv.from].name}. ${scoreDetail(prev, s)}`);
    prev = s;
    return e;
  });
  const polishHold = 4000;
  const carveHold = Math.round((SCENARIO_SECONDS * 1000 - 2500 - polish.length * polishHold) / carve.length);
  for (const e of carve) e.hold = carveHold;
  for (const e of polish) e.hold = polishHold;
  return [...out, ...carve, ...polish];
}
