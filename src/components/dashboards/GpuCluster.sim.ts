/**
 * Fernhill Compute, Hall 2: a fictional 16,384-GPU training cluster.
 *
 * Almost everything here is a pure function of (event log, time). Racks, power, cooling,
 * the fabric and error counts are worked out for any moment, so Live, the 1 h and 24 h
 * windows and Replay all read the same model. The only state that moves is the clock and
 * the log of interruptions, node moves and error bursts the scenario adds.
 */
import type { Status } from "@/components/dashboards/kit";
import { rng } from "@/lib/data";

export const SEC = 1000;
export const MIN = 60 * SEC;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export const OPERATOR = "Fernhill Compute";
export const HALL = "Hall 2";
export const MODEL = "Kitewing 4";
export const RUN_DAY = 54;

export const ROW_LETTERS = "ABCDEFGHIJKLMNOP";
export const ROWS = 16;
export const POSITIONS = 16;
export const RACKS = ROWS * POSITIONS;
const NODES_PER_RACK = 8;
export const NODES = RACKS * NODES_PER_RACK;
const GPUS_PER_NODE = 8;
export const GPUS = NODES * GPUS_PER_NODE;
const JOB_NODES = 1920;
export const JOB_GPUS = JOB_NODES * GPUS_PER_NODE;
const SWITCHES = 120;

export const CONTRACT_MW = 23.5;
export const WATCH_MW = CONTRACT_MW * 0.95;
export const INLET_WATCH = 32;
export const INLET_CRITICAL = 35;
export const CDU_WATCH = 42;
export const FABRIC_WATCH = 90;
export const ETT_TARGET = 90;
const HEALTHY_WATCH = 0.99;
const CKPT = 10 * MIN;
const STEP_S = 6.4;
const TOKENS_PER_STEP = 16.8e6;
const SURGE = 20 * SEC;
export const TICK_MS = 1000;
export const SCENARIO_S = 90;

/* Layout ---------------------------------------------------------------------------------- */

export type NodeState = "job" | "spare" | "pool" | "draining" | "repair" | "awaiting";
type Phase = "running" | "stopped" | "loading" | "surge";

export const rackName = (r: number) => `${ROW_LETTERS[Math.floor(r / POSITIONS)]}${String((r % POSITIONS) + 1).padStart(2, "0")}`;
export const nodeName = (n: number) => `${rackName(Math.floor(n / NODES_PER_RACK))}-n${(n % NODES_PER_RACK) + 1}`;
export const rackOf = (n: number) => Math.floor(n / NODES_PER_RACK);
export const cduOf = (r: number) => Math.floor(r / (RACKS / 4));

/** Racks from P03 on hold the shared pool: three racks of hot spares, then other teams' jobs. */
const POOL_FROM = 242;
const OTHER_FROM = 245;
const node = (rack: string, k: number) => {
  const row = ROW_LETTERS.indexOf(rack[0]);
  return (row * POSITIONS + Number(rack.slice(1)) - 1) * NODES_PER_RACK + k - 1;
};
/** The nodes the scenario fails, one per play. */
const SCRIPT_NODES = [node("F09", 5), node("J03", 2), node("C14", 7), node("M06", 4), node("H11", 3)];
const WARM_RACK = node("K12", 1) / NODES_PER_RACK;
const CHRONIC = [node("D05", 2), node("L13", 6), node("B08", 1), node("N02", 8), node("G15", 4)];

interface Layout {
  base: NodeState[];
  factor: number[];
  rackOffset: number[];
  gpuOffset: number[];
  repair: number[];
  awaiting: number[];
  leafOffset: number[];
  linkBase: number[];
}

const LAYOUT: Layout = (() => {
  const r = rng(1709);
  const base: NodeState[] = Array.from({ length: NODES }, (_, n) => {
    const rack = rackOf(n);
    return rack < POOL_FROM ? "job" : rack < OTHER_FROM ? "spare" : "pool";
  });
  const taken = new Set<number>([...SCRIPT_NODES, ...CHRONIC]);
  const pick = () => {
    for (;;) {
      const n = Math.floor(r() * POOL_FROM * NODES_PER_RACK);
      if (!taken.has(n)) {
        taken.add(n);
        return n;
      }
    }
  };
  const draining = [pick(), pick()];
  const repair = Array.from({ length: 9 }, pick);
  const awaiting = Array.from({ length: 5 }, pick);
  draining.forEach((n) => (base[n] = "draining"));
  repair.forEach((n) => (base[n] = "repair"));
  awaiting.forEach((n) => (base[n] = "awaiting"));
  const rackFactor = Array.from({ length: RACKS }, () => 0.95 + r() * 0.09);
  const factor = Array.from({ length: NODES }, (_, n) => rackFactor[rackOf(n)] * (0.97 + r() * 0.06));
  const rackOffset = Array.from({ length: RACKS }, (_, i) => {
    const pos = i % POSITIONS;
    const edge = pos === 0 || pos === POSITIONS - 1 ? 0.9 : pos === 1 || pos === POSITIONS - 2 ? 0.4 : 0;
    return edge + (r() - 0.35) * 3.4 + (r() < 0.06 ? 2 : 0);
  });
  rackOffset[WARM_RACK] = 8.0;
  const gpuOffset = Array.from({ length: NODES * GPUS_PER_NODE }, () => (r() - 0.5) * 5);
  const leafOffset = Array.from({ length: SWITCHES }, () => (r() - 0.4) * 18);
  leafOffset[4 * 12 + 6] = 22;
  const linkBase = Array.from({ length: SWITCHES }, () => (r() < 0.06 ? 1 + Math.floor(r() * 6) : 0));
  linkBase[5 * 12 + 2] = 34;
  return { base, factor, rackOffset, gpuOffset, repair, awaiting, leafOffset, linkBase };
})();

/* Noise ----------------------------------------------------------------------------------- */

function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x6a09e667, 0x165667b1) ^ Math.imul((c | 0) + 0x3c6ef372, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth value noise in −1..1. */
function smooth(key: number, x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash(key, i) * 2 - 1;
  const b = hash(key, i + 1) * 2 - 1;
  return a + (b - a) * u;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const secs = (t: number) => Math.floor(t / SEC);

/* Interruptions --------------------------------------------------------------------------- */

export type Cause = "gpu" | "hbm" | "software" | "host" | "network" | "planned";

export const CAUSES: { id: Cause; label: string; base: number }[] = [
  { id: "gpu", label: "GPU", base: 150 },
  { id: "hbm", label: "HBM memory", base: 74 },
  { id: "software", label: "Software", base: 66 },
  { id: "host", label: "Host", base: 65 },
  { id: "network", label: "Network", base: 64 },
  { id: "planned", label: "Planned", base: 47 },
];

export const causeLabel = (c: Cause) => CAUSES.find((x) => x.id === c)?.label ?? c;

export interface Interruption {
  id: string;
  cause: Cause;
  node: number | null;
  /** When training stopped. */
  start: number;
  /** The checkpoint the job falls back to. Work since then is redone. */
  ckpt: number;
  /** When the restart began loading that checkpoint. */
  load: number;
  /** When training resumed. */
  end: number;
  spare: number | null;
  root: string;
  fix: string;
  scripted: boolean;
}

interface Move {
  node: number;
  t: number;
  state: NodeState;
}

interface Burst {
  t: number;
  node: number;
  type: number;
  count: number;
}

export interface Sim {
  t: number;
  t0: number;
  events: Interruption[];
  moves: Move[];
  bursts: Burst[];
  /** Set while the scripted incident plays. */
  scenario: { start: number; id: string; node: number; spare: number } | null;
  plays: number;
}

interface Prefill {
  cause: Cause;
  age: number;
  redone: number;
  outage: number;
  root: string;
  fix: string;
  node?: number;
}

/** The 24 h before the page opened: eight interruptions that cost 86.4 minutes, so effective training time starts at 94%. */
function prefill(): Prefill[] {
  const { repair, awaiting } = LAYOUT;
  return [
    { cause: "software", age: 22.9, redone: 6.2, outage: 7.4, root: "A collective operation hung and the watchdog stopped the job", fix: "Restarted on the same nodes" },
    { cause: "gpu", age: 20.1, redone: 3.1, outage: 8.8, root: "A GPU dropped off the bus", fix: "Node swapped for a hot spare", node: repair[0] },
    { cause: "network", age: 17.4, redone: 7.9, outage: 3.6, root: "An optic failed on a leaf uplink", fix: "Traffic moved to the other uplinks" },
    { cause: "hbm", age: 14.2, redone: 4.4, outage: 9.1, root: "Uncorrectable memory error on GPU 3", fix: "Node swapped for a hot spare", node: awaiting[0] },
    { cause: "planned", age: 11.0, redone: 0, outage: 6.2, root: "Planned firmware update on eight nodes", fix: "Checkpoint taken just before the stop" },
    { cause: "host", age: 7.6, redone: 5.8, outage: 8.0, root: "A host power supply failed", fix: "Node swapped for a hot spare", node: repair[1] },
    { cause: "gpu", age: 4.3, redone: 2.6, outage: 7.9, root: "A GPU overheated and shut itself down", fix: "Node swapped for a hot spare", node: awaiting[1] },
    { cause: "network", age: 0.86, redone: 0, outage: 3.6, root: "A leaf switch rebooted", fix: "Job restarted once the switch was back" },
  ];
}

const LOST_24H = 86.4 * MIN;

export function createSim(now: number): Sim {
  const t0 = Math.floor(now / SEC) * SEC;
  // The last interruption ends so that a failure 10 s after the page opens is 8 minutes past a checkpoint.
  const lastEnd = t0 + 10 * SEC - 8 * MIN - 4 * CKPT;
  // Work lost between two resumes is the gap minus whole checkpoint intervals, so the anchor fixes the 24 h total.
  let prevEnd = lastEnd - LOST_24H - 140 * CKPT;
  const plan = prefill();
  const events: Interruption[] = [];
  plan.forEach((p, i) => {
    const last = i === plan.length - 1;
    const end = last ? lastEnd : 0;
    let start: number;
    let ckpt: number;
    if (last) {
      start = end - p.outage * MIN;
      ckpt = prevEnd + Math.floor((start - prevEnd) / CKPT) * CKPT;
    } else {
      const target = t0 - p.age * HOUR;
      const k = Math.max(0, Math.round((target - prevEnd - p.redone * MIN) / CKPT));
      ckpt = prevEnd + k * CKPT;
      start = ckpt + p.redone * MIN;
    }
    const stop = last ? end : start + p.outage * MIN;
    const load = stop - Math.min(p.outage * 0.35, 4) * MIN;
    events.push({
      id: `h${i}`,
      cause: p.cause,
      node: p.node ?? null,
      start: Math.round(start),
      ckpt: Math.round(ckpt),
      load: Math.round(load),
      end: Math.round(stop),
      spare: null,
      root: p.root,
      fix: p.fix,
      scripted: false,
    });
    prevEnd = stop;
  });
  // An interruption just before the window: its resume starts the checkpoint grid the window runs on.
  const anchorEnd = Math.round(lastEnd - LOST_24H - 140 * CKPT);
  events.unshift({
    id: "h-anchor",
    cause: "host",
    node: null,
    start: anchorEnd - 6 * MIN,
    ckpt: anchorEnd - 10 * MIN,
    load: anchorEnd - 2 * MIN,
    end: anchorEnd,
    spare: null,
    root: "A host kernel panic",
    fix: "Node swapped for a hot spare",
    scripted: false,
  });
  // The day before that, so "24 h ago" comparisons see a normal day too. These end before the window.
  let next = events[0].start;
  OLDER.forEach(([cause, gap, redone, outage], i) => {
    const end = next - gap * MIN;
    const start = end - outage * MIN;
    events.unshift({
      id: `o${i}`,
      cause,
      node: null,
      start,
      ckpt: start - redone * MIN,
      load: end - Math.min(outage * 0.35, 4) * MIN,
      end,
      spare: null,
      root: OLDER_ROOT[cause],
      fix: "Restarted from the last checkpoint",
      scripted: false,
    });
    next = start;
  });
  return { t: t0, t0, events, moves: [], bursts: [], scenario: null, plays: 0 };
}

/** [cause, minutes since the previous one ended, minutes redone, minutes down], newest first. */
const OLDER: [Cause, number, number, number][] = [
  ["gpu", 182, 5.1, 7.7],
  ["network", 201, 3.3, 4.2],
  ["hbm", 176, 6.8, 9.4],
  ["software", 214, 4.0, 6.1],
  ["host", 190, 2.2, 8.3],
  ["gpu", 168, 7.5, 7.2],
  ["planned", 225, 0, 9.0],
  ["network", 187, 5.6, 3.9],
];
const OLDER_ROOT: Record<Cause, string> = {
  gpu: "A GPU stopped responding",
  hbm: "Uncorrectable memory error on one GPU",
  software: "The job hung in a collective operation",
  host: "A host rebooted unexpectedly",
  network: "A switch link went down",
  planned: "Planned maintenance on a group of nodes",
};

/* Job phase ------------------------------------------------------------------------------- */

export interface Ctx {
  t: number;
  phase: Phase;
  /** The interruption in progress, or the one just recovered from during the surge. */
  event: Interruption | null;
  /** The resume that started the current running segment. */
  resume: number;
}

export function ctxAt(sim: Pick<Sim, "events">, t: number): Ctx {
  let resume = -Infinity;
  for (const e of sim.events) {
    if (e.start > t) continue;
    if (t < e.load) return { t, phase: "stopped", event: e, resume };
    if (t < e.end) return { t, phase: "loading", event: e, resume };
    if (e.end > resume) resume = e.end;
  }
  const last = sim.events.find((e) => e.end === resume) ?? null;
  if (last && t < last.end + SURGE) return { t, phase: "surge", event: last, resume };
  return { t, phase: "running", event: null, resume };
}

function lastCheckpoint(sim: Pick<Sim, "events">, t: number): number {
  const c = ctxAt(sim, t);
  if (c.phase === "stopped" || c.phase === "loading") return c.event!.ckpt;
  return c.resume + Math.floor((t - c.resume) / CKPT) * CKPT;
}

/** Checkpoints written in [from, to]. The resume itself is not one: it reloads the previous checkpoint. */
export function checkpointsIn(sim: Pick<Sim, "events">, from: number, to: number): number[] {
  const out: number[] = [];
  const starts = sim.events.map((e) => e.start).sort((a, b) => a - b);
  for (const e of sim.events) {
    const next = starts.find((s) => s > e.end) ?? Infinity;
    for (let c = e.end + CKPT; c < next && c <= to; c += CKPT) if (c >= from) out.push(c);
  }
  return out.sort((a, b) => a - b);
}

/* Power ----------------------------------------------------------------------------------- */

const KW = { compute: 9.2, comm: 5.6, surgeCompute: 10.3, surgeComm: 6.0, loading: 3.6, stopped: 2.4, spare: 2.0, draining: 2.2 };
const DUTY = 0.74;
const meanKw = (p: Phase) =>
  p === "running" ? DUTY * KW.compute + (1 - DUTY) * KW.comm : p === "surge" ? DUTY * KW.surgeCompute + (1 - DUTY) * KW.surgeComm : p === "loading" ? KW.loading : KW.stopped;

const poolKw = (n: number, t: number) => 5.5 + 3 * (0.5 + 0.5 * smooth(n, t / (20 * MIN)));

/** Everything that is not the flagship job: the shared pool, spares, switches and storage. MW. */
function restMw(c: Ctx): number {
  const storage = c.phase === "loading" ? 1.4 : 0.6;
  return 0.62 + 0.05 * smooth(3, c.t / (15 * MIN)) + 0.05 + 0.3 + storage;
}

/** IT load without the step-by-step swing, MW. */
function itMean(sim: Pick<Sim, "events">, t: number): number {
  const c = ctxAt(sim, t);
  return ((JOB_NODES * meanKw(c.phase)) / 1000 + restMw(c)) * (1 + 0.006 * smooth(1, t / (90 * SEC)));
}

/** IT load at one instant, MW. Every GPU computes, then waits on the network together, so the hall swings with each step. */
function itAt(sim: Pick<Sim, "events">, t: number): number {
  const c = ctxAt(sim, t);
  let job: number;
  if (c.phase === "running" || c.phase === "surge") {
    const phase = (((t - c.resume) / SEC / STEP_S) % 1 + 1) % 1;
    const surge = c.phase === "surge";
    job = phase < DUTY ? (surge ? KW.surgeCompute : KW.compute) : surge ? KW.surgeComm : KW.comm;
  } else job = meanKw(c.phase);
  return ((JOB_NODES * job) / 1000 + restMw(c)) * (1 + 0.006 * smooth(1, t / (90 * SEC)) + 0.004 * (hash(2, secs(t)) - 0.5));
}

function meanOver(sim: Pick<Sim, "events">, from: number, to: number, points: number): number {
  let sum = 0;
  for (let i = 0; i < points; i++) sum += itMean(sim, from + ((to - from) * (i + 0.5)) / points);
  return sum / points;
}

/** Cooling and losses lag the IT load by a few minutes, so PUE climbs while the job is down. */
function overheadMw(sim: Pick<Sim, "events">, t: number): number {
  return 0.8 + 0.09 * meanOver(sim, t - 5 * MIN, t, 10);
}

export interface PowerSample {
  t: number;
  it: number;
  facility: number;
  swing: number;
}

/** One-second power sample, with the swing over the last 10 s. */
export function powerAt(sim: Pick<Sim, "events">, t: number): PowerSample {
  const it = itAt(sim, t);
  let lo = it;
  let hi = it;
  for (let s = 1; s <= 10; s++) {
    const v = itAt(sim, t - s * SEC);
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return { t, it, facility: it + overheadMw(sim, t), swing: hi - lo };
}

/** Averaged power for a coarse bucket ending at t. */
export function powerMean(sim: Pick<Sim, "events">, t: number, span: number): PowerSample {
  const points = span <= 30 * SEC ? 3 : span <= 5 * MIN ? 6 : 10;
  const it = meanOver(sim, t - span, t, points);
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < 6; i++) {
    const v = itAt(sim, t - span + (span * (i + 0.5)) / 6);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const c = ctxAt(sim, t);
  const swing = c.phase === "running" || c.phase === "surge" ? (JOB_NODES * ((c.phase === "surge" ? KW.surgeCompute - KW.surgeComm : KW.compute - KW.comm))) / 1000 : hi - lo;
  return { t, it, facility: it + overheadMw(sim, t), swing };
}

/** Highest facility load over the last `span`, MW. */
function facilityPeak(sim: Pick<Sim, "events">, t: number, span = 10 * SEC): number {
  const over = overheadMw(sim, t);
  let hi = 0;
  for (let s = 0; s <= span / SEC; s++) hi = Math.max(hi, itAt(sim, t - s * SEC) + over);
  return hi;
}

/* Restart heat ---------------------------------------------------------------------------- */

/** The cooling loop catches up a few minutes after the whole hall jumps from idle to full power. */
function restartBump(sim: Pick<Sim, "events">, t: number): number {
  let best = 0;
  for (const e of sim.events) {
    if (e.end > t) continue;
    const x = (t - e.end) / SEC;
    const v = x < 20 ? x / 20 : Math.exp(-(x - 20) / 300);
    if (v > best) best = v;
  }
  return best;
}

/** Share of the last two minutes the job was down: the hall cools off quickly once the GPUs idle. */
function stoppedShare(sim: Pick<Sim, "events">, t: number): number {
  let n = 0;
  for (let i = 0; i < 8; i++) {
    const p = ctxAt(sim, t - (2 * MIN * (i + 0.5)) / 8).phase;
    if (p === "stopped" || p === "loading") n++;
  }
  return n / 8;
}

/* Nodes and racks ------------------------------------------------------------------------- */

function statesAt(sim: Pick<Sim, "moves">, t: number): Map<number, NodeState> {
  const out = new Map<number, NodeState>();
  for (const m of sim.moves) if (m.t <= t) out.set(m.node, m.state);
  return out;
}

const stateOf = (n: number, over: Map<number, NodeState>) => over.get(n) ?? LAYOUT.base[n];

function nodeKw(n: number, state: NodeState, c: Ctx): number {
  switch (state) {
    case "job":
      return meanKw(c.phase) * LAYOUT.factor[n];
    case "spare":
      return KW.spare;
    case "pool":
      return poolKw(n, c.t);
    case "draining":
      return KW.draining;
    default:
      return 0;
  }
}

export interface RackCell {
  kw: number;
  inlet: number;
}

export function racksAt(sim: Pick<Sim, "events" | "moves">, t: number): RackCell[] {
  const c = ctxAt(sim, t);
  const over = statesAt(sim, t);
  const shift = -1.2 * stoppedShare(sim, t) + 2.4 * restartBump(sim, t);
  return Array.from({ length: RACKS }, (_, r) => {
    let kw = 0;
    for (let k = 0; k < NODES_PER_RACK; k++) {
      const n = r * NODES_PER_RACK + k;
      kw += nodeKw(n, stateOf(n, over), c);
    }
    const inlet = 23.2 + LAYOUT.rackOffset[r] + 0.03 * (kw - 66) + 0.35 * smooth(500 + r, t / (15 * MIN)) + shift * (0.6 + kw / 165);
    return { kw, inlet };
  });
}

function hottest(racks: RackCell[]): { rack: number; inlet: number } {
  let rack = 0;
  racks.forEach((x, i) => {
    if (x.inlet > racks[rack].inlet) rack = i;
  });
  return { rack, inlet: racks[rack].inlet };
}

export const inletStatus = (v: number): Status => (v > INLET_CRITICAL ? "critical" : v > INLET_WATCH ? "watch" : "normal");

export interface NodeDetail {
  node: number;
  state: NodeState;
  kw: number;
  /** Per-GPU temperature, null when the GPU is off. */
  gpus: (number | null)[];
}

export function rackDetail(sim: Sim, r: number, t: number): NodeDetail[] {
  const c = ctxAt(sim, t);
  const over = statesAt(sim, t);
  const sc = sim.scenario;
  const warm = 2.4 * restartBump(sim, t);
  return Array.from({ length: NODES_PER_RACK }, (_, k) => {
    const n = r * NODES_PER_RACK + k;
    const state = stateOf(n, over);
    const failed = sim.events.find((e) => e.scripted && e.node === n && e.start <= t);
    const precursor = sc && sc.node === n && t >= sc.start + 3 * SEC;
    const gpus = Array.from({ length: GPUS_PER_NODE }, (_, g) => {
      if (state === "repair" || state === "awaiting") return null;
      if (failed && g === 5) return null;
      const off = LAYOUT.gpuOffset[n * GPUS_PER_NODE + g];
      let v: number;
      if (state === "job") v = c.phase === "running" ? 61 : c.phase === "surge" ? 67 : c.phase === "loading" ? 44 : 39;
      else if (state === "pool") v = 40 + (poolKw(n, t) - 5.5) * 6.5;
      else v = 37;
      v += off + warm + 0.8 * smooth(n * 8 + g, t / MIN);
      if (precursor && !failed && g === 5) v += 9;
      return v;
    });
    return { node: n, state, kw: nodeKw(n, state, c), gpus };
  });
}

/* Lifecycle ------------------------------------------------------------------------------- */

export interface Lifecycle {
  healthy: number;
  draining: number;
  repair: number;
  awaiting: number;
  spares: number;
}

export function lifecycleAt(sim: Pick<Sim, "moves">, t: number): Lifecycle {
  const counts: Record<NodeState, number> = { job: 0, spare: 0, pool: 0, draining: 0, repair: 0, awaiting: 0 };
  for (const s of LAYOUT.base) counts[s]++;
  const over = statesAt(sim, t);
  for (const [n, s] of over) {
    counts[LAYOUT.base[n]]--;
    counts[s]++;
  }
  return { healthy: counts.job + counts.spare + counts.pool, draining: counts.draining, repair: counts.repair, awaiting: counts.awaiting, spares: counts.spare };
}

/* Effective training time ----------------------------------------------------------------- */

/** Time lost in [from, to]: from the checkpoint the job fell back to until training resumed. */
function lostIn(sim: Pick<Sim, "events">, from: number, to: number): number {
  let lost = 0;
  for (const e of sim.events) {
    if (e.start > to) continue;
    const a = Math.max(from, e.ckpt);
    const b = Math.min(to, e.end);
    if (b > a) lost += b - a;
  }
  return lost;
}

const ettAt = (sim: Pick<Sim, "events">, t: number) => 100 * (1 - lostIn(sim, t - DAY, t) / DAY);

const RUN_ETT = 93.4;
export function runEttAt(sim: Sim, t: number): number {
  const wall = RUN_DAY * DAY + (t - sim.t0);
  const lost = (1 - RUN_ETT / 100) * RUN_DAY * DAY + lostIn(sim, sim.t0, t);
  return 100 * (1 - lost / wall);
}

const BASE_STEP = Math.round((RUN_DAY * DAY * (RUN_ETT / 100)) / SEC / STEP_S);
export function stepAt(sim: Sim, t: number): number {
  return BASE_STEP + Math.floor((t - sim.t0 - lostIn(sim, sim.t0, t)) / SEC / STEP_S);
}

const interruptions24 = (sim: Pick<Sim, "events">, t: number) => sim.events.filter((e) => e.start <= t && e.start > t - DAY).length;

export function causeCounts(sim: Sim, t: number): number[] {
  return CAUSES.map((c) => c.base + sim.events.filter((e) => e.scripted && e.cause === c.id && e.start <= t).length);
}

/* Training rows --------------------------------------------------------------------------- */

export interface JobRow {
  t: number;
  step: number | null;
  tokens: number | null;
}

export function jobAt(sim: Pick<Sim, "events">, t: number): JobRow {
  const c = ctxAt(sim, t);
  if (c.phase === "stopped" || c.phase === "loading") return { t, step: null, tokens: null };
  const since = (t - c.resume) / SEC;
  const warm = since < 180 ? 0.9 * (1 - since / 180) : 0;
  const step = STEP_S * (1 + 0.006 * smooth(7, t / (5 * MIN)) + 0.006 * (hash(8, Math.floor(t / (10 * SEC))) - 0.5)) + warm;
  return { t, step, tokens: TOKENS_PER_STEP / step / 1e6 };
}

/* Cooling --------------------------------------------------------------------------------- */

export const CDUS = ["CDU 1", "CDU 2", "CDU 3", "CDU 4"];
export const CDU_ROWS = ["Rows A to D", "Rows E to H", "Rows I to L", "Rows M to P"];
const CDU_SHARE = [0.255, 0.255, 0.256, 0.234];

export interface Cdu {
  supply: number;
  ret: number;
  flow: number;
}

export function coolingAt(sim: Pick<Sim, "events">, t: number): Cdu[] {
  const heat = meanOver(sim, t - MIN, t, 6);
  const bump = restartBump(sim, t);
  return CDU_SHARE.map((share, i) => {
    const mw = heat * share;
    const nominal = 17.4 * share;
    const flow = clamp(5600 * (0.85 + (0.15 * mw) / nominal) + 60 * smooth(40 + i, t / (4 * MIN)), 4600, 6800);
    const supply = 30 + 0.15 * smooth(50 + i, t / (3 * MIN)) + 1.4 * bump + (i === 2 ? 0.2 : 0);
    const ret = supply + (0.8 * mw * 1e6) / ((flow / 60) * 4186) + (i === 2 ? 0.6 : 0);
    return { supply, ret, flow };
  });
}

export const cduStatus = (ret: number): Status => (ret >= CDU_WATCH ? "watch" : "normal");

/* Network fabric -------------------------------------------------------------------------- */

export const FABRIC_ROWS = ["Spine 1", "Spine 2", "Leaf A–B", "Leaf C–D", "Leaf E–F", "Leaf G–H", "Leaf I–J", "Leaf K–L", "Leaf M–N", "Leaf O–P"];
export const FABRIC_COLS = 12;
const STORAGE_ROW = 9;

export interface Switch {
  congestion: number;
  errors: number;
}

export function fabricAt(sim: Pick<Sim, "events">, t: number): Switch[] {
  const bucket = Math.floor(t / (30 * SEC));
  const c = ctxAt(sim, bucket * 30 * SEC);
  return Array.from({ length: SWITCHES }, (_, i) => {
    const row = Math.floor(i / FABRIC_COLS);
    const spine = row < 2;
    const noise = (hash(i, bucket, 9) - 0.5) * 2;
    const drift = smooth(200 + i, t / (10 * MIN));
    let v: number;
    if (c.phase === "running" || c.phase === "surge") {
      v = spine ? 50 + 8 * drift + 4 * noise : 44 + LAYOUT.leafOffset[i] + 8 * drift + 5 * noise;
      if (c.phase === "surge") v *= 1.12;
    } else if (c.phase === "loading") v = row === STORAGE_ROW ? 90 + 4 * noise : spine ? 24 + 4 * noise : 14 + 3 * noise;
    else v = 3 + 2 * (noise + 1);
    const base = LAYOUT.linkBase[i];
    const errors = base > 20 ? Math.round(base + 14 * smooth(300 + i, t / (8 * MIN))) : base;
    return { congestion: clamp(v, 0, 99), errors };
  });
}

/* GPU errors ------------------------------------------------------------------------------ */

export const ERROR_TYPES = ["Memory, corrected", "Memory, uncorrected", "Row remap", "GPU link", "PCIe", "Driver reset"];
export const FATAL = [1, 5];
const SLOT = 10 * MIN;

function randomBursts(slot: number): Burst[] {
  const out: Burst[] = [];
  const n = Math.floor(hash(slot, 1) * 3.4);
  for (let j = 0; j < n; j++) {
    const chronic = hash(slot, j, 2) < 0.4;
    const nd = chronic ? CHRONIC[Math.floor(hash(slot, j, 3) * CHRONIC.length)] : Math.floor(hash(slot, j, 4) * NODES);
    const w = hash(slot, j, 5);
    const type = chronic || w < 0.62 ? 0 : w < 0.7 ? 2 : w < 0.86 ? 3 : w < 0.985 ? 4 : 5;
    const h = hash(slot, j, 6);
    const count = type === 0 ? 1 + Math.floor(h * h * h * 160) : 1 + Math.floor(h * 2);
    out.push({ t: slot * SLOT + hash(slot, j, 7) * SLOT, node: nd, type, count });
  }
  return out;
}

function eventBursts(e: Interruption): Burst[] {
  if (e.scripted || e.node === null) return [];
  if (e.cause === "hbm") return [
    { t: e.start - 4 * MIN, node: e.node, type: 0, count: 182 },
    { t: e.start, node: e.node, type: 1, count: 1 },
    { t: e.start, node: e.node, type: 2, count: 1 },
  ];
  if (e.cause === "gpu") return [
    { t: e.start, node: e.node, type: 4, count: 2 },
    { t: e.start, node: e.node, type: 5, count: 1 },
  ];
  return [];
}

/** Error counts per node over the 24 h before t. */
export function errorsAt(sim: Sim, t: number): Map<number, number[]> {
  const out = new Map<number, number[]>();
  const add = (b: Burst) => {
    if (b.t > t || b.t <= t - DAY) return;
    const row = out.get(b.node) ?? [0, 0, 0, 0, 0, 0];
    row[b.type] += b.count;
    out.set(b.node, row);
  };
  for (let s = Math.floor((t - DAY) / SLOT); s <= Math.floor(t / SLOT); s++) randomBursts(s).forEach(add);
  sim.events.forEach((e) => eventBursts(e).forEach(add));
  sim.bursts.forEach(add);
  return out;
}

export function topErrorNodes(errors: Map<number, number[]>, count = 10): { node: number; counts: number[] }[] {
  const score = (c: number[]) => c[1] * 1e6 + (c[5] + c[2]) * 300 + c[0] + (c[3] + c[4]) * 20;
  return [...errors.entries()]
    .map(([n, counts]) => ({ node: n, counts }))
    .sort((a, b) => score(b.counts) - score(a.counts) || a.node - b.node)
    .slice(0, count);
}

export function rackErrors(errors: Map<number, number[]>): { corrected: number[]; fatal: number[] } {
  const corrected = new Array<number>(RACKS).fill(0);
  const fatal = new Array<number>(RACKS).fill(0);
  for (const [n, c] of errors) {
    const r = rackOf(n);
    corrected[r] += c[0] + c[2] + c[3] + c[4];
    fatal[r] += c[1] + c[5];
  }
  return { corrected, fatal };
}

/* Job queue ------------------------------------------------------------------------------- */

export const TEAMS = ["Pretraining", "Post-training", "Multimodal", "Evals", "Inference research", "Safety"];
export const PRIORITIES = ["High", "Normal", "Low"];
const QUEUE_BASE = [
  [1, 3, 3],
  [2, 6, 4],
  [1, 4, 3],
  [2, 3, 6],
  [0, 2, 3],
  [1, 2, 2],
];
const WAIT_RANGE: [number, number][] = [
  [0.1, 1.4],
  [0.4, 6.5],
  [1.5, 22],
];

export interface Queue {
  pending: number[][];
  waits: number[][];
  total: number;
  high: number;
}

export function queueAt(t: number): Queue {
  const m = Math.floor(t / MIN);
  const pending = QUEUE_BASE.map((row, i) =>
    row.map((b, p) => Math.max(0, Math.round(b * (0.75 + 0.55 * (0.5 + 0.5 * smooth(i * 3 + p + 60, m / 25))) + (hash(m, i, p) - 0.5) * 1.4))),
  );
  const waits = WAIT_RANGE.map(([lo, hi], p) => {
    const n = 7 + Math.round(4 * (0.5 + 0.5 * smooth(80 + p, m / 30)));
    return Array.from({ length: n }, (_, j) => {
      const q = hash(Math.floor(m / 3), p, j);
      const skew = q * q;
      return +(lo + (hi - lo) * skew * (0.85 + 0.3 * (0.5 + 0.5 * smooth(90 + p, m / 40)))).toFixed(2);
    });
  });
  const total = pending.flat().reduce((a, b) => a + b, 0);
  const high = pending.reduce((a, row) => a + row[0], 0);
  return { pending, waits, total, high };
}

/* Capacity by team ------------------------------------------------------------------------ */

const ALLOC_K = [11212, 186, 150, 84, 56, 38];
const USE_RATE = [0.932, 1.08, 0.82, 1.12, 0.64, 0.9];

export interface TeamUse {
  team: string;
  alloc: number;
  toDate: number;
  used: number;
}

export function capacityAt(t: number): TeamUse[] {
  const hour = Math.floor(t / HOUR) * HOUR;
  const d = new Date(hour);
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const f = clamp((hour - start) / (days * DAY), 0.02, 1);
  return TEAMS.map((team, i) => {
    const toDate = ALLOC_K[i] * f;
    return { team, alloc: ALLOC_K[i], toDate, used: toDate * USE_RATE[i] * (1 + 0.01 * smooth(70 + i, hour / DAY)) };
  });
}

/* Energy per run -------------------------------------------------------------------------- */

/** Tonnes of CO2e per MWh. Older runs used a site on a dirtier grid. */
const LIVE_T_PER_MWH = 0.31;
const RUNS = [
  { label: "KW3 7B", name: "Kitewing 3, 7B", mwh: 214, factor: 0.42 },
  { label: "KW3 70B", name: "Kitewing 3, 70B", mwh: 3410, factor: 0.42 },
  { label: "KW3 400B", name: "Kitewing 3, 400B", mwh: 20380, factor: 0.38 },
  { label: "KW4 pilot", name: "Kitewing 4 pilot", mwh: 655, factor: 0.33 },
];
const DAILY_MWH = 458.4;

export interface Run {
  label: string;
  name: string;
  mwh: number;
  tons: number;
  live: boolean;
}

const localDay = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * MIN) / DAY);

/** Updated once a day: the running total for the live run counts whole days. */
export function runsAt(sim: Sim, t: number): Run[] {
  const now = DAILY_MWH * (RUN_DAY + Math.max(0, localDay(t) - localDay(sim.t0)));
  return [...RUNS.map((r) => ({ ...r, live: false })), { label: "KW4 main", name: `${MODEL}, to date`, mwh: now, factor: LIVE_T_PER_MWH, live: true }].map(
    ({ factor, ...r }) => ({ ...r, tons: r.mwh * factor }),
  );
}

/** Energy since local midnight, MWh, in 15-minute steps. */
export function todayMwh(sim: Pick<Sim, "events">, t: number): number {
  const d = new Date(t);
  const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const q = 15 * MIN;
  let mwh = 0;
  for (let s = midnight; s < t; s += q) {
    const span = Math.min(q, t - s);
    const mid = s + span / 2;
    mwh += ((itMean(sim, mid) + overheadMw(sim, mid)) * span) / HOUR;
  }
  return mwh;
}

/* Cluster summary ------------------------------------------------------------------------- */

export interface Kpis {
  healthyGpus: number;
  util: number;
  ett: number;
  interruptions: number;
  facility: number;
  pue: number;
  hot: { rack: number; inlet: number };
  queued: number;
  queuedHigh: number;
}

export function kpisAt(sim: Sim, t: number, racks?: RackCell[]): Kpis {
  const c = ctxAt(sim, t);
  const life = lifecycleAt(sim, t);
  const healthyGpus = life.healthy * GPUS_PER_NODE;
  const pool = 88 * GPUS_PER_NODE * 0.93;
  const job = c.phase === "running" || c.phase === "surge" ? JOB_GPUS : c.phase === "loading" ? JOB_GPUS * 0.12 : 0;
  const it = itMean(sim, t);
  const over = overheadMw(sim, t);
  const q = queueAt(t);
  return {
    healthyGpus,
    util: (100 * (job + pool)) / healthyGpus,
    ett: ettAt(sim, t),
    interruptions: interruptions24(sim, t),
    facility: it + over,
    pue: (it + over) / it,
    hot: hottest(racks ?? racksAt(sim, t)),
    queued: q.total,
    queuedHigh: q.high,
  };
}

/* Alerts ---------------------------------------------------------------------------------- */

export interface AlertItem {
  id: string;
  status: Status;
  t: number;
  title: string;
  detail?: string;
  rack?: number;
  event?: string;
}

function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / SEC));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${String(s % 60).padStart(2, "0")} s`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
}

export const fmtMinutes = (ms: number) => {
  const m = ms / MIN;
  return m < 10 ? `${m.toFixed(1)} min` : `${Math.round(m)} min`;
};

function since(t: number, test: (x: number) => boolean, step: number, limit: number): number {
  let s = t;
  for (let i = 0; i < limit; i++) {
    if (!test(s - step)) break;
    s -= step;
  }
  return s;
}

export function alertsAt(sim: Sim, t: number, racks: RackCell[]): AlertItem[] {
  const out: AlertItem[] = [];
  const c = ctxAt(sim, t);
  if ((c.phase === "stopped" || c.phase === "loading") && c.event) {
    const e = c.event;
    const where = e.node !== null ? `Node ${nodeName(e.node)} failed inside the flagship job` : "Flagship job stopped";
    out.push({
      id: `job-${e.id}`,
      status: "critical",
      t: e.start,
      title: where,
      detail: `${c.phase === "stopped" ? "Job stopped" : "Loading the last checkpoint"}. ${fmtDuration(t - e.ckpt)} since the last checkpoint`,
      rack: e.node !== null ? rackOf(e.node) : undefined,
      event: e.id,
    });
  }
  const sc = sim.scenario;
  if (sc && t >= sc.start + 3 * SEC && t < sc.start + 10 * SEC) {
    const n = sim.bursts.filter((b) => b.node === sc.node && b.type === 0 && b.t <= t).reduce((a, b) => a + b.count, 0);
    out.push({ id: `pre-${sc.id}`, status: "watch", t: sc.start + 3 * SEC, title: `Memory errors climbing on ${nodeName(sc.node)}`, detail: `${n} corrected errors in the last minute`, rack: rackOf(sc.node) });
  }
  if (facilityPeak(sim, t, 15 * SEC) >= WATCH_MW) {
    const peak = facilityPeak(sim, t);
    out.push({
      id: "facility",
      status: "watch",
      t: since(t, (x) => facilityPeak(sim, x, 15 * SEC) >= WATCH_MW, 5 * SEC, 24),
      title: "Facility load near contracted capacity",
      detail: `Peak ${peak.toFixed(1)} MW against ${CONTRACT_MW} MW contracted`,
    });
  }
  racks.forEach((r, i) => {
    const st = inletStatus(r.inlet);
    if (st === "normal") return;
    out.push({
      id: `inlet-${i}`,
      status: st,
      t: since(t, (x) => racksAt(sim, x)[i].inlet > INLET_WATCH, 10 * SEC, 12),
      title: `Rack ${rackName(i)} inlet at ${r.inlet.toFixed(1)} °C`,
      detail: st === "critical" ? `Above the ${INLET_CRITICAL} °C limit` : `Above the ${INLET_WATCH} °C watch line`,
      rack: i,
    });
  });
  const fabric = fabricAt(sim, t);
  const busiest = fabric.reduce((best, s, i) => (s.congestion > fabric[best].congestion ? i : best), 0);
  if (fabric[busiest].congestion >= FABRIC_WATCH) {
    const row = Math.floor(busiest / FABRIC_COLS);
    out.push({
      id: "fabric",
      status: "watch",
      t: Math.floor(t / (30 * SEC)) * 30 * SEC,
      title: `${FABRIC_ROWS[row]} switches congested`,
      detail: row === STORAGE_ROW ? "Checkpoint reads from storage fill the links" : `Busiest link at ${Math.round(fabric[busiest].congestion)}%`,
    });
  }
  coolingAt(sim, t).forEach((u, i) => {
    if (cduStatus(u.ret) === "normal") return;
    out.push({ id: `cdu-${i}`, status: "watch", t, title: `${CDUS[i]} return water at ${u.ret.toFixed(1)} °C`, detail: `Above the ${CDU_WATCH} °C watch line` });
  });
  const life = lifecycleAt(sim, t);
  if (life.healthy * GPUS_PER_NODE < GPUS * HEALTHY_WATCH)
    out.push({ id: "healthy", status: "watch", t, title: "Healthy GPUs below 99%", detail: `${(life.healthy * GPUS_PER_NODE).toLocaleString("en-US")} of ${GPUS.toLocaleString("en-US")}` });
  const rank: Record<Status, number> = { critical: 3, watch: 2, offline: 1, normal: 0 };
  return out.sort((a, b) => rank[b.status] - rank[a.status] || b.t - a.t);
}

/** Recovered interruptions, newest first, for the alert rail. */
export function historyAt(sim: Sim, t: number): AlertItem[] {
  return sim.events
    .filter((e) => e.end <= t && e.end > t - DAY)
    .sort((a, b) => b.end - a.end)
    .map((e) => ({
      id: `ev-${e.id}`,
      status: "normal" as Status,
      t: e.end,
      title: `Training resumed after ${fmtMinutes(e.end - e.start)}`,
      detail: `${causeLabel(e.cause)}. ${fmtMinutes(e.end - e.ckpt)} of training lost`,
      rack: e.node !== null ? rackOf(e.node) : undefined,
      event: e.id,
    }));
}

/* Clock and scenario ---------------------------------------------------------------------- */

/**
 * Scenario seconds to simulated seconds. The failure plays in real time, the 20-minute
 * recovery runs at 34× and the restart surge is back in real time.
 */
const PLAN: [number, number][] = [
  [0, 1],
  [14, 34],
  [50, 1],
];

function simOffset(elapsed: number): number {
  let out = 0;
  for (let i = 0; i < PLAN.length; i++) {
    const [from, speed] = PLAN[i];
    const to = PLAN[i + 1]?.[0] ?? Infinity;
    if (elapsed <= from) break;
    out += (Math.min(elapsed, to) - from) * speed;
  }
  return out * SEC;
}

export const speedAt = (elapsed: number) => [...PLAN].reverse().find(([from]) => elapsed >= from)?.[1] ?? 1;

export function startScenario(sim: Sim): Sim {
  const S = sim.t;
  const n = SCRIPT_NODES[sim.plays % SCRIPT_NODES.length];
  const usedSpares = new Set(sim.moves.filter((m) => m.state === "job").map((m) => m.node));
  let spare = POOL_FROM * NODES_PER_RACK;
  while (usedSpares.has(spare) || LAYOUT.base[spare] !== "spare") spare++;
  const id = `s${sim.plays}`;
  const start = S + simOffset(10);
  const event: Interruption = {
    id,
    cause: "hbm",
    node: n,
    start,
    ckpt: lastCheckpoint(sim, start),
    load: S + simOffset(40),
    end: S + simOffset(50),
    spare,
    root: "Uncorrectable memory error on GPU 6. Corrected errors had climbed for a few seconds first",
    fix: `Node drained and swapped for hot spare ${nodeName(spare)}. Waiting for a replacement board`,
    scripted: true,
  };
  return {
    ...sim,
    events: [...sim.events, event],
    moves: [
      ...sim.moves,
      { node: n, t: S + simOffset(15), state: "draining" },
      { node: spare, t: S + simOffset(28), state: "job" },
      { node: n, t: S + simOffset(32), state: "awaiting" },
    ],
    bursts: [
      ...sim.bursts,
      { t: S + 3 * SEC, node: n, type: 0, count: 40 },
      { t: S + 6 * SEC, node: n, type: 0, count: 120 },
      { t: S + 9 * SEC, node: n, type: 0, count: 260 },
      { t: start, node: n, type: 1, count: 1 },
      { t: start, node: n, type: 2, count: 1 },
    ],
    scenario: { start: S, id, node: n, spare },
    plays: sim.plays + 1,
  };
}

/** Stopping early returns to normal running: what has not happened yet is dropped, and a stopped job resumes now. */
function settle(sim: Sim, t: number): Sim {
  const sc = sim.scenario;
  if (!sc) return sim;
  const ev = sim.events.find((e) => e.id === sc.id);
  let events = sim.events;
  if (ev && t < ev.start) events = sim.events.filter((e) => e.id !== sc.id);
  else if (ev && t < ev.end) events = sim.events.map((e) => (e.id === sc.id ? { ...e, load: Math.min(e.load, t), end: t + SEC } : e));
  const happened = !!ev && t >= ev.start;
  const moves = sim.moves.map((m) => (m.t > t && happened && (m.node === sc.node || m.node === sc.spare) ? { ...m, t: t + SEC } : m)).filter((m) => m.t <= t + SEC);
  const bursts = sim.bursts.filter((b) => b.t <= t);
  return { ...sim, events, moves, bursts, scenario: null };
}

/** One tick. `elapsed` is the scenario clock, or null when no scenario is playing. */
export function stepSim(sim: Sim, elapsed: number | null): Sim {
  const sc = sim.scenario;
  if (sc) {
    if (elapsed === null) return { ...settle(sim, sim.t), t: sim.t + TICK_MS };
    const t = Math.max(sim.t, sc.start + simOffset(Math.min(elapsed, SCENARIO_S)));
    if (elapsed >= SCENARIO_S) return { ...sim, t, scenario: null };
    return { ...sim, t };
  }
  return { ...sim, t: sim.t + TICK_MS };
}

/* Formatting ------------------------------------------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, "0");
export function clock(t: number, seconds = true): string {
  const d = new Date(t);
  return seconds ? `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function stamp(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export const STATE_LABEL: Record<NodeState, string> = {
  job: "Flagship job",
  spare: "Hot spare",
  pool: "Shared pool",
  draining: "Draining",
  repair: "In repair",
  awaiting: "Awaiting replacement",
};

export const STATE_STATUS: Record<NodeState, Status> = {
  job: "normal",
  spare: "normal",
  pool: "normal",
  draining: "watch",
  repair: "offline",
  awaiting: "offline",
};
