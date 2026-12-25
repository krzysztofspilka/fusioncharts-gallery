import { rng } from "@/lib/data";
import { gauss } from "@/lib/math";
import type { Status } from "@/components/dashboards/kit";
import {
  BOLT_GUN,
  builtBy,
  carAt,
  CHARGE,
  choicesAt,
  createShift,
  crewAt,
  DEFECTS,
  hasOvertime,
  IDEAL,
  inLink,
  isFast,
  LAST,
  LINKS,
  N_ST,
  NO_CHOICES,
  PACK_FIRST,
  PACK_RETEST,
  PORT,
  PACK_TEST,
  PLAN,
  plannedBy,
  runLine,
  SHIFT,
  SHOPS,
  splitTime,
  stationNow,
  STATIONS,
  TAKT,
  traceLosses,
  type Choices,
  type Now,
  type Run,
  type Shift,
} from "@/components/dashboards/EvFactory.sim";

/** What the dashboard shows, worked out from a solved shift. Every function here is pure. */

/* The clock ------------------------------------------------------------------------------------ */

/** Seconds into the shift when the dashboard opens, and when a new shift comes into view. */
const OPEN_AT = 220 * 60;
const NEXT_AT = 45 * 60;
const HOUR = 3600;
/** Simulated seconds each real second, normally and while the scenario plays. */
const LIVE_STEP = 20;
export const SCENARIO_STEP = 60;
export const SCENARIO_LENGTH = 80 * 60;

export interface Plant {
  shift: Shift;
  run: Run;
  t: number;
  choices: Choices;
  /** When the scenario started, while it plays. */
  scenario: number | null;
}

export function openPlant(seed: number): Plant {
  const shift = createShift(seed, 0);
  return { shift, run: runLine(shift, NO_CHOICES), t: OPEN_AT, choices: NO_CHOICES, scenario: null };
}

/** Moves the clock on, into the next shift when this one ends. */
export function tick(p: Plant): Plant {
  const t = p.t + (p.scenario !== null ? SCENARIO_STEP : LIVE_STEP);
  if (t >= p.run.end) {
    const shift = createShift(p.shift.seed + 1, p.shift.index + 1, { run: p.run, t: p.run.end });
    return { shift, run: runLine(shift, NO_CHOICES), t: NEXT_AT, choices: NO_CHOICES, scenario: null };
  }
  return { ...p, t, scenario: p.scenario !== null && t >= p.scenario + SCENARIO_LENGTH ? null : p.scenario };
}

const choose = (p: Plant, choices: Choices): Plant => ({ ...p, choices, run: runLine(p.shift, choices) });

export function sendCrew(p: Plant, station: number | null): Plant {
  return crewAt(p.choices) === station ? p : choose(p, { ...p.choices, crew: [...p.choices.crew, { t: p.t, station }] });
}
export function setPace(p: Plant, fast: boolean): Plant {
  return isFast(p.choices) === fast ? p : choose(p, { ...p.choices, pace: [...p.choices.pace, { t: p.t, fast }] });
}
export function setOvertime(p: Plant, on: boolean): Plant {
  // Overtime that has begun can't be taken back.
  return hasOvertime(p.choices) === on || (!on && p.t >= SHIFT) ? p : choose(p, { ...p.choices, overtime: [...p.choices.overtime, { t: p.t, on }] });
}

/** Starts the bolt gun fault. Late in a shift, or a second time, it first goes back to the morning. */
export function playStop(p: Plant, minutes: number): Plant {
  const again = p.choices.incident !== null || p.t < HOUR || p.t > 300 * 60;
  const from = again ? { ...p, t: OPEN_AT, choices: NO_CHOICES } : p;
  return { ...choose(from, { ...from.choices, incident: { t: from.t + 30, minutes } }), scenario: from.t };
}

/** Ends the scenario, and the fault with it if it is still there. */
export function endStop(p: Plant): Plant {
  const { incident } = p.choices;
  const now = stationNow(p.run, BOLT_GUN, p.t);
  const running = incident && (p.t < incident.t || (now.state === "stopped" && now.kind === 3));
  return { ...(running ? choose(p, { ...p.choices, incident: { ...incident, cleared: p.t } }) : p), scenario: null };
}

/** The time of day at `t` seconds into a shift. */
export function clockOf(shift: Shift, t: number): string {
  const min = Math.floor(shift.clock0 + t / 60);
  return `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}
export const shiftName = (shift: Shift) => (shift.index % 2 === 0 ? "Early shift" : "Late shift");

/* Headline numbers ----------------------------------------------------------------------------- */

export const forecastOf = (run: Run) => builtBy(run, run.end);

export interface Kpis {
  perHour: number;
  /** Cars that passed every check first time, in percent. */
  first: number;
  /** Overall equipment effectiveness, in percent: right-first-time cars at the design cycle, over the time. */
  oee: number;
}

/** The last hour of the line, or the shift so far in its first hour. */
export function kpisAt(run: Run, t: number): Kpis {
  const from = Math.max(0, t - HOUR);
  const a = builtBy(run, from);
  const b = builtBy(run, t);
  let good = 0;
  for (let c = a; c < b; c++) if (!run.fails[c]) good++;
  const time = Math.max(1, t - from);
  return { perHour: ((b - a) * HOUR) / time, first: b > a ? (100 * good) / (b - a) : 100, oee: (100 * good * IDEAL) / time };
}

const HISTORY_STEP = 600;

/** The headline numbers every ten minutes up to now, with the forecast as it stood then. */
export function kpiHistory(p: Plant): { forecast: number[]; perHour: number[]; first: number[]; oee: number[] } {
  const out = { forecast: [] as number[], perHour: [] as number[], first: [] as number[], oee: [] as number[] };
  const now = Math.floor(p.t / HISTORY_STEP);
  for (let i = Math.max(2, now - 15); i <= now; i++) {
    const t = i * HISTORY_STEP;
    out.forecast.push(forecastOf(runLine(p.shift, choicesAt(p.choices, t), t)));
    const k = kpisAt(p.run, t);
    out.perHour.push(Math.round(k.perHour));
    out.first.push(Math.round(k.first));
    out.oee.push(Math.round(k.oee));
  }
  return out;
}

/* Stations ------------------------------------------------------------------------------------- */

export const allNow = (run: Run, t: number): Now[] => STATIONS.map((_, m) => stationNow(run, m, t));

/** The station that most needs help: the stop with the longest time left, if one lasts more than two minutes. */
function worstStop(now: Now[], t: number): number | null {
  let best: number | null = null;
  now.forEach((n, m) => {
    if (n.state === "stopped" && n.clears - n.since > 120 && (best === null || n.clears > now[best].clears) && n.clears > t) best = m;
  });
  return best;
}

export const minutesText = (seconds: number) => {
  const min = Math.max(1, Math.round(seconds / 60));
  return `${min} min`;
};

export const STATE_WORD: Record<Now["state"], string> = { working: "Running", stopped: "Stopped", blocked: "Blocked", starved: "Starved" };
export const STATE_STATUS: Record<Now["state"], Status> = { working: "normal", stopped: "critical", blocked: "watch", starved: "watch" };

/** One plain sentence on what a station is doing and why. */
export function stationStory(m: number, now: Now, t: number): string {
  const s = STATIONS[m];
  if (now.state === "stopped") return `${now.why}. Back in about ${minutesText(now.clears - t)}.`;
  if (now.state === "blocked") return "Its work is done, but there is no room for the car further down the line.";
  if (now.state === "starved") {
    const packs = m === BOLT_GUN || (m > PACK_FIRST && m <= PACK_TEST);
    return `It is waiting for the next ${packs && m !== BOLT_GUN ? "battery pack" : "car"} to arrive.`;
  }
  return `Running at its ${Math.round(s.cycle)} s cycle. Its usual stop: ${s.why[0].toLowerCase()}.`;
}

/** Links that feed a station, cars before battery packs, and the one it feeds. */
export const linksOf = (m: number) => ({ before: LINKS.flatMap((l, i) => (l.to === m ? [i] : [])).reverse(), after: LINKS.findIndex((l) => l.from === m) });

export interface Fill {
  label: string;
  values: number[];
}

/** How full the buffers around a station were, in percent, every five minutes of the last two hours. */
export function fillHistory(run: Run, m: number, t: number): { times: number[]; series: Fill[] } {
  const last = Math.floor(t / 300) * 300;
  const times: number[] = [];
  for (let x = Math.max(0, last - 2 * HOUR); x <= last; x += 300) times.push(x);
  const { before, after } = linksOf(m);
  const fill = (l: number) => times.map((x) => Math.round((100 * inLink(run, l, x)) / LINKS[l].cap));
  const series = before.map((l) => ({ label: before.length > 1 ? (LINKS[l].from === PACK_TEST ? "Packs before it" : "Cars before it") : "Before it", values: fill(l) }));
  if (after >= 0) series.push({ label: "After it", values: fill(after) });
  return { times, series };
}

/** Seconds per car at each station over the last hour, split by what the time went on. */
export function secondsPerCar(run: Run, t: number) {
  const from = Math.max(0, t - HOUR);
  return STATIONS.map((_, m) => {
    const x = splitTime(run, m, from, t);
    const n = Math.max(1, x.cars);
    return { working: x.working / n, stopped: x.stopped / n, blocked: x.blocked / n, starved: x.starved / n, cars: x.cars, total: (t - from) / n };
  });
}

/* Stops over time ------------------------------------------------------------------------------ */

export const BIN = 300;

/** What each station lost in each five minutes: 0 ran, 1 and 2 blocked, 3 and 4 starved, 5 and 6 stopped. Even is most of it. */
export function lossGrid(run: Run, t: number, bins: number): { times: number[]; cells: { level: number; seconds: number }[][] } {
  const last = Math.floor(t / BIN) * BIN;
  const times: number[] = [];
  for (let x = Math.max(0, last - bins * BIN); x < last; x += BIN) times.push(x);
  const cells = STATIONS.map((_, m) =>
    times.map((x) => {
      const s = splitTime(run, m, x, x + BIN);
      const lost = [s.blocked, s.starved, s.stopped];
      const seconds = Math.max(...lost);
      const kind = lost.indexOf(seconds);
      return { level: seconds < BIN * 0.15 ? 0 : kind * 2 + (seconds < BIN * 0.5 ? 1 : 2), seconds };
    }),
  );
  return { times, cells };
}

/* Cars and plan -------------------------------------------------------------------------------- */

export interface HalfHour {
  from: number;
  built: number;
  ahead: number;
  plan: number;
}

/** Cars off the line in each half hour: built so far, and still forecast. */
export function halfHours(forecast: Run, t: number): HalfHour[] {
  const out: HalfHour[] = [];
  for (let from = 0; from < forecast.end; from += 1800) {
    const to = from + 1800;
    const a = builtBy(forecast, from);
    const mid = builtBy(forecast, Math.min(Math.max(t, from), to));
    out.push({ from, built: mid - a, ahead: builtBy(forecast, to) - mid, plan: from < SHIFT ? 1800 / TAKT : 0 });
  }
  return out;
}

export const aheadOfPlan = (run: Run, t: number) => builtBy(run, t) - Math.round(plannedBy(t));

export interface Step {
  label: string;
  cars: number;
  station: number | null;
  tip: string;
}

/** Whole numbers that add up to `total` and stay as close to `parts` as they can. */
function wholeParts(parts: number[], total: number): number[] {
  const out = parts.map(Math.floor);
  const order = parts.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest);
  let left = total - out.reduce((a, v) => a + v, 0);
  for (let k = 0; left > 0 && order.length; k = (k + 1) % order.length, left--) out[order[k].i]++;
  return out;
}

/** The way from the plan to the forecast, in whole cars that add up. */
export function bridge(forecast: Run, top: number): { steps: Step[]; plan: number; total: number; cost: number[] } {
  const losses = traceLosses(forecast, forecast.end);
  const total = losses.built;
  const extra = total - builtBy(forecast, Math.min(SHIFT, forecast.end));
  const raw = losses.byStation;
  const named = raw
    .map((v, m) => ({ m, v }))
    .filter((x) => x.v >= 0.75)
    .sort((a, b) => b.v - a.v)
    .slice(0, top);
  const other = raw.reduce((a, v) => a + v, 0) - named.reduce((a, x) => a + x.v, 0);
  const lost = [...named.map((x) => x.v), other, losses.allowance];
  const sum = Math.round(lost.reduce((a, v) => a + v, 0));
  const whole = wholeParts(lost, sum);
  const spare = total - PLAN - extra + sum;
  const steps: Step[] = [{ label: "Spare speed", cars: spare, station: null, tip: "Stations work faster than the plan needs" }];
  if (extra > 0) steps.push({ label: "Overtime", cars: extra, station: null, tip: "Built after the shift ends" });
  named.forEach((x, k) => steps.push({ label: STATIONS[x.m].name, cars: -whole[k], station: x.m, tip: "Lost to stops at this station" }));
  steps.push({ label: "Other stops", cars: -whole[named.length], station: null, tip: "Lost to stops at the other stations" });
  steps.push({ label: "Still to come", cars: -whole[named.length + 1], station: null, tip: "An allowance for stops later in the shift" });
  return { steps: steps.filter((x) => x.cars !== 0), plan: PLAN, total, cost: raw };
}

/* Choices -------------------------------------------------------------------------------------- */

export type LeverId = "none" | "crew" | "pace" | "overtime" | "all";

export interface Lever {
  id: LeverId;
  label: string;
  cars: number;
  on: boolean;
}

/** The forecast with each choice made now, on top of those already made. */
export function levers(p: Plant, station: number): Lever[] {
  const c = p.choices;
  const crew: Choices = crewAt(c) === station ? c : { ...c, crew: [...c.crew, { t: p.t, station }] };
  const pace: Choices = isFast(c) ? c : { ...c, pace: [...c.pace, { t: p.t, fast: true }] };
  const overtime: Choices = hasOvertime(c) ? c : { ...c, overtime: [...c.overtime, { t: p.t, on: true }] };
  const run = (x: Choices) => forecastOf(runLine(p.shift, x, p.t));
  const now = run(c);
  const of = (x: Choices) => (x === c ? now : run(x));
  return [
    { id: "none", label: "As it is", cars: now, on: true },
    { id: "crew", label: `Crew to ${STATIONS[station].name}`, cars: of(crew), on: crew === c },
    { id: "pace", label: "Run 5% faster", cars: of(pace), on: pace === c },
    { id: "overtime", label: "30 min overtime", cars: of(overtime), on: overtime === c },
    { id: "all", label: "All three", cars: run({ ...c, crew: crew.crew, pace: pace.pace, overtime: overtime.overtime }), on: crew === c && pace === c && overtime === c },
  ];
}

/* Repairs -------------------------------------------------------------------------------------- */

export interface Reason {
  k: number;
  name: string;
  count: number;
  /** The newest car with this fault, by its place in the shift. */
  latest: number;
}

/** Faults found on the cars built this shift, most common first. */
export function reasons(run: Run, t: number): Reason[] {
  const built = builtBy(run, t);
  return DEFECTS.map((d, k) => {
    let count = 0;
    let latest = -1;
    for (let c = 0; c < built; c++)
      if (run.fails[c] & (1 << k)) {
        count++;
        latest = c;
      }
    return { k, name: d.name, count, latest };
  })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** Cars waiting for repair or in a repair bay. */
export function inRepair(run: Run, t: number): number[] {
  const built = builtBy(run, t);
  const out: number[] = [];
  for (let c = 0; c < built; c++) if (run.fixed[c] > t) out.push(c);
  return out;
}

/* Electricity ---------------------------------------------------------------------------------- */

/** Kilowatts each shop draws whatever it builds, and kilowatt-hours for each car or pack. */
const BASE_KW = [3300, 10600, 1700, 2500, 1100];
const PER_CAR = [112, 205, 72, 64, 70];
/** The station whose exits count as a shop's output. */
const SHOP_OUT = [2, 5, PACK_TEST, 14, LAST];
const ENERGY_STEP = 900;

/** Electricity for each car built, by shop, over the hour up to each quarter of an hour. */
export function energyHistory(run: Run, t: number): { times: number[]; shops: number[][] } {
  const times: number[] = [];
  for (let x = ENERGY_STEP; x <= t; x += ENERGY_STEP) times.push(x);
  const shops = SHOPS.map((_, s) =>
    times.map((x) => {
      const from = Math.max(0, x - HOUR);
      const built = Math.max(1, builtBy(run, x) - builtBy(run, from));
      const through = carAt(run, SHOP_OUT[s], x) - carAt(run, SHOP_OUT[s], from);
      return (BASE_KW[s] * ((x - from) / HOUR) + PER_CAR[s] * through) / built;
    }),
  );
  return { times, shops };
}

/* Battery packs -------------------------------------------------------------------------------- */

export const MODULES = 12;
export const GROUPS = 8;
/** Limits of the pack tests. */
export const CELL_LIMIT = 12;
export const COOLANT_LIMIT = 5;
export const HOUSING_LIMIT = 50;
/** Modules in one supplier lot. */
const LOT = 480;

export interface CarRecord {
  c: number;
  id: number;
  color: number;
  fails: string[];
  /** Where it is, in a few words. */
  where: string;
  status: Status;
  /** The pack's readings, once it has been tested. */
  pack: { cells: number[][]; coolant: number; housing: number; insulation: number; retested: boolean; lots: number[]; lotFrom: number; lotTo: number } | null;
  /** Charging power on the test charger, in kilowatts, once it has been through. */
  charge: { power: number[]; ok: boolean } | null;
}

export const carId = (shift: Shift, c: number) => shift.carNo + c;

/** Expected charging power, in kilowatts, by the seconds since the plug went in. */
export const CHARGE_SECONDS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
export const CHARGE_TARGET = [0, 40, 110, 150, 160, 160, 160, 160, 160, 0];

/** Everything on file for one car at time `t`. */
export function carRecord(run: Run, c: number, t: number): CarRecord {
  const { shift, fails } = run;
  const id = carId(shift, c);
  const row = c * N_ST;
  const packAt = run.leave[row + PACK_TEST];
  const chargeAt = run.leave[row + CHARGE];
  const found = DEFECTS.flatMap((d, k) => (fails[c] & (1 << k) && run.leave[row + d.at] <= t ? [d.name] : []));
  let where = "Not started";
  if (run.leave[row + LAST] <= t) where = run.fixed[c] > t ? "In repair" : run.fixed[c] > 0 ? "Repaired" : "Passed";
  else {
    for (let m = 0; m < N_ST; m++) {
      if (m >= PACK_FIRST && m <= PACK_TEST) continue;
      if (run.enter[row + m] <= t) where = run.leave[row + m] > t ? `At ${STATIONS[m].name}` : `After ${STATIONS[m].name}`;
    }
  }
  const r = rng(id * 97 + 11);
  const retested = (fails[c] & (1 << PACK_RETEST)) !== 0;
  const cells = Array.from({ length: GROUPS }, () => Array.from({ length: MODULES }, () => gauss(r) * 2.6));
  const oddGroup = Math.floor(r() * GROUPS);
  const oddModule = Math.floor(r() * MODULES);
  const odd = 14 + r() * 6;
  const coolant = 0.6 + r() * 2.1;
  const housing = 6 + r() * 22;
  const insulation = 900 + Math.round(r() * 1100);
  if (retested) cells[oddGroup][oddModule] = -odd;
  const first = id * MODULES;
  const lot = (k: number) => Math.floor((first + k) / LOT);
  const badPort = (fails[c] & (1 << PORT)) !== 0;
  const drop = 4 + Math.floor(r() * 3);
  const power = CHARGE_TARGET.map((v, k) => (v === 0 ? 0 : badPort && k >= drop ? 18 + r() * 8 : v * (0.97 + r() * 0.05)));
  return {
    c,
    id,
    color: shift.color[c],
    fails: found,
    where,
    status: where === "In repair" ? "critical" : found.length ? "watch" : "normal",
    pack: packAt <= t ? { cells, coolant, housing, insulation, retested, lots: Array.from({ length: MODULES }, (_, k) => lot(k)), lotFrom: Math.ceil((lot(0) * LOT) / MODULES), lotTo: Math.floor(((lot(0) + 1) * LOT - 1) / MODULES) } : null,
    charge: chargeAt <= t ? { power, ok: !badPort } : null,
  };
}

/** The newest car with both its battery and its charge test on file. */
export const newestTested = (run: Run, t: number) => Math.max(0, carAt(run, CHARGE, t) - 1);

/** Faults that show in a pack's readings or on the test charger, one bit each. */
const BATTERY_FAULTS = (1 << PACK_RETEST) | (1 << PORT);

/** The newest car with one of those faults, or the newest one tested if none has. */
export function newestFault(run: Run, t: number): number {
  const last = newestTested(run, t);
  for (let c = last; c >= 0; c--) if (run.fails[c] & BATTERY_FAULTS) return c;
  return last;
}

/* The headline --------------------------------------------------------------------------------- */

export function headline(p: Plant, forecast: number, now: Now[], cost: number[]): { status: Status; title: string; detail: string } {
  const gap = forecast - PLAN;
  const stop = worstStop(now, p.t);
  const cars = (n: number) => `${n} ${n === 1 ? "car" : "cars"}`;
  const outcome = gap < 0 ? `Forecast is ${cars(-gap)} short of plan` : gap > 0 ? `Forecast is still ${cars(gap)} over plan` : "Forecast is still on plan";
  if (stop !== null && now[stop].clears - p.t > 240) {
    return { status: gap < 0 ? "critical" : "watch", title: `${STATIONS[stop].name} is stopped`, detail: `${outcome}. Back in about ${minutesText(now[stop].clears - p.t)}.` };
  }
  if (gap < 0) {
    const worst = cost.indexOf(Math.max(...cost));
    return { status: "watch", title: `Heading for ${cars(-gap)} short`, detail: `${STATIONS[worst].name} has cost the most, about ${cars(Math.max(1, Math.round(cost[worst])))}` };
  }
  return { status: "normal", title: gap === 0 ? "On track for today's plan" : `On track, ${cars(gap)} over plan`, detail: `${cars(builtBy(p.run, p.t))} built of ${PLAN} planned` };
}
