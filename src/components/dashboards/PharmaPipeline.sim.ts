import { ODDS_EARLIER, ODDS_RECENT, PHASE_YEARS, TYPICAL } from "@/components/dashboards/PharmaPipeline.real";

/**
 * The Pharma R&D Pipeline dashboard's model: the plan year 2027 of a fictional company, day by day, and the ten years
 * of approvals that follow from it. The company, its candidates and all money are made up. Their odds, phase lengths and
 * future trial sizes are the published averages in PharmaPipeline.real.ts.
 *
 * Everything here is pure. A day is counted from January 1, 2027; a year is a fraction counted from the same moment.
 */

export const COMPANY = "Aldermoor Therapeutics";
/** Approvals the company wants by the end of its ten-year plan. */
export const GOAL = 4;
export const FIRST_YEAR = 2027;
export const YEARS = 10;
export const LAST_YEAR = FIRST_YEAR + YEARS - 1;
/** December 31, 2027, where the replay holds. */
export const LAST_DAY = 364;
/** The page opens a little into the year, so the first result is seconds away. */
const OPENING_DAY = 17;
export const TICK_MS = 1000;

export type Area = "onc" | "metab" | "inf" | "imm" | "neuro" | "cv";
/** In the order their colors stay easiest to tell apart when stacked, also for color-blind readers. */
export const AREAS: { id: Area; name: string }[] = [
  { id: "metab", name: "Metabolic" },
  { id: "onc", name: "Oncology" },
  { id: "inf", name: "Infectious disease" },
  { id: "cv", name: "Cardiovascular" },
  { id: "neuro", name: "Neuroscience" },
  { id: "imm", name: "Immunology" },
];

/** 0 is preclinical, 1 to 3 are the trial phases, 4 is the regulator's review. */
export type Phase = 0 | 1 | 2 | 3 | 4;
export const PHASES = ["Preclinical", "Phase 1", "Phase 2", "Phase 3", "Review"] as const;

/** Which study's success rates drive the portfolio. */
export type Study = "recent" | "earlier";

interface Trial {
  patients: number;
  sites: number;
  /** Days from January 1, 2027. The plan's first patient, last patient, and days of follow-up after that. */
  start: number;
  lastPatient: number;
  follow: number;
  /** Actual pace against the plan when nothing goes wrong. */
  pace: number;
}

export interface Candidate {
  id: string;
  name: string;
  area: Area;
  target: string;
  phase: Phase;
  trial?: Trial;
  /** The day of the next decision, for a candidate without a trial of its own. */
  decision?: number;
  /** Best year of sales, $M, and the year its protection ends. */
  peak: number;
  until: number;
  /** What the plan year's result turns out to be, once its day comes. */
  result: boolean;
}

/** Cleaning and locking the data after a trial's last visit takes this many days. */
const LOCK = 42;

/** Twenty made-up candidates. Each trial's size and length sits in the middle half of the registry's for its area and phase. */
export const CANDIDATES: Candidate[] = [
  { id: "avocet", name: "Avocet", area: "inf", target: "Resistant lung infection", phase: 4, decision: 244, peak: 420, until: 2039, result: true },
  { id: "bittern", name: "Bittern", area: "metab", target: "Type 2 diabetes", phase: 3, trial: { patients: 520, sites: 95, start: -200, lastPatient: 415, follow: 170, pace: 1.02 }, peak: 980, until: 2041, result: true },
  { id: "curlew", name: "Curlew", area: "cv", target: "Heart failure", phase: 3, trial: { patients: 480, sites: 90, start: -354, lastPatient: 134, follow: 110, pace: 0.99 }, peak: 1650, until: 2041, result: true },
  { id: "dunlin", name: "Dunlin", area: "imm", target: "Lupus", phase: 3, trial: { patients: 360, sites: 80, start: -330, lastPatient: 255, follow: 180, pace: 0.97 }, peak: 820, until: 2040, result: true },
  { id: "egret", name: "Egret", area: "onc", target: "Lung cancer", phase: 3, trial: { patients: 440, sites: 100, start: -785, lastPatient: -50, follow: 150, pace: 1 }, peak: 1050, until: 2039, result: false },
  { id: "fulmar", name: "Fulmar", area: "neuro", target: "Alzheimer's disease", phase: 2, trial: { patients: 140, sites: 34, start: -420, lastPatient: 78, follow: 200, pace: 1.01 }, peak: 1500, until: 2043, result: false },
  { id: "godwit", name: "Godwit", area: "onc", target: "Breast cancer", phase: 2, trial: { patients: 110, sites: 30, start: -660, lastPatient: -40, follow: 176, pace: 1 }, peak: 760, until: 2042, result: false },
  { id: "hoopoe", name: "Hoopoe", area: "imm", target: "Psoriasis", phase: 2, trial: { patients: 160, sites: 36, start: -640, lastPatient: -170, follow: 161, pace: 1 }, peak: 690, until: 2042, result: true },
  { id: "ibis", name: "Ibis", area: "cv", target: "High blood pressure", phase: 2, trial: { patients: 150, sites: 32, start: -210, lastPatient: 262, follow: 122, pace: 1.03 }, peak: 880, until: 2043, result: true },
  { id: "jacana", name: "Jacana", area: "inf", target: "Influenza", phase: 2, trial: { patients: 280, sites: 48, start: -425, lastPatient: 10, follow: 64, pace: 1 }, peak: 540, until: 2042, result: true },
  { id: "lapwing", name: "Lapwing", area: "metab", target: "Obesity", phase: 2, trial: { patients: 180, sites: 38, start: -150, lastPatient: 285, follow: 150, pace: 0.98 }, peak: 1400, until: 2044, result: true },
  { id: "merganser", name: "Merganser", area: "onc", target: "Leukemia", phase: 1, trial: { patients: 70, sites: 16, start: -300, lastPatient: 247, follow: 53, pace: 1 }, peak: 700, until: 2046, result: true },
  { id: "nightjar", name: "Nightjar", area: "neuro", target: "Migraine", phase: 1, trial: { patients: 56, sites: 8, start: 38, lastPatient: 285, follow: 43, pace: 1.02 }, peak: 780, until: 2046, result: true },
  { id: "oriole", name: "Oriole", area: "imm", target: "Crohn's disease", phase: 1, trial: { patients: 60, sites: 10, start: 73, lastPatient: 340, follow: 49, pace: 0.98 }, peak: 900, until: 2046, result: true },
  { id: "plover", name: "Plover", area: "cv", target: "High cholesterol", phase: 1, trial: { patients: 60, sites: 9, start: -115, lastPatient: 130, follow: 42, pace: 1 }, peak: 1100, until: 2047, result: true },
  { id: "quail", name: "Quail", area: "onc", target: "Colorectal cancer", phase: 1, trial: { patients: 72, sites: 18, start: -715, lastPatient: -75, follow: 107, pace: 1 }, peak: 740, until: 2045, result: false },
  { id: "redstart", name: "Redstart", area: "inf", target: "Hepatitis B", phase: 0, decision: 395, peak: 820, until: 2047, result: true },
  { id: "siskin", name: "Siskin", area: "neuro", target: "Parkinson's disease", phase: 0, decision: 440, peak: 1300, until: 2048, result: true },
  { id: "tern", name: "Tern", area: "metab", target: "Fatty liver disease", phase: 0, decision: 480, peak: 950, until: 2048, result: true },
  { id: "whimbrel", name: "Whimbrel", area: "onc", target: "Pancreatic cancer", phase: 0, decision: 530, peak: 1250, until: 2050, result: true },
];
export const BY_ID: Record<string, Candidate> = Object.fromEntries(CANDIDATES.map((c) => [c.id, c]));
/** The trial the slow-enrollment scenario hits hardest. */
export const HERO = "curlew";

// ---------------------------------------------------------------- dates

const DAY_MS = 86_400_000;
const EPOCH = Date.UTC(FIRST_YEAR, 0, 1);
const dateOf = (day: number) => new Date(EPOCH + Math.round(day) * DAY_MS);
const toYears = (day: number) => day / 365.25;
const toDays = (years: number) => years * 365.25;
const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const FULL = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
export const shortDate = (day: number) => SHORT.format(dateOf(day));
export const fullDate = (day: number) => FULL.format(dateOf(day));
export const monthOf = (day: number) => MONTH.format(dateOf(day));
/** A date for FusionCharts' Gantt, as mm/dd/yyyy. */
export const ganttDate = (day: number) => {
  const d = dateOf(day);
  return `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}/${d.getUTCFullYear()}`;
};

// ---------------------------------------------------------------- chance, seeded

/** A fixed pseudo-random number from 0 to 1 for a pair of whole numbers. */
function noise(a: number, b: number): number {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7919, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4_294_967_296;
}

/** The value a normal distribution stays under with chance `p`, by Acklam's approximation. */
function inverseNormal(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425 || p > 0.97575) {
    const q = Math.sqrt(-2 * Math.log(Math.min(p, 1 - p)));
    const z = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    return p < 0.5 ? z : -z;
  }
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** How many possible timelines each candidate gets. Odds are multiplied exactly, so only the dates need drawing. */
const DRAWS = 400;
/** An evenly spread normal sample in a fixed random order, per candidate and step, so every what-if meets the same luck. */
const SPREAD: Float64Array[][] = CANDIDATES.map((_, c) =>
  Array.from({ length: 5 }, (_, k) => {
    const order = Array.from({ length: DRAWS }, (_, i) => i).sort((x, y) => noise(c * 5 + k, x) - noise(c * 5 + k, y));
    return Float64Array.from(order, (i) => inverseNormal((i + 0.5) / DRAWS));
  }),
);

// ---------------------------------------------------------------- odds and lengths

/** Chance that a preclinical candidate reaches people. An assumption: neither study covers this step. */
const PRECLINICAL_ODDS = 0.65;

/** Chance of passing each step, 0 to 4, for an area. */
export function oddsOf(area: Area, study: Study): number[] {
  const recent = ODDS_RECENT[area].map((v) => v / 100);
  if (study === "recent") return [PRECLINICAL_ODDS, ...recent];
  // The earlier study joins phase 3 and review. Review keeps the later study's rate, and phase 3 takes the rest.
  const [one, two, three] = ODDS_EARLIER[area].map((v) => v / 100);
  return [PRECLINICAL_ODDS, one, two, Math.min(0.98, three / recent[3]), recent[3]];
}

/** Years from a good result to the start of the next step. */
const GAP = [0.2, 0.3, 0.35, 0.45, 0];
/** How far a later phase's length strays from its average, as a lognormal sigma, and today's forecast from its date. */
const SIGMA = 0.24;
const FORECAST_SIGMA = 0.05;

// ---------------------------------------------------------------- money, all made up

const RATE = Math.log(1.09);
/** Running a program costs this much a year in each step, $M, plus this much for each patient. */
const FIXED = [6, 9, 16, 38, 12];
const PER_PATIENT = [0, 0.05, 0.055, 0.06, 0];
const MARGIN = 0.68;
/** Share of peak sales reached in each year on the market. */
const RAMP = [0.08, 0.28, 0.52, 0.74, 0.9];
const SITE_COST = 0.12;

/** Worth on January 1, 2027 of a launch `t` years later, $M, tabled every 0.05 years. */
const LAUNCH_STEP = 0.05;
const LAUNCH: Float64Array[] = CANDIDATES.map((c) =>
  Float64Array.from({ length: 500 }, (_, i) => {
    const launch = i * LAUNCH_STEP;
    const end = c.until - FIRST_YEAR;
    let sum = 0;
    for (let t = launch + 0.125; t < end; t += 0.25) {
      const share = RAMP[Math.floor(t - launch)] ?? 1;
      sum += c.peak * share * MARGIN * 0.25 * Math.exp(-RATE * t);
    }
    return sum;
  }),
);
function launchWorth(c: number, t: number): number {
  const at = Math.max(0, t) / LAUNCH_STEP;
  const i = Math.floor(at);
  const table = LAUNCH[c];
  return i + 1 < table.length ? table[i] + (table[i + 1] - table[i]) * (at - i) : 0;
}
/** Worth today of spending `rate` $M a year from `a` to `b`. */
const discounted = (rate: number, a: number, b: number) => (b > a ? (rate * (Math.exp(-RATE * a) - Math.exp(-RATE * b))) / RATE : 0);

// ---------------------------------------------------------------- the inputs

interface AddedSites {
  count: number;
  /** The day the reader, or the scenario, decided to add them. */
  day: number;
}

export interface World {
  day: number;
  /** Enrollment is slow at every running trial. */
  slow: boolean;
  /** Results called by the reader. */
  calls: Record<string, boolean>;
  sites: Record<string, AddedSites>;
  study: Study;
}

// ---------------------------------------------------------------- enrollment

/** The slowdown starts on January 25 and is complete 26 days later. */
export const SLOW_FROM = 24;
const SLOW_OVER = 26;
const slowShare = (id: string) => (id === HERO ? 0.3 : 0.55);
/** New sites take six weeks to open, then come in over three more. They recruit at the plan's pace. */
export const SITES_OPEN_AFTER = 42;
const SITES_OPEN_OVER = 21;
/** The forecast trusts the pace of the last six weeks. */
const PACE_WINDOW = 42;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Weekdays recruit and weekends barely do. Each week's weights add up to seven, so weekly totals keep the pace. */
const WEEKDAY = [0.12, 1.2, 1.5, 1.45, 1.4, 1.2, 0.13];
function dayWeight(c: number, day: number): number {
  const weekday = (((day + 5) % 7) + 7) % 7; // January 1, 2027 is a Friday.
  const week = Math.floor((day + 5) / 7);
  let sum = 0;
  let own = 0;
  for (let k = 0; k < 7; k++) {
    const w = WEEKDAY[k] * (0.5 + noise(c * 1009 + week + 400, k));
    sum += w;
    if (k === weekday) own = w;
  }
  return (own * 7) / sum;
}

export interface Enrollment {
  /** Patients in the trial today, and by today in the plan. */
  now: number;
  planNow: number;
  /** Patients on January 1, 2027, in the same two ways. */
  opening: number;
  planOpening: number;
  /** Forecast and planned day of the last patient, and of the result. */
  lastPatient: number;
  readout: number;
  planReadout: number;
  sites: number;
  points: { day: number; plan: number; actual: number | null; forecast: number | null }[];
}

/** Sites still take this share of the enrollment time to open. */
const rampOf = (t: Trial) => Math.min(150, (t.lastPatient - t.start) * 0.3);
/** Patients per site per day the plan counts on. */
const siteRate = (t: Trial) => t.patients / (t.sites * (t.lastPatient - t.start - rampOf(t) / 2));

function planned(t: Trial, day: number): number {
  const ramp = rampOf(t);
  const x = day - t.start;
  if (x <= 0) return 0;
  const siteDays = x < ramp ? (x * x) / (2 * ramp) : x - ramp / 2;
  return Math.min(t.patients, siteRate(t) * t.sites * siteDays);
}

/**
 * One trial, from its first patient to its last: what happened up to today, and from there a forecast at the pace of the
 * last six weeks, with any added sites. `every` keeps one chart point that often; 0 keeps none.
 */
export function enroll(c: Candidate, world: Pick<World, "day" | "slow" | "sites">, every = 0): Enrollment {
  const t = c.trial;
  if (!t) throw new Error(`${c.name} has no trial`);
  const index = CANDIDATES.indexOf(c);
  const rate = siteRate(t);
  const ramp = rampOf(t);
  const added = world.sites[c.id];
  const slowTo = slowShare(c.id);
  const pace = (day: number) => t.pace * (world.slow ? 1 - (1 - slowTo) * clamp((day - SLOW_FROM) / SLOW_OVER, 0, 1) : 1);
  let recent = 0;
  for (let k = 0; k < PACE_WINDOW; k++) recent += pace(world.day - k) / PACE_WINDOW;

  const points: Enrollment["points"] = [];
  let sum = 0;
  let now = 0;
  let opening = 0;
  let lastPatient = t.start;
  const end = Math.max(t.lastPatient, world.day);
  for (let day = t.start; day < 2400; day++) {
    const own = t.sites * clamp((day - t.start) / ramp, 0, 1) * (day <= world.day ? pace(day) : recent);
    const extra = added ? added.count * clamp((day - added.day - SITES_OPEN_AFTER) / SITES_OPEN_OVER, 0, 1) : 0;
    const before = sum;
    sum = Math.min(t.patients, sum + rate * (own + extra) * (day <= world.day ? dayWeight(index, day) : 1));
    if (day === -1) opening = Math.floor(sum + 1e-6);
    if (day <= world.day) now = Math.floor(sum + 1e-6);
    if (before < t.patients && sum >= t.patients - 1e-6) lastPatient = day;
    // Points are counted from today, so they stay evenly spaced and one always falls on it.
    if (every && (day - world.day) % every === 0) {
      points.push({ day, plan: planned(t, day), actual: day <= world.day ? now : null, forecast: day >= world.day ? sum : null });
    }
    if (sum >= t.patients - 1e-6 && day >= end) break;
  }
  if (lastPatient < 0) opening = t.patients;
  return {
    now,
    planNow: planned(t, world.day),
    opening,
    planOpening: planned(t, 0),
    lastPatient,
    readout: lastPatient + t.follow + LOCK,
    planReadout: t.lastPatient + t.follow + LOCK,
    sites: t.sites + (added && world.day >= added.day + SITES_OPEN_AFTER ? added.count : 0),
    points,
  };
}

// ---------------------------------------------------------------- one candidate's future

interface Step {
  phase: Phase;
  /** Average start and end, in days, and the chance the candidate gets to start it. */
  start: number;
  end: number;
  reach: number;
}

export interface Outlook {
  id: string;
  /** The day of the next decision: when it happened, or its forecast. */
  readout: number;
  /** Where it stood in the plan. */
  planReadout: number;
  /** How the decision went: on the calendar, called by the reader, or still open. */
  result: boolean | null;
  called: boolean;
  /** Chance of passing the next decision, 1 or 0 once it is known. */
  next: number;
  /** The published chance, whatever was called. */
  published: number;
  /** Chance of approval, ever. */
  odds: number;
  /** Chance of approval by the end of the plan. */
  byEnd: number;
  /** The same, if the next decision goes well. */
  byEndIfGood: number;
  /** Expected approvals in each year of the plan. */
  years: number[];
  /** Worth on January 1, 2027, $M, now and if the next decision goes well or badly. */
  value: number;
  valueIfGood: number;
  valueIfBad: number;
  /** Expected spending in each year and step, $M. */
  spend: number[][];
  /** From today to the next decision, $M. */
  costToDecision: number;
  steps: Step[];
  /** The average approval date, if everything works, in days. */
  approval: number;
  enrollment: Enrollment | null;
}

function spread(bins: number[], from: number, to: number, rate: number) {
  for (let y = Math.max(0, Math.floor(from)); y < Math.min(YEARS, to); y++) {
    const span = Math.min(to, y + 1) - Math.max(from, y);
    if (span > 0) bins[y] += span * rate;
  }
}

function outlook(c: Candidate, world: World): Outlook {
  const index = CANDIDATES.indexOf(c);
  const k = c.phase;
  const enrollment = c.trial ? enroll(c, world) : null;
  const readout = enrollment?.readout ?? c.decision ?? 0;
  const planReadout = enrollment?.planReadout ?? c.decision ?? 0;
  const known = world.day >= readout;
  const call = world.calls[c.id];
  const result = call ?? (known ? c.result : null);
  const steps = oddsOf(c.area, world.study);
  const published = steps[k];
  const next = result === null ? published : result ? 1 : 0;

  const years = new Array<number>(YEARS).fill(0);
  const spend = Array.from({ length: 5 }, () => new Array<number>(YEARS).fill(0));
  const start = c.trial ? toYears(c.trial.start) : -0.6;
  const decided = toYears(readout);
  const nowRate = FIXED[k] + (c.trial ? (c.trial.patients * PER_PATIENT[k]) / Math.max(0.2, decided - start) : 0);
  const from = Math.max(0, start);
  spread(spend[k], from, decided, nowRate);
  let costNow = discounted(nowRate, from, decided);
  const added = world.sites[c.id];
  if (added) {
    spread(spend[k], toYears(added.day), toYears(added.day) + 0.2, (added.count * SITE_COST) / 0.2);
    costNow += added.count * SITE_COST * Math.exp(-RATE * toYears(added.day));
  }

  // The steps after this one, on average, for the timeline.
  const list: Step[] = [{ phase: k, start: c.trial ? c.trial.start : toDays(start), end: readout, reach: 1 }];
  let at = decided + GAP[k];
  let reach = 1;
  for (let j = k + 1; j < 5; j++) {
    const length = PHASE_YEARS[c.area][j - 1];
    list.push({ phase: j as Phase, start: toDays(at), end: toDays(at + length), reach: next * reach });
    at += length;
    reach *= steps[j];
  }
  const later = reach;

  // The same steps over many timelines, each weighted by the chance of getting that far.
  const z = SPREAD[index];
  let worth = 0;
  let cost = 0;
  let inTime = 0;
  const left = known ? 0 : Math.max(0, readout - world.day) / 365.25;
  for (let i = 0; i < DRAWS; i++) {
    let t = decided + left * FORECAST_SIGMA * z[k][i] + GAP[k];
    let chance = 1;
    for (let j = k + 1; j < 5; j++) {
      const length = PHASE_YEARS[c.area][j - 1] * Math.exp(SIGMA * z[j][i] - (SIGMA * SIGMA) / 2);
      const patients = j < 4 ? TYPICAL[c.area][j - 1].patients[1] : 0;
      const rate = FIXED[j] + (patients * PER_PATIENT[j]) / length;
      if (next > 0) spread(spend[j], t, t + length, (rate * chance * next) / DRAWS);
      cost += (discounted(rate, t, t + length) * chance) / DRAWS;
      t += length;
      chance *= steps[j];
    }
    const y = Math.floor(t);
    if (y < YEARS) {
      inTime += 1 / DRAWS;
      years[Math.max(0, y)] += (next * later) / DRAWS;
    }
    worth += launchWorth(index, t) / DRAWS;
  }
  const gain = later * worth - cost;
  return {
    id: c.id,
    readout,
    planReadout,
    result,
    called: call !== undefined,
    next,
    published,
    odds: next * later,
    byEnd: next * later * inTime,
    byEndIfGood: later * inTime,
    years,
    value: next * gain - costNow,
    valueIfGood: gain - costNow,
    valueIfBad: -costNow,
    spend,
    costToDecision: Math.max(0, toYears(readout - world.day)) * nowRate,
    steps: list,
    approval: toDays(at),
    enrollment,
  };
}

// ---------------------------------------------------------------- the whole portfolio

export interface Snapshot {
  day: number;
  outlooks: Outlook[];
  /** Expected approvals by the end of the plan, by year and by area and year. */
  approvals: number;
  byYear: number[];
  byArea: Record<Area, number[]>;
  /** Chance of each number of approvals by the end of the plan, and of reaching the goal. */
  counts: number[];
  goalChance: number;
  /** Eight in ten futures end between these two counts. */
  low: number;
  high: number;
  value: number;
  /** Expected spending by step and year, $M. */
  spend: number[][];
}

function evaluate(world: World): Snapshot {
  const outlooks = CANDIDATES.map((c) => outlook(c, world));
  const byArea = Object.fromEntries(AREAS.map((a) => [a.id, new Array<number>(YEARS).fill(0)])) as Record<Area, number[]>;
  const byYear = new Array<number>(YEARS).fill(0);
  const spend = Array.from({ length: 5 }, () => new Array<number>(YEARS).fill(0));
  let counts = [1];
  let value = 0;
  outlooks.forEach((o, i) => {
    o.years.forEach((v, y) => {
      byArea[CANDIDATES[i].area][y] += v;
      byYear[y] += v;
    });
    o.spend.forEach((row, k) => row.forEach((v, y) => (spend[k][y] += v)));
    value += o.value;
    // Candidates succeed or fail on their own, so the chance of each count builds up one candidate at a time.
    const next = new Array<number>(counts.length + 1).fill(0);
    counts.forEach((p, n) => {
      next[n] += p * (1 - o.byEnd);
      next[n + 1] += p * o.byEnd;
    });
    counts = next;
  });
  const under = (share: number) => {
    let sum = 0;
    return counts.findIndex((p) => (sum += p) >= share);
  };
  return {
    day: world.day,
    outlooks,
    approvals: byYear.reduce((s, v) => s + v, 0),
    byYear,
    byArea,
    counts,
    goalChance: counts.slice(GOAL).reduce((s, v) => s + v, 0),
    low: under(0.1),
    high: under(0.9),
    value,
    spend,
  };
}

const PLAN_CACHE = new Map<Study, Snapshot>();
/** The portfolio as planned on January 1, 2027. */
export function planOf(study: Study): Snapshot {
  let plan = PLAN_CACHE.get(study);
  if (!plan) {
    plan = evaluate({ day: 0, slow: false, calls: {}, sites: {}, study });
    PLAN_CACHE.set(study, plan);
  }
  return plan;
}

// ---------------------------------------------------------------- the running year

interface TrailPoint {
  day: number;
  goalChance: number;
  value: number;
  spend: number;
  enrolled: number;
}

export interface PharmaState extends World {
  /** The slow-enrollment scenario is playing. */
  scenario: boolean;
  /** The portfolio, worked out anew every week, on every result and on every change the reader makes. */
  snap: Snapshot;
  /** Patients who joined since January 1, and the plan for the same days. */
  enrolled: number;
  enrolledPlan: number;
  trail: TrailPoint[];
}

export const SCENARIO_DAYS = 240;
const SCENARIO_STEP = 3;
export const SCENARIO_SECONDS = Math.round((SCENARIO_DAYS / SCENARIO_STEP) * (TICK_MS / 1000));
/** The scenario's answer: forty more sites for the trial that slipped most. */
const RESCUE = { day: 96, count: 40 };

const spendThisYear = (s: Snapshot) => s.spend.reduce((sum, row) => sum + row[0], 0);

/** The share of the portfolio that can change from one day to the next. */
function daily(world: World): { enrolled: number; enrolledPlan: number; results: string } {
  let enrolled = 0;
  let enrolledPlan = 0;
  let results = "";
  for (const c of CANDIDATES) {
    const e = c.trial ? enroll(c, world) : null;
    if (e) {
      enrolled += e.now - e.opening;
      enrolledPlan += e.planNow - e.planOpening;
    }
    results += world.day >= (e?.readout ?? c.decision ?? 0) ? "1" : "0";
  }
  return { enrolled, enrolledPlan, results };
}

const resultsOf = (s: Snapshot) => s.outlooks.map((o) => (s.day >= o.readout ? "1" : "0")).join("");
const trailPoint = (snap: Snapshot, enrolled: number): TrailPoint => ({ day: snap.day, goalChance: snap.goalChance, value: snap.value, spend: spendThisYear(snap), enrolled });

function build(world: World, scenario: boolean): PharmaState {
  const trail: TrailPoint[] = [];
  for (let day = 0; day < world.day; day += 14) {
    const past = { ...world, day };
    trail.push(trailPoint(evaluate(past), daily(past).enrolled));
  }
  const snap = evaluate(world);
  const { enrolled, enrolledPlan } = daily(world);
  trail.push(trailPoint(snap, enrolled));
  return { ...world, scenario, snap, enrolled, enrolledPlan, trail };
}

export function createPharma(day = OPENING_DAY, study: Study = "recent"): PharmaState {
  return build({ day, slow: false, calls: {}, sites: {}, study }, false);
}

/** Moves the year on by a day, or by three while the scenario plays. It holds on December 31. */
export function stepPharma(s: PharmaState): PharmaState {
  if (s.day >= LAST_DAY) return s;
  const day = Math.min(LAST_DAY, s.day + (s.scenario ? SCENARIO_STEP : 1));
  const rescue = s.scenario && day >= RESCUE.day && !s.sites[HERO];
  const world: World = { day, slow: s.slow, calls: s.calls, study: s.study, sites: rescue ? { ...s.sites, [HERO]: { count: RESCUE.count, day } } : s.sites };
  const scenario = s.scenario && day < SCENARIO_DAYS;
  const live = daily(world);
  const fresh = rescue || day === LAST_DAY || Math.floor(day / 7) !== Math.floor(s.snap.day / 7) || live.results !== resultsOf(s.snap);
  if (!fresh) return { ...s, ...world, scenario, enrolled: live.enrolled, enrolledPlan: live.enrolledPlan };
  const snap = evaluate(world);
  return { ...s, ...world, scenario, snap, enrolled: live.enrolled, enrolledPlan: live.enrolledPlan, trail: [...s.trail, trailPoint(snap, live.enrolled)] };
}

/** Applies a change the reader made and works the portfolio out again on the same day. */
function change(s: PharmaState, patch: Partial<World>): PharmaState {
  const world: World = { day: s.day, slow: s.slow, calls: s.calls, sites: s.sites, study: s.study, ...patch };
  const snap = evaluate(world);
  const { enrolled, enrolledPlan } = daily(world);
  return { ...s, ...world, snap, enrolled, enrolledPlan, trail: [...s.trail.filter((p) => p.day < s.day), trailPoint(snap, enrolled)] };
}

/** Calls a result, or with `null` takes the call back. */
export function callResult(s: PharmaState, id: string, result: boolean | null): PharmaState {
  const calls = { ...s.calls };
  if (result === null) delete calls[id];
  else calls[id] = result;
  return change(s, { calls });
}

export const clearCalls = (s: PharmaState) => change(s, { calls: {} });

export function addSites(s: PharmaState, id: string, count: number): PharmaState {
  const sites = { ...s.sites };
  if (count === 0) delete sites[id];
  // Changing the number keeps the day of the first decision, so the choices compare like for like.
  else sites[id] = { count, day: sites[id]?.day ?? s.day };
  return change(s, { sites });
}

export function setStudy(s: PharmaState, study: Study): PharmaState {
  return build({ day: s.day, slow: s.slow, calls: s.calls, sites: s.sites, study }, s.scenario);
}

export const playSlow = (s: PharmaState) => build({ day: 0, slow: true, calls: {}, sites: {}, study: s.study }, true);
/** Ends the slow enrollment and every rescue with it, on the same day of the year. */
export const backToPlan = (s: PharmaState) => build({ day: s.day, slow: false, calls: s.calls, sites: {}, study: s.study }, false);
export const replayYear = (s: PharmaState) => createPharma(0, s.study);

// ---------------------------------------------------------------- readings

export const outlookOf = (snap: Snapshot, id: string): Outlook => snap.outlooks[CANDIDATES.findIndex((c) => c.id === id)];
export { spendThisYear };

/** Whether a trial's sites still recruit, so more sites would help. */
export const recruiting = (o: Outlook, day: number) => o.enrollment !== null && day < o.enrollment.lastPatient;

export interface SiteOffer {
  count: number;
  /** Weeks the result comes forward, and what the portfolio gains, $M, with the sites paid for. */
  weeks: number;
  value: number;
}

/** What the chosen sites buy, against the same trial without them. */
export function siteOffer(world: World, id: string): SiteOffer | null {
  const added = world.sites[id];
  const c = BY_ID[id];
  if (!added || !c) return null;
  const without = { ...world.sites };
  delete without[id];
  const [a, b] = [outlook(c, world), outlook(c, { ...world, sites: without })];
  return { count: added.count, weeks: (b.readout - a.readout) / 7, value: a.value - b.value };
}

/** The open decisions that move the portfolio most, largest first. */
export function deciders(snap: Snapshot, by: "value" | "approvals", count: number): Outlook[] {
  const swing = (o: Outlook) => (by === "value" ? o.valueIfGood - o.valueIfBad : o.byEndIfGood);
  return snap.outlooks
    .filter((o) => o.called || snap.day < o.readout)
    .sort((a, b) => swing(b) - swing(a))
    .slice(0, count);
}

/** The latest result on the calendar, for the status line. */
export function latestResult(snap: Snapshot): Outlook | null {
  return snap.outlooks.filter((o) => !o.called && o.result !== null).reduce<Outlook | null>((best, o) => (!best || o.readout > best.readout ? o : best), null);
}

/** What a result means for a candidate, in words. */
export const RESULT_WORD: Record<Phase, [good: string, bad: string]> = {
  0: ["ready for people", "stopped before trials"],
  1: ["passed phase 1", "failed in phase 1"],
  2: ["passed phase 2", "failed in phase 2"],
  3: ["passed phase 3", "failed in phase 3"],
  4: ["approved", "turned down"],
};
