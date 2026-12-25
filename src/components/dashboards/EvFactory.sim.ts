import { rng } from "@/lib/data";
import { clamp, gauss } from "@/lib/math";

/**
 * A simulated electric car plant, one shift at a time. Times are seconds into the shift.
 *
 * The line is solved car by car rather than tick by tick. A car enters a station once it has arrived and the car before
 * it has left. It leaves once its work is done and there is room downstream. Those two rules give every entry, stop and
 * exit of the whole shift at once, so working, stopped, blocked and starved time always add up to the clock, and the
 * dashboard only moves a cursor along a solved shift. A choice the reader makes changes nothing before its own time.
 */

/* Plan ----------------------------------------------------------------------------------------- */

export const SHIFT = 8 * 3600;
export const PLAN = 450;
/** Seconds between cars that meets the plan: the time in the shift over the cars planned. */
export const TAKT = SHIFT / PLAN;
/** The cycle the stations were designed for, in seconds. Overall equipment effectiveness is measured against it. */
export const IDEAL = 56;
const OVERTIME = 30 * 60;

/* The line ------------------------------------------------------------------------------------- */

export const SHOPS = ["Body shop", "Paint shop", "Battery line", "Final assembly", "Test line"];

export interface Station {
  name: string;
  shop: number;
  /** Mean cycle, seconds. */
  cycle: number;
  /** Chance of a short andon stop, and of a longer equipment fault, on any one car. */
  short: number;
  long: number;
  /** What stops it: the usual short stop, then the usual fault. */
  why: [string, string];
}

const st = (name: string, shop: number, cycle: number, short: number, long: number, a: string, b: string): Station => ({ name, shop, cycle, short, long, why: [a, b] });

/** The 18 stations that pace the plant, in the order cars and packs meet them. */
export const STATIONS: Station[] = [
  st("Underbody", 0, 57.4, 0.012, 0.0034, "Weld tips changed", "Welding robot fault"),
  st("Framing", 0, 58.2, 0.014, 0.0046, "Panel seated by hand", "Framing jig fault"),
  st("Doors", 0, 57.6, 0.015, 0.0023, "Hinge bolt redone", "Hinge gun fault"),
  st("Dip coat", 1, 57, 0.005, 0.003, "Skid realigned", "Hoist fault"),
  st("Color booth", 1, 58, 0.015, 0.0049, "Spray heads cleaned", "Paint robot fault"),
  st("Paint check", 1, 55.8, 0.007, 0.0008, "Finish checked again", "Light tunnel fault"),
  st("Modules", 2, 57.4, 0.015, 0.003, "Module scanned again", "Module gripper fault"),
  st("Busbars", 2, 58.2, 0.014, 0.0049, "Laser window cleaned", "Laser welder fault"),
  st("Lid seal", 2, 57.4, 0.012, 0.0027, "Sealant bead redone", "Sealant pump fault"),
  st("Pack test", 2, 56.2, 0.007, 0.0023, "Test leads reseated", "Test bench fault"),
  st("Wiring", 3, 57.8, 0.02, 0.0015, "Harness clip missing", "Harness feeder fault"),
  st("Cockpit", 3, 57.8, 0.015, 0.0023, "Cockpit bolt redone", "Lift assist fault"),
  st("Marriage", 3, 59, 0.019, 0.0042, "Battery bolt redone", "Bolt gun fault"),
  st("Glass", 3, 57.6, 0.012, 0.0027, "Glass seated by hand", "Glue robot fault"),
  st("Wheels", 3, 57.8, 0.015, 0.0023, "Wheel nut redone", "Nut runner fault"),
  st("Charge test", 4, 57.4, 0.009, 0.0027, "Charge plug reseated", "Charger fault"),
  st("Drive test", 4, 57.8, 0.009, 0.0027, "Car strapped again", "Roller bed fault"),
  st("Water test", 4, 57, 0.007, 0.0019, "Seal checked again", "Water pump fault"),
];

export const N_ST = STATIONS.length;
export const BOLT_GUN = 12;
export const PACK_FIRST = 6;
export const PACK_TEST = 9;
const PAINT_DONE = 5;
export const CHARGE = 15;
export const LAST = 17;

export interface Link {
  from: number;
  to: number;
  /** Cars it holds. */
  cap: number;
  /** Seconds a car needs to travel through it. */
  travel: number;
  /** Cars in it as the plant starts up. */
  start: number;
  /** A named buffer between shops, or a piece of plain conveyor. */
  name: string | null;
}

export const LINKS: Link[] = [
  { from: 0, to: 1, cap: 3, travel: 60, start: 1, name: null },
  { from: 1, to: 2, cap: 3, travel: 60, start: 1, name: null },
  { from: 2, to: 3, cap: 40, travel: 180, start: 22, name: "Body store" },
  { from: 3, to: 4, cap: 4, travel: 120, start: 2, name: null },
  { from: 4, to: 5, cap: 30, travel: 1320, start: 23, name: "Oven" },
  { from: 5, to: 10, cap: 48, travel: 240, start: 26, name: "Painted store" },
  { from: 6, to: 7, cap: 3, travel: 60, start: 1, name: null },
  { from: 7, to: 8, cap: 3, travel: 60, start: 1, name: null },
  { from: 8, to: 9, cap: 5, travel: 180, start: 3, name: null },
  { from: 9, to: 12, cap: 24, travel: 120, start: 13, name: "Pack store" },
  { from: 10, to: 11, cap: 4, travel: 60, start: 2, name: null },
  { from: 11, to: 12, cap: 15, travel: 60, start: 7, name: "Trim buffer" },
  { from: 12, to: 13, cap: 15, travel: 60, start: 8, name: "Chassis buffer" },
  { from: 13, to: 14, cap: 4, travel: 60, start: 2, name: null },
  { from: 14, to: 15, cap: 15, travel: 60, start: 8, name: "Test buffer" },
  { from: 15, to: 16, cap: 3, travel: 60, start: 1, name: null },
  { from: 16, to: 17, cap: 3, travel: 60, start: 1, name: null },
];

const OUT_LINK = STATIONS.map((_, m) => LINKS.findIndex((l) => l.from === m));
const IN_LINKS = STATIONS.map((_, m) => LINKS.flatMap((l, i) => (l.to === m ? [i] : [])));

/* Checks and defects --------------------------------------------------------------------------- */

export interface Defect {
  name: string;
  /** The station whose check finds it. */
  at: number;
  p: number;
  /** Seconds it adds at that station, or 0 when the car goes to the repair bay after the last test. */
  redo: number;
}

export const DEFECTS: Defect[] = [
  { name: "Paint dust", at: PAINT_DONE, p: 0.036, redo: 42 },
  { name: "Pack retest", at: PACK_TEST, p: 0.022, redo: 55 },
  { name: "Wheel aim", at: 16, p: 0.02, redo: 0 },
  { name: "Charge port", at: CHARGE, p: 0.014, redo: 0 },
  { name: "Water leak", at: LAST, p: 0.012, redo: 0 },
  { name: "Software load", at: CHARGE, p: 0.009, redo: 0 },
  { name: "Battery bolts", at: CHARGE, p: 0.004, redo: 0 },
];

export const PACK_RETEST = 1;
export const PORT = 3;
const BOLTS = 6;
/** How many cars from a bolt gun fault on need their battery bolts checked again. */
const SUSPECT_CARS = 4;
const REPAIR_BAYS = 3;
/** How much more often a check fails when the line runs fast. */
const FAST_DEFECTS = 1.5;

/* Stops ---------------------------------------------------------------------------------------- */

const SHORT_MEAN = 95;
const LONG_MEAN = 390;
/** The faster line speed, as a share of the normal cycle. */
const FAST = 0.95;
/** The repair crew's walk to a station, and how much faster a stop clears once it is there. */
const CREW_WALK = 120;
const CREW_SPEED = 1.8;
export const INCIDENT_MIN = 34;

/** Seconds of stops a station loses per car on average, and of repeat checks. */
const EXPECTED_STOP = STATIONS.map((s) => s.short * SHORT_MEAN + s.long * LONG_MEAN);
const EXPECTED_REDO = STATIONS.map((_, m) => DEFECTS.reduce((a, d) => a + (d.at === m ? d.p * d.redo : 0), 0));
/** Smoothed stops hurt a line less than real ones, which come in lumps. This factor makes the forecast fair on average. */
const LUMPS = 2.35;

/* Shifts --------------------------------------------------------------------------------------- */

/** Cars a shift can touch: those in the plant at its start, plus all a fast line could add with overtime. */
const MAX_CARS = 720;

export interface Shift {
  index: number;
  seed: number;
  /** Minutes after midnight when it starts. */
  clock0: number;
  /** The first station each car, and each battery pack, still has to pass. */
  bodyFrom: Int16Array;
  packFrom: Int16Array;
  /** Where a car waited as the shift began: 1 in the link before its first station, 0 in the station itself. */
  bodyWait: Uint8Array;
  packWait: Uint8Array;
  cycle: Float32Array;
  stopShare: Float32Array;
  stopBase: Float32Array;
  stopKind: Uint8Array;
  defect: Float32Array;
  repair: Float32Array;
  color: Uint8Array;
  /** The number of its first car. */
  carNo: number;
}

const CAR_COLORS = 6;

/** A shift, with the cars the one `before` left in the plant. The same seed always gives the same shift. */
export function createShift(seed: number, index: number, before?: { run: Run; t: number }): Shift {
  const gone = before ? builtBy(before.run, before.t) : 0;
  const starts = LINKS.map((l, i) => (before ? clamp(inLink(before.run, i, before.t), 0, l.cap) : l.start));
  const s: Shift = {
    index,
    seed,
    clock0: index % 2 === 0 ? 360 : 900,
    bodyFrom: new Int16Array(MAX_CARS),
    packFrom: new Int16Array(MAX_CARS).fill(PACK_FIRST),
    bodyWait: new Uint8Array(MAX_CARS),
    packWait: new Uint8Array(MAX_CARS),
    cycle: new Float32Array(MAX_CARS * N_ST),
    stopShare: new Float32Array(MAX_CARS * N_ST),
    stopBase: new Float32Array(MAX_CARS * N_ST),
    stopKind: new Uint8Array(MAX_CARS * N_ST),
    defect: new Float32Array(MAX_CARS * DEFECTS.length),
    repair: new Float32Array(MAX_CARS),
    color: new Uint8Array(MAX_CARS),
    carNo: before ? before.run.shift.carNo + gone : 4120,
  };

  // Cars already in the plant, from the end of the line back to its start.
  const main = STATIONS.map((_, m) => m).filter((m) => m < PACK_FIRST || m > PACK_TEST);
  let n = 0;
  let married = 0;
  for (let i = main.length - 1; i >= 0; i--) {
    const m = main[i];
    if (m === BOLT_GUN) married = n + 1;
    s.bodyFrom[n++] = m;
    if (i === 0) break;
    const link = LINKS.findIndex((l) => l.from === main[i - 1] && l.to === m);
    for (let k = 0; k < starts[link]; k++) {
      s.bodyFrom[n] = m;
      s.bodyWait[n++] = 1;
    }
  }
  // Cars past the marriage already have their pack. The packs in the plant go to the cars behind them, in order.
  for (let k = 0; k < married; k++) s.packFrom[k] = N_ST;
  let p = married;
  for (let k = 0; k < starts[OUT_LINK[PACK_TEST]]; k++) {
    s.packFrom[p] = BOLT_GUN;
    s.packWait[p++] = 1;
  }
  for (let m = PACK_TEST; m >= PACK_FIRST; m--) {
    s.packFrom[p++] = m;
    if (m === PACK_FIRST) break;
    for (let k = 0; k < starts[OUT_LINK[m - 1]]; k++) {
      s.packFrom[p] = m;
      s.packWait[p++] = 1;
    }
  }

  STATIONS.forEach((station, m) => {
    const r = rng(seed * 7919 + m * 104729 + 17);
    for (let c = 0; c < MAX_CARS; c++) {
      const i = c * N_ST + m;
      s.cycle[i] = station.cycle + clamp(gauss(r), -2.2, 2.2) * 1.3;
      const draw = r();
      const size = -Math.log(1 - r() * 0.95);
      s.stopShare[i] = 0.2 + r() * 0.6;
      if (draw < station.long) {
        s.stopKind[i] = 2;
        s.stopBase[i] = 170 + size * 253;
      } else if (draw < station.long + station.short) {
        s.stopKind[i] = 1;
        s.stopBase[i] = 40 + size * 63;
      }
    }
  });
  const r = rng(seed * 31 + 5);
  for (let c = 0; c < MAX_CARS; c++) {
    for (let k = 0; k < DEFECTS.length; k++) s.defect[c * DEFECTS.length + k] = r();
    s.repair[c] = 720 + r() * 1500;
    const color = Math.floor(r() * CAR_COLORS);
    // Cars that stayed in the plant keep their color.
    s.color[c] = before && c + gone < before.run.n ? before.run.shift.color[c + gone] : color;
  }
  return s;
}

/* Choices -------------------------------------------------------------------------------------- */

export interface Choices {
  /** Where the repair crew is sent, and when. */
  crew: { t: number; station: number | null }[];
  pace: { t: number; fast: boolean }[];
  overtime: { t: number; on: boolean }[];
  /** The scripted bolt gun fault at the marriage station, and when it was cleared by hand, if it was. */
  incident: { t: number; minutes: number; cleared?: number } | null;
}

export const NO_CHOICES: Choices = { crew: [], pace: [], overtime: [], incident: null };

export const crewAt = (c: Choices) => c.crew.at(-1)?.station ?? null;
export const isFast = (c: Choices) => c.pace.at(-1)?.fast ?? false;
export const hasOvertime = (c: Choices) => c.overtime.at(-1)?.on ?? false;
const shiftEnd = (c: Choices) => SHIFT + (hasOvertime(c) ? OVERTIME : 0);

/** The choices known at time `t`, for a look back at what the forecast said then. */
export function choicesAt(c: Choices, t: number): Choices {
  return {
    crew: c.crew.filter((x) => x.t <= t),
    pace: c.pace.filter((x) => x.t <= t),
    overtime: c.overtime.filter((x) => x.t <= t),
    incident: c.incident && c.incident.t <= t ? c.incident : null,
  };
}

/** How long a stop of `base` seconds lasts from `start`, given when the repair crew is at the station. */
function stopLength(m: number, start: number, base: number, crew: Choices["crew"]): number {
  let at = start;
  let work = base;
  for (let i = 0; i < crew.length && work > 0; i++) {
    if (crew[i].station !== m) continue;
    const from = crew[i].t + CREW_WALK;
    const to = i + 1 < crew.length ? crew[i + 1].t : Infinity;
    if (to <= at || to <= from) continue;
    if (from > at) {
      if (work <= from - at) return at + work - start;
      work -= from - at;
      at = from;
    }
    const helped = Math.min(work / CREW_SPEED, to - at);
    work -= helped * CREW_SPEED;
    at += helped;
  }
  return at + work - start;
}

/* Solving a shift ------------------------------------------------------------------------------ */

export interface Run {
  shift: Shift;
  /** Cars solved. */
  n: number;
  end: number;
  /** Entry, end of work and exit of each car at each station, by `car * N_ST + station`. */
  enter: Float64Array;
  done: Float64Array;
  leave: Float64Array;
  stopAt: Float64Array;
  stopLen: Float64Array;
  /** 0 none, 1 short stop, 2 fault, 3 the scripted fault, 4 an allowance for stops still to come. */
  stopKind: Uint8Array;
  /** One bit per failed check. */
  fails: Uint8Array;
  /** When a car that needed repair leaves the repair bay. 0 for the others. */
  fixed: Float64Array;
}

const PAST = -1e9;

/**
 * Solves the shift. With `known`, it is the forecast made at that moment: everything up to then as it happened, then
 * average cycles with an allowance for stops. Without it, it is the whole shift as it will turn out.
 */
export function runLine(shift: Shift, choices: Choices, known = Infinity): Run {
  const end = shiftEnd(choices);
  const size = MAX_CARS * N_ST;
  const enter = new Float64Array(size);
  const done = new Float64Array(size);
  const leave = new Float64Array(size);
  const stopAt = new Float64Array(size);
  const stopLen = new Float64Array(size);
  const stopKind = new Uint8Array(size);
  const fails = new Uint8Array(MAX_CARS);
  const fixed = new Float64Array(MAX_CARS);
  const { crew, pace, incident } = choices;
  const crewNow = crewAt(choices);
  const fastAt = (t: number) => {
    let fast = false;
    for (const p of pace) if (p.t <= t) fast = p.fast;
    return fast;
  };
  let struck = false;
  let struckCar = -1;
  const bays = new Float64Array(REPAIR_BAYS);

  let n = 0;
  for (; n < MAX_CARS; n++) {
    const row = n * N_ST;
    for (let m = 0; m < N_ST; m++) {
      const i = row + m;
      const pack = m >= PACK_FIRST && m <= PACK_TEST;
      const from = pack ? shift.packFrom[n] : shift.bodyFrom[n];
      const wait = pack ? shift.packWait[n] : shift.bodyWait[n];
      // Behind it already as the shift began.
      if (m < from) {
        enter[i] = done[i] = PAST;
        const out = LINKS[OUT_LINK[m]];
        leave[i] = wait && out.to === from ? -out.travel : PAST;
        for (let k = 0; k < DEFECTS.length; k++) if (DEFECTS[k].at === m && shift.defect[n * DEFECTS.length + k] < DEFECTS[k].p) fails[n] |= 1 << k;
        continue;
      }
      let t = n > 0 ? leave[i - N_ST] : 0;
      for (const l of IN_LINKS[m]) t = Math.max(t, leave[row + LINKS[l].from] + LINKS[l].travel);
      if (t < 0) t = 0;
      enter[i] = t;

      const fast = fastAt(t);
      const soon = t >= known;
      let cycle = soon ? STATIONS[m].cycle + EXPECTED_REDO[m] : shift.cycle[i];
      if (fast) cycle *= FAST;

      // Checks: a failed one either repeats here or sends the car to the repair bay after the last test.
      if (!soon) {
        for (let k = 0; k < DEFECTS.length; k++) {
          if (DEFECTS[k].at !== m) continue;
          const suspect = k === BOLTS && struckCar >= 0 && n < struckCar + SUSPECT_CARS;
          if (suspect || shift.defect[n * DEFECTS.length + k] < DEFECTS[k].p * (fast ? FAST_DEFECTS : 1)) {
            fails[n] |= 1 << k;
            cycle += DEFECTS[k].redo;
          }
        }
      }

      let at = t + cycle * shift.stopShare[i];
      let base = soon ? 0 : shift.stopBase[i];
      let kind = base > 0 ? shift.stopKind[i] : 0;
      let len = base > 0 ? stopLength(m, at, base, crew) : 0;
      if (incident && !struck && m === BOLT_GUN && t + cycle + len > incident.t && !(kind && at + len <= incident.t)) {
        // The gun fails on the car being bolted, or on the next one in.
        struck = true;
        struckCar = n;
        if (!(kind && at < incident.t)) at = Math.max(t + 5, incident.t);
        base = Math.max(0, incident.t - at) + incident.minutes * 60;
        kind = 3;
        len = stopLength(m, at, base, crew);
        if (incident.cleared !== undefined) len = clamp(len, 0, Math.max(5, incident.cleared - at));
      }
      // A forecast doesn't know about a stop that has not begun.
      if (kind !== 3 && (soon || at >= known)) {
        len = EXPECTED_STOP[m] * LUMPS * (crewNow === m ? 1 / CREW_SPEED : 1);
        kind = 4;
        at = t + cycle / 2;
      }
      stopAt[i] = at;
      stopLen[i] = len;
      stopKind[i] = kind;
      done[i] = t + cycle + len;

      const out = OUT_LINK[m];
      leave[i] = done[i];
      if (out >= 0 && n >= LINKS[out].cap) leave[i] = Math.max(done[i], enter[(n - LINKS[out].cap) * N_ST + LINKS[out].to]);
    }
    if (fails[n] && needsBay(fails[n])) {
      const off = leave[row + LAST];
      const bay = bays.indexOf(Math.min(...bays));
      bays[bay] = Math.max(off, bays[bay]) + shift.repair[n];
      fixed[n] = bays[bay];
    }
    if (enter[row] > end && enter[row + PACK_FIRST] > end) break;
  }
  return { shift, n: Math.min(n + 1, MAX_CARS), end, enter, done, leave, stopAt, stopLen, stopKind, fails, fixed };
}

/** True when a failed check can't be put right at its own station. */
const needsBay = (fails: number) => DEFECTS.some((d, k) => d.redo === 0 && (fails & (1 << k)) !== 0);

/* Reading a solved shift ----------------------------------------------------------------------- */

/** The first car that leaves station `m` after `t`. Cars never overtake, so exits are in order. */
export function carAt(run: Run, m: number, t: number): number {
  let lo = 0;
  let hi = run.n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (run.leave[mid * N_ST + m] > t) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

type State = "working" | "stopped" | "blocked" | "starved";

export interface Now {
  state: State;
  /** When this state began. */
  since: number;
  car: number;
  /** The stop in progress: its reason and when it is expected to clear. */
  why: string;
  clears: number;
  kind: number;
}

export function stationNow(run: Run, m: number, t: number): Now {
  const car = carAt(run, m, t);
  const none = { why: "", clears: 0, kind: 0 };
  if (car >= run.n) return { state: "starved", since: run.end, car, ...none };
  const i = car * N_ST + m;
  const before = car > 0 ? Math.max(0, run.leave[i - N_ST]) : 0;
  if (t < run.enter[i]) return { state: "starved", since: before, car, ...none };
  if (t >= run.done[i]) return { state: "blocked", since: run.done[i], car, ...none };
  const at = run.stopAt[i];
  const len = run.stopLen[i];
  if (len > 0 && t >= at && t < at + len) return { state: "stopped", since: at, car, why: stopReason(m, run.stopKind[i]), clears: at + len, kind: run.stopKind[i] };
  return { state: "working", since: run.enter[i], car, ...none };
}

const stopReason = (m: number, kind: number) => STATIONS[m].why[kind === 1 ? 0 : 1];

/** Cars built, which means off the end of the test line, by time `t`. */
export const builtBy = (run: Run, t: number) => carAt(run, LAST, t);
export const plannedBy = (t: number) => Math.min(PLAN, t / TAKT);

export interface Split {
  working: number;
  stopped: number;
  blocked: number;
  starved: number;
  cars: number;
}

const overlap = (a: number, b: number, from: number, to: number) => Math.max(0, Math.min(b, to) - Math.max(a, from));

/** How station `m` spent the time between `from` and `to`, in seconds. The four parts add up to the whole of it. */
export function splitTime(run: Run, m: number, from: number, to: number): Split {
  const out: Split = { working: 0, stopped: 0, blocked: 0, starved: 0, cars: 0 };
  for (let c = carAt(run, m, from); c < run.n; c++) {
    const i = c * N_ST + m;
    const before = c > 0 ? Math.max(0, run.leave[i - N_ST]) : 0;
    if (before >= to) break;
    out.starved += overlap(before, run.enter[i], from, to);
    const stop = run.stopLen[i] > 0 ? overlap(run.stopAt[i], run.stopAt[i] + run.stopLen[i], from, to) : 0;
    out.stopped += stop;
    out.working += overlap(run.enter[i], run.done[i], from, to) - stop;
    out.blocked += overlap(run.done[i], run.leave[i], from, to);
    if (run.leave[i] > from && run.leave[i] <= to) out.cars++;
  }
  return out;
}

/** Cars in link `l` at time `t`. */
export function inLink(run: Run, l: number, t: number): number {
  const link = LINKS[l];
  let lo = 0;
  let hi = run.n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (run.enter[mid * N_ST + link.to] > t) hi = mid;
    else lo = mid + 1;
  }
  return Math.max(0, carAt(run, link.from, t) - lo);
}

/* What the shift lost -------------------------------------------------------------------------- */

export interface Losses {
  /** Cars lost to stops, by the station that caused them. */
  byStation: number[];
  /** Cars set aside for stops still to come, in a forecast. */
  allowance: number;
  built: number;
}

/**
 * Which stops cost cars. It starts from the last car off the line and walks back through whatever each car was waiting
 * for: the car ahead, a late arrival, or a full buffer downstream. Only stops on that path delayed the last car, so
 * each is charged to the station that caused it, however far down the line it was felt.
 */
export function traceLosses(run: Run, until: number): Losses {
  const byStation = STATIONS.map(() => 0);
  const built = builtBy(run, until);
  let allowance = 0;
  let c = built - 1;
  let m = LAST;
  for (let guard = 0; guard < 40_000 && c >= 0; guard++) {
    const i = c * N_ST + m;
    if (run.enter[i] < 0) break;
    const out = OUT_LINK[m];
    if (run.leave[i] > run.done[i] && out >= 0 && c >= LINKS[out].cap) {
      c -= LINKS[out].cap;
      m = LINKS[out].to;
    }
    // Blocked cars wait on an entry downstream, so the walk picks up from that entry. Others count their own stop first.
    else if (run.stopKind[i] === 4) allowance += run.stopLen[i];
    else byStation[m] += run.stopLen[i];
    const j = c * N_ST + m;
    const enter = run.enter[j];
    if (enter <= 0) break;
    if (c > 0 && run.leave[j - N_ST] >= enter - 1e-6) {
      c -= 1;
      continue;
    }
    const link = IN_LINKS[m].find((l) => run.leave[c * N_ST + LINKS[l].from] + LINKS[l].travel >= enter - 1e-6);
    if (link === undefined) break;
    m = LINKS[link].from;
  }
  return { byStation: byStation.map((s) => s / TAKT), allowance: allowance / TAKT, built };
}
