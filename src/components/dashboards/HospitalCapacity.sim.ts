/**
 * Hospital capacity simulation for Kestrel Bay Medical Center, a fictional 1,000-bed
 * hospital in a fictional six-hospital health system.
 *
 * Pure and seeded: `step` returns a new state and never mutates the old one, so past
 * states can be kept for replay. Every array is copied once per step and changed items
 * are replaced, never edited in place. Time is in simulated minutes from 00:00 on the
 * Thursday of a real week of Massachusetts' 2025–26 respiratory season. That week's real
 * hospital data sets the load: see `seasonLoad`.
 */

import { rng } from "@/lib/data";
import { SEASON_ED, SEASON_NHSN, SEASON_WEEKS } from "@/components/dashboards/HospitalCapacity.real";

export const DAY = 1440;
/** Live: one tick a second is one simulated minute. */
export const LIVE_MS = 1000;
const LIVE_DT = 1;
/** Scenario: two ticks a second, four simulated minutes each, so 12 hours run in 90 seconds. */
export const SCEN_MS = 500;
const SCEN_DT = 4;
export const SCEN_LEN = 720;
/** The Monday after the week's Thursday, 06:30. */
const SCEN_START = 4 * DAY + 390;
/** Thursday, 09:00. */
export const LIVE_START = 540;
const WARM = 26 * 60;

export const HOSPITAL = "Kestrel Bay Medical Center";
export const SYSTEM = "Kestrel Health";
const ED_SPACES = 50;
const PACU_BAYS = 24;
export const ROOMS = 35;
/** The forecast's alert looks this far ahead, in minutes. */
const PEAK_WINDOW = 12 * 60;
const EVS_SURGE = 10;
const FLOAT_NURSES = 8;

export type Service = "med" | "surg" | "card" | "onc" | "wc" | "bh";
export type Level = "icu" | "sdu" | "ward";
export type Source = "ed" | "or" | "transfer" | "direct";
export type Dest = "home" | "care" | "snf" | "rehab" | "other";
type BedState = "occ" | "dirty" | "clean" | "blocked";
export type Block = "staffing" | "repair" | "isolation" | "surge";
type Status = "normal" | "watch" | "critical" | "offline";

export const SERVICE_LABEL: Record<Service, string> = {
  med: "Medicine",
  surg: "Surgery",
  card: "Cardiac",
  onc: "Oncology",
  wc: "Women and children",
  bh: "Behavioral health",
};
export const LEVEL_LABEL: Record<Level, string> = { icu: "ICU", sdu: "Step-down", ward: "Ward" };
export const SOURCE_LABEL: Record<Source, string> = { ed: "Emergency dept", or: "Operating room", transfer: "Transfer in", direct: "Direct admit" };
export const DEST_LABEL: Record<Dest, string> = { home: "Home", care: "Home with care", snf: "Skilled nursing", rehab: "Rehab facility", other: "Other hospital" };
export const BLOCK_LABEL: Record<Block, string> = { staffing: "Closed for staffing", repair: "Under repair", isolation: "Isolation", surge: "Surge bed, closed" };

export interface GroupDef {
  id: string;
  label: string;
  /** Patients per nurse the unit group aims for. */
  target: number;
}

export const GROUPS: GroupDef[] = [
  { id: "icu", label: "Critical care", target: 2 },
  { id: "sdu", label: "Step-down", target: 3 },
  { id: "tele", label: "Telemetry", target: 4 },
  { id: "med", label: "Medicine", target: 5 },
  { id: "surg", label: "Surgery", target: 5 },
  { id: "onc", label: "Oncology", target: 4 },
  { id: "wc", label: "Women and children", target: 3 },
  { id: "bh", label: "Behavioral health", target: 6 },
];

export interface UnitDef {
  name: string;
  short: string;
  svc: Service;
  lvl: Level;
  group: number;
  beds: number;
  surge: number;
  first: number;
}

const G = (id: string) => GROUPS.findIndex((g) => g.id === id);

const UNIT_TABLE: [string, string, Service, Level, string, number, number][] = [
  ["Cedar 3 Med", "C3", "med", "ward", "med", 28, 3],
  ["Cedar 4 Med", "C4", "med", "ward", "med", 28, 0],
  ["Cedar 5 Med", "C5", "med", "ward", "med", 28, 3],
  ["Cedar 6 Med", "C6", "med", "ward", "med", 28, 0],
  ["Cedar 7 Med", "C7", "med", "ward", "med", 28, 0],
  ["Cedar 8 Med", "C8", "med", "ward", "med", 28, 0],
  ["Harbor 2 Obs", "H2", "med", "ward", "med", 24, 6],
  ["Harbor 3 Med", "H3", "med", "ward", "med", 28, 0],
  ["Harbor 4 Med", "H4", "med", "ward", "med", 28, 0],
  ["Harbor 5 Geri", "H5", "med", "ward", "med", 28, 0],
  ["Harbor 6 Renal", "H6", "med", "ward", "med", 26, 0],
  ["Harbor 7 Pulm", "H7", "med", "ward", "med", 26, 0],
  ["Lantern 2 Step-down", "L2", "surg", "sdu", "sdu", 20, 3],
  ["Lantern 3 Surg", "L3", "surg", "ward", "surg", 28, 3],
  ["Lantern 4 Surg", "L4", "surg", "ward", "surg", 30, 3],
  ["Lantern 5 Ortho", "L5", "surg", "ward", "surg", 30, 0],
  ["Lantern 6 Neuro", "L6", "surg", "ward", "surg", 28, 0],
  ["Lantern 7 Trauma", "L7", "surg", "ward", "surg", 28, 0],
  ["Lantern 8 Transplant", "L8", "surg", "ward", "surg", 22, 0],
  ["Lantern 9 Vascular", "L9", "surg", "ward", "surg", 24, 0],
  ["Meridian 4 Tele", "M4", "card", "ward", "tele", 28, 3],
  ["Meridian 5 Tele", "M5", "card", "ward", "tele", 28, 0],
  ["Meridian 6 Cardiac", "M6", "card", "ward", "tele", 28, 0],
  ["Meridian 7 Step-down", "M7", "card", "sdu", "sdu", 22, 0],
  ["Meridian 8 Step-down", "M8", "card", "sdu", "sdu", 22, 0],
  ["Summit 2 MICU", "S2", "med", "icu", "icu", 22, 0],
  ["Summit 3 SICU", "S3", "surg", "icu", "icu", 20, 0],
  ["Summit 4 CVICU", "S4", "card", "icu", "icu", 20, 0],
  ["Summit 5 Neuro ICU", "S5", "surg", "icu", "icu", 16, 0],
  ["Summit 6 Trauma ICU", "S6", "surg", "icu", "icu", 16, 0],
  ["Summit 7 Burn ICU", "S7", "surg", "icu", "icu", 10, 0],
  ["Willow 2 Labor", "W2", "wc", "ward", "wc", 20, 0],
  ["Willow 3 Postpartum", "W3", "wc", "ward", "wc", 34, 0],
  ["Willow 4 NICU", "W4", "wc", "icu", "wc", 36, 0],
  ["Willow 5 Peds", "W5", "wc", "ward", "wc", 28, 0],
  ["Willow 6 PICU", "W6", "wc", "icu", "wc", 14, 0],
  ["Birch 2 Psych", "B2", "bh", "ward", "bh", 26, 0],
  ["Birch 3 Psych", "B3", "bh", "ward", "bh", 24, 0],
  ["Birch 4 Oncology", "B4", "onc", "ward", "onc", 30, 0],
  ["Birch 5 Stem cell", "B5", "onc", "ward", "onc", 18, 0],
];

export const UNITS: UnitDef[] = (() => {
  let first = 0;
  return UNIT_TABLE.map(([name, short, svc, lvl, group, beds, surge]) => {
    const u = { name, short, svc, lvl, group: G(group), beds, surge, first };
    first += beds;
    return u;
  });
})();

export const TOTAL_BEDS = UNITS.reduce((a, u) => a + u.beds, 0);

/** Beds closed at the start, by unit short code: [staffing, repair, isolation]. */
const CLOSED: Record<string, [number, number, number]> = {
  C7: [2, 0, 1],
  C8: [2, 0, 0],
  H5: [2, 1, 1],
  L6: [2, 0, 1],
  L9: [2, 0, 0],
  M5: [2, 0, 1],
  H3: [0, 1, 1],
  L5: [0, 1, 0],
  W5: [0, 1, 1],
  B4: [0, 1, 1],
  S2: [4, 0, 0],
  S3: [3, 0, 1],
  S4: [2, 0, 0],
  S5: [2, 0, 0],
  S6: [3, 0, 0],
  S7: [2, 0, 0],
  B2: [1, 0, 0],
};

/* Map geometry: the FusionMaps Massachusetts county map, 760 by 480 base units. */
export const MAP_ALIAS = "massachusetts";
export const HOME = { x: 430, y: 176 };
const KM_PER_UNIT = 0.44;

export interface SiteDef {
  name: string;
  short: string;
  beds: number;
  x: number;
  y: number;
  base: number;
}

/** The other hospitals in the system. Kestrel Bay itself is index 0 of `SITE_NAMES`. */
export const SITES: SiteDef[] = [
  { name: "Wrenfield Community Hospital", short: "Wrenfield", beds: 180, x: 534, y: 70, base: 0.86 },
  { name: "Thistlebrook Hospital", short: "Thistlebrook", beds: 240, x: 318, y: 168, base: 0.88 },
  { name: "Ashcombe Valley Hospital", short: "Ashcombe Valley", beds: 220, x: 192, y: 214, base: 0.84 },
  { name: "Calder Point Hospital", short: "Calder Point", beds: 160, x: 566, y: 268, base: 0.83 },
  { name: "Brackenmoor Hospital", short: "Brackenmoor", beds: 140, x: 494, y: 312, base: 0.85 },
];

/** Hospitals outside the system that send transfers. */
const REFERRERS: { name: string; x: number; y: number }[] = [
  ...SITES.map((s) => ({ name: s.short, x: s.x, y: s.y })),
  { name: "Hollin Ridge", x: 66, y: 140 },
  { name: "Northfold Memorial", x: 206, y: 92 },
  { name: "Sandmere Regional", x: 652, y: 336 },
  { name: "Elmstead", x: 390, y: 260 },
];

export const TRANSFER_TYPES = ["Cardiac", "Stroke", "Trauma", "Critical care", "Surgical", "Medical"];
const TRANSFER_MIX = [0.24, 0.14, 0.1, 0.18, 0.16, 0.18];
const TRANSFER_CARE: [Service, [number, number, number]][] = [
  ["card", [0.45, 0.35, 0.2]],
  ["surg", [0.5, 0.3, 0.2]],
  ["surg", [0.4, 0, 0.6]],
  ["med", [1, 0, 0]],
  ["surg", [0, 0.2, 0.8]],
  ["med", [0, 0.15, 0.85]],
];

export const ED_LOS_GROUPS = ["ESI 1–2", "ESI 3", "ESI 4–5", "Admitted"];

/* State */

interface Patient {
  id: number;
  src: Source;
  svc: Service;
  lvl: Level;
  adm: number;
  dcDay: number;
  /** 0 not leaving today, 1 expected today, 2 discharge order written, 3 ready to leave. */
  stage: 0 | 1 | 2 | 3;
  order: number;
  ready: number;
  leave: number;
  /** ICU patients: when they are ready to move to a ward bed. */
  stepAt: number | null;
  stepAsked: boolean;
}

export interface Bed {
  u: number;
  n: number;
  s: BedState;
  since: number;
  p: Patient | null;
  block: Block | null;
  surge: boolean;
  dirtyAt: number;
  cleanEnd: number | null;
}

interface Visit {
  id: number;
  at: number;
  esi: number;
  amb: boolean;
  st: "wait" | "treat" | "board";
  start: number;
  done: number;
  admit: boolean;
  svc: Service;
  lvl: Level;
  board: number;
}

export type ReqKind = "ed" | "pacu" | "transfer" | "direct" | "step";

interface Req {
  id: number;
  kind: ReqKind;
  svc: Service;
  lvl: Level;
  since: number;
  ref: number;
  src: Source;
}

interface Case {
  id: number;
  room: number;
  ss: number;
  se: number;
  delay: number;
  dur: number;
  start: number | null;
  end: number | null;
  out: number | null;
  svc: Service;
  lvl: Level;
  inpt: boolean;
}

interface Bay {
  id: number;
  room: number;
  in: number;
  done: number;
  inpt: boolean;
  svc: Service;
  lvl: Level;
  asked: boolean;
}

interface Transfer {
  id: number;
  type: number;
  from: number;
  req: number;
  decide: number;
  st: "pending" | "accepted" | "enroute";
  depart: number;
  eta: number;
  svc: Service;
  lvl: Level;
}

interface Amb {
  id: number;
  call: string;
  x: number;
  y: number;
  disp: number;
  eta: number;
  esi: number;
}

interface Ews {
  id: number;
  bed: number;
  kind: "det" | "sep";
  end: number;
}

interface FlowRec {
  id: number;
  src: Source;
  svc: Service;
  lvl: Level;
  dest: Dest;
  bed: string;
  adm: number;
  t: number;
}

interface SiteState {
  occ: number;
  wobble: number;
}

interface ForecastPoint {
  t: number;
  mean: number;
  lo: number;
  hi: number;
  staffed: number;
}

interface Forecast {
  t: number;
  pts: ForecastPoint[];
  /** Highest forecast occupancy in the next 12 hours, in percent of staffed beds. */
  peak: number;
  peakAt: number;
}

interface Event {
  id: number;
  t: number;
  status: Status;
  title: string;
  detail: string;
  unit: number | null;
}

/** KPI order: occupancy, ED waiting, boarders, ambulances in 30 min, expected discharges, before noon %, beds to clean, transfers pending. */
export type Kpis = [number, number, number, number, number, number, number, number];

interface Sample {
  t: number;
  k: Kpis;
  sk: Kpis;
  treat: number;
  arr: number;
}

export interface Sample5 extends Sample {
  units: number[];
  sites: number[];
  census: number;
  staffed: number;
}

interface Flags {
  fc: Status;
  board: Status;
  wait6: boolean;
  pacu: boolean;
  dirty: boolean;
  sep: boolean[];
  staff: boolean[];
}

export interface Hospital {
  t: number;
  seed: number;
  /** The real week this hospital runs in. */
  load: Load;
  /** ED arrivals so far, for the forecast's trend. */
  arrivals: number;
  nextId: number;
  beds: Bed[];
  ed: Visit[];
  amb: Amb[];
  reqs: Req[];
  cases: Case[];
  pacu: Bay[];
  xfers: Transfer[];
  xferLog: { t: number; type: number; out: 0 | 1 | 2 }[];
  ews: Ews[];
  nurses: number[];
  floats: number[];
  day: { index: number; exp: number; left: number; noon: number; pulled: number; cancelled: number };
  turn: number[][];
  edLos: number[][];
  flow: FlowRec[];
  sites: SiteState[];
  surge: { active: boolean; since: number; by: "auto" | "user" | null };
  scenario: { start: number; surgeAt: number | null } | null;
  forecast: Forecast;
  events: Event[];
  flags: Flags;
  recent: Sample[];
  five: Sample5[];
}

/* Small helpers */

type Rand = () => number;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ramp = (x: number, a: number, b: number) => clamp((x - a) / (b - a), 0, 1);
const dayOf = (t: number) => Math.floor(t / DAY);
export const minuteOfDay = (t: number) => ((t % DAY) + DAY) % DAY;
/** 0 Sunday to 6 Saturday. Day 0 is a Thursday. */
const weekday = (t: number) => (((dayOf(t) + 4) % 7) + 7) % 7;
const isWeekend = (t: number) => weekday(t) === 0 || weekday(t) === 6;

function poisson(rand: Rand, lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * normal(rand)));
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = rand();
  while (p > limit) {
    k += 1;
    p *= rand();
  }
  return k;
}

function normal(rand: Rand): number {
  const u = Math.max(1e-9, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

function pickIndex(rand: Rand, weights: number[]): number {
  const total = weights.reduce((a, w) => a + w, 0);
  let r = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

/** Lognormal-ish duration with the given mean and spread. */
function duration(rand: Rand, mean: number, spread = 0.35): number {
  return mean * Math.exp(spread * normal(rand) - (spread * spread) / 2);
}

const norm = (list: number[]) => {
  const mean = list.reduce((a, v) => a + v, 0) / list.length;
  return list.map((v) => v / mean);
};

const ED_HOURS = norm([0.62, 0.52, 0.46, 0.42, 0.42, 0.46, 0.6, 0.8, 1.02, 1.2, 1.32, 1.38, 1.36, 1.32, 1.28, 1.24, 1.22, 1.22, 1.2, 1.14, 1.04, 0.92, 0.8, 0.7]);
const ED_DOW = [0.92, 1.15, 1.05, 1, 1, 1, 0.94];
const XFER_HOURS = norm([0.5, 0.4, 0.35, 0.35, 0.4, 0.5, 0.7, 0.9, 1.2, 1.35, 1.4, 1.4, 1.35, 1.3, 1.3, 1.3, 1.25, 1.2, 1.15, 1.1, 1, 0.9, 0.75, 0.6]);
const DIRECT_HOURS = norm([0, 0, 0, 0, 0, 0, 0, 0.2, 0.8, 1.4, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.5, 1.3, 1, 0.6, 0.3, 0, 0, 0]);
/** Mean length of stay in days. Tuned so the house runs near 91% on a normal weekday. */
const LOS = { med: 4.9, surg: 4.1, card: 3.7, onc: 7, wc: 3.2, bh: 7, sdu: 3.4, icu: 4, step: 3.2 };

const ORDER_MEAN = 10.75 * 60;
const ORDER_SD = 95;

/** Normal cumulative distribution. */
function phi(x: number): number {
  const z = Math.abs(x) / Math.SQRT2;
  const k = 1 / (1 + 0.3275911 * z);
  const erf = 1 - ((((1.061405429 * k - 1.453152027) * k + 1.421413741) * k - 0.284496736) * k + 0.254829592) * k * Math.exp(-z * z);
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** Share of a normal day's discharges leaving in each hour: orders around 10:45, then about three hours to leave. */
const LEAVE_HOURS = Array.from({ length: 24 }, (_, h) => phi((h * 60 + 60 - ORDER_MEAN - 195) / 105) - phi((h * 60 - ORDER_MEAN - 195) / 105));
const ED_PER_DAY = 120;
const AMB_SHARE = 0.29;
const XFER_PER_DAY = 36;
const DIRECT_PER_DAY = 28;
const ESI_AMB = [0.06, 0.38, 0.44, 0.1, 0.02];
const ESI_WALK = [0.004, 0.13, 0.45, 0.31, 0.106];
const ADMIT_P = [0.8, 0.6, 0.35, 0.05, 0.01];
const TREAT_MIN = [150, 230, 230, 140, 95];

/* The real season: each week of Massachusetts' NHSN and NSSP data sets how hard the house runs. */

/** What one real week asks of the hospital. */
export interface Load {
  /** Index into `SEASON_WEEKS`. */
  week: number;
  /** UTC milliseconds of day 0, the week's Thursday. */
  base: number;
  /** ED arrivals multiplier: the state's share of ED visits for COVID-19, flu and RSV above the season's low. */
  ed: number;
  /** Added to the chance that a treated ED patient is admitted, from the state's respiratory admissions. */
  admit: number;
  /** Added to the seeded occupancy of wards and of ICUs: the state's occupancy against its season average. */
  ward: number;
  icu: number;
}

export const SEASON_LEN = SEASON_WEEKS.length;

const sum = (list: number[]) => list.reduce((a, v) => a + v, 0);
const share = (a: number[], b: number[]) => a.map((v, i) => (v / b[i]) * 100);
const STATE_OCC = share(SEASON_NHSN.occupied, SEASON_NHSN.beds);
const STATE_ICU = share(SEASON_NHSN.icuOccupied, SEASON_NHSN.icuBeds);
const STATE_OCC_MEAN = sum(STATE_OCC) / SEASON_LEN;
const STATE_ICU_MEAN = sum(STATE_ICU) / SEASON_LEN;
const ED_RESP = SEASON_WEEKS.map((_, i) => SEASON_ED.covid[i] + SEASON_ED.flu[i] + SEASON_ED.rsv[i]);
const RESP_ADM = SEASON_WEEKS.map((_, i) => SEASON_NHSN.covid[i] + SEASON_NHSN.flu[i] + SEASON_NHSN.rsv[i]);
/** Kestrel Bay's share of the state's inpatient beds. */
const BED_SHARE = () => TOTAL_BEDS / (sum(SEASON_NHSN.beds) / SEASON_LEN);

/** The state's numbers for one week, as shown on the season panel. */
export function seasonWeek(w: number) {
  return {
    end: SEASON_WEEKS[w],
    occ: STATE_OCC[w],
    icu: STATE_ICU[w],
    covid: SEASON_NHSN.covid[w],
    flu: SEASON_NHSN.flu[w],
    rsv: SEASON_NHSN.rsv[w],
    resp: RESP_ADM[w],
    ed: ED_RESP[w],
  };
}

/**
 * Kestrel Bay's load in week `w`. Its occupancy moves point for point with the state's, ICUs with the state's ICUs.
 * ED arrivals grow with the state's share of respiratory ED visits. Its share of the state's respiratory admissions,
 * above the season's quietest week, comes in as extra ED admissions.
 */
export function seasonLoad(w: number): Load {
  const week = clamp(Math.round(w), 0, SEASON_LEN - 1);
  const extraPerDay = ((RESP_ADM[week] - Math.min(...RESP_ADM)) * BED_SHARE()) / 7;
  return {
    week,
    base: Date.parse(`${SEASON_WEEKS[week]}T00:00:00Z`) - 2 * 86_400_000,
    ed: 1 + (ED_RESP[week] - Math.min(...ED_RESP)) / 100,
    admit: extraPerDay / ED_PER_DAY,
    ward: (STATE_OCC[week] - STATE_OCC_MEAN) / 100,
    icu: (STATE_ICU[week] - STATE_ICU_MEAN) / 100,
  };
}

/* Scenario script: Monday morning surge. All drivers are functions of minutes since 06:30. */

function scenarioDrivers(s: Hospital) {
  const { ed, admit } = s.load;
  if (!s.scenario) return { ed, amb: ed, xfer: 1, admit, direct: 1 };
  const e = s.t - s.scenario.start;
  const surge = ramp(e, 0, 150) - 0.7 * ramp(e, 360, 600);
  // After the surge plan opens beds, referrals and direct admissions keep coming until the house settles near 96%.
  const refill = s.surge.active ? clamp(1 + (96.5 - occupancy(s)) * 0.8, 0.5, 5) : 1;
  return { ed: ed * (1 + 0.5 * surge), amb: ed * (1 + 0.8 * surge), xfer: (1 + 0.9 * surge) * refill, admit: admit + 0.16 * surge, direct: refill };
}

/** Recovery bays with a nurse. On the scenario Monday two recovery nurses are off sick. */
export function pacuBays(s: Hospital): number {
  return s.scenario ? PACU_BAYS - 6 : PACU_BAYS;
}

/** Minutes the day's discharges run late: Mondays start slow, and the surge plan pulls them forward. */
function lateness(s: Hospital): number {
  // Under the surge plan the discharge team writes orders at the morning huddle.
  if (s.surge.active) return -120;
  return (weekday(s.t) === 1 ? 60 : 0) + (s.scenario ? 75 : 0);
}

/* Creation */

function patientMean(svc: Service, lvl: Level): number {
  return lvl === "icu" ? (svc === "wc" ? 10 : LOS.icu) : lvl === "sdu" ? LOS.sdu : LOS[svc];
}

function patientLos(rand: Rand, svc: Service, lvl: Level): number {
  return duration(rand, patientMean(svc, lvl) * DAY, 0.45);
}

function wardLos(rand: Rand, svc: Service): number {
  return duration(rand, (svc === "card" ? LOS.step * 0.8 : LOS.step) * DAY, 0.4);
}

function newPatient(s: Hospital, rand: Rand, src: Source, svc: Service, lvl: Level): Patient {
  const t = s.t;
  const id = s.nextId++;
  const los = patientLos(rand, svc, lvl);
  const icuStep = lvl === "icu" && svc !== "wc";
  return {
    id,
    src,
    svc,
    lvl,
    adm: t,
    dcDay: icuStep ? dayOf(t) + 999 : Math.max(dayOf(t) + 1, dayOf(t + los)),
    stage: 0,
    order: 0,
    ready: 0,
    leave: 0,
    stepAt: icuStep ? t + los : null,
    stepAsked: false,
  };
}

export function bedLabel(i: number): string {
  const u = unitOfBed(i);
  return `${UNITS[u].short}-${String(i - UNITS[u].first + 1).padStart(2, "0")}`;
}

function unitOfBed(i: number): number {
  for (let u = UNITS.length - 1; u >= 0; u--) if (i >= UNITS[u].first) return u;
  return 0;
}

function occupancyTarget(u: UnitDef): number {
  if (u.short === "W2") return 0.55;
  if (u.short === "W3") return 0.78;
  if (u.short === "W4") return 0.82;
  if (u.lvl === "icu") return 0.9;
  if (u.svc === "bh") return 0.95;
  return 0.94;
}

function emptyForecast(t: number): Forecast {
  return { t, pts: [], peak: 0, peakAt: t };
}

function blankState(seed: number, t: number, load: Load): Hospital {
  return {
    t,
    seed,
    load,
    arrivals: 0,
    nextId: 1,
    beds: [],
    ed: [],
    amb: [],
    reqs: [],
    cases: [],
    pacu: [],
    xfers: [],
    xferLog: [],
    ews: [],
    nurses: GROUPS.map(() => 0),
    floats: GROUPS.map(() => 0),
    day: { index: dayOf(t), exp: 0, left: 0, noon: 0, pulled: 0, cancelled: 0 },
    turn: GROUPS.map(() => []),
    edLos: ED_LOS_GROUPS.map(() => []),
    flow: [],
    sites: SITES.map((site) => ({ occ: site.base + load.ward, wobble: 0 })),
    surge: { active: false, since: t, by: null },
    scenario: null,
    forecast: emptyForecast(t),
    events: [],
    flags: { fc: "normal", board: "normal", wait6: false, pacu: false, dirty: false, sep: GROUPS.map(() => false), staff: GROUPS.map(() => false) },
    recent: [],
    five: [],
  };
}

function seedBeds(s: Hospital, rand: Rand, extra: number) {
  const t = s.t;
  for (let u = 0; u < UNITS.length; u++) {
    const def = UNITS[u];
    const closed = CLOSED[def.short] ?? [0, 0, 0];
    const blocks: Block[] = [...Array(closed[0]).fill("staffing"), ...Array(closed[1]).fill("repair"), ...Array(closed[2]).fill("isolation")];
    const blockOf = (n: number): Block | null => (n > def.beds - def.surge ? "surge" : n - 1 < blocks.length ? blocks[n - 1] : null);
    // The season moves the adult wards and the ICUs, where respiratory patients go.
    const season = def.lvl === "icu" ? s.load.icu : ADULT.has(def.svc) ? s.load.ward : 0;
    const target = Math.min(0.99, occupancyTarget(def) + extra + season);
    // Exactly the target's share of open beds is filled, so a week's load shows rather than the draw.
    let left = 0;
    for (let n = 1; n <= def.beds; n++) if (!blockOf(n)) left += 1;
    let need = Math.round(target * left);
    for (let n = 1; n <= def.beds; n++) {
      const surge = n > def.beds - def.surge;
      const block = blockOf(n);
      if (block) {
        s.beds.push({ u, n, s: "blocked", since: t - Math.round(rand() * DAY * 3), p: null, block, surge, dirtyAt: t, cleanEnd: null });
        continue;
      }
      const fill = rand() * left < need;
      left -= 1;
      if (fill) {
        need -= 1;
        const src = (["ed", "or", "transfer", "direct"] as Source[])[pickIndex(rand, [0.32, 0.3, 0.2, 0.18])];
        const p = newPatient(s, rand, src, def.svc, def.lvl);
        const age = rand() * patientLos(rand, def.svc, def.lvl);
        const adm = t - age;
        const rest = rand() * 1.2 * patientMean(def.svc, def.lvl) * DAY;
        const fixed: Patient = {
          ...p,
          adm,
          dcDay: p.stepAt !== null ? p.dcDay : Math.max(dayOf(t), dayOf(t + rest)),
          stepAt: p.stepAt !== null ? t + rest * 0.6 : null,
        };
        s.beds.push({ u, n, s: "occ", since: adm, p: fixed, block: null, surge, dirtyAt: t, cleanEnd: null });
      } else if (rand() < 0.15) {
        s.beds.push({ u, n, s: "dirty", since: t - rand() * 60, p: null, block: null, surge, dirtyAt: t - rand() * 60, cleanEnd: null });
      } else {
        s.beds.push({ u, n, s: "clean", since: t - rand() * 300, p: null, block: null, surge, dirtyAt: t, cleanEnd: null });
      }
    }
  }
}

/** A fresh hospital at `start` in a real week, warmed up over the previous 26 hours so every history panel has data. */
export function createHospital(seed: number, load: Load, start = LIVE_START, onFrame?: (s: Hospital) => void, extra = 0): Hospital {
  const rand = rng(seed);
  const s = blankState(seed, start - WARM, load);
  seedBeds(s, rand, extra);
  s.seed = Math.floor(rand() * 2 ** 32);
  let st = newDay(s, rand);
  st = { ...st, seed: Math.floor(rand() * 2 ** 32) };
  st = rosterShift(st, rand);
  st = { ...st, seed: Math.floor(rand() * 2 ** 32), forecast: forecastOf(st) };
  return warm(st, start, onFrame);
}

function warm(s: Hospital, until: number, onFrame?: (s: Hospital) => void): Hospital {
  let st = s;
  while (st.t < until) {
    st = advance(st, Math.min(5, until - st.t));
    if (onFrame && minuteOfDay(st.t) % 10 === 0) onFrame(st);
  }
  // Keep the last few hours of alerts so the rail has history; the warm-up start is noise.
  return { ...st, events: st.events.filter((e) => e.t >= until - 6 * 60) };
}

/** Starts the Monday morning surge from a fresh Monday 06:30, after a warm-up through Sunday. */
export function startScenario(seed: number, load: Load, onFrame?: (s: Hospital) => void): Hospital {
  const warmed = createHospital(seed, load, SCEN_START, onFrame, 0.005);
  const scenario = { start: SCEN_START, surgeAt: null };
  const s: Hospital = { ...warmed, scenario };
  // Re-plan today's discharges with the scenario's slow Monday start.
  const rand = rng(seed + 1);
  const late = lateness(s);
  let nextId = s.nextId;
  const beds = s.beds.map((b) => {
    if (b.p && b.p.stage === 1 && b.p.dcDay === s.day.index) return { ...b, p: planDischarge({ ...b.p, stage: 0 }, s.t, rand, late) };
    // Overnight admissions took every clean adult bed.
    const u = UNITS[b.u];
    if (b.s === "clean" && ADULT.has(u.svc) && u.lvl !== "icu") {
      const p = newPatient({ ...s, nextId: nextId++ }, rand, "ed", u.svc, u.lvl);
      return { ...b, s: "occ" as BedState, since: s.t - 60 - rand() * 300, p: { ...p, adm: s.t - 60 - rand() * 300 } };
    }
    return b;
  });
  // Patients admitted overnight who are still in the ED waiting for a bed.
  const ed = s.ed.slice();
  const reqs = s.reqs.slice();
  const already = ed.filter((v) => v.st === "board").length;
  for (let k = already; k < 17; k++) {
    const board = s.t - 40 - rand() * 280;
    const v = newVisit({ ...s, nextId }, rand, board - 200 - rand() * 120, 2 + Math.floor(rand() * 2), rand() < 0.4);
    nextId = v.id + 1;
    ed.push({ ...v, st: "board", start: v.at + 20, done: board, admit: true, board });
    reqs.push({ id: nextId++, kind: "ed", svc: v.svc, lvl: v.lvl, since: board, ref: v.id, src: "ed" });
  }
  // A busy night in the ED: many patients still being seen, sicker than usual.
  for (let k = ed.filter((v) => v.st === "treat").length; k < 20; k++) {
    const arrived = s.t - 40 - rand() * 220;
    const v = newVisit({ ...s, nextId }, rand, arrived, 2 + Math.floor(rand() * 2), rand() < 0.4);
    nextId = v.id + 1;
    ed.push({ ...v, st: "treat", start: arrived + 15, done: s.t + 20 + rand() * 200 });
  }
  // A heavy Monday list: more of today's operations need an inpatient bed afterwards.
  const next: Hospital = { ...s, beds, ed, reqs, nextId, cases: buildCases(s, rand, s.day.index, 0.14) };
  return {
    ...next,
    forecast: forecastOf(next),
    events: [{ id: next.nextId, t: s.t, status: "normal", title: "Monday morning, house already full", detail: `${ed.filter((v) => v.st === "board").length} ED patients boarded overnight`, unit: null }],
    nextId: next.nextId + 1,
  };
}

/** Ends the scripted scenario. The model keeps running from where it is, with normal drivers. */
export function endScenario(s: Hospital): Hospital {
  if (!s.scenario) return s;
  return { ...s, scenario: null };
}

/* Daily planning */

function planDischarge(p: Patient, t: number, rand: Rand, late: number, fast = false): Patient {
  const day0 = dayOf(t) * DAY;
  let order: number;
  let ready: number;
  let leave: number;
  if (fast) {
    order = t + 10 + rand() * 60;
    ready = order + 40 + rand() * 50;
    leave = ready + 10 + rand() * 30;
  } else {
    const mu = ORDER_MEAN + late;
    order = day0 + clamp(mu + ORDER_SD * normal(rand), 7.5 * 60, 16.5 * 60);
    ready = order + 60 + rand() * 120;
    leave = ready + 30 + rand() * 90;
    if (order < t) {
      const shift = t - order + rand() * 30;
      order += shift;
      ready += shift;
      leave += shift;
    }
  }
  return { ...p, stage: 1, order, ready, leave };
}

/** Midnight: work out who is expected to leave today, and build the operating-room list. */
function newDay(s: Hospital, rand: Rand): Hospital {
  const t = s.t;
  const d = dayOf(t);
  const wd = weekday(t);
  const late = lateness(s);
  const beds = s.beds.slice();
  let exp = 0;
  for (let i = 0; i < beds.length; i++) {
    const b = beds[i];
    if (!b.p || b.p.stepAt !== null) continue;
    let p = b.p;
    if (p.dcDay < d) p = { ...p, dcDay: d };
    if (p.dcDay === d && p.stage === 0) {
      if ((wd === 6 || wd === 0) && rand() < 0.1) {
        const toMonday = d + (wd === 6 ? 2 : 1);
        p = { ...p, dcDay: toMonday };
      } else p = planDischarge(p, t, rand, late);
    }
    if (p.dcDay === d) exp += 1;
    if (p !== b.p) beds[i] = { ...b, p };
  }
  return { ...s, beds, day: { index: d, exp, left: 0, noon: 0, pulled: 0, cancelled: 0 }, cases: buildCases(s, rand, d) };
}

const ROOM_TYPES: { svc: Service; mean: number; icu: number; sdu: number; inpt: number }[] = [
  ...Array(14).fill({ svc: "surg", mean: 140, icu: 0.06, sdu: 0.08, inpt: 0.45 }),
  ...Array(6).fill({ svc: "card", mean: 270, icu: 0.55, sdu: 0.2, inpt: 0.95 }),
  ...Array(4).fill({ svc: "surg", mean: 230, icu: 0.35, sdu: 0.2, inpt: 0.8 }),
  ...Array(4).fill({ svc: "surg", mean: 120, icu: 0.02, sdu: 0.05, inpt: 0.55 }),
  ...Array(3).fill({ svc: "surg", mean: 200, icu: 0.25, sdu: 0.15, inpt: 0.7 }),
  ...Array(2).fill({ svc: "wc", mean: 75, icu: 0, sdu: 0, inpt: 1 }),
  ...Array(2).fill({ svc: "surg", mean: 150, icu: 0.3, sdu: 0.1, inpt: 0.9 }),
];

export const ROOM_LABEL = (r: number) => `OR ${r + 1}`;

function buildCases(s: Hospital, rand: Rand, d: number, extraInpt = weekday(d * DAY) === 1 ? 0.1 : 0): Case[] {
  const day0 = d * DAY;
  const weekend = isWeekend(day0);
  const cases: Case[] = [];
  let id = d * 1000;
  for (let r = 0; r < ROOMS; r++) {
    const type = ROOM_TYPES[r];
    const trauma = r >= 33;
    if (weekend && r > 3 && !trauma) continue;
    let at = day0 + 7.5 * 60;
    const stop = day0 + (weekend ? 13 : 16.5) * 60;
    let first = true;
    while (at < stop) {
      if (trauma && rand() < 0.45) {
        at += 60 + rand() * 120;
        continue;
      }
      const dur = Math.round(duration(rand, type.mean, 0.3) / 5) * 5;
      const ss = at;
      const se = ss + dur;
      const roll = rand();
      const lvl: Level = roll < type.icu ? "icu" : roll < type.icu + type.sdu ? "sdu" : "ward";
      const inpt = lvl !== "ward" || rand() < Math.min(1, type.inpt + extraInpt);
      cases.push({ id: id++, room: r, ss, se, delay: first ? Math.round(rand() * 18) : 0, dur: Math.round(dur * (0.85 + rand() * 0.35)), start: null, end: null, out: null, svc: type.svc, lvl, inpt });
      at = se + 30;
      first = false;
      if (weekend && cases.filter((c) => c.room === r).length >= 2) break;
    }
  }
  return cases;
}

function rosterShift(s: Hospital, rand: Rand): Hospital {
  const staffed = groupStaffed(s);
  const night = minuteOfDay(s.t) >= 19 * 60 || minuteOfDay(s.t) < 7 * 60;
  const nurses = GROUPS.map((g, i) => {
    const plan = Math.round((staffed[i] * 0.92) / g.target / (night ? 1.06 : 1));
    const callouts = rand() < 0.5 ? 0 : rand() < 0.6 ? 1 : 2;
    return Math.max(2, plan - callouts);
  });
  return { ...s, nurses, floats: s.surge.active ? spreadFloats(s, nurses) : GROUPS.map(() => 0) };
}

function spreadFloats(s: Hospital, nurses: number[]): number[] {
  const census = groupCensus(s);
  const floats = GROUPS.map(() => 0);
  for (let k = 0; k < FLOAT_NURSES; k++) {
    let worst = 0;
    let worstGap = -Infinity;
    GROUPS.forEach((g, i) => {
      const gap = census[i] / (nurses[i] + floats[i]) / g.target;
      if (gap > worstGap) {
        worstGap = gap;
        worst = i;
      }
    });
    floats[worst] += 1;
  }
  return floats;
}

/* Surge plan */

/** Opens the surge beds, pulls discharges forward, adds cleaning crews and float nurses. */
export function activateSurge(s: Hospital, by: "auto" | "user"): Hospital {
  if (s.surge.active) return s;
  const rand = rng(s.seed ^ 0x51f15e);
  const t = s.t;
  const d = dayOf(t);
  const beds = s.beds.slice();
  let opened = 0;
  let pulled = 0;
  let pushed = 0;
  const tomorrow: number[] = [];
  const today: number[] = [];
  for (let i = 0; i < beds.length; i++) {
    const b = beds[i];
    if (b.surge && b.s === "blocked") {
      beds[i] = { ...b, s: "clean", block: null, since: t };
      opened += 1;
      continue;
    }
    const p = b.p;
    if (!p || p.stepAt !== null) continue;
    if (p.dcDay === d && p.stage === 1 && p.order > t + 30) today.push(i);
    else if (p.dcDay === d && p.stage === 2 && p.leave > t + 60) {
      // Ready patients wait in the discharge lounge, so their bed frees sooner.
      const leave = t + 20 + rand() * 40;
      beds[i] = { ...b, p: { ...p, ready: Math.min(p.ready, leave - 10), leave } };
    } else if (p.dcDay === d + 1 && p.stage === 0 && UNITS[b.u].lvl === "ward") tomorrow.push(i);
  }
  // The discharge huddle brings forward the 40 latest of today's planned discharges.
  today.sort((a, b) => (beds[b].p?.order ?? 0) - (beds[a].p?.order ?? 0));
  for (const i of today.slice(0, 40)) {
    const b = beds[i];
    if (!b.p) continue;
    beds[i] = { ...b, p: planDischarge(b.p, t + rand() * 90, rand, 0, true) };
    pushed += 1;
  }
  for (let k = 0; k < Math.min(8, tomorrow.length); k++) {
    const j = k + Math.floor(rand() * (tomorrow.length - k));
    [tomorrow[k], tomorrow[j]] = [tomorrow[j], tomorrow[k]];
    const i = tomorrow[k];
    const b = beds[i];
    if (!b.p) continue;
    beds[i] = { ...b, p: planDischarge({ ...b.p, dcDay: d }, t + 30 + rand() * 90, rand, 0, true) };
    pulled += 1;
  }
  const next: Hospital = {
    ...s,
    beds,
    surge: { active: true, since: t, by },
    day: { ...s.day, exp: s.day.exp + pulled, pulled: s.day.pulled + pulled },
  };
  const floats = spreadFloats(next, next.nurses);
  return withEvent(
    { ...next, floats, forecast: forecastOf({ ...next, floats }) },
    "normal",
    by === "auto" ? "Command center opened the surge plan" : "Surge plan activated",
    `${opened} surge beds open. ${pushed + pulled} discharges moved earlier`,
    null,
  );
}

/** Stands the surge plan down. Empty surge beds close now, occupied ones close when their patient leaves. */
export function standDownSurge(s: Hospital): Hospital {
  if (!s.surge.active) return s;
  const beds = s.beds.map((b) => (b.surge && b.s === "clean" ? { ...b, s: "blocked" as BedState, block: "surge" as Block, since: s.t } : b));
  const next: Hospital = { ...s, beds, surge: { active: false, since: s.t, by: null }, floats: GROUPS.map(() => 0) };
  return withEvent({ ...next, forecast: forecastOf(next) }, "normal", "Surge plan stood down", "Empty surge beds are closed again", null);
}

/* Step */

export function step(s: Hospital): Hospital {
  return advance(s, s.scenario ? SCEN_DT : LIVE_DT);
}

function advance(prev: Hospital, dt: number): Hospital {
  const rand = rng(prev.seed);
  const t = prev.t + dt;
  let s: Hospital = { ...prev, t, beds: prev.beds.slice(), ed: prev.ed.slice(), reqs: prev.reqs.slice(), amb: prev.amb.slice(), cases: prev.cases.slice(), pacu: prev.pacu.slice(), xfers: prev.xfers.slice(), ews: prev.ews.slice() };

  if (dayOf(t) !== dayOf(prev.t)) s = newDay(s, rand);
  const mod = minuteOfDay(t);
  const prevMod = minuteOfDay(prev.t);
  if ((prevMod < 7 * 60 && mod >= 7 * 60) || (prevMod < 19 * 60 && mod >= 19 * 60)) s = rosterShift(s, rand);

  const drive = scenarioDrivers(s);
  arrivals(s, rand, dt, drive);
  emergency(s, rand, drive);
  theatres(s, rand);
  transfers(s, rand);
  stepDowns(s, rand);
  discharges(s);
  cleaning(s, rand);
  place(s, rand);
  warnings(s, rand, dt);
  s.sites = sitesStep(s, rand, dt);

  if (s.scenario) {
    const e = t - s.scenario.start;
    let surgeAt = s.scenario.surgeAt;
    // From 10:30 the command center opens the surge plan 20 minutes after the forecast is above 100%, and by 11:30 at the latest.
    if (surgeAt === null && !s.surge.active && e >= 240 && (s.forecast.peak > 100 || e >= 300)) surgeAt = t + (e >= 300 ? 0 : 20);
    if (surgeAt !== s.scenario.surgeAt) s.scenario = { ...s.scenario, surgeAt };
    if (surgeAt !== null && t >= surgeAt && !s.surge.active) s = activateSurge(s, "auto");
    if (e >= SCEN_LEN) s = withEvent({ ...s, scenario: null }, "normal", "Scenario over, back to normal running", `Occupancy ${occupancy(s).toFixed(0)}% at ${clockOf(t)}`, null);
  }

  if (Math.floor(t / 15) !== Math.floor(prev.t / 15)) s.forecast = forecastOf(s);
  s = watchAlerts(s);
  s = record(s, prev);
  s.seed = Math.floor(rand() * 2 ** 32);
  return s;
}

function arrivals(s: Hospital, rand: Rand, dt: number, drive: ReturnType<typeof scenarioDrivers>) {
  const t = s.t;
  const hour = Math.floor(minuteOfDay(t) / 60);
  const perMin = (ED_PER_DAY / DAY) * ED_HOURS[hour] * ED_DOW[weekday(t)] * drive.ed;
  const walk = poisson(rand, perMin * (1 - AMB_SHARE) * dt);
  for (let k = 0; k < walk; k++) s.ed.push(newVisit(s, rand, t - rand() * dt, pickIndex(rand, ESI_WALK) + 1, false));
  s.arrivals += walk;

  const calls = poisson(rand, perMin * AMB_SHARE * drive.amb * dt);
  for (let k = 0; k < calls; k++) {
    const angle = rand() * Math.PI * 2;
    const dist = 16 + rand() * 46;
    const x = clamp(HOME.x + Math.cos(angle) * dist * 1.15, 300, 505);
    const y = clamp(HOME.y + Math.sin(angle) * dist, 95, 262);
    const km = Math.hypot(x - HOME.x, y - HOME.y) * KM_PER_UNIT;
    const travel = 6 + km / 0.62;
    s.amb.push({ id: s.nextId++, call: `Medic ${3 + Math.floor(rand() * 46)}`, x, y, disp: t, eta: t + travel, esi: pickIndex(rand, ESI_AMB) + 1 });
  }
  const landed = s.amb.filter((a) => a.eta <= t);
  if (landed.length) {
    s.amb = s.amb.filter((a) => a.eta > t);
    for (const a of landed) s.ed.push(newVisit(s, rand, a.eta, a.esi, true));
    s.arrivals += landed.length;
  }

  const direct = poisson(rand, (DIRECT_PER_DAY / DAY) * DIRECT_HOURS[hour] * drive.direct * dt);
  for (let k = 0; k < direct; k++) {
    const svc: Service = (["med", "onc", "card", "wc", "bh"] as Service[])[pickIndex(rand, [0.3, 0.14, 0.14, 0.37, 0.05])];
    const lvl: Level = svc === "wc" && rand() < 0.35 ? "icu" : "ward";
    s.reqs.push({ id: s.nextId++, kind: "direct", svc, lvl, since: t, ref: 0, src: "direct" });
  }

  const asks = poisson(rand, (XFER_PER_DAY / DAY) * XFER_HOURS[hour] * drive.xfer * dt);
  for (let k = 0; k < asks; k++) {
    const type = pickIndex(rand, TRANSFER_MIX);
    const [svc, care] = TRANSFER_CARE[type];
    const lvl: Level = (["icu", "sdu", "ward"] as Level[])[pickIndex(rand, care)];
    s.xfers.push({ id: s.nextId++, type, from: Math.floor(rand() * REFERRERS.length), req: t, decide: t + 15 + rand() * 35, st: "pending", depart: 0, eta: 0, svc, lvl });
  }
}

function newVisit(s: Hospital, rand: Rand, at: number, esi: number, amb: boolean): Visit {
  const svc: Service = (["med", "card", "surg", "onc", "bh", "wc"] as Service[])[pickIndex(rand, [0.55, 0.18, 0.15, 0.05, 0.05, 0.02])];
  const r = rand();
  const [icu, sdu] = esi === 1 ? [0.6, 0.2] : esi === 2 ? [0.12, 0.08] : [0.03, 0.03];
  const lvl: Level = svc === "bh" || svc === "onc" || svc === "wc" ? "ward" : r < icu ? "icu" : r < icu + sdu ? "sdu" : "ward";
  return { id: s.nextId++, at, esi, amb, st: "wait", start: 0, done: 0, admit: false, svc, lvl, board: 0 };
}

function pushSample(list: number[], value: number, cap: number): number[] {
  const next = list.length >= cap ? list.slice(list.length - cap + 1) : list.slice();
  next.push(value);
  return next;
}

function emergency(s: Hospital, rand: Rand, drive: ReturnType<typeof scenarioDrivers>) {
  const t = s.t;
  let edLos = s.edLos;
  const los = (g: number, minutes: number) => {
    if (edLos === s.edLos) edLos = edLos.slice();
    edLos[g] = pushSample(edLos[g], Math.round((minutes / 60) * 10) / 10, 40);
  };
  const keep: Visit[] = [];
  for (const v of s.ed) {
    if (v.st === "treat" && t >= v.done) {
      const admit = rand() < Math.min(0.95, ADMIT_P[v.esi - 1] + drive.admit);
      if (admit) {
        keep.push({ ...v, st: "board", board: v.done, admit: true });
        s.reqs.push({ id: s.nextId++, kind: "ed", svc: v.svc, lvl: v.lvl, since: v.done, ref: v.id, src: "ed" });
      } else los(v.esi <= 2 ? 0 : v.esi === 3 ? 1 : 2, t - v.at);
      continue;
    }
    if (v.st === "wait" && v.esi >= 4 && t - v.at > 200 && rand() < 0.004 * (t - v.at - 200)) continue;
    keep.push(v);
  }
  let busy = keep.filter((v) => v.st !== "wait").length;
  const waiting = keep.filter((v) => v.st === "wait").sort((a, b) => a.esi - b.esi || a.at - b.at);
  const started = new Map<number, Visit>();
  for (const v of waiting) {
    if (busy >= ED_SPACES && v.esi > 1) break;
    const start = Math.max(v.at, t - 1);
    started.set(v.id, { ...v, st: "treat", start, done: start + duration(rand, TREAT_MIN[v.esi - 1], 0.4) });
    busy += 1;
  }
  s.ed = keep.map((v) => started.get(v.id) ?? v);
  s.edLos = edLos;
}

function theatres(s: Hospital, rand: Rand) {
  const t = s.t;
  // Recovery first, so a bay that frees this minute can take a patient from theatre.
  const bays: Bay[] = [];
  for (const b of s.pacu) {
    if (t >= b.done && !b.inpt) continue;
    if (t >= b.done && b.inpt && !b.asked) {
      s.reqs.push({ id: s.nextId++, kind: "pacu", svc: b.svc, lvl: b.lvl, since: b.done, ref: b.id, src: "or" });
      bays.push({ ...b, asked: true });
      continue;
    }
    bays.push(b);
  }
  s.pacu = bays;
  // Planned operations not started by 17:30 are cancelled and rebooked. The trauma rooms keep going.
  const cutoff = dayOf(t) * DAY + 17.5 * 60;
  if (t >= cutoff) {
    const late = s.cases.filter((c) => c.start === null && c.room < 33);
    if (late.length) {
      s.cases = s.cases.filter((c) => !(c.start === null && c.room < 33));
      s.day = { ...s.day, cancelled: s.day.cancelled + late.length };
    }
  }
  const byRoom: Case[][] = Array.from({ length: ROOMS }, () => []);
  s.cases.forEach((c) => byRoom[c.room].push(c));
  const updated = new Map<number, Case>();
  const holds = byRoom
    .map((list) => list.find((c) => c.end !== null && c.out === null))
    .filter((c): c is Case => !!c)
    .sort((a, b) => (a.end ?? 0) - (b.end ?? 0));
  for (const c of holds) {
    if (s.pacu.length >= pacuBays(s)) break;
    updated.set(c.id, { ...c, out: t });
    s.pacu.push({ id: c.id, room: c.room, in: t, done: t + 55 + rand() * 65, inpt: c.inpt, svc: c.svc, lvl: c.lvl, asked: false });
  }
  for (const list of byRoom) {
    for (let i = 0; i < list.length; i++) {
      const c = updated.get(list[i].id) ?? list[i];
      if (c.out !== null) continue;
      if (c.start === null) {
        const prev = i > 0 ? (updated.get(list[i - 1].id) ?? list[i - 1]) : null;
        const free = prev === null || (prev.out !== null && t >= prev.out + 30);
        if (free && t >= c.ss + c.delay) updated.set(c.id, { ...c, start: Math.max(c.ss + c.delay, prev?.out != null ? prev.out + 30 : 0, t - 1) });
        break;
      }
      if (c.end === null) {
        if (t >= c.start + c.dur) {
          const end = c.start + c.dur;
          if (s.pacu.length < pacuBays(s)) {
            updated.set(c.id, { ...c, end, out: t });
            s.pacu.push({ id: c.id, room: c.room, in: t, done: t + 55 + rand() * 65, inpt: c.inpt, svc: c.svc, lvl: c.lvl, asked: false });
          } else updated.set(c.id, { ...c, end });
        }
        break;
      }
      break;
    }
  }
  if (updated.size) s.cases = s.cases.map((c) => updated.get(c.id) ?? c);
}

function transfers(s: Hospital, rand: Rand) {
  const t = s.t;
  const peak = s.forecast.peak;
  let log = s.xferLog;
  const keep: Transfer[] = [];
  for (const x of s.xfers) {
    if (x.st === "pending" && t >= x.decide) {
      const icuFull = x.lvl === "icu" ? levelOccupancy(s, "icu") : 0;
      const pBed = clamp((peak - 96) / 9, 0, 0.75) + clamp((icuFull - 0.95) * 6, 0, 0.4);
      const roll = rand();
      const out: 0 | 1 | 2 = roll < 0.07 ? 2 : roll < 0.07 + pBed ? 1 : 0;
      if (log === s.xferLog) log = log.filter((e) => e.t >= t - DAY);
      log.push({ t, type: x.type, out });
      if (out === 0) {
        const from = REFERRERS[x.from];
        const km = Math.hypot(from.x - HOME.x, from.y - HOME.y) * KM_PER_UNIT;
        const depart = t + 20 + rand() * 40;
        keep.push({ ...x, st: "accepted", depart, eta: depart + 10 + km / 0.9 });
      }
      continue;
    }
    if (x.st === "accepted" && t >= x.depart) {
      keep.push({ ...x, st: "enroute" });
      continue;
    }
    if (x.st === "enroute" && t >= x.eta) {
      s.reqs.push({ id: s.nextId++, kind: "transfer", svc: x.svc, lvl: x.lvl, since: x.eta, ref: x.id, src: "transfer" });
      continue;
    }
    keep.push(x);
  }
  s.xfers = keep;
  s.xferLog = log;
}

function stepDowns(s: Hospital, rand: Rand) {
  const t = s.t;
  for (let i = 0; i < s.beds.length; i++) {
    const b = s.beds[i];
    const p = b.p;
    if (!p || p.stepAt === null || p.stepAsked || t < p.stepAt) continue;
    const lvl: Level = rand() < (p.svc === "card" ? 0.3 : 0.12) ? "sdu" : "ward";
    s.beds[i] = { ...b, p: { ...p, stepAsked: true } };
    s.reqs.push({ id: s.nextId++, kind: "step", svc: p.svc, lvl, since: t, ref: i, src: p.src });
  }
}

function destination(p: Patient, roll: number): Dest {
  const old = p.svc === "med" || p.svc === "card";
  const w = p.lvl === "icu" ? [0.42, 0.18, 0.2, 0.14, 0.06] : old ? [0.6, 0.18, 0.14, 0.05, 0.03] : [0.76, 0.12, 0.06, 0.04, 0.02];
  let r = roll;
  const keys: Dest[] = ["home", "care", "snf", "rehab", "other"];
  for (let i = 0; i < w.length; i++) {
    r -= w[i];
    if (r <= 0) return keys[i];
  }
  return "home";
}

function discharges(s: Hospital) {
  const t = s.t;
  let day = s.day;
  let flow = s.flow;
  let ews = s.ews;
  for (let i = 0; i < s.beds.length; i++) {
    const b = s.beds[i];
    const p = b.p;
    if (!p || p.stage === 0 || p.dcDay !== day.index) continue;
    if (p.stage === 1 && t >= p.order) s.beds[i] = { ...b, p: { ...p, stage: 2 } };
    else if (p.stage === 2 && t >= p.ready) s.beds[i] = { ...b, p: { ...p, stage: 3 } };
    else if (p.stage === 3 && t >= p.leave) {
      s.beds[i] = { ...b, s: "dirty", since: t, p: null, dirtyAt: t, cleanEnd: null };
      day = { ...day, left: day.left + 1, noon: day.noon + (minuteOfDay(t) < 12 * 60 ? 1 : 0) };
      if (flow === s.flow) flow = flow.filter((f) => f.t >= t - DAY);
      flow.push({ id: p.id, src: p.src, svc: p.svc, lvl: p.lvl, dest: destination(p, ((p.id * 2654435761) % 1000) / 1000), bed: bedLabel(i), adm: p.adm, t });
      if (ews.some((e) => e.bed === i)) ews = ews.filter((e) => e.bed !== i);
    }
  }
  s.day = day;
  s.flow = flow;
  s.ews = ews;
}

function cleaning(s: Hospital, rand: Rand) {
  const t = s.t;
  const mod = minuteOfDay(t);
  const crews = (mod >= 7 * 60 && mod < 23 * 60 ? 15 : 7) + (s.surge.active ? EVS_SURGE : 0);
  let busy = 0;
  let turn = s.turn;
  const waiting: number[] = [];
  for (let i = 0; i < s.beds.length; i++) {
    const b = s.beds[i];
    if (b.s !== "dirty") continue;
    if (b.cleanEnd !== null && t >= b.cleanEnd) {
      const closeAfter = b.surge && !s.surge.active;
      s.beds[i] = closeAfter ? { ...b, s: "blocked", block: "surge", since: t, cleanEnd: null } : { ...b, s: "clean", since: t, cleanEnd: null };
      const g = UNITS[b.u].group;
      if (turn === s.turn) turn = turn.slice();
      turn[g] = pushSample(turn[g], Math.round(t - b.dirtyAt), 30);
      continue;
    }
    if (b.cleanEnd !== null) busy += 1;
    else waiting.push(i);
  }
  s.turn = turn;
  if (busy >= crews || waiting.length === 0) return;
  const wanted = new Set(s.reqs.map((r) => `${r.svc}|${r.lvl}`));
  waiting.sort((a, b) => {
    const ua = UNITS[s.beds[a].u];
    const ub = UNITS[s.beds[b].u];
    const pa = wanted.has(`${ua.svc}|${ua.lvl}`) ? 0 : 1;
    const pb = wanted.has(`${ub.svc}|${ub.lvl}`) ? 0 : 1;
    return pa - pb || s.beds[a].dirtyAt - s.beds[b].dirtyAt;
  });
  for (const i of waiting.slice(0, crews - busy)) {
    const b = s.beds[i];
    const lvl = UNITS[b.u].lvl;
    const mins = lvl === "icu" ? 55 + rand() * 30 : lvl === "sdu" ? 42 + rand() * 22 : 34 + rand() * 22;
    s.beds[i] = { ...b, cleanEnd: t + mins + 4 };
  }
}

const KIND_RANK: Record<ReqKind, number> = { pacu: 1, ed: 2, step: 3, transfer: 2, direct: 4 };
const ADULT = new Set<Service>(["med", "surg", "card", "onc"]);

function place(s: Hospital, rand: Rand) {
  const t = s.t;
  if (!s.reqs.length) return;
  const free = new Map<string, number[]>();
  for (let i = 0; i < s.beds.length; i++) {
    const b = s.beds[i];
    if (b.s !== "clean") continue;
    const u = UNITS[b.u];
    const key = `${u.svc}|${u.lvl}`;
    const list = free.get(key);
    if (list) list.push(i);
    else free.set(key, [i]);
  }
  if (!free.size) return;
  // Critical care first, then whoever has waited longest. Recovery holds queue behind older ED boarders.
  const order = s.reqs.slice().sort((a, b) => (a.lvl === "icu" ? 0 : 1) - (b.lvl === "icu" ? 0 : 1) || a.since - b.since || KIND_RANK[a.kind] - KIND_RANK[b.kind]);
  const done = new Set<number>();
  for (const r of order) {
    let bed: number | undefined;
    const exact = free.get(`${r.svc}|${r.lvl}`);
    if (exact?.length) bed = exact.splice(Math.floor(rand() * exact.length), 1)[0];
    else if (ADULT.has(r.svc) && (t - r.since >= 60 || s.surge.active)) {
      // Outlier placement: any adult unit of the same level, and step-down patients onto a ward after 90 minutes.
      const levels: Level[] = r.lvl === "sdu" && t - r.since >= 90 ? ["sdu", "ward"] : [r.lvl];
      search: for (const lvl of levels)
        for (const svc of ["med", "surg", "card", "onc"] as Service[]) {
          const list = free.get(`${svc}|${lvl}`);
          if (list?.length) {
            bed = list.splice(Math.floor(rand() * list.length), 1)[0];
            break search;
          }
        }
    }
    if (bed === undefined) continue;
    done.add(r.id);
    admit(s, rand, r, bed);
  }
  if (done.size) s.reqs = s.reqs.filter((r) => !done.has(r.id));
}

function admit(s: Hospital, rand: Rand, r: Req, bed: number) {
  const t = s.t;
  const b = s.beds[bed];
  let p: Patient;
  if (r.kind === "step") {
    const from = s.beds[r.ref];
    const old = from.p;
    s.beds[r.ref] = { ...from, s: "dirty", since: t, p: null, dirtyAt: t, cleanEnd: null };
    if (s.ews.some((e) => e.bed === r.ref)) s.ews = s.ews.filter((e) => e.bed !== r.ref);
    const los = wardLos(rand, r.svc);
    p = old
      ? { ...old, stepAt: null, stepAsked: false, dcDay: Math.max(dayOf(t) + 1, dayOf(t + los)), stage: 0 }
      : newPatient(s, rand, r.src, r.svc, r.lvl);
  } else {
    p = newPatient(s, rand, r.src, r.svc, r.lvl);
    if (r.kind === "ed") {
      const v = s.ed.find((x) => x.id === r.ref);
      if (v) {
        const g = 3;
        s.edLos = s.edLos.slice();
        s.edLos[g] = pushSample(s.edLos[g], Math.round(((t - v.at) / 60) * 10) / 10, 40);
        s.ed = s.ed.filter((x) => x.id !== r.ref);
        p = { ...p, adm: v.board };
      }
    } else if (r.kind === "pacu") s.pacu = s.pacu.filter((x) => x.id !== r.ref);
  }
  s.beds[bed] = { ...b, s: "occ", since: t, p };
}

function warnings(s: Hospital, rand: Rand, dt: number) {
  const t = s.t;
  let ews = s.ews;
  if (ews.some((e) => e.end <= t)) ews = ews.filter((e) => e.end > t);
  const has = new Set(ews.map((e) => `${e.bed}|${e.kind}`));
  for (let i = 0; i < s.beds.length; i++) {
    const b = s.beds[i];
    if (b.s !== "occ") continue;
    const lvl = UNITS[b.u].lvl;
    const det = (lvl === "icu" ? 0.007 : lvl === "sdu" ? 0.0045 : 0.003) / 60;
    const sep = (lvl === "icu" ? 0.0018 : 0.0011) / 60;
    const r = rand();
    if (r < det * dt && !has.has(`${i}|det`)) {
      if (ews === s.ews) ews = ews.slice();
      ews.push({ id: s.nextId++, bed: i, kind: "det", end: t + 90 + rand() * 210 });
    } else if (r > 1 - sep * dt && !has.has(`${i}|sep`)) {
      if (ews === s.ews) ews = ews.slice();
      ews.push({ id: s.nextId++, bed: i, kind: "sep", end: t + 180 + rand() * 240 });
    }
  }
  s.ews = ews;
}

function sitesStep(s: Hospital, rand: Rand, dt: number): SiteState[] {
  const mod = minuteOfDay(s.t);
  const diurnal = 0.025 * Math.sin(((mod - 9 * 60) / DAY) * 2 * Math.PI);
  const e = s.scenario ? s.t - s.scenario.start : -1;
  const boost = e >= 0 ? 0.07 * ramp(e, 0, 240) - 0.04 * ramp(e, 420, 720) : 0;
  return s.sites.map((st, i) => {
    const target = SITES[i].base + s.load.ward + diurnal + boost + st.wobble;
    const occ = clamp(st.occ + (target - st.occ) * 0.012 * dt + 0.0018 * Math.sqrt(dt) * normal(rand), 0.6, 1.02);
    const wobble = clamp(st.wobble * 0.999 + 0.0006 * normal(rand) * Math.sqrt(dt), -0.04, 0.04);
    return { occ, wobble };
  });
}

/* Derived values */

function occupiedCount(s: Hospital): number {
  let n = 0;
  for (const b of s.beds) if (b.s === "occ") n += 1;
  return n;
}

export function staffedCount(s: Hospital): number {
  let n = 0;
  for (const b of s.beds) if (b.s !== "blocked") n += 1;
  return n;
}

function occupancy(s: Hospital): number {
  return (occupiedCount(s) / Math.max(1, staffedCount(s))) * 100;
}

function levelOccupancy(s: Hospital, lvl: Level): number {
  let occ = 0;
  let staffed = 0;
  for (const b of s.beds) {
    if (UNITS[b.u].lvl !== lvl || UNITS[b.u].svc === "wc" || b.s === "blocked") continue;
    staffed += 1;
    if (b.s === "occ") occ += 1;
  }
  return occ / Math.max(1, staffed);
}

function groupStaffed(s: Hospital): number[] {
  const out = GROUPS.map(() => 0);
  for (const b of s.beds) if (b.s !== "blocked") out[UNITS[b.u].group] += 1;
  return out;
}

function groupCensus(s: Hospital): number[] {
  const out = GROUPS.map(() => 0);
  for (const b of s.beds) if (b.s === "occ") out[UNITS[b.u].group] += 1;
  return out;
}

export interface UnitStat {
  occ: number;
  staffed: number;
  occupied: number;
  dirty: number;
  clean: number;
  blocked: number;
}

export function unitStats(s: Hospital): UnitStat[] {
  const out = UNITS.map(() => ({ occ: 0, staffed: 0, occupied: 0, dirty: 0, clean: 0, blocked: 0 }));
  for (const b of s.beds) {
    const st = out[b.u];
    if (b.s === "blocked") st.blocked += 1;
    else {
      st.staffed += 1;
      if (b.s === "occ") st.occupied += 1;
      else if (b.s === "dirty") st.dirty += 1;
      else st.clean += 1;
    }
  }
  for (const st of out) st.occ = (st.occupied / Math.max(1, st.staffed)) * 100;
  return out;
}

export function edCounts(s: Hospital) {
  let wait = 0;
  let treat = 0;
  let board = 0;
  for (const v of s.ed) {
    if (v.st === "wait") wait += 1;
    else if (v.st === "treat") treat += 1;
    else board += 1;
  }
  return { wait, treat, board };
}

export function pacuHolds(s: Hospital): number {
  return s.pacu.filter((b) => b.asked).length;
}

/** Rooms with a finished case whose patient cannot leave for recovery. */
export function roomHolds(s: Hospital): number {
  return s.cases.filter((c) => c.end !== null && c.out === null).length;
}

/** Longest wait for an inpatient bed, in minutes, across ED boarders and recovery holds. */
export function longestWait(s: Hospital): { minutes: number; kind: ReqKind | null; svc: Service | null } {
  let best = { minutes: 0, kind: null as ReqKind | null, svc: null as Service | null };
  for (const r of s.reqs) {
    if (r.kind !== "ed" && r.kind !== "pacu") continue;
    const m = s.t - r.since;
    if (m > best.minutes) best = { minutes: m, kind: r.kind, svc: r.svc };
  }
  return best;
}

/** Census as a bed manager counts it: patients in beds plus admitted patients still waiting for one. */
function censusOf(s: Hospital): number {
  const waiting = s.reqs.filter((r) => r.kind !== "step").length;
  const coming = s.xfers.filter((x) => x.st !== "pending").length;
  return occupiedCount(s) + waiting + coming;
}

export function funnel(s: Hospital): [number, number, number, number] {
  let ordered = 0;
  let ready = 0;
  for (const b of s.beds) {
    const p = b.p;
    if (!p || p.dcDay !== s.day.index) continue;
    if (p.stage >= 2) ordered += 1;
    if (p.stage >= 3) ready += 1;
  }
  const left = s.day.left;
  return [s.day.exp, ordered + left, ready + left, left];
}

export function campusKpis(s: Hospital): Kpis {
  const ed = edCounts(s);
  const amb = s.amb.filter((a) => a.eta - s.t <= 30).length;
  const dirty = s.beds.filter((b) => b.s === "dirty").length;
  const pending = s.xfers.filter((x) => x.st === "pending").length;
  return [occupancy(s), ed.wait, ed.board, amb, s.day.exp, (s.day.noon / Math.max(1, s.day.exp)) * 100, dirty, pending];
}

const LEAVE_CUM = LEAVE_HOURS.reduce<number[]>((acc, v) => [...acc, (acc[acc.length - 1] ?? 0) + v], []);

export interface SiteKpis {
  occ: number;
  wait: number;
  board: number;
  amb: number;
  exp: number;
  noon: number;
  dirty: number;
  xfer: number;
  beds: number;
  occupied: number;
}

/** Headline numbers for the other hospitals, derived from their occupancy and the time of day. */
export function siteKpis(s: Hospital): SiteKpis[] {
  const mod = minuteOfDay(s.t);
  const hour = Math.floor(mod / 60);
  const edLoad = ED_HOURS[hour];
  const leftShare = LEAVE_CUM[Math.max(0, hour - 1)] ?? 0;
  const noonShare = mod < 12 * 60 ? leftShare : LEAVE_CUM[11];
  return SITES.map((site, i) => {
    const occ = s.sites[i].occ;
    const press = clamp((occ - 0.86) / 0.1, 0, 1.6);
    const exp = Math.round((site.beds * occ) / 5.2);
    return {
      occ: occ * 100,
      wait: Math.round((site.beds / 60) * edLoad * (1 + 2.2 * press)),
      board: Math.round(Math.max(0, occ - 0.9) * site.beds * 0.22),
      amb: Math.round((site.beds / 150) * edLoad * (1 + s.sites[i].wobble * 10)),
      exp,
      noon: exp ? (Math.round(exp * noonShare * 0.9) / exp) * 100 : 0,
      dirty: Math.round(site.beds * (0.012 + 0.03 * edLoad * Math.max(0, press - 0.3))),
      xfer: Math.round(press * 1.5),
      beds: site.beds,
      occupied: Math.round(site.beds * Math.min(1, occ)),
    };
  });
}

export function systemKpis(s: Hospital, campus = campusKpis(s)): Kpis {
  const sites = siteKpis(s);
  const staffed = staffedCount(s);
  const occupied = occupiedCount(s);
  const beds = staffed + sites.reduce((a, x) => a + x.beds, 0);
  const occ = occupied + sites.reduce((a, x) => a + x.occupied, 0);
  const exp = campus[4] + sites.reduce((a, x) => a + x.exp, 0);
  const noonCount = s.day.noon + sites.reduce((a, x) => a + (x.noon / 100) * x.exp, 0);
  return [
    (occ / beds) * 100,
    campus[1] + sites.reduce((a, x) => a + x.wait, 0),
    campus[2] + sites.reduce((a, x) => a + x.board, 0),
    campus[3] + sites.reduce((a, x) => a + x.amb, 0),
    exp,
    (noonCount / Math.max(1, exp)) * 100,
    campus[6] + sites.reduce((a, x) => a + x.dirty, 0),
    campus[7] + sites.reduce((a, x) => a + x.xfer, 0),
  ];
}

/** Nurse staffing by unit group: patients per nurse against the group's target. */
export function staffing(s: Hospital) {
  const census = groupCensus(s);
  return GROUPS.map((g, i) => {
    const nurses = s.nurses[i] + s.floats[i];
    return { label: g.label, target: g.target, census: census[i], nurses, ratio: census[i] / Math.max(1, nurses) };
  });
}

export function ewsByGroup(s: Hospital): [number, number][] {
  const out: [number, number][] = GROUPS.map(() => [0, 0]);
  for (const e of s.ews) out[UNITS[unitOfBed(e.bed)].group][e.kind === "det" ? 0 : 1] += 1;
  return out;
}

export function transferStats(s: Hospital): [number, number, number][] {
  const out: [number, number, number][] = TRANSFER_TYPES.map(() => [0, 0, 0]);
  for (const e of s.xferLog) if (e.t >= s.t - DAY) out[e.type][e.out] += 1;
  return out;
}

export function orUtilization(s: Hospital): number {
  const t = s.t;
  const day0 = dayOf(t) * DAY;
  const from = day0 + 7.5 * 60;
  if (t <= from) return 0;
  const rooms = new Set(s.cases.map((c) => c.room)).size || 1;
  const window = Math.min(t, day0 + 17.5 * 60) - from;
  if (window <= 0) return 0;
  let used = 0;
  for (const c of s.cases) {
    if (c.start === null) continue;
    const a = Math.max(from, c.start);
    const b = Math.min(t, c.end ?? t, day0 + 17.5 * 60);
    if (b > a) used += b - a;
  }
  return clamp((used / (rooms * window)) * 100, 0, 100);
}

export interface Incoming {
  id: number;
  kind: "amb" | "xfer";
  label: string;
  detail: string;
  from: number;
  eta: number;
  x: number;
  y: number;
  esi: number;
}

/** Ambulances on the way and accepted transfers, soonest first. */
export function incoming(s: Hospital): Incoming[] {
  const t = s.t;
  const list: Incoming[] = s.amb.map((a) => {
    const f = clamp((t - a.disp) / Math.max(1, a.eta - a.disp), 0, 1);
    return { id: a.id, kind: "amb", label: a.call, detail: `ESI ${a.esi}`, from: a.disp, eta: a.eta, x: a.x + (HOME.x - a.x) * f, y: a.y + (HOME.y - a.y) * f, esi: a.esi };
  });
  for (const x of s.xfers) {
    if (x.st === "pending") continue;
    const from = REFERRERS[x.from];
    const f = x.st === "enroute" ? clamp((t - x.depart) / Math.max(1, x.eta - x.depart), 0, 1) : 0;
    list.push({
      id: x.id,
      kind: "xfer",
      label: `Transfer from ${from.name}`,
      detail: `${TRANSFER_TYPES[x.type]}, ${LEVEL_LABEL[x.lvl]}`,
      from: x.st === "enroute" ? x.depart : x.req,
      eta: x.eta,
      x: from.x + (HOME.x - from.x) * f,
      y: from.y + (HOME.y - from.y) * f,
      esi: 0,
    });
  }
  return list.sort((a, b) => a.eta - b.eta);
}

/* Patient flow over the last 24 hours */

export interface Journey {
  src: Source;
  svc: Service;
  lvl: Level;
  dest: Dest | "in";
  bed: string;
  adm: number;
  left: number | null;
}

export function journeys(s: Hospital): Journey[] {
  const t = s.t;
  const out: Journey[] = s.flow.filter((f) => f.t >= t - DAY).map((f) => ({ src: f.src, svc: f.svc, lvl: f.lvl, dest: f.dest, bed: f.bed, adm: f.adm, left: f.t }));
  s.beds.forEach((b, i) => {
    const p = b.p;
    if (p && p.adm >= t - DAY) out.push({ src: p.src, svc: p.svc, lvl: p.lvl, dest: "in", bed: bedLabel(i), adm: p.adm, left: null });
  });
  return out;
}

/* Forecast */

/** Admissions a minute from patients not yet in the hospital's systems: new ED arrivals, referrals and direct admits. */
function newDemandPerMinute(at: number, trend: number, today: boolean, accept: number, load: Load): number {
  const hour = Math.floor(minuteOfDay(at) / 60);
  // The forecast knows the season: more ED visits, and more of them admitted.
  const ed = (ED_PER_DAY / DAY) * ED_HOURS[hour] * ED_DOW[weekday(at)] * load.ed * (0.3 + load.admit) * trend;
  const direct = (DIRECT_PER_DAY / DAY) * DIRECT_HOURS[hour];
  const xfer = (XFER_PER_DAY / DAY) * XFER_HOURS[hour] * accept * trend;
  // Tomorrow's operating list is not built yet, so later days use a typical list.
  const or = today ? 0 : isWeekend(at) ? 0.004 : hour >= 10 && hour < 20 ? 52 / 600 : 0;
  return ed + direct + xfer + or;
}

/** Share of today's unwritten discharges the forecast expects to slip to tomorrow, from how far orders lag a normal day. */
function slippage(s: Hospital): number {
  if (s.day.exp === 0) return 0;
  const [exp, ordered] = funnel(s);
  const usual = phi((minuteOfDay(s.t) - ORDER_MEAN) / ORDER_SD);
  return clamp((usual - ordered / exp) * 0.25, 0, 0.15);
}

/** Inverse of `phi`, accurate to about 0.01, for shares between 0.01 and 0.99. */
function phiInv(p: number): number {
  const q = clamp(p, 0.01, 0.99);
  const tt = Math.sqrt(-2 * Math.log(q < 0.5 ? q : 1 - q));
  const z = tt - (2.515517 + 0.802853 * tt + 0.010328 * tt * tt) / (1 + 1.432788 * tt + 0.189269 * tt * tt + 0.001308 * tt * tt * tt);
  return q < 0.5 ? -z : z;
}

/** Minutes today's discharge orders are running behind a normal day, judged from how many are written so far. */
function runningLate(s: Hospital): number {
  if (s.day.exp === 0) return 0;
  const [exp, ordered] = funnel(s);
  const now = minuteOfDay(s.t);
  const usual = phi((now - ORDER_MEAN) / ORDER_SD);
  const actual = ordered / exp;
  if (usual < 0.08 || actual >= usual) return 0;
  return clamp(now - ORDER_MEAN - ORDER_SD * phiInv(Math.max(0.01, actual)), 0, 180);
}

/** ED arrivals over the last two hours against a normal day, so the forecast follows a surge as it builds. */
function edTrend(s: Hospital): number {
  const now = s.recent[s.recent.length - 1];
  const then = s.recent.find((x) => x.t >= s.t - 120);
  if (!now || !then || now.t - then.t < 60) return 1;
  let expected = 0;
  for (let m = then.t; m < now.t; m += 5) expected += (ED_PER_DAY / DAY) * ED_HOURS[Math.floor(minuteOfDay(m) / 60)] * ED_DOW[weekday(m)] * s.load.ed * 5;
  return clamp((now.arr - then.arr + 4) / (expected + 4), 0.8, 1.6);
}

/** Predicted census for the next 72 hours against staffed beds, with an 80% band. Re-run every 15 minutes. */
function forecastOf(s: Hospital): Forecast {
  const t = s.t;
  const staffed = staffedCount(s);
  const start = censusOf(s);
  const d = dayOf(t);
  const endOfDay = (d + 1) * DAY;
  const trend = edTrend(s);
  // The forecast is not told the day is running late. It works it out from orders not yet written.
  // It does know the surge plan moves tomorrow's discharges to the morning.
  const late = runningLate(s);
  const early = s.surge.active ? -120 : 0;
  const bias = scenarioDrivers(s).admit;
  const slots = Math.ceil((DAY * 3) / 30) + 2;
  const adds = new Array(slots).fill(0);
  const leaves = new Array(slots).fill(0);
  const at = (minutes: number, list: number[], n = 1) => {
    const k = Math.max(1, Math.ceil(minutes / 30));
    if (k < slots) list[k] += n;
  };
  const spread = (from: number, to: number, list: number[], n = 1) => {
    const a = Math.max(1, Math.ceil(from / 30));
    const b = Math.max(a, Math.ceil(to / 30));
    for (let k = a; k <= b && k < slots; k++) list[k] += n / (b - a + 1);
  };

  // Known admissions: ED patients still being seen, today's inpatient operations, referrals being reviewed.
  for (const v of s.ed) if (v.st === "treat") at(v.done - t, adds, Math.min(0.95, ADMIT_P[v.esi - 1] + bias));
  for (const c of s.cases) {
    if (!c.inpt || c.out !== null) continue;
    const end = c.end ?? (c.start ?? Math.max(t, c.ss + c.delay)) + c.dur;
    at(end + 90 - t, adds);
  }
  for (const b of s.pacu) if (b.inpt && !b.asked) at(b.done - t, adds);
  const decided = s.xferLog.filter((e) => e.t >= t - DAY);
  const accept = decided.length >= 6 ? decided.filter((e) => e.out === 0).length / decided.length : 0.8;
  for (const x of s.xfers) if (x.st === "pending") at(x.decide + 90 - t, adds, accept);

  // Known discharges: ready patients within the hour, ordered ones over the next few hours,
  // the rest across the usual discharge hours, shifted by how late the day is running.
  // When orders lag a normal day, the forecast expects some of them to slip to tomorrow.
  const slipShare = slippage(s);
  const shifted = minuteOfDay(t) - late;
  const hour = clamp(Math.floor(shifted / 60), -1, 23);
  const restShare = 1 - (hour >= 0 ? LEAVE_CUM[hour] : 0) + 1e-6;
  for (const b of s.beds) {
    const p = b.p;
    if (!p || p.dcDay !== d || p.stage === 0) continue;
    if (p.stage === 3) spread(0, 60, leaves);
    else if (p.stage === 2) spread(30, 210, leaves);
    else
      for (let h = Math.max(0, hour + 1); h < 24; h++) {
        const from = d * DAY + h * 60 + late - t;
        spread(from, from + 59, leaves, ((1 - slipShare) * LEAVE_HOURS[h]) / restShare);
      }
  }

  const pts: ForecastPoint[] = [];
  let census = start;
  let variance = 0;
  for (let k = 0; k < slots - 2; k++) {
    const when = t + k * 30;
    if (k > 0) {
      const today = when < endOfDay;
      const add = adds[k] + newDemandPerMinute(when, 1 + (trend - 1) * clamp(1 - k / 16, 0, 1), today, accept, s.load) * 30;
      let leave = leaves[k];
      if (!today) {
        const h = Math.floor((minuteOfDay(when) - early + DAY) / 60) % 24;
        const perDay = (census / 6.1) * (isWeekend(when) ? 0.7 : weekday(when) === 1 ? 1.25 : 1.05);
        leave += perDay * LEAVE_HOURS[h] * 0.5;
      }
      census = census + add - leave;
      variance += add + leave * 0.5 + 0.6;
    }
    const sd = Math.sqrt(variance) * 1.1 + 0.002 * census * Math.sqrt(k / 48);
    pts.push({ t: when, mean: census, lo: census - 1.28 * sd, hi: census + 1.28 * sd, staffed });
  }
  let peak = 0;
  let peakAt = t;
  for (const p of pts) {
    if (p.t > t + PEAK_WINDOW) break;
    const pct = (p.mean / staffed) * 100;
    if (pct > peak) {
      peak = pct;
      peakAt = p.t;
    }
  }
  return { t, pts, peak, peakAt };
}

/* Alerts */

function withEvent(s: Hospital, status: Status, title: string, detail: string, unit: number | null): Hospital {
  const ev: Event = { id: s.nextId, t: s.t, status, title, detail, unit };
  return { ...s, nextId: s.nextId + 1, events: [ev, ...s.events].slice(0, 30) };
}

function forecastStatus(peak: number): Status {
  return peak > 100 ? "critical" : peak > 95 ? "watch" : "normal";
}

function watchAlerts(s: Hospital): Hospital {
  let next = s;
  const f = s.flags;
  const flags: Flags = { ...f, sep: f.sep.slice(), staff: f.staff.slice() };
  const at = dayOf(s.forecast.peakAt) === dayOf(s.t) ? clockOf(s.forecast.peakAt) : dayClock(s.forecast.peakAt);

  // One point of hysteresis so a forecast sitting on a threshold does not flap.
  const peak = s.forecast.peak;
  const fc: Status = f.fc === "critical" && peak > 99 ? "critical" : f.fc !== "normal" && peak > 94 && peak <= 100 ? "watch" : forecastStatus(peak);
  if (fc !== f.fc) {
    if (fc === "critical") next = withEvent(next, "critical", `Forecast ${s.forecast.peak.toFixed(0)}% at ${at}`, "Above staffed beds. Surge plan recommended", null);
    else if (fc === "watch") next = withEvent(next, "watch", `Forecast ${s.forecast.peak.toFixed(0)}% at ${at}`, "Occupancy expected above 95% in the next 12 h", null);
    else next = withEvent(next, "normal", "Forecast back under 95%", `Peak ${s.forecast.peak.toFixed(0)}% in the next 12 h`, null);
    flags.fc = fc;
  }

  const ed = edCounts(s);
  const board: Status = ed.board > 15 ? "watch" : "normal";
  if (board !== f.board) {
    next = withEvent(next, board, board === "watch" ? `${ed.board} ED boarders` : "ED boarders back to 15 or fewer", board === "watch" ? "Admitted patients waiting in the ED for a bed" : `${ed.board} waiting for a bed now`, null);
    flags.board = board;
  }

  const lw = longestWait(s);
  const wait6 = lw.minutes > 360;
  if (wait6 !== f.wait6) {
    const unit = lw.svc ? UNITS.findIndex((u) => u.svc === lw.svc && u.lvl === "ward") : -1;
    next = wait6
      ? withEvent(next, "critical", "Patient waiting more than 6 h for a bed", `${lw.kind === "pacu" ? "Recovery hold" : "ED boarder"} for ${lw.svc ? SERVICE_LABEL[lw.svc] : "a bed"}`, unit >= 0 ? unit : null)
      : withEvent(next, "normal", "No patient waiting more than 6 h", "Longest bed wait under 6 h", null);
    flags.wait6 = wait6;
  }

  const holds = roomHolds(s);
  const pacu = holds >= 2;
  if (pacu !== f.pacu) {
    next = withEvent(next, pacu ? "watch" : "normal", pacu ? "OR cases held for recovery beds" : "Recovery holds cleared", pacu ? `${holds} rooms cannot send their patient to recovery` : "Operating rooms flowing again", null);
    flags.pacu = pacu;
  }

  const dirty = s.beds.filter((b) => b.s === "dirty").length;
  const dirtyHigh = f.dirty ? dirty > 30 : dirty > 40;
  if (dirtyHigh !== f.dirty) {
    next = withEvent(next, dirtyHigh ? "watch" : "normal", dirtyHigh ? `${dirty} beds waiting for cleaning` : "Cleaning backlog cleared", dirtyHigh ? "Environmental services behind" : `${dirty} beds waiting now`, null);
    flags.dirty = dirtyHigh;
  }

  const ews = ewsByGroup(s);
  GROUPS.forEach((g, i) => {
    const on = f.sep[i] ? ews[i][1] >= 3 : ews[i][1] >= 4;
    if (on !== f.sep[i]) {
      if (on) {
        const bed = s.ews.find((e) => e.kind === "sep" && UNITS[unitOfBed(e.bed)].group === i)?.bed;
        next = withEvent(next, "watch", `${ews[i][1]} sepsis alerts in ${g.label}`, "Rapid response team notified", bed !== undefined ? unitOfBed(bed) : null);
      }
      flags.sep[i] = on;
    }
  });

  const staff = staffing(s);
  staff.forEach((g, i) => {
    const over = f.staff[i] ? g.ratio > g.target * 1.08 : g.ratio > g.target * 1.15;
    if (over !== f.staff[i]) {
      if (over) next = withEvent(next, "watch", `${g.label} short of nurses`, `${g.ratio.toFixed(1)} patients per nurse, target ${g.target}`, null);
      flags.staff[i] = over;
    }
  });

  return { ...next, flags };
}

/* History */

function record(s: Hospital, prev: Hospital): Hospital {
  const k = campusKpis(s);
  const sk = systemKpis(s, k);
  const treat = edCounts(s).treat;
  const sample: Sample = { t: s.t, k, sk, treat, arr: s.arrivals };
  const recent = s.recent.length >= 240 ? s.recent.slice(-239) : s.recent.slice();
  recent.push(sample);
  let five = s.five;
  if (Math.floor(s.t / 5) !== Math.floor(prev.t / 5)) {
    const units = unitStats(s).map((u) => Math.round(u.occ * 10) / 10);
    const sites = [k[0], ...s.sites.map((x) => x.occ * 100)];
    five = five.length >= 300 ? five.slice(-299) : five.slice();
    five.push({ ...sample, units, sites, census: censusOf(s), staffed: staffedCount(s) });
  }
  return { ...s, recent, five };
}

/* Formatting */

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function clockOf(t: number): string {
  const m = Math.floor(minuteOfDay(t));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function dayClock(t: number): string {
  return `${DAY_NAMES[weekday(t)]} ${clockOf(t)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Thu, Jan 1, 2026", the hospital's calendar date at `t`. */
export function dateOf(t: number, base: number): string {
  const d = new Date(base + Math.round(t) * 60000);
  return `${DAY_NAMES[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "Jan 3, 2026", from a YYYY-MM-DD date. */
export function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "2026-12-21 14:30", for FusionTime. */
export function stamp(t: number, base: number): string {
  const d = new Date(base + Math.round(t) * 60000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/** "12/21/2026 14:30:00", for the Gantt charts. */
export function ganttStamp(t: number, base: number): string {
  const d = new Date(base + Math.round(t) * 60000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00`;
}

export function durationText(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  return h ? `${h} h ${String(m % 60).padStart(2, "0")} min` : `${m} min`;
}

export function bedsOfUnit(s: Hospital, u: number): Bed[] {
  const def = UNITS[u];
  return s.beds.slice(def.first, def.first + def.beds);
}

;
