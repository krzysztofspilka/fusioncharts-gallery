/**
 * Seeded simulation of a control centre for four New York City subway lines. Pure: no React, no timers.
 *
 * Gate entries follow the real hourly entries at every station on one day. Trains, platforms, power,
 * tunnels and incidents are simulated on top of them.
 *
 * One tick is one second on screen. In normal running a tick is 10 s of metro time; the
 * drill runs at 30 s a tick so the whole incident fits in 90 seconds.
 */
import type { Status } from "@/components/dashboards/kit";
import { rng } from "@/lib/data";
import {
  ASSETS,
  CAPACITY,
  clock,
  demandFactor,
  demandRate,
  depDir,
  entriesSinceMidnight,
  LINES,
  loopPos,
  nextDeparture,
  NOMINAL_V,
  SCENARIO_TUNNEL,
  sectionAfter,
  stationOfStop,
  stationRate,
  STATIONS,
  SUBSTATIONS,
  THROUGH,
  TRAIN_COUNT,
  TRAIN_LINE,
  trainNumber,
  TUNNELS,
  whereAt,
} from "@/components/dashboards/MetroControl.net";
import { clamp } from "@/lib/math";

export const TICK_MS = 1000;
const NORMAL_DT = 10;
const SCENARIO_DT = 30;
export const SCENARIO_TICKS = 90;
const FRAME_CAP = 420;
const BUCKET = 300;
const BUCKET_CAP = 300;
const ALERT_CAP = 40;
const HEADWAY_KEEP = 2 * 3600;
const MIN_SEP = 80;
/** Clock time when the page opens, after an hour of warm-up. */
const START = 8 * 3600 + 5 * 60;
const WARMUP = 360;

/** Platform density levels, people per m². Above SAFE is Critical. */
export const CROWD_WATCH = 1.5;
export const CROWD_SAFE = 2;
/** Tunnel thresholds: Watch, then Critical, which opens emergency mode. */
export const SMOKE_WATCH = 1;
export const SMOKE_ALARM = 2;
export const TEMP_WATCH = 40;
export const TEMP_ALARM = 50;
/** Lateness bands in seconds. */
const LATE = 120;
const VERY_LATE = 300;

export type ToolId = "hold" | "power" | "fans" | "pa" | "eru" | "plan";
export const TOOL_IDS: ToolId[] = ["hold", "power", "fans", "pa", "eru", "plan"];
/** 0 ready, 1 pending, 2 active, 3 restoring. */
type ToolPhase = 0 | 1 | 2 | 3;

interface Tool {
  phase: ToolPhase;
  /** Sim time the current phase began. */
  since: number;
  /** When a pending phase completes. */
  due: number;
}

export type StepId = "detect" | "hold" | "off" | "evacuate" | "on" | "restore";
export const STEP_IDS: StepId[] = ["detect", "hold", "off", "evacuate", "on", "restore"];

interface Span {
  start: number | null;
  end: number | null;
}

export interface Incident {
  id: number;
  kind: "smoke" | "manual";
  tunnel: number;
  line: number;
  openedAt: number;
  closedAt: number | null;
  /** Train stopped in the section, if any. */
  train: number | null;
  onboard: number;
  detrained: number;
  steps: Record<StepId, Span>;
  /** Smoke source burning in the section. */
  fire: boolean;
  /** First train sent through the section after release. Restore ends when it reaches the far side. */
  probe: number | null;
}

export interface Kpi {
  inService: number;
  timetable: number;
  adherence: number;
  late: number;
  pax: number;
  /** Gate entries since midnight. */
  today: number;
  crowd: number;
  assets: number;
  incidents: number;
  subsOn: number;
  powerOff: number;
}

export interface Frame {
  t: number;
  /** Loop position per train in km, NaN when out of service. */
  pos: Float32Array;
  /** Planned loop position per train. */
  plan: Float32Array;
  /** Seconds late per train. */
  late: Float32Array;
  /** 0 moving or dwelling, 1 held, 2 stopped in a section. */
  held: Uint8Array;
  /** Load per train, % of capacity. */
  load: Uint8Array;
  /** Density per station: outbound platform, inbound platform, ticket hall (people per m²). */
  dens: Float32Array;
  temp: Float32Array;
  smoke: Float32Array;
  /** Substation load, MW. */
  sub: Float32Array;
  volt: Float32Array;
  lineMw: Float32Array;
  tools: Uint8Array;
  toolSince: Float64Array;
  armed: number;
  emergency: boolean;
  detrained: number;
  assets: [number, number, number];
  kpi: Kpi;
  status: Status;
}

export interface Bucket {
  /** End of the 5-minute window. */
  t: number;
  entries: number;
  exits: number;
  lineMw: number[];
  running: number[];
  planned: number[];
  kpi: Kpi;
}

interface AlertItem {
  id: number;
  t: number;
  status: Status;
  title: string;
  detail: string;
  /** What a click on the alert selects. */
  target: { kind: "station"; id: number } | { kind: "tunnel"; id: number } | { kind: "line"; id: number } | null;
}

interface Headway {
  t: number;
  /** Actual interval, s. */
  v: number;
}

interface Script {
  k: number;
  train: number;
  stallAt: number;
  emergencyK: number | null;
  evacK: number | null;
  onK: number | null;
  releaseK: number | null;
}

export interface Metro {
  seed: number;
  tick: number;
  t: number;
  dt: number;
  t0: Float64Array;
  p: Float64Array;
  onboard: Float32Array;
  svc: Uint8Array;
  stall: Uint8Array;
  held: Uint8Array;
  /** Extra seconds a train still has to wait at its station: a door fault, a busy platform. */
  extra: Float32Array;
  wait: Float32Array;
  lastDep: Float64Array;
  hallExit: Float32Array;
  entryClosed: Uint8Array;
  sub: Float32Array;
  isolated: Uint8Array;
  temp: Float32Array;
  smoke: Float32Array;
  asset: Uint8Array;
  assetSince: Float64Array;
  tools: Record<ToolId, Tool>;
  armed: number | null;
  incident: Incident | null;
  script: Script | null;
  entriesAcc: number;
  exitsAcc: number;
  /** Gate entries since midnight. */
  today: number;
  bucketFrom: number;
  headways: Headway[][];
  frames: Frame[];
  buckets: Bucket[];
  alerts: AlertItem[];
  active: Record<string, Status>;
  /** When each tunnel first passed its Watch level, for the Detect step. */
  detectStart: Record<number, number>;
  nextId: number;
}

const READY: Tool = { phase: 0, since: 0, due: 0 };
const freshTools = (): Record<ToolId, Tool> => ({ hold: READY, power: READY, fans: READY, pa: READY, eru: READY, plan: READY });
const emptySteps = (): Record<StepId, Span> => ({
  detect: { start: null, end: null },
  hold: { start: null, end: null },
  off: { start: null, end: null },
  evacuate: { start: null, end: null },
  on: { start: null, end: null },
  restore: { start: null, end: null },
});

const N_ST = STATIONS.length;
const N_SUB = SUBSTATIONS.length;
const N_TUN = TUNNELS.length;

/* ---------------------------------------------------------------- creation */

export function createMetro(seed = 11): Metro {
  const r = rng(seed);
  const t = START - WARMUP * NORMAL_DT;
  const t0 = new Float64Array(TRAIN_COUNT);
  const p = new Float64Array(TRAIN_COUNT);
  const onboard = new Float32Array(TRAIN_COUNT);
  for (const line of LINES) {
    for (let j = 0; j < line.trains; j++) {
      const id = line.trainFrom + j;
      t0[id] = j * line.headway - line.cycle * 3;
      const late = r() < 0.2 ? r() * 90 : 0;
      p[id] = t - t0[id] - late;
      const s = loopPos(line, p[id]);
      const frac = s < line.length ? s / line.length : (2 * line.length - s) / line.length;
      const along = s < line.length ? frac : 1 - frac;
      onboard[id] = CAPACITY * (0.12 + 0.45 * Math.sin(Math.PI * clamp(along, 0, 1)) * demandFactor(t));
    }
  }
  const asset = new Uint8Array(ASSETS.length);
  const assetSince = new Float64Array(ASSETS.length);
  for (let i = 0; i < ASSETS.length; i++) {
    const x = r();
    asset[i] = x < 0.025 ? 1 : x < 0.06 ? 2 : 0;
    assetSince[i] = t - r() * 5400;
  }
  const temp = new Float32Array(N_TUN);
  const smoke = new Float32Array(N_TUN);
  for (let i = 0; i < N_TUN; i++) {
    temp[i] = 26 + i * 0.6;
    smoke[i] = 0.14 + r() * 0.08;
  }
  let s: Metro = {
    seed,
    tick: 0,
    t,
    dt: NORMAL_DT,
    t0,
    p,
    onboard,
    svc: new Uint8Array(TRAIN_COUNT).fill(1),
    stall: new Uint8Array(TRAIN_COUNT),
    held: new Uint8Array(TRAIN_COUNT),
    extra: new Float32Array(TRAIN_COUNT),
    wait: new Float32Array(N_ST * 2),
    lastDep: new Float64Array(N_ST * 2).fill(t - 120),
    hallExit: new Float32Array(N_ST),
    entryClosed: new Uint8Array(N_ST),
    sub: new Float32Array(N_SUB).fill(2),
    isolated: new Uint8Array(N_TUN),
    temp,
    smoke,
    asset,
    assetSince,
    tools: freshTools(),
    armed: null,
    incident: null,
    script: null,
    entriesAcc: 0,
    exitsAcc: 0,
    today: entriesSinceMidnight(t),
    bucketFrom: t,
    headways: LINES.map(() => []),
    frames: [],
    buckets: historyBuckets(seed, t),
    alerts: [],
    active: {},
    detectStart: {},
    nextId: 1,
  };
  // An hour of history, with a false alarm in tunnel T5 that the controller handled.
  const t5 = 4;
  for (let i = 0; i < WARMUP; i++) {
    if (i === 88) {
      const d = draft(s);
      pushAlert(d, { status: "watch", title: `Smoke detector fault, tunnel ${TUNNELS[t5].code}`, detail: `${TUNNELS[t5].name}, one head reading high`, target: { kind: "tunnel", id: t5 } });
      s = d;
    }
    if (i === 90) s = applyTool(arm(s, t5), "hold", "script");
    if (i === 118) s = applyTool(s, "hold", "script");
    if (i === 140) {
      s = backToNormal(closeIncident(s, "script"), TUNNELS[t5].line);
      const d = draft(s);
      pushAlert(d, { status: "normal", title: "False alarm confirmed", detail: `Staff walked ${TUNNELS[t5].code}, detector replaced`, target: { kind: "tunnel", id: t5 } });
      s = d;
    }
    s = step(s);
  }
  s = { ...s, alerts: s.alerts.slice(0, 14) };
  return s;
}

/** The 23 hours before the page opened, in 5-minute buckets: real gate entries, simulated everything else. */
function historyBuckets(seed: number, until: number): Bucket[] {
  const r = rng(seed * 31 + 7);
  const out: Bucket[] = [];
  const timetable = LINES.reduce((a, l) => a + l.trains, 0);
  const from = until - 23 * 3600 + BUCKET;
  let today = entriesSinceMidnight(from - BUCKET);
  for (let end = from; end <= until; end += BUCKET) {
    const mid = end - BUCKET / 2;
    const d = demandFactor(mid);
    const open = demandRate(mid) > 0;
    const share = open ? clamp(0.35 + d * 0.75, 0, 1) : 0;
    const planned = LINES.map((l) => Math.round(l.trains * share));
    const running = planned.map((n) => Math.max(0, n - (r() < 0.12 ? 1 : 0)));
    const entries = demandRate(mid) * BUCKET;
    const exits = demandRate(mid - 1500) * BUCKET * (0.94 + r() * 0.12);
    today = Math.floor(end / 86400) !== Math.floor((end - BUCKET) / 86400) ? entries : today + entries;
    const lineMw = LINES.map((l, i) => (open ? SUBSTATIONS.filter((s) => s.line === l.id).length * 0.35 + running[i] * 0.55 * (0.7 + 0.3 * d) : 0.4));
    const inService = running.reduce((a, b) => a + b, 0);
    out.push({
      t: end,
      entries: open ? entries : 0,
      exits: open ? exits : 0,
      lineMw,
      running,
      planned,
      kpi: {
        inService,
        timetable: planned.reduce((a, b) => a + b, 0) || timetable,
        adherence: open ? 93 + r() * 5 : 100,
        late: open ? Math.round(r() * 6) : 0,
        pax: open ? Math.round(demandRate(mid) * THROUGH * 1500 * (0.9 + r() * 0.2)) : 0,
        today,
        crowd: 0,
        assets: 94 + r() * 2.5,
        incidents: 0,
        subsOn: 40,
        powerOff: 0,
      },
    });
  }
  return out;
}

/* ---------------------------------------------------------------- helpers */

function isTrainHeldLine(s: Metro, line: number): boolean {
  return s.tools.hold.phase === 2 && s.armed !== null && TUNNELS[s.armed].line === line;
}

/** A section is closed to trains while its power is off, and while smoke is reported in it. */
function sectionClosed(s: Metro, line: number, a: number): boolean {
  for (let i = 0; i < N_TUN; i++) {
    const tun = TUNNELS[i];
    if (tun.line !== line || tun.a !== a) continue;
    if (s.isolated[i]) return true;
    if (s.incident && s.incident.closedAt === null && s.incident.tunnel === i && s.incident.steps.restore.start === null) return true;
  }
  return false;
}

/** True when the loop progress p is running through section a of the line. */
function inSection(line: (typeof LINES)[number], p: number, a: number): boolean {
  const w = whereAt(line, p);
  return !w.dwell && sectionAfter(line, w.stop) === a;
}

/** Seconds late for one train on each line and for the trains that follow it, as a delay passes back along the line. */
const DELAYS: readonly (readonly number[])[] = [[350, 260, 170], [330, 210, 140], [200, 135], [320, 180]];
/** Steps after which the trains that stand still go on, and others stop. */
const STOPPED_FOR = 45;

/** Home's metro on a bad morning: some trains late from the start. */
export function startLate(s: Metro): Metro {
  const p = s.p.slice();
  LINES.forEach((line, i) => DELAYS[i % DELAYS.length].forEach((late, k) => (p[line.trainFrom + ((3 + 2 * i + k) % line.trains)] -= late)));
  return stopSome({ ...s, p });
}

/** Two trains stopped between stations. Others take their place after a while, so the lines never fill up behind them. */
export function stopSome(s: Metro): Metro {
  const turn = Math.floor(s.tick / STOPPED_FOR);
  const stall = new Uint8Array(TRAIN_COUNT);
  for (const k of [0, 1]) {
    const line = LINES[(turn + 2 * k) % LINES.length];
    stall[line.trainFrom + ((turn * 5 + 3 * k + 1) % line.trains)] = 1;
  }
  return { ...s, stall };
}

function delayOf(s: Metro, id: number): number {
  return Math.max(0, s.t - s.t0[id] - s.p[id]);
}

function pushAlert(s: Metro, a: Omit<AlertItem, "id" | "t">): void {
  s.alerts = [{ ...a, id: s.nextId, t: s.t }, ...s.alerts].slice(0, ALERT_CAP);
  s.nextId += 1;
}

const LINE_PLATFORM = (line: number, dir: 0 | 1, a: number) => {
  const l = LINES[line];
  const to = dir === 0 ? STATIONS[l.first + l.n - 1].name : STATIONS[l.first].name;
  return `${STATIONS[l.first + a].name}, platform to ${to}`;
};

/** Copies everything a step or an action may change, so the previous state is never touched. */
function draft(s: Metro): Metro {
  return {
    ...s,
    t0: s.t0.slice(),
    p: s.p.slice(),
    onboard: s.onboard.slice(),
    svc: s.svc.slice(),
    stall: s.stall.slice(),
    held: s.held.slice(),
    extra: s.extra.slice(),
    wait: s.wait.slice(),
    lastDep: s.lastDep.slice(),
    hallExit: s.hallExit.slice(),
    entryClosed: s.entryClosed.slice(),
    sub: s.sub.slice(),
    isolated: s.isolated.slice(),
    temp: s.temp.slice(),
    smoke: s.smoke.slice(),
    asset: s.asset,
    assetSince: s.assetSince,
    tools: { ...s.tools },
    incident: s.incident ? { ...s.incident, steps: { ...s.incident.steps } } : null,
    script: s.script ? { ...s.script } : null,
    headways: s.headways,
    active: { ...s.active },
  };
}

function setStep(inc: Incident, id: StepId, patch: Partial<Span>): void {
  inc.steps[id] = { ...inc.steps[id], ...patch };
}

/* ---------------------------------------------------------------- the step */

export function step(prev: Metro): Metro {
  const s = draft(prev);
  const r = rng((prev.seed * 2654435761 + prev.tick * 40503) >>> 0);
  const dt = s.dt;
  const t = prev.t + dt;
  s.tick = prev.tick + 1;
  s.t = t;

  if (s.script) runScript(s);
  advanceTools(s);

  const inc = s.incident && s.incident.closedAt === null ? s.incident : null;
  const departures: { line: number; stop: number; at: number; id: number }[] = [];
  let lineHeldMoving = 0;

  /* Trains. */
  for (const line of LINES) {
    const heldLine = isTrainHeldLine(s, line.id);
    const ids: number[] = [];
    for (let j = 0; j < line.trains; j++) if (s.svc[line.trainFrom + j]) ids.push(line.trainFrom + j);
    ids.sort((a, b) => s.p[b] - s.p[a]);
    // The leader's train ahead is the last train, a full loop further on.
    const leaderAhead = ids.length ? s.p[ids[ids.length - 1]] + line.cycle : 0;
    ids.forEach((id, order) => {
      const p = s.p[id];
      const planned = t - s.t0[id];
      const late = planned - dt - p;
      let target = p + dt * (late > 1 ? 1.06 : 1);
      target = Math.min(target, planned);
      let held = 0;
      // A train stopped in a section without power, or the scenario's failed train, stays put.
      const w = whereAt(line, p);
      const powerless = !w.dwell && TUNNELS.some((tun, i) => s.isolated[i] && tun.line === line.id && tun.a === sectionAfter(line, w.stop));
      if (s.stall[id] || powerless) {
        target = p;
        held = 2;
      } else {
        if (s.script && s.script.train === id && s.script.stallAt > p && s.script.stallAt <= target) {
          target = s.script.stallAt;
          s.stall[id] = 1;
          held = 2;
        }
        const next = nextDeparture(line, p);
        if (held !== 2 && next.at <= target) {
          const blocked = heldLine || sectionClosed(s, line.id, sectionAfter(line, next.stop));
          if (blocked) {
            target = Math.max(p, next.at - 0.5);
            held = 1;
          }
        } else if (heldLine && held !== 2) held = w.dwell ? 1 : 0;
        // Short delays: a door held open, a busy platform.
        if (held === 0 && w.dwell && s.extra[id] <= 0 && r() < 0.006 * (dt / NORMAL_DT)) {
          const busy = s.wait[STATIONS[line.first + stationOfStop(line, w.stop)].id * 2] > 400 ? 1.5 : 1;
          s.extra[id] = (r() < 0.09 ? 90 + r() * 110 : 15 + r() * 40) * busy;
        }
        if (s.extra[id] > 0 && (w.dwell || held === 1)) {
          const use = Math.min(s.extra[id], target - p);
          target -= use;
          s.extra[id] -= Math.max(use, 0);
        }
        // Never closer than the signalling allows to the train ahead.
        if (ids.length > 1) {
          const ahead = order === 0 ? leaderAhead : s.p[ids[order - 1]];
          target = Math.min(target, ahead - MIN_SEP);
        }
        target = Math.max(p, target);
        if (heldLine && held === 0 && target - p < dt * 0.2) held = 1;
      }
      s.p[id] = target;
      s.held[id] = held;
      if (heldLine && held === 0) lineHeldMoving += 1;
      const next = nextDeparture(line, p);
      if (next.at <= target) departures.push({ line: line.id, stop: next.stop, at: prev.t + ((next.at - p) / Math.max(1e-6, target - p)) * dt, id });
    });
  }

  /* Departures: passengers off and on, and headways. */
  let exits = 0;
  const fresh: Headway[][] = LINES.map(() => []);
  for (const d of departures) {
    const line = LINES[d.line];
    const a = stationOfStop(line, d.stop);
    const st = STATIONS[line.first + a];
    const dir = depDir(line, d.stop);
    const pl = st.id * 2 + dir;
    const terminus = d.stop === 0 || d.stop === line.n - 1;
    const remaining = d.stop < line.n - 1 ? line.n - 1 - d.stop + 1 : line.stops - d.stop + 1;
    const frac = terminus ? 1 : clamp((1.9 / (remaining + 1)) * (0.45 + 0.55 * st.weight), 0, 0.9);
    const off = s.onboard[d.id] * frac;
    s.onboard[d.id] -= off;
    // Riders who change to another line leave by the platform, not the gates.
    exits += off / THROUGH;
    s.hallExit[st.id] += off / THROUGH;
    const board = Math.min(s.wait[pl], CAPACITY * 1.05 - s.onboard[d.id]);
    s.onboard[d.id] += Math.max(0, board);
    s.wait[pl] -= Math.max(0, board);
    const gap = d.at - s.lastDep[pl];
    if (gap > 20 && gap < 3 * 3600) fresh[d.line].push({ t: d.at, v: gap });
    // Dwell times vary a little at every stop.
    if (s.extra[d.id] <= 0) s.extra[d.id] = r() * 9 * (0.6 + 0.4 * Math.min(2, st.weight));
    s.lastDep[pl] = d.at;
  }
  if (departures.length)
    s.headways = s.headways.map((h, i) => {
      const kept = h.length && h[0].t < t - HEADWAY_KEEP ? h.filter((x) => x.t >= t - HEADWAY_KEEP) : h;
      return fresh[i].length ? [...kept, ...fresh[i].sort((a, b) => a.t - b.t)] : kept;
    });

  /* Platforms fill from the gates, at the real day's entries for each station, and from other lines. */
  let entries = 0;
  const suspended = LINES.map((l) => isTrainHeldLine(s, l.id) || TUNNELS.some((tun, i) => tun.line === l.id && s.isolated[i]));
  for (const st of STATIONS) {
    const pa = s.tools.pa.phase === 2 && s.armed !== null && TUNNELS[s.armed].line === st.line;
    const factor = (s.entryClosed[st.id] ? 0.15 : 1) * (suspended[st.line] ? (pa ? 0.55 : 0.75) : 1);
    const gate = stationRate(st.id, t) * factor * dt;
    entries += gate;
    const inflow = gate * THROUGH;
    // A terminus has one working platform: every train leaves it the same way.
    const out = st.idx === 0 ? 1 : st.idx === LINES[st.line].n - 1 ? 0 : 0.5 + (r() - 0.5) * 0.1;
    s.wait[st.id * 2] += inflow * out;
    s.wait[st.id * 2 + 1] += inflow * (1 - out);
    s.hallExit[st.id] *= Math.exp(-dt / 120);
  }
  s.entriesAcc += entries;
  s.exitsAcc += exits;
  s.today = Math.floor(t / 86400) !== Math.floor(prev.t / 86400) ? entries : s.today + entries;

  /* Traction power. */
  const zoneLoad = new Float32Array(N_SUB);
  for (const line of LINES) {
    for (let j = 0; j < line.trains; j++) {
      const id = line.trainFrom + j;
      if (!s.svc[id]) continue;
      const pos = loopPos(line, s.p[id]);
      const km = pos < line.length ? pos : 2 * line.length - pos;
      let a = 0;
      while (a < line.n - 1 && line.km[a + 1] <= km) a++;
      const zone = line.subFrom + line.zone[a];
      const w = whereAt(line, s.p[id]);
      const moving = !s.held[id] && !w.dwell;
      zoneLoad[zone] += moving ? 1.05 * (0.65 + (0.35 * s.onboard[id]) / CAPACITY) : 0.18;
    }
  }
  const sub = new Float32Array(N_SUB);
  for (let i = 0; i < N_SUB; i++) sub[i] = 0.35 + zoneLoad[i] + (r() - 0.5) * 0.12;
  for (let i = 0; i < N_TUN; i++) {
    if (!s.isolated[i]) continue;
    const tun = TUNNELS[i];
    sub[tun.neighbour] += Math.max(0, sub[tun.feed] - 0.35) * 0.8;
    sub[tun.feed] = 0;
  }
  for (let i = 0; i < N_SUB; i++) s.sub[i] = s.sub[i] * 0.4 + sub[i] * 0.6;
  for (let i = 0; i < N_TUN; i++) if (s.isolated[i]) s.sub[TUNNELS[i].feed] = 0;

  /* Tunnel air. */
  const fansOn = (i: number) => s.tools.fans.phase === 2 && s.armed === i;
  for (let i = 0; i < N_TUN; i++) {
    const base = 0.16 + (i % 3) * 0.03;
    const fire = inc && inc.tunnel === i && inc.fire;
    const k = fansOn(i) ? 1 / 200 : 1 / 1100;
    const src = fire ? 0.013 : 0;
    s.smoke[i] = Math.max(0.05, s.smoke[i] + (src - k * (s.smoke[i] - base)) * dt + (r() - 0.5) * 0.02);
    const tBase = 25 + i * 0.6 + 3.5 * demandFactor(t);
    const heat = fire ? 0.034 : 0;
    const kt = fansOn(i) ? 1 / 420 : 1 / 1500;
    s.temp[i] = s.temp[i] + (heat - kt * (s.temp[i] - tBase)) * dt + (r() - 0.5) * 0.08;
  }

  /* Detraining: once the section is isolated and the public address is running. */
  if (inc && inc.train !== null && s.isolated[inc.tunnel] && s.tools.pa.phase === 2 && s.onboard[inc.train] > 0) {
    const out = Math.min(s.onboard[inc.train], 0.85 * dt);
    s.onboard[inc.train] -= out;
    inc.detrained += out;
    // Detrained passengers walk to the next station and wait there for onward travel.
    const far = LINES[inc.line].first + TUNNELS[inc.tunnel].a + 1;
    s.wait[far * 2] += out * 0.5;
    s.wait[far * 2 + 1] += out * 0.5;
    if (inc.steps.evacuate.start === null) setStep(inc, "evacuate", { start: t - dt });
    if (s.onboard[inc.train] <= 0.5) {
      s.onboard[inc.train] = 0;
      setStep(inc, "evacuate", { end: t });
      pushAlert(s, { status: "normal", title: `All ${Math.round(inc.detrained)} passengers off ${trainNumber(inc.train)}`, detail: `Walked to ${STATIONS[LINES[inc.line].first + TUNNELS[inc.tunnel].a + 1].name}`, target: { kind: "tunnel", id: inc.tunnel } });
    }
  }
  if (inc && inc.fire && s.isolated[inc.tunnel] && inc.steps.off.end !== null && t - inc.steps.off.end > 150) inc.fire = false;

  /* Hold complete once every train on the line stands still. */
  if (inc && s.tools.hold.phase === 2 && inc.steps.hold.start !== null && inc.steps.hold.end === null && lineHeldMoving === 0) setStep(inc, "hold", { end: t });

  /* Restore complete once a train runs through the reopened section. */
  if (inc && inc.steps.restore.start !== null && inc.steps.restore.end === null) {
    const tun = TUNNELS[inc.tunnel];
    const lineDeps = departures.filter((d) => d.line === tun.line);
    if (inc.probe !== null && lineDeps.some((d) => d.id === inc.probe)) {
      setStep(inc, "restore", { end: t });
      pushAlert(s, { status: "normal", title: `First train through ${tun.code}`, detail: `${trainNumber(inc.probe)} ran through ${tun.name}`, target: { kind: "tunnel", id: inc.tunnel } });
    } else if (inc.probe === null) {
      const first = lineDeps.find((d) => sectionAfter(LINES[d.line], d.stop) === tun.a);
      if (first) inc.probe = first.id;
    }
  }

  /* Escalators and lifts, once a minute. */
  if (Math.floor(t / 60) !== Math.floor(prev.t / 60)) {
    const asset = s.asset.slice();
    const since = s.assetSince.slice();
    for (let i = 0; i < asset.length; i++) {
      const x = r();
      if (asset[i] === 0 && x < 0.00035) {
        asset[i] = 1;
        since[i] = t;
      } else if (asset[i] === 0 && x > 0.99992) {
        asset[i] = 2;
        since[i] = t;
      } else if (asset[i] === 1 && x < 1 / 70) {
        asset[i] = 0;
        since[i] = t;
      } else if (asset[i] === 2 && x < 1 / 260) {
        asset[i] = 0;
        since[i] = t;
      }
    }
    s.asset = asset;
    s.assetSince = since;
  }

  /* Alerts and automatic emergency mode. */
  checkAlerts(s);

  /* Five-minute buckets. */
  if (Math.floor(t / BUCKET) !== Math.floor(prev.t / BUCKET)) {
    const end = Math.floor(t / BUCKET) * BUCKET;
    const kpi = kpiOf(s);
    const running = LINES.map((l) => countRunning(s, l.id));
    s.buckets = [
      ...s.buckets.slice(-(BUCKET_CAP - 1)),
      {
        t: end,
        entries: s.entriesAcc * (BUCKET / Math.max(BUCKET, t - s.bucketFrom)),
        exits: s.exitsAcc * (BUCKET / Math.max(BUCKET, t - s.bucketFrom)),
        lineMw: LINES.map((l) => lineMw(s.sub, l.id)),
        running,
        planned: LINES.map((l) => l.trains),
        kpi,
      },
    ];
    s.entriesAcc = 0;
    s.exitsAcc = 0;
    s.bucketFrom = t;
  }

  s.frames = [...s.frames.slice(-(FRAME_CAP - 1)), frameOf(s)];
  return s;
}

function countRunning(s: Metro, line: number): number {
  const l = LINES[line];
  let n = 0;
  for (let j = 0; j < l.trains; j++) n += s.svc[l.trainFrom + j];
  return n;
}

function lineMw(sub: Float32Array, line: number): number {
  let sum = 0;
  for (const st of SUBSTATIONS) if (st.line === line) sum += sub[st.id];
  return sum;
}

/** Platform density, people per m². */
const densityOf = (wait: number, area: number) => wait / area;

/* ---------------------------------------------------------------- alerts */

function checkAlerts(s: Metro): void {
  const raise = (key: string, status: Status, a: Omit<AlertItem, "id" | "t" | "status">) => {
    const was = s.active[key];
    s.active[key] = status;
    if (was === status || (was === "critical" && status === "watch")) return;
    pushAlert(s, { ...a, status });
  };
  const clear = (key: string) => {
    delete s.active[key];
  };

  for (const st of STATIONS) {
    for (const dir of [0, 1] as const) {
      const d = densityOf(s.wait[st.id * 2 + dir], st.area);
      const key = `crowd:${st.id}:${dir}`;
      if (d >= CROWD_SAFE)
        raise(key, "critical", {
          title: `Platform overcrowded at ${st.name}`,
          detail: `${d.toFixed(1)} people per m² on the ${LINE_PLATFORM(st.line, dir, st.idx).split(", ")[1]}. Close station entry`,
          target: { kind: "station", id: st.id },
        });
      else if (s.active[key] && d < CROWD_SAFE - 0.3) clear(key);
    }
  }

  for (const line of LINES) {
    let worst = 0;
    let at = 0;
    for (let a = 1; a < line.n - 1; a++) {
      for (const dir of [0, 1]) {
        const pl = (line.first + a) * 2 + dir;
        const since = s.t - s.lastDep[pl];
        if (since > worst) {
          worst = since;
          at = line.first + a;
        }
      }
    }
    const ratio = worst / line.headway;
    const key = `gap:${line.id}`;
    if (ratio > 2)
      raise(key, "watch", {
        title: `Gap in service on the ${line.name}`,
        detail: `No train at ${STATIONS[at].name} for ${Math.round(worst / 60)} min, scheduled every ${(line.headway / 60).toFixed(1)} min`,
        target: { kind: "line", id: line.id },
      });
    else if (s.active[key] && ratio < 1.6) clear(key);
  }

  for (let i = 0; i < N_TUN; i++) {
    const tun = TUNNELS[i];
    const key = `tunnel:${i}`;
    const smoke = s.smoke[i];
    const temp = s.temp[i];
    if (smoke >= SMOKE_ALARM || temp >= TEMP_ALARM) {
      const opened = openEmergency(s, i, "smoke");
      raise(key, "critical", {
        title: smoke >= SMOKE_ALARM ? `Smoke in tunnel ${tun.code}` : `High temperature in tunnel ${tun.code}`,
        detail: `${tun.name}, smoke ${smoke.toFixed(1)} %/m, ${temp.toFixed(0)} °C.${opened ? " Emergency mode opened" : ""}`,
        target: { kind: "tunnel", id: i },
      });
    } else if (smoke >= SMOKE_WATCH || temp >= TEMP_WATCH) {
      raise(key, "watch", { title: `Smoke rising in tunnel ${tun.code}`, detail: `${tun.name}, smoke ${smoke.toFixed(1)} %/m, ${temp.toFixed(0)} °C`, target: { kind: "tunnel", id: i } });
      if (s.detectStart[i] === undefined) s.detectStart = { ...s.detectStart, [i]: s.t };
    } else if (s.active[key] && smoke < SMOKE_WATCH * 0.8 && temp < TEMP_WATCH - 2) {
      clear(key);
      if (s.detectStart[i] !== undefined) {
        const next = { ...s.detectStart };
        delete next[i];
        s.detectStart = next;
      }
    }
  }
}

/* ---------------------------------------------------------------- emergency */

function openEmergency(s: Metro, tunnel: number, kind: Incident["kind"]): boolean {
  if (s.incident && s.incident.closedAt === null) return false;
  const tun = TUNNELS[tunnel];
  const line = LINES[tun.line];
  let train: number | null = null;
  for (let j = 0; j < line.trains; j++) {
    const id = line.trainFrom + j;
    if (s.svc[id] && (s.stall[id] || (kind === "smoke" && inSection(line, s.p[id], tun.a)))) {
      train = id;
      if (s.stall[id]) break;
    }
  }
  const steps = emptySteps();
  const detectFrom = s.detectStart[tunnel] ?? s.t;
  steps.detect = { start: kind === "smoke" ? detectFrom : s.t, end: s.t };
  s.incident = {
    id: (s.incident?.id ?? 0) + 1,
    kind,
    tunnel,
    line: tun.line,
    openedAt: s.t,
    closedAt: null,
    train,
    onboard: train !== null ? s.onboard[train] : 0,
    detrained: 0,
    steps,
    fire: kind === "smoke" && !!s.script,
    probe: null,
  };
  s.armed = tunnel;
  if (s.script) s.script.emergencyK = s.script.k;
  pushAlert(s, {
    status: "critical",
    title: `Emergency mode, tunnel ${tun.code}`,
    detail: kind === "smoke" ? `${tun.name}. Tools armed for this section` : `Declared by the controller for ${tun.name}`,
    target: { kind: "tunnel", id: tunnel },
  });
  return true;
}

const TOOL_NAME: Record<ToolId, string> = {
  hold: "Hold all trains",
  power: "Section power",
  fans: "Tunnel fans",
  pa: "Evacuation PA",
  eru: "Emergency response unit",
  plan: "Contingency plan",
};

/** Seconds a pending phase takes before it completes. */
const PENDING: Record<ToolId, number> = { hold: 0, power: 75, fans: 40, pa: 0, eru: 390, plan: 0 };

function advanceTools(s: Metro): void {
  const inc = s.incident && s.incident.closedAt === null ? s.incident : null;
  for (const id of TOOL_IDS) {
    const tool = s.tools[id];
    if ((tool.phase !== 1 && tool.phase !== 3) || s.t < tool.due) continue;
    const tun = s.armed !== null ? TUNNELS[s.armed] : null;
    if (id === "power" && tool.phase === 1 && s.armed !== null) {
      s.isolated = s.isolated.slice();
      s.isolated[s.armed] = 1;
      s.tools.power = { phase: 2, since: s.t, due: 0 };
      if (inc) setStep(inc, "off", { end: s.t });
      pushAlert(s, { status: "watch", title: `Section power off, ${tun?.code}`, detail: `${tun?.name}. Isolation confirmed by power control`, target: { kind: "tunnel", id: s.armed } });
    } else if (id === "power" && tool.phase === 3 && s.armed !== null) {
      s.isolated = s.isolated.slice();
      s.isolated[s.armed] = 0;
      s.tools.power = READY;
      if (inc) setStep(inc, "on", { end: s.t });
      pushAlert(s, { status: "normal", title: `Section power restored, ${tun?.code}`, detail: `${tun?.name}`, target: { kind: "tunnel", id: s.armed } });
    } else {
      s.tools[id] = { phase: 2, since: s.t, due: 0 };
      if (id === "eru") pushAlert(s, { status: "normal", title: "Emergency response unit on scene", detail: tun ? `At ${STATIONS[LINES[tun.line].first + tun.a + 1].name}` : "", target: s.armed !== null ? { kind: "tunnel", id: s.armed } : null });
    }
  }
}

export interface ToolAction {
  label: string;
  confirm: string;
  /** One-line consequence shown with the confirm button. */
  detail: string;
}

/** What the next press of a tool does, or null when it cannot be used right now. */
export function nextAction(s: Metro, id: ToolId): ToolAction | null {
  if (s.armed === null) return null;
  const tun = TUNNELS[s.armed];
  const line = LINES[tun.line];
  const tool = s.tools[id];
  if (tool.phase === 1 || tool.phase === 3) return null;
  const on = tool.phase === 2;
  switch (id) {
    case "hold":
      return on
        ? { label: "Release trains", confirm: "Confirm release", detail: `Lets every ${line.name} train run again` }
        : { label: "Hold trains", confirm: "Confirm hold", detail: `Stops every ${line.name} train at its next station` };
    case "power":
      return on
        ? { label: "Restore power", confirm: "Confirm restore", detail: `Asks power control to re-energize ${tun.code}` }
        : { label: "Request power-off", confirm: "Confirm power-off", detail: `Isolates traction power in ${tun.code}` };
    case "fans":
      return on ? { label: "Stop fans", confirm: "Confirm stop", detail: `Stops ${tun.fans} fans in ${tun.code}` } : { label: "Start fans", confirm: "Confirm start", detail: `Starts ${tun.fans} fans in ${tun.code}, extract mode` };
    case "pa":
      return on ? { label: "Stop PA", confirm: "Confirm stop", detail: "Ends the evacuation message" } : { label: "Start PA", confirm: "Confirm PA", detail: `Plays the evacuation message on trains and platforms near ${tun.code}` };
    case "eru":
      return on ? { label: "Stand down unit", confirm: "Confirm stand down", detail: "Releases the response unit" } : { label: "Call unit", confirm: "Confirm call", detail: "Dispatches the emergency response unit" };
    case "plan":
      return on ? { label: "Close plan", confirm: "Confirm close", detail: `Closes plan ${planCode(tun.id)}` } : { label: "Open plan", confirm: "Confirm open", detail: `Opens plan ${planCode(tun.id)} for ${line.name} staff` };
  }
}

const planCode = (tunnel: number) => `CP-${String(11 + tunnel * 3).padStart(2, "0")}`;

/** Runs a tool's next action. Opens emergency mode first if it is not open. */
export function applyTool(prev: Metro, id: ToolId, by: "you" | "script" = "you"): Metro {
  if (prev.armed === null || !nextAction(prev, id)) return prev;
  const s = draft(prev);
  const armed = s.armed as number;
  if (!s.incident || s.incident.closedAt !== null) openEmergency(s, armed, "manual");
  const inc = s.incident as Incident;
  const tun = TUNNELS[armed];
  const line = LINES[tun.line];
  const tool = s.tools[id];
  const who = by === "you" ? "By you" : "By the duty controller";
  const say = (status: Status, title: string, detail: string) => pushAlert(s, { status, title, detail: `${detail}. ${who}`, target: { kind: "tunnel", id: armed } });
  if (tool.phase === 0) {
    const pending = PENDING[id];
    s.tools[id] = pending ? { phase: 1, since: s.t, due: s.t + pending } : { phase: 2, since: s.t, due: 0 };
    if (id === "hold") {
      setStep(inc, "hold", { start: s.t, end: null });
      say("watch", `All ${line.name} trains held`, "Each stops at its next station");
    } else if (id === "power") {
      setStep(inc, "off", { start: s.t, end: null });
      say("watch", `Power-off requested, ${tun.code}`, tun.name);
    } else if (id === "fans") say("normal", `Tunnel fans starting, ${tun.code}`, `${tun.fans} fans, extract mode`);
    else if (id === "pa") say("normal", "Evacuation PA started", `Trains and platforms near ${tun.code}`);
    else if (id === "eru") say("normal", "Emergency response unit called", `Due in about ${Math.round(PENDING.eru / 60)} min`);
    else say("normal", `Contingency plan ${planCode(armed)} open`, `${line.name} suspended between ${STATIONS[line.first + tun.a].name} and ${STATIONS[line.first + tun.a + 1].name}`);
  } else {
    if (id === "power") {
      s.tools.power = { phase: 3, since: s.t, due: s.t + 60 };
      setStep(inc, "on", { start: s.t, end: null });
      say("normal", `Power restore requested, ${tun.code}`, tun.name);
    } else {
      s.tools[id] = READY;
      if (id === "hold") {
        setStep(inc, "restore", { start: s.t, end: null });
        if (inc.steps.hold.end === null) setStep(inc, "hold", { end: s.t });
        say("normal", `${line.name} trains released`, "Service resuming");
      } else say("normal", `${TOOL_NAME[id]} stood down`, tun.code);
    }
  }
  return s;
}

/** Selects the tunnel section the tools act on. Locked while an incident is open. */
export function arm(prev: Metro, tunnel: number | null): Metro {
  if (prev.incident && prev.incident.closedAt === null) return prev;
  if (TOOL_IDS.some((id) => prev.tools[id].phase !== 0)) return prev;
  return { ...prev, armed: tunnel };
}

export function declareEmergency(prev: Metro): Metro {
  if (prev.armed === null || (prev.incident && prev.incident.closedAt === null)) return prev;
  const s = draft(prev);
  openEmergency(s, prev.armed, "manual");
  return s;
}

/** Closes the incident and puts every tool back to ready. */
function closeIncident(prev: Metro, by: "you" | "script"): Metro {
  const s = draft(prev);
  const inc = s.incident;
  if (inc && inc.closedAt === null) {
    for (const id of STEP_IDS) {
      const span = inc.steps[id];
      if (span.start !== null && span.end === null) setStep(inc, id, { end: s.t });
    }
    inc.closedAt = s.t;
    inc.fire = false;
    pushAlert(s, {
      status: "normal",
      title: `Incident closed, tunnel ${TUNNELS[inc.tunnel].code}`,
      detail: `Open for ${Math.round((s.t - inc.openedAt) / 60)} min. ${by === "you" ? "Stood down by you" : "Normal running resumed"}`,
      target: { kind: "tunnel", id: inc.tunnel },
    });
    if (inc.train !== null) {
      s.stall[inc.train] = 0;
      s.svc[inc.train] = 0;
    }
  }
  s.tools = freshTools();
  s.isolated = new Uint8Array(N_TUN);
  s.script = null;
  s.dt = NORMAL_DT;
  for (let i = 0; i < TRAIN_COUNT; i++) s.stall[i] = 0;
  return s;
}

/** The controller's stand down. During the scenario it also ends the scenario and restores the full service. */
export function standDown(prev: Metro): Metro {
  const next = closeIncident(prev, "you");
  return prev.script ? backToNormal(next, prev.incident?.line ?? null) : next;
}

/* ---------------------------------------------------------------- stations */

export function setEntry(prev: Metro, station: number, closed: boolean): Metro {
  const s = draft(prev);
  s.entryClosed[station] = closed ? 1 : 0;
  const st = STATIONS[station];
  pushAlert(s, {
    status: closed ? "watch" : "normal",
    title: closed ? `Station entry closed at ${st.name}` : `Station entry reopened at ${st.name}`,
    detail: closed ? "Gates set to exit only. By you" : "Gates open both ways. By you",
    target: { kind: "station", id: station },
  });
  return s;
}

/* ---------------------------------------------------------------- scenario */

/** Starts the tunnel smoke scenario on T3: a train stops in the section and smoke follows. */
export function startScenario(prev: Metro): Metro {
  let s = prev.incident && prev.incident.closedAt === null ? closeIncident(prev, "script") : prev;
  s = draft(s);
  const tun = TUNNELS[SCENARIO_TUNNEL];
  const line = LINES[tun.line];
  // The outbound run through the section: leaving stop a, arriving at stop a + 1.
  const mid = (line.dep[tun.a] + line.arr[tun.a + 1]) / 2;
  let best = -1;
  let bestAt = 0;
  let bestWait = Infinity;
  for (let j = 0; j < line.trains; j++) {
    const id = line.trainFrom + j;
    if (!s.svc[id]) continue;
    const p = s.p[id];
    const base = Math.floor(p / line.cycle) * line.cycle;
    let at = base + mid;
    if (at < p + 20) at += line.cycle;
    if (at - p < bestWait) {
      bestWait = at - p;
      bestAt = at;
      best = id;
    }
  }
  for (const id of TOOL_IDS) s.tools[id] = READY;
  s.armed = SCENARIO_TUNNEL;
  s.dt = SCENARIO_DT;
  s.script = { k: 0, train: best, stallAt: bestAt, emergencyK: null, evacK: null, onK: null, releaseK: null };
  pushAlert(s, { status: "normal", title: "Drill started", detail: `Simulated tunnel smoke on the ${line.name}, 1 s is 30 s`, target: null });
  return s;
}

export function stopScenario(prev: Metro): Metro {
  if (!prev.script && !(prev.incident && prev.incident.closedAt === null)) return { ...prev, dt: NORMAL_DT };
  return backToNormal(closeIncident(prev, "script"), prev.incident?.line ?? null);
}

/** Clears holds and delays after an incident: the line's timetable is re-planned from where trains are, and withdrawn trains rejoin. */
function backToNormal(prev: Metro, only: number | null = null): Metro {
  const s = draft(prev);
  s.dt = NORMAL_DT;
  s.armed = null;
  for (const line of LINES) {
    if (only !== null && line.id !== only) continue;
    const ids: number[] = [];
    for (let j = 0; j < line.trains; j++) {
      const id = line.trainFrom + j;
      if (s.svc[id]) {
        s.t0[id] = s.t - s.p[id];
        ids.push(id);
      }
    }
    for (let j = 0; j < line.trains; j++) {
      const id = line.trainFrom + j;
      if (s.svc[id]) continue;
      // Rejoin in the middle of the widest gap.
      const sorted = ids.map((x) => s.p[x]).sort((a, b) => a - b);
      let gapAt = 0;
      let gap = -1;
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i];
        const b = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + line.cycle;
        if (b - a > gap) {
          gap = b - a;
          gapAt = a + (b - a) / 2;
        }
      }
      s.p[id] = gapAt;
      s.t0[id] = s.t - gapAt;
      s.svc[id] = 1;
      s.stall[id] = 0;
      s.onboard[id] = CAPACITY * 0.15;
      ids.push(id);
    }
  }
  for (let i = 0; i < N_TUN; i++) {
    s.smoke[i] = Math.min(s.smoke[i], 0.4);
    s.temp[i] = Math.min(s.temp[i], 33);
  }
  for (const key of Object.keys(s.active)) if (key.startsWith("tunnel:") || key.startsWith("gap:")) delete s.active[key];
  // The restored service clears the platform backlog, and its interval count starts from now.
  for (const st of STATIONS) if (only === null || st.line === only) for (const dir of [0, 1]) s.wait[st.id * 2 + dir] = Math.min(s.wait[st.id * 2 + dir], st.area * 0.6);
  for (const st of STATIONS) if (only === null || st.line === only) for (const dir of [0, 1]) s.lastDep[st.id * 2 + dir] = Math.max(s.lastDep[st.id * 2 + dir], s.t - LINES[st.line].headway * 0.6);
  s.detectStart = {};
  return s;
}

function runScript(s: Metro): void {
  const sc = s.script as Script;
  sc.k += 1;
  const k = sc.k;
  const tun = TUNNELS[SCENARIO_TUNNEL];
  const line = LINES[tun.line];
  const inc = s.incident && s.incident.closedAt === null ? s.incident : null;
  const act = (id: ToolId, want: ToolPhase) => {
    if (s.tools[id].phase === want || s.tools[id].phase === 1 || s.tools[id].phase === 3) return;
    const next = applyTool(s, id, "script");
    Object.assign(s, next);
  };

  // The failed train starts the fire a little after it stops.
  if (sc.train >= 0 && s.stall[sc.train] && !inc && s.smoke[SCENARIO_TUNNEL] < SMOKE_ALARM) {
    s.smoke[SCENARIO_TUNNEL] += 0.013 * s.dt;
    s.temp[SCENARIO_TUNNEL] += 0.034 * s.dt;
  }
  if (inc && sc.emergencyK === null) sc.emergencyK = k;
  const e = sc.emergencyK;
  if (inc && e !== null) {
    if (k === e + 2) act("hold", 2);
    if (k === e + 3) act("plan", 2);
    if (k === e + 4) act("fans", 2);
    if (k === e + 5) act("power", 2);
    if (k === e + 7) {
      act("pa", 2);
      act("eru", 2);
    }
    const evacDone = inc.steps.evacuate.end !== null || (inc.train === null && k > e + 20);
    if (evacDone && sc.evacK === null) sc.evacK = k;
    if (sc.evacK !== null && k === sc.evacK + 2 && s.tools.power.phase === 2) act("power", 0);
    if (sc.evacK !== null && sc.onK === null && inc.steps.on.end !== null) sc.onK = k;
    if (sc.onK !== null && k === sc.onK + 1) {
      if (inc.train !== null) {
        s.stall[inc.train] = 0;
        s.svc[inc.train] = 0;
        pushAlert(s, { status: "normal", title: `${trainNumber(inc.train)} withdrawn`, detail: "Moved out of the section empty, to the depot", target: { kind: "tunnel", id: SCENARIO_TUNNEL } });
      }
      act("hold", 0);
      sc.releaseK = k;
      // Reduced service: every third train on the line goes to the depot.
      let n = 0;
      for (let j = 0; j < line.trains; j += 3) {
        const id = line.trainFrom + j;
        if (s.svc[id] && id !== inc.train) {
          s.svc[id] = 0;
          n += 1;
        }
      }
      pushAlert(s, { status: "watch", title: `Reduced service on the ${line.name}`, detail: `${n} trains withdrawn to the depot while the line recovers`, target: { kind: "line", id: line.id } });
    }
    const rel = sc.releaseK;
    if (rel !== null) {
      if (k === rel + 2) act("pa", 0);
      if (k === rel + 3) act("eru", 0);
      if (k === rel + 4 && s.smoke[SCENARIO_TUNNEL] < 0.8) act("fans", 0);
      if (k === rel + 8 && s.tools.fans.phase === 2) act("fans", 0);
    }
  }
  if (k >= SCENARIO_TICKS) {
    const next = backToNormal(closeIncident(s, "script"), s.incident?.line ?? null);
    Object.assign(s, next);
  }
}

/* ---------------------------------------------------------------- frame and KPIs */

function kpiOf(s: Metro): Kpi {
  let inService = 0;
  let late = 0;
  let pax = 0;
  for (let i = 0; i < TRAIN_COUNT; i++) {
    if (!s.svc[i]) continue;
    inService += 1;
    if (delayOf(s, i) > LATE) late += 1;
    pax += s.onboard[i];
  }
  for (let i = 0; i < s.wait.length; i++) pax += s.wait[i];
  let ok = 0;
  let all = 0;
  for (const line of LINES) {
    const h = s.headways[line.id];
    for (let i = h.length - 1; i >= 0 && h[i].t > s.t - 1800; i--) {
      all += 1;
      if (Math.abs(h[i].v - line.headway) <= Math.max(60, line.headway * 0.4)) ok += 1;
    }
  }
  let crowd = 0;
  for (const st of STATIONS) for (const dir of [0, 1]) if (densityOf(s.wait[st.id * 2 + dir], st.area) >= CROWD_SAFE) crowd += 1;
  let avail = 0;
  for (let i = 0; i < s.asset.length; i++) if (s.asset[i] === 0) avail += 1;
  let off = 0;
  for (let i = 0; i < N_TUN; i++) off += s.isolated[i];
  return {
    inService,
    timetable: LINES.reduce((a, l) => a + l.trains, 0),
    adherence: all ? (ok / all) * 100 : 100,
    late,
    pax,
    today: s.today,
    crowd,
    assets: (avail / s.asset.length) * 100,
    incidents: s.incident && s.incident.closedAt === null ? 1 : 0,
    subsOn: N_SUB - off,
    powerOff: off,
  };
}

function statusOf(s: Metro): Status {
  if (s.incident && s.incident.closedAt === null) return "critical";
  const values = Object.entries(s.active)
    .filter(([k]) => !k.startsWith("detect:"))
    .map(([, v]) => v);
  if (values.includes("critical")) return "critical";
  if (values.includes("watch")) return "watch";
  return "normal";
}

function frameOf(s: Metro): Frame {
  const pos = new Float32Array(TRAIN_COUNT);
  const plan = new Float32Array(TRAIN_COUNT);
  const late = new Float32Array(TRAIN_COUNT);
  const load = new Uint8Array(TRAIN_COUNT);
  for (let i = 0; i < TRAIN_COUNT; i++) {
    const line = LINES[TRAIN_LINE[i]];
    plan[i] = loopPos(line, s.t - s.t0[i]);
    if (!s.svc[i]) {
      pos[i] = NaN;
      continue;
    }
    pos[i] = loopPos(line, s.p[i]);
    late[i] = delayOf(s, i);
    load[i] = Math.round(clamp((s.onboard[i] / CAPACITY) * 100, 0, 120));
  }
  const dens = new Float32Array(N_ST * 3);
  for (const st of STATIONS) {
    dens[st.id * 3] = densityOf(s.wait[st.id * 2], st.area);
    dens[st.id * 3 + 1] = densityOf(s.wait[st.id * 2 + 1], st.area);
    const flow = stationRate(st.id, s.t) * (s.entryClosed[st.id] ? 0.15 : 1);
    dens[st.id * 3 + 2] = (flow * 70 + s.hallExit[st.id] * 0.35) / st.hall;
  }
  const volt = new Float32Array(N_TUN);
  for (let i = 0; i < N_TUN; i++) {
    const tun = TUNNELS[i];
    volt[i] = s.isolated[i] ? 0 : NOMINAL_V + 38 - 13 * s.sub[tun.feed] + Math.sin(s.t / 37 + i) * 3;
  }
  const lineMwArr = new Float32Array(LINES.length);
  for (const l of LINES) lineMwArr[l.id] = lineMw(s.sub, l.id);
  const tools = new Uint8Array(TOOL_IDS.length);
  const toolSince = new Float64Array(TOOL_IDS.length);
  TOOL_IDS.forEach((id, i) => {
    tools[i] = s.tools[id].phase;
    toolSince[i] = s.tools[id].since;
  });
  let faulty = 0;
  let maint = 0;
  for (let i = 0; i < s.asset.length; i++) {
    if (s.asset[i] === 1) faulty += 1;
    else if (s.asset[i] === 2) maint += 1;
  }
  return {
    t: s.t,
    pos,
    plan,
    late,
    held: s.held.slice(),
    load,
    dens,
    temp: s.temp.slice(),
    smoke: s.smoke.slice(),
    sub: s.sub.slice(),
    volt,
    lineMw: lineMwArr,
    tools,
    toolSince,
    armed: s.armed ?? -1,
    emergency: !!(s.incident && s.incident.closedAt === null),
    detrained: s.incident ? s.incident.detrained : 0,
    assets: [s.asset.length - faulty - maint, faulty, maint],
    kpi: kpiOf(s),
    status: statusOf(s),
  };
}

/* ---------------------------------------------------------------- views */

export function lateStatus(late: number): Status {
  return late > VERY_LATE ? "critical" : late > LATE ? "watch" : "normal";
}

export function crowdStatus(d: number): Status {
  return d >= CROWD_SAFE ? "critical" : d >= CROWD_WATCH ? "watch" : "normal";
}

export function tunnelStatus(smoke: number, temp: number): Status {
  return smoke >= SMOKE_ALARM || temp >= TEMP_ALARM ? "critical" : smoke >= SMOKE_WATCH || temp >= TEMP_WATCH ? "watch" : "normal";
}

/** The next few stops of a train, with the time it is expected there if it runs normally from now. */
export function nextStops(s: Metro, id: number, count = 3): { name: string; at: number }[] {
  const line = LINES[TRAIN_LINE[id]];
  const out: { name: string; at: number }[] = [];
  const now = s.p[id];
  let p = now;
  for (let guard = 0; out.length < count && guard < count + 2; guard++) {
    const nd = nextDeparture(line, p);
    const dwell = nd.stop === 0 ? line.cycle - line.arr[0] : line.dep[nd.stop] - line.arr[nd.stop];
    const arrival = nd.at - dwell;
    if (arrival > now) out.push({ name: STATIONS[line.first + stationOfStop(line, nd.stop)].name, at: s.t + (arrival - now) });
    p = nd.at + 0.5;
  }
  return out;
}

/** Where a train is now, in words. */
export function trainWhere(s: Metro, id: number): string {
  const line = LINES[TRAIN_LINE[id]];
  const w = whereAt(line, s.p[id]);
  const here = STATIONS[line.first + stationOfStop(line, w.stop)].name;
  if (w.dwell) return `At ${here}`;
  const next = STATIONS[line.first + stationOfStop(line, (w.stop + 1) % line.stops)].name;
  return `Between ${here} and ${next}`;
}

export { clock,  };
