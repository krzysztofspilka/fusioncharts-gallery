/**
 * New York's yellow taxis on Saturday 1 November 2025, the busiest yellow-taxi day of 2025.
 *
 * Real: every pickup that day, by zone and quarter hour, with its fares, tips and trip lengths, and
 * where trips went (`TaxiFleet.data.ts`). The clock replays the day 30 times faster.
 * Simulated: the fleet. A seeded agent model of 9,178 cabs, the November 2025 daily average, serves
 * the real requests. Car positions, drivers, EVs and corporate accounts are illustrative.
 * Pure functions only: `step` copies what it changes, so React may call it twice in development.
 */
import { rng } from "@/lib/data";
import type { Status } from "@/components/dashboards/kit";
import {
  TAXI_DAY,
  TAXI_DISTRICTS,
  TAXI_DROPOFFS,
  TAXI_FLOWS,
  TAXI_JFK_QUARTERS,
  TAXI_QUARTER_FARES,
  TAXI_QUARTERS,
  TAXI_USUAL,
  TAXI_ZONE_HOURS,
  TAXI_ZONE_STATS,
  TAXI_ZONES,
} from "@/components/dashboards/TaxiFleet.data";

export const CITY = "New York";
export const DAY_LABEL = TAXI_DAY.label;
/** Yellow cabs on the road on an average November 2025 day, from the TLC's monthly report. */
export const FLEET = TAXI_DAY.vehiclesPerDay;
/** The model's constants were tuned for 2,500 cars. This scales them to the real fleet. */
const SCALE = FLEET / 2500;
const ZONE_COUNT = TAXI_ZONES.length;
export const ACCOUNT_COUNT = 180;
export const TICK_MS = 1000;
/** Sim seconds per tick: the real day replays 30 times faster. */
export const LIVE_SPEED = 30;
export const MIN = 60;
export const HOUR = 3600;
const DAY = 86400;
export const UTIL_TARGET = 55;
export const SLA = 95;
export const BAYS = Math.round((80 * SCALE) / 10) * 10;
export const WATCH_RATIO = 2;
export const CRITICAL_RATIO = 3;
/** One car in this many is drawn on the map. */
export const CAR_STEP = 24;

/** The sim clock counts seconds from Saturday 1 November 2025, 00:00, New York time. */
export const LIVE_START = 17 * HOUR + 45 * MIN;
export const SCENARIO = {
  start: 22 * HOUR + 26 * MIN,
  concertEnd: 22 * HOUR + 30 * MIN,
  reposition: 22 * HOUR + 34 * MIN,
  crash: 22 * HOUR + 38 * MIN,
  surgeEnd: 22 * HOUR + 40 * MIN,
  safe: 22 * HOUR + 41 * MIN,
  crashClear: 22 * HOUR + 44 * MIN,
  end: 22 * HOUR + 58 * MIN,
  requests: 3000,
  cars: 400,
};
export const SCENARIO_SECONDS = 90;
export const SCENARIO_SPEED = (SCENARIO.end - SCENARIO.start) / SCENARIO_SECONDS;

const SUB_DT = 6;
const WARMUP = 20 * MIN;
/** The state mix stream takes a sample every 30 sim seconds: once a tick at replay speed. */
const STREAM_S = 30;

/* Random helpers ------------------------------------------------------------------------ */

type Rand = () => number;

function gauss(rand: Rand): number {
  const u = Math.max(1e-9, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

function poisson(mean: number, rand: Rand): number {
  if (mean <= 0) return 0;
  if (mean > 30) return Math.max(0, Math.round(mean + Math.sqrt(mean) * gauss(rand)));
  const limit = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rand();
  } while (p > limit);
  return k - 1;
}

function cumulative(weights: ArrayLike<number>): Float64Array {
  const out = new Float64Array(weights.length);
  let sum = 0;
  for (let i = 0; i < weights.length; i++) {
    sum += weights[i];
    out[i] = sum;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

function pick(cum: Float64Array, rand: Rand): number {
  const u = rand();
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < u) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* Clock --------------------------------------------------------------------------------- */

const pad = (n: number) => String(n).padStart(2, "0");
const dayOf = (t: number) => Math.floor(t / DAY);
const secOfDay = (t: number) => ((t % DAY) + DAY) % DAY;

export function clock(t: number): string {
  const s = secOfDay(t);
  return `${pad(Math.floor(s / HOUR))}:${pad(Math.floor((s % HOUR) / MIN))}`;
}

export function clockS(t: number): string {
  const s = Math.floor(secOfDay(t));
  return `${clock(t)}:${pad(s % MIN)}`;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Saturday is weekday 5, counting from Monday. */
export const weekdayOf = (t: number) => (((5 + dayOf(t)) % 7) + 7) % 7;
export const dayName = (t: number) => WEEKDAYS[weekdayOf(t)];
/** Midnight at the start of the replayed day that holds t. */
export const dayStartOf = (t: number) => dayOf(t) * DAY;

/** "2025-11-01 22:30" for FusionTime. */
export function stamp(t: number): string {
  const d = new Date(Date.UTC(2025, 10, 1) + Math.floor(t) * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/* The real day -------------------------------------------------------------------------- */

const N = ZONE_COUNT;
const QUARTER = 15 * MIN;
const quarterIndex = (t: number) => Math.floor(secOfDay(t) / QUARTER) % 96;
/** Citywide pickups a minute in each quarter hour. */
const QPM = TAXI_QUARTERS.map((n) => n / 15);
const HOUR_TOTAL = Array.from({ length: 24 }, (_, h) => TAXI_QUARTERS.slice(h * 4, h * 4 + 4).reduce((a, b) => a + b, 0));
/** Pickups a minute by quarter hour and zone: the zone's hour, shaped like the city's quarter hours. */
const RATE = new Float32Array(96 * N);
for (let q = 0; q < 96; q++) {
  const h = q >> 2;
  for (let z = 0; z < N; z++) RATE[q * N + z] = HOUR_TOTAL[h] ? (TAXI_ZONE_HOURS[z][h] * QPM[q]) / HOUR_TOTAL[h] : 0;
}
const rateOf = (z: number, t: number) => RATE[quarterIndex(t) * N + z];
/** Citywide pickups a minute at time t. */
const demandAt = (t: number) => QPM[quarterIndex(t)];
/** JFK pickups a minute at time t, as recorded. */
const jfkAt = (t: number) => TAXI_JFK_QUARTERS[quarterIndex(t)] / 15;
const AVG_DEMAND = TAXI_DAY.trips / (DAY / MIN);

// Cars online follow demand, smoothed over an hour and a quarter, with about 60% of them on a trip.
const SUPPLY_Q = QPM.map((_, q) => {
  let sum = 0;
  for (let k = -2; k <= 2; k++) sum += QPM[(q + k + 96) % 96];
  return (sum / 5) * 24 + 300;
});
function supplyAt(t: number): number {
  const u = secOfDay(t) / QUARTER - 0.5;
  const i = Math.floor(u);
  const f = u - i;
  const a = SUPPLY_Q[(i + 96) % 96];
  const b = SUPPLY_Q[(i + 97) % 96];
  return a + (b - a) * f;
}

/** Real fares between midnight and t, in dollars. */
function faresUntil(t: number): number {
  const s = secOfDay(t);
  const q = Math.floor(s / QUARTER);
  let sum = 0;
  for (let k = 0; k < q; k++) sum += TAXI_QUARTER_FARES[k];
  return sum + (TAXI_QUARTER_FARES[q % 96] * (s - q * QUARTER)) / QUARTER;
}

/** Real pickups between midnight and t. */
function tripsUntil(t: number): number {
  const s = secOfDay(t);
  const q = Math.floor(s / QUARTER);
  let sum = 0;
  for (let k = 0; k < q; k++) sum += TAXI_QUARTERS[k];
  return sum + (TAXI_QUARTERS[q % 96] * (s - q * QUARTER)) / QUARTER;
}

/* The city ------------------------------------------------------------------------------ */

export interface District {
  name: string;
  code: string;
}

export const DISTRICTS: District[] = TAXI_DISTRICTS;
const D_MID = 1;
const D_AIR = DISTRICTS.length - 1;

interface Zone {
  i: number;
  /** TLC taxi zone id. */
  id: number;
  name: string;
  district: number;
  q: number;
  r: number;
  x: number;
  y: number;
}

const SQ3 = Math.sqrt(3);
const SR = rng(4217);

function buildCity(): Zone[] {
  const cells = TAXI_ZONES.map(([, , , row, col]) => ({ row, col, x: SQ3 * (col + 0.5 * (row & 1)), y: -1.5 * row }));
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const my = (Math.min(...ys) + Math.max(...ys)) / 2;
  return TAXI_ZONES.map(([id, name, district], i) => ({
    i,
    id,
    name,
    district,
    q: cells[i].col - (cells[i].row - (cells[i].row & 1)) / 2,
    r: cells[i].row,
    x: cells[i].x - mx,
    y: cells[i].y - my,
  }));
}

export const ZONES = buildCity();
const zoneById = (id: number) => ZONES.findIndex((z) => z.id === id);
/** JFK, where the airport rank is. */
const TERMINAL = zoneById(132);

const DIST = new Uint8Array(N * N);
for (let a = 0; a < N; a++)
  for (let b = 0; b < N; b++) {
    const dq = ZONES[a].q - ZONES[b].q;
    const dr = ZONES[a].r - ZONES[b].r;
    DIST[a * N + b] = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
  }
const hexDist = (a: number, b: number) => DIST[a * N + b];
/** Every zone's zones, nearest first. */
const NEAR: number[][] = ZONES.map((_, a) =>
  ZONES.map((__, b) => b).sort((x, y) => hexDist(a, x) - hexDist(a, y) || x - y),
);
const RING1: number[][] = NEAR.map((list, a) => list.filter((b) => hexDist(a, b) === 1));

/** Pickups over the whole day, by zone. */
const DAY_PICKUPS = TAXI_ZONE_HOURS.map((row) => row.reduce((a, b) => a + b, 0));
/** The zone with the most pickups: the zone card opens on it. */
export const FOCUS = DAY_PICKUPS.indexOf(Math.max(...DAY_PICKUPS));
/** Penn Station and Madison Square: where the simulated concert crowd asks for cars. */
export const ARENA = zoneById(186);
const SURGE_ZONES = [
  ARENA,
  ...RING1[ARENA]
    .filter((z) => ZONES[z].district !== D_AIR)
    // Neighbours in the arena's own district first: the cartogram bends some borders.
    .sort((a, b) => Number(ZONES[b].district === ZONES[ARENA].district) - Number(ZONES[a].district === ZONES[ARENA].district) || DAY_PICKUPS[b] - DAY_PICKUPS[a])
    .slice(0, 2),
];
const SURGE_SPLIT = [0.5, 0.26, 0.24];

export const zoneName = (z: number) => ZONES[z].name;
const districtOf = (z: number) => DISTRICTS[ZONES[z].district].name;

// Where requests start, hour by hour, and where drivers start their shift.
const ORIGIN_CUM: Float64Array[] = Array.from({ length: 24 }, (_, h) => cumulative(TAXI_ZONE_HOURS.map((row, z) => (z === TERMINAL ? 0 : row[h] + 0.01))));
const originAt = (t: number) => ORIGIN_CUM[Math.floor(secOfDay(t) / HOUR) % 24];
const MIDTOWN_CUM = cumulative(ZONES.map((z) => (z.district === D_MID ? 1 : 0)));
const HOME_CUM = cumulative(ZONES.map((z) => (z.district === D_AIR ? 0 : z.district >= 3 ? 1 : 0.3)));
const DROP_CUM = cumulative(TAXI_DROPOFFS);

/** Where a trip from zone a goes: one of its real top destinations, else anywhere people were dropped off. */
function destOf(a: number, rand: Rand): number {
  let u = rand() * DAY_PICKUPS[a];
  for (const [b, n] of TAXI_FLOWS[a]) {
    if (u < n) return b;
    u -= n;
  }
  return pick(DROP_CUM, rand);
}

/** Trip miles between zones: the real average for a top flow, else hexagon steps at the fitted rate. */
const MILES = new Float32Array(N * N);
for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) MILES[a * N + b] = Math.max(0.7, hexDist(a, b) * TAXI_DAY.milesPerHex);
TAXI_FLOWS.forEach((list, a) => list.forEach(([b, , tenths]) => (MILES[a * N + b] = tenths / 10)));

/** Real pickups in a zone since midnight, with its average fare, card tip and trip length over the day. */
export function zoneDay(z: number, t: number): { pickups: number; fare: number; tip: number; miles: number } {
  const s = secOfDay(t);
  const h = Math.floor(s / HOUR);
  let pickups = 0;
  for (let k = 0; k < h; k++) pickups += TAXI_ZONE_HOURS[z][k];
  const q0 = h * 4;
  const qNow = Math.floor(s / QUARTER);
  for (let q = q0; q < qNow; q++) pickups += RATE[q * N + z] * 15;
  pickups += (RATE[qNow * N + z] * (s - qNow * QUARTER)) / MIN;
  const [fare, tip, miles] = TAXI_ZONE_STATS[z];
  return { pickups: Math.floor(pickups), fare, tip, miles };
}

/* Accounts and drivers ------------------------------------------------------------------ */

const NAMED_ACCOUNTS = ["Halvard Capital", "Ostrander Legal", "Quillon Media", "Brakkan Freight", "Selwyn Health", "Tarrowmere Insurance"];
const STEMS = ["Avel", "Brisk", "Corran", "Dunmore", "Elsby", "Farrow", "Gilden", "Hask", "Ivers", "Jessop", "Kelden", "Larch", "Morrow", "Nettle", "Orrin", "Pellow", "Quarne", "Rendel", "Stour", "Tamsin", "Ulver", "Vane", "Wexley", "Yarrow", "Zennor"];
const SUFFIXES = ["Group", "Partners", "Labs", "Systems", "Holdings", "Studio", "Consulting", "Works"];

export const ACCOUNTS: string[] = Array.from({ length: ACCOUNT_COUNT }, (_, i) =>
  i < NAMED_ACCOUNTS.length ? NAMED_ACCOUNTS[i] : `${STEMS[(i * 7) % STEMS.length]} ${SUFFIXES[(i * 3 + Math.floor(i / STEMS.length)) % SUFFIXES.length]}`,
);
export const VIP = 0;
export const SHOWN_ACCOUNTS = NAMED_ACCOUNTS.length;
const ACCOUNT_W = ACCOUNTS.map((_, i) => 1 / Math.pow(i + 1, 0.85));
const ACCOUNT_CUM = cumulative(ACCOUNT_W);
const ACCOUNT_SHARE = ACCOUNT_W.map((w) => w / ACCOUNT_W.reduce((a, b) => a + b, 0));
const ACCOUNT_BASE = ACCOUNTS.map((_, i) => (i === VIP ? 0.982 : i < NAMED_ACCOUNTS.length ? clamp(0.984 + 0.006 * gauss(SR), 0.974, 0.995) : clamp(0.983 + 0.009 * gauss(SR), 0.93, 0.997)));
const CORP_SHARE = 0.18;

const FIRST = ["Nadia", "Amir", "Lena", "Tomas", "Priya", "Jonas", "Mei", "Oskar", "Sara", "Diego", "Ines", "Karim", "Elif", "Mateo", "Hana", "Viktor", "Zara", "Felix", "Noor", "Emil", "Lucia", "Ravi", "Ada", "Milan", "Yara", "Bruno", "Leila", "Anton", "Sofia", "Idris"];
const LAST = "ABCDEFGHJKLMNOPRSTVWZ";

export interface Driver {
  name: string;
  car: string;
  ev: boolean;
  /** Share of offered trips this driver accepts. */
  accept: number;
  /** Lifetime rating. */
  rating: number;
  /** Telematics safety score, 0 to 100. */
  safetyScore: number;
  /** Safety events scale with this. */
  risk: number;
  jx: number;
  jy: number;
}

export const DRIVERS: Driver[] = Array.from({ length: FLEET }, (_, i) => {
  const safetyScore = clamp(Math.round(87 + 7 * gauss(SR) - (SR() < 0.06 ? 18 : 0)), 48, 99);
  const angle = SR() * Math.PI * 2;
  const rad = 0.3 + SR() * 0.38;
  return {
    name: `${FIRST[Math.floor(SR() * FIRST.length)]} ${LAST[Math.floor(SR() * LAST.length)]}.`,
    car: `Car ${String(i + 1).padStart(4, "0")}`,
    ev: SR() < 0.4,
    accept: clamp(0.92 + 0.045 * gauss(SR) - (SR() < 0.08 ? 0.12 : 0), 0.62, 0.995),
    rating: clamp(4.83 + 0.07 * gauss(SR) - (safetyScore < 70 ? 0.08 : 0), 4.45, 4.99),
    safetyScore,
    risk: clamp(Math.pow(90 / safetyScore, 3), 0.6, 3.5),
    jx: Math.cos(angle) * rad,
    jy: Math.sin(angle) * rad,
  };
});
export const EV_COUNT = DRIVERS.filter((d) => d.ev).length;

/* Safety telematics: four-week averages by weekday and hour --------------------------------- */

export const SAFETY_KINDS = ["Harsh braking", "Harsh acceleration", "Speeding"] as const;
export type SafetyKind = 0 | 1 | 2;
const SAFETY_RATE = [0.26, 0.16, 0.3];

function safetyBase(kind: number, day: number, hour: number): number {
  const weekend = day >= 5;
  const lateFri = (day === 4 || day === 5) && (hour >= 22 || hour < 3);
  const rush = !weekend && (hour === 8 || hour === 17 || hour === 18);
  const night = hour >= 23 || hour < 4;
  if (kind === 0) return SAFETY_RATE[0] * (1 + (rush ? 0.7 : 0) + (lateFri ? 0.35 : 0) + (hour >= 7 && hour <= 19 ? 0.15 : 0));
  if (kind === 1) return SAFETY_RATE[1] * (1 + (night ? 0.8 : 0) + (lateFri ? 0.5 : 0) + (weekend ? 0.15 : 0));
  return SAFETY_RATE[2] * (1 + (night ? 1.3 : 0) + (hour >= 5 && hour <= 6 ? 0.5 : 0) - (rush ? 0.45 : 0) + (lateFri ? 0.4 : 0));
}

const SAFETY_AVG: Float32Array[] = [0, 1, 2].map((k) => {
  const a = new Float32Array(7 * 24);
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) a[d * 24 + h] = safetyBase(k, d, h) * Math.exp(0.12 * gauss(SR));
  return a;
});

/* State --------------------------------------------------------------------------------- */

const ST = { free: 0, pickup: 1, trip: 2, brk: 3, off: 4, repos: 5 } as const;
const STATE_NAME = ["Free", "Heading to pickup", "On trip", "On break", "Offline", "Repositioning"];

/** Car state as parallel arrays: cheap to copy on every step. */
interface Fleet {
  zone: Int16Array;
  state: Uint8Array;
  from: Int16Array;
  to: Int16Array;
  dest: Int16Array;
  start: Float64Array;
  until: Float64Array;
  reqT: Float64Array;
  corp: Int16Array;
  battery: Float32Array;
  charging: Uint8Array;
  trips: Uint16Array;
  earn: Float32Array;
  rSum: Float32Array;
  rN: Uint16Array;
  safety: Uint16Array;
  offered: Uint16Array;
  accepted: Uint16Array;
  onSec: Float32Array;
}

interface Req {
  id: number;
  t: number;
  zone: number;
  dest: number;
  corp: number;
  patience: number;
}

interface Pickup {
  t: number;
  zone: number;
  /** Request to pickup, seconds. */
  eta: number;
}

/** One sim minute of counts. */
interface Bucket {
  m: number;
  req: number;
  served: number;
  lost: number;
  ratingSum: number;
  ratingN: number;
  safety: number;
  revenue: number;
  pax: number;
}

export interface Kpis {
  online: number;
  util: number;
  reqMin: number;
  unfulfilled: number;
  eta: number;
  rating: number;
  safety: number;
  revenue: number;
}

export type Mix = [free: number, pickup: number, trip: number, brk: number];

export interface Snap {
  t: number;
  k: Kpis;
  ratio: Float32Array;
  mix: Mix;
  /** x, y and state of every drawn car, or null for minutes before this screen opened. */
  cars: Float32Array | null;
  pinned: number;
}

export interface Quarter {
  t: number;
  k: Kpis;
  ratio: Float32Array;
  mix: Mix;
  requests: number;
  forecast: number;
  waiting: number;
  pax: number;
}

interface Note {
  id: string;
  t: number;
  status: Status;
  title: string;
  detail?: string;
  zone?: number;
  car?: number;
}

interface Pin {
  car: number;
  kind: "crash" | "panic";
  since: number;
  until: number;
  safe: boolean;
}

export interface Sim {
  seed: number;
  tick: number;
  t: number;
  /** Sim seconds per tick. */
  speed: number;
  scripted: boolean;
  flags: number;
  f: Fleet;
  open: Req[];
  nextId: number;
  /** Requests a minute per zone, smoothed over two minutes. */
  demand: Float32Array;
  ratio: Float32Array;
  zoneStatus: Uint8Array;
  zoneSince: Float64Array;
  zoneAlerted: Float64Array;
  free: Uint16Array;
  queue: Uint16Array;
  incoming: Uint16Array;
  counts: Uint16Array;
  util: number;
  reqRate: number;
  pickups: Pickup[];
  win: Bucket[];
  /** Fractions of a request carried over per zone, so each zone gets its real count. */
  acc: Float32Array;
  /** How many times the replay has wrapped back to midnight. */
  loop: number;
  accRides: Float32Array;
  accOnTime: Float32Array;
  accWatch: Uint8Array;
  heatKm: Float32Array;
  heatEv: Float32Array[];
  minutes: Snap[];
  quarters: Quarter[];
  quarterAcc: { ratio: Float32Array; n: number; requests: number; waiting: number; pax: number };
  stream: { t: number; mix: Mix }[];
  streamN: number;
  notes: Note[];
  noteN: number;
  pin: Pin | null;
  nextPanic: number;
  moved: { t: number; zone: number; n: number } | null;
  /** End of the warm-up, while the model settles before the screen opens. */
  warmUntil: number;
  /** The busiest drivers online, refreshed every five sim minutes. */
  top: DriverRow[];
}

/* Construction -------------------------------------------------------------------------- */

const MINUTES_KEPT = 90;
const QUARTERS_KEPT = 100;
const STREAM_KEPT = 180;
const NOTES_KEPT = 40;
const PICKUPS_KEPT = 15 * MIN;

function emptyFleet(): Fleet {
  return {
    zone: new Int16Array(FLEET),
    state: new Uint8Array(FLEET).fill(ST.off),
    from: new Int16Array(FLEET),
    to: new Int16Array(FLEET),
    dest: new Int16Array(FLEET),
    start: new Float64Array(FLEET),
    until: new Float64Array(FLEET),
    reqT: new Float64Array(FLEET),
    corp: new Int16Array(FLEET).fill(-1),
    battery: new Float32Array(FLEET),
    charging: new Uint8Array(FLEET),
    trips: new Uint16Array(FLEET),
    earn: new Float32Array(FLEET),
    rSum: new Float32Array(FLEET),
    rN: new Uint16Array(FLEET),
    safety: new Uint16Array(FLEET),
    offered: new Uint16Array(FLEET),
    accepted: new Uint16Array(FLEET),
    onSec: new Float32Array(FLEET),
  };
}

function cloneFleet(f: Fleet): Fleet {
  return {
    zone: f.zone.slice(),
    state: f.state.slice(),
    from: f.from.slice(),
    to: f.to.slice(),
    dest: f.dest.slice(),
    start: f.start.slice(),
    until: f.until.slice(),
    reqT: f.reqT.slice(),
    corp: f.corp.slice(),
    battery: f.battery.slice(),
    charging: f.charging.slice(),
    trips: f.trips.slice(),
    earn: f.earn.slice(),
    rSum: f.rSum.slice(),
    rN: f.rN.slice(),
    safety: f.safety.slice(),
    offered: f.offered.slice(),
    accepted: f.accepted.slice(),
    onSec: f.onSec.slice(),
  };
}

// Trip minutes grow with the real miles between zones: 2 + 4.3 a mile matches the TLC's 17.4 minutes a trip.
const tripSeconds = (a: number, b: number, rand: Rand) => (2 + 4.3 * MILES[a * N + b]) * MIN * (0.85 + 0.35 * rand());
const driveSeconds = (d: number, rand: Rand) => (3.8 + 1.5 * d) * MIN * (0.85 + 0.35 * rand());
/** A driver's fare for a trip of this length, scaled from the day's real average fare and miles. */
const fareOf = (seconds: number) => TAXI_DAY.fare * Math.pow(Math.max(0.3, (seconds / MIN - 2) / 4.4) / TAXI_DAY.miles, 0.8);

/** Analytic numbers for minutes before the screen opened. Calibrated against the agent model. */
function modelKpis(t: number, rand: Rand, revenue: number): Kpis {
  const online = supplyAt(t) * (1 + 0.006 * gauss(rand));
  const dem = demandAt(t);
  const util = clamp(((dem * 18.5) / online) * 100, 15, 90);
  return {
    online,
    util,
    reqMin: dem * (1 + 0.08 * gauss(rand)),
    unfulfilled: clamp(1.0 + 0.3 * gauss(rand) + Math.max(0, util - 62) * 0.3, 0.2, 12),
    eta: clamp(4.2 + 0.2 * gauss(rand) + Math.max(0, util - 60) * 0.08, 3, 12),
    rating: clamp(4.82 + 0.012 * gauss(rand), 4.7, 4.9),
    safety: Math.max(0, Math.round(online * 0.62 * 0.4 * 60 * 0.0085 * (1 + 0.12 * gauss(rand)))),
    revenue,
  };
}

function baseRatios(rand: Rand, t: number): Float32Array {
  const r = new Float32Array(N);
  const load = clamp(demandAt(t) / (AVG_DEMAND * 1.15), 0.3, 1.7);
  const total = Math.max(1, demandAt(t));
  for (let z = 0; z < N; z++) r[z] = clamp((rateOf(z, t) / total) * N * 0.62 * load * Math.exp(0.25 * gauss(rand)), 0.05, 1.9);
  r[TERMINAL] = 0.4 + 0.2 * rand();
  return r;
}

/** The forecast for a quarter hour: a usual Saturday, the mean of eight others that autumn. */
function forecastOf(qStart: number, scripted: boolean): number {
  let sum = TAXI_USUAL[quarterIndex(qStart)];
  // The events team flagged the concert, but expected a smaller crowd.
  if (scripted && qStart === SCENARIO.concertEnd) sum += 520;
  if (scripted && qStart === SCENARIO.concertEnd + 15 * MIN) sum += 240;
  return sum;
}

const quarterOf = (t: number) => Math.floor(t / (15 * MIN)) * 15 * MIN;

export function createSim(seed: number, startAt: number, scripted = false): Sim {
  const rand = rng(seed * 31 + Math.floor(startAt));
  const t0 = startAt - WARMUP;
  const f = emptyFleet();

  // Drivers already on shift, spread the way the model settles.
  const online = Math.round(supplyAt(t0));
  const order = Array.from({ length: FLEET }, (_, i) => i).sort(() => rand() - 0.5);
  const dem = demandAt(t0);
  const onTrip = Math.round(dem * TAXI_DAY.minutesPerTrip * 0.95);
  const toPickup = Math.round(dem * 4.2);
  const onBreak = Math.round(online * 0.05);
  let charging = 0;
  let rank = 0;
  for (let k = 0; k < FLEET; k++) {
    const i = order[k];
    f.battery[i] = DRIVERS[i].ev ? 12 + 86 * Math.pow(rand(), 0.8) : 0;
    if (k >= online) {
      f.zone[i] = pick(HOME_CUM, rand);
      continue;
    }
    const zone = pick(originAt(t0), rand);
    f.zone[i] = zone;
    const hours = 0.5 + 8 * rand();
    f.onSec[i] = hours * HOUR;
    const trips = Math.max(0, Math.round(hours * 1.9 + gauss(rand)));
    f.trips[i] = trips;
    f.earn[i] = trips * TAXI_DAY.fare * 0.75 * (0.9 + 0.2 * rand());
    f.rN[i] = Math.round(trips * 0.7);
    f.rSum[i] = f.rN[i] * clamp(DRIVERS[i].rating + 0.08 * gauss(rand), 4, 5);
    f.offered[i] = Math.round(trips / DRIVERS[i].accept);
    f.accepted[i] = trips;
    f.safety[i] = poisson(hours * 0.18 * DRIVERS[i].risk, rand);
    if (k < onTrip) {
      const dest = destOf(zone, rand);
      const dur = tripSeconds(zone, dest, rand);
      f.state[i] = ST.trip;
      f.from[i] = zone;
      f.to[i] = dest;
      f.dest[i] = dest;
      f.start[i] = t0 - rand() * dur;
      f.until[i] = f.start[i] + dur;
      f.reqT[i] = f.start[i] - 5 * MIN;
    } else if (k < onTrip + toPickup) {
      const target = pick(originAt(t0), rand);
      const d = hexDist(zone, target);
      const dur = driveSeconds(d, rand);
      f.state[i] = ST.pickup;
      f.from[i] = zone;
      f.to[i] = target;
      f.dest[i] = destOf(target, rand);
      f.start[i] = t0 - rand() * dur;
      f.until[i] = f.start[i] + dur;
      f.reqT[i] = f.start[i] - 30;
    } else if (k < onTrip + toPickup + onBreak) {
      f.state[i] = ST.brk;
      f.until[i] = t0 + rand() * 25 * MIN;
    } else if (DRIVERS[i].ev && f.battery[i] < 30 && charging < 62 * SCALE) {
      charging += 1;
      f.state[i] = ST.brk;
      f.charging[i] = 1;
      f.until[i] = t0 + rand() * 28 * MIN;
    } else {
      f.state[i] = ST.free;
      // The airport rank starts full, with drivers already on their way to keep it so.
      if (rank < rankTarget(t0) + 20) {
        f.zone[i] = TERMINAL;
        rank += 1;
      } else if (rank < rankTarget(t0) + 90) {
        const from = NEAR[TERMINAL][2 + Math.floor(rand() * 60)];
        const dur = driveSeconds(hexDist(from, TERMINAL), rand);
        f.state[i] = ST.repos;
        f.from[i] = from;
        f.to[i] = TERMINAL;
        f.start[i] = t0 - rand() * dur;
        f.until[i] = f.start[i] + dur;
        rank += 1;
      }
    }
  }

  const accRides = new Float32Array(ACCOUNT_COUNT);
  const accOnTime = new Float32Array(ACCOUNT_COUNT);
  const dayFrac = tripsUntil(t0) / TAXI_DAY.trips;
  for (let a = 0; a < ACCOUNT_COUNT; a++) {
    accRides[a] = Math.round(TAXI_DAY.trips * CORP_SHARE * ACCOUNT_SHARE[a] * dayFrac * (0.9 + 0.2 * rand()));
    accOnTime[a] = Math.round(accRides[a] * ACCOUNT_BASE[a]);
  }

  const sim: Sim = {
    seed,
    tick: 0,
    t: t0,
    speed: LIVE_SPEED,
    scripted,
    flags: 0,
    f,
    open: [],
    nextId: 1,
    demand: new Float32Array(N).map((_, z) => rateOf(z, t0)),
    ratio: baseRatios(rand, t0),
    zoneStatus: new Uint8Array(N),
    zoneSince: new Float64Array(N),
    zoneAlerted: new Float64Array(N).fill(-Infinity),
    free: new Uint16Array(N),
    queue: new Uint16Array(N),
    incoming: new Uint16Array(N),
    counts: new Uint16Array(6),
    util: (onTrip / Math.max(1, online)) * 100,
    reqRate: dem,
    pickups: [],
    acc: new Float32Array(N).map(() => rand()),
    loop: 0,
    win: [],
    accRides,
    accOnTime,
    accWatch: new Uint8Array(ACCOUNT_COUNT),
    heatKm: new Float32Array(7 * 24),
    heatEv: [new Float32Array(7 * 24), new Float32Array(7 * 24), new Float32Array(7 * 24)],
    minutes: [],
    quarters: [],
    quarterAcc: { ratio: new Float32Array(N), n: 0, requests: 0, waiting: 0, pax: 0 },
    stream: [],
    streamN: 0,
    notes: [],
    noteN: 0,
    pin: null,
    nextPanic: startAt + (scripted ? DAY : 40 * MIN + rand() * 80 * MIN),
    moved: null,
    warmUntil: startAt,
    top: [],
  };

  // History before the warm-up comes from the analytic model.
  const histRand = rng(seed * 97 + 5);
  const firstMinute = Math.floor(t0 / MIN) * MIN;
  for (let m = firstMinute - (MINUTES_KEPT - 20) * MIN; m < firstMinute; m += MIN) {
    const k = modelKpis(m, histRand, faresUntil(m));
    sim.minutes.push({ t: m, k, ratio: baseRatios(histRand, m), mix: modelMix(k), cars: null, pinned: -1 });
  }
  for (let q = quarterOf(t0) - QUARTERS_KEPT * 15 * MIN; q < quarterOf(t0); q += 15 * MIN) {
    const k = modelKpis(q + 15 * MIN, histRand, faresUntil(q + 15 * MIN));
    // Quarters before the screen opened are the recorded counts.
    const requests = TAXI_QUARTERS[quarterIndex(q)];
    const pax = TAXI_JFK_QUARTERS[quarterIndex(q)];
    sim.quarters.push({
      t: q,
      k,
      ratio: baseRatios(histRand, q),
      mix: modelMix(k),
      requests: Math.round(requests),
      forecast: forecastOf(q, scripted),
      waiting: Math.round(clamp(rankTarget(q + 7.5 * MIN) * 0.8 + 3 * gauss(histRand), 5, 140)),
      pax,
    });
  }
  // The current quarter so far.
  for (let s = quarterOf(t0); s < t0; s += MIN) {
    sim.quarterAcc.requests += demandAt(s);
    sim.quarterAcc.pax += jfkAt(s);
  }

  // Warm up the agent model so queues, ETAs and positions are realistic when the screen opens.
  const warm = rng(seed * 13 + 1);
  let w = sim;
  while (w.t < startAt - 1e-6) {
    const before = w.t;
    // Fifteen-second steps, sampling the state mix as the live stream does.
    const dt = Math.min(15, startAt - w.t);
    w = advance(w, dt, warm, true);
    if (Math.floor(w.t / STREAM_S) !== Math.floor(before / STREAM_S)) {
      w.stream.push({ t: w.t, mix: mixOf(w) });
      w.streamN += 1;
    }
  }
  // Minutes from the first half of the warm-up are not offered for replay: the model was still settling.
  w.minutes = w.minutes.slice(-MINUTES_KEPT).map((m) => (m.cars && m.t < startAt - 10 * MIN ? { ...m, cars: null } : m));
  w.top = topDrivers(w);
  w.tick = 0;
  return w;
}

function modelMix(k: Kpis): Mix {
  const trip = (k.util / 100) * k.online;
  const brk = k.online * 0.065;
  const pickup = k.reqMin * 4.4;
  return [Math.max(0, k.online - trip - brk - pickup), pickup, trip, brk];
}

/* Stepping ------------------------------------------------------------------------------ */

function copyForStep(s: Sim): Sim {
  // Losses are booked against the minute a request was made, so any bucket in the window may change.
  const win = s.win.map((b) => ({ ...b }));
  return {
    ...s,
    f: cloneFleet(s.f),
    open: s.open.slice(),
    demand: s.demand.slice(),
    ratio: s.ratio.slice(),
    zoneStatus: s.zoneStatus.slice(),
    zoneSince: s.zoneSince.slice(),
    zoneAlerted: s.zoneAlerted.slice(),
    free: s.free.slice(),
    queue: s.queue.slice(),
    incoming: s.incoming.slice(),
    counts: s.counts.slice(),
    pickups: s.pickups.slice(),
    acc: s.acc.slice(),
    win,
    accRides: s.accRides.slice(),
    accOnTime: s.accOnTime.slice(),
    accWatch: s.accWatch.slice(),
    heatKm: s.heatKm.slice(),
    heatEv: s.heatEv.map((a) => a.slice()),
    minutes: s.minutes.slice(),
    quarters: s.quarters.slice(),
    quarterAcc: { ...s.quarterAcc, ratio: s.quarterAcc.ratio.slice() },
    stream: s.stream.slice(),
    notes: s.notes.slice(),
  };
}

/** One tick of the shared clock: `speed` sim seconds in steps of at most six. */
export function step(s: Sim): Sim {
  // At midnight the replay starts the real day again.
  if (dayOf(s.t + s.speed) > dayOf(s.t)) return { ...createSim(s.seed, secOfDay(s.t + s.speed)), speed: s.speed, loop: s.loop + 1 };
  const rand = rng(s.seed * 7919 + (s.tick + 1) * 104729 + Math.floor(s.t));
  let x = copyForStep(s);
  let left = s.speed;
  while (left > 1e-6) {
    const dt = Math.min(SUB_DT, left);
    x = advance(x, dt, rand, false);
    left -= dt;
  }
  x.tick = s.tick + 1;
  if (Math.floor(x.t / STREAM_S) !== Math.floor(s.t / STREAM_S)) {
    x.stream.push({ t: x.t, mix: mixOf(x) });
    if (x.stream.length > STREAM_KEPT) x.stream.shift();
    x.streamN = s.streamN + 1;
  }
  return x;
}

function note(x: Sim, n: Omit<Note, "id">) {
  x.noteN += 1;
  x.notes.unshift({ ...n, id: `n${x.noteN}` });
  if (x.notes.length > NOTES_KEPT) x.notes.pop();
}

function bucketFor(x: Sim, t: number): Bucket {
  const m = Math.floor(t / MIN);
  const last = x.win[x.win.length - 1];
  if (last && last.m === m) return last;
  const b: Bucket = { m, req: 0, served: 0, lost: 0, ratingSum: 0, ratingN: 0, safety: 0, revenue: 0, pax: 0 };
  x.win.push(b);
  if (x.win.length > 61) x.win.shift();
  return b;
}

/** The bucket of an earlier minute, if it is still in the window. */
function bucketAt(x: Sim, t: number): Bucket | null {
  const m = Math.floor(t / MIN);
  for (let k = x.win.length - 1; k >= 0; k--) {
    const b = x.win[k];
    if (b.m === m) return b;
    if (b.m < m) return null;
  }
  return null;
}

/** Requests a second from the concert crowd. 3,000 over ten minutes, peaking early. */
function surgeRate(t: number): number {
  if (t < SCENARIO.concertEnd || t >= SCENARIO.surgeEnd) return 0;
  const u = (t - SCENARIO.concertEnd) / (SCENARIO.surgeEnd - SCENARIO.concertEnd);
  // Shape u^0.6 (1-u)^1.2, whose integral is B(1.6, 2.2), so the ten minutes add up to 3,000 requests.
  const shape = Math.pow(u, 0.6) * Math.pow(1 - u, 1.2);
  return (SCENARIO.requests / 600) * (shape / 0.2097);
}

const FLAG = { concert: 1, moved: 2, crash: 4, safe: 8, cleared: 16, normal: 32, surgeOver: 64, bays: 128, rank: 256 };

function advance(x: Sim, dt: number, rand: Rand, warming: boolean): Sim {
  const t0 = x.t;
  // The last ten minutes of the warm-up may raise alerts, so the rail opens with recent history.
  const warm = warming && x.warmUntil - t0 > 10 * MIN;
  const t = t0 + dt;
  x.t = t;
  const f = x.f;
  const b = bucketFor(x, t);
  const newReq = new Uint16Array(N);

  /* Script */
  if (x.scripted) {
    if (!(x.flags & FLAG.concert) && t >= SCENARIO.concertEnd) {
      x.flags |= FLAG.concert;
      note(x, { t: SCENARIO.concertEnd, status: "watch", title: "Simulated concert ends", detail: `About 18,000 people leave ${zoneName(ARENA)}. Expect a surge in three zones`, zone: ARENA });
    }
    if (!(x.flags & FLAG.moved) && t >= SCENARIO.reposition) {
      x.flags |= FLAG.moved;
      const n = repositionInPlace(x, SURGE_ZONES, SCENARIO.cars, rand);
      x.moved = { t, zone: ARENA, n };
      note(x, { t, status: "normal", title: `Dispatcher moves ${n} cars to the arena`, detail: "Free cars from quiet zones head for the surge", zone: ARENA });
    }
    if (!(x.flags & FLAG.crash) && t >= SCENARIO.crash) {
      x.flags |= FLAG.crash;
      const car = findCar(x, [SURGE_ZONES[1]], rand);
      if (car >= 0) {
        // Stuck in the crowd next to the arena.
        x.f.state[car] = ST.brk;
        x.f.zone[car] = SURGE_ZONES[1];
        raisePin(x, car, "crash", t, SCENARIO.crashClear);
      }
    }
    if (!(x.flags & FLAG.surgeOver) && t >= SCENARIO.surgeEnd) {
      x.flags |= FLAG.surgeOver;
      note(x, { t, status: "normal", title: "Concert crowd has cleared the arena", detail: "No more surge requests. Queues are draining", zone: ARENA });
    }
    if (!(x.flags & FLAG.normal) && t >= SCENARIO.surgeEnd + 5 * MIN && SURGE_ZONES.every((z) => x.zoneStatus[z] === 0)) {
      x.flags |= FLAG.normal;
      note(x, { t, status: "normal", title: "Arena zones back to normal", detail: "Demand and supply are balanced again", zone: ARENA });
    }
  } else if (!warm && t >= x.nextPanic && !x.pin) {
    const car = findCar(x, null, rand);
    if (car >= 0) raisePin(x, car, rand() < 0.5 ? "panic" : "crash", t, t + 4 * MIN);
    x.nextPanic = t + 60 * MIN + rand() * 120 * MIN;
  }
  if (x.pin) {
    const p = x.pin;
    if (!p.safe && t >= p.since + 3 * MIN) {
      x.pin = { ...p, safe: true };
      note(x, { t, status: "normal", title: `${DRIVERS[p.car].name} confirmed safe`, detail: `${DRIVERS[p.car].car}. ${p.kind === "crash" ? "Minor damage, the car is off the road" : "False alarm, the driver pressed it by mistake"}`, car: p.car });
    }
    if (t >= p.until) x.pin = null;
  }

  /* New requests */
  const corpReq = (r: Req) => {
    if (r.corp >= 0) x.accRides[r.corp] += 1;
  };
  const push = (zone: number, corp: number, patience: number, dest = destOf(zone, rand)) => {
    const r: Req = { id: x.nextId++, t: t0 + rand() * dt, zone, dest, corp, patience };
    x.open.push(r);
    corpReq(r);
    newReq[zone] += 1;
    b.req += 1;
    x.quarterAcc.requests += 1;
  };
  // Every real pickup arrives as a request: each zone gets its recorded count for the quarter hour.
  const q = quarterIndex(t0) * N;
  for (let z = 0; z < N; z++) {
    x.acc[z] += (RATE[q + z] * dt) / MIN;
    const k = Math.floor(x.acc[z]);
    if (k <= 0) continue;
    x.acc[z] -= k;
    const air = z === TERMINAL;
    for (let j = 0; j < k; j++) push(z, rand() < (air ? 0.3 : CORP_SHARE) ? pick(ACCOUNT_CUM, rand) : -1, (air ? 6 + 6 * rand() : 5 + 5 * rand()) * MIN);
  }
  const jfk = (jfkAt(t0) * dt) / MIN;
  b.pax += jfk;
  x.quarterAcc.pax += jfk;
  if (x.scripted) {
    const surge = poisson(surgeRate(t) * dt, rand);
    for (let k = 0; k < surge; k++) {
      const u = rand();
      const zone = u < SURGE_SPLIT[0] ? SURGE_ZONES[0] : u < SURGE_SPLIT[0] + SURGE_SPLIT[1] ? SURGE_ZONES[1] : SURGE_ZONES[2];
      const v = rand();
      // Half the crowd heads for Midtown and the station, the rest go home.
      const dest = rand() < 0.5 ? pick(MIDTOWN_CUM, rand) : pick(DROP_CUM, rand);
      push(zone, v < 0.024 ? VIP : v < 0.05 ? SHOWN_ACCOUNTS + Math.floor(rand() * (ACCOUNT_COUNT - SHOWN_ACCOUNTS)) : -1, (4 + 6 * rand()) * MIN, dest);
    }
  }

  /* Cars */
  const counts = new Uint16Array(6);
  const hourCell = weekdayOf(t) * 24 + Math.floor(secOfDay(t) / HOUR);
  const surgeHot = (z: number) => x.ratio[z] > 2.5;
  let bays = 0;
  for (let i = 0; i < FLEET; i++) if (f.charging[i]) bays += 1;
  for (let i = 0; i < FLEET; i++) {
    let st = f.state[i];
    if (st === ST.off) {
      counts[ST.off] += 1;
      continue;
    }
    f.onSec[i] += dt;
    const ev = DRIVERS[i].ev;
    const moving = st === ST.pickup || st === ST.trip || st === ST.repos;
    if (moving) {
      const km = (0.42 * dt) / MIN;
      x.heatKm[hourCell] += km;
      if (ev) f.battery[i] = Math.max(3, f.battery[i] - (0.32 * dt) / MIN);
      // Telematics: rare events, more likely for risky drivers and in jammed zones.
      const jam = x.zoneStatus[f.to[i]] === 2 ? 1.8 : 1;
      for (let k = 0; k < 3; k++) {
        const p = (km / 100) * SAFETY_RATE[k] * DRIVERS[i].risk * (k === 0 ? jam : 1) * (safetyBase(k, weekdayOf(t), Math.floor(secOfDay(t) / HOUR)) / SAFETY_RATE[k]);
        if (rand() < p) {
          x.heatEv[k][hourCell] += 1;
          f.safety[i] += 1;
          b.safety += 1;
        }
      }
    } else if (ev && !f.charging[i]) {
      f.battery[i] = Math.max(3, f.battery[i] - (0.04 * dt) / MIN);
    }

    if (st === ST.pickup && f.until[i] <= t) {
      const zone = f.to[i];
      const eta = f.until[i] - f.reqT[i];
      const corp = f.corp[i];
      f.zone[i] = zone;
      // A few riders cancel or do not show. The longer the wait, the more of them.
      if (rand() < 0.018 + Math.max(0, eta / MIN - 8) * 0.012) {
        const rb = bucketAt(x, f.reqT[i]);
        if (rb) rb.lost += 1;
        f.state[i] = st = ST.free;
        f.corp[i] = -1;
      } else {
        // Picked up: record the wait, then drive the trip.
        b.served += 1;
        if (corp >= 0 && eta <= (corp === VIP ? 8 : 10) * MIN) x.accOnTime[corp] += 1;
        const dur = tripSeconds(zone, f.dest[i], rand);
        f.state[i] = st = ST.trip;
        f.from[i] = zone;
        f.to[i] = f.dest[i];
        f.start[i] = f.until[i];
        f.until[i] = f.start[i] + dur;
      }
    } else if (st === ST.trip && f.until[i] <= t) {
      const fare = fareOf(f.until[i] - f.start[i]);
      b.revenue += fare;
      f.trips[i] += 1;
      f.earn[i] += fare * 0.75;
      // Riders rate most trips. Long waits cost stars.
      if (rand() < 0.7) {
        const waited = f.start[i] - f.reqT[i];
        const r = clamp(Math.round(DRIVERS[i].rating + 0.35 * gauss(rand) - Math.max(0, waited / MIN - 9) * 0.09), 1, 5);
        f.rSum[i] += r;
        f.rN[i] += 1;
        b.ratingSum += r;
        b.ratingN += 1;
      }
      f.zone[i] = f.to[i];
      f.state[i] = st = ST.free;
      f.corp[i] = -1;
    } else if (st === ST.repos && f.until[i] <= t) {
      f.zone[i] = f.to[i];
      f.state[i] = st = ST.free;
    } else if (st === ST.brk && f.until[i] <= t) {
      if (f.charging[i]) {
        f.charging[i] = 0;
        bays -= 1;
        f.battery[i] = 82 + 14 * rand();
      }
      if (!(x.pin && x.pin.car === i)) f.state[i] = st = ST.free;
      else f.until[i] = t + MIN;
    }

    if (st === ST.free) {
      const z = f.zone[i];
      if (ev && f.battery[i] < 25 && bays < BAYS) {
        // Off to a fast charger at the depot.
        f.state[i] = st = ST.brk;
        f.charging[i] = 1;
        bays += 1;
        f.until[i] = t + ((88 - f.battery[i]) / 2.5) * MIN;
      } else if (rand() < dt / (3.5 * HOUR)) {
        f.state[i] = st = ST.brk;
        f.until[i] = t + (12 + 18 * rand()) * MIN;
      } else if (z === TERMINAL && x.free[TERMINAL] < rankTarget(t) * 1.3) {
        // Cars in the airport rank wait their turn, unless the rank is overfull.
      } else if (rand() < dt / (5 * MIN)) {
        // Drivers drift towards busier zones nearby, towards surging ones from further away, or join the airport rank.
        let target = -1;
        if (z !== TERMINAL && x.free[TERMINAL] + 0.5 * x.incoming[TERMINAL] < rankTarget(t) + 6 * expectedAt(TERMINAL, t) && hexDist(z, TERMINAL) <= 10 && x.ratio[z] < 1.2 && rand() < 0.3) target = TERMINAL;
        let best = x.ratio[z] + 0.6;
        for (const n of NEAR[z]) {
          if (target >= 0) break;
          const d = hexDist(z, n);
          if (d === 0) continue;
          if (d > 4) break;
          const pull = Math.min(5, x.ratio[n]) - (d > 3 && !surgeHot(n) ? 9 : 0.2 * d);
          if (pull > best) {
            best = pull;
            target = n;
          }
        }
        if (target >= 0) startRepos(f, i, target, t, rand);
        st = f.state[i];
      }
    }
    counts[st] += 1;
  }

  /* Shifts start and end to follow the daily supply curve */
  // Long queues and few free cars pull extra drivers online: the surge price is on their phones.
  const online = FLEET - counts[ST.off];
  const short = Math.max(0, 320 * SCALE - counts[ST.free]) * 0.6;
  const want = supplyAt(t) + Math.min(360 * SCALE, x.open.length * 0.3 + short) - online;
  let change = want * (dt / ((want > 0 ? 3 : 12) * MIN));
  change = Math.trunc(change) + (rand() < Math.abs(change % 1) ? Math.sign(change) : 0);
  if (change !== 0) {
    const startAt = Math.floor(rand() * FLEET);
    for (let k = 0; k < FLEET && change !== 0; k++) {
      const i = (startAt + k * 7) % FLEET;
      if (change > 0 && f.state[i] === ST.off) {
        f.state[i] = ST.free;
        f.zone[i] = pick(HOME_CUM, rand);
        counts[ST.off] -= 1;
        counts[ST.free] += 1;
        change -= 1;
      } else if (change < 0 && f.state[i] === ST.free) {
        f.state[i] = ST.off;
        counts[ST.free] -= 1;
        counts[ST.off] += 1;
        change += 1;
      }
    }
  }

  /* Dispatch: corporate requests first, then oldest first */
  const lists: number[][] = Array.from({ length: N }, () => []);
  for (let i = 0; i < FLEET; i++) if (f.state[i] === ST.free) lists[f.zone[i]].push(i);
  for (const l of lists) l.sort((a, c) => (a * 2654435761 + x.tick) % 97 - (c * 2654435761 + x.tick) % 97);
  x.open.sort((a, c) => (a.corp >= 0 ? 0 : 1) - (c.corp >= 0 ? 0 : 1) || a.t - c.t);
  const still: Req[] = [];
  const queue = new Uint16Array(N);
  for (const r of x.open) {
    const waited = t - r.t;
    if (waited > r.patience) {
      const rb = bucketAt(x, r.t);
      if (rb) rb.lost += 1;
      continue;
    }
    const reach = Math.min(3, 2 + Math.floor(waited / (2 * MIN)));
    let car = -1;
    let dist = 0;
    for (const z of NEAR[r.zone]) {
      const d = hexDist(r.zone, z);
      if (d > reach) break;
      // Cars in the airport rank only take airport passengers.
      if (z === TERMINAL && r.zone !== TERMINAL) continue;
      const l = lists[z];
      while (l.length) {
        const c = l.pop() as number;
        f.offered[c] += 1;
        if (rand() < DRIVERS[c].accept) {
          car = c;
          break;
        }
      }
      if (car >= 0) {
        dist = d;
        break;
      }
    }
    if (car < 0) {
      still.push(r);
      queue[r.zone] += 1;
      continue;
    }
    f.accepted[car] += 1;
    // Crowds jam the streets around a venue.
    const jam = x.queue[r.zone] > 20 ? Math.min(2 * MIN, x.queue[r.zone] * 0.5) : 0;
    f.state[car] = ST.pickup;
    f.from[car] = f.zone[car];
    f.to[car] = r.zone;
    f.dest[car] = r.dest;
    f.start[car] = t;
    f.until[car] = t + driveSeconds(dist, rand) + jam;
    // The ETA the rider is quoted: time already waited plus the drive.
    x.pickups.push({ t, zone: r.zone, eta: f.until[car] - r.t });
    f.reqT[car] = r.t;
    f.corp[car] = r.corp;
    counts[ST.free] -= 1;
    counts[ST.pickup] += 1;
  }
  x.open = still;
  x.queue = queue;
  x.counts = counts;

  /* Zone balance: expected demand over the next ten minutes against free cars nearby */
  const free = new Uint16Array(N);
  const incoming = new Uint16Array(N);
  for (let i = 0; i < FLEET; i++) {
    if (f.state[i] === ST.free) free[f.zone[i]] += 1;
    else if (f.state[i] === ST.repos || (f.state[i] === ST.trip && f.until[i] - t < 5 * MIN)) incoming[f.to[i]] += 1;
  }
  x.free = free;
  x.incoming = incoming;
  const kDemand = 1 - Math.exp(-dt / 180);
  const kRatio = 1 - Math.exp(-dt / 25);
  for (let z = 0; z < N; z++) {
    x.demand[z] += ((newReq[z] / dt) * MIN - x.demand[z]) * kDemand;
    const raw = balance(x, z, t, 0);
    x.ratio[z] += (raw - x.ratio[z]) * kRatio;
  }

  /* Zone status with hysteresis, alerting once a state has held for a minute */
  for (let z = 0; z < N; z++) {
    const r = x.ratio[z];
    const cur = x.zoneStatus[z];
    const level = r > CRITICAL_RATIO ? 2 : r > WATCH_RATIO ? 1 : 0;
    const settled = cur === 2 ? (r > CRITICAL_RATIO - 0.3 ? 2 : r > WATCH_RATIO - 0.2 ? 1 : 0) : cur === 1 ? (level === 2 ? 2 : r > WATCH_RATIO - 0.2 ? 1 : 0) : level;
    if (settled !== cur) {
      x.zoneStatus[z] = settled;
      x.zoneSince[z] = t;
    }
    // The airport terminal has its own rank alert.
    if (!warm && z !== TERMINAL && settled > 0 && r > (settled === 2 ? CRITICAL_RATIO : WATCH_RATIO) && t - x.zoneSince[z] >= (settled === 2 ? MIN : 2 * MIN) && x.zoneAlerted[z] < x.zoneSince[z] && t - x.zoneAlerted[z] > (settled === 2 ? 3 : 10) * MIN) {
      x.zoneAlerted[z] = t;
      // One alert per district and level every few minutes is enough to send someone looking.
      const d = ZONES[z].district;
      const level = settled === 2 ? "critical" : "watch";
      if (x.notes.some((n) => n.status === level && n.zone !== undefined && n.zone !== z && ZONES[n.zone].district === d && t - n.t < (settled === 2 ? 4 : 6) * MIN)) continue;
      note(x, {
        t,
        status: settled === 2 ? "critical" : "watch",
        title: `${zoneName(z)} ${settled === 2 ? "short of cars" : "running tight"}`,
        detail: `Demand is ${r.toFixed(1)} times the free cars nearby. ${queue[z]} open requests`,
        zone: z,
      });
    }
  }

  /* Depot and airport rank */
  if (!warm) {
    if (!(x.flags & FLAG.bays) && bays >= BAYS) {
      x.flags |= FLAG.bays;
      note(x, { t, status: "watch", title: `All ${BAYS} charger bays busy`, detail: "EVs under 25% keep driving until a bay frees up" });
    } else if (x.flags & FLAG.bays && bays < BAYS - 6) x.flags &= ~FLAG.bays;
    const rank = x.free[TERMINAL];
    if (!(x.flags & FLAG.rank) && rank < 8 && jfkAt(t) > 3) {
      x.flags |= FLAG.rank;
      note(x, { t, status: "watch", title: "JFK rank nearly empty", detail: `${rank} taxis waiting for about ${Math.round(jfkAt(t) * 15)} pickups every 15 min`, zone: TERMINAL });
    } else if (x.flags & FLAG.rank && rank > 25) x.flags &= ~FLAG.rank;
  }

  /* Corporate SLA */
  for (let a = 0; a < SHOWN_ACCOUNTS; a++) {
    const pct = onTimeOf(x, a);
    if (!warm && !x.accWatch[a] && pct < SLA) {
      x.accWatch[a] = 1;
      note(x, { t, status: "watch", title: `${ACCOUNTS[a]} below SLA`, detail: `On-time pickups today ${(Math.floor(pct * 10) / 10).toFixed(1)}%, contract ${SLA}%` });
    } else if (x.accWatch[a] && pct >= SLA + 0.5) {
      x.accWatch[a] = 0;
    }
  }

  /* Fleet totals */
  const onlineNow = FLEET - counts[ST.off];
  const rate = 1 - Math.exp(-dt / 90);
  x.util += ((counts[ST.trip] / Math.max(1, onlineNow)) * 100 - x.util) * rate;
  const total = newReq.reduce((a, v) => a + v, 0);
  x.reqRate += ((total / dt) * MIN - x.reqRate) * (1 - Math.exp(-dt / 60));

  const cutoff = t - PICKUPS_KEPT;
  if (x.pickups.length && x.pickups[0].t < cutoff) x.pickups = x.pickups.filter((p) => p.t >= cutoff);

  if (Math.floor(t / 300) !== Math.floor(t0 / 300)) x.top = topDrivers(x);

  /* Minute and quarter history */
  if (Math.floor(t / MIN) !== Math.floor(t0 / MIN)) {
    const m = Math.floor(t / MIN) * MIN;
    const snap: Snap = { t: m, k: kpisOf(x), ratio: x.ratio.slice(), mix: mixOf(x), cars: carsOf(x), pinned: x.pin ? x.pin.car : -1 };
    x.minutes.push(snap);
    if (x.minutes.length > MINUTES_KEPT) x.minutes.shift();
    const qa = x.quarterAcc;
    for (let z = 0; z < N; z++) qa.ratio[z] += x.ratio[z];
    qa.n += 1;
    qa.waiting += free[TERMINAL];
    if (Math.floor(t / (15 * MIN)) !== Math.floor(t0 / (15 * MIN))) {
      const q = quarterOf(t) - 15 * MIN;
      const n = Math.max(1, qa.n);
      x.quarters.push({
        t: q,
        k: snap.k,
        ratio: qa.ratio.map((v) => v / n),
        mix: snap.mix,
        requests: Math.round(qa.requests),
        forecast: forecastOf(q, x.scripted),
        waiting: Math.round(qa.waiting / n),
        pax: Math.round(qa.pax),
      });
      if (x.quarters.length > QUARTERS_KEPT) x.quarters.shift();
      x.quarterAcc = { ratio: new Float32Array(N), n: 0, requests: 0, waiting: 0, pax: 0 };
    }
  }
  return x;
}

/** Drivers join the airport rank until it holds about this many cars. */
const rankTarget = (t: number) => 20 + jfkAt(t) * 6;

/** Requests a minute a zone sees at time t: its real pickups. */
const expectedAt = (z: number, t: number) => rateOf(z, t);

/**
 * Demand against supply in a zone: requests expected in the next 15 minutes plus the open queue,
 * over free cars in the zone, a quarter of those next door and half of those on their way.
 */
function balance(x: Sim, z: number, t: number, extra: number): number {
  let near = 0;
  for (const n of RING1[z]) if (n !== TERMINAL) near += x.free[n];
  const supply = x.free[z] + extra + 0.5 * near + 0.4 * x.incoming[z];
  const demand = (0.5 * expectedAt(z, t) + 0.5 * x.demand[z]) * 6 + x.queue[z];
  return demand / Math.max(3.5, supply);
}

function startRepos(f: Fleet, i: number, target: number, t: number, rand: Rand) {
  const d = hexDist(f.zone[i], target);
  f.state[i] = ST.repos;
  f.from[i] = f.zone[i];
  f.to[i] = target;
  f.start[i] = t;
  f.until[i] = t + driveSeconds(d, rand);
}

function findCar(x: Sim, zones: number[] | null, rand: Rand): number {
  const f = x.f;
  const offset = Math.floor(rand() * FLEET);
  for (let k = 0; k < FLEET; k++) {
    const i = (offset + k) % FLEET;
    if (f.state[i] !== ST.trip && f.state[i] !== ST.pickup) continue;
    if (zones && !zones.includes(f.to[i])) continue;
    return i;
  }
  return -1;
}

function raisePin(x: Sim, car: number, kind: Pin["kind"], t: number, until: number) {
  const f = x.f;
  // The car stops where it is.
  const p = posOf(x, car);
  const zone = nearestZone(p.x, p.y);
  f.state[car] = ST.brk;
  f.zone[car] = zone;
  f.until[car] = until;
  f.corp[car] = -1;
  f.safety[car] += 1;
  x.heatEv[0][weekdayOf(t) * 24 + Math.floor(secOfDay(t) / HOUR)] += 1;
  bucketFor(x, t).safety += 1;
  x.pin = { car, kind, since: t, until, safe: false };
  const d = DRIVERS[car];
  note(x, {
    t,
    status: "critical",
    title: kind === "crash" ? `Crash detected, ${d.car}` : `Panic button, ${d.car}`,
    detail: kind === "crash" ? `Low-speed impact in ${zoneName(zone)}. Calling ${d.name}` : `${d.name} pressed the panic button in ${zoneName(zone)}. Calling now`,
    zone,
    car,
  });
}

function nearestZone(px: number, py: number): number {
  let best = 0;
  let bd = Infinity;
  for (const z of ZONES) {
    const d = (z.x - px) ** 2 + (z.y - py) ** 2;
    if (d < bd) {
      bd = d;
      best = z.i;
    }
  }
  return best;
}

/** Sends up to `n` free cars from the quietest nearby zones to `targets`. Mutates `x`. */
function repositionInPlace(x: Sim, targets: number[], n: number, rand: Rand): number {
  const f = x.f;
  const candidates: { i: number; d: number; z: number }[] = [];
  for (let i = 0; i < FLEET; i++) {
    if (f.state[i] !== ST.free) continue;
    const z = f.zone[i];
    // Take cars from quiet zones only, so the move does not open a new gap.
    if (targets.includes(z) || x.ratio[z] > 0.8 || z === TERMINAL) continue;
    let d = 99;
    for (const tz of targets) d = Math.min(d, hexDist(z, tz));
    candidates.push({ i, d: d + x.ratio[z] * 3, z });
  }
  candidates.sort((a, b) => a.d - b.d);
  const picked = candidates.slice(0, n);
  picked.forEach((c, k) => startRepos(f, c.i, targets[k % targets.length], x.t, rand));
  return picked.length;
}

/** The dispatcher's repositioning tool: move `n` cars to `zone`. */
export function reposition(s: Sim, zone: number, n: number): Sim {
  const x = copyForStep(s);
  const rand = rng(s.seed * 4441 + s.tick * 31 + zone);
  const moved = repositionInPlace(x, [zone], n, rand);
  x.moved = { t: x.t, zone, n: moved };
  note(x, { t: x.t, status: "normal", title: `Dispatcher moves ${moved} cars to ${zoneName(zone)}`, detail: `Predicted pickup time there ${predictEta(s, zone, 0).toFixed(0)} min now, ${predictEta(s, zone, moved).toFixed(0)} min once they arrive`, zone });
  return x;
}

/** The quarter in progress and the forecast for it and the ones after. */
export function forecastAhead(x: Sim, n: number): { t: number; forecast: number }[] {
  const q0 = quarterOf(x.t);
  return Array.from({ length: n }, (_, i) => ({ t: q0 + i * 15 * MIN, forecast: forecastOf(q0 + i * 15 * MIN, x.scripted) }));
}

export function currentQuarter(x: Sim): { t: number; requests: number; waiting: number; pax: number } {
  return { t: quarterOf(x.t), requests: x.quarterAcc.requests, waiting: x.free[TERMINAL], pax: x.quarterAcc.pax };
}

export function withSpeed(s: Sim, speed: number): Sim {
  return { ...s, speed };
}

/* Reading the model --------------------------------------------------------------------- */

export function mixOf(x: Sim): Mix {
  const c = x.counts;
  return [c[ST.free] + c[ST.repos], c[ST.pickup], c[ST.trip], c[ST.brk]];
}

export function onTimeOf(x: Sim, a: number): number {
  return x.accRides[a] > 0 ? (x.accOnTime[a] / x.accRides[a]) * 100 : 100;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const v = values.slice().sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

export function kpisOf(x: Sim): Kpis {
  const m = Math.floor(x.t / MIN);
  let lost = 0;
  let rs = 0;
  let rn = 0;
  let safety = 0;
  let req = 0;
  for (const b of x.win) {
    if (b.m > m - 15) {
      req += b.req;
      lost += b.lost;
    }
    if (b.m > m - 60) {
      rs += b.ratingSum;
      rn += b.ratingN;
      safety += b.safety;
    }
  }
  // Minutes before the screen opened count at the model's usual rates.
  const covered = Math.min(60, x.win.length);
  const extra = Math.max(0, 60 - covered) / 60;
  const online = FLEET - x.counts[ST.off];
  safety += Math.round(extra * online * 0.62 * 0.4 * 60 * 0.0085);
  rs += extra * 600 * 4.82;
  rn += extra * 600;
  // Requests still waiting after five minutes count as unfulfilled.
  let late = 0;
  for (const r of x.open) if (r.t > x.t - 15 * MIN && x.t - r.t > 5 * MIN) late += 1;
  const recent = x.pickups.filter((p) => p.t > x.t - 10 * MIN).map((p) => p.eta / MIN);
  return {
    online,
    util: x.util,
    reqMin: x.reqRate,
    unfulfilled: req > 0 ? ((lost + late) / req) * 100 : 0,
    eta: median(recent),
    rating: rn > 0 ? rs / rn : 4.82,
    safety,
    revenue: faresUntil(x.t),
  };
}

export interface Pos {
  x: number;
  y: number;
}

export function posOf(x: Sim, i: number): Pos {
  const f = x.f;
  const st = f.state[i];
  const d = DRIVERS[i];
  if (st === ST.pickup || st === ST.trip || st === ST.repos) {
    const a = ZONES[f.from[i]];
    const b = ZONES[f.to[i]];
    const span = Math.max(1, f.until[i] - f.start[i]);
    const u = clamp((x.t - f.start[i]) / span, 0, 1);
    // A gentle ease, so cars leave and arrive rather than glide.
    const e = u * u * (3 - 2 * u);
    return { x: a.x + (b.x - a.x) * e + d.jx, y: a.y + (b.y - a.y) * e + d.jy };
  }
  const z = ZONES[f.zone[i]];
  return { x: z.x + d.jx, y: z.y + d.jy };
}

/** Map state code for a drawn car: 0 free, 1 to pickup, 2 on trip, 3 offline or on break. */
function mapState(st: number): number {
  return st === ST.free || st === ST.repos ? 0 : st === ST.pickup ? 1 : st === ST.trip ? 2 : 3;
}

export function carsOf(x: Sim): Float32Array {
  const out: number[] = [];
  for (let i = 0; i < FLEET; i += CAR_STEP) {
    if (x.f.state[i] === ST.off) continue;
    const p = posOf(x, i);
    out.push(p.x, p.y, mapState(x.f.state[i]), i);
  }
  return Float32Array.from(out);
}

/** Predicted median pickup time in a zone, in minutes, if `extra` more free cars were there. */
export function predictEta(x: Sim, zone: number, extra: number): number {
  const ratio = balance(x, zone, x.t, extra);
  return clamp(4 + 1.8 * Math.pow(Math.max(0, ratio - 0.8), 1.15), 3.5, 35);
}

export interface Waiting {
  id: number;
  waited: number;
  dest: string;
  corp: string | null;
}

/** Open requests in a zone, longest wait first. */
export function queueOf(x: Sim, zone: number, limit = 6): { total: number; items: Waiting[] } {
  const list = x.open.filter((r) => r.zone === zone).sort((a, b) => a.t - b.t);
  return {
    total: list.length,
    items: list.slice(0, limit).map((r) => ({ id: r.id, waited: x.t - r.t, dest: districtOf(r.dest), corp: r.corp >= 0 ? ACCOUNTS[r.corp] : null })),
  };
}

export interface NearCar {
  car: number;
  name: string;
  driver: string;
  eta: number;
  ev: boolean;
  battery: number;
}

/** The nearest free cars to a zone, with a drive time estimate. */
export function nearestFree(x: Sim, zone: number, limit = 5): NearCar[] {
  const f = x.f;
  const out: NearCar[] = [];
  const byZone: number[][] = Array.from({ length: N }, () => []);
  for (let i = 0; i < FLEET; i++) if (f.state[i] === ST.free) byZone[f.zone[i]].push(i);
  for (const z of NEAR[zone]) {
    const d = hexDist(zone, z);
    for (const i of byZone[z]) {
      out.push({ car: i, name: DRIVERS[i].car, driver: DRIVERS[i].name, eta: 3.8 + 1.5 * d + (DRIVERS[i].jx + 0.7) * 0.6, ev: DRIVERS[i].ev, battery: f.battery[i] });
      if (out.length >= limit * 3) break;
    }
    if (out.length >= limit * 3) break;
  }
  return out.sort((a, b) => a.eta - b.eta).slice(0, limit);
}

/** Quoted pickup times in minutes per district over the last 10 minutes. */
export function etaByDistrict(x: Sim): number[][] {
  const out: number[][] = DISTRICTS.map(() => []);
  for (let k = x.pickups.length - 1; k >= 0; k--) {
    const p = x.pickups[k];
    if (p.t < x.t - 10 * MIN) break;
    const list = out[ZONES[p.zone].district];
    if (list.length < 160) list.push(Math.round((p.eta / MIN) * 10) / 10);
  }
  return out;
}

/** Acceptance today, steadied by the driver's usual rate as if they had seen 20 more offers. */
const acceptOf = (f: Fleet, i: number) => ((f.accepted[i] + DRIVERS[i].accept * 20) / (f.offered[i] + 20)) * 100;

export interface DriverRow {
  car: number;
  accept: number;
  rating: number;
  trips: number;
  safetyScore: number;
}

/** The online drivers with the most trips today. */
function topDrivers(x: Sim, n = 40): DriverRow[] {
  const f = x.f;
  const rows: DriverRow[] = [];
  for (let i = 0; i < FLEET; i++) {
    if (f.state[i] === ST.off) continue;
    rows.push({
      car: i,
      accept: acceptOf(f, i),
      rating: f.rN[i] > 0 ? f.rSum[i] / f.rN[i] : DRIVERS[i].rating,
      trips: f.trips[i],
      safetyScore: DRIVERS[i].safetyScore,
    });
  }
  return rows.sort((a, b) => b.trips - a.trips || a.car - b.car).slice(0, n);
}

export interface Shift {
  car: number;
  name: string;
  vehicle: string;
  ev: boolean;
  battery: number;
  state: string;
  zone: string;
  trips: number;
  earnings: number;
  rating: number;
  ratings: number;
  lifetime: number;
  accept: number;
  safetyEvents: number;
  safetyScore: number;
  hours: number;
}

export function shiftOf(x: Sim, i: number): Shift {
  const f = x.f;
  const p = posOf(x, i);
  return {
    car: i,
    name: DRIVERS[i].name,
    vehicle: DRIVERS[i].car,
    ev: DRIVERS[i].ev,
    battery: f.battery[i],
    state: f.charging[i] ? "Charging" : STATE_NAME[f.state[i]],
    zone: zoneName(nearestZone(p.x, p.y)),
    trips: f.trips[i],
    earnings: f.earn[i],
    rating: f.rN[i] > 0 ? f.rSum[i] / f.rN[i] : DRIVERS[i].rating,
    ratings: f.rN[i],
    lifetime: DRIVERS[i].rating,
    accept: acceptOf(f, i),
    safetyEvents: f.safety[i],
    safetyScore: DRIVERS[i].safetyScore,
    hours: f.onSec[i] / HOUR,
  };
}

/** Battery charge of online EVs in ten 10% bins, and charger bays in use. */
export function evOf(x: Sim): { bins: number[]; bays: number; online: number; low: number } {
  const bins = new Array(10).fill(0);
  let bays = 0;
  let online = 0;
  let low = 0;
  for (let i = 0; i < FLEET; i++) {
    if (!DRIVERS[i].ev || x.f.state[i] === ST.off) continue;
    online += 1;
    const b = x.f.battery[i];
    bins[Math.min(9, Math.floor(b / 10))] += 1;
    if (b < 20) low += 1;
    if (x.f.charging[i]) bays += 1;
  }
  return { bins, bays, online, low };
}

/** Safety events per 100 km for one kind, by weekday and hour, with today's live numbers blended in. */
export function safetyGrid(x: Sim, kind: SafetyKind): Float32Array {
  const out = SAFETY_AVG[kind].slice();
  for (let c = 0; c < out.length; c++) {
    const km = x.heatKm[c];
    if (km < 150) continue;
    const today = (x.heatEv[kind][c] / km) * 100;
    out[c] = (out[c] * 3 + today) / 4;
  }
  return out;
}

