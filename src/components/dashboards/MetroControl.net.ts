/**
 * Four New York City subway lines, the 1, 7, L and G, with their real stations in order and the real entries at each
 * station in every hour of one day (MetroControl.data.ts). Trains, timetables, power, tunnels and staff are simulated.
 * Pure data, built once at module load.
 *
 * Every train runs a loop: out from the first station to the last, a turnaround, back again
 * and a turnaround. A train's place on that loop is its progress in seconds, so a late train
 * is simply a train whose progress is behind the timetable.
 */
import { rng } from "@/lib/data";
import { REAL_DAY, REAL_LINES, SUBWAY_HOURLY } from "@/components/dashboards/MetroControl.data";

export { REAL_DAY };
/** Seconds a train waits at each terminus before running back. */
const TURN = 240;
/** Passengers a train carries at 100% load. */
export const CAPACITY = 1000;
const SUBS_PER_LINE = 10;
/** Substation rating in MW. */
export const SUB_RATING = 8;
/** Nominal rail voltage, DC. */
export const NOMINAL_V = 625;
/**
 * Riders on the platforms for every rider counted at the gates. Gate entries miss riders who change from other lines,
 * so the simulated platforms and trains carry more than the real entries. Simulated.
 */
export const THROUGH = 2.4;

/** Simulated scheduled interval between trains, in seconds, before rounding to a whole number of trains. */
const HEADWAY: Record<string, number> = { "1": 240, "7": 150, L: 180, G: 420 };
/** Short names for each line's two ends, for direction labels. */
const ENDS: Record<string, [string, string]> = { "1": ["Van Cortlandt", "South Ferry"], "7": ["Hudson Yards", "Flushing"], L: ["8 Av", "Canarsie"], G: ["Court Sq", "Church Av"] };

interface Station {
  id: number;
  line: number;
  /** Position along its line, from 0. */
  idx: number;
  name: string;
  code: string;
  km: number;
  /** Real entries in each hour of the day, this line's share of the station complex. */
  hourly: number[];
  /** Real entries on the day relative to the average station (mean 1). */
  weight: number;
  /** Platform area per direction, m². */
  area: number;
  /** Ticket hall area, m². */
  hall: number;
  /** Index of its first asset in ASSETS. */
  assetFrom: number;
  assetTo: number;
  cameras: number;
}

export interface Line {
  id: number;
  code: string;
  name: string;
  letter: string;
  /** Short names of the first and last stations. */
  ends: [string, string];
  /** Global id of the line's first station. */
  first: number;
  n: number;
  km: number[];
  length: number;
  /** Loop stops: 2n − 2 of them, stop 0 is the first station departing outbound. */
  stops: number;
  /** Cycle seconds for one full loop. */
  cycle: number;
  trains: number;
  /** Scheduled interval between trains, s. */
  headway: number;
  arr: number[];
  dep: number[];
  /** Piecewise-linear loop profile: time in cycle to loop position in km (0 to 2 × length). */
  knotT: number[];
  knotS: number[];
  /** Global id of the first train on this line. */
  trainFrom: number;
  /** Global id of the line's first substation. */
  subFrom: number;
  /** Substation zone of each station on the line. */
  zone: number[];
}

/** Station index on the line for a loop stop. */
export const stationOfStop = (line: Line, k: number) => (k <= line.n - 1 ? k : 2 * line.n - 2 - k);
/** Direction a train leaves a stop in: 0 outbound, 1 inbound. */
export const depDir = (line: Line, k: number) => (k < line.n - 1 ? 0 : 1);
/** Section index (between station a and a + 1) of the run after leaving stop k. */
export const sectionAfter = (line: Line, k: number) => Math.min(stationOfStop(line, k), stationOfStop(line, (k + 1) % line.stops));

/** Seconds to run a section: 22 s to start and stop, then 40 km/h. */
const runTime = (km: number) => 22 + km / (40 / 3600);
const dwellAt = (w: number) => 25 + 14 * Math.min(1, w / 2.5);

interface Asset {
  station: number;
  kind: "Escalator" | "Lift";
  num: number;
}

function build() {
  const r = rng(4711);
  const stations: Station[] = [];
  const lines: Line[] = [];
  const assets: Asset[] = [];
  let trainFrom = 0;
  REAL_LINES.forEach((spec, li) => {
    const n = spec.stations.length;
    const km = spec.stations.map((st) => st.km);
    const first = stations.length;
    spec.stations.forEach((st, i) => {
      const weight = st.hourly.reduce((a, b) => a + b, 0);
      stations.push({ id: first + i, line: li, idx: i, name: st.name, code: st.code, km: km[i], hourly: st.hourly, weight, area: 0, hall: 0, assetFrom: 0, assetTo: 0, cameras: 0 });
    });
    lines.push({
      id: li,
      code: spec.code,
      name: spec.name,
      letter: spec.code,
      ends: ENDS[spec.code] ?? [spec.stations[0].name, spec.stations[n - 1].name],
      first,
      n,
      km,
      length: km[n - 1],
      stops: 2 * n - 2,
      cycle: 0,
      trains: 0,
      headway: HEADWAY[spec.code] ?? 240,
      arr: [],
      dep: [],
      knotT: [],
      knotS: [],
      trainFrom: 0,
      subFrom: li * SUBS_PER_LINE,
      zone: Array.from({ length: n }, (_, i) => Math.min(SUBS_PER_LINE - 1, Math.floor((i * SUBS_PER_LINE) / n))),
    });
  });

  // Weights average 1 across the network.
  const mean = stations.reduce((a, s) => a + s.weight, 0) / stations.length;
  for (const s of stations) {
    s.weight /= mean;
    s.area = Math.round(200 + 100 * s.weight);
    s.hall = Math.round(320 + 160 * s.weight);
    s.cameras = 4 + Math.round(s.weight * 3);
    const esc = Math.max(2, Math.min(10, Math.round(1 + 1.8 * s.weight)));
    const lifts = s.weight > 0.9 ? 1 + Math.round(s.weight * 0.7) : r() < 0.6 ? 1 : 0;
    s.assetFrom = assets.length;
    for (let e = 0; e < esc; e++) assets.push({ station: s.id, kind: "Escalator", num: e + 1 });
    for (let l = 0; l < lifts; l++) assets.push({ station: s.id, kind: "Lift", num: l + 1 });
    s.assetTo = assets.length;
  }

  for (const line of lines) {
    const { n, km } = line;
    const L = line.length;
    const M = line.stops;
    const pos = (k: number) => (k <= n - 1 ? km[k] : 2 * L - km[stationOfStop(line, k)]);
    const arr = new Array<number>(M).fill(0);
    const dep = new Array<number>(M).fill(0);
    const knotT = [0];
    const knotS = [0];
    let t = 0;
    for (let k = 1; k <= M; k++) {
      const from = pos(k - 1);
      const to = k === M ? 2 * L : pos(k);
      t += runTime(Math.abs(to - from));
      const st = stations[line.first + stationOfStop(line, k % M)];
      const dwell = k === n - 1 || k === M ? TURN : dwellAt(st.weight);
      knotT.push(t);
      knotS.push(to);
      if (k < M) arr[k] = t;
      t += dwell;
      knotT.push(t);
      knotS.push(to);
      if (k < M) dep[k] = t;
    }
    line.cycle = t;
    arr[0] = t - TURN;
    dep[0] = 0;
    line.arr = arr;
    line.dep = dep;
    line.knotT = knotT;
    line.knotS = knotS;
    line.trains = Math.round(line.cycle / line.headway);
    line.headway = line.cycle / line.trains;
    line.trainFrom = trainFrom;
    trainFrom += line.trains;
  }

  return { stations, lines, assets, trains: trainFrom };
}

const NET = build();
export const STATIONS = NET.stations;
export const LINES = NET.lines;
export const ASSETS = NET.assets;
export const TRAIN_COUNT = NET.trains;
/** Simulated fleet: the trains in service plus about one spare in eight. */
export const FLEET = Math.ceil(TRAIN_COUNT * 1.12);

/** Line of each train. */
export const TRAIN_LINE: number[] = LINES.flatMap((l) => Array.from({ length: l.trains }, () => l.id));

const DRIVER_FIRST = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M", "N", "P", "R", "S", "T", "V", "W", "Y"];
const DRIVER_LAST = [
  "Ashdown",
  "Brannock",
  "Calloway",
  "Delacourt",
  "Elsworth",
  "Farrant",
  "Garside",
  "Halvorsen",
  "Ibbotson",
  "Jessop",
  "Kettering",
  "Lowther",
  "Marchetti",
  "Nwosu",
  "Okonedo",
  "Pargeter",
  "Quarrie",
  "Rowntree",
  "Sallow",
  "Treadwell",
  "Underhay",
  "Varga",
  "Whitlock",
  "Yardley",
];

/** A train's simulated running number, like 7-14. */
export const trainNumber = (id: number) => {
  const line = LINES[TRAIN_LINE[id]];
  return `${line.letter}-${String(id - line.trainFrom + 1).padStart(2, "0")}`;
};

export const driverOf = (id: number) => `${DRIVER_FIRST[(id * 7) % DRIVER_FIRST.length]}. ${DRIVER_LAST[(id * 11 + 3) % DRIVER_LAST.length]}`;

export interface Substation {
  id: number;
  line: number;
  zone: number;
  name: string;
}

export const SUBSTATIONS: Substation[] = LINES.flatMap((line) =>
  Array.from({ length: SUBS_PER_LINE }, (_, z) => {
    const firstStation = line.zone.indexOf(z);
    return { id: line.subFrom + z, line: line.id, zone: z, name: `${STATIONS[line.first + Math.max(0, firstStation)].name} substation` };
  }),
);

export interface Tunnel {
  id: number;
  code: string;
  line: number;
  /** Section between station a and a + 1 on the line. */
  a: number;
  name: string;
  /** Substation that feeds the section, and the neighbour that picks up its load when it is isolated. */
  feed: number;
  neighbour: number;
  /** Ventilation fans in the section. */
  fans: number;
}

/** Simulated monitored sections, all underground: line and the station each starts from. */
const TUNNEL_DEFS: [number, number][] = [
  [0, 24],
  [0, 29],
  [1, 3],
  [1, 1],
  [3, 12],
  [2, 4],
];

export const TUNNELS: Tunnel[] = TUNNEL_DEFS.map(([li, a], i) => {
  const line = LINES[li];
  const z = line.zone[a];
  const zn = line.zone[a + 1] !== z ? line.zone[a + 1] : z < SUBS_PER_LINE - 1 ? z + 1 : z - 1;
  return {
    id: i,
    code: `T${i + 1}`,
    line: li,
    a,
    name: `${STATIONS[line.first + a].name} to ${STATIONS[line.first + a + 1].name}`,
    feed: line.subFrom + z,
    neighbour: line.subFrom + zn,
    fans: 2 + (i % 3),
  };
});

/** The drill's tunnel: T3, the 7 line under the East River. */
export const SCENARIO_TUNNEL = 2;

/** Loop position (km, 0 to 2 × length) at a time in the cycle. */
export function loopPos(line: Line, tau: number): number {
  const T = line.knotT;
  const S = line.knotS;
  const x = ((tau % line.cycle) + line.cycle) % line.cycle;
  let lo = 0;
  let hi = T.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (T[mid] <= x) lo = mid;
    else hi = mid;
  }
  const span = T[hi] - T[lo];
  return span > 0 ? S[lo] + ((S[hi] - S[lo]) * (x - T[lo])) / span : S[lo];
}

export interface Where {
  /** Loop stop the train is at or last left. */
  stop: number;
  /** True while standing at the stop. */
  dwell: boolean;
}

/** Which stop a train is at, or which one it last left, at a time in the cycle. */
export function whereAt(line: Line, tau: number): Where {
  const x = ((tau % line.cycle) + line.cycle) % line.cycle;
  const M = line.stops;
  if (x >= line.arr[0]) return { stop: 0, dwell: true };
  for (let k = M - 1; k >= 1; k--) {
    if (x >= line.dep[k]) return { stop: k, dwell: false };
    if (x >= line.arr[k]) return { stop: k, dwell: true };
  }
  return { stop: 0, dwell: false };
}

/** Next departure, as absolute progress, strictly after progress p. */
export function nextDeparture(line: Line, p: number): { at: number; stop: number } {
  const C = line.cycle;
  const base = Math.floor(p / C) * C;
  const x = p - base;
  for (let k = 1; k < line.stops; k++) if (line.dep[k] > x) return { at: base + line.dep[k], stop: k };
  return { at: base + C, stop: 0 };
}

/** Track position for drawing: km from the first station and direction (0 outbound, 1 inbound). */
export function trackOf(line: Line, s: number): { km: number; dir: 0 | 1 } {
  const L = line.length;
  return s < L ? { km: s, dir: 0 } : { km: 2 * L - s, dir: 1 };
}

const tod = (t: number) => ((t % 86400) + 86400) % 86400;

/** Per-second rate at a time of day from 24 hourly counts, linear between the middles of the hours. */
function hourlyRate(hours: ArrayLike<number>, t: number): number {
  const u = tod(t) / 3600 - 0.5;
  const f = u - Math.floor(u);
  const i0 = (Math.floor(u) + 24) % 24;
  return (hours[i0] * (1 - f) + hours[(i0 + 1) % 24] * f) / 3600;
}

/** Real entries an hour across the four lines. */
const NET_HOURLY = Array.from({ length: 24 }, (_, h) => STATIONS.reduce((a, st) => a + st.hourly[h], 0));
const PEAK = Math.max(...NET_HOURLY) / 3600;

/** Gate entries per second across the four lines at a time of day, from the real day. */
export const demandRate = (t: number) => hourlyRate(NET_HOURLY, t);

/** Gate entries per second at one station, from the real day. */
export const stationRate = (id: number, t: number) => hourlyRate(STATIONS[id].hourly, t);

/** Demand at time t relative to the day's busiest hour. */
export const demandFactor = (t: number) => demandRate(t) / PEAK;

/** Real entries from midnight to a time of day, across the four lines or, with `all`, the whole subway. */
export function entriesSinceMidnight(t: number, all = false): number {
  const hours = all ? SUBWAY_HOURLY : NET_HOURLY;
  const end = tod(t);
  let sum = 0;
  for (let x = 0; x < end; x += 60) sum += hourlyRate(hours, x + Math.min(30, (end - x) / 2)) * Math.min(60, end - x);
  return sum;
}

export const DAY = 86400;
const pad = (n: number) => String(n).padStart(2, "0");
/** Clock time of a sim second, like 08:14. */
export const clock = (t: number, seconds = false) => {
  const x = Math.floor(tod(t));
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}${seconds ? `:${pad(x % 60)}` : ""}`;
};
