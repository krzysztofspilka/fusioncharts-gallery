import { rng } from "@/lib/data";
import { timeLabel } from "@/lib/realtime";

/**
 * One model for the whole war room. Demand flows through four regions and a
 * graph of eight services. Failures enter at one point (a region, the database,
 * a deploy or demand itself) and spread through the graph as latency and errors.
 * Remediation actions change the same model, so every panel recovers together.
 */

export type Tone = "ok" | "warn" | "bad" | "info";
export type Level = "ok" | "info" | "warn" | "critical";
export type ScenarioId = "outage" | "database" | "deploy" | "surge";
type ActionId = "drain" | "rollback" | "scale" | "shed" | "pause";
export type ServiceId = "edge" | "gateway" | "search" | "auth" | "checkout" | "cache" | "database" | "workers";

export const TICK_MS = 500;
export const DT = TICK_MS / 1000;
export const WINDOW_SECONDS = 90;
export const WINDOW = WINDOW_SECONDS / DT;
export const HEAT_TICKS = 10;
export const HEAT_COLS = 18;
const LOG_SIZE = 40;

export const SLO_TARGET = 99.9;
const ALLOWED = 1 - SLO_TARGET / 100;
export const PAGE_BURN = 14.4;
export const P95_TARGET = 300;
const TIMEOUT_MS = 2000;
const BASE_RPS = 4300;
export const MONTH_DAYS = 30;
export const TODAY = 18;
const MONTH_BUDGET = ALLOWED * BASE_RPS * 86400 * MONTH_DAYS;
const FAST_WINDOW = 300;
const SLOW_WINDOW = 360;
const SLOW_BUCKET = 20;

export const BASE_COST = 1180;
export const SCALE_COST = 420;
const EGRESS_COST = 6;
const SCALE_GAIN = 0.6;
export const SCALE_WARM_S = 20;
export const ROLLBACK_S = 12;
const SHED_CEILING = 0.85;
export const SCALE_NODES = 14;
const AUTO_ROLLBACK_S = 100;
const OUTAGE_S = 150;
const SURGE_S = 120;
const REINDEX_S = 120;

const U0 = 0.5;
const DB_BASE = 0.36;
const DB_WORKERS = 0.05;
const DB_REF = DB_BASE + DB_WORKERS;
const BATCH_LOAD = 0.68;
const JOB_RATE = 60;
const WORKER_CAP = 140;
const QUEUE_FLOOR = 900;
export const QUEUE_WARN = 2500;
export const QUEUE_BAD = 5000;
export const DOWN_BELOW = 35;
export const DEGRADED_BELOW = 75;

export interface Region {
  id: string;
  city: string;
  share: number;
  cap: number;
  /** Position on the FusionCharts world map, in map units (715 × 405). */
  x: number;
  y: number;
}

export const REGIONS: Region[] = [
  { id: "us-east", city: "Virginia", share: 0.36, cap: 2900, x: 169, y: 163 },
  { id: "us-west", city: "Oregon", share: 0.22, cap: 2000, x: 78, y: 146 },
  { id: "eu-west", city: "Dublin", share: 0.27, cap: 2300, x: 322, y: 128 },
  { id: "ap-south", city: "Mumbai", share: 0.15, cap: 1500, x: 493, y: 214 },
];

export interface Service {
  id: ServiceId;
  name: string;
  /** Name used on phone-width layouts. */
  short: string;
  role: string;
  /** Position in the dependency view, 0 to 100 on both axes. */
  x: number;
  y: number;
  deps: ServiceId[];
}

export const SERVICES: Service[] = [
  { id: "edge", name: "Edge", short: "Edge", role: "Load balancers", x: 8, y: 50, deps: ["gateway"] },
  { id: "gateway", name: "API gateway", short: "Gateway", role: "Routes every API call", x: 30, y: 50, deps: ["search", "auth", "checkout"] },
  { id: "search", name: "Search", short: "Search", role: "Product search", x: 56, y: 14, deps: ["cache"] },
  { id: "auth", name: "Auth", short: "Auth", role: "Sign-in sessions", x: 56, y: 50, deps: ["cache", "database"] },
  { id: "checkout", name: "Checkout", short: "Checkout", role: "Places orders", x: 56, y: 86, deps: ["database", "workers"] },
  { id: "cache", name: "Cache", short: "Cache", role: "In-memory cache", x: 86, y: 22, deps: [] },
  { id: "database", name: "Database", short: "Database", role: "Primary SQL cluster", x: 86, y: 58, deps: [] },
  { id: "workers", name: "Job workers", short: "Workers", role: "Background jobs", x: 86, y: 90, deps: ["database"] },
];

export const SCENARIOS: { id: ScenarioId; name: string; blurb: string }[] = [
  { id: "outage", name: "Region outage", blurb: "A region stops answering" },
  { id: "database", name: "Database saturation", blurb: "A batch job floods the primary" },
  { id: "deploy", name: "Bad deploy", blurb: "A checkout release throws errors" },
  { id: "surge", name: "Traffic surge", blurb: "A flash sale doubles demand" },
];

interface Marker {
  text: string;
  tone: Tone;
}

export interface Sample {
  time: number;
  label: string;
  rps: number;
  p95: number;
  e5xx: number;
  timeouts: number;
  rejected: number;
  marker: Marker | null;
}

export interface LogEntry {
  id: number;
  time: string;
  level: Level;
  text: string;
}

interface ServiceStat {
  p95: number;
  err: number;
  ratio: number;
  tone: Tone;
  status: string;
}

interface RegionStat {
  load: number;
  util: number;
  cpu: number;
  health: number;
  share: number;
}

interface Metrics {
  demand: number;
  goodput: number;
  p95: number;
  errRatio: number;
  e5xx: number;
  timeouts: number;
  rejected: number;
  burn: number;
  services: ServiceStat[];
  regions: RegionStat[];
  appUtil: number;
  /** Demand against live capacity before load shedding, the number to scale on. */
  demandUtil: number;
  dbUtil: number;
  cpu: number;
  memory: number;
  queue: number;
  cost: number;
  cross: number;
}

interface Outage {
  region: number;
  heal: number;
}

interface Surge {
  start: number;
  end: number;
}

interface Reindex {
  left: number;
  throttled: boolean;
}

interface Rollout {
  version: string;
  start: number;
  frac: number;
  stage: number;
  back: boolean;
}

export interface Incident {
  id: number;
  scenario: ScenarioId;
  title: string;
  start: number;
  startTime: number;
  detected: number | null;
  acted: number | null;
  mitigated: number | null;
  resolved: number | null;
  failed: number;
  peakErr: number;
  peakP95: number;
  calm: number;
  seen: string[];
}

interface Slo {
  fast: number[];
  fastSum: number;
  slow: number[];
  slowSum: number;
  acc: number;
  accN: number;
  slowAcc: number;
  slowN: number;
  spent: number;
  now: number;
}

interface Flags {
  backlog: boolean;
  hot: boolean;
  dbHot: boolean;
  shedding: boolean;
  moved: boolean[];
}

export interface OpsState {
  seed: number;
  tick: number;
  samples: Sample[];
  m: Metrics;
  routing: number[];
  drained: boolean[];
  fault: number[];
  outage: Outage | null;
  surge: Surge | null;
  reindex: Reindex | null;
  rollout: Rollout | null;
  release: string;
  scaled: boolean;
  warm: number;
  shedding: boolean;
  shed: number;
  paused: boolean;
  batchLoad: number;
  backlog: number;
  leak: number;
  dbMult: number;
  heat: number[][];
  heatAcc: number[];
  slo: Slo;
  incident: Incident | null;
  last: Incident | null;
  incidents: number;
  lastRegion: number;
  ambient: number;
  flags: Flags;
  log: LogEntry[];
  nextId: number;
  marker: Marker | null;
}

const AMBIENT = [
  "Canary checks passed",
  "Cache hit rate at 96%",
  "Certificate renewed for the edge",
  "Nightly backup verified",
  "Autoscaler removed 2 idle nodes",
  "Synthetic checks green in all regions",
];

const DEPLOYS = ["search", "auth", "gateway", "edge"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (x: number) => x * x * (3 - 2 * x);
const perTick = (ratePerSecond: number) => 1 - Math.pow(1 - Math.min(0.999, ratePerSecond), DT);
const approach = (v: number, target: number, k: number) => {
  const next = v + (target - v) * k;
  return Math.abs(next - target) < 1e-4 ? target : next;
};
const toward = (v: number, target: number, step: number) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
const ticks = (seconds: number) => Math.round(seconds / DT);
const pct = (v: number) => `${Math.round(v * 100)}%`;
// Same as the kit's fmtInt, kept local because simulation modules import only types from the kit.
const fmtN = (n: number) => Math.round(n).toLocaleString("en-US");

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const since = (s: OpsState, tick: number) => (s.tick - tick) * DT;

function noise(seed: number, tick: number): () => number {
  return rng((seed * 100003 + tick * 7919 + 17) >>> 0);
}

function envelope(tick: number, start: number, end: number, rise: number, fall: number): number {
  const a = (tick - start) * DT;
  if (a <= 0) return 0;
  const up = ease(clamp(a / rise, 0, 1));
  const b = (tick - end) * DT;
  return b <= 0 ? up : up * (1 - ease(clamp(b / fall, 0, 1)));
}

const STAGES = [
  { at: 0, frac: 0.1 },
  { at: 10, frac: 0.25 },
  { at: 20, frac: 0.5 },
  { at: 32, frac: 1 },
];

function stageOf(age: number): number {
  let i = 0;
  STAGES.forEach((st, k) => {
    if (age >= st.at) i = k;
  });
  return i;
}

interface LatencyInput {
  appMult: number;
  dbMult: number;
  cache: number;
  rho: number;
  cross: number;
}

function latencies(k: LatencyInput): Record<ServiceId, number> {
  const cache = k.cache;
  const database = 18 * k.dbMult;
  const auth = 14 * k.appMult + cache + 0.3 * database;
  const search = 45 * k.appMult + 1.5 * cache;
  const workers = 60 + 1.5 * database;
  const checkout = (55 + 30 * k.rho) * k.appMult + 1.3 * database + 4;
  const gateway = 20 * k.appMult + auth + 0.5 * checkout + 0.45 * search;
  const edge = 12 + gateway + 70 * k.cross;
  return { edge, gateway, search, auth, checkout, cache, database, workers };
}

const BASELINE = latencies({ appMult: 1, dbMult: 1, cache: 3, rho: 0, cross: 0 });

export function baselineOf(id: ServiceId): number {
  return BASELINE[id];
}

function serviceTone(ratio: number, err: number): Tone {
  if (ratio >= 4 || err >= 0.05) return "bad";
  if (ratio >= 1.8 || err >= 0.01) return "warn";
  return "ok";
}

function serviceStatus(tone: Tone, ratio: number, err: number): string {
  if (tone === "bad") return err >= 0.05 ? "Failing" : "Very slow";
  if (tone === "warn") return err >= 0.01 ? "Errors" : "Slow";
  return "Healthy";
}

export function statusOfHealth(h: number): string {
  if (h < DOWN_BELOW) return "Down";
  if (h < DEGRADED_BELOW) return "Degraded";
  return "Healthy";
}

export function showsLabel(time: number, narrow: boolean): boolean {
  return time % (narrow ? 30_000 : 15_000) === 0;
}

function sampleLabel(time: number): string {
  const base = timeLabel(new Date(time));
  return time % 1000 === 0 ? base : `${base}.${Math.floor((time % 1000) / 100)}`;
}

/** Error budget left at the start of each day of the window, before today. Two older incidents show as steps. */
export function budgetPath(): number[] {
  return Array.from({ length: TODAY }, (_, d) => 100 - 1.2 * d - (d >= 6 ? 9 : 0) - (d >= 13 ? 6 : 0));
}

const SPENT_BEFORE = 1 - budgetPath()[TODAY - 1] / 100;

export function budgetLeft(s: OpsState): number {
  return 100 * (1 - SPENT_BEFORE - s.slo.spent / MONTH_BUDGET);
}

export function budgetShare(failed: number): number {
  return (100 * failed) / MONTH_BUDGET;
}

export const fastBurn = (s: OpsState) => s.slo.fastSum / FAST_WINDOW;
export const slowBurn = (s: OpsState) => s.slo.slowSum / SLOW_WINDOW;

/** Hours until the monthly budget is gone at the 1 h burn rate. */
export function exhaustHours(s: OpsState): number {
  const burn = slowBurn(s);
  if (burn <= 0.05) return Infinity;
  return ((budgetLeft(s) / 100) * MONTH_DAYS * 24) / burn;
}

function emptySlo(seed: number): Slo {
  const r = rng(seed * 13 + 7);
  const fast = Array.from({ length: FAST_WINDOW }, () => 0.35 + r() * 0.25);
  const slow = Array.from({ length: SLOW_WINDOW }, (_, i) => 0.35 + r() * 0.25 + (i > 120 && i < 132 ? 3.5 : 0));
  return {
    fast,
    fastSum: fast.reduce((a, b) => a + b, 0),
    slow,
    slowSum: slow.reduce((a, b) => a + b, 0),
    acc: 0,
    accN: 0,
    slowAcc: 0,
    slowN: 0,
    spent: 0,
    now: 0.45,
  };
}

type Event = [Level, string];

interface Step {
  events: Event[];
  marker: Marker | null;
}

function emptyMetrics(): Metrics {
  return {
    demand: BASE_RPS,
    goodput: BASE_RPS,
    p95: BASELINE.edge,
    errRatio: 0,
    e5xx: 0,
    timeouts: 0,
    rejected: 0,
    burn: 0,
    services: SERVICES.map((sv) => ({ p95: BASELINE[sv.id], err: 0, ratio: 1, tone: "ok", status: "Healthy" })),
    regions: REGIONS.map((r) => ({ load: 0, util: 0.5, cpu: 50, health: 97, share: r.share })),
    appUtil: 0.5,
    demandUtil: 0.5,
    dbUtil: DB_REF,
    cpu: 48,
    memory: 56,
    queue: QUEUE_FLOOR,
    cost: BASE_COST,
    cross: 0,
  };
}

export function createOps(seed: number, now: number): OpsState {
  const last = Math.floor(now / TICK_MS) * TICK_MS;
  const first = last - WINDOW * TICK_MS;
  const r = rng(seed * 7 + 3);
  let s: OpsState = {
    seed,
    tick: 0,
    samples: [{ time: first, label: sampleLabel(first), rps: BASE_RPS, p95: Math.round(BASELINE.edge), e5xx: 2, timeouts: 0, rejected: 0, marker: null }],
    m: emptyMetrics(),
    routing: REGIONS.map((x) => x.share),
    drained: REGIONS.map(() => false),
    fault: REGIONS.map(() => 0),
    outage: null,
    surge: null,
    reindex: null,
    rollout: null,
    release: "v4.18.3",
    scaled: false,
    warm: 0,
    shedding: false,
    shed: 0,
    paused: false,
    batchLoad: 0,
    backlog: 0,
    leak: 0,
    dbMult: 1,
    heat: SERVICES.map(() => Array.from({ length: HEAT_COLS - 1 }, () => 0.95 + r() * 0.1)),
    heatAcc: SERVICES.map(() => 0),
    slo: emptySlo(seed),
    incident: null,
    last: null,
    incidents: 0,
    lastRegion: -1,
    ambient: 2,
    flags: { backlog: false, hot: false, dbHot: false, shedding: false, moved: REGIONS.map(() => false) },
    log: [
      { id: 2, time: timeLabel(new Date(first - 95_000)), level: "info", text: "Deploy checkout v4.18.3 finished" },
      { id: 1, time: timeLabel(new Date(first - 260_000)), level: "info", text: "Autoscaler added 2 nodes" },
      { id: 0, time: timeLabel(new Date(first - 640_000)), level: "ok", text: "On-call handover to the night shift" },
    ],
    nextId: 3,
    marker: null,
  };
  for (let i = 1; i < WINDOW; i++) s = stepOps(s, first + i * TICK_MS);
  return { ...s, log: [{ id: s.nextId, time: timeLabel(new Date(last)), level: "ok", text: "All regions healthy" }, ...s.log], nextId: s.nextId + 1 };
}

function entry(s: OpsState, now: number, level: Level, text: string): LogEntry {
  return { id: s.nextId, time: timeLabel(new Date(now)), level, text };
}

/** Records an operator action: a log line, a timeline marker and the first-action time of the incident. */
function acted(s: OpsState, now: number, level: Level, text: string, marker: Marker): OpsState {
  const incident = s.incident && s.incident.acted === null ? { ...s.incident, acted: s.tick } : s.incident;
  return { ...s, incident, log: [entry(s, now, level, text), ...s.log].slice(0, LOG_SIZE), nextId: s.nextId + 1, marker };
}

export function inject(s: OpsState, id: ScenarioId, now: number): OpsState {
  if (s.incident) return s;
  const r = rng((s.seed * 31 + s.incidents * 977 + 5) >>> 0);
  let next: OpsState = { ...s, incidents: s.incidents + 1 };
  let title = SCENARIOS.find((x) => x.id === id)?.name ?? "Incident";
  let text = "";
  if (id === "outage") {
    const options = REGIONS.map((_, i) => i).filter((i) => i !== s.lastRegion && !s.drained[i]);
    const region = s.lastRegion < 0 && !s.drained[0] ? 0 : options.length ? options[Math.floor(r() * options.length)] : 0;
    next = { ...next, outage: { region, heal: s.tick + ticks(OUTAGE_S) }, lastRegion: region };
    title = `${REGIONS[region].id} outage`;
    text = `Packet loss rising in ${REGIONS[region].id}`;
  } else if (id === "database") {
    next = { ...next, reindex: { left: REINDEX_S, throttled: false } };
    text = "Batch job ledger-reindex started on the primary";
  } else if (id === "deploy") {
    const version = "v4.19.0";
    next = { ...next, rollout: { version, start: s.tick, frac: 0, stage: 0, back: false } };
    title = `Bad deploy of checkout ${version}`;
    text = `Deploy checkout ${version} started, canary at 10%`;
  } else {
    next = { ...next, surge: { start: s.tick, end: s.tick + ticks(SURGE_S) } };
    text = "Flash sale email sent to 2.4M customers";
  }
  const incident: Incident = {
    id: s.incidents + 1,
    scenario: id,
    title,
    start: s.tick,
    startTime: now,
    detected: null,
    acted: null,
    mitigated: null,
    resolved: null,
    failed: 0,
    peakErr: 0,
    peakP95: 0,
    calm: 0,
    seen: [],
  };
  const marker: Marker = id === "deploy" ? { text: "Deploy", tone: "info" } : { text: SCENARIOS.find((x) => x.id === id)?.name ?? "Incident", tone: "warn" };
  return { ...next, incident, last: null, marker, log: [entry(s, now, "info", text), ...s.log].slice(0, LOG_SIZE), nextId: s.nextId + 1 };
}

/** Moves a region's traffic away (or back). At least two regions always keep serving. */
export function drainRegion(s: OpsState, i: number, now: number): OpsState {
  const id = REGIONS[i].id;
  if (s.drained[i]) {
    const drained = s.drained.map((d, k) => (k === i ? false : d));
    return acted({ ...s, drained }, now, "info", `Restoring traffic to ${id}`, { text: `Restore ${id}`, tone: "info" });
  }
  if (!canDrain(s, i)) return s;
  const drained = s.drained.map((d, k) => (k === i ? true : d));
  return acted({ ...s, drained }, now, "info", `Draining ${id}, DNS moves its traffic in about 10 s`, { text: `Drain ${id}`, tone: "info" });
}

export function canDrain(s: OpsState, i: number): boolean {
  return s.drained[i] || s.drained.filter((d) => !d).length > 2;
}

export function rollBack(s: OpsState, now: number): OpsState {
  if (!s.rollout || s.rollout.back) return s;
  return acted({ ...s, rollout: { ...s.rollout, back: true } }, now, "info", `Rolling back checkout to ${s.release}`, { text: "Rollback", tone: "info" });
}

export function toggleScale(s: OpsState, now: number): OpsState {
  if (s.scaled) return acted({ ...s, scaled: false }, now, "info", `Scaling in, ${SCALE_NODES} nodes draining`, { text: "Scale in", tone: "info" });
  return acted({ ...s, scaled: true }, now, "info", `Scale out requested, ${SCALE_NODES} nodes booting`, { text: "Scale out", tone: "info" });
}

export function toggleShed(s: OpsState, now: number): OpsState {
  if (s.shedding) return acted({ ...s, shedding: false }, now, "info", "Load shedding switched off", { text: "Shedding off", tone: "info" });
  return acted({ ...s, shedding: true }, now, "warn", "Load shedding armed at 85% of capacity", { text: "Shed load", tone: "warn" });
}

export function togglePause(s: OpsState, now: number): OpsState {
  if (s.paused) {
    const reindex = s.reindex ? { ...s.reindex, throttled: true } : null;
    const text = reindex ? "Batch jobs resumed, reindex throttled to half speed" : "Batch jobs resumed";
    return acted({ ...s, paused: false, reindex }, now, "info", text, { text: "Resume jobs", tone: "info" });
  }
  return acted({ ...s, paused: true }, now, "warn", "Batch jobs paused, the job queue will grow", { text: "Pause jobs", tone: "warn" });
}

function causeCleared(s: OpsState, scenario: ScenarioId): boolean {
  if (scenario === "outage") return s.outage === null;
  if (scenario === "database") return (s.reindex === null || s.reindex.throttled) && s.batchLoad < 0.4 && s.m.dbUtil < 0.85;
  if (scenario === "deploy") return s.rollout === null;
  return s.surge === null;
}

export function stepOps(s: OpsState, now: number): OpsState {
  const tick = s.tick + 1;
  const sec = tick * DT;
  const r = noise(s.seed, tick);
  const prevTime = s.samples[s.samples.length - 1].time;
  const time = Math.max(prevTime + TICK_MS, Math.round(now / TICK_MS) * TICK_MS);
  const st: Step = { events: [], marker: s.marker };
  const say = (level: Level, text: string) => st.events.push([level, text]);
  const mark = (text: string, tone: Tone) => {
    if (!st.marker) st.marker = { text, tone };
  };

  // Failure drivers.
  let outage = s.outage;
  const fault = REGIONS.map((_, i) => {
    const target = outage && outage.region === i && tick < outage.heal ? 1 : 0;
    return approach(s.fault[i], target, target > s.fault[i] ? perTick(0.45) : perTick(0.2));
  });
  if (outage && tick >= outage.heal && fault[outage.region] < 0.02) {
    say("ok", `${REGIONS[outage.region].id} network restored`);
    mark(`${REGIONS[outage.region].id} back`, "ok");
    outage = null;
  }

  let surge = s.surge;
  const surgeK = surge ? envelope(tick, surge.start, surge.end, 15, 20) : 0;
  if (surge && tick > surge.end + ticks(20)) {
    say("ok", "Demand back to normal");
    surge = null;
  }
  const surgeFactor = 1 + 1.1 * surgeK;

  let reindex = s.reindex;
  const batchTarget = reindex && !s.paused ? (reindex.throttled ? BATCH_LOAD / 2 : BATCH_LOAD) : 0;
  const batchLoad = approach(s.batchLoad, batchTarget, batchTarget > s.batchLoad ? perTick(0.25) : perTick(0.9));
  if (reindex && !s.paused) {
    const left = reindex.left - DT * (reindex.throttled ? 0.5 : 1);
    if (left <= 0) {
      say("ok", "Reindex job finished");
      reindex = null;
    } else reindex = { ...reindex, left };
  }

  let rollout = s.rollout;
  if (rollout) {
    const age = (tick - rollout.start) * DT;
    if (!rollout.back && age >= AUTO_ROLLBACK_S) {
      rollout = { ...rollout, back: true };
      say("warn", "Canary analysis failed, pipeline rolling back");
      mark("Auto rollback", "warn");
    }
    const stage = stageOf(age);
    if (!rollout.back && stage > rollout.stage) {
      const p = STAGES[stage].frac * 100;
      say("info", p >= 100 ? `checkout ${rollout.version} rolled out to all pods` : `checkout ${rollout.version} canary at ${p}%`);
      mark(`${p}%`, "info");
    }
    const target = rollout.back ? 0 : STAGES[stage].frac;
    const frac = toward(rollout.frac, target, rollout.back ? DT / ROLLBACK_S : DT * 0.1);
    if (rollout.back && frac <= 0) {
      say("ok", `Rollback done, checkout ${s.release} serving`);
      mark("Rolled back", "ok");
      rollout = null;
    } else rollout = { ...rollout, frac, stage: Math.max(stage, rollout.stage) };
  }
  const rho = rollout?.frac ?? 0;

  // Remediation state.
  const warm = s.scaled ? Math.min(1, s.warm + DT / SCALE_WARM_S) : Math.max(0, s.warm - DT / 5);
  if (s.scaled && s.warm < 1 && warm >= 1) say("ok", "New nodes in service, capacity up 60%");
  if (!s.scaled && s.warm > 0 && warm <= 0) say("info", "Scale-in finished");

  const servingCap = REGIONS.reduce((a, reg, i) => a + (s.drained[i] ? 0 : reg.cap), 0);
  const moved = REGIONS.reduce((a, reg, i) => a + (s.drained[i] ? reg.share : 0), 0);
  const routing = REGIONS.map((reg, i) => {
    const target = s.drained[i] ? 0 : reg.share + (moved * reg.cap) / servingCap;
    return approach(s.routing[i], target, perTick(0.25));
  });
  const cross = REGIONS.reduce((a, reg, i) => a + Math.max(0, routing[i] - reg.share), 0);

  // Demand and admission.
  const wave = Math.sin(sec / 23) + 0.4 * Math.sin(sec / 7);
  const demand = BASE_RPS * (1 + 0.05 * wave + (r() - 0.5) * 0.03) * surgeFactor;
  const capacity = REGIONS.map((reg) => reg.cap * (1 + SCALE_GAIN * warm));
  const appCap = REGIONS.reduce((a, _, i) => a + (s.drained[i] ? 0 : capacity[i] * (1 - fault[i])), 0);
  const shedTarget = s.shedding ? clamp(1 - (SHED_CEILING * appCap) / demand, 0, 0.25) : 0;
  const shed = approach(s.shed, shedTarget, perTick(0.9));
  const rejected = demand * shed;
  const admitted = demand - rejected;

  // Regions.
  let served = 0;
  let multSum = 0;
  let errSum = 0;
  let overflow = 0;
  let regionFail = 0;
  const utils = REGIONS.map((_, i) => (admitted * routing[i]) / capacity[i]);
  REGIONS.forEach((_, i) => {
    const w = routing[i];
    const ok = w * (1 - fault[i]);
    const u = utils[i];
    regionFail += w * fault[i] * 0.97;
    multSum += ok * ((1 - U0) / (1 - Math.min(u, 0.96)));
    errSum += ok * clamp((u - 0.88) * 0.8, 0, 0.12);
    overflow += ok * (u > 1 ? 1 - 1 / u : 0);
    served += ok;
  });
  const appMult = served > 0 ? multSum / served : 1;
  const appErr = served > 0 ? errSum / served : 0;
  const liveCap = REGIONS.reduce((a, _, i) => a + (routing[i] > 0.005 ? capacity[i] * (1 - fault[i]) : 0), 0);
  const appUtil = liveCap > 0 ? (admitted * (1 - regionFail)) / liveCap : 1;
  const demandUtil = liveCap > 0 ? (demand * (1 - regionFail)) / liveCap : 1;

  // Jobs and database.
  const load = admitted / BASE_RPS;
  const arrive = JOB_RATE * load * (1 - regionFail);
  const workerCap = s.paused ? 0 : (WORKER_CAP * (1 + SCALE_GAIN * warm)) / Math.sqrt(s.dbMult);
  const processed = Math.min(workerCap, arrive + s.backlog / DT);
  const backlog = Math.max(0, s.backlog + (arrive - processed) * DT);
  const dbUtil = DB_BASE * load * (1 - regionFail) * (1 + 0.1 * warm) + DB_WORKERS * (processed / JOB_RATE) + batchLoad + (r() - 0.5) * 0.015;
  const dbMult = (1 - DB_REF) / (1 - Math.min(dbUtil, 0.985));
  const dbErr = clamp((dbUtil - 0.95) * 1.4, 0, 0.35) + (dbUtil > 1 ? 1 - 1 / dbUtil : 0);

  // Services.
  const lat = latencies({ appMult, dbMult, cache: 3 * (1 + 0.15 * (surgeFactor - 1)), rho, cross });
  const cacheErr = 0.0001;
  const authErr = 0.0001 + 0.5 * cacheErr + 0.27 * dbErr;
  const searchErr = 0.0001 + 0.4 * cacheErr;
  const checkoutTimeout = clamp((lat.checkout - 900) / 4000, 0, 0.25);
  const checkoutErr = 1 - (1 - 0.0002 - 0.2 * rho) * (1 - 0.9 * dbErr) * (1 - checkoutTimeout);
  const workersErr = s.paused ? 0 : 0.001 + 0.8 * dbErr;
  const gatewayErr = 1 - (1 - 0.0001 - appErr) * (1 - 0.9 * authErr) * (1 - 0.5 * checkoutErr) * (1 - 0.45 * searchErr);
  const latTimeout = clamp((lat.edge - 700) / 5000, 0, 0.2);
  const timeoutFrac = clamp(regionFail + (1 - regionFail) * (overflow + latTimeout), 0, 1);
  const timeouts = admitted * timeoutFrac;
  const e5xx = admitted * (1 - timeoutFrac) * gatewayErr;
  const failed = rejected + timeouts + e5xx;
  const errRatio = failed / demand;
  const base = lat.edge * (1 + (r() - 0.5) * 0.08);
  const p95 = Math.min(TIMEOUT_MS, timeoutFrac >= 0.05 ? TIMEOUT_MS : base + (TIMEOUT_MS - base) * (timeoutFrac / 0.05) ** 2);

  const errs: Record<ServiceId, number> = {
    edge: errRatio,
    gateway: gatewayErr,
    search: searchErr,
    auth: authErr,
    checkout: checkoutErr,
    cache: cacheErr,
    database: dbErr,
    workers: workersErr,
  };
  const services: ServiceStat[] = SERVICES.map((sv) => {
    const p = (sv.id === "edge" ? p95 : lat[sv.id]) * (1 + (r() - 0.5) * 0.05);
    const ratio = p / BASELINE[sv.id];
    const err = errs[sv.id];
    let tone = serviceTone(ratio, err);
    let status = serviceStatus(tone, ratio, err);
    if (sv.id === "database" && dbUtil > 0.95) status = "Saturated";
    if (sv.id === "workers" && s.paused) {
      tone = "info";
      status = "Paused";
    }
    return { p95: p, err, ratio, tone, status };
  });

  const regions: RegionStat[] = REGIONS.map((_, i) => {
    const u = utils[i];
    const strain = u > 0.85 ? Math.min(50, (u - 0.85) * 120) : 0;
    const health = Math.round(clamp(97.5 + (r() - 0.5) * 2 - 92 * fault[i] - strain, 2, 99));
    const cpu = Math.round(clamp(u * 95 + 3 + (r() - 0.5) * 3, 2, 99));
    return { load: admitted * routing[i], util: u, cpu, health, share: routing[i] };
  });
  const cpu = Math.round(clamp(appUtil * 95 + 3 + (r() - 0.5) * 3, 2, 99));

  const leakTarget = rho * 34;
  const leak = leakTarget > s.leak ? approach(s.leak, leakTarget, perTick(0.05)) : leakTarget;
  const memory = Math.round(clamp(56 + leak + 5 * surgeK + (r() - 0.5) * 1.5, 5, 99));
  const queue = Math.round(Math.max(0, QUEUE_FLOOR + backlog + 120 * Math.sin(sec / 11) + (r() - 0.5) * 60));
  const cost = BASE_COST + (s.scaled || warm > 0 ? SCALE_COST : 0) + EGRESS_COST * 100 * cross;

  // SLO windows.
  const burn = errRatio / ALLOWED;
  let slo: Slo = { ...s.slo, acc: s.slo.acc + burn, accN: s.slo.accN + 1, slowAcc: s.slo.slowAcc + burn, slowN: s.slo.slowN + 1 };
  slo.spent += failed * DT;
  slo.now = approach(slo.now, burn, perTick(0.25));
  if (slo.accN * DT >= 1) {
    const v = slo.acc / slo.accN;
    slo = { ...slo, fast: [...slo.fast.slice(1), v], fastSum: slo.fastSum - slo.fast[0] + v, acc: 0, accN: 0 };
  }
  if (slo.slowN >= SLOW_BUCKET) {
    const v = slo.slowAcc / slo.slowN;
    slo = { ...slo, slow: [...slo.slow.slice(1), v], slowSum: slo.slowSum - slo.slow[0] + v, slowAcc: 0, slowN: 0 };
  }
  const burn5 = slo.fastSum / FAST_WINDOW;

  // Latency heat by service.
  let heat = s.heat;
  let heatAcc = s.heatAcc.map((v, i) => Math.max(v, services[i].ratio));
  if (tick % HEAT_TICKS === 0) {
    heat = heat.map((row, i) => [...row.slice(1), heatAcc[i]]);
    heatAcc = SERVICES.map(() => 0);
  }

  const m: Metrics = {
    demand,
    goodput: demand - failed,
    p95,
    errRatio,
    e5xx,
    timeouts,
    rejected,
    burn,
    services,
    regions,
    appUtil,
    demandUtil,
    dbUtil,
    cpu,
    memory,
    queue,
    cost,
    cross,
  };

  // Threshold messages.
  const flags: Flags = { ...s.flags, moved: [...s.flags.moved] };
  if (queue > QUEUE_WARN && !flags.backlog) {
    flags.backlog = true;
    say("warn", `Job queue over ${fmtN(QUEUE_WARN)}`);
  } else if (queue < 1500 && flags.backlog) {
    flags.backlog = false;
    say("ok", "Job queue drained");
  }
  if (cpu >= 85 && !flags.hot) {
    flags.hot = true;
    say("warn", "Fleet CPU above 85%");
  } else if (cpu < 65 && flags.hot) {
    flags.hot = false;
    say("info", "Fleet CPU back under 65%");
  }
  if (dbUtil >= 0.92 && !flags.dbHot) {
    flags.dbHot = true;
    say("warn", "Database at 92% of capacity");
  } else if (dbUtil < 0.75 && flags.dbHot) {
    flags.dbHot = false;
    say("ok", "Database load back to normal");
  }
  if (shed > 0.03 && !flags.shedding) {
    flags.shedding = true;
    say("warn", `Shedding ${pct(shedTarget)} of requests at the edge`);
  } else if (shed < 0.005 && flags.shedding) {
    flags.shedding = false;
    say("info", "Shedding stopped, capacity is enough");
  }
  REGIONS.forEach((reg, i) => {
    if (s.drained[i] && routing[i] < 0.01 && !flags.moved[i]) {
      flags.moved[i] = true;
      say("ok", `Traffic moved off ${reg.id}`);
    } else if (!s.drained[i] && flags.moved[i] && routing[i] > reg.share * 0.9) {
      flags.moved[i] = false;
      say("ok", `${reg.id} serving traffic again`);
    }
  });

  // Incident lifecycle.
  let incident = s.incident;
  let last = s.last;
  if (incident) {
    const seen = new Set(incident.seen);
    const once = (key: string, when: boolean, level: Level, text: string, m?: Marker) => {
      if (when && !seen.has(key)) {
        seen.add(key);
        say(level, text);
        if (m) mark(m.text, m.tone);
      }
    };
    if (s.outage) {
      const reg = REGIONS[s.outage.region];
      once("o-fail", fault[s.outage.region] > 0.3, "warn", `${reg.id} health checks failing`);
      once("o-down", fault[s.outage.region] > 0.9, "critical", `${reg.id} unreachable, ${pct(routing[s.outage.region])} of requests timing out`);
    }
    if (incident.scenario === "database") {
      once("db-pool", dbUtil > 1, "critical", "Connection pool exhausted on the primary");
      once("db-slow", lat.checkout > 500, "warn", "checkout p95 over 500 ms");
    }
    if (incident.scenario === "deploy") once("d-err", checkoutErr > 0.05, "warn", "checkout 5xx rate above 5%");
    if (incident.scenario === "surge") {
      once("s-15", surgeFactor >= 1.5, "warn", "Demand at 1.5× normal");
      once("s-2", surgeFactor >= 2, "critical", "Demand at 2× normal");
    }
    let detected = incident.detected;
    if (detected === null && burn5 >= PAGE_BURN) {
      detected = tick;
      say("critical", `Paged on-call, burn rate ${burn5.toFixed(1)}× over 5 min`);
      mark("Paged", "bad");
    }
    const calm = slo.now < 2 && p95 < P95_TARGET ? incident.calm + 1 : 0;
    const peakErr = Math.max(incident.peakErr, errRatio);
    let mitigated = incident.mitigated;
    if (mitigated === null && peakErr >= 0.005 && calm >= 20) {
      mitigated = tick - 20;
      say("ok", "Customer impact over, watching for regressions");
      mark("Mitigated", "ok");
    } else if (mitigated !== null && slo.now >= PAGE_BURN) {
      mitigated = null;
      say("warn", "Impact is back");
    }
    incident = {
      ...incident,
      detected,
      mitigated,
      calm,
      peakErr,
      peakP95: Math.max(incident.peakP95, p95),
      failed: incident.failed + failed * DT,
      seen: [...seen],
    };
    const probe = { ...s, outage, surge, reindex, rollout, batchLoad, m };
    if (mitigated !== null && calm >= 40 && causeCleared(probe, incident.scenario)) {
      const total = (tick - incident.start) * DT;
      say("ok", `Incident resolved, ${clock(total)} from start`);
      mark("Resolved", "ok");
      last = { ...incident, resolved: tick };
      incident = null;
    }
  } else {
    const every = ticks(15);
    if (tick % every === 0) {
      const n = s.ambient + 1;
      if (n % 4 === 0) {
        const svc = DEPLOYS[(n / 4) % DEPLOYS.length];
        say("info", `Deploy ${svc} v${2 + (n % 3)}.${7 + (n % 5)}.${n % 10} finished`);
        mark(`Deploy ${svc}`, "info");
      } else say("info", AMBIENT[n % AMBIENT.length]);
    }
  }

  const fresh = st.events.map(([level, text], i) => ({ id: s.nextId + i, time: timeLabel(new Date(time)), level, text })).reverse();
  const sample: Sample = {
    time,
    label: sampleLabel(time),
    rps: Math.round(demand - failed),
    p95: Math.round(p95),
    e5xx: Math.round(e5xx),
    timeouts: Math.round(timeouts),
    rejected: Math.round(rejected),
    marker: st.marker,
  };

  return {
    ...s,
    tick,
    samples: [...s.samples.slice(1 - WINDOW), sample],
    m,
    routing,
    fault,
    outage,
    surge,
    reindex,
    rollout,
    warm,
    shed,
    batchLoad,
    backlog,
    leak,
    dbMult,
    heat,
    heatAcc,
    slo,
    incident,
    last,
    ambient: !s.incident && tick % ticks(15) === 0 ? s.ambient + 1 : s.ambient,
    flags,
    log: [...fresh, ...s.log].slice(0, LOG_SIZE),
    nextId: s.nextId + st.events.length,
    marker: null,
  };
}

export interface Advice {
  origin: string;
  tone: Tone;
  action: ActionId | null;
  region: number;
  text: string;
}

/** Reads the signals an on-call engineer would see and suggests the next step. */
export function diagnose(s: OpsState): Advice {
  const m = s.m;
  const svc = (id: ServiceId) => m.services[SERVICES.findIndex((x) => x.id === id)];
  const down = REGIONS.findIndex((_, i) => s.fault[i] > 0.5 && !s.drained[i]);
  if (down >= 0) {
    const id = REGIONS[down].id;
    return { origin: `${id} region`, tone: "bad", action: "drain", region: down, text: `Drain ${id} so its traffic moves to the other regions` };
  }
  if (s.rollout && !s.rollout.back && svc("checkout").err > 0.02) {
    return { origin: `checkout ${s.rollout.version}`, tone: "bad", action: "rollback", region: -1, text: `Errors started with the ${s.rollout.version} rollout, roll it back` };
  }
  if (m.dbUtil > 0.92 && s.batchLoad > 0.1 && !s.paused) {
    return { origin: "Database", tone: "bad", action: "pause", region: -1, text: "A batch job is saturating the primary, pause batch jobs" };
  }
  if (m.demandUtil > 0.85 && !s.scaled) {
    return { origin: "App capacity", tone: m.demandUtil > 0.95 ? "bad" : "warn", action: "scale", region: -1, text: "Demand is near the fleet's limit, scale out" };
  }
  if (m.demandUtil > 0.85 && s.warm < 1 && !s.shedding) {
    return { origin: "App capacity", tone: "warn", action: "shed", region: -1, text: "New nodes are still booting, shed load until they are ready" };
  }
  if (m.dbUtil > 0.92 && !s.paused) {
    return { origin: "Database", tone: "warn", action: "pause", region: -1, text: "The primary is near its limit, pausing batch jobs frees headroom" };
  }
  if (s.paused && m.queue > QUEUE_WARN && m.dbUtil < 0.8) {
    return { origin: "Job queue", tone: "warn", action: "pause", region: -1, text: "The database has room again, resume batch jobs to drain the queue" };
  }
  const healed = REGIONS.findIndex((_, i) => s.drained[i] && s.fault[i] < 0.05);
  if (healed >= 0 && !s.incident) {
    const id = REGIONS[healed].id;
    return { origin: "None", tone: "info", action: "drain", region: healed, text: `${id} is healthy again, restore its traffic` };
  }
  if (s.scaled && m.demandUtil < 0.45 && !s.incident) {
    return { origin: "None", tone: "info", action: "scale", region: -1, text: `Load is low, scale in to save $${SCALE_COST}/h` };
  }
  const inc = s.incident;
  if (!inc) return { origin: "None", tone: "ok", action: null, region: -1, text: "No action needed" };
  const wait = (origin: string, text: string): Advice => ({ origin, tone: "info", action: null, region: -1, text });
  const moving = REGIONS.findIndex((_, i) => s.drained[i] && s.routing[i] > 0.01);
  if (moving >= 0) return wait(`${REGIONS[moving].id} region`, `DNS is still moving traffic off ${REGIONS[moving].id}`);
  if (s.rollout?.back) return wait(`checkout ${s.rollout.version}`, `Rollback running, ${pct(s.rollout.frac)} of pods left on ${s.rollout.version}`);
  if (s.scaled && s.warm < 1) return wait("App capacity", `New nodes booting, ready in ${Math.ceil((1 - s.warm) * SCALE_WARM_S)} s`);
  if (inc.mitigated !== null) {
    if (inc.scenario === "outage") return wait(`${REGIONS[s.lastRegion].id} region`, `${REGIONS[s.lastRegion].id} is still down, keep it drained`);
    if (inc.scenario === "database") return wait("Database", s.paused ? "The reindex is paused, resume it when the queue needs draining" : "The reindex is running at half speed");
    if (inc.scenario === "surge") return wait("Demand", "Demand is still high, keep the extra capacity");
    return wait("Unknown", "Impact is over, confirming the fix");
  }
  if (inc.peakErr >= 0.005 && s.m.errRatio < 0.002 && s.m.p95 < P95_TARGET) return wait("Unknown", "Errors are back to normal, confirming the fix");
  return { origin: "Unknown", tone: "warn", action: null, region: -1, text: "Watching the signals, no clear lever yet" };
}

export type Severity = 1 | 2 | 3;

/** Severity from the worst moment of the incident, so it never drops while the incident is open. */
export function severityOf(incident: Incident): Severity {
  if (incident.peakErr >= 0.1 || incident.seen.includes("o-down")) return 1;
  if (incident.peakErr >= 0.02) return 2;
  return 3;
}

export interface Headline {
  tone: Tone;
  title: string;
  detail: string;
}

export function headline(s: OpsState): Headline {
  const inc = s.incident;
  const errPct = (s.m.errRatio * 100).toFixed(1);
  if (inc) {
    if (inc.mitigated !== null) return { tone: "warn", title: `${inc.title}, mitigated`, detail: "Impact over, waiting for the root cause to clear" };
    if (inc.detected !== null) return { tone: "bad", title: inc.title, detail: `On-call paged, ${errPct}% of requests failing` };
    if (inc.peakErr >= 0.005 && s.m.errRatio < 0.002 && s.m.p95 < P95_TARGET) return { tone: "warn", title: inc.title, detail: "Errors back to normal, confirming the fix" };
    return { tone: s.m.errRatio > 0.01 ? "bad" : "warn", title: inc.title, detail: `Errors at ${errPct}%, the page has not fired yet` };
  }
  if (s.slo.now >= PAGE_BURN) return { tone: "bad", title: "Customer impact", detail: `${errPct}% of requests failing after recent changes` };
  const drained = REGIONS.filter((_, i) => s.drained[i]);
  if (drained.length === 1) return { tone: "warn", title: "Running without a region", detail: `${drained[0].id} drained, the other regions carry its traffic` };
  if (drained.length > 1) return { tone: "warn", title: "Running without two regions", detail: "The remaining regions carry all traffic" };
  if (s.last) return { tone: "ok", title: "All systems normal", detail: `Last incident resolved ${clock(since(s, s.last.resolved ?? s.tick))} ago` };
  return { tone: "ok", title: "All systems normal", detail: "Orbit API in four regions" };
}
