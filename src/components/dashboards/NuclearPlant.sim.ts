export type Scenario = "steady" | "load" | "trip" | "leak";
export type Priority = 1 | 2 | 3;
export type CsfState = "sat" | "idle" | "yellow" | "orange" | "red";

const TICK_MS = 250;
export const SPEED = 10;
export const DT = (TICK_MS / 1000) * SPEED;
/** The screen redraws twice a second and the plant steps twice per redraw, so it keeps its pace at half the drawing. */
const STEPS_PER_FRAME = 2;
export const FRAME_MS = TICK_MS * STEPS_PER_FRAME;
/** Trend samples kept: one a redraw, 5 plant seconds apart, so ten plant minutes. */
export const WINDOW = 120;
const RATED_MWE = 1150;
export const BANKS = ["SA", "SB", "SC", "SD", "A", "B", "C", "D"];
const SG_NAMES = ["A", "B", "C", "D"];

export const LIMITS = {
  powerTrip: 109,
  pzrPLowTrip: 13.0,
  pzrSi: 12.8,
  pzrPLow: 15.0,
  pzrPHigh: 16.2,
  pzrPHighTrip: 16.5,
  pzrLHighTrip: 92,
  letdownIso: 17,
  sgLowLow: 17,
  sgHighHigh: 78,
  contHi1: 20.7,
  radAlert: 2,
  radHigh: 10,
  subcoolLow: 10,
  steamPorv: 7.75,
  chargingHigh: 24,
  tavgDev: 1.7,
};

const LOAD_TARGET = 60;
const LOAD_RATE = 5 / 60;
const LOAD_RETURN_AT = 11 * 60;
const RUPTURE_AT = 210;
const ISOLATE_AFTER = 60;
const NO_LOAD_TAVG = 291.7;
const FULL_LOAD_RISE = 15.3;
const PZR_SET = 15.51;
/** The shift starts on the last day of the real unit history, 23 December 2026, with McGuire 1 at 100%. */
const CLOCK_START = Date.UTC(2026, 11, 23, 8, 50, 0);
const RESTORE_S = 60;
const LEAK_FADE_S = 10;

export interface Sample {
  tick: number;
  label: string;
  marker: string | null;
  power: number;
  steam: number;
  demand: number;
  mwe: number;
  thot: number;
  tavg: number;
  tcold: number;
  tref: number;
  pzrP: number;
  pzrL: number;
  pzrProg: number;
  sg: number[];
}

export interface Alarm {
  id: string;
  priority: Priority;
  tag: string;
  text: string;
  value: string;
  time: string;
  raised: number;
  active: boolean;
  acked: boolean;
}

export interface Plant {
  tick: number;
  scenario: Scenario;
  since: number;
  demand: number;
  load: number;
  turbineTripped: boolean;
  breaker: boolean;
  tripped: boolean;
  tripAt: number;
  tripCause: string | null;
  si: boolean;
  siAt: number;
  feedIsolated: boolean;
  afw: boolean;
  sgcIsolated: boolean;
  ruptured: boolean;
  power: number;
  thermal: number;
  sur: number;
  rods: number[];
  tref: number;
  tavg: number;
  thot: number;
  tcold: number;
  pzrP: number;
  pzrL: number;
  pzrProg: number;
  inv: number;
  charging: number;
  letdown: number;
  leak: number;
  siFlow: number;
  sgInv: number[];
  sgOff: number[];
  sg: number[];
  steamP: number;
  steam: number;
  afwFlow: number;
  mwe: number;
  contP: number;
  rad: number;
  subcool: number;
  marker: string | null;
  restore: Restore | null;
  history: Sample[];
  alarms: Alarm[];
}

const BLEND = [
  "demand",
  "load",
  "power",
  "thermal",
  "sur",
  "tref",
  "tavg",
  "thot",
  "tcold",
  "pzrP",
  "pzrL",
  "pzrProg",
  "inv",
  "charging",
  "letdown",
  "leak",
  "siFlow",
  "steamP",
  "steam",
  "afwFlow",
  "mwe",
  "contP",
  "rad",
  "subcool",
] as const;
const BLEND_ARRAYS = ["rods", "sgInv", "sgOff", "sg"] as const;

type Blend = Record<(typeof BLEND)[number], number> & Record<(typeof BLEND_ARRAYS)[number], number[]>;

interface Restore {
  from: Blend;
  t: number;
  label: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const relax = (tau: number) => 1 - Math.exp(-DT / tau);

function noise(tick: number, channel: number): number {
  let h = Math.imul(tick + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(channel + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5;
}

const TSAT: [number, number][] = [
  [5, 263.9],
  [6, 275.6],
  [7, 285.8],
  [8, 295.0],
  [9, 303.3],
  [10, 311.0],
  [11, 318.1],
  [12, 324.7],
  [13, 330.9],
  [14, 336.7],
  [15, 342.2],
  [16, 347.4],
  [17, 352.3],
];

function tsat(mpa: number): number {
  const p = clamp(mpa, TSAT[0][0], TSAT[TSAT.length - 1][0]);
  const i = Math.min(TSAT.length - 2, Math.floor(p - TSAT[0][0]));
  const [p0, t0] = TSAT[i];
  const [p1, t1] = TSAT[i + 1];
  return t0 + ((p - p0) * (t1 - t0)) / (p1 - p0);
}

const program = (tavg: number) => 25 + clamp((tavg - NO_LOAD_TAVG) / FULL_LOAD_RISE, 0, 1.1) * 36.5;
export const rodLimit = (power: number) => 70 + 0.9 * power;

export function clockOf(tick: number): string {
  return new Date(CLOCK_START + tick * DT * 1000).toISOString().slice(11, 19);
}

function sampleOf(p: Plant): Sample {
  return {
    tick: p.tick,
    label: clockOf(p.tick),
    marker: p.marker,
    power: p.power,
    steam: p.steam,
    demand: p.turbineTripped ? 0 : p.demand,
    mwe: p.mwe,
    thot: p.thot,
    tavg: p.tavg,
    tcold: p.tcold,
    tref: p.tref,
    pzrP: p.pzrP,
    pzrL: p.pzrL,
    pzrProg: p.pzrProg,
    sg: [...p.sg],
  };
}

function initial(): Plant {
  return {
    tick: 0,
    scenario: "steady",
    since: 0,
    demand: 100,
    load: 100,
    turbineTripped: false,
    breaker: true,
    tripped: false,
    tripAt: 0,
    tripCause: null,
    si: false,
    siAt: 0,
    feedIsolated: false,
    afw: false,
    sgcIsolated: false,
    ruptured: false,
    power: 100,
    thermal: 100,
    sur: 0,
    rods: [228, 228, 228, 228, 228, 228, 228, 215],
    tref: 307,
    tavg: 307,
    thot: 323.5,
    tcold: 290.5,
    pzrP: PZR_SET,
    pzrL: 61.5,
    pzrProg: 61.5,
    inv: 0,
    charging: 20,
    letdown: 20,
    leak: 0,
    siFlow: 0,
    sgInv: [50, 50, 50, 50],
    sgOff: [0, 0, 0, 0],
    sg: [50, 50, 50, 50],
    steamP: 6.9,
    steam: 100,
    afwFlow: 0,
    mwe: RATED_MWE,
    contP: 0.8,
    rad: 0.12,
    subcool: tsat(PZR_SET) - 323.5,
    marker: null,
    restore: null,
    history: [],
    alarms: [],
  };
}

/** Trends keep one sample a redraw, and every sample that carries an event marker. */
function record(history: Sample[], p: Plant, sample: Sample): Sample[] {
  if (p.tick % STEPS_PER_FRAME !== 0 && !sample.marker) return history;
  return [...history.slice(history.length >= WINDOW ? 1 : 0), sample];
}

export function createPlant(): Plant {
  let p = initial();
  for (let i = 0; i < WINDOW * STEPS_PER_FRAME; i += 1) p = step(p);
  return { ...p, alarms: [] };
}

function blendOf(p: Plant): Blend {
  const out = {} as Blend;
  for (const k of BLEND) out[k] = p[k];
  for (const k of BLEND_ARRAYS) out[k] = [...p[k]];
  return out;
}

export function stopScenario(prev: Plant): Plant {
  if (prev.scenario === "steady") return prev;
  if (prev.scenario === "load" && !prev.tripped) return { ...prev, scenario: "steady", since: 0, demand: 100, marker: "Load follow off" };
  const label = prev.scenario === "leak" ? "Leak isolated" : "Trip reset";
  return { ...prev, scenario: "steady", since: 0, restore: { from: blendOf(prev), t: 0, label }, marker: label };
}

function restoring(prev: Plant): Plant {
  const restore = prev.restore as Restore;
  const t = restore.t + DT;
  const x = Math.min(1, t / RESTORE_S);
  const k = x * x * (3 - 2 * x);
  const goal = initial();
  const p: Plant = {
    ...prev,
    tick: prev.tick + 1,
    since: prev.since + DT,
    turbineTripped: false,
    breaker: true,
    tripped: false,
    tripAt: 0,
    tripCause: null,
    si: false,
    siAt: 0,
    feedIsolated: false,
    afw: false,
    sgcIsolated: false,
    ruptured: false,
    restore: x >= 1 ? null : { ...restore, t },
  };
  for (const key of BLEND) p[key] = restore.from[key] + (goal[key] - restore.from[key]) * k;
  for (const key of BLEND_ARRAYS) p[key] = restore.from[key].map((v, i) => v + (goal[key][i] - v) * k);
  p.rods = p.rods.map(Math.round);
  const events = prev.marker ? [prev.marker] : [];
  p.marker = null;
  p.history = record(prev.history, p, sampleOf({ ...p, marker: events.at(-1) ?? null }));
  p.alarms = updateAlarms(prev.alarms, p);
  return p;
}

export function startScenario(prev: Plant, scenario: Scenario): Plant {
  if (scenario === "steady") {
    const fresh = initial();
    return {
      ...fresh,
      tick: prev.tick,
      history: prev.history,
      marker: "Reset",
      alarms: [],
    };
  }
  const marker = scenario === "load" ? "Load follow" : scenario === "trip" ? "Turbine trip" : "Tube leak";
  return { ...prev, scenario, since: 0, marker, restore: null };
}

export function step(prev: Plant): Plant {
  if (prev.restore) return restoring(prev);
  const p: Plant = {
    ...prev,
    rods: [...prev.rods],
    sgInv: [...prev.sgInv],
    sgOff: [...prev.sgOff],
    sg: [...prev.sg],
    marker: prev.marker,
  };
  p.tick += 1;
  p.since += DT;
  const n = (k: number) => noise(p.tick, k);
  const events: string[] = prev.marker ? [prev.marker] : [];

  if (p.scenario === "load") {
    p.demand = p.since < LOAD_RETURN_AT ? LOAD_TARGET : 100;
    if (p.since >= LOAD_RETURN_AT && p.load >= 99.95) {
      p.scenario = "steady";
      p.load = 100;
    }
  }

  if (p.scenario === "trip" && !p.turbineTripped) p.turbineTripped = true;

  if (p.scenario === "leak") {
    if (!p.ruptured && p.since >= RUPTURE_AT) {
      p.ruptured = true;
      events.push("Tube rupture");
    }
    const drive = Math.max(0, p.pzrP - p.steamP);
    const full = 110 * Math.sqrt(drive / 8.6);
    p.leak = p.ruptured ? Math.min(full, prev.leak + 22 * DT) : Math.min(1, p.since / 90) * 4.8;
    if (p.tripped && !p.sgcIsolated && p.tick * DT - p.tripAt >= ISOLATE_AFTER) {
      p.sgcIsolated = true;
    }
  } else if (p.leak > 0) {
    p.leak = p.leak < 0.02 ? 0 : p.leak * Math.exp(-DT / LEAK_FADE_S);
  }

  if (p.turbineTripped) {
    p.load = 0;
    if (p.breaker) p.breaker = false;
  } else {
    p.load += clamp(p.demand - p.load, -LOAD_RATE * DT, LOAD_RATE * DT);
  }

  if (!p.tripped) {
    let cause: string | null = null;
    if (p.turbineTripped && prev.load > 50) cause = "Turbine trip above P-9";
    else if (prev.pzrP < LIMITS.pzrPLowTrip) cause = "Pressuriser pressure low";
    else if (prev.power > LIMITS.powerTrip) cause = "Power range high flux";
    else if (Math.min(...prev.sg) < LIMITS.sgLowLow) cause = "SG low-low level";
    else if (prev.pzrL > LIMITS.pzrLHighTrip) cause = "Pressuriser level high";
    if (cause) {
      p.tripped = true;
      p.tripAt = p.tick * DT;
      p.tripCause = cause;
      p.power = 4.5;
      p.turbineTripped = true;
      p.breaker = false;
      p.load = 0;
      p.steamP = prev.steamP + 0.95;
      events.push("Reactor trip");
    }
  }

  if (!p.tripped) {
    p.power = clamp(p.power + (p.load - p.power) * relax(20) + n(1) * 0.12, 0, 120);
    p.thermal = p.power;
    p.sur = n(2) * 0.02;
    const target = clamp(215 - (100 - p.load) * 1.1, 0, 228);
    p.rods[7] = Math.round(p.rods[7] + clamp(target - p.rods[7], -2, 2));
  } else {
    const after = p.tick * DT - p.tripAt;
    if (after > 0) p.power = Math.max(2e-6, prev.power * Math.exp(-DT / 80) * (1 + n(1) * 0.02));
    p.thermal = 7 * Math.pow(1 + after / 10, -0.28);
    p.sur = after > 0 ? (Math.log10(p.power) - Math.log10(prev.power)) / (DT / 60) : -9.99;
    p.rods = p.rods.map(() => 0);
  }

  p.tref = NO_LOAD_TAVG + (FULL_LOAD_RISE * p.load) / 100;
  const tavgTarget = p.tripped ? NO_LOAD_TAVG : p.tref + 0.35 * (p.power - p.load);
  p.tavg += (tavgTarget - p.tavg) * relax(p.tripped ? 25 : 6) + n(3) * 0.03;
  const rise = (33 * p.thermal) / 100;
  p.thot = p.tavg + rise / 2;
  p.tcold = p.tavg - rise / 2;

  p.pzrProg = program(p.tavg);
  p.letdown = prev.pzrL < LIMITS.letdownIso ? 0 : 20;
  p.charging = clamp(20 - p.inv * 6, 8, 42);
  if (!p.si && prev.pzrP < LIMITS.pzrSi) {
    p.si = true;
    p.siAt = p.tick * DT;
  }
  const pumps = p.si ? clamp((p.tick * DT - p.siAt - 20) / 40, 0, 1) : 0;
  p.siFlow = pumps * clamp((13.4 - prev.pzrP) * 45, 0, 160) * clamp((62 - prev.pzrL) / 12, 0, 1);
  const net = p.charging - p.letdown - p.leak + p.siFlow;
  p.inv = clamp(p.inv + (net / 1100) * DT, -70, 40);
  p.pzrL = clamp(p.pzrProg + p.inv + n(4) * 0.15, 0, 100);
  const dLevel = p.pzrL - prev.pzrL;
  const heaters = clamp((PZR_SET - prev.pzrP) * 0.03, -0.03, 0.006);
  const loss = (p.leak / 110) * 0.02;
  p.pzrP = clamp(prev.pzrP + 0.045 * dLevel + (heaters - loss) * DT + n(5) * 0.004, 5, 17.2);

  const dumps = p.tripped ? clamp(p.thermal, 0, 40) : 0;
  p.steam = p.turbineTripped ? dumps : p.load * (1 + n(6) * 0.004);
  const dSteam = p.steam - prev.steam;
  if (p.tripped && p.tavg < 295 && !p.feedIsolated) {
    p.feedIsolated = true;
  }
  if (!p.afw && (p.feedIsolated || Math.min(...prev.sg) < LIMITS.sgLowLow)) p.afw = true;
  let afwTotal = 0;
  for (let i = 0; i < 4; i += 1) {
    const isolated = i === 2 && p.sgcIsolated;
    p.sgOff[i] = p.sgOff[i] * Math.exp(-DT / 600) + 0.36 * dSteam;
    let feed: number;
    if (!p.feedIsolated) feed = p.tripped ? p.steam + clamp((50 - prev.sg[i]) * 0.3, 0, 4) : p.steam + clamp((50 - prev.sg[i]) * 0.8, -10, 10);
    else if (p.afw && !isolated) feed = clamp(p.steam + (38 - prev.sg[i]) * 0.25, 0, 5.5);
    else feed = 0;
    if (p.feedIsolated) afwTotal += feed * 17.1;
    const out = isolated ? 0 : p.steam;
    const leakIn = i === 2 ? p.leak / 12 : 0;
    p.sgInv[i] = clamp(p.sgInv[i] + (feed + leakIn - out) * 0.012 * DT, 0, 100);
    p.sg[i] = clamp(p.sgInv[i] + p.sgOff[i] + n(10 + i) * 0.25, 0, 100);
  }
  p.afwFlow = afwTotal;

  const spTarget = p.turbineTripped ? 7.6 : 7.6 - (0.7 * p.load) / 100;
  p.steamP += (spTarget - p.steamP) * relax(p.turbineTripped ? 30 : 20) + n(7) * 0.004;
  p.mwe = p.breaker ? Math.max(0, (RATED_MWE * p.load) / 100 + n(8) * 2.5) : 0;
  p.contP = 0.8 + 0.12 * Math.sin((p.tick * DT) / 900) + n(9) * 0.03;
  p.rad += (0.12 + p.leak * 0.45 - p.rad) * relax(15);
  p.subcool = tsat(p.pzrP) - p.thot;

  p.marker = null;
  p.history = record(prev.history, p, sampleOf({ ...p, marker: events.at(-1) ?? null }));
  p.alarms = updateAlarms(prev.alarms, p);
  return p;
}

interface AlarmDef {
  id: string;
  priority: Priority;
  tag: string;
  text: string;
  when: (p: Plant) => boolean;
  value: (p: Plant) => string;
}

const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);
const worstSg = (p: Plant, high: boolean) => {
  const i = p.sg.indexOf(high ? Math.max(...p.sg) : Math.min(...p.sg));
  return `SG ${SG_NAMES[i]} ${f1(p.sg[i])}%`;
};

const ALARMS: AlarmDef[] = [
  { id: "rx-trip", priority: 1, tag: "RPS-TRIP", text: "Reactor trip", when: (p) => p.tripped, value: (p) => p.tripCause ?? "" },
  { id: "si", priority: 1, tag: "ESF-SI", text: "Safety injection actuated", when: (p) => p.si, value: (p) => `${Math.round(p.siFlow)} m³/h` },
  { id: "msl-rad", priority: 1, tag: "RM-MSL-C", text: "Main steam line radiation high", when: (p) => p.rad > LIMITS.radHigh, value: (p) => `${f1(p.rad)} µSv/h` },
  { id: "sg-hh", priority: 1, tag: "SG-L-HH", text: "SG level high-high", when: (p) => Math.max(...p.sg) > LIMITS.sgHighHigh, value: (p) => worstSg(p, true) },
  { id: "turb-trip", priority: 1, tag: "TG-TRIP", text: "Turbine trip", when: (p) => p.turbineTripped, value: () => "Stop valves shut" },
  { id: "pzr-p-lo", priority: 2, tag: "PZR-P-LO", text: "Pressuriser pressure low", when: (p) => p.pzrP < LIMITS.pzrPLow, value: (p) => `${f2(p.pzrP)} MPa` },
  { id: "pzr-l-dev", priority: 2, tag: "PZR-L-DEV", text: "Pressuriser level below program", when: (p) => p.pzrL < p.pzrProg - 5, value: (p) => `${f1(p.pzrL)}%` },
  { id: "sg-ll", priority: 2, tag: "SG-L-LL", text: "SG level low-low", when: (p) => Math.min(...p.sg) < LIMITS.sgLowLow, value: (p) => worstSg(p, false) },
  { id: "cae-rad", priority: 2, tag: "RM-CAE", text: "Condenser air ejector radiation", when: (p) => p.rad > LIMITS.radAlert, value: (p) => `${f1(p.rad)} µSv/h` },
  { id: "subcool", priority: 2, tag: "RCS-SUBC", text: "Subcooling margin low", when: (p) => p.subcool < LIMITS.subcoolLow, value: (p) => `${f1(p.subcool)} °C` },
  { id: "gen-bkr", priority: 2, tag: "GEN-BKR", text: "Generator breaker open", when: (p) => !p.breaker, value: () => "0 MWe" },
  { id: "rods-bot", priority: 3, tag: "DRPI-RB", text: "Rods on bottom", when: (p) => p.tripped, value: () => "0 steps" },
  { id: "afw", priority: 3, tag: "AFW-RUN", text: "Auxiliary feedwater running", when: (p) => p.afw, value: (p) => `${Math.round(p.afwFlow)} m³/h` },
  { id: "fw-iso", priority: 3, tag: "FW-ISO", text: "Main feedwater isolated", when: (p) => p.feedIsolated, value: () => "Low Tavg" },
  { id: "chg-hi", priority: 3, tag: "CVCS-CHG", text: "Charging flow high", when: (p) => p.charging > LIMITS.chargingHigh, value: (p) => `${f1(p.charging)} m³/h` },
  { id: "tavg-dev", priority: 3, tag: "RCS-TAVG", text: "Tavg–Tref deviation", when: (p) => !p.tripped && Math.abs(p.tavg - p.tref) > LIMITS.tavgDev, value: (p) => `${f1(p.tavg - p.tref)} °C` },
  { id: "ltdn-iso", priority: 3, tag: "CVCS-LTDN", text: "Letdown isolated", when: (p) => p.letdown === 0, value: (p) => `Level ${f1(p.pzrL)}%` },
  { id: "sgc-iso", priority: 3, tag: "MSIV-C", text: "SG C isolated", when: (p) => p.sgcIsolated, value: () => "MSIV shut" },
];

function updateAlarms(prev: Alarm[], p: Plant): Alarm[] {
  const time = clockOf(p.tick);
  const next: Alarm[] = [];
  const byId = new Map(prev.map((a) => [a.id, a]));
  for (const def of ALARMS) {
    const on = def.when(p);
    const old = byId.get(def.id);
    if (on) {
      if (old && old.active) next.push({ ...old, value: def.value(p) });
      else next.push({ id: def.id, priority: def.priority, tag: def.tag, text: def.text, value: def.value(p), time, raised: p.tick, active: true, acked: false });
    } else if (old && !old.acked) {
      next.push(old.active ? { ...old, active: false } : old);
    }
  }
  return next.sort((a, b) => a.priority - b.priority || b.raised - a.raised);
}

export function acknowledge(alarms: Alarm[], id?: string): Alarm[] {
  return alarms.map((a) => (id === undefined || a.id === id ? { ...a, acked: true } : a)).filter((a) => a.active || !a.acked);
}

export interface Csf {
  key: string;
  name: string;
  state: CsfState;
  detail: string;
}

export function safetyFunctions(p: Plant): Csf[] {
  const flux = p.power < 0.1 ? p.power.toExponential(0) : p.power < 10 ? p.power.toFixed(1) : p.power.toFixed(0);
  const subcrit: Csf = p.tripped
    ? { key: "sub", name: "Subcriticality", state: p.power >= 5 ? "red" : p.sur > 0 ? "yellow" : "sat", detail: `Flux ${flux}%, SUR ${p.sur.toFixed(2)}` }
    : { key: "sub", name: "Subcriticality", state: "idle", detail: "Reactor at power" };
  const cooling: Csf = {
    key: "cool",
    name: "Core cooling",
    state: p.subcool < 0 ? "orange" : p.subcool < LIMITS.subcoolLow ? "yellow" : "sat",
    detail: `Subcooling ${p.subcool.toFixed(1)} °C`,
  };
  const minSg = Math.min(...p.sg);
  const maxSg = Math.max(...p.sg);
  const heat: Csf = {
    key: "heat",
    name: "Heat sink",
    state:
      minSg < 6 && p.afwFlow < 100 && p.feedIsolated ? "red" : maxSg > LIMITS.sgHighHigh || p.steamP > LIMITS.steamPorv ? "yellow" : "sat",
    detail: maxSg > LIMITS.sgHighHigh ? `SG ${SG_NAMES[p.sg.indexOf(maxSg)]} ${maxSg.toFixed(0)}% NR` : p.steamP > LIMITS.steamPorv ? `Steam ${p.steamP.toFixed(2)} MPa` : p.feedIsolated ? `AFW ${Math.round(p.afwFlow)} m³/h` : "Main feedwater",
  };
  const integrity: Csf = { key: "int", name: "RCS integrity", state: "sat", detail: `Cold leg ${p.tcold.toFixed(1)} °C` };
  const containment: Csf = {
    key: "cont",
    name: "Containment",
    state: p.contP > LIMITS.contHi1 ? "orange" : "sat",
    detail: `${p.contP.toFixed(1)} kPa(g)`,
  };
  const inventory: Csf = {
    key: "inv",
    name: "Inventory",
    state: p.pzrL < LIMITS.letdownIso || p.pzrL > LIMITS.pzrLHighTrip ? "yellow" : "sat",
    detail: `Pressuriser ${p.pzrL.toFixed(0)}%`,
  };
  return [subcrit, cooling, heat, integrity, containment, inventory];
}
