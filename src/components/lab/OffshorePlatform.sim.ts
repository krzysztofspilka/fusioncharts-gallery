import { rng } from "@/lib/data";
import {
  BACKLOG_WELL,
  buildHistory,
  CAUSES,
  clamp,
  HIGH_GOR,
  OPEX,
  SAND_CHOKE,
  SAND_WELL,
  startOfDay,
  addDays,
  targetAt,
  toBoe,
  TRIP_WELL,
  UNITS,
  WELLS,
  wellAt,
  zero,
  type CauseId,
  type DayRecord,
  type OpexId,
  type Volumes,
} from "@/components/lab/OffshorePlatform.model";

export const TICK_MS = 400;
const TICK_S = 30;
const DT = TICK_S / 86_400;
export const WINDOW = 240;
export const SPEED = Math.round((TICK_S * 1000) / TICK_MS);
const START_HOUR = 9;
const LOG_SIZE = 40;
const FUEL = 4.2;
const TRAIN = 36;

export type WellStatus = "flowing" | "limited" | "tripped" | "starting" | "shut";
export type ScenarioKind = "trip" | "compressor" | "storm";
export type Priority = 0 | 1 | 2 | 3;
export type LimitLevel = 0 | 1 | 2;
export type LimitId = "transfer" | "crane" | "aviation" | "motion";

export interface WellState extends Volumes {
  status: WellStatus;
  choke: number;
  whp: number;
  wht: number;
  pot: number;
  wc: number;
  gor: number;
}

export interface Sample {
  label: string;
  oil: number;
  gas: number;
  water: number;
  boe: number;
  wc: number;
  uptime: number;
  hs: number;
  wind: number;
  wells: { oil: number; gas: number; water: number; boe: number; whp: number }[];
  marker: string | null;
}

export interface Alarm {
  id: number;
  time: string;
  priority: Priority;
  text: string;
}

export interface Scenario {
  kind: ScenarioKind;
  tick: number;
}

interface Today extends Volumes {
  potential: number;
  defer: Record<CauseId, number>;
  flare: number;
  opex: Record<OpexId, number>;
  upMin: number;
  unitMin: number;
}

export interface Sim {
  tick: number;
  day: number;
  sec: number;
  history: DayRecord[];
  wells: WellState[];
  trainA: number;
  hs: number;
  wind: number;
  dir: number;
  period: number;
  hpSep: number;
  oilExport: number;
  gasExport: number;
  exportRate: number;
  flare: number;
  compression: number;
  weatherCut: number;
  weatherLimited: boolean;
  limits: Record<LimitId, LimitLevel>;
  flags: Record<string, boolean>;
  scenario: Scenario | null;
  today: Today;
  samples: Sample[];
  log: Alarm[];
  nextId: number;
  marker: string | null;
}

export const LIMITS: { id: LimitId; label: string; rule: string }[] = [
  { id: "transfer", label: "Crew transfer", rule: "Hs 2.5 m, 20 kn" },
  { id: "crane", label: "Crane lifts", rule: "Hs 4 m, 40 kn" },
  { id: "aviation", label: "Helicopter flights", rule: "55 kn" },
  { id: "motion", label: "Production", rule: "Hs 6 m motion" },
];

const SCENARIO_LENGTH: Record<ScenarioKind, number> = { trip: 42, compressor: 52, storm: 102 };

export const SCENARIOS: { kind: ScenarioKind; label: string; short: string }[] = [
  { kind: "trip", label: "Trip well K-03", short: "Well trip" },
  { kind: "compressor", label: "Trip compressor A", short: "Compressor outage" },
  { kind: "storm", label: "Storm front", short: "Storm" },
];

const noise = (tick: number, channel: number) => rng(tick * 131 + channel * 7_919 + 17)() - 0.5;
const ease = (x: number) => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

export const clock = (sec: number) => {
  const m = Math.floor(sec / 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export const minutesIn = (s: Sim) => (s.scenario ? (s.tick - s.scenario.tick) / 2 : 0);

export function storm(s: Sim): number {
  if (s.scenario?.kind !== "storm") return 0;
  const m = minutesIn(s);
  if (m < 35) return ease(m / 35);
  if (m < 60) return 1;
  return 1 - ease((m - 60) / 40);
}

export function stageOf(s: Sim): string {
  if (!s.scenario) return "";
  const m = minutesIn(s);
  if (s.scenario.kind === "trip") {
    if (m < 15) return "Well shut in, investigating";
    if (m < 38) return "Beaning up K-03";
    return "Back at rate";
  }
  if (s.scenario.kind === "compressor") {
    if (m < 3) return "Flaring excess gas";
    if (m < 32) return "Wells choked back";
    if (m < 36) return "Restarting train A";
    if (m < 50) return "Beaning up wells";
    return "Back at rate";
  }
  if (m < 35) return "Front arriving";
  if (m < 60) return "Peak conditions";
  if (m < 100) return "Easing";
  return "Storm passed";
}

export const progressOf = (s: Sim) => (s.scenario ? clamp(minutesIn(s) / SCENARIO_LENGTH[s.scenario.kind], 0, 1) : 0);

function emptyToday(): Today {
  return { oil: 0, gas: 0, water: 0, boe: 0, potential: 0, defer: zero(CAUSES), flare: 0, opex: zero(OPEX), upMin: 0, unitMin: 0 };
}

function initialWells(): WellState[] {
  return WELLS.map((spec, i) => {
    const base = wellAt(spec, 0);
    const shut = i === BACKLOG_WELL;
    const choke = shut ? 0 : i === SAND_WELL ? SAND_CHOKE : spec.choke;
    const oil = shut ? 0 : (base.pot * choke) / spec.choke;
    const gas = (oil * base.gor) / 1e6;
    return {
      status: shut ? "shut" : i === SAND_WELL ? "limited" : "flowing",
      choke,
      oil,
      gas,
      water: (oil * base.wc) / (1 - base.wc),
      boe: toBoe(oil, gas),
      whp: shut ? spec.sithp : spec.fthp,
      wht: shut ? 24 : spec.ftht,
      pot: base.pot,
      wc: base.wc,
      gor: base.gor,
    };
  });
}

export function createSim(now: number): Sim {
  const day = startOfDay(now);
  let s: Sim = {
    tick: 0,
    day,
    sec: 0,
    history: buildHistory(day),
    wells: initialWells(),
    trainA: 1,
    hs: 1.7,
    wind: 13,
    dir: 225,
    period: 7.5,
    hpSep: 21.5,
    oilExport: 86,
    gasExport: 147,
    exportRate: 51,
    flare: 0.8,
    compression: 1,
    weatherCut: 1,
    weatherLimited: false,
    limits: { transfer: 0, crane: 0, aviation: 0, motion: 0 },
    flags: {},
    scenario: null,
    today: emptyToday(),
    samples: [],
    log: [],
    nextId: 1,
    marker: null,
  };
  const ticks = (START_HOUR * 3600) / TICK_S;
  for (let i = 0; i < ticks; i += 1) s = step(s);
  const seeded: [number, Priority, string][] = [
    [6 * 60, 0, "Shift handover complete"],
    [7 * 60 + 12, 3, "K-08 awaiting intervention"],
    [8 * 60 + 5, 3, "K-06 held at 38% for sand"],
    [8 * 60 + 40, 0, "Well test K-04 complete"],
  ];
  return {
    ...s,
    log: seeded.reverse().map(([m, priority, text], i) => ({ id: i + 1, time: clock(m * 60), priority, text })),
    nextId: seeded.length + 1,
  };
}

function push(log: Alarm[], id: number, sec: number, priority: Priority, text: string): Alarm[] {
  return [{ id, time: clock(sec), priority, text }, ...log].slice(0, LOG_SIZE);
}

export function trigger(s: Sim, kind: ScenarioKind): Sim {
  if (s.scenario) return s;
  const messages: Record<ScenarioKind, [Priority, string, string]> = {
    trip: [1, "K-03 tripped, SSV closed", "K-03 trip"],
    compressor: [1, "Compressor A tripped, vibration", "Comp. A trip"],
    storm: [3, "Storm front approaching", "Storm"],
  };
  const [priority, text, marker] = messages[kind];
  return { ...s, scenario: { kind, tick: s.tick }, log: push(s.log, s.nextId, s.sec, priority, text), nextId: s.nextId + 1, marker };
}

export function endScenario(s: Sim): Sim {
  if (!s.scenario) return s;
  const m = minutesIn(s);
  const endings: Record<ScenarioKind, [string | null, string]> = {
    trip: [m < 15 ? "K-03 cleared for restart" : null, "K-03 restart"],
    compressor: [m < 36 ? "Compressor A online" : null, "Comp. A restart"],
    storm: ["Storm passed", "Storm over"],
  };
  const [text, marker] = endings[s.scenario.kind];
  const log = text ? push(s.log, s.nextId, s.sec, 0, text) : s.log;
  return { ...s, scenario: null, log, nextId: text ? s.nextId + 1 : s.nextId, marker };
}

function scenarioNotes(s: Sim, m: number): [Priority, string][] {
  if (!s.scenario || m !== Math.floor(m)) return [];
  const at = (n: number, p: Priority, text: string): [Priority, string][] => (m === n ? [[p, text]] : []);
  switch (s.scenario.kind) {
    case "trip":
      return [...at(15, 0, "K-03 cleared for restart"), ...at(40, 0, "K-03 back at rate")];
    case "compressor":
      return [...at(3, 3, "High-GOR wells choked back"), ...at(32, 0, "Compressor A restarting"), ...at(36, 0, "Compressor A online"), ...at(50, 0, "Wells back at full rate")];
    case "storm":
      return at(100, 0, "Storm passed");
  }
}

function limitLevels(hs: number, wind: number, limited: boolean): Record<LimitId, LimitLevel> {
  const lvl = (stop: boolean, caution: boolean): LimitLevel => (stop ? 2 : caution ? 1 : 0);
  return {
    transfer: lvl(hs > 2.5 || wind > 20, hs > 2.1 || wind > 17),
    crane: lvl(hs > 4 || wind > 40, hs > 3.2 || wind > 32),
    aviation: lvl(wind > 55, wind > 45),
    motion: lvl(limited, hs > 5),
  };
}

const LIMIT_TEXT: Record<LimitId, [string, string, Priority]> = {
  transfer: ["Crew transfer suspended", "Crew transfer resumed", 3],
  crane: ["Crane lifts stopped", "Crane lifts resumed", 2],
  aviation: ["Helicopter flights suspended", "Helicopter flights resumed", 2],
  motion: ["Motion limit, wells cut back", "Motion limit cleared", 2],
};

interface Threshold {
  key: string;
  on: (s: Sim) => boolean;
  off: (s: Sim) => boolean;
  raise: [Priority, string];
  clear: string;
}

const THRESHOLDS: Threshold[] = [
  { key: "hp", on: (s) => s.hpSep > 25, off: (s) => s.hpSep < 24.2, raise: [2, "HP separator pressure high"], clear: "HP separator pressure normal" },
  { key: "flare", on: (s) => s.flare > 3, off: (s) => s.flare < 2, raise: [2, "Flaring above routine"], clear: "Flare back to routine" },
  { key: "flareHigh", on: (s) => s.flare > 12, off: (s) => s.flare < 10, raise: [1, "Flare rate high"], clear: "Flare rate below 10 MMscf/d" },
  { key: "gasLow", on: (s) => s.gasExport < 137, off: (s) => s.gasExport > 140, raise: [3, "Gas export pressure low"], clear: "Gas export pressure normal" },
];

export function step(prev: Sim): Sim {
  const tick = prev.tick + 1;
  const s: Sim = { ...prev, tick, sec: prev.sec + TICK_S };
  const m = minutesIn(s);
  const kind = s.scenario?.kind;
  const n = (c: number) => noise(tick, c);
  const notes: [Priority, string][] = [...scenarioNotes(s, m)];

  const e = storm(s);
  s.hs = clamp(prev.hs + (1.7 + 5.8 * e - prev.hs) * 0.08 + n(1) * 0.06, 0.4, 12);
  s.wind = clamp(prev.wind + (13 + 45 * e - prev.wind) * 0.08 + n(2) * 1.1, 0, 80);
  s.dir = (prev.dir + (225 + 60 * e - prev.dir) * 0.05 + n(3) * 2 + 360) % 360;
  s.period = prev.period + (7.5 + 4.5 * e - prev.period) * 0.05 + n(4) * 0.05;
  s.weatherLimited = prev.weatherLimited ? s.hs > 5.4 : s.hs > 6;
  s.weatherCut = prev.weatherCut + clamp((s.weatherLimited ? 0.75 : 1) - prev.weatherCut, -0.02, 0.02);

  let compression = 1;
  s.trainA = 1;
  if (kind === "compressor") {
    if (m < 3) compression = 1;
    else if (m < 10) compression = 1 - (0.65 * (m - 3)) / 7;
    else if (m < 36) compression = 0.35;
    else if (m < 50) compression = 0.35 + (0.65 * (m - 36)) / 14;
    s.trainA = m < 36 ? 0 : 1;
  }
  s.compression = compression;

  const defer = { ...prev.today.defer };
  let potential = 0;
  let upUnits = 0;
  s.wells = WELLS.map((spec, i) => {
    const w = prev.wells[i];
    const base = wellAt(spec, 0);
    const gasBoe = 1 + (base.gor / 1e6) * 172.4;
    potential += base.pot * gasBoe;
    let status: WellStatus = i === SAND_WELL ? "limited" : "flowing";
    let target = i === SAND_WELL ? SAND_CHOKE : spec.choke;
    if (i === BACKLOG_WELL) {
      status = "shut";
      target = 0;
    }
    let cause: CauseId | null = null;
    if (kind === "trip" && i === TRIP_WELL && m < 40) {
      cause = "trip";
      if (m < 15) {
        status = "tripped";
        target = 0;
      } else {
        status = "starting";
        target = Math.min(spec.choke, 10 + Math.floor((m - 15) / 2) * 5);
      }
    }
    if (HIGH_GOR.includes(i) && compression < 1) {
      target *= compression;
      status = "limited";
      cause = cause ?? "compression";
    }
    if (s.weatherCut < 1 && target > 0) {
      target *= s.weatherCut;
      status = status === "flowing" ? "limited" : status;
      cause = cause ?? "weather";
    }
    const choke = target === 0 ? 0 : w.choke + clamp(target - w.choke, -4, 4);
    if (status === "flowing" && (w.status === "tripped" || w.status === "starting") && choke < target - 0.5) {
      status = "starting";
      cause = cause ?? "trip";
    }
    const frac = spec.choke ? Math.min(1.05, choke / spec.choke) : 0;
    const oil = choke > 0 ? base.pot * frac * (1 + n(10 + i) * 0.012) : 0;
    const gor = base.gor * (1 + n(20 + i) * 0.01);
    const gas = (oil * gor) / 1e6;
    const water = (oil * base.wc) / (1 - base.wc);
    const flow = Math.min(1, oil / base.pot);
    const whpTarget = spec.sithp - (spec.sithp - spec.fthp) * Math.pow(flow, 0.8);
    const whtTarget = flow > 0 ? 30 + (spec.ftht - 30) * Math.pow(flow, 0.35) : 24;
    const whp = w.whp + (whpTarget - w.whp) * 0.15 + n(30 + i) * 0.3;
    const wht = w.wht + (whtTarget - w.wht) * 0.03;

    const sandRate = i === SAND_WELL ? (base.pot * SAND_CHOKE) / spec.choke : base.pot;
    if (i === BACKLOG_WELL) defer.backlog += base.pot * gasBoe * DT;
    else {
      if (i === SAND_WELL) defer.sand += (base.pot - sandRate) * gasBoe * DT;
      if (cause) defer[cause] += Math.max(0, sandRate - oil) * gasBoe * DT;
    }
    if (i !== BACKLOG_WELL && status !== "tripped") upUnits += 1;
    return { status, choke, oil, gas, water, boe: toBoe(oil, gas), whp, wht, pot: base.pot, wc: base.wc, gor };
  });

  const oil = s.wells.reduce((a, w) => a + w.oil, 0);
  const gas = s.wells.reduce((a, w) => a + w.gas, 0);
  const water = s.wells.reduce((a, w) => a + w.water, 0);
  const boe = toBoe(oil, gas);
  const capacity = TRAIN * (1 + s.trainA);
  const excess = Math.max(0, gas - FUEL - capacity);
  s.exportRate = gas - FUEL - excess;
  const prevGas = prev.wells.reduce((a, w) => a + w.gas, 0);
  s.flare = Math.max(0.3, prev.flare + (0.8 + excess - prev.flare) * 0.35 + n(40) * 0.08);
  const hpTarget = 21.5 + (excess > 0.5 ? 3.9 + Math.min(1.4, excess / 12) : 0);
  s.hpSep = prev.hpSep + (hpTarget - prev.hpSep) * 0.2 + (gas - prevGas) * 0.09 + n(41) * (0.1 + 0.06 * s.hs);
  s.oilExport = prev.oilExport + (38 + (oil / 1000) * 1.15 - prev.oilExport) * 0.2 + n(42) * 0.4;
  s.gasExport = prev.gasExport + (106 + s.exportRate * 0.8 - prev.gasExport) * 0.04 + n(43) * 0.2;
  upUnits += s.trainA + 1;

  const opex = { ...prev.today.opex };
  OPEX.forEach((o, i) => {
    opex[o.id] += o.budget * DT * (1 + n(50 + i) * 0.1);
  });
  if (m === 5 && kind === "compressor") opex.maintenance += 48;
  if (m === 15 && kind === "trip") opex.wells += 18;
  if (s.hs > 4) opex.logistics += 0.7;

  s.today = {
    oil: prev.today.oil + oil * DT,
    gas: prev.today.gas + gas * DT,
    water: prev.today.water + water * DT,
    boe: prev.today.boe + boe * DT,
    potential: prev.today.potential + potential * DT,
    defer,
    flare: prev.today.flare + s.flare * DT,
    opex,
    upMin: prev.today.upMin + upUnits,
    unitMin: prev.today.unitMin + UNITS,
  };

  const limits = limitLevels(s.hs, s.wind, s.weatherLimited);
  (Object.keys(limits) as LimitId[]).forEach((id) => {
    const [stop, resume, p] = LIMIT_TEXT[id];
    if (limits[id] === 2 && prev.limits[id] < 2) notes.push([p, stop]);
    if (limits[id] < 2 && prev.limits[id] === 2) notes.push([0, resume]);
  });
  s.limits = limits;

  const flags = { ...prev.flags };
  for (const th of THRESHOLDS) {
    if (!flags[th.key] && th.on(s)) {
      flags[th.key] = true;
      notes.push(th.raise);
    } else if (flags[th.key] && th.off(s)) {
      flags[th.key] = false;
      notes.push([0, th.clear]);
    }
  }
  s.flags = flags;

  let log = prev.log;
  let nextId = prev.nextId;
  for (const [p, text] of notes) {
    log = push(log, nextId, s.sec, p, text);
    nextId += 1;
  }
  s.log = log;
  s.nextId = nextId;

  const sample: Sample = {
    label: clock(s.sec),
    oil,
    gas,
    water,
    boe,
    wc: (100 * water) / Math.max(1, oil + water),
    uptime: (100 * s.today.upMin) / Math.max(1, s.today.unitMin),
    hs: s.hs,
    wind: s.wind,
    wells: s.wells.map((w) => ({ oil: w.oil, gas: w.gas, water: w.water, boe: w.boe, whp: w.whp })),
    marker: prev.marker,
  };
  s.marker = null;
  s.samples = [...prev.samples, sample].slice(-WINDOW);

  if (s.scenario && m >= SCENARIO_LENGTH[s.scenario.kind]) s.scenario = null;

  if (s.sec >= 86_400) return rollover(s);
  return s;
}

function rollover(s: Sim): Sim {
  const closed = todayRecord(s);
  const day = addDays(s.day, 1);
  return { ...s, day, sec: s.sec - 86_400, history: [...s.history.slice(1), { ...closed, partial: 1 }], today: emptyToday() };
}

export function todayRecord(s: Sim): DayRecord {
  const p = Math.max(DT, s.sec / 86_400);
  const t = s.today;
  const elapsed = s.samples.length ? s.samples : [];
  const wells = s.wells.map((_, i) => {
    const vals = elapsed.map((x) => x.wells[i]);
    const avg = (k: "oil" | "gas" | "water" | "boe") => (vals.length ? vals.reduce((a, v) => a + v[k], 0) / vals.length : 0);
    return { oil: avg("oil"), gas: avg("gas"), water: avg("water"), boe: avg("boe") };
  });
  return {
    t: s.day,
    oil: t.oil / p,
    gas: t.gas / p,
    water: t.water / p,
    boe: t.boe / p,
    target: targetAt(0),
    potential: t.potential / p,
    uptime: (100 * t.upMin) / Math.max(1, t.unitMin),
    defer: t.defer,
    flare: t.flare / p,
    opex: t.opex,
    budget: Object.fromEntries(OPEX.map((o) => [o.id, o.budget])) as Record<OpexId, number>,
    wells,
    events: [],
    partial: p,
  };
}

export const statusLabel: Record<WellStatus, string> = {
  flowing: "Flowing",
  limited: "Choked back",
  tripped: "Tripped",
  starting: "Bean-up",
  shut: "Shut in",
};
