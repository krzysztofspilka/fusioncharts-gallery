/**
 * Grid control room. Pure functions, no React.
 *
 * National totals are real: Great Britain on 22 April 2026, replayed from Elexon and NESO open data
 * (GridControl.real.ts). Each tick moves the replay 15 seconds, one frequency sample. Demand, generation by source,
 * interconnector flows, inertia and balancing costs follow the recorded day.
 *
 * The network below the totals is simulated. Circuit flows come from a DC power flow on each voltage level of a
 * fictional network, fed with the real totals, so an open breaker or a battery kicking in moves power the way the
 * network would. The scenario is simulated too: an interconnector trips at 14:05 and frequency comes from an
 * aggregated swing equation integrated in 50 ms steps, with the day's real inertia and four response services.
 * The control room re-dispatches on its own when a loss or an overload lasts.
 */

import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";
import {
  BUSES,
  CIRCUITS,
  circuitName,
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
import { FREQ_MHZ, FREQ_STEP, HH, HH_STEP, LINK_MW, MIX_MW, MIX_STEP, REAL_T0, REAL_T1 } from "@/components/dashboards/GridControl.real";

export const TICK_MS = 1000;
export const DAY = 86400;
const H = 0.05;
const F0 = 50;
/** Midnight on 22 April 2026, the replay day, as if the BST clock were UTC, for the time axis. */
const REAL_DAY0 = Date.UTC(2026, 3, 22);
/** Seconds of grid time per tick while the real day replays: one frequency sample. */
export const REPLAY_SPEED = FREQ_STEP;

/** Grid time when the page opens, in the hour of the day's lowest gas, and when the simulated incident starts. */
const START = 15 * 3600;
const SCENARIO_START = 14 * 3600 + 4 * 60 + 50;
/** The replay loops back to the start once it reaches the end of the recorded day. */
export const REPLAY_END = REAL_T1 - 60;
export const SCENARIO_TICKS = 90;
const TRIP_AT = 9;
const WARP_AT = 40;
const WARP = 6;
/** Ticks of replay stepped before the page opens, so the live charts start full. */
const WARM_TICKS = 360;

const FRAME_CAP = 3600;
const MINUTE_CAP = 1500;
const MIX_CAP = 2900;
const LOG_CAP = 40;

/** Seconds of grid time between updates, per panel, while the simulated incident plays. */
const CADENCE = { node: 2, bullets: 5, mix: 30, links: 30, minute: 60, resp: 300, respEvent: 30, fault: 900, cost: 900 } as const;
/** The same while the real day replays at 15 s a tick. Its flows move slowly, so the diagram redraws every 4 s, not every second. */
const REPLAY_CADENCE: Record<keyof typeof CADENCE, number> = { ...CADENCE, node: 60, bullets: 120, links: 60 };

export const BAND = { op: [49.8, 50.2], stat: [49.5, 50.5] } as const;
const RESPONSE_TAU = [0.4, 4, 18, 5];

// ---------------------------------------------------------------- real data

/** Linear interpolation through a series sampled every `step` seconds from `t0`. */
function sample(list: readonly number[], t0: number, step: number, t: number): number {
  const x = Math.max(0, Math.min(list.length - 1, (t - t0) / step));
  const i = Math.floor(x);
  const j = Math.min(list.length - 1, i + 1);
  return list[i] + (list[j] - list[i]) * (x - i);
}

/** Half-hourly averages, drawn through the middle of each half hour. */
const hhAt = (list: readonly number[], t: number) => sample(list, REAL_T0 + HH_STEP / 2, HH_STEP, t);
/** The value of the half hour that contains `t`. */
const hhOf = (list: readonly number[], t: number) => list[Math.max(0, Math.min(list.length - 1, Math.floor((t - REAL_T0) / HH_STEP)))];
const mixAt = (key: keyof typeof MIX_MW, t: number) => sample(MIX_MW[key], REAL_T0, MIX_STEP, t);

/** Recorded system frequency, Hz. */
const realFreq = (t: number) => F0 + sample(FREQ_MHZ, REAL_T0, FREQ_STEP, t) / 1000;
/** Day-ahead national demand forecast, MW. */
export const forecastAt = (t: number) => hhAt(HH.forecast, t);
/** Half-width of the band drawn round the day-ahead forecast, as a share of it. */
export const BAND_SHARE = 0.025;
/** National demand outturn, MW. */
const nationalAt = (t: number) => hhAt(HH.demand, t);
/** System sell price, £/MWh, for the half hour that contains `t`. */
const priceAt = (t: number) => hhOf(HH.price, t);

interface RealSupply {
  wind: number;
  solar: number;
  gas: number;
  nuclear: number;
  hydro: number;
  biomass: number;
  other: number;
  links: number[];
}

let memo: { t: number; v: RealSupply } | null = null;

/** What every source produced at `t`, MW. Wind and solar add the estimate for the distribution networks. */
function realSupply(t: number): RealSupply {
  if (memo?.t === t) return memo.v;
  const v: RealSupply = {
    wind: mixAt("wind", t) + hhAt(HH.embWind, t),
    solar: hhAt(HH.embSolar, t),
    gas: mixAt("gas", t),
    nuclear: mixAt("nuclear", t),
    hydro: mixAt("hydro", t) + mixAt("pumped", t),
    biomass: mixAt("biomass", t),
    other: mixAt("other", t),
    links: LINK_MW.map((list) => sample(list, REAL_T0, MIX_STEP, t)),
  };
  memo = { t, v };
  return v;
}

/** Everything the network serves at `t`: what was generated plus net imports, MW. */
function demandAt(t: number): number {
  const s = realSupply(t);
  return s.wind + s.solar + s.gas + s.nuclear + s.hydro + s.biomass + s.other + s.links.reduce((a, v) => a + v, 0);
}

const COSTS = [HH.costEnergy, HH.costConstraints, HH.costReserve, HH.costOther] as const;

/** Balancing costs since midnight, £: energy imbalance, constraints, and reserve and response with the rest. */
function realCost(t: number): number[] {
  const from = Math.max(REAL_T0, Math.floor(t / DAY) * DAY);
  const out = [0, 0, 0, 0];
  for (let s = from; s < t; s += HH_STEP) {
    const share = Math.min(1, (t - s) / HH_STEP);
    COSTS.forEach((list, k) => (out[k] += hhOf(list, s) * share));
  }
  return [out[0], out[1], out[2] + out[3]];
}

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
const capOf = (key: "gas" | "wind" | "solar" | "nuclear" | "biomass") => BUS_IDS.reduce((a, id) => a + (BUSES[id][key] ?? 0), 0);
const GAS_CAP = capOf("gas");
const SOLAR_CAP = capOf("solar");
const NUCLEAR_CAP = capOf("nuclear");
const BIOMASS_CAP = capOf("biomass");
/** The north catches more of the wind than the south. */
const WIND_WEIGHT = [1.15, 1, 0.85];
const WIND_SHARE = BUS_IDS.reduce((a, id) => a + (BUSES[id].wind ?? 0) * WIND_WEIGHT[SUB_BY_ID[id].region], 0);
const DEMAND_SHARE = BUS_IDS.reduce((a, id) => a + BUSES[id].demand, 0);
/** Great Britain's wind fleet, transmission and distribution, MW. Sets the wind's share of what it could make. */
const WIND_FLEET = 30000;
const RESPONSE_TOTAL = [0, 1, 2, 3].map((s) => BUS_IDS.reduce((a, id) => a + BUSES[id].response[s], 0));
/** MW held per service when nothing is being delivered. */
export const SERVICE_CAP = RESPONSE_TOTAL;

// ---------------------------------------------------------------- profiles

const tod = (t: number) => (((t % DAY) + DAY) % DAY) / 3600;

/** Wind as a share of the fleet in one region, from the real national total. */
function windAt(t: number, region: Region): number {
  return Math.min(0.95, Math.max(0.03, (realSupply(t).wind / WIND_FLEET) * WIND_WEIGHT[region]));
}

/** Simulated, about right for a spring day in Britain. */
function ambientAt(t: number, region: Region): number {
  return [8, 10, 12][region] + 4.5 * Math.sin((2 * Math.PI * (tod(t) - 9)) / 24);
}

/** Dynamic line rating as a multiple of the static rating: cold air and wind cool the conductor. */
function dlrAt(t: number, region: Region): number {
  const ws = 3 + 9 * windAt(t, region);
  return Math.min(1.2, Math.max(0.94, 1 + 0.008 * (10 - ambientAt(t, region)) + 0.012 * (ws - 4)));
}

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

interface Alarm {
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
  /** National demand outturn, MW. */
  demand: number;
  forecast: number;
  /** System sell price, £/MWh. */
  price: number;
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
  price: number;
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
  /** How many times the replay has looped back to its start. */
  run: number;
  tick: number;
  t: number;
  /** Midnight on the replay day, as if its clock were UTC. */
  day0: number;
  phys: Phys;
  /** Balancing cost since midnight, £: the real day's, plus the simulated re-dispatch in `extra`. */
  cost: number[];
  extra: number[];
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
  /** Wind, solar, nuclear, biomass and the rest as recorded, before any constraint action. */
  fixed: number;
  hydro: number;
  imports: number;
  schedImports: number;
}

function supplyAt(t: number, up: boolean[]): Supply {
  const r = realSupply(t);
  let imports = 0;
  let schedImports = 0;
  r.links.forEach((v, i) => {
    schedImports += v;
    if (up[i]) imports += v;
  });
  return { fixed: r.wind + r.solar + r.nuclear + r.biomass + r.other, hydro: r.hydro, imports, schedImports };
}

/** Generation and flows for one moment, given the physical state and effective demand. */
function network(t: number, p: Phys, dEff: number): Net {
  const real = realSupply(t);
  const sup = supplyAt(t, p.up);
  const hydroSched = sup.hydro;
  const linkFlow = real.links.map((v, i) => (p.up[i] ? v : 0));
  const fixed = sup.fixed;
  const gasTotal = Math.max(0, p.ds + p.e - fixed - hydroSched - sup.schedImports);

  const [fd, pr, se, st] = p.resp;
  const ctrl = p.ctrl;
  const inj400: number[] = [];
  const sync: Record<string, number> = {};
  const mix = MIX.map(() => 0);
  for (const id of BUS_IDS) {
    const b = BUSES[id];
    const r = b.response;
    const moved = ctrl.shift + ctrl.hold;
    const wind = (real.wind * (b.wind ?? 0) * WIND_WEIGHT[BUS_REGION[id]]) / WIND_SHARE - (b.hydro ? moved * 0.3 : 0);
    const sol = (real.solar * (b.solar ?? 0)) / SOLAR_CAP;
    const nuc = (real.nuclear * (b.nuclear ?? 0)) / NUCLEAR_CAP;
    const bio = (real.biomass * (b.biomass ?? 0)) / BIOMASS_CAP;
    const other = (real.other * b.demand) / DEMAND_SHARE;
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
    inj400.push(wind + sol + nuc + bio + other + hydro + gas + battery + links + relief - b.demand * dEff);
    sync[id] = (gas + nuc + bio + Math.abs(hydro)) / 1000;
    mix[0] += wind;
    mix[1] += sol;
    mix[2] += gas;
    mix[3] += nuc;
    mix[4] += hydro;
    mix[5] += bio;
    mix[7] += other + battery;
  }
  mix[6] = sup.imports;
  const inertia = hhAt(HH.inertia, t);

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

  return { flow, mix, links: linkFlow, sgtMW, sync, inertia, largest, largestName, fixed };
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
  // The boundary is rated from the 14:05 case, so the trip stresses it, but never below what the real day needs.
  const mw = Math.max(src.fromRef ? Math.max(Math.abs(REF.flow[pair]) / src.design, PEAK[pair] / 0.93) : PEAK[pair] / src.design, FLOOR[cd.level]);
  return Math.round((mw * AMPS_PER_MW(cd.level)) / 10) * 10;
});
/** The constrained boundary: the circuit left in service while its pair is out for maintenance. */
const BOUNDARY = CIRCUITS.findIndex((cd) => cd.fromRef && !cd.outage);
const HOLD_AT = 87;
/** The most generation the control room moves off Corrin Moor to hold the boundary, MW. */
const HOLD_MAX = 600;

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
  if (load > HOLD_AT) return Math.min(HOLD_MAX, hold + (load - HOLD_AT + 1) / SENS);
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

/** Renewable share of everything supplied, percent: wind, solar, hydro and biomass, as NESO counts it. */
function renewOf(mix: number[]): number {
  const total = mix.reduce((a, v) => a + Math.max(0, v), 0);
  return ((Math.max(0, mix[0]) + Math.max(0, mix[1]) + Math.max(0, mix[4]) + Math.max(0, mix[5])) / Math.max(1, total)) * 100;
}

function makeFrame(s: GridState, net: Net, f: number, rocof: number, load: number[], alarms: Alarm[]): Frame {
  return {
    t: s.t,
    f,
    rocof,
    demand: nationalAt(s.t),
    forecast: forecastAt(s.t),
    price: priceAt(s.t),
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
    renew: renewOf(net.mix),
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
    price: fr.price,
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

/** Response each service settles to for a frequency `df` below 50 Hz. */
function respTargets(df: number, staticOn: boolean): number[] {
  return [fdTarget(df), clamp1(df / 0.5) * SERVICE_CAP[1], clamp1(df / 0.5) * SERVICE_CAP[2], staticOn ? SERVICE_CAP[3] : 0];
}

/** Advances the grid by one tick: 15 s of the real day, or 1 to 6 s of the simulated incident. */
export function stepGrid(s: GridState): GridState {
  const rand = rng(s.seed * 7919 + s.tick * 104729);
  let sc = s.sc;
  let speed = s.speed;
  let up = s.phys.up;
  const entries: LogEntry[] = [];
  let tripped = false;
  let ended = false;
  if (sc) {
    const k = sc.k;
    if (k === TRIP_AT) {
      const li = LINKS.findIndex((l) => l.id === TRIP_LINK);
      up = up.map((v, i) => (i === li ? false : v));
      tripped = true;
    }
    speed = k >= WARP_AT ? WARP : 1;
    sc = k + 1 >= SCENARIO_TICKS ? null : { k: k + 1 };
    ended = !sc;
  }
  const dt = speed;
  const t1 = s.t + dt;
  const p0 = s.phys;
  const ctrl0 = p0.ctrl;
  // The replay is the real day: everything the simulated incident changed goes back to the record.
  const replay = !sc;
  if (ended) {
    up = LINKS.map(() => true);
    speed = REPLAY_SPEED;
  }

  // Control room: once a loss or an overload has lasted, re-dispatch.
  const real0 = realSupply(s.t);
  const lost = LINKS.reduce((a, _, i) => (up[i] ? a : a + Math.max(0, real0.links[i])), 0);
  const worst = s.frames.length ? Math.max(...s.frames[s.frames.length - 1].load) : 0;
  let ctrl: Ctrl = { ...ctrl0 };
  let extra = Math.floor(t1 / DAY) !== Math.floor(s.t / DAY) ? [0, 0, 0] : s.extra;
  if (!replay) {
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
      extra = [extra[0] + addEnergy * 210, extra[1] + addShift * 2 * 110, extra[2]];
      s = { ...s, due: { ...s.due, cost: t1 } };
    }
  } else if (ended) {
    ctrl = { ...basePhys(t1).ctrl, hold: ctrl.hold };
  }
  const ramp = (cur: number, target: number, rate: number) => (cur < target ? Math.min(target, cur + rate * dt) : Math.max(target, cur - rate * dt));
  ctrl.energy = ramp(ctrl.energy, ctrl.energyTarget, 8);
  ctrl.shift = ramp(ctrl.shift, ctrl.shiftTarget, 5);
  ctrl.bridge = ramp(ctrl.bridge, Math.min(BRIDGE_MAX, Math.max(0, ctrl.energyTarget - ctrl.energy)), 40);
  // In calm running the boundary is held under its limit by moving generation south.
  const calm = ctrl.dueAt === null && lost <= ctrl.energyTarget + 50 && Math.abs(p0.f - F0) < 0.12;
  const bLoad = s.frames.length ? s.frames[s.frames.length - 1].load[BOUNDARY] : 0;
  if (calm) ctrl.hold = ramp(ctrl.hold, holdFor(bLoad, ctrl.hold), 3);

  const dNow = demandAt(t1);
  let { f, e, ds, staticOn, staticHold } = p0;
  const resp = [...p0.resp];
  if (replay) {
    // The recorded frequency. Response follows it the way the services are set to.
    f = realFreq(t1);
    e = 0;
    ds = dNow;
    staticOn = false;
    staticHold = 0;
    const targets = respTargets(F0 - f, false);
    for (let k = 0; k < 4; k++) resp[k] += (targets[k] - resp[k]) * Math.min(1, dt / RESPONSE_TAU[k]);
  } else {
    // The simulated incident: integrate the swing equation with the four response services.
    const sup = supplyAt(t1, up);
    const ek = (lastFrame(s)?.inertia ?? 130) * 1000;
    const moved = ctrl.shift + ctrl.hold;
    const supplyFixed = sup.fixed - moved * 0.3 + sup.imports;
    const hydroBase = sup.hydro - moved * 0.7;
    const n = Math.round(dt / H);
    const sigma = 230;
    const tauE = 110;
    for (let i = 0; i < n; i++) {
      const df = F0 - f;
      const targets = respTargets(df, staticOn);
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
      const gasNow = Math.max(0, ds + e - sup.fixed - sup.hydro - sup.schedImports);
      const supply = supplyFixed + hydroBase + gasNow + ctrl.energy + ctrl.bridge + moved + resp[0] + resp[1] + resp[2] + resp[3];
      const dEff = dNow * (1 + 0.025 * (f - F0));
      f += ((25 * (supply - dEff)) / ek) * H;
    }
    f += (rand() - 0.5) * 0.004;
  }

  // Response holding is refreshed every 5 min, every 30 s while frequency is away from 50 Hz.
  const phys: Phys = { f, e, ds, resp, staticOn, staticHold, up, ctrl, hot: p0.hot, watch: p0.watch };
  const dEff = dNow * (1 + 0.025 * (f - F0));
  const net = network(t1, phys, dEff);
  const decay = 1 - Math.exp(-dt / 420);
  phys.hot = p0.hot.map((h, gi) => h + (hotTarget(gi, net.sgtMW[gi], t1) - h) * decay);
  const load = loadsOf(net.flow);
  const cost = realCost(t1).map((v, i) => v + extra[i]);

  const rev = { ...s.rev };
  const due = { ...s.due };
  const cadence = speed === REPLAY_SPEED ? REPLAY_CADENCE : CADENCE;
  const bump = (key: keyof Rev, every: number, force = false) => {
    if (force || t1 >= due[key]) {
      rev[key] += 1;
      due[key] = t1 + every;
      return true;
    }
    return false;
  };
  bump("node", cadence.node);
  bump("bullets", cadence.bullets);
  bump("mix", cadence.mix, tripped || ended);
  bump("links", cadence.links, tripped || ended);
  const minuteDue = bump("minute", cadence.minute);
  const away = Math.abs(f - F0) > 0.15 || resp.some((r, k) => Math.max(0, r) > SERVICE_CAP[k] * 0.2);
  let held = s.held;
  let req = s.req;
  if (bump("resp", away ? cadence.respEvent : cadence.resp, tripped || ended)) {
    held = heldOf(resp);
    req = reqOf(net.largest);
  }
  let fault = s.fault;
  let faultSync = s.faultSync;
  const sync = syncTotal(net.sync);
  if (bump("fault", cadence.fault, Math.abs(sync - faultSync) > 0.6)) {
    fault = faultOf(net.sync);
    faultSync = sync;
  }
  let costPanel = s.costPanel;
  if (bump("cost", cadence.cost)) costPanel = cost;

  const alarms = alarmsOf(f, load, phys.hot, up, s.alarms);
  if (tripped) {
    const l = LINKS.find((x) => x.id === TRIP_LINK)!;
    entries.unshift({ id: `${t1}-trip`, t: t1, status: "critical", title: `${l.name} tripped`, detail: `${Math.round(real0.links[LINKS.indexOf(l)]).toLocaleString("en-US")} MW import lost at ${SUB_BY_ID[l.bus].name}, simulated`, ref: { kind: "link", id: l.id } });
  }
  const changes = transitions(t1, s.alarms, alarms).filter((x) => !(tripped && x.id.endsWith(`l:${TRIP_LINK}-offline`)));
  let log = addLog(s.log, [...entries, ...changes]);
  if (ended) log = addLog(log, [{ id: `${t1}-sc-end`, t: t1, status: "normal", title: "Scenario finished", detail: "Back to the real replay" }]);

  const next: GridState = { ...s, tick: s.tick + 1, t: t1, phys, cost, extra, costPanel, held, req, fault, faultSync, due, rev, alarms, log, sc, speed };
  const last = s.frames[s.frames.length - 1];
  const frame = makeFrame(next, net, f, last ? (f - last.f) / dt : 0, load, alarms);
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

/** The real day at `at` seconds of grid time, with 24 hours of history behind it. */
export function createGrid(seed: number, at = START): GridState {
  const histStart = at - DAY;
  const realStart = at - WARM_TICKS * REPLAY_SPEED;

  // The day before the last hour and a half is filled minute by minute from the same network model.
  let phys = basePhys(histStart);
  const minutes: MinuteRow[] = [];
  const mixRows: MixRow[] = [];
  let alarms: Alarm[] = [];
  let log: LogEntry[] = [];
  let hot = SGTS.map((_, gi) => hotTarget(gi, 0.5 * SGTS[gi].rating, histStart));
  let lastNet: Net | null = null;
  for (let t = histStart; t < realStart; t += 60) {
    const fNow = realFreq(t);
    // Four 15 s samples a minute: the minute's lowest and highest are real.
    const fs = [0, 15, 30, 45].map((k) => realFreq(t - k));
    const dEff = demandAt(t);
    phys = { ...phys, ds: dEff, f: fNow, hot };
    let net = network(t, phys, dEff);
    const need = holdFor((Math.abs(net.flow[BOUNDARY]) / RATING_MW[BOUNDARY]) * 100, phys.ctrl.hold);
    if (Math.abs(need - phys.ctrl.hold) > 1) {
      phys = { ...phys, ctrl: { ...phys.ctrl, hold: need } };
      net = network(t, phys, dEff);
    }
    lastNet = net;
    hot = hot.map((h, gi) => h + (hotTarget(gi, net.sgtMW[gi], t) - h) * (1 - Math.exp(-60 / 420)));
    const cost = realCost(t);
    const load = loadsOf(net.flow);
    const next = alarmsOf(fNow, load, hot, phys.up, alarms);
    log = addLog(log, transitions(t, alarms, next));
    alarms = next;
    minutes.push({
      t,
      fLo: Math.min(...fs),
      fHi: Math.max(...fs),
      demand: nationalAt(t),
      forecast: forecastAt(t),
      price: priceAt(t),
      renew: renewOf(net.mix),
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
  const cost0 = realCost(realStart);
  let s: GridState = {
    seed,
    run: 0,
    tick: 0,
    t: realStart,
    day0: REAL_DAY0,
    phys: { ...basePhys(realStart), f: realFreq(realStart), hot, ctrl: { ...basePhys(realStart).ctrl, hold: phys.ctrl.hold } },
    cost: cost0,
    extra: [0, 0, 0],
    costPanel: cost0,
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
    speed: REPLAY_SPEED,
  };
  // The last stretch runs through the replay, 15 s a tick.
  for (let i = 0; i < WARM_TICKS; i++) s = stepGrid(s);
  return s;
}

/** The simulated incident: the real day at 14:04:50, ten seconds before the interconnector trips. */
export function startScenario(seed: number): GridState {
  const s = createGrid(seed, SCENARIO_START);
  return { ...s, sc: { k: 0 }, speed: 1, log: addLog(s.log, [{ id: `${s.t}-sc`, t: s.t, status: "normal", title: "Scenario started", detail: "A simulated trip on the real day" }]) };
}

/** Back to the real replay at the current grid time. History and the log stay. */
export function normalize(s: GridState): GridState {
  const fresh = basePhys(s.t);
  const phys = { ...fresh, f: realFreq(s.t), hot: s.phys.hot, ctrl: { ...fresh.ctrl, hold: s.phys.ctrl.hold } };
  return {
    ...s,
    phys,
    sc: null,
    speed: REPLAY_SPEED,
    held: heldOf([0, 0, 0, 0]),
    log: addLog(s.log, [{ id: `${s.t}-stop`, t: s.t, status: "normal", title: "Scenario stopped", detail: "Back to the real replay" }]),
  };
}

// ---------------------------------------------------------------- selectors

const lastFrame = (s: GridState) => s.frames[s.frames.length - 1];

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

/** Grid time of the day's lowest gas, 15:00 BST, and the end of the record half hour after it. */
const GAS_LOW = [15 * 3600, 16 * 3600] as const;

export function headline(fr: Frame, log: LogEntry[]): { status: Status; title: string; detail: string } {
  const active = fr.alarms.filter((a) => a.status === "critical" || a.status === "watch");
  const status: Status = active.some((a) => a.status === "critical") ? "critical" : active.length ? "watch" : "normal";
  // The trip is simulated, so it heads the bar only while the scenario plays.
  const trip = fr.speed !== REPLAY_SPEED ? log.find((e) => e.id.endsWith("-trip") && fr.t >= e.t && fr.t - e.t < 900) : undefined;
  const circuit = active.find((a) => a.key.startsWith("c:") && a.status === "critical") ?? active.find((a) => a.key.startsWith("c:"));
  // Frequency itself is in the KPI row and the frequency panel, so the detail line carries what they don't.
  if (active.length && trip) return { status, title: `${trip.title} at ${clock(trip.t)}`, detail: circuit ? circuit.title : "Simulated, frequency response deploying" };
  if (active.length) {
    const top = active.find((a) => a.status === "critical") ?? active[0];
    return { status, title: top.title, detail: top.detail };
  }
  if (fr.speed !== REPLAY_SPEED) return { status: "normal", title: "System normal", detail: "Simulated trip on the real day" };
  const tod = ((fr.t % DAY) + DAY) % DAY;
  const title = tod >= GAS_LOW[0] && tod < GAS_LOW[1] ? "Gas at a record low" : "System normal";
  return { status: "normal", title, detail: "Real grid replay, 22 April 2026" };
}

/** Loading as text: one decimal near the 100% line so a critical circuit never reads as 100%. */
export const pctText = (v: number) => (v >= 99.5 && v < 100.5 ? v.toFixed(1) : String(Math.round(v)));

export { LEVEL_SUBS };
