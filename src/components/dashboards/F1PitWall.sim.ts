import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";

/**
 * A fictional 57-lap grand prix at Valcrest, one tick every 500 ms.
 *
 * Every car moves sector by sector. When a car starts a sector the model plans how long it
 * will take from its car pace, tyre compound and age, fuel load and the track status, then
 * checks the car ahead: a faster car either passes or is held up in its dirty air, and under
 * the safety car the field closes up. Every boundary crossing is recorded, so the race trace,
 * the sector matrix, the pace spread and a replay of any lap all come from the same timings.
 *
 * The two Vantor cars also carry live tyre and brake temperatures and an energy store.
 */

export const LAPS = 57;
export const SECTORS = 3;
export const TICK_MS = 500;
/** Race seconds per tick: five times real time while live, ten times during the scenario. */
const LIVE_STEP = 2.5;
const SCENARIO_STEP = 5;
export const SEED = 20261213;
export const LIVE_FROM = 22;
export const RACE_NAME = "Valcrest Grand Prix";
/** Lights out at 15:00 local time. */
export const START_SEC = 15 * 3600;
const DAY_START_SEC = 8 * 3600;

const SHARE = [0.3, 0.38, 0.32] as const;
const BASE = 89.3;
const FUEL = 0.055;
const EVO = 0.006;
export const SC_LAP = 128;
/** Seconds the gap to the car ahead shrinks each sector while the safety car bunches the field. */
const SC_CLOSE = 2.4;
const VSC_FACTOR = 1.4;
const STILL = 2.4;
const BATTERY_MJ = 4;

export type Track = "green" | "yellow" | "vsc" | "sc" | "red";
export const TRACK_LABEL: Record<Track, string> = { green: "Green", yellow: "Yellow", vsc: "VSC", sc: "Safety car", red: "Red flag" };
export const TRACK_STATUS: Record<Track, Status> = { green: "normal", yellow: "watch", vsc: "watch", sc: "critical", red: "critical" };
/** Time lost driving through the pit lane, on top of the stop itself. Smaller when the field is slowed. */
const LANE: Record<Track, number> = { green: 19.2, yellow: 19.2, vsc: 13.5, sc: 10.8, red: 0 };

export type Compound = "S" | "M" | "H" | "I" | "W";
export interface CompoundSpec {
  name: string;
  offset: number;
  deg: number;
  life: number;
  window: [number, number];
}
export const COMPOUNDS: Record<Compound, CompoundSpec> = {
  S: { name: "Soft", offset: -0.55, deg: 0.075, life: 20, window: [90, 110] },
  M: { name: "Medium", offset: 0, deg: 0.05, life: 32, window: [95, 115] },
  H: { name: "Hard", offset: 0.45, deg: 0.03, life: 45, window: [100, 120] },
  I: { name: "Intermediate", offset: 4.5, deg: 0.06, life: 30, window: [60, 80] },
  W: { name: "Wet", offset: 8, deg: 0.05, life: 35, window: [45, 65] },
};
export const BRAKE_WINDOW: [number, number] = [400, 1000];

interface Team {
  name: string;
  pace: number;
}

const TEAMS: Team[] = [
  { name: "Vantor Racing", pace: 0.1 },
  { name: "Solenne", pace: 0 },
  { name: "Meridian GP", pace: 0.2 },
  { name: "Halcyon", pace: 0.55 },
  { name: "Corvid Motorsport", pace: 0.82 },
  { name: "Altair", pace: 0.98 },
  { name: "Brightwater", pace: 1.22 },
  { name: "Kestrel", pace: 1.42 },
  { name: "Tessaro", pace: 1.62 },
  { name: "Polaris", pace: 1.84 },
  { name: "Nordlys", pace: 2.05 },
];

export interface Driver {
  name: string;
  short: string;
  code: string;
  no: number;
  team: number;
  skill: number;
}

const ROSTER: [string, string, number, number][] = [
  ["Elias Brandt", "BRT", 7, -0.14],
  ["Noa Calloway", "CAL", 23, 0.12],
  ["Rafael Okoye", "OKO", 4, -0.06],
  ["Jonas Ekholm", "EKH", 11, 0.1],
  ["Theo Marchetti", "MCH", 16, -0.04],
  ["Kai Nakamura", "NKM", 8, 0.08],
  ["Luca Ferrand", "FRD", 31, 0],
  ["Sami Haddad", "HAD", 19, 0.07],
  ["Mateo Ruiz", "RUI", 27, -0.02],
  ["Owen Pryce", "PRY", 5, 0.09],
  ["Felix Varga", "VAR", 12, 0.02],
  ["Ines Moreau", "MOR", 3, 0.04],
  ["Arjun Mehta", "MEH", 21, -0.03],
  ["Dario Conti", "CON", 9, 0.08],
  ["Hugo Lambert", "LAM", 14, 0.01],
  ["Ren Takeda", "TAK", 28, 0.05],
  ["Paolo Benedetti", "BEN", 6, -0.01],
  ["Yusuf Demir", "DEM", 30, 0.09],
  ["Liam Kerr", "KER", 17, 0.03],
  ["Mateus Rocha", "ROC", 2, 0.06],
  ["Anders Holm", "HOL", 25, 0.02],
  ["Tomas Novak", "NOV", 10, 0.07],
];

export const DRIVERS: Driver[] = ROSTER.map(([name, code, no, skill], i) => ({ name, short: name.split(" ")[1], code, no, team: Math.floor(i / 2), skill }));
/** Car indices of the two Vantor cars, driver A and driver B. */
export const OURS = [0, 1] as const;
interface Stint {
  c: Compound;
  /** First lap on this set. */
  from: number;
  /** Last lap on this set, null while it is still running. */
  to: number | null;
}

interface PlannedStop {
  lap: number;
  c: Compound;
}

export interface PitStop {
  id: string;
  car: number;
  lap: number;
  /** Race time at the pit lane timing line. */
  t: number;
  still: number;
  loss: number;
  from: Compound;
  to: Compound;
  before: number;
  after: number | null;
  under: Track;
}

export interface Car {
  i: number;
  /** Sectors completed, with the fraction of the one in progress. */
  d: number;
  /** Race time at each boundary crossed. Index 0 is the start. */
  cross: number[];
  /** Planned length of the sector in progress, in seconds. */
  st: number;
  age: number;
  stints: Stint[];
  plan: PlannedStop[];
  /** 1 boxes at the end of this lap, 2 is in the pit lane on the out-lap. */
  pit: 0 | 1 | 2;
  penalty: number;
  out: number | null;
  outT: number | null;
  done: boolean;
}

interface Period {
  s: Track;
  from: number;
  to: number | null;
  lap: number;
}

interface Note {
  id: string;
  t: number;
  lap: number;
  status: Status;
  title: string;
  detail: string;
  car?: number;
  pit?: string;
}

export interface Weather {
  t: number;
  air: number;
  track: number;
  rain: number;
}

export interface Window {
  open: boolean;
  text: string;
}

/** What a Vantor car looked like as it finished a lap, kept for replay and the KPI trends. */
export interface Snap {
  lap: number;
  t: number;
  pos: number;
  ahead: number | null;
  behind: number | null;
  last: number;
  best: number;
  c: Compound;
  age: number;
  soc: number;
  window: Window;
  tyre: number[];
  brake: number[];
  track: Track;
}

export interface Energy {
  lap: number;
  brake: number;
  coast: number;
  deploy: number;
  soc: number;
}

interface TeamCar {
  car: number;
  /** Surface temperature, inner, middle and outer for FL, FR, RL, RR. */
  tyre: number[];
  /** Disc temperature, FL, FR, RL, RR. */
  brake: number[];
  soc: number;
  socLap: number;
  energy: Energy[];
  snaps: Snap[];
  tyreStatus: Status;
  brakeStatus: Status;
  /** Ticks a different status has held, so a reading on the edge does not flap. */
  tyreHold: number;
  brakeHold: number;
  windowOpen: boolean;
  lowBattery: boolean;
}

export interface Race {
  seed: number;
  tick: number;
  t: number;
  step: number;
  cars: Car[];
  track: Track;
  periods: Period[];
  yellow: { sector: number; until: number } | null;
  /** Leader boundary at which the safety car comes in. */
  scEnd: number | null;
  vscAt: number | null;
  vscEnd: number | null;
  script: { scAt: number; scEnd: number } | null;
  lockUntil: number;
  team: TeamCar[];
  wx: Weather[];
  notes: Note[];
  pits: PitStop[];
  penalties: { id: string; car: number; lap: number; t: number; secs: number }[];
  fastest: { car: number; lap: number; time: number } | null;
  finishedAt: number | null;
  wxAt: number;
  noteSeq: number;
  /** Car and lap of the one scripted retirement. */
  retire: [number, number] | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

export function clock(t: number): string {
  const s = Math.floor(START_SEC + t);
  const h = Math.floor(s / 3600) % 24;
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

/** Lap time as 1:31.482. */
export function lapClock(s: number): string {
  if (!Number.isFinite(s) || s <= 0) return "No time";
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest.toFixed(3).padStart(6, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Reading the timings                                                 */
/* ------------------------------------------------------------------ */

/** Index of the last boundary the car had crossed by time T, or -1. */
export function boundaryAt(c: Car, T: number): number {
  const x = c.cross;
  if (x.length === 0 || x[0] > T) return -1;
  let lo = 0;
  let hi = x.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (x[mid] <= T) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Distance in sectors at time T, interpolated between crossings. */
export function distAt(c: Car, T: number, now: number): number {
  if (T >= now) return c.d;
  const k = boundaryAt(c, T);
  if (k < 0) return 0;
  const next = c.cross[k + 1];
  if (next === undefined) {
    const span = now - c.cross[k];
    return span > 0 ? k + (c.d - k) * ((T - c.cross[k]) / span) : k;
  }
  return k + (T - c.cross[k]) / (next - c.cross[k]);
}

const outBy = (c: Car, T: number) => c.outT !== null && c.outT <= T;

/** Car indices in race order at time T. */
export function orderAt(r: Race, T: number): number[] {
  const rows = r.cars.map((c) => {
    const d = distAt(c, T, r.t);
    const k = Math.floor(d);
    return { i: c.i, d, out: outBy(c, T), last: c.cross[k] ?? 0 };
  });
  rows.sort((a, b) => {
    if (a.out !== b.out) return a.out ? 1 : -1;
    if (Math.abs(a.d - b.d) > 1e-9) return b.d - a.d;
    return a.last - b.last;
  });
  return rows.map((x) => x.i);
}

const lapOf = (d: number) => Math.min(LAPS, Math.floor(d / SECTORS) + 1);

export function lapTime(c: Car, lap: number): number | null {
  const a = c.cross[(lap - 1) * SECTORS];
  const b = c.cross[lap * SECTORS];
  return a === undefined || b === undefined ? null : b - a;
}

/** Track status at time T. */
export function trackAt(r: Race, T: number): Track {
  for (let i = r.periods.length - 1; i >= 0; i--) if (r.periods[i].from <= T) return r.periods[i].s;
  return "green";
}

/** True if the lap ran entirely under green or a local yellow and the car was not in the pits. */
export function cleanLap(r: Race, c: Car, lap: number): boolean {
  if (lap < 2) return false;
  const a = c.cross[(lap - 1) * SECTORS];
  const b = c.cross[lap * SECTORS];
  if (a === undefined || b === undefined) return false;
  for (const p of r.periods) {
    if (p.s !== "sc" && p.s !== "vsc" && p.s !== "red") continue;
    const end = p.to ?? Infinity;
    if (p.from < b && end > a) return false;
  }
  for (const p of r.pits) if (p.car === c.i && (p.lap === lap || p.lap + 1 === lap)) return false;
  return true;
}

/* ------------------------------------------------------------------ */
/* Setting up                                                          */
/* ------------------------------------------------------------------ */

function planFor(i: number, rand: () => number): { start: Compound; plan: PlannedStop[] } {
  if (i === OURS[0]) return { start: "H", plan: [{ lap: 38, c: "M" }] };
  if (i === OURS[1]) return { start: "M", plan: [{ lap: 24, c: "H" }] };
  // The front-running rivals split their strategies, so the safety car helps some and not others.
  if (i === 2) return { start: "H", plan: [{ lap: 36, c: "M" }] };
  if (i === 3) return { start: "M", plan: [{ lap: 24, c: "H" }] };
  if (i === 4) return { start: "M", plan: [{ lap: 25, c: "H" }] };
  if (i === 5) return { start: "S", plan: [{ lap: 16, c: "H" }] };
  const x = rand();
  const lap = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  if (x < 0.45) return { start: "M", plan: [{ lap: lap(21, 29), c: "H" }] };
  if (x < 0.7) return { start: "S", plan: [{ lap: lap(14, 19), c: "H" }] };
  if (x < 0.85) return { start: "H", plan: [{ lap: lap(32, 40), c: "M" }] };
  return {
    start: "S",
    plan: [
      { lap: lap(13, 16), c: "M" },
      { lap: lap(36, 40), c: "S" },
    ],
  };
}

function initialWeather(seed: number): Weather[] {
  const rand = rng(seed + 77);
  const out: Weather[] = [];
  let rain = 8;
  for (let s = DAY_START_SEC; s < START_SEC; s += 300) {
    const h = s / 3600;
    const sun = Math.max(0, Math.sin(((h - 7) / 12) * Math.PI));
    rain = clamp(rain + (rand() - 0.5) * 2, 3, 18);
    out.push({ t: s - START_SEC, air: 15.5 + sun * 10 + (rand() - 0.5) * 0.4, track: 16 + sun * 27 + (rand() - 0.5) * 0.8, rain });
  }
  return out;
}

function teamCar(car: number): TeamCar {
  return {
    car,
    tyre: [96, 94, 91, 101, 98, 95, 94, 92, 90, 99, 97, 94],
    brake: [720, 740, 610, 630],
    soc: 62,
    socLap: 62,
    energy: [],
    snaps: [],
    tyreStatus: "normal",
    brakeStatus: "normal",
    tyreHold: 0,
    brakeHold: 0,
    windowOpen: false,
    lowBattery: false,
  };
}

/** A fresh race, run quickly up to `untilLap` (a leader lap, fractional) so there is history to show. */
export function createRace(seed: number, untilLap: number, scenario = false): Race {
  const rand = rng(seed);
  const grid = DRIVERS.map((d, i) => ({ i, q: TEAMS[d.team].pace + d.skill + (rand() - 0.5) * 0.5 })).sort((a, b) => a.q - b.q);
  const cars: Car[] = DRIVERS.map((_, i) => {
    const p = planFor(i, rand);
    return { i, d: 0, cross: [0], st: 0, age: 0, stints: [{ c: p.start, from: 1, to: null }], plan: p.plan, pit: 0, penalty: 0, out: null, outT: null, done: false };
  });
  // Our cars line up third and seventh, the rest by pace.
  const order = grid.map((g) => g.i).filter((i) => i !== OURS[0] && i !== OURS[1]);
  order.splice(2, 0, OURS[0]);
  order.splice(6, 0, OURS[1]);
  const r: Race = {
    seed,
    tick: 0,
    t: 0,
    step: LIVE_STEP,
    cars,
    track: "green",
    periods: [{ s: "green", from: 0, to: null, lap: 1 }],
    yellow: null,
    scEnd: null,
    vscAt: scenario ? null : 45 * SECTORS + 1,
    vscEnd: null,
    script: null,
    lockUntil: -1,
    team: OURS.map(teamCar),
    wx: initialWeather(seed),
    notes: [],
    pits: [],
    penalties: [],
    fastest: null,
    finishedAt: null,
    wxAt: 0,
    noteSeq: 0,
    // One retirement in the first stint, from the back of the grid.
    retire: [order[order.length - 1 - Math.floor(rand() * 3)], 14 + Math.floor(rand() * 4)],
  };
  // A standing start, staggered by grid slot.
  order.forEach((i, pos) => {
    cars[i].st = plannedSector(r, cars[i], 0, rand) + 2.2 + pos * 0.22;
  });
  while (leaderDist(r) < untilLap * SECTORS - SECTORS) advance(r, LIVE_STEP);
  r.notes = r.notes.slice(0, 14);
  if (scenario) {
    r.step = SCENARIO_STEP;
    r.script = { scAt: 33.1 * SECTORS, scEnd: 37 * SECTORS };
  }
  return r;
}

const leaderDist = (r: Race) => r.cars.reduce((m, c) => Math.max(m, c.out === null ? c.d : 0), 0);

/* ------------------------------------------------------------------ */
/* Stepping                                                            */
/* ------------------------------------------------------------------ */

function clone(r: Race): Race {
  return {
    ...r,
    cars: r.cars.map((c) => ({ ...c, cross: c.cross.slice(), stints: c.stints.map((s) => ({ ...s })), plan: c.plan.slice() })),
    periods: r.periods.map((p) => ({ ...p })),
    yellow: r.yellow && { ...r.yellow },
    script: r.script && { ...r.script },
    team: r.team.map((tc) => ({ ...tc, tyre: tc.tyre.slice(), brake: tc.brake.slice(), energy: tc.energy.slice(), snaps: tc.snaps.slice() })),
    wx: r.wx.slice(),
    notes: r.notes.slice(),
    pits: r.pits.map((p) => ({ ...p })),
    penalties: r.penalties.slice(),
  };
}

/** One tick. Pure: the race passed in is never changed. */
export function step(prev: Race): Race {
  if (prev.finishedAt !== null && prev.t - prev.finishedAt > 160) return createRace(prev.seed + 1, LIVE_FROM);
  const r = clone(prev);
  advance(r, r.step);
  return r;
}

/** Starts the scripted incident: lap 33, a safety car early on lap 34. */
export function scenarioRace(): Race {
  return createRace(SEED, 33.2, true);
}

/** Back to normal running after the scenario, with the race carrying on from where it is. */
export function endScript(prev: Race): Race {
  const r = clone(prev);
  r.step = LIVE_STEP;
  r.script = null;
  if (r.track === "sc" && r.scEnd !== null) r.scEnd = Math.min(r.scEnd, (Math.floor(leaderDist(r) / SECTORS) + 2) * SECTORS);
  return r;
}

function gauss(rand: () => number): number {
  return (rand() + rand() + rand() - 1.5) * 0.8;
}

/** Green-flag lap time for this car on this lap, before noise. */
function paceOf(c: Car, lap: number): number {
  const d = DRIVERS[c.i];
  const spec = COMPOUNDS[c.stints[c.stints.length - 1].c];
  const cliff = c.age > spec.life ? 0.18 * Math.pow(c.age - spec.life, 1.4) : 0;
  return BASE + TEAMS[d.team].pace + d.skill + spec.offset + spec.deg * c.age + cliff + FUEL * (LAPS - lap) - EVO * lap;
}

/** Planned time for sector index `s` (0 to 2) that the car is starting. */
function plannedSector(r: Race, c: Car, k: number, rand: () => number): number {
  const s = k % SECTORS;
  const lap = Math.floor(k / SECTORS) + 1;
  if (r.track === "sc" || r.track === "red") return SC_LAP * SHARE[s] * (1 + (rand() - 0.5) * 0.01);
  let t = paceOf(c, lap) * SHARE[s] + gauss(rand) * 0.12;
  if (rand() < 0.012) t += 0.8 + rand() * 1.4;
  if (r.track === "vsc") t *= VSC_FACTOR;
  if (r.yellow && r.yellow.sector === s) t += 1.2;
  return t;
}

function note(r: Race, status: Status, title: string, detail: string, extra: Partial<Note> = {}) {
  r.noteSeq += 1;
  const lap = lapOf(leaderDist(r));
  r.notes.unshift({ id: `n${r.seed}-${r.noteSeq}`, t: r.t, lap, status, title, detail, ...extra });
  if (r.notes.length > 40) r.notes.length = 40;
}

function setTrack(r: Race, s: Track) {
  if (r.track === s) return;
  const lap = lapOf(leaderDist(r));
  const last = r.periods[r.periods.length - 1];
  last.to = r.t;
  r.periods.push({ s, from: r.t, to: null, lap });
  const before = r.track;
  r.track = s;
  // Cars mid-sector carry on at the new pace for what is left of it.
  const rand = rng(r.seed * 31 + r.tick);
  for (const c of r.cars) {
    if (c.out !== null || c.done) continue;
    const k = Math.floor(c.d);
    const left = 1 - (c.d - k);
    if (c.pit === 2 && k % SECTORS === 0) continue;
    if (left > 0) c.st = plannedSector(r, c, k, rand);
  }
  if (s === "sc") {
    note(r, "critical", "Safety car deployed", `Lap ${lap}. The field closes up behind the safety car`);
    reopenWindows(r);
  } else if (s === "vsc") {
    note(r, "watch", "Virtual safety car", `Lap ${lap}. Every car slows to the delta time`);
    reopenWindows(r);
  } else if (s === "yellow" && r.yellow) {
    note(r, "watch", `Yellow flag in sector ${r.yellow.sector + 1}`, "Debris on the racing line");
  } else if (s === "green" && (before === "sc" || before === "vsc")) {
    note(r, "normal", before === "sc" ? "Safety car in, racing resumes" : "Virtual safety car ending", `Lap ${lap}. Green flag`);
  }
}

function reopenWindows(r: Race) {
  for (const tc of r.team) {
    const c = r.cars[tc.car];
    const left = LAPS - lapOf(c.d);
    if (c.out !== null || left < 6 || c.age < 6) continue;
    note(r, "watch", `Pit window reopened for ${DRIVERS[c.i].short}`, `A stop now costs about ${(LANE[r.track] + STILL).toFixed(0)} s instead of ${(LANE.green + STILL).toFixed(0)} s`, { car: c.i });
  }
}

function updateTrack(r: Race) {
  const lead = leaderDist(r);
  if (r.script && r.track !== "sc" && lead >= r.script.scAt && r.scEnd === null) {
    r.scEnd = r.script.scEnd;
    r.script.scAt = Infinity;
    r.yellow = null;
    setTrack(r, "sc");
    return;
  }
  if (r.track === "sc" && r.scEnd !== null && lead >= r.scEnd) {
    r.scEnd = null;
    setTrack(r, "green");
    if (r.script) {
      // Cold tyres on the restart: driver A locks up into the first braking zone.
      r.lockUntil = r.t + 30;
      note(r, "watch", `${DRIVERS[OURS[0]].short} locks the front left`, "Restart on cold tyres, flat spot risk", { car: OURS[0] });
    }
    return;
  }
  if (r.vscAt !== null && r.track === "green" && lead >= r.vscAt) {
    r.vscAt = null;
    r.vscEnd = lead + 4;
    setTrack(r, "vsc");
    return;
  }
  if (r.track === "vsc" && r.vscEnd !== null && lead >= r.vscEnd) {
    r.vscEnd = null;
    setTrack(r, "green");
    return;
  }
  if (r.track === "yellow" && r.yellow && r.t > r.yellow.until) {
    r.yellow = null;
    setTrack(r, "green");
    return;
  }
}

/** The car that crossed boundary k most recently before time tc, if any. */
function carAhead(r: Race, self: Car, k: number, tc: number): Car | null {
  let best: Car | null = null;
  for (const c of r.cars) {
    if (c === self || c.out !== null) continue;
    const x = c.cross[k];
    if (x === undefined || x > tc) continue;
    if (!best || x > best.cross[k]) best = c;
  }
  return best;
}

function positionOf(r: Race, i: number): number {
  return orderAt(r, r.t).indexOf(i) + 1;
}

function chooseCompound(c: Car, left: number, planned: Compound): Compound {
  let pick: Compound = left <= COMPOUNDS.S.life - 4 ? "S" : left <= COMPOUNDS.M.life - 3 ? "M" : planned;
  if (planned === "H" && left > COMPOUNDS.M.life - 3) pick = "H";
  const used = new Set(c.stints.map((s) => s.c));
  if (used.size === 1 && used.has(pick)) pick = pick === "H" ? "M" : "H";
  return pick;
}

/** Called as a car finishes lap `lap`. Decides on a stop and returns true if it boxes now. */
function boxNow(r: Race, c: Car, lap: number, rand: () => number): boolean {
  const left = LAPS - lap;
  if (left < 3) return false;
  const lastStop = [...r.pits].reverse().find((p) => p.car === c.i);
  const recent = lastStop !== undefined && lap - lastStop.lap < 8;
  if ((r.track === "sc" || r.track === "vsc") && !recent && left >= 5) {
    const ours = c.i === OURS[0] || c.i === OURS[1];
    const pending = c.plan.length > 0 && c.plan[0].lap - lap <= 14;
    if (ours ? c.plan.length > 0 && left >= 8 : (pending || c.age >= 16) && rand() < 0.72) {
      const planned = c.plan[0]?.c ?? (c.stints[c.stints.length - 1].c === "H" ? "M" : "H");
      c.plan = [{ lap, c: chooseCompound(c, left, planned) }, ...c.plan.slice(1)];
      return true;
    }
  }
  return c.plan.length > 0 && c.plan[0].lap <= lap;
}

function startStop(r: Race, c: Car, lap: number, tc: number, rand: () => number) {
  const planned = c.plan.shift();
  const from = c.stints[c.stints.length - 1].c;
  const to = planned ? chooseCompound(c, LAPS - lap, planned.c) : from === "H" ? "M" : "H";
  // The scripted stop is a clean one, so the scenario always tells the same story.
  const scripted = r.script !== null && (c.i === OURS[0] || c.i === OURS[1]);
  const slow = !scripted && rand() < 0.05 ? 1.6 + rand() * 3 : 0;
  const still = STILL + (rand() - 0.4) * 0.7 + slow + c.penalty;
  const served = c.penalty;
  c.penalty = 0;
  const loss = LANE[r.track] + still;
  c.stints[c.stints.length - 1].to = lap;
  c.stints.push({ c: to, from: lap + 1, to: null });
  c.age = 0;
  c.pit = 2;
  if (c.plan.length === 0 && LAPS - lap > COMPOUNDS[to].life + 2) c.plan.push({ lap: lap + COMPOUNDS[to].life - 2, c: to === "H" ? "M" : "H" });
  const id = `p${c.i}-${lap}`;
  r.pits.push({ id, car: c.i, lap, t: tc, still, loss, from, to, before: positionOf(r, c.i), after: null, under: r.track });
  if (served > 0 && (c.i === OURS[0] || c.i === OURS[1])) note(r, "watch", `${DRIVERS[c.i].short} serves a ${served} s penalty`, "Added to the stop", { car: c.i });
  // A rival who stops within a pit loss of one of our cars threatens the undercut.
  if (r.track === "green" || r.track === "yellow") {
    for (const tc2 of r.team) {
      const ours = r.cars[tc2.car];
      if (ours.out !== null || DRIVERS[ours.i].team === DRIVERS[c.i].team) continue;
      const k = lap * SECTORS;
      const x = ours.cross[k];
      if (x === undefined) continue;
      const gap = tc - x;
      if (gap <= 0 || gap > LANE.green + STILL + 1) continue;
      if (ours.plan.length === 0 && ours.age < 12) continue;
      const order = orderAt(r, tc);
      const behindBy = order.indexOf(c.i) - order.indexOf(ours.i);
      if (behindBy < 1 || behindBy > 2) continue;
      note(r, gap < 12 ? "critical" : "watch", `Undercut threat from ${DRIVERS[c.i].code}`, `${DRIVERS[c.i].short} pitted ${gap.toFixed(1)} s behind ${DRIVERS[ours.i].short}`, { car: ours.i, pit: id });
    }
  }
}

function crossBoundary(r: Race, c: Car, k: number, tc: number, rand: () => number) {
  c.cross[k] = tc;
  const s = k % SECTORS;
  if (s === 1 && c.pit === 2) {
    c.pit = 0;
    const stop = [...r.pits].reverse().find((p) => p.car === c.i);
    if (stop) {
      stop.after = positionOf(r, c.i);
      if (c.i === OURS[0] || c.i === OURS[1]) {
        const moved = stop.after - stop.before;
        const change = moved === 0 ? `held P${stop.after}` : `P${stop.before} to P${stop.after}`;
        note(r, "normal", `${DRIVERS[c.i].short} stop, ${stop.still.toFixed(1)} s`, `${COMPOUNDS[stop.from].name} to ${COMPOUNDS[stop.to].name}, ${change}`, { car: c.i, pit: stop.id });
      }
    }
  }
  if (s === 0 && k > 0) {
    const lap = k / SECTORS;
    c.age += 1;
    const lt = lapTime(c, lap);
    if (lt !== null && lap > 1 && (!r.fastest || lt < r.fastest.time) && cleanLap(r, c, lap)) {
      r.fastest = { car: c.i, lap, time: lt };
      if (c.i === OURS[0] || c.i === OURS[1]) note(r, "normal", `Fastest lap for ${DRIVERS[c.i].short}`, `${lapClock(lt)} on lap ${lap}`, { car: c.i });
    }
    if (lap >= LAPS || r.finishedAt !== null) {
      c.done = true;
      c.d = k;
      if (r.finishedAt === null) {
        r.finishedAt = tc;
        note(r, "normal", "Chequered flag", `${DRIVERS[c.i].name} wins the ${RACE_NAME}`);
      }
      return;
    }
    if (r.retire && r.retire[0] === c.i && r.retire[1] === lap) {
      c.out = lap;
      c.outT = tc;
      c.d = k;
      note(r, "normal", `${DRIVERS[c.i].short} retires`, "Power unit failure, car parked safely");
      return;
    }
    if (c.pit === 0 && boxNow(r, c, lap, rand)) startStop(r, c, lap, tc, rand);
    if (r.team.some((tc2) => tc2.car === c.i)) lapDoneForTeam(r, c, lap, rand);
    if (r.cars.every((x) => x === c || x.out !== null || (x.cross[k] ?? Infinity) > tc) && rand() < 0.06 && r.track === "green") {
      r.yellow = { sector: Math.floor(rand() * SECTORS), until: tc + 70 };
      setTrack(r, "yellow");
    }
    if (rand() < 0.004 && r.penalties.length < 3) {
      const id = `pen${c.i}-${lap}`;
      r.penalties.push({ id, car: c.i, lap, t: tc, secs: 5 });
      c.penalty += 5;
      const near = r.team.some((tc2) => Math.abs(positionOf(r, tc2.car) - positionOf(r, c.i)) <= 3);
      if (near || c.i === OURS[0] || c.i === OURS[1]) note(r, "watch", `5 s penalty for ${DRIVERS[c.i].short}`, "Track limits, served at the next stop");
    }
  }
  let st = plannedSector(r, c, k, rand);
  if (c.pit === 2 && s === 0) {
    const stop = [...r.pits].reverse().find((p) => p.car === c.i);
    c.st = st + (stop?.loss ?? LANE.green + STILL);
    return;
  }
  const ahead = carAhead(r, c, k, tc);
  if (ahead && ahead.pit !== 2) {
    const g0 = tc - ahead.cross[k];
    const aheadNext = ahead.cross[k + 1] ?? ahead.cross[k] + ahead.st;
    const g1 = tc + st - aheadNext;
    if (r.track === "sc" || r.track === "red") {
      if (g0 < 60) {
        const want = Math.max(0.8, g0 - SC_CLOSE);
        st = Math.max(SC_LAP * SHARE[s] * 0.7, aheadNext + want - tc);
      }
    } else if (r.track !== "vsc" && g1 < 0.25 && g0 < 3) {
      const delta = paceOf(ahead, lapOf(ahead.d)) - paceOf(c, lapOf(c.d));
      const drs = g0 < 1 && r.track === "green" && s !== 1 ? 0.15 : 0;
      const chance = clamp(0.18 + delta * 0.5 + drs, 0.05, 0.75);
      if (rand() > chance) st = aheadNext + 0.25 + rand() * 0.35 - tc;
    }
  }
  c.st = st;
}

function advance(r: Race, dt: number) {
  r.tick += 1;
  const rand = rng(r.seed * 7919 + r.tick * 104729);
  updateTrack(r);
  const t0 = r.t;
  r.t += dt;
  const order = r.cars.filter((c) => c.out === null && !c.done).sort((a, b) => b.d - a.d);
  for (const c of order) {
    let now = t0;
    let guard = 0;
    while (now < r.t && !c.done && c.out === null && guard++ < 6) {
      const k = Math.floor(c.d + 1e-9);
      const frac = c.d - k;
      const left = (1 - frac) * c.st;
      if (now + left > r.t) {
        c.d += (r.t - now) / c.st;
        break;
      }
      now += left;
      c.d = k + 1;
      crossBoundary(r, c, k + 1, now, rand);
    }
  }
  if (r.t - r.wxAt >= 30) weatherStep(r, rand);
  for (const tc of r.team) teamStep(r, tc, rand);
}

/* ------------------------------------------------------------------ */
/* Weather and the Vantor cars                                         */
/* ------------------------------------------------------------------ */

function weatherStep(r: Race, rand: () => number) {
  r.wxAt = r.t;
  const last = r.wx[r.wx.length - 1];
  const cloud = clamp((r.t - 2400) / 3000, 0, 1);
  const air = clamp(last.air + (rand() - 0.5) * 0.12 - cloud * 0.01, 22, 27);
  const track = clamp(last.track + (rand() - 0.52) * 0.3 - cloud * 0.03, 34, 45);
  const rain = clamp(last.rain + (rand() - 0.45) * 1.1 + cloud * 0.12, 3, 32);
  r.wx.push({ t: r.t, air, track, rain });
  if (r.wx.length > 420) r.wx.splice(0, r.wx.length - 420);
}

const TYRE_ZONE = [4, 1, -2];
const TYRE_CORNER = [0, 3.5, -1.5, 2];

export function tyreStatusOf(v: number, c: Compound, current: Status = "normal"): Status {
  const [lo, hi] = COMPOUNDS[c].window;
  const slack = current === "normal" ? 0 : 2.5;
  if (v < lo * 0.8 + slack || v > hi * 1.2 - slack) return "critical";
  if (v < lo * 0.9 + slack || v > hi * 1.1 - slack) return "watch";
  return "normal";
}

export function brakeStatusOf(v: number, current: Status = "normal"): Status {
  const [lo, hi] = BRAKE_WINDOW;
  const slack = current === "normal" ? 0 : 12;
  if (v < lo * 0.8 + slack || v > hi * 1.2 - slack) return "critical";
  if (v < lo * 0.9 + slack || v > hi * 1.1 - slack) return "watch";
  return "normal";
}

const RANK: Record<Status, number> = { normal: 0, watch: 1, critical: 2, offline: -1 };
const CORNER_NAME = ["front left", "front right", "rear left", "rear right"];

function worst(values: number[], statusOf: (v: number) => Status): { status: Status; index: number } {
  let status: Status = "normal";
  let index = 0;
  let spread = -1;
  values.forEach((v, i) => {
    const s = statusOf(v);
    const mid = Math.abs(v - (values.reduce((a, b) => a + b, 0) / values.length));
    if (RANK[s] > RANK[status] || (RANK[s] === RANK[status] && mid > spread)) {
      status = s;
      index = i;
      spread = mid;
    }
  });
  return { status, index };
}

/** Gap in seconds to the car directly ahead on the road at the last boundary, or null. */
function gapAhead(r: Race, c: Car): number | null {
  const k = Math.floor(c.d);
  const a = carAhead(r, c, k, c.cross[k] ?? Infinity);
  return a ? (c.cross[k] ?? 0) - a.cross[k] : null;
}

function teamStep(r: Race, tc: TeamCar, rand: () => number) {
  const c = r.cars[tc.car];
  if (c.out !== null) return;
  const compound = c.stints[c.stints.length - 1].c;
  const [lo, hi] = COMPOUNDS[compound].window;
  const mid = (lo + hi) / 2;
  const wx = r.wx[r.wx.length - 1];
  const close = (gapAhead(r, c) ?? 9) < 1.1;
  const inLane = c.pit === 2 && Math.floor(c.d) % SECTORS === 0;
  const k = 0.12 * (r.step / LIVE_STEP);
  const lock = r.t < r.lockUntil && tc.car === OURS[0];
  const fresh = c.age === 0 && inLane;
  let push = r.track === "sc" ? -20 : r.track === "vsc" ? -13 : -3 + (close ? 5 : 0);
  if (c.done) push = -30;
  for (let w = 0; w < 4; w++) {
    for (let z = 0; z < 3; z++) {
      const i = w * 3 + z;
      if (fresh) {
        // Out of the blankets, cooled on the way down the pit lane.
        tc.tyre[i] = 81 + rand() * 4;
        continue;
      }
      let target = mid + push + TYRE_ZONE[z] + TYRE_CORNER[w] + c.age * 0.12 + (wx.track - 40) * 0.45;
      if (lock && w === 0 && z < 2) target += 48;
      tc.tyre[i] = tc.tyre[i] + (target - tc.tyre[i]) * Math.min(0.6, k * (lock ? 3 : 1)) + (rand() - 0.5) * 1.6;
    }
  }
  for (let w = 0; w < 4; w++) {
    const front = w < 2;
    const slow = r.track === "sc";
    let target = slow ? (front ? 352 : 346) : r.track === "vsc" ? 470 : (front ? 780 : 650) + (close ? 120 : 0);
    if (inLane) target = 345;
    tc.brake[w] = tc.brake[w] + (target - tc.brake[w]) * Math.min(0.5, k) + (rand() - 0.5) * (slow || inLane ? 8 : 30);
  }
  const lapFrac = (c.d % SECTORS) / SECTORS;
  const last = tc.energy[tc.energy.length - 1];
  const net = last ? last.brake + last.coast - last.deploy : 0;
  tc.soc = clamp(tc.socLap + (net / BATTERY_MJ) * 100 * lapFrac * 0.4 + Math.sin(lapFrac * Math.PI * 6) * 3, 4, 99);

  const who = DRIVERS[c.i].short;
  const tyreNow = worst(tc.tyre, (v) => tyreStatusOf(v, compound, tc.tyreStatus));
  tc.tyreHold = tyreNow.status !== tc.tyreStatus && !c.done ? tc.tyreHold + 1 : 0;
  if (tc.tyreHold >= 3) {
    const v = tc.tyre[tyreNow.index];
    const where = `${CORNER_NAME[Math.floor(tyreNow.index / 3)]} ${["inner", "middle", "outer"][tyreNow.index % 3]}`;
    if (tyreNow.status === "normal") note(r, "normal", `${who} tyres back in window`, `${COMPOUNDS[compound].name} ${lo} to ${hi} °C`, { car: c.i });
    else if (RANK[tyreNow.status] > RANK[tc.tyreStatus])
      note(r, tyreNow.status, `${who} tyres ${v < lo ? "below" : "above"} window`, `${where[0].toUpperCase()}${where.slice(1)} ${Math.round(v)} °C, window ${lo} to ${hi} °C`, { car: c.i });
    tc.tyreStatus = tyreNow.status;
    tc.tyreHold = 0;
  }
  const brakeNow = worst(tc.brake, (v) => brakeStatusOf(v, tc.brakeStatus));
  tc.brakeHold = brakeNow.status !== tc.brakeStatus && !c.done && !inLane ? tc.brakeHold + 1 : 0;
  if (tc.brakeHold >= 3) {
    const v = tc.brake[brakeNow.index];
    const where = `${CORNER_NAME[brakeNow.index][0].toUpperCase()}${CORNER_NAME[brakeNow.index].slice(1)} disc`;
    if (brakeNow.status === "normal") note(r, "normal", `${who} brakes back in window`, `${BRAKE_WINDOW[0]} to ${BRAKE_WINDOW[1]} °C`, { car: c.i });
    else if (RANK[brakeNow.status] > RANK[tc.brakeStatus])
      note(r, brakeNow.status, `${who} brakes ${v < BRAKE_WINDOW[0] ? "running cold" : "overheating"}`, `${where} ${Math.round(v)} °C`, { car: c.i });
    tc.brakeStatus = brakeNow.status;
    tc.brakeHold = 0;
  }
  const low = tc.lowBattery ? tc.soc < 30 : tc.soc < 18;
  if (low && !tc.lowBattery) note(r, "watch", `${DRIVERS[c.i].short} battery low`, `${Math.round(tc.soc)}% charge, harvesting to recover`, { car: c.i });
  tc.lowBattery = low;
}

/** Pit window for one car at the current moment of the race. */
export function windowOf(r: Race, c: Car, track: Track = r.track): Window {
  const lap = lapOf(c.d);
  const left = LAPS - lap;
  if (c.out !== null) return { open: false, text: "Retired" };
  if (c.done) return { open: false, text: "Finished" };
  if (c.pit !== 0) return { open: false, text: "In the pits" };
  if ((track === "sc" || track === "vsc") && left >= 6 && c.age >= 6) return { open: true, text: track === "sc" ? "Reopened by safety car" : "Reopened by VSC" };
  const next = c.plan[0];
  if (!next) return { open: false, text: "No stop planned" };
  const a = Math.max(lap, next.lap - 3);
  const b = Math.min(LAPS - 3, next.lap + 3);
  if (lap >= next.lap - 3 && lap <= b) return { open: true, text: `Laps ${a} to ${b}` };
  return { open: false, text: `Opens lap ${next.lap - 3}` };
}

function lapDoneForTeam(r: Race, c: Car, lap: number, rand: () => number) {
  const tc = r.team.find((x) => x.car === c.i);
  if (!tc) return;
  const track = r.track;
  const sc = track === "sc";
  const vsc = track === "vsc";
  const close = (gapAhead(r, c) ?? 9) < 1.1;
  const brake = sc ? 2.6 + rand() * 0.4 : vsc ? 3.8 + rand() * 0.4 : 5.9 + rand() * 0.5;
  const coast = sc ? 1.1 + rand() * 0.3 : vsc ? 1.2 + rand() * 0.3 : 1.4 + rand() * 0.5;
  // Green laps aim the battery back towards 60%, spending a little more when attacking.
  const deploy = sc ? 1.1 + rand() * 0.3 : vsc ? 2.4 + rand() * 0.4 : brake + coast + (tc.socLap - 60) * 0.025 + (rand() - 0.5) * 0.5 + (close ? 0.3 : 0);
  const soc = clamp(tc.socLap + ((brake + coast - deploy) / BATTERY_MJ) * 100, 6, 98);
  tc.energy.push({ lap, brake, coast, deploy, soc });
  tc.socLap = soc;
  const order = orderAt(r, r.t);
  const pos = order.indexOf(c.i) + 1;
  const k = lap * SECTORS;
  const aheadCar = pos > 1 ? r.cars[order[pos - 2]] : null;
  const behindCar = pos < order.length ? r.cars[order[pos]] : null;
  const lt = lapTime(c, lap) ?? 0;
  let best = Infinity;
  for (let l = 2; l <= lap; l++) {
    const x = lapTime(c, l);
    if (x !== null && x < best) best = x;
  }
  const window = windowOf(r, c);
  if (window.open && !tc.windowOpen && !(r.track === "sc" || r.track === "vsc")) note(r, "normal", `Pit window open for ${DRIVERS[c.i].short}`, window.text, { car: c.i });
  tc.windowOpen = window.open;
  const behindX = behindCar?.cross[k];
  tc.snaps.push({
    lap,
    t: r.t,
    pos,
    ahead: aheadCar && aheadCar.cross[k] !== undefined ? (c.cross[k] ?? 0) - aheadCar.cross[k] : null,
    behind: behindCar && behindX !== undefined && behindCar.out === null ? behindX - (c.cross[k] ?? 0) : null,
    last: lt,
    best,
    c: c.stints[c.stints.length - 1].c,
    age: c.age,
    soc,
    window,
    tyre: tc.tyre.slice(),
    brake: tc.brake.slice(),
    track,
  });
}

/* ------------------------------------------------------------------ */
/* Derived views                                                       */
/* ------------------------------------------------------------------ */

/** Gap in seconds to the leader at every boundary the car crossed by T, keyed by boundary. */
export function leaderCross(r: Race, T: number): number[] {
  const out: number[] = [];
  for (const c of r.cars) {
    for (let k = 0; k < c.cross.length; k++) {
      const x = c.cross[k];
      if (x > T) break;
      if (out[k] === undefined || x < out[k]) out[k] = x;
    }
  }
  return out;
}

export interface Rejoin {
  pos: number;
  loss: number;
  track: Track;
  /** Cars around the slot you would rejoin in, nearest first on each side. Positive gap means they are behind you. */
  around: { car: number; pos: number; gap: number }[];
}

/** Where a car would rejoin if it boxed at its next pit entry, from the timings at time T. */
export function rejoinAt(r: Race, i: number, T: number): Rejoin | null {
  const me = r.cars[i];
  if (me.out !== null && me.outT !== null && me.outT <= T) return null;
  if (me.done && T >= r.t) return null;
  if (inPitAt(r, me, T)) return null;
  const track = trackAt(r, T);
  const loss = LANE[track] + STILL;
  const k = boundaryAt(me, T);
  if (k < 1) return null;
  const mine = me.cross[k] + loss;
  const rows: { car: number; x: number }[] = [];
  for (const c of r.cars) {
    if (c.i === i || (c.outT !== null && c.outT <= T)) continue;
    let x = c.cross[k];
    if (x === undefined) {
      // Not there yet: project from the sector it is driving now, which already allows for the track status.
      const kc = boundaryAt(c, T);
      if (kc < 0) continue;
      x = c.cross[kc] + (k - kc) * c.st;
    }
    rows.push({ car: c.i, x });
  }
  rows.sort((a, b) => a.x - b.x);
  const ahead = rows.filter((x) => x.x <= mine);
  const behind = rows.filter((x) => x.x > mine);
  const pos = ahead.length + 1;
  const around = [
    ...ahead.slice(-2).map((x, n, arr) => ({ car: x.car, pos: pos - (arr.length - n), gap: x.x - mine })),
    ...behind.slice(0, 2).map((x, n) => ({ car: x.car, pos: pos + n + 1, gap: x.x - mine })),
  ];
  return { pos, loss, track, around };
}

/** True while the car is in the pit lane at time T. */
export function inPitAt(r: Race, c: Car, T: number): boolean {
  for (let n = r.pits.length - 1; n >= 0; n--) {
    const p = r.pits[n];
    if (p.car !== c.i || p.t > T) continue;
    const out = c.cross[p.lap * SECTORS + 1];
    return out === undefined || out > T;
  }
  return false;
}

/** Live temperatures, or the ones stored when the car finished the lap being replayed. */
export function teamAt(r: Race, slot: number, replayLap: number | null): { tyre: number[]; brake: number[]; soc: number; c: Compound } {
  const tc = r.team[slot];
  const car = r.cars[tc.car];
  if (replayLap !== null) {
    const snap = tc.snaps.find((s) => s.lap === replayLap) ?? tc.snaps[tc.snaps.length - 1];
    if (snap) return { tyre: snap.tyre, brake: snap.brake, soc: snap.soc, c: snap.c };
  }
  return { tyre: tc.tyre, brake: tc.brake, soc: tc.soc, c: car.stints[car.stints.length - 1].c };
}

/** Race time when the leader finished lap `lap`. */
export function lapEndTime(r: Race, lap: number): number {
  const lc = leaderCross(r, r.t);
  return lc[lap * SECTORS] ?? r.t;
}

/** Laps the leader has completed. */
export const leaderLapsDone = (r: Race) => Math.floor(leaderDist(r) / SECTORS);
