import { rng } from "@/lib/data";
import { timeLabel } from "@/lib/realtime";

export const REGIONS = ["us-east", "us-west", "eu-west", "ap-south"] as const;
const FAILOVER = [1, 0, 0, 2];

export const TICK_MS = 500;
const DT = TICK_MS / 1000;
export const WINDOW_SECONDS = 60;
export const WINDOW = WINDOW_SECONDS / DT;
export const LOG_SIZE = 24;

const RISE = 7;
const HOLD = 6;
const FALL = 16;
const SHIFT_AT = 9;
const FADE = 5;
export const INCIDENT_LENGTH = RISE + HOLD + FALL;

export const DOWN_BELOW = 35;
export const DEGRADED_BELOW = 75;

export type Level = "ok" | "info" | "warn" | "critical";
export type Tone = "ok" | "warn" | "bad";

export interface LogEntry {
  id: number;
  time: string;
  level: Level;
  text: string;
}

export interface Marker {
  text: string;
  tone: Tone;
}

export interface Sample {
  time: number;
  label: string;
  rps: number;
  p95: number;
  errors: number;
  marker: Marker | null;
}

export interface Incident {
  region: number;
  start: number;
  seen: string[];
}

export interface Fade {
  region: number;
  start: number;
  sev: number;
  spill: number;
}

interface Hit {
  region: number;
  sev: number;
  spill: number;
}

export interface OpsState {
  seed: number;
  tick: number;
  samples: Sample[];
  cpu: number;
  memory: number;
  queue: number;
  cpuHeat: number;
  memHeat: number;
  health: number[];
  incident: Incident | null;
  fade: Fade | null;
  incidents: number;
  lastRegion: number;
  backlog: boolean;
  hot: boolean;
  log: LogEntry[];
  nextId: number;
  marker: Marker | null;
}

const AMBIENT = [
  "Canary checks passed",
  "Cache hit rate at 96%",
  "Deploy api v4.18.3 finished",
  "Certificate renewed for edge",
  "Nightly backup verified",
  "Autoscaler removed 2 idle nodes",
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (x: number) => x * x * (3 - 2 * x);
const perTick = (ratePerSecond: number) => 1 - Math.pow(1 - ratePerSecond, DT);

function severity(t: number): number {
  if (t <= 0) return 0;
  if (t <= RISE) return ease(t / RISE);
  if (t <= RISE + HOLD) return 1;
  if (t <= INCIDENT_LENGTH) return 1 - ease((t - RISE - HOLD) / FALL);
  return 0;
}

export function phaseOf(t: number): "Rising" | "Peak" | "Recovering" {
  if (t <= RISE) return "Rising";
  if (t <= RISE + HOLD) return "Peak";
  return "Recovering";
}

export function elapsedSeconds(s: OpsState): number {
  return s.incident ? Math.floor((s.tick - s.incident.start) * DT) : 0;
}

export function toneOfHealth(h: number): Tone {
  if (h < DOWN_BELOW) return "bad";
  if (h < DEGRADED_BELOW) return "warn";
  return "ok";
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

function noise(seed: number, tick: number): () => number {
  return rng((seed * 100003 + tick * 7919 + 17) >>> 0);
}

function traffic(seed: number, tick: number, sev: number, spill: number) {
  const r = noise(seed, tick);
  const sec = tick * DT;
  const wave = Math.sin(sec / 23) + 0.4 * Math.sin(sec / 7);
  const rps = Math.round(4300 + 260 * wave + (r() - 0.5) * 200 - 1500 * sev + 300 * spill);
  const p95 = Math.round(118 + 10 * wave + (r() - 0.5) * 14 + 840 * Math.pow(sev, 1.3) + 70 * spill);
  const errors = Math.max(0, Math.round(3 + r() * 5 + 380 * sev + 30 * spill));
  return { rps, p95, errors, r, sec };
}

function regionHealth(r: () => number, hits: Hit[]): number[] {
  return REGIONS.map((_, i) => {
    const base = 97.5 + (r() - 0.5) * 2;
    const drop = hits.reduce((worst, h) => Math.max(worst, i === h.region ? 92 * h.sev : i === FAILOVER[h.region] ? 36 * h.spill : 9 * h.spill), 0);
    return clamp(Math.round(base - drop), 2, 99);
  });
}

function fadeOf(fade: Fade | null, tick: number): Hit | null {
  if (!fade) return null;
  const k = 1 - ease(clamp(((tick - fade.start) * DT) / FADE, 0, 1));
  return { region: fade.region, sev: fade.sev * k, spill: fade.spill * k };
}

export function createOps(seed: number, now: number): OpsState {
  const last = Math.floor(now / TICK_MS) * TICK_MS;
  const samples: Sample[] = Array.from({ length: WINDOW }, (_, i) => {
    const tick = i - WINDOW + 1;
    const time = last - (WINDOW - 1 - i) * TICK_MS;
    const { rps, p95, errors } = traffic(seed, tick, 0, 0);
    return { time, label: sampleLabel(time), rps, p95, errors, marker: null };
  });
  const r = noise(seed, 0);
  const label = timeLabel(new Date(last));
  return {
    seed,
    tick: 0,
    samples,
    cpu: 42,
    memory: 57,
    queue: 1100,
    cpuHeat: 0,
    memHeat: 0,
    health: regionHealth(r, []),
    incident: null,
    fade: null,
    incidents: 0,
    lastRegion: -1,
    backlog: false,
    hot: false,
    log: [
      { id: 3, time: label, level: "ok", text: "All regions healthy" },
      { id: 2, time: timeLabel(new Date(last - 62_000)), level: "info", text: "Canary checks passed" },
      { id: 1, time: timeLabel(new Date(last - 247_000)), level: "info", text: "Deploy api v4.18.2 finished" },
      { id: 0, time: timeLabel(new Date(last - 661_000)), level: "info", text: "Autoscaler added 2 nodes" },
    ],
    nextId: 4,
    marker: null,
  };
}

export function triggerIncident(s: OpsState, now: number): OpsState {
  if (s.incident) return s;
  const r = rng((s.seed * 31 + s.incidents * 977 + 5) >>> 0);
  const options = REGIONS.map((_, i) => i).filter((i) => i !== s.lastRegion);
  const region = options[Math.floor(r() * options.length)];
  const name = REGIONS[region];
  const entry: LogEntry = { id: s.nextId, time: timeLabel(new Date(now)), level: "warn", text: `p95 latency climbing in ${name}` };
  return {
    ...s,
    incident: { region, start: s.tick, seen: [] },
    incidents: s.incidents + 1,
    lastRegion: region,
    marker: { text: name, tone: "bad" },
    log: [entry, ...s.log].slice(0, LOG_SIZE),
    nextId: s.nextId + 1,
  };
}

export function resolveIncident(s: OpsState, now: number): OpsState {
  const current = s.incident;
  if (!current) return s;
  const t = (s.tick - current.start) * DT;
  const sev = severity(t);
  const fade: Fade = { region: current.region, start: s.tick, sev, spill: t >= SHIFT_AT ? sev : 0 };
  const entry: LogEntry = { id: s.nextId, time: timeLabel(new Date(now)), level: "ok", text: `Incident resolved in ${Math.round(t)} s` };
  return {
    ...s,
    incident: null,
    fade,
    marker: { text: "Resolved", tone: "ok" },
    log: [entry, ...s.log].slice(0, LOG_SIZE),
    nextId: s.nextId + 1,
  };
}

export function stepOps(s: OpsState, now: number): OpsState {
  const tick = s.tick + 1;
  const prev = s.samples[s.samples.length - 1].time;
  const time = Math.max(prev + TICK_MS, Math.round(now / TICK_MS) * TICK_MS);
  const label = timeLabel(new Date(time));
  const current = s.incident;
  const t = current ? (tick - current.start) * DT : 0;
  const own = current ? severity(t) : 0;
  const fading = fadeOf(s.fade, tick);
  const hits: Hit[] = [...(current ? [{ region: current.region, sev: own, spill: t >= SHIFT_AT ? own : 0 }] : []), ...(fading ? [fading] : [])];
  const sev = Math.max(0, ...hits.map((h) => h.sev));
  const spill = Math.max(0, ...hits.map((h) => h.spill));
  const fade = fading && (fading.sev > 0.001 || fading.spill > 0.001) ? s.fade : null;
  const { rps, p95, errors, r, sec } = traffic(s.seed, tick, sev, spill);

  const cpuHeat = s.cpuHeat + (sev - s.cpuHeat) * perTick(0.35);
  const memHeat = s.memHeat + (sev - s.memHeat) * perTick(0.1);
  const cpu = clamp(Math.round(41 + 4 * Math.sin(sec / 17) + (r() - 0.5) * 4 + 52 * cpuHeat), 3, 99);
  const memory = clamp(Math.round(57 + (r() - 0.5) * 1.5 + 31 * memHeat), 5, 99);
  const target = 1100 + 180 * Math.sin(sec / 11) + 8600 * sev;
  const rate = perTick(target > s.queue ? 0.3 : 0.14);
  const queue = clamp(Math.round(s.queue + (target - s.queue) * rate + (r() - 0.5) * 50), 0, 9990);
  const health = regionHealth(r, hits);

  const events: [Level, string][] = [];
  let incident = current;
  let marker = s.marker;

  if (current) {
    const name = REGIONS[current.region];
    const seen = new Set(current.seen);
    const once = (key: string, when: boolean, level: Level, text: string) => {
      if (when && !seen.has(key)) {
        seen.add(key);
        events.push([level, text]);
      }
    };
    const h = health[current.region];
    const fixed = t > RISE + HOLD;
    once("degraded", h < DEGRADED_BELOW, "warn", `${name} degraded`);
    once("down", h < DOWN_BELOW, "critical", `${name} down, on-call paged`);
    once("shift", t >= SHIFT_AT, "info", `Traffic shifted to ${REGIONS[FAILOVER[current.region]]}`);
    once("fix", t >= RISE + HOLD, "info", `Fix rolling out in ${name}`);
    once("up", fixed && h >= DOWN_BELOW, "info", `${name} serving again`);
    once("healthy", fixed && h >= DEGRADED_BELOW, "ok", `${name} healthy`);
    if (t >= INCIDENT_LENGTH) {
      events.push(["ok", `Incident resolved in ${Math.round(t)} s`]);
      incident = null;
      marker = { text: "Resolved", tone: "ok" };
    } else {
      incident = { ...current, seen: [...seen] };
    }
  }

  let backlog = s.backlog;
  let hot = s.hot;
  if (queue > 5000 && !backlog) {
    backlog = true;
    events.push(["warn", "Queue backlog over 5K jobs"]);
  } else if (queue < 2000 && backlog) {
    backlog = false;
    events.push(["ok", "Queue drained"]);
  }
  if (cpu >= 85 && !hot) {
    hot = true;
    events.push(["info", "Autoscaler added 6 nodes"]);
  } else if (cpu < 60 && hot) {
    hot = false;
    events.push(["info", "Autoscaler removed 6 nodes"]);
  }
  const ambientEvery = Math.round(12 / DT);
  if (!current && !backlog && tick % ambientEvery === 0) {
    events.push(["info", AMBIENT[Math.floor(tick / ambientEvery) % AMBIENT.length]]);
  }

  const fresh = events.map(([level, text], i) => ({ id: s.nextId + i, time: label, level, text })).reverse();

  return {
    ...s,
    tick,
    samples: [...s.samples.slice(1 - WINDOW), { time, label: sampleLabel(time), rps, p95, errors, marker }],
    cpu,
    memory,
    queue,
    cpuHeat,
    memHeat,
    health,
    incident,
    fade,
    backlog,
    hot,
    log: [...fresh, ...s.log].slice(0, LOG_SIZE),
    nextId: s.nextId + events.length,
    marker: null,
  };
}
