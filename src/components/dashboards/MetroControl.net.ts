/**
 * The fictional Lindmoor Metro: four lines, 113 stations, 40 traction substations and six
 * monitored tunnel sections. Pure data, built once at module load.
 *
 * Every train runs a loop: out from the first station to the last, a turnaround, back again
 * and a turnaround. A train's place on that loop is its progress in seconds, so a late train
 * is simply a train whose progress is behind the timetable.
 */
import { rng } from "@/lib/data";

export const NETWORK = "Lindmoor Metro";
/** Seconds a train waits at each terminus before running back. */
const TURN = 240;
/** Passengers a train carries at 100% load. */
export const CAPACITY = 1000;
const SUBS_PER_LINE = 10;
/** Substation rating in MW. */
export const SUB_RATING = 8;
/** Nominal rail voltage, DC. */
export const NOMINAL_V = 750;

interface LineSpec {
  code: string;
  name: string;
  letter: string;
  /** Scheduled interval between trains, in seconds, before rounding to a whole number of trains. */
  target: number;
  stations: string[];
  hubs: Record<string, number>;
}

const SPECS: LineSpec[] = [
  {
    code: "HBR",
    name: "Harbour line",
    letter: "H",
    target: 150,
    hubs: { "Harbour Exchange": 3.6, "Old Customs": 2.4, Saltmarket: 2.1 },
    stations: [
      "Westgate Sands",
      "Alder Row",
      "Quayside",
      "Pellham Docks",
      "Saltmarket",
      "Brennan Wharf",
      "Lantern Hill",
      "Cobble Lane",
      "Fisher's Yard",
      "Harbour Exchange",
      "Old Customs",
      "Ropewalk",
      "Gullhaven",
      "Marten Square",
      "Tidewater",
      "Selcombe Road",
      "Ferryhouse",
      "Drydock",
      "Hollin Bay",
      "Anchor Street",
      "Kestrel Point",
      "Beacon Cross",
      "Shellbrook",
      "Marram Fields",
      "Sandling",
      "Oystergate",
      "Pilot's Rest",
      "Corran Strand",
      "Wrackley",
      "Seawall",
      "Harbour East",
    ],
  },
  {
    code: "CRS",
    name: "Crescent line",
    letter: "C",
    target: 165,
    hubs: { "Lindmoor Central": 4.6, "Mercer Street": 3.4, "Tollgate Road": 2.8, "Crescent Gardens": 2.2, Bellfounders: 2.4 },
    stations: [
      "Larkspur",
      "Upper Fennick",
      "Fennick Green",
      "Glasshouse",
      "Halloran Park",
      "Crescent Gardens",
      "Tollgate Road",
      "Mercer Street",
      "Velling Park",
      "Orchard Mews",
      "Lindmoor Central",
      "Bellfounders",
      "Copperhall",
      "Weaver's Cross",
      "Saddlers Row",
      "St Ivo's",
      "Moat Lane",
      "Dunmere",
      "Calder Rise",
      "Pennant Hill",
      "Thornwick Gate",
      "Hollowmere",
      "Ashcombe Vale",
      "Linnet Way",
      "Brackenridge",
      "Stourley",
      "Redcap",
      "Millrace End",
      "Southfold",
    ],
  },
  {
    code: "MRD",
    name: "Meridian line",
    letter: "M",
    target: 195,
    hubs: { "Compass Square": 3.2, Observatory: 2.0, Clockhouse: 2.3 },
    stations: [
      "Eastmere",
      "Ravensholt",
      "Quillon Street",
      "Observatory",
      "Meridian Park",
      "Starling Road",
      "Compass Square",
      "Lodestone",
      "Clockhouse",
      "Brightwater",
      "Juniper Hill",
      "Almonry",
      "Sextant Row",
      "Polaris Way",
      "Cartwright Green",
      "Hearthside",
      "Ember Lane",
      "Gilded Court",
      "Wickmere Cross",
      "Fallowdene",
      "Orrery Gardens",
      "Tilling Road",
      "Westerly",
      "Greywater Hill",
      "Hayward Fields",
      "Meridian West",
      "Lowmoor",
    ],
  },
  {
    code: "FDY",
    name: "Foundry line",
    letter: "F",
    target: 210,
    hubs: { "Foundry Square": 3.1, Steelhouse: 2.2, Crucible: 1.9 },
    stations: [
      "Ironside",
      "Forge Street",
      "Smelter's Yard",
      "Anvil Green",
      "Bellows Lane",
      "Crucible",
      "Kilnworth",
      "Furnace Hill",
      "Foundry Square",
      "Steelhouse",
      "Rivet Row",
      "Tinplate",
      "Coalhaven",
      "Slagmoor",
      "Ingot Park",
      "Puddler's Way",
      "Brassmere",
      "Copper Beech",
      "Chain Walk",
      "Wheelwright",
      "Ostlers Lane",
      "Cinderhill",
      "Ashlar Lane",
      "Pitwheel",
      "Hammerton",
      "Northforge",
    ],
  },
];

interface Station {
  id: number;
  line: number;
  /** Position along its line, from 0. */
  idx: number;
  name: string;
  code: string;
  km: number;
  /** Share of network demand relative to the average station (mean 1). */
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

function codeFor(name: string, used: Set<string>): string {
  const words = name
    .replace(/'s\b/g, "s")
    .replace(/[^A-Za-z ]/g, "")
    .toUpperCase()
    .split(" ")
    .filter(Boolean);
  const a = words[0];
  const b = words[1] ?? "";
  const cons = (w: string) => w.slice(1).replace(/[AEIOU]/g, "");
  const candidates = b
    ? [a[0] + b[0] + (cons(b)[0] ?? b[1]), a[0] + cons(a)[0] + b[0], a.slice(0, 2) + b[0], a[0] + b.slice(0, 2)]
    : [a[0] + cons(a).slice(0, 2), a.slice(0, 3), a[0] + cons(a)[0] + a[a.length - 1], a[0] + cons(a)[1] + cons(a)[2]];
  for (const c of candidates) if (c && c.length === 3 && !used.has(c)) return c;
  for (let i = 2; i < 10; i++) {
    const c = `${a.slice(0, 2)}${i}`;
    if (!used.has(c)) return c;
  }
  return a.slice(0, 3);
}

const runTime = (km: number) => 22 + km / (52 / 3600);
const dwellAt = (w: number) => 25 + 14 * Math.min(1, w / 2.5);

interface Asset {
  station: number;
  kind: "Escalator" | "Lift";
  num: number;
}

function build() {
  const r = rng(4711);
  const used = new Set<string>();
  const stations: Station[] = [];
  const lines: Line[] = [];
  const assets: Asset[] = [];
  let trainFrom = 0;
  SPECS.forEach((spec, li) => {
    const n = spec.stations.length;
    const centre = (n - 1) / 2;
    const km: number[] = [0];
    for (let i = 1; i < n; i++) {
      const central = Math.abs(i - 0.5 - centre) / centre;
      km.push(km[i - 1] + 0.75 + 0.55 * central + r() * 0.45);
    }
    const first = stations.length;
    spec.stations.forEach((name, i) => {
      const code = codeFor(name, used);
      used.add(code);
      const bell = Math.exp(-(((i - centre) / (n * 0.2)) ** 2));
      const weight = spec.hubs[name] ?? 0.4 + 1.5 * bell + r() * 0.35;
      stations.push({ id: first + i, line: li, idx: i, name, code, km: km[i], weight, area: 0, hall: 0, assetFrom: 0, assetTo: 0, cameras: 0 });
    });
    lines.push({
      id: li,
      code: spec.code,
      name: spec.name,
      letter: spec.letter,
      first,
      n,
      km,
      length: km[n - 1],
      stops: 2 * n - 2,
      cycle: 0,
      trains: 0,
      headway: spec.target,
      arr: [],
      dep: [],
      knotT: [],
      knotS: [],
      trainFrom: 0,
      subFrom: li * SUBS_PER_LINE,
      zone: Array.from({ length: n }, (_, i) => Math.min(SUBS_PER_LINE - 1, Math.floor((i * SUBS_PER_LINE) / n))),
    });
  });

  // Weights average 1 across the network, so a station's share of demand is weight / 113.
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
/** Spare trains in depots, so the fleet is 190. */
export const FLEET = 190;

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

/** A train's running number, like C214. */
export const trainNumber = (id: number) => {
  const line = LINES[TRAIN_LINE[id]];
  return `${line.letter}${(line.id + 1) * 100 + (id - line.trainFrom) + 1}`;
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

const TUNNEL_DEFS: [number, number][] = [
  [0, 4],
  [0, 9],
  [1, 6],
  [1, 10],
  [2, 6],
  [3, 8],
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

/** The scenario's tunnel: T3 on the Crescent line. */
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

/** Network entries per second at a time of day, for about 4 million journeys a day. */
const RAW = (h: number) => {
  if (h < 5.5 || h > 24.6) return 0;
  const ramp = Math.min(1, (h - 5.5) / 0.6) * Math.min(1, (24.6 - h) / 0.8);
  return ramp * (0.34 + 0.78 * Math.exp(-(((h - 8.3) / 0.95) ** 2)) + 0.66 * Math.exp(-(((h - 17.7) / 1.15) ** 2)) + 0.3 * Math.exp(-(((h - 13) / 2.4) ** 2)));
};
const NORM = (() => {
  let sum = 0;
  for (let m = 0; m < 1440 * 2; m++) sum += RAW(m / 120) * 30;
  return 4_000_000 / sum;
})();

const tod = (t: number) => ((t % 86400) + 86400) % 86400;
export const demandRate = (t: number) => {
  const h = tod(t) / 3600;
  return RAW(h < 1 ? h + 24 : h) * NORM;
};

/** Demand at time t relative to the morning peak. */
export const demandFactor = (t: number) => demandRate(t) / demandRate(8.3 * 3600);

export const DAY = 86400;
const pad = (n: number) => String(n).padStart(2, "0");
/** Clock time of a sim second, like 08:14. */
export const clock = (t: number, seconds = false) => {
  const x = Math.floor(tod(t));
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}${seconds ? `:${pad(x % 60)}` : ""}`;
};
