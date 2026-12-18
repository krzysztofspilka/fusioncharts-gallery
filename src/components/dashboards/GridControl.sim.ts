/**
 * Grid control room simulation. Pure functions, no React.
 *
 * One tick is one second of wall time. In normal running it is also one second of
 * grid time; the demo incident runs the clock six times faster once the first
 * half minute has played out. Frequency comes from an aggregated swing equation
 * integrated in 50 ms steps: supply against demand, system inertia, load relief
 * and four response services. Circuit flows come from a DC power flow on each
 * voltage level, so an open breaker or a battery kicking in moves power the way
 * the network would. The control room re-dispatches on its own when a loss or
 * an overload lasts.
 */

import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";
import {
  BUSES,
  CIRCUITS,
  circuitName,
  HOLD_PRICE,
  LEVELS,
  LINKS,
  MIX,
  REQUIREMENT,
  SERVICE_SPLIT,
  SGT_LIMIT,
  SGTS,
  SUB_BY_ID,
  SUBS,
  TRIP_LINK,
  UNITS,
  type Level,
  type Region,
} from "@/components/dashboards/GridControl.net";

export const TICK_MS = 1000;
export const DAY = 86400;
const H = 0.05;
const F0 = 50;

/** Grid time when the page opens, and when the demo incident starts. */
const START = 14 * 3600 + 2 * 60;
const SCENARIO_START = 14 * 3600 + 4 * 60 + 50;
export const SCENARIO_TICKS = 90;
const TRIP_AT = 9;
const WARP_AT = 40;
const WARP = 6;

const FRAME_CAP = 3600;
const MINUTE_CAP = 1500;
const MIX_CAP = 2900;
const LOG_CAP = 40;

/** Seconds of grid time between updates, per panel. */
const CADENCE = { node: 2, bullets: 5, mix: 30, links: 30, minute: 60, resp: 300, respEvent: 30, fault: 900, cost: 900 } as const;

export const BAND = { op: [49.8, 50.2], stat: [49.5, 50.5] } as const;
const RESPONSE_TAU = [0.4, 4, 18, 5];

// ---------------------------------------------------------------- topology

const INDEX: Record<string, number> = {};
const LEVEL_SUBS = {} as Record<Level, string[]>;
for (const lv of LEVELS) {
  LEVEL_SUBS[lv] = SUBS.filter((s) => s.level === lv).map((s) => s.id);
  LEVEL_SUBS[lv].forEach((id, i) => (INDEX[id] = i));
}
export const SUB_INDEX: Record<string, number> = Object.fromEntries(SUBS.map((s, i) => [s.id, i]));

interface Branch {
  a: number;
  b: number;
  x: number;
}

const BRANCHES: Branch[] = CIRCUITS.map((cd) => {
  const A = SUB_BY_ID[cd.from];
  const B = SUB_BY_ID[cd.to];
  return { a: INDEX[cd.from], b: INDEX[cd.to], x: 0.002 + Math.hypot(A.x - B.x, A.y - B.y) * 0.001 };
});

export const LEVEL_CIRCUITS = {} as Record<Level, number[]>;
for (const lv of LEVELS) LEVEL_CIRCUITS[lv] = CIRCUITS.map((cd, i) => (cd.level === lv ? i : -1)).filter((i) => i >= 0);

const NEIGHBOURS: Record<string, string[]> = {};
for (const cd of CIRCUITS) {
  for (const [a, b] of [[cd.from, cd.to], [cd.to, cd.from]]) {
    const list = (NEIGHBOURS[a] ??= []);
    if (!list.includes(b)) list.push(b);
  }
}

const BUS_IDS = LEVEL_SUBS["400"];
const GAS_CAP = BUS_IDS.reduce((a, id) => a + (BUSES[id].gas ?? 0), 0);
const RESPONSE_TOTAL = [0, 1, 2, 3].map((s) => BUS_IDS.reduce((a, id) => a + BUSES[id].response[s], 0));
/** MW held per service when nothing is being delivered. */
export const SERVICE_CAP = RESPONSE_TOTAL;

// ---------------------------------------------------------------- profiles

const tod = (t: number) => (((t % DAY) + DAY) % DAY) / 3600;

function curve(knots: [number, number][], h: number): number {
  for (let i = 1; i < knots.length; i++) {
    const [h1, v1] = knots[i];
    const [h0, v0] = knots[i - 1];
    if (h <= h1) {
      const u = (h - h0) / (h1 - h0);
      return v0 + (v1 - v0) * (1 - Math.cos(Math.PI * u)) * 0.5;
    }
  }
  return knots[knots.length - 1][1];
}

const DEMAND: [number, number][] = [
  [0, 25.5], [1, 24.2], [2, 23.3], [3, 22.8], [4, 22.6], [5, 23.2], [6, 25.4], [7, 28.8], [8, 31.2], [9, 32], [10, 32.2], [11, 32.3],
  [12, 32.4], [13, 32.6], [14, 33], [15, 34.2], [16, 36.6], [17, 38.4], [17.5, 38.6], [18, 38.1], [19, 36.4], [20, 34], [21, 31.4],
  [22, 28.9], [23, 26.9], [24, 25.5],
];

const HYDRO: [number, number][] = [
  [0, -600], [1, -800], [5, -800], [6, 0], [7, 500], [9, 450], [12, 400], [14, 600], [16, 650], [17, 700], [19, 700], [20, 500],
  [22, 0], [23, -400], [24, -600],
];

/** Day-ahead demand forecast, MW. */
export const forecastAt = (t: number) => curve(DEMAND, tod(t)) * 1000;
const err = (t: number) => 0.0095 * Math.sin((2 * Math.PI * t) / 19080 + 1.1) + 0.006 * Math.sin((2 * Math.PI * t) / 6120 + 0.4) + 0.0025 * Math.sin((2 * Math.PI * t) / 2220 + 2);
/** Actual national demand, MW. */
const demandAt = (t: number) => forecastAt(t) * (1 + err(t));
export const BAND_SHARE = 0.025;

function windAt(t: number, region: Region): number {
  const base = [0.66, 0.58, 0.52][region];
  const v = base + 0.1 * Math.sin((2 * Math.PI * t) / 32760 + region * 0.9) + 0.04 * Math.sin((2 * Math.PI * t) / 7920 + region * 2.1);
  return Math.min(0.95, Math.max(0.05, v));
}

function solarAt(t: number): number {
  const h = tod(t);
  if (h < 8.2 || h > 15.9) return 0;
  return 0.27 * Math.sin((Math.PI * (h - 8.2)) / 7.7) ** 1.3;
}

function ambientAt(t: number, region: Region): number {
  return [3, 5, 7][region] + 2.6 * Math.sin((2 * Math.PI * (tod(t) - 8)) / 24);
}

/** Dynamic line rating as a multiple of the static rating: cold air and wind cool the conductor. */
function dlrAt(t: number, region: Region): number {
  const ws = 3 + 9 * windAt(t, region);
  return Math.min(1.2, Math.max(0.94, 1 + 0.008 * (10 - ambientAt(t, region)) + 0.012 * (ws - 4)));
}

const linkSched = (i: number, t: number) => Math.max(-LINKS[i].cap, Math.min(LINKS[i].cap, LINKS[i].sched + 30 * Math.sin((2 * Math.PI * t) / 10800 + i)));

// ---------------------------------------------------------------- state

interface Ctrl {
  /** Grid time when the next instruction goes out. */
  dueAt: number | null;
  energyTarget: number;
  energy: number;
  shiftTarget: number;
  shift: number;
  /** Standing constraint on the Corrin Moor boundary in normal running, MW moved south. */
  hold: number;
  /** Batteries dispatched to cover a loss while reserve gas ramps up, MW. */
  bridge: number;
}

interface Phys {
  f: number;
  e: number;
  ds: number;
  resp: number[];
  staticOn: boolean;
  staticHold: number;
  up: boolean[];
  ctrl: Ctrl;
  hot: number[];
  /** Seconds the worst overload or the loss has lasted, for the control room's decision. */
  watch: number;
}

export interface Alarm {
  key: string;
  status: Status;
  title: string;
  detail: string;
  ref?: Ref;
}

type Ref = { kind: "circuit" | "sub" | "sgt" | "link"; id: string };

export interface LogEntry {
  id: string;
  t: number;
  status: Status;
  title: string;
  detail: string;
  ref?: Ref;
}

export interface Frame {
  t: number;
  f: number;
  rocof: number;
  demand: number;
  forecast: number;
  mix: number[];
  links: number[];
  up: boolean[];
  /** MW from → to, per circuit. */
  flow: number[];
  /** % of static rating, per circuit. */
  load: number[];
  /** Dynamic rating factor per region. */
  dlr: number[];
  amb: number[];
  inertia: number;
  largest: number;
  largestName: string;
  resp: number[];
  hot: number[];
  sgtLoad: number[];
  fault: number[];
  held: number[][];
  req: number[];
  cost: number[];
  costPanel: number[];
  alarms: Alarm[];
  over90: number;
  speed: number;
  renew: number;
  rev: Rev;
}

interface Rev {
  node: number;
  bullets: number;
  mix: number;
  links: number;
  minute: number;
  resp: number;
  fault: number;
  cost: number;
}

export interface MinuteRow {
  t: number;
  fLo: number;
  fHi: number;
  demand: number;
  forecast: number;
  renew: number;
  inertia: number;
  largest: number;
  over90: number;
  alarms: number;
  cost: number;
  load: number[];
  amb: number[];
  dlr: number[];
  hot: number[];
}

export interface MixRow {
  t: number;
  mix: number[];
}

export interface GridState {
  seed: number;
  tick: number;
  t: number;
  /** Epoch ms of midnight on the day the simulation shows as today. */
  day0: number;
  phys: Phys;
  cost: number[];
  costPanel: number[];
  held: number[][];
  req: number[];
  fault: number[];
  faultSync: number;
  due: Record<keyof Rev, number>;
  rev: Rev;
  acc: { lo: number; hi: number };
  /** Generation summed since the last mix sample, so each sample is a 30 s average. */
  mixAcc: { sum: number[]; n: number };
  frames: Frame[];
  minutes: MinuteRow[];
  mixRows: MixRow[];
  log: LogEntry[];
  alarms: Alarm[];
  sc: { k: number } | null;
  speed: number;
}

// ---------------------------------------------------------------- DC power flow

/** Breakers open for maintenance. Fixed for this demo. */
export const OPEN: boolean[] = CIRCUITS.map((cd) => !!cd.outage);

/** Inverse of each level's reduced susceptance matrix. The topology is fixed, so it is computed once. */
function invertLevel(lv: Level): number[][] {
  const m = LEVEL_SUBS[lv].length - 1;
  const A: number[][] = Array.from({ length: m }, (_, i) => [...new Array(m).fill(0), ...new Array(m).fill(0).map((_, j) => (i === j ? 1 : 0))]);
  for (const ci of LEVEL_CIRCUITS[lv]) {
    if (OPEN[ci]) continue;
    const br = BRANCHES[ci];
    const y = 1 / br.x;
    const i = br.a - 1;
    const j = br.b - 1;
    if (i >= 0) A[i][i] += y;
    if (j >= 0) A[j][j] += y;
    if (i >= 0 && j >= 0) {
      A[i][j] -= y;
      A[j][i] -= y;
    }
  }
  for (let col = 0; col < m; col++) {
    let piv = col;
    for (let r = col + 1; r < m; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (piv !== col) [A[col], A[piv]] = [A[piv], A[col]];
    const d = A[col][col];
    for (let cc = 0; cc < 2 * m; cc++) A[col][cc] /= d;
    for (let r = 0; r < m; r++) {
      if (r === col) continue;
      const k = A[r][col];
      if (k === 0) continue;
      for (let cc = 0; cc < 2 * m; cc++) A[r][cc] -= k * A[col][cc];
    }
  }
  return A.map((row) => row.slice(m));
}

const BINV = Object.fromEntries(LEVELS.map((lv) => [lv, invertLevel(lv)])) as Record<Level, number[][]>;

function dcFlow(lv: Level, inj: number[], flow: number[]): void {
  const inv = BINV[lv];
  const m = inv.length;
  const th = new Array(m + 1).fill(0);
  for (let i = 0; i < m; i++) {
    let v = 0;
    const row = inv[i];
    for (let j = 0; j < m; j++) v += row[j] * inj[j + 1];
    th[i + 1] = v;
  }
  for (const ci of LEVEL_CIRCUITS[lv]) {
    const br = BRANCHES[ci];
    flow[ci] = OPEN[ci] ? 0 : (th[br.a] - th[br.b]) / br.x;
  }
}

// ---------------------------------------------------------------- network snapshot

interface Net {
  flow: number[];
  mix: number[];
  links: number[];
  sgtMW: number[];
  sync: Record<string, number>;
  inertia: number;
  largest: number;
  largestName: string;
  /** Wind, solar and nuclear as scheduled, before any constraint action. */
  fixed: number;
}

const BUS_LINKS: Record<string, number[]> = Object.fromEntries(BUS_IDS.map((id) => [id, LINKS.map((l, i) => (l.bus === id ? i : -1)).filter((i) => i >= 0)]));
const BUS_REGION: Record<string, Region> = Object.fromEntries(BUS_IDS.map((id) => [id, SUB_BY_ID[id].region]));
/** Where the control room puts reserve it calls in, and where it moves generation to relieve the north. */
const ENERGY_AT: Record<string, number> = { TE: 0.5, MB: 0.25, FM: 0.25 };
const SHIFT_AT: Record<string, number> = { TE: 0.5, FM: 0.5 };
/** Southern battery fleets the control room calls first, and how much they can cover. */
const BRIDGE_AT: Record<string, number> = { TE: 0.6, SM: 0.4 };
const BRIDGE_MAX = 600;

interface Supply {
  /** Wind, solar and nuclear as scheduled, before any constraint action. */
  fixed: number;
  hydro: number;
  imports: number;
  schedImports: number;
}

function supplyAt(t: number, up: boolean[]): Supply {
  const solar = solarAt(t);
  let fixed = 0;
  for (const id of BUS_IDS) {
    const b = BUSES[id];
    fixed += (b.wind ?? 0) * windAt(t, BUS_REGION[id]) + (b.solar ?? 0) * solar + (b.nuclear ?? 0) * 0.97;
  }
  let imports = 0;
  let schedImports = 0;
  for (let i = 0; i < LINKS.length; i++) {
    const v = linkSched(i, t);
    schedImports += v;
    if (up[i]) imports += v;
  }
  return { fixed, hydro: curve(HYDRO, tod(t)), imports, schedImports };
}

/** Generation and flows for one moment, given the physical state and effective demand. */
function network(t: number, p: Phys, dEff: number): Net {
  const solar = solarAt(t);
  const sup = supplyAt(t, p.up);
  const hydroSched = sup.hydro;
  const linkFlow = LINKS.map((_, i) => (p.up[i] ? linkSched(i, t) : 0));
  const fixed = sup.fixed;
  const gasTotal = Math.max(1500, p.ds + p.e - fixed - hydroSched - sup.schedImports);

  const [fd, pr, se, st] = p.resp;
  const ctrl = p.ctrl;
  const inj400: number[] = [];
  const sync: Record<string, number> = {};
  const mix = [0, 0, 0, 0, 0, 0, 0];
  let inertia = dEff * 0.6;
  for (const id of BUS_IDS) {
    const b = BUSES[id];
    const r = b.response;
    const moved = ctrl.shift + ctrl.hold;
    const wind = (b.wind ?? 0) * windAt(t, BUS_REGION[id]) - (b.hydro ? moved * 0.3 : 0);
    const sol = (b.solar ?? 0) * solar;
    const nuc = (b.nuclear ?? 0) * 0.97;
    // Corrin Moor's pumped storage carries secondary response and starts on low-frequency relays.
    const hydro = b.hydro ? hydroSched - moved * 0.7 + (se * r[2]) / RESPONSE_TOTAL[2] + (st * r[3]) / RESPONSE_TOTAL[3] : 0;
    let gas = 0;
    if (b.gas) {
      gas = (gasTotal * b.gas) / GAS_CAP + ctrl.energy * (ENERGY_AT[id] ?? 0) + moved * (SHIFT_AT[id] ?? 0) + (pr * r[1]) / RESPONSE_TOTAL[1] + (se * r[2]) / RESPONSE_TOTAL[2];
    }
    const battery = (fd * r[0]) / RESPONSE_TOTAL[0] + ctrl.bridge * (BRIDGE_AT[id] ?? 0);
    const relief = b.hydro ? 0 : (st * r[3]) / RESPONSE_TOTAL[3];
    let links = 0;
    for (const i of BUS_LINKS[id]) links += linkFlow[i];
    inj400.push(wind + sol + nuc + hydro + gas + battery + links + relief - b.demand * dEff);
    sync[id] = (gas + nuc + Math.abs(hydro)) / 1000;
    inertia += (gas / 0.8) * 5 + (nuc / 0.95) * 5.5 + (Math.abs(hydro) / 0.75) * 3.5;
    mix[0] += wind;
    mix[1] += sol;
    mix[2] += gas;
    mix[3] += nuc;
    mix[4] += hydro;
    mix[5] += battery;
  }
  mix[6] = sup.imports;

  // The mismatch is what the spinning machines give up or absorb: share it by inertia.
  const mismatch = inj400.reduce((a, v) => a + v, 0);
  const weights = BUS_IDS.map((id) => sync[id]);
  const wsum = weights.reduce((a, v) => a + v, 0) || 1;
  const inj = inj400.map((v, i) => v - (mismatch * weights[i]) / wsum);

  const flow = new Array(CIRCUITS.length).fill(0);
  dcFlow("400", inj, flow);

  // 275 kV ring: the capital's load, a battery at Wrenfield and demand relief at Oxlade Street.
  const d275 = 0.22 * dEff * (BUSES.TE.demand + BUSES.HC.demand + BUSES.SM.demand);
  const lower = (lv: Level, total: number, extra: Record<string, number>) => {
    const ids = LEVEL_SUBS[lv];
    const v = ids.map((id) => -(SUB_BY_ID[id].load ?? 0) * total + (extra[id] ?? 0));
    const net = v.reduce((a, x) => a + x, 0);
    const supplies = ids.map((id) => SUB_BY_ID[id].supply ?? 0);
    const ssum = supplies.reduce((a, x) => a + x, 0);
    const slack = supplies.map((w) => (-net * w) / ssum);
    dcFlow(lv, v.map((x, i) => x + slack[i]), flow);
    return Object.fromEntries(ids.map((id, i) => [id, slack[i]]));
  };
  const s275 = lower("275", d275, { WF: fd * 0.15, OS: (st * 60) / RESPONSE_TOTAL[3] });
  const wN = windAt(t, 0);
  const d132 = 0.3 * dEff * (BUSES.BW.demand + BUSES.DV.demand);
  const s132 = lower("132", d132, { YB: 300 * wN, LH: 200 * wN, SV: 250 * wN, BH: fd * 0.2 });

  const hydroNow = mix[4];
  const sgtMW = SGTS.map((g) => {
    switch (g.sub) {
      case "BW":
        return Math.abs(s132.BW1) / 2;
      case "DV":
        return Math.abs(s132.DV1) / 2;
      case "TE":
        return Math.abs(s275.TE2) / 2;
      case "HC":
        return Math.abs(s275.HC2) / 2;
      case "SM":
        return Math.abs(s275.SM2) / 2;
      case "CM":
        return Math.abs(hydroNow) / 2;
      default:
        return (0.12 * BUSES[g.sub].demand * dEff) / 2;
    }
  });

  let largest = 0;
  let largestName = "";
  LINKS.forEach((l, i) => {
    if (p.up[i] && linkFlow[i] > largest) {
      largest = linkFlow[i];
      largestName = l.name;
    }
  });
  for (const u of UNITS) {
    const mw = u.bus === "IV" || u.bus === "GR" ? u.mw * 0.97 : Math.min(u.mw, (sync[u.bus] * 1000) / 3);
    if (mw > largest) {
      largest = mw;
      largestName = u.name;
    }
  }

  return { flow, mix, links: linkFlow, sgtMW, sync, inertia: inertia / 1000, largest, largestName, fixed };
}

// ---------------------------------------------------------------- ratings

const KV: Record<Level, number> = { "400": 400, "275": 275, "132": 132 };
const AMPS_PER_MW = (lv: Level) => 1000 / (Math.sqrt(3) * KV[lv] * 0.97);
const FLOOR: Record<Level, number> = { "400": 900, "275": 380, "132": 95 };

function basePhys(t: number): Phys {
  return {
    f: F0,
    e: 0,
    ds: demandAt(t),
    resp: [0, 0, 0, 0],
    staticOn: false,
    staticHold: 0,
    up: LINKS.map(() => true),
    ctrl: { dueAt: null, energyTarget: 0, energy: 0, shiftTarget: 0, shift: 0, hold: 0, bridge: 0 },
    hot: SGTS.map(() => 40),
    watch: 0,
  };
}

const REF = network(SCENARIO_START + 10, basePhys(SCENARIO_START + 10), demandAt(SCENARIO_START + 10));
/** Busiest flow of the day on each circuit, sampled every half hour. */
const PEAK: number[] = (() => {
  const peak = CIRCUITS.map(() => 0);
  for (let k = 0; k < 48; k++) {
    const t = k * 1800 + 900;
    const fl = network(t, basePhys(t), demandAt(t)).flow;
    fl.forEach((v, i) => (peak[i] = Math.max(peak[i], Math.abs(v))));
  }
  return peak;
})();

/** Static thermal rating per circuit, amps. Normal running stays inside it all day; the demo boundary is rated from the 14:05 case. */
export const RATING_A: number[] = CIRCUITS.map((cd, i) => {
  const pair = cd.outage ? CIRCUITS.findIndex((o) => !o.outage && o.from === cd.from && o.to === cd.to) : i;
  const src = CIRCUITS[pair];
  const flow = src.fromRef ? Math.abs(REF.flow[pair]) : PEAK[pair];
  const mw = Math.max(flow / src.design, FLOOR[cd.level]);
  return Math.round((mw * AMPS_PER_MW(cd.level)) / 10) * 10;
});
/** The constrained boundary: the circuit left in service while its pair is out for maintenance. */
const BOUNDARY = CIRCUITS.findIndex((cd) => cd.fromRef && !cd.outage);
const HOLD_AT = 87;
/** £ per MWh paid to move generation off the boundary. */
const HOLD_COST = 95;

const RATING_MW: number[] = CIRCUITS.map((cd, i) => RATING_A[i] / AMPS_PER_MW(cd.level));
export const ampsOf = (ci: number, mw: number) => Math.abs(mw) * AMPS_PER_MW(CIRCUITS[ci].level);

/** Percentage points of boundary loading removed per MW moved south. The DC flow is linear, so one difference is enough. */
const SENS = (() => {
  const t = SCENARIO_START;
  const p = basePhys(t);
  const a = network(t, p, demandAt(t)).flow[BOUNDARY];
  const b = network(t, { ...p, ctrl: { ...p.ctrl, hold: 100 } }, demandAt(t)).flow[BOUNDARY];
  return ((Math.abs(a) - Math.abs(b)) / RATING_MW[BOUNDARY]) * 100 / 100;
})();

/** The standing constraint that keeps the boundary under HOLD_AT in normal running. */
function holdFor(load: number, hold: number): number {
  if (load > HOLD_AT) return hold + (load - HOLD_AT + 1) / SENS;
  if (load < HOLD_AT - 6) return Math.max(0, hold - (HOLD_AT - 6 - load) / SENS);
  return hold;
}

// ---------------------------------------------------------------- helpers

export const clock = (t: number, seconds = true) => {
  const s = ((Math.round(t) % DAY) + DAY) % DAY;
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  return seconds ? `${hh}:${mm}:${String(s % 60).padStart(2, "0")}` : `${hh}:${mm}`;
};

function gauss(rand: () => number): number {
  const u = Math.max(1e-9, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

const push = <T,>(list: T[], item: T, cap: number) => (list.length >= cap ? [...list.slice(list.length - cap + 1), item] : [...list, item]);

function fdTarget(df: number): number {
  const a = Math.abs(df);
  if (a <= 0.015) return 0;
  const share = a <= 0.2 ? (0.05 * (a - 0.015)) / 0.185 : Math.min(1, 0.05 + (0.95 * (a - 0.2)) / 0.3);
  return Math.sign(df) * share * SERVICE_CAP[0];
}

const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

function heldOf(resp: number[]): number[][] {
  return SERVICE_CAP.map((cap, s) => {
    const free = Math.max(0, cap - Math.max(0, resp[s]));
    return SERVICE_SPLIT[s].map((share) => free * share);
  });
}

const reqOf = (largest: number) => REQUIREMENT.map((r) => r * largest);

function faultOf(sync: Record<string, number>): number[] {
  return SUBS.map((s) => {
    if (s.level === "400") {
      const near = (NEIGHBOURS[s.id] ?? []).reduce((a, n) => a + (sync[n] ?? 0), 0);
      return s.baseFault + 1.7 * (sync[s.id] ?? 0) + 0.5 * near;
    }
    return s.baseFault + 0.8 * (sync[s.parent] ?? 0) * (s.supply ? 1.2 : 1) - (s.level === "132" ? 0.6 : 0);
  });
}

const syncTotal = (sync: Record<string, number>) => Object.values(sync).reduce((a, v) => a + v, 0);

function costRates(t: number, d: number): number[] {
  const energy = 52000 + (25000 * (d - 30000)) / 8000;
  const constraint = Math.max(20000, 70000 + 120000 * (windAt(t, 0) - 0.4));
  const response = SERVICE_CAP.reduce((a, cap, s) => a + cap * HOLD_PRICE[s], 0);
  return [energy, constraint, response];
}

// ---------------------------------------------------------------- alarms

const LEVEL_WORD: Record<Status, number> = { normal: 0, offline: 1, watch: 2, critical: 3 };

function alarmsOf(f: number, load: number[], hot: number[], up: boolean[], prev: Alarm[]): Alarm[] {
  const had = new Map(prev.map((a) => [a.key, a.status]));
  const out: Alarm[] = [];
  const fPrev = had.get("f");
  const lo = 50 - f;
  const off = Math.abs(lo);
  const crit = off > 0.5 || (fPrev === "critical" && off > 0.48);
  const watch = off > 0.2 || (fPrev && off > 0.18);
  if (crit || watch) {
    out.push({
      key: "f",
      status: crit ? "critical" : "watch",
      title: crit ? "Frequency outside statutory band" : "Frequency outside operational band",
      detail: `${f.toFixed(3)} Hz, ${lo > 0 ? "below" : "above"} ${crit ? (lo > 0 ? "49.5" : "50.5") : lo > 0 ? "49.8" : "50.2"} Hz`,
    });
  }
  load.forEach((v, ci) => {
    const key = `c:${CIRCUITS[ci].id}`;
    const was = had.get(key);
    const c2 = v > 100 || (was === "critical" && v > 99.5);
    const w2 = v > 90 || (was && v > 89.5);
    if (c2 || w2) {
      out.push({
        key,
        status: c2 ? "critical" : "watch",
        title: `${circuitName(CIRCUITS[ci])} at ${pctText(v)}%`,
        detail: c2 ? "Above its thermal rating" : "Above 90% of its thermal rating",
        ref: { kind: "circuit", id: CIRCUITS[ci].id },
      });
    }
  });
  hot.forEach((v, gi) => {
    const key = `t:${SGTS[gi].id}`;
    if (v > SGT_LIMIT || (had.get(key) && v > SGT_LIMIT - 1)) {
      out.push({ key, status: "critical", title: `${SGTS[gi].name} hot-spot ${Math.round(v)} °C`, detail: `Above the ${SGT_LIMIT} °C limit`, ref: { kind: "sgt", id: SGTS[gi].id } });
    }
  });
  up.forEach((on, i) => {
    if (!on) out.push({ key: `l:${LINKS[i].id}`, status: "offline", title: `${LINKS[i].name} out of service`, detail: `${LINKS[i].cap.toLocaleString("en-US")} MW interconnector`, ref: { kind: "link", id: LINKS[i].id } });
  });
  return out.sort((a, b) => LEVEL_WORD[b.status] - LEVEL_WORD[a.status]);
}

function clearedText(key: string): { title: string; detail: string; ref?: Ref } {
  const [kind, id] = key.split(":");
  if (kind === "f") return { title: "Frequency back inside operational band", detail: "49.8 to 50.2 Hz" };
  if (kind === "c") {
    const ci = CIRCUITS.findIndex((x) => x.id === id);
    return { title: `${circuitName(CIRCUITS[ci])} below 90%`, detail: "Back inside its thermal rating", ref: { kind: "circuit", id } };
  }
  if (kind === "t") {
    const g = SGTS.find((x) => x.id === id);
    return { title: `${g?.name} below limit`, detail: "Hot-spot back under the alarm limit", ref: { kind: "sgt", id } };
  }
  const l = LINKS.find((x) => x.id === id);
  return { title: `${l?.name} back in service`, detail: "Interconnector returned", ref: { kind: "link", id } };
}

function transitions(t: number, prev: Alarm[], next: Alarm[]): LogEntry[] {
  const out: LogEntry[] = [];
  const before = new Map(prev.map((a) => [a.key, a]));
  const after = new Map(next.map((a) => [a.key, a]));
  for (const a of next) {
    const b = before.get(a.key);
    if (!b || b.status !== a.status) out.push({ id: `${t}-${a.key}-${a.status}`, t, status: a.status, title: a.title, detail: a.detail, ref: a.ref });
  }
  for (const b of prev) {
    if (!after.has(b.key) && b.status !== "offline") {
      const text = clearedText(b.key);
      out.push({ id: `${t}-${b.key}-clear`, t, status: "normal", ...text });
    } else if (!after.has(b.key)) {
      const text = clearedText(b.key);
      out.push({ id: `${t}-${b.key}-back`, t, status: "normal", ...text });
    }
  }
  return out;
}

const addLog = (log: LogEntry[], entries: LogEntry[]) => (entries.length ? [...entries.reverse(), ...log].slice(0, LOG_CAP) : log);

// ---------------------------------------------------------------- frames

function loadsOf(flow: number[]): number[] {
  return flow.map((mw, ci) => (Math.abs(mw) / RATING_MW[ci]) * 100);
}

const regions: Region[] = [0, 1, 2];

function makeFrame(s: GridState, net: Net, f: number, rocof: number, dEff: number, load: number[], alarms: Alarm[]): Frame {
  const total = net.mix.reduce((a, v) => a + Math.max(0, v), 0);
  const renew = ((Math.max(0, net.mix[0]) + Math.max(0, net.mix[1]) + Math.max(0, net.mix[4])) / Math.max(1, total)) * 100;
  return {
    t: s.t,
    f,
    rocof,
    demand: dEff,
    forecast: forecastAt(s.t),
    mix: net.mix,
    links: net.links,
    up: s.phys.up,
    flow: net.flow,
    load,
    dlr: regions.map((r) => dlrAt(s.t, r)),
    amb: regions.map((r) => ambientAt(s.t, r)),
    inertia: net.inertia,
    largest: net.largest,
    largestName: net.largestName,
    resp: s.phys.resp,
    hot: s.phys.hot,
    sgtLoad: net.sgtMW.map((mw, i) => (mw / SGTS[i].rating) * 100),
    fault: s.fault,
    held: s.held,
    req: s.req,
    cost: s.cost,
    costPanel: s.costPanel,
    alarms,
    over90: load.filter((v) => v > 90).length,
    speed: s.speed,
    renew,
    rev: s.rev,
  };
}

function minuteRow(fr: Frame, lo: number, hi: number): MinuteRow {
  return {
    t: fr.t,
    fLo: lo,
    fHi: hi,
    demand: fr.demand,
    forecast: fr.forecast,
    renew: fr.renew,
    inertia: fr.inertia,
    largest: fr.largest,
    over90: fr.over90,
    alarms: fr.alarms.length,
    cost: fr.cost[0] + fr.cost[1] + fr.cost[2],
    load: fr.load,
    amb: fr.amb,
    dlr: fr.dlr,
    hot: fr.hot,
  };
}

const MIX_MAX = MIX.length;
const mixPositive = (mix: number[]) => mix.slice(0, MIX_MAX).map((v) => Math.max(0, v));

// ---------------------------------------------------------------- step

function hotTarget(gi: number, mw: number, t: number): number {
  const g = SGTS[gi];
  const k = Math.max(0, mw) / g.rating;
  return ambientAt(t, SUB_BY_ID[g.sub].region) + 78 * g.cooling * k ** 1.8;
}

/** Advances the grid by one tick. */
export function stepGrid(s: GridState): GridState {
  const rand = rng(s.seed * 7919 + s.tick * 104729);
  let sc = s.sc;
  let speed = s.speed;
  let up = s.phys.up;
  const entries: LogEntry[] = [];
  let tripped = false;
  if (sc) {
    const k = sc.k;
    if (k === TRIP_AT) {
      const li = LINKS.findIndex((l) => l.id === TRIP_LINK);
      up = up.map((v, i) => (i === li ? false : v));
      tripped = true;
    }
    speed = k >= WARP_AT ? WARP : 1;
    sc = k + 1 >= SCENARIO_TICKS ? null : { k: k + 1 };
    if (!sc) speed = 1;
  }
  const dt = speed;
  const t1 = s.t + dt;
  const p0 = s.phys;
  const ctrl0 = p0.ctrl;

  // Control room: once a loss or an overload has lasted, re-dispatch.
  const lost = LINKS.reduce((a, l, i) => (up[i] ? a : a + Math.max(0, linkSched(i, s.t))), 0);
  const worst = s.frames.length ? Math.max(...s.frames[s.frames.length - 1].load) : 0;
  let ctrl: Ctrl = { ...ctrl0 };
  if (ctrl.dueAt === null && (lost > ctrl.energyTarget + 50 || (worst > 100 && ctrl.shiftTarget < 600))) ctrl.dueAt = s.t + 60;
  if (ctrl.dueAt !== null && t1 >= ctrl.dueAt) {
    const energy = Math.round(lost / 10) * 10;
    const shift = worst > 95 ? 600 : ctrl.shiftTarget;
    const addEnergy = Math.max(0, energy - ctrl.energyTarget);
    const addShift = Math.max(0, shift - ctrl.shiftTarget);
    ctrl = { ...ctrl, dueAt: null, energyTarget: energy, shiftTarget: shift };
    const parts: string[] = [];
    if (addEnergy) parts.push(`${addEnergy.toLocaleString("en-US")} MW called in the south, batteries first`);
    if (addShift) parts.push(`${addShift} MW moved off Corrin Moor`);
    entries.push({ id: `${t1}-redispatch`, t: t1, status: "normal", title: "Re-dispatch instructed", detail: parts.join(". ") || "Schedules updated" });
    s = { ...s, cost: [s.cost[0] + addEnergy * 1 * 210, s.cost[1] + addShift * 2 * 110, s.cost[2]], due: { ...s.due, cost: t1 } };
  }
  const ramp = (cur: number, target: number, rate: number) => (cur < target ? Math.min(target, cur + rate * dt) : Math.max(target, cur - rate * dt));
  ctrl.energy = ramp(ctrl.energy, ctrl.energyTarget, 8);
  ctrl.shift = ramp(ctrl.shift, ctrl.shiftTarget, 5);
  ctrl.bridge = ramp(ctrl.bridge, Math.min(BRIDGE_MAX, Math.max(0, ctrl.energyTarget - ctrl.energy)), 40);
  // In calm running the boundary is held under its limit by moving generation south.
  const calm = ctrl.dueAt === null && lost <= ctrl.energyTarget + 50 && Math.abs(p0.f - F0) < 0.12;
  const bLoad = s.frames.length ? s.frames[s.frames.length - 1].load[BOUNDARY] : 0;
  if (calm) ctrl.hold = ramp(ctrl.hold, holdFor(bLoad, ctrl.hold), 3);

  // Frequency: integrate the swing equation with the four response services.
  const dNow = demandAt(t1);
  const sup = supplyAt(t1, up);
  const ek = (lastFrame(s)?.inertia ?? 130) * 1000;
  let { f, e, ds, staticOn, staticHold } = p0;
  const resp = [...p0.resp];
  const moved = ctrl.shift + ctrl.hold;
  const supplyFixed = sup.fixed - moved * 0.3 + sup.imports;
  const hydroBase = sup.hydro - moved * 0.7;
  const n = Math.round(dt / H);
  const sigma = 230;
  const tauE = 110;
  for (let i = 0; i < n; i++) {
    const df = F0 - f;
    const targets = [fdTarget(df), clamp1(df / 0.5) * SERVICE_CAP[1], clamp1(df / 0.5) * SERVICE_CAP[2], staticOn ? SERVICE_CAP[3] : 0];
    for (let k = 0; k < 4; k++) resp[k] += (targets[k] - resp[k]) * Math.min(1, H / RESPONSE_TAU[k]);
    if (!staticOn && f < 49.7) staticOn = true;
    if (staticOn) {
      staticHold = f > 49.95 ? staticHold + H : 0;
      if (staticHold > 30) {
        staticOn = false;
        staticHold = 0;
      }
    }
    e += (-e / tauE) * H + sigma * Math.sqrt((2 * H) / tauE) * gauss(rand);
    ds += ((dNow - ds) * H) / 120;
    const gasNow = Math.max(1500, ds + e - sup.fixed - sup.hydro - sup.schedImports);
    const supply = supplyFixed + hydroBase + gasNow + ctrl.energy + ctrl.bridge + moved + resp[0] + resp[1] + resp[2] + resp[3];
    const dEff = dNow * (1 + 0.025 * (f - F0));
    f += ((25 * (supply - dEff)) / ek) * H;
  }
  f += (rand() - 0.5) * 0.004;

  // Response holding is refreshed every 5 min, every 30 s while frequency is away from 50 Hz.
  const phys: Phys = { f, e, ds, resp, staticOn, staticHold, up, ctrl, hot: p0.hot, watch: p0.watch };
  const dEff = dNow * (1 + 0.025 * (f - F0));
  const net = network(t1, phys, dEff);
  const decay = 1 - Math.exp(-dt / 420);
  phys.hot = p0.hot.map((h, gi) => h + (hotTarget(gi, net.sgtMW[gi], t1) - h) * decay);
  const load = loadsOf(net.flow);

  const rates = costRates(t1, dEff);
  const newDay = Math.floor(t1 / DAY) !== Math.floor(s.t / DAY);
  rates[1] += moved * HOLD_COST;
  const cost = newDay ? [0, 0, 0] : s.cost.map((v, i) => v + (rates[i] * dt) / 3600);

  const rev = { ...s.rev };
  const due = { ...s.due };
  const bump = (key: keyof Rev, every: number, force = false) => {
    if (force || t1 >= due[key]) {
      rev[key] += 1;
      due[key] = t1 + every;
      return true;
    }
    return false;
  };
  bump("node", CADENCE.node);
  bump("bullets", CADENCE.bullets);
  bump("mix", CADENCE.mix, tripped);
  bump("links", CADENCE.links, tripped);
  const minuteDue = bump("minute", CADENCE.minute);
  const away = Math.abs(f - F0) > 0.15 || resp.some((r, k) => Math.max(0, r) > SERVICE_CAP[k] * 0.2);
  let held = s.held;
  let req = s.req;
  if (bump("resp", away ? CADENCE.respEvent : CADENCE.resp, tripped)) {
    held = heldOf(resp);
    req = reqOf(net.largest);
  }
  let fault = s.fault;
  let faultSync = s.faultSync;
  const sync = syncTotal(net.sync);
  if (bump("fault", CADENCE.fault, Math.abs(sync - faultSync) > 0.6)) {
    fault = faultOf(net.sync);
    faultSync = sync;
  }
  let costPanel = s.costPanel;
  if (bump("cost", CADENCE.cost)) costPanel = cost;

  const alarms = alarmsOf(f, load, phys.hot, up, s.alarms);
  if (tripped) {
    const l = LINKS.find((x) => x.id === TRIP_LINK)!;
    entries.unshift({ id: `${t1}-trip`, t: t1, status: "critical", title: `${l.name} tripped`, detail: `${Math.round(linkSched(LINKS.indexOf(l), s.t)).toLocaleString("en-US")} MW import lost at ${SUB_BY_ID[l.bus].name}`, ref: { kind: "link", id: l.id } });
  }
  const changes = transitions(t1, s.alarms, alarms).filter((x) => !(tripped && x.id.endsWith(`l:${TRIP_LINK}-offline`)));
  let log = addLog(s.log, [...entries, ...changes]);
  if (!sc && s.sc) log = addLog(log, [{ id: `${t1}-sc-end`, t: t1, status: "normal", title: "Scenario finished", detail: "Back to real time" }]);

  const next: GridState = { ...s, tick: s.tick + 1, t: t1, phys, cost, costPanel, held, req, fault, faultSync, due, rev, alarms, log, sc, speed };
  const last = s.frames[s.frames.length - 1];
  const frame = makeFrame(next, net, f, last ? (f - last.f) / dt : 0, dEff, load, alarms);
  next.frames = push(s.frames, frame, FRAME_CAP);
  const acc = { lo: Math.min(s.acc.lo, f), hi: Math.max(s.acc.hi, f) };
  if (minuteDue) {
    next.minutes = push(s.minutes, minuteRow(frame, acc.lo, acc.hi), MINUTE_CAP);
    next.acc = { lo: f, hi: f };
  } else next.acc = acc;
  const sum = mixPositive(net.mix).map((v, i) => (s.mixAcc.sum[i] ?? 0) + v);
  if (rev.mix !== s.rev.mix) {
    next.mixRows = push(s.mixRows, { t: t1, mix: sum.map((v) => v / (s.mixAcc.n + 1)) }, MIX_CAP);
    next.mixAcc = { sum: [], n: 0 };
  } else next.mixAcc = { sum, n: s.mixAcc.n + 1 };
  return next;
}

// ---------------------------------------------------------------- create

/** A grid at `at` seconds of grid time, with 24 hours of history behind it. */
export function createGrid(seed: number, now: number, at = START): GridState {
  const d = new Date(now);
  const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const rand = rng(seed);
  const histStart = at - DAY;
  const realStart = at - 3600;

  // The day before the last hour is filled minute by minute from the same network model.
  let phys = basePhys(histStart);
  const minutes: MinuteRow[] = [];
  const mixRows: MixRow[] = [];
  let cost = [0, 0, 0];
  let alarms: Alarm[] = [];
  let log: LogEntry[] = [];
  let hot = SGTS.map((_, gi) => hotTarget(gi, 0.5 * SGTS[gi].rating, histStart));
  let lastNet: Net | null = null;
  let drift = 0;
  for (let t = histStart; t < realStart; t += 60) {
    // A slow random walk, so the day's frequency history wanders like the live trace instead of flickering.
    drift = 0.85 * drift + (rand() - 0.5) * 0.05;
    const fAvg = F0 + drift;
    const dEff = demandAt(t);
    phys = { ...phys, ds: dEff, f: fAvg, hot };
    let net = network(t, phys, dEff);
    const need = holdFor((Math.abs(net.flow[BOUNDARY]) / RATING_MW[BOUNDARY]) * 100, phys.ctrl.hold);
    if (Math.abs(need - phys.ctrl.hold) > 1) {
      phys = { ...phys, ctrl: { ...phys.ctrl, hold: need } };
      net = network(t, phys, dEff);
    }
    lastNet = net;
    hot = hot.map((h, gi) => h + (hotTarget(gi, net.sgtMW[gi], t) - h) * (1 - Math.exp(-60 / 420)));
    if (Math.floor((t + 60) / DAY) !== Math.floor(t / DAY)) cost = [0, 0, 0];
    else cost = cost.map((v, i) => v + (costRates(t, dEff)[i] + (i === 1 ? phys.ctrl.hold * HOLD_COST : 0)) / 60);
    const load = loadsOf(net.flow);
    const next = alarmsOf(fAvg, load, hot, phys.up, alarms);
    log = addLog(log, transitions(t, alarms, next));
    alarms = next;
    const total = net.mix.reduce((a, v) => a + Math.max(0, v), 0);
    minutes.push({
      t,
      fLo: fAvg - 0.025 - rand() * 0.03,
      fHi: fAvg + 0.025 + rand() * 0.03,
      demand: dEff,
      forecast: forecastAt(t),
      renew: ((Math.max(0, net.mix[0]) + net.mix[1] + Math.max(0, net.mix[4])) / total) * 100,
      inertia: net.inertia,
      largest: net.largest,
      over90: load.filter((v) => v > 90).length,
      alarms: next.length,
      cost: cost[0] + cost[1] + cost[2],
      load,
      amb: regions.map((r) => ambientAt(t, r)),
      dlr: regions.map((r) => dlrAt(t, r)),
      hot,
    });
    mixRows.push({ t, mix: mixPositive(net.mix) });
    mixRows.push({ t: t + 30, mix: mixPositive(net.mix) });
  }

  const net0 = lastNet ?? network(realStart, phys, demandAt(realStart));
  const zeroRev: Rev = { node: 0, bullets: 0, mix: 0, links: 0, minute: 0, resp: 0, fault: 0, cost: 0 };
  let s: GridState = {
    seed,
    tick: 0,
    t: realStart,
    day0,
    phys: { ...basePhys(realStart), hot, ctrl: { ...basePhys(realStart).ctrl, hold: phys.ctrl.hold } },
    cost,
    costPanel: cost,
    held: heldOf([0, 0, 0, 0]),
    req: reqOf(net0.largest),
    fault: faultOf(net0.sync),
    faultSync: syncTotal(net0.sync),
    due: { node: realStart, bullets: realStart, mix: realStart + 30, links: realStart, minute: realStart + 60, resp: realStart, fault: realStart, cost: realStart },
    rev: zeroRev,
    acc: { lo: F0, hi: F0 },
    mixAcc: { sum: [], n: 0 },
    frames: [],
    minutes,
    mixRows,
    log,
    alarms,
    sc: null,
    speed: 1,
  };
  // The last hour runs through the real model, second by second.
  for (let i = 0; i < 3600; i++) s = stepGrid(s);
  return s;
}

/** The demo incident: a fresh grid at 14:04:50, ten seconds before the interconnector trips. */
export function startScenario(seed: number, now: number): GridState {
  const s = createGrid(seed, now, SCENARIO_START);
  return { ...s, sc: { k: 0 }, log: addLog(s.log, [{ id: `${s.t}-sc`, t: s.t, status: "normal", title: "Scenario started", detail: "Watch the next 90 seconds" }]) };
}

/** Back to normal running at the current grid time. History and the log stay. */
export function normalize(s: GridState): GridState {
  const fresh = basePhys(s.t);
  const phys = { ...fresh, hot: s.phys.hot, ctrl: { ...fresh.ctrl, hold: s.phys.ctrl.hold } };
  return {
    ...s,
    phys,
    sc: null,
    speed: 1,
    held: heldOf([0, 0, 0, 0]),
    log: addLog(s.log, [{ id: `${s.t}-stop`, t: s.t, status: "normal", title: "Scenario stopped", detail: "Model reset to normal running" }]),
  };
}

// ---------------------------------------------------------------- selectors

const lastFrame = (s: GridState) => s.frames[s.frames.length - 1];

export function worstStatus(alarms: Alarm[]): Status {
  let best: Status = "normal";
  for (const a of alarms) if (LEVEL_WORD[a.status] > LEVEL_WORD[best]) best = a.status;
  return best;
}

export function freqStatus(f: number): Status {
  const off = Math.abs(F0 - f);
  return off > 0.5 ? "critical" : off > 0.2 ? "watch" : "normal";
}

export function loadStatus(v: number): Status {
  return v > 100 ? "critical" : v > 90 ? "watch" : "normal";
}

/** Indices of the n most loaded circuits, most loaded first. */
export function topCircuits(load: number[], count: number): number[] {
  return load
    .map((v, i) => [v, i] as const)
    .filter(([, i]) => !OPEN[i])
    .sort((a, b) => b[0] - a[0])
    .slice(0, count)
    .map(([, i]) => i);
}

/** Worst sample in each bucket, so a dip never averages away. */
export function worstPerBucket(values: { t: number; v: number }[], size: number): { t: number; v: number }[] {
  const out: { t: number; v: number }[] = [];
  for (let i = 0; i < values.length; i += size) {
    let pick = values[i];
    for (let j = i; j < Math.min(values.length, i + size); j++) if (Math.abs(values[j].v - F0) > Math.abs(pick.v - F0)) pick = values[j];
    out.push(pick);
  }
  return out;
}

export function headline(fr: Frame, log: LogEntry[]): { status: Status; title: string; detail: string } {
  const active = fr.alarms.filter((a) => a.status === "critical" || a.status === "watch");
  const status: Status = active.some((a) => a.status === "critical") ? "critical" : active.length ? "watch" : "normal";
  const freq = `${fr.f.toFixed(3)} Hz`;
  const trip = log.find((e) => e.id.endsWith("-trip") && fr.t >= e.t && fr.t - e.t < 900);
  const circuit = active.find((a) => a.key.startsWith("c:") && a.status === "critical") ?? active.find((a) => a.key.startsWith("c:"));
  if (active.length && trip) return { status, title: `${trip.title} at ${clock(trip.t)}`, detail: circuit ? `Frequency ${freq}. ${circuit.title}` : `Frequency ${freq}` };
  if (active.length) {
    const top = active.find((a) => a.status === "critical") ?? active[0];
    return { status, title: top.title, detail: top.key === "f" ? top.detail : `Frequency ${freq}` };
  }
  const out = fr.alarms.find((a) => a.status === "offline");
  if (out) return { status: "normal", title: "System normal", detail: `${out.title}, frequency ${freq}` };
  return { status: "normal", title: "System normal", detail: `Frequency ${freq}, every circuit inside its rating` };
}

/** Loading as text: one decimal near the 100% line so a critical circuit never reads as 100%. */
export const pctText = (v: number) => (v >= 99.5 && v < 100.5 ? v.toFixed(1) : String(Math.round(v)));

export { LEVEL_SUBS };
