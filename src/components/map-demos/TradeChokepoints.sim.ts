/**
 * The trade model behind Trade chokepoints. Pure: no React.
 *
 * Shipping lanes and every country's trade are routed over the sea network with Dijkstra.
 * Closing a chokepoint removes it from the network, so lanes find the next shortest way
 * round, or none. Daily transits at each chokepoint are its lanes plus local traffic, with
 * seasons, the Lunar New Year lull and day-to-day noise. Ships that are diverted reach their
 * new route over a couple of weeks, so rises ramp up while drops are immediate.
 *
 * Transit counts are simulated at real-world scale. Lanes stand for whole corridors.
 */
import type { Status } from "@/components/dashboards/kit";
import { CHOKE, CHOKE_IDS, COUNTRIES, EDGES, GATEWAY_MASS, NODE, PASS_COST, PORT, ZONE, edgeKey, type ChokeId, type ZoneId } from "./TradeChokepoints.geo";

/* Time. One model day is one calendar day; the map moves in weeks. */

const DAY_MS = 86_400_000;
/** Monday 2 January 2023, the first day on the scrubber. */
const START_MS = Date.UTC(2023, 0, 2);
/** Today, as a day index. Never earlier than a year in, so the example keeps its shape on a wrong clock. */
export const TODAY = Math.max(364, Math.floor((Date.now() - START_MS) / DAY_MS));
/** Weeks on the scrubber: the last one holds today. */
const WEEKS = Math.floor(TODAY / 7) + 1;
export const LAST_WEEK = WEEKS - 1;
/** The daily chart runs on past today, as a projection. */
const AHEAD_WEEKS = 13;
export const DAYS = (WEEKS + AHEAD_WEEKS) * 7;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dateOf(day: number): string {
  const d = new Date(START_MS + day * DAY_MS);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function shortDate(day: number): string {
  const d = new Date(START_MS + day * DAY_MS);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function isoOf(day: number): string {
  return new Date(START_MS + day * DAY_MS).toISOString().slice(0, 10);
}

export const weekLabel = (week: number) => `Week of ${dateOf(week * 7)}`;

/* Lanes. */

type Cargo = "Containers" | "Crude oil" | "Grain" | "LNG and grain" | "Mixed cargo" | "Soybeans and ore";

/** Fuel burned per nautical mile, tonnes. A large box ship at 14 knots burns about 100 t a day. */
const BURN: Record<Cargo, number> = {
  Containers: 0.3,
  "Crude oil": 0.2,
  Grain: 0.12,
  "LNG and grain": 0.24,
  "Mixed cargo": 0.18,
  "Soybeans and ore": 0.14,
};

/** Very low sulphur fuel oil, US dollars a tonne. */
const FUEL_PRICE = 620;
/** Service speed, knots. */
const KNOTS = 14;
const NM_PER_DAY = KNOTS * 24;

export interface Lane {
  id: string;
  from: string;
  to: string;
  name: string;
  cargo: Cargo;
  /** Ships a week, both directions. */
  ships: number;
  /** Has an East Asian end, so it slows down over the Lunar New Year. */
  asia: boolean;
}

type LaneRow = [from: string, to: string, cargo: Cargo, ships: number];

const LANE_ROWS: LaneRow[] = [
  ["shanghai", "rotterdam", "Containers", 84],
  ["shenzhen", "hamburg", "Containers", 56],
  ["singapore", "genoa", "Containers", 63],
  ["busan", "piraeus", "Containers", 35],
  ["rastanura", "rotterdam", "Crude oil", 49],
  ["mumbai", "valencia", "Containers", 42],
  ["constanta", "shanghai", "Grain", 21],
  ["singapore", "newyork", "Containers", 28],
  ["jeddah", "genoa", "Mixed cargo", 25],
  ["jeddah", "singapore", "Mixed cargo", 25],
  ["shanghai", "newyork", "Containers", 50],
  ["houston", "tokyo", "LNG and grain", 45],
  ["busan", "savannah", "Containers", 30],
  ["callao", "rotterdam", "Mixed cargo", 35],
  ["rastanura", "shanghai", "Crude oil", 85],
  ["rastanura", "mumbai", "Crude oil", 50],
  ["rastanura", "tokyo", "Crude oil", 50],
  ["santos", "shanghai", "Soybeans and ore", 45],
  ["lagos", "shanghai", "Crude oil", 25],
  ["durban", "rotterdam", "Mixed cargo", 25],
  ["genoa", "newyork", "Containers", 30],
  ["valencia", "rotterdam", "Containers", 40],
  ["constanta", "genoa", "Grain", 70],
];

const ASIA_PORTS = new Set(["shanghai", "shenzhen", "qingdao", "busan", "tokyo"]);

export const LANES: Lane[] = LANE_ROWS.map(([from, to, cargo, ships]) => ({
  id: `${from}-${to}`,
  from,
  to,
  name: `${PORT[from].name} to ${PORT[to].name}`,
  cargo,
  ships,
  asia: ASIA_PORTS.has(from) || ASIA_PORTS.has(to),
}));

/** The lane the headline figure follows. */
export const ASIA_EUROPE = LANES.findIndex((l) => l.id === "shanghai-rotterdam");

/* Routing. */

interface Arc {
  to: string;
  nm: number;
  cost: number;
}

const ADJ = new Map<string, Arc[]>();
for (const e of EDGES) {
  if (!ADJ.has(e.a)) ADJ.set(e.a, []);
  if (!ADJ.has(e.b)) ADJ.set(e.b, []);
  ADJ.get(e.a)!.push({ to: e.b, nm: e.nm, cost: e.nm * e.cost + (PASS_COST[e.b] ?? 0) });
  ADJ.get(e.b)!.push({ to: e.a, nm: e.nm, cost: e.nm * e.cost + (PASS_COST[e.a] ?? 0) });
}

const CHOKE_SET = new Set<string>(CHOKE_IDS);

interface Tree {
  cost: Map<string, number>;
  dist: Map<string, number>;
  prev: Map<string, string>;
}

/** Single-source shortest paths that avoid closed chokepoints. */
function tree(from: string, closed: Set<string>): Tree {
  const cost = new Map<string, number>([[from, 0]]);
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  for (;;) {
    let best: string | null = null;
    let bestCost = Infinity;
    for (const [id, c] of cost) {
      if (!done.has(id) && c < bestCost) {
        best = id;
        bestCost = c;
      }
    }
    if (best === null) break;
    done.add(best);
    for (const arc of ADJ.get(best) ?? []) {
      if (closed.has(arc.to) || done.has(arc.to)) continue;
      const c = bestCost + arc.cost;
      if (c < (cost.get(arc.to) ?? Infinity)) {
        cost.set(arc.to, c);
        dist.set(arc.to, dist.get(best)! + arc.nm);
        prev.set(arc.to, best);
      }
    }
  }
  return { cost, dist, prev };
}

function pathTo(t: Tree, to: string): string[] | null {
  if (!t.dist.has(to)) return null;
  const path = [to];
  let at = to;
  while (t.prev.has(at)) {
    at = t.prev.get(at)!;
    path.push(at);
  }
  return path.reverse();
}

const chokesOn = (path: string[]) => path.filter((id) => CHOKE_SET.has(id)) as ChokeId[];

type LaneStatus = "normal" | "rerouted" | "blocked";

interface LaneRoute {
  /** Node ids, port to port. The normal route when the lane is blocked. */
  path: string[];
  status: LaneStatus;
  nm: number;
  normalNm: number;
  days: number;
  normalDays: number;
  /** Extra days at sea, or null when there is no route. */
  addedDays: number | null;
  /** Extra fuel per voyage, US dollars. */
  extraFuel: number;
  via: ChokeId[];
  /** For a blocked lane: the closed chokepoints on its normal route. */
  blockedBy: ChokeId[];
}

export interface DrawEdge {
  key: string;
  a: string;
  b: string;
  /** Ships a week on their normal route, rerouted onto this leg, and stuck because their route is closed. */
  normal: number;
  rerouted: number;
  blocked: number;
  lanes: number[];
}

export interface Routing {
  key: string;
  closed: ChokeId[];
  lanes: LaneRoute[];
  /** Lane ships a week through each chokepoint. */
  laneVia: Record<ChokeId, number>;
  edges: DrawEdge[];
  /** Per country: share of seaborne trade through each chokepoint, rerouted, and with no route. */
  share: Record<ChokeId, Float32Array>;
  rerouted: Float32Array;
  blocked: Float32Array;
  reroutedLanes: number;
  blockedLanes: number;
  reroutedShips: number;
  blockedShips: number;
  /** Extra fuel a week across all rerouted voyages, US dollars. */
  extraFuelWeek: number;
}

const GATEWAYS = Object.keys(GATEWAY_MASS);
/** How fast trade falls off with distance in the gravity model. */
const ALPHA = 0.75;
/** Below this distance, neighbours count as if they were this far, so next-door ports do not swamp the mix. */
const SELF_NM = 400;

const NORMAL_TREES = new Map<string, Tree>(GATEWAYS.map((g) => [g, tree(g, new Set())]));

/** Partner weights per gateway, from the normal sea distances. */
const PARTNERS: Map<string, [string, number][]> = new Map(
  GATEWAYS.map((g) => {
    const t = NORMAL_TREES.get(g)!;
    const raw: [string, number][] = GATEWAYS.map((h) => {
      if (h === g) return [h, 0];
      const d = Math.max(SELF_NM, t.dist.get(h) ?? Infinity);
      return [h, GATEWAY_MASS[h] / Math.pow(d, ALPHA)];
    });
    const sum = raw.reduce((s, [, w]) => s + w, 0);
    return [g, raw.map(([h, w]) => [h, w / sum] as [string, number])];
  }),
);

const LANE_NORMAL = LANES.map((l) => {
  const t = NORMAL_TREES.get(l.from) ?? tree(l.from, new Set());
  const path = pathTo(t, l.to);
  if (!path) throw new Error(`No normal route for ${l.id}`);
  return { path, nm: t.dist.get(l.to)!, via: chokesOn(path) };
});

const routings = new Map<string, Routing>();

function routing(closedIds: Iterable<ChokeId>): Routing {
  const closed = [...new Set(closedIds)].sort() as ChokeId[];
  const key = closed.join(",");
  const cached = routings.get(key);
  if (cached) return cached;
  const closedSet = new Set<string>(closed);

  const trees = new Map<string, Tree>();
  const treeFrom = (g: string) => {
    if (!closed.length) return NORMAL_TREES.get(g) ?? tree(g, closedSet);
    let t = trees.get(g);
    if (!t) {
      t = tree(g, closedSet);
      trees.set(g, t);
    }
    return t;
  };

  const laneVia = Object.fromEntries(CHOKE_IDS.map((c) => [c, 0])) as Record<ChokeId, number>;
  const edgeMap = new Map<string, DrawEdge>();
  const addEdges = (path: string[], ships: number, kind: "normal" | "rerouted" | "blocked", lane: number) => {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      if (Math.abs(NODE[a].lon - NODE[b].lon) > 180) continue;
      const k = edgeKey(a, b);
      let e = edgeMap.get(k);
      if (!e) {
        e = { key: k, a: a < b ? a : b, b: a < b ? b : a, normal: 0, rerouted: 0, blocked: 0, lanes: [] };
        edgeMap.set(k, e);
      }
      e[kind] += ships;
      if (!e.lanes.includes(lane)) e.lanes.push(lane);
    }
  };

  let reroutedLanes = 0;
  let blockedLanes = 0;
  let reroutedShips = 0;
  let blockedShips = 0;
  let extraFuelWeek = 0;

  const lanes: LaneRoute[] = LANES.map((lane, i) => {
    const normal = LANE_NORMAL[i];
    const blockedBy = normal.via.filter((c) => closedSet.has(c));
    const normalDays = normal.nm / NM_PER_DAY;
    if (!blockedBy.length) {
      for (const c of normal.via) laneVia[c] += lane.ships;
      addEdges(normal.path, lane.ships, "normal", i);
      return { path: normal.path, status: "normal", nm: normal.nm, normalNm: normal.nm, days: normalDays, normalDays, addedDays: 0, extraFuel: 0, via: normal.via, blockedBy };
    }
    const t = treeFrom(lane.from);
    const path = pathTo(t, lane.to);
    if (!path) {
      blockedLanes++;
      blockedShips += lane.ships;
      // Draw the stretch up to the first closed chokepoint from each end: the ships that cannot get through.
      addEdges(normal.path, lane.ships, "blocked", i);
      return { path: normal.path, status: "blocked", nm: normal.nm, normalNm: normal.nm, days: normalDays, normalDays, addedDays: null, extraFuel: 0, via: [], blockedBy };
    }
    const dist = t.dist.get(lane.to)!;
    const via = chokesOn(path);
    for (const c of via) laneVia[c] += lane.ships;
    addEdges(path, lane.ships, "rerouted", i);
    const extraNm = Math.max(0, dist - normal.nm);
    const extraFuel = extraNm * BURN[lane.cargo] * FUEL_PRICE;
    reroutedLanes++;
    reroutedShips += lane.ships;
    extraFuelWeek += extraFuel * lane.ships;
    return { path, status: "rerouted", nm: dist, normalNm: normal.nm, days: dist / NM_PER_DAY, normalDays, addedDays: extraNm / NM_PER_DAY, extraFuel, via, blockedBy };
  });

  // Country trade: each gateway's partners, routed under the same closures.
  const gwShare = new Map<string, { via: Record<ChokeId, number>; rerouted: number; blocked: number }>();
  for (const g of GATEWAYS) {
    const t = treeFrom(g);
    const t0 = NORMAL_TREES.get(g)!;
    const via = Object.fromEntries(CHOKE_IDS.map((c) => [c, 0])) as Record<ChokeId, number>;
    let rerouted = 0;
    let blocked = 0;
    for (const [h, w] of PARTNERS.get(g)!) {
      if (h === g) continue;
      const path = pathTo(t, h);
      if (!path) {
        blocked += w;
        rerouted += w;
        continue;
      }
      for (const c of chokesOn(path)) via[c] += w;
      if (closed.length && (t.dist.get(h) ?? 0) > (t0.dist.get(h) ?? 0) + 1) rerouted += w;
    }
    gwShare.set(g, { via, rerouted, blocked });
  }
  const share = Object.fromEntries(CHOKE_IDS.map((c) => [c, new Float32Array(COUNTRIES.length)])) as Record<ChokeId, Float32Array>;
  const rerouted = new Float32Array(COUNTRIES.length);
  const blocked = new Float32Array(COUNTRIES.length);
  COUNTRIES.forEach((country, i) => {
    for (const [g, w] of country.gateways) {
      const s = gwShare.get(g);
      if (!s) continue;
      for (const c of CHOKE_IDS) share[c][i] += w * s.via[c];
      rerouted[i] += w * s.rerouted;
      blocked[i] += w * s.blocked;
    }
  });

  const r: Routing = {
    key,
    closed,
    lanes,
    laneVia,
    edges: [...edgeMap.values()],
    share,
    rerouted,
    blocked,
    reroutedLanes,
    blockedLanes,
    reroutedShips,
    blockedShips,
    extraFuelWeek,
  };
  routings.set(key, r);
  return r;
}

const NORMAL = routing([]);

/** Traffic at each chokepoint that the lanes do not stand for: regional trade, feeders, tankers on short runs. */
const LOCAL = Object.fromEntries(CHOKE_IDS.map((c) => [c, Math.max(CHOKE[c].normal * 0.12, CHOKE[c].normal - NORMAL.laneVia[c] / 7)])) as Record<ChokeId, number>;

/** The chokepoint that gains the most ships when this one closes, for the comparison chart. */
export const PARTNER: Record<ChokeId, ChokeId | null> = Object.fromEntries(
  CHOKE_IDS.map((c) => {
    const r = routing([c]);
    let best: ChokeId | null = null;
    let gain = 2 * 7;
    for (const o of CHOKE_IDS) {
      if (o === c) continue;
      const d = r.laneVia[o] - NORMAL.laneVia[o];
      if (d > gain) {
        gain = d;
        best = o;
      }
    }
    return [c, best];
  }),
) as Record<ChokeId, ChokeId | null>;

/* The plan: closures and security warnings on the timeline, in weeks. */

export type Reason = "you" | "security";

interface Closure {
  id: string;
  choke: ChokeId;
  from: number;
  /** First week open again, or null while it stays closed. */
  to: number | null;
  reason: Reason;
}

interface Warning {
  id: string;
  zone: ZoneId;
  from: number;
  to: number | null;
}

export interface Plan {
  closures: Closure[];
  warnings: Warning[];
}

export const EMPTY_PLAN: Plan = { closures: [], warnings: [] };

const activeIn = (from: number, to: number | null, week: number) => from <= week && (to === null || week < to);

export function closedAt(plan: Plan, week: number): ChokeId[] {
  return CHOKE_IDS.filter((c) => plan.closures.some((x) => x.choke === c && activeIn(x.from, x.to, week)));
}

export function warningsAt(plan: Plan, week: number): ZoneId[] {
  return plan.warnings.filter((w) => activeIn(w.from, w.to, week)).map((w) => w.zone);
}

/** Security zones to draw: a warning, or a closure for security reasons. */
export function zonesAt(plan: Plan, week: number): { zone: ZoneId; closed: boolean }[] {
  const out = new Map<ZoneId, boolean>();
  for (const z of warningsAt(plan, week)) out.set(z, false);
  for (const c of plan.closures) {
    if (c.reason !== "security" || !activeIn(c.from, c.to, week)) continue;
    for (const z of Object.values(ZONE)) if (z.choke === c.choke) out.set(z.id, true);
  }
  return [...out].map(([zone, closed]) => ({ zone, closed }));
}

let seq = 0;
const nextId = (p: string) => `${p}${++seq}`;

/** Closes a chokepoint from `week` on. A later closure of the same chokepoint is folded in. */
export function closeAt(plan: Plan, choke: ChokeId, week: number, reason: Reason): Plan {
  if (closedAt(plan, week).includes(choke)) return plan;
  const kept = plan.closures.filter((c) => c.choke !== choke || c.from < week);
  const later = plan.closures.filter((c) => c.choke === choke && c.from > week);
  const to = later.length ? later.reduce<number | null>((m, c) => (m === null || c.to === null ? null : Math.max(m, c.to)), 0) : null;
  return { ...plan, closures: [...kept, { id: nextId("c"), choke, from: week, to, reason }] };
}

/** Reopens a chokepoint from `week` on. A closure that starts this week never happened. */
export function reopenAt(plan: Plan, choke: ChokeId, week: number): Plan {
  const closures = plan.closures.flatMap((c) => {
    if (c.choke !== choke || !activeIn(c.from, c.to, week)) return [c];
    if (c.from >= week) return [];
    return [{ ...c, to: week }];
  });
  const warnings = plan.warnings.flatMap((w) => {
    if (ZONE[w.zone].choke !== choke || !activeIn(w.from, w.to, week)) return [w];
    if (w.from >= week) return [];
    return [{ ...w, to: week }];
  });
  return { closures, warnings };
}

function warnAt(plan: Plan, zone: ZoneId, week: number): Plan {
  if (warningsAt(plan, week).includes(zone)) return plan;
  return { ...plan, warnings: [...plan.warnings, { id: nextId("w"), zone, from: week, to: null }] };
}

/** Drops whatever the plan schedules after `week`: used when a scripted scenario is stopped. */
export function truncateAfter(plan: Plan, week: number): Plan {
  return {
    closures: plan.closures.filter((c) => c.from <= week),
    warnings: plan.warnings.filter((w) => w.from <= week),
  };
}

/* Daily transits. */

function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Lunar New Year, as day indexes. Factories close and Asian lanes thin out for two to three weeks. */
const LUNAR_NEW_YEAR = [Date.UTC(2023, 0, 22), Date.UTC(2024, 1, 10), Date.UTC(2025, 0, 29), Date.UTC(2026, 1, 17), Date.UTC(2027, 1, 6), Date.UTC(2028, 0, 26)].map((t) =>
  Math.round((t - START_MS) / DAY_MS),
);

function lunarFactor(day: number): number {
  for (const d of LUNAR_NEW_YEAR) {
    const t = day - d;
    if (t >= -3 && t < 0) return 0.95;
    if (t >= 0 && t < 18) return 0.8 + 0.2 * (t / 18) ** 2;
  }
  return 1;
}

/** Peak season late in the year, a little growth year on year. */
const season = (day: number) => (1 + 0.035 * Math.sin(((day / 365.25 - 0.42) * 2 * Math.PI))) * (1 + 0.015 * (day / 365.25));

const CHOKE_INDEX = Object.fromEntries(CHOKE_IDS.map((c, i) => [c, i])) as Record<ChokeId, number>;

export interface Model {
  plan: Plan;
  /** Routing key per week, scrubber weeks and the weeks ahead. */
  keys: string[];
  daily: Record<ChokeId, Float32Array>;
  weekly: Record<ChokeId, Float32Array>;
}

export function buildModel(plan: Plan): Model {
  const totalWeeks = WEEKS + AHEAD_WEEKS;
  const keys: string[] = [];
  const routes: Routing[] = [];
  for (let w = 0; w < totalWeeks; w++) {
    const r = routing(closedAt(plan, w));
    keys.push(r.key);
    routes.push(r);
  }
  const daily = Object.fromEntries(CHOKE_IDS.map((c) => [c, new Float32Array(DAYS)])) as Record<ChokeId, Float32Array>;
  const weekly = Object.fromEntries(CHOKE_IDS.map((c) => [c, new Float32Array(totalWeeks)])) as Record<ChokeId, Float32Array>;

  // Lane ships through each chokepoint, split by whether the lane slows over the Lunar New Year.
  const viaCache = new Map<string, { asia: Float64Array; rest: Float64Array }>();
  const viaOf = (r: Routing) => {
    let v = viaCache.get(r.key);
    if (!v) {
      v = { asia: new Float64Array(CHOKE_IDS.length), rest: new Float64Array(CHOKE_IDS.length) };
      r.lanes.forEach((lr, i) => {
        if (lr.status === "blocked") return;
        for (const c of lr.via) (LANES[i].asia ? v!.asia : v!.rest)[CHOKE_INDEX[c]] += LANES[i].ships / 7;
      });
      viaCache.set(r.key, v);
    }
    return v;
  };

  CHOKE_IDS.forEach((c, ci) => {
    const out = daily[c];
    let level = -1;
    for (let d = 0; d < DAYS; d++) {
      const r = routes[Math.floor(d / 7)];
      const v = viaOf(r);
      const lunar = lunarFactor(d);
      const closed = r.closed.includes(c);
      const local = LOCAL[c] * (closed ? 0.08 : 1) * (c === "malacca" ? 0.6 + 0.4 * lunar : 1);
      const target = (local + v.asia[ci] * lunar + v.rest[ci]) * season(d);
      if (level < 0) level = target;
      // Drops are immediate; diverted ships take a couple of weeks to reach their new route.
      level += (target - level) * (target < level ? 0.6 : 0.2);
      const noise = 1 + 0.07 * (hash(ci + 1, d) - 0.5) + 0.05 * (hash(ci + 101, Math.floor(d / 7)) - 0.5);
      out[d] = Math.max(0, level * noise);
    }
    for (let w = 0; w < totalWeeks; w++) {
      let s = 0;
      for (let d = w * 7; d < w * 7 + 7; d++) s += out[d];
      weekly[c][w] = s / 7;
    }
  });
  return { plan, keys, daily, weekly };
}

/** The model with nothing closed: what "normal" means for every week. */
const CALM = buildModel(EMPTY_PLAN);

export interface ChokeState {
  status: Status;
  word: string;
  ships: number;
  normal: number;
  ratio: number;
  closed: boolean;
}

export function chokeState(model: Model, c: ChokeId, week: number): ChokeState {
  const ships = model.weekly[c][week];
  const normal = CALM.weekly[c][week];
  const ratio = normal > 0 ? ships / normal : 1;
  const closed = closedAt(model.plan, week).includes(c);
  const warned = warningsAt(model.plan, week).some((z) => ZONE[z].choke === c);
  const base = { ships, normal, ratio, closed };
  if (closed) return { ...base, status: "critical", word: "Closed" };
  if (ratio < 0.6) return { ...base, status: "critical", word: "Disrupted" };
  if (warned) return { ...base, status: "watch", word: "Warning" };
  if (ratio < 0.85) return { ...base, status: "watch", word: "Below normal" };
  if (ratio > 1.4) return { ...base, status: "watch", word: "Busy" };
  return { ...base, status: "normal", word: "Open" };
}

export const routingAt = (model: Model, week: number) => routing(model.keys[week] ? (model.keys[week].split(",").filter(Boolean) as ChokeId[]) : []);

/* Events for the alert rail and the chart's time markers. */

export interface ModelEvent {
  id: string;
  week: number;
  status: Status;
  title: string;
  detail?: string;
  /** Short label for the chart. */
  mark: string;
}

const fmtDays = (d: number) => (d >= 9.95 ? d.toFixed(0) : d.toFixed(1));

export function events(model: Model): ModelEvent[] {
  const out: ModelEvent[] = [];
  const plan = model.plan;
  for (const w of plan.warnings) {
    const zone = ZONE[w.zone];
    out.push({ id: `${w.id}-on`, week: w.from, status: "watch", title: `Security warning for ${zone.where}`, detail: "Merchant ships are advised to review their passage", mark: "Security warning" });
  }
  for (const c of plan.closures) {
    const ch = CHOKE[c.choke];
    const before = routing(closedAt(plan, c.from - 1));
    const after = routingAt(model, c.from);
    const moved = after.reroutedLanes - before.reroutedLanes;
    const stuck = after.blockedLanes - before.blockedLanes;
    const worst = after.lanes.reduce((m, l, i) => (l.status === "rerouted" && before.lanes[i].status !== "rerouted" ? Math.max(m, l.addedDays ?? 0) : m), 0);
    const parts: string[] = [];
    const ae = after.lanes[ASIA_EUROPE];
    if (moved > 0) parts.push(`${moved} ${moved === 1 ? "lane" : "lanes"} rerouted`);
    if (ae.status === "rerouted" && before.lanes[ASIA_EUROPE].status !== "rerouted") parts.push(`Shanghai to Rotterdam takes ${fmtDays(ae.addedDays ?? 0)} more days`);
    else if (moved > 0) parts.push(`Voyages up to ${fmtDays(worst)} days longer`);
    if (stuck > 0) parts.push(`${stuck} ${stuck === 1 ? "lane has" : "lanes have"} no sea route`);
    const title = c.choke === "bab" && c.reason === "security" ? "Red Sea closed to through traffic" : `${ch.name} closed`;
    out.push({ id: `${c.id}-on`, week: c.from, status: "critical", title, detail: parts.length ? parts.join(". ") : "No lane uses it, so nothing reroutes", mark: `${ch.short} closed` });

    // Two weeks on: the chokepoint that took the most extra ships.
    const check = c.from + 2;
    if (check < WEEKS + AHEAD_WEEKS && (c.to === null || check < c.to)) {
      let best: ChokeId | null = null;
      let gain = 1.25;
      for (const o of CHOKE_IDS) {
        const ratio = model.weekly[o][check] / CALM.weekly[o][check];
        if (ratio > gain) {
          gain = ratio;
          best = o;
        }
      }
      if (best) out.push({ id: `${c.id}-busy`, week: check, status: "watch", title: `${CHOKE[best].name} transits up ${Math.round((gain - 1) * 100)}% on normal`, detail: `${Math.round(model.weekly[best][check])} ships a day, against ${Math.round(CALM.weekly[best][check])} in a normal week`, mark: "" });
    }
    if (c.to !== null) out.push({ id: `${c.id}-off`, week: c.to, status: "normal", title: `${ch.name} reopened`, detail: "Lanes return to their normal routes", mark: `${ch.short} reopened` });
  }
  return out.sort((a, b) => a.week - b.week || (a.status === "critical" ? -1 : 1));
}

/* The scripted scenario: a security warning, then the Red Sea closes to through traffic. */

export const SCENARIO_SECONDS = 60;
/** The scenario replays the last 20 weeks. */
const SCENARIO_WEEKS = 20;
const SCENARIO_START = Math.max(0, LAST_WEEK - (SCENARIO_WEEKS - 1));
const SCENARIO_FROM_DAY = SCENARIO_START * 7;

export function scenarioDay(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return SCENARIO_FROM_DAY + p * (TODAY - SCENARIO_FROM_DAY);
}

export interface Beat {
  week: number;
  apply: (plan: Plan) => Plan;
  /** Select this chokepoint when the beat lands. */
  select?: ChokeId;
  /** Colour countries by rerouted trade from here on. */
  rerouted?: boolean;
}

export const BEATS: Beat[] = [
  { week: SCENARIO_START + 2, apply: (p) => warnAt(p, "redsea", SCENARIO_START + 2), select: "bab" },
  { week: SCENARIO_START + 4, apply: (p) => closeAt(p, "bab", SCENARIO_START + 4, "security"), select: "suez", rerouted: true },
];

/* Formatting. */

export const money = (usd: number) => (usd >= 1e9 ? `$${(usd / 1e9).toFixed(1)}B` : usd >= 1e6 ? `$${Math.round(usd / 1e6)}M` : usd >= 1e3 ? `$${Math.round(usd / 1e3)}K` : `$${Math.round(usd)}`);
export const days1 = (d: number) => (d >= 9.95 ? d.toFixed(0) : d.toFixed(1));
