import { rng } from "@/lib/data";
import { LIVES, YIELDS } from "@/components/dashboards/RetirementOdds.real";

/**
 * A lifecycle Monte Carlo retirement model.
 * Saving years compound with contributions, retirement years draw spending under one of three rules.
 * Every run of one seed reuses the same 1,000 market paths, so stress tests, the second plan and the
 * sensitivity bars differ only because of the inputs, never because of sampling noise.
 */

export type Rule = "fixed" | "percent" | "guardrails";
export type ScenarioId = "base" | "decade" | "inflation" | "crash";
export type View = "real" | "nominal";

export interface Plan {
  age: number;
  retireAge: number;
  endAge: number;
  savings: number;
  monthly: number;
  spending: number;
  pension: number;
  pensionAge: number;
  stocksNow: number;
  stocksLater: number;
  fee: number;
  inflation: number;
  rule: Rule;
}

export type PlanKey = Exclude<keyof Plan, "rule">;

export interface Range {
  min: number;
  max: number;
  step: number;
}

export const PATHS = 1000;
/** Longest horizon the buffers hold: age 25 to 100. */
const MAX_YEARS = 76;
/** A year fails when spending drops below this share of the target. */
export const FLOOR = 0.8;
/** Confidence used for the sustainable spending figure. */
const SAFE_ODDS = 0.9;

export const RANGES: Record<PlanKey, Range> = {
  age: { min: 25, max: 60, step: 1 },
  retireAge: { min: 50, max: 75, step: 1 },
  endAge: { min: 80, max: 100, step: 1 },
  savings: { min: 0, max: 3_000_000, step: 10_000 },
  monthly: { min: 0, max: 8_000, step: 100 },
  spending: { min: 20_000, max: 250_000, step: 1_000 },
  pension: { min: 0, max: 80_000, step: 1_000 },
  pensionAge: { min: 55, max: 75, step: 1 },
  stocksNow: { min: 0, max: 100, step: 5 },
  stocksLater: { min: 0, max: 100, step: 5 },
  fee: { min: 0, max: 2, step: 0.05 },
  inflation: { min: 0.5, max: 8, step: 0.1 },
};

/** Inflation the Treasury market prices in for the next ten years: the nominal ten-year yield less the TIPS yield. */
export const BREAKEVEN = Math.round((YIELDS.nominal10 - YIELDS.real10) * 100) / 100;

export const DEFAULT_PLAN: Plan = {
  age: 45,
  retireAge: 62,
  endAge: 95,
  savings: 450_000,
  monthly: 2_000,
  spending: 60_000,
  pension: 26_000,
  pensionAge: 67,
  stocksNow: 80,
  stocksLater: 50,
  fee: 0.8,
  inflation: Math.round(BREAKEVEN * 10) / 10,
  rule: "fixed",
};

/**
 * Nominal capital market assumptions, before fees. Bonds are expected to earn today's ten-year Treasury yield, a real
 * input; the stock return and both swings are assumptions.
 */
export const ASSETS = {
  stocks: { mean: 0.08, vol: 0.17 },
  bonds: { mean: YIELDS.nominal10 / 100, vol: 0.06 },
  correlation: 0.1,
};

const INFLATION_VOL = 0.012;
const INFLATION_PERSISTENCE = 0.6;
/** Real rate the guardrails use to value future spending and pension income: today's 20-year TIPS yield. */
const DISCOUNT = YIELDS.real20 / 100;
const GUARD_BAND = 0.15;
const GUARD_STEP = 0.1;
const GUARD_CAP = 1.2;

const DECADE_STOCKS = 0.05;
const DECADE_BONDS = 0.01;
const CRASH_STOCKS = 0.65;
const CRASH_BONDS = 1.02;
const HIGH_INFLATION = 0.05;
const HIGH_INFLATION_YEARS = 8;

export interface Scenario {
  id: ScenarioId;
  label: string;
  note: string;
}

export const SCENARIOS: Scenario[] = [
  { id: "base", label: "Base plan", note: "Markets behave as assumed" },
  { id: "decade", label: "Bad first decade", note: "Weak returns for ten years from retirement, then a recovery" },
  { id: "inflation", label: "High inflation", note: "Inflation 5 points higher for eight years from retirement" },
  { id: "crash", label: "Crash at retirement", note: "Stocks fall 35% in the first year of retirement" },
];

export const RULES: { id: Rule; label: string; note: string }[] = [
  { id: "fixed", label: "Fixed", note: "The same real spending every year, whatever markets do" },
  { id: "percent", label: "Percent", note: "Spending rises and falls with the portfolio, down to 80% of the target" },
  { id: "guardrails", label: "Guardrails", note: "Spending steps down 10% after bad runs and up 10% after good ones" },
];

export function scenarioOf(id: ScenarioId): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export function ruleOf(id: Rule) {
  return RULES.find((r) => r.id === id) ?? RULES[0];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Keeps a plan inside the slider ranges and in a sensible order of ages. */
export function normalize(plan: Plan, changed?: PlanKey): Plan {
  const p = { ...plan };
  for (const key of Object.keys(RANGES) as PlanKey[]) p[key] = clamp(p[key], RANGES[key].min, RANGES[key].max);
  if (changed === "endAge" && p.endAge < p.retireAge + 5) p.retireAge = Math.max(p.age + 1, p.endAge - 5);
  if (changed === "retireAge" && p.retireAge <= p.age) p.retireAge = p.age + 1;
  if (p.retireAge <= p.age) p.retireAge = Math.min(RANGES.retireAge.max, p.age + 1);
  if (p.endAge < p.retireAge + 5) p.endAge = Math.min(RANGES.endAge.max, p.retireAge + 5);
  return p;
}

/** Mean and volatility of a stock and bond mix, rebalanced yearly. */
export function portfolio(stockShare: number): { mean: number; vol: number } {
  const w = stockShare / 100;
  const { stocks, bonds, correlation } = ASSETS;
  const mean = w * stocks.mean + (1 - w) * bonds.mean;
  const variance = (w * stocks.vol) ** 2 + ((1 - w) * bonds.vol) ** 2 + 2 * w * (1 - w) * correlation * stocks.vol * bonds.vol;
  return { mean, vol: Math.sqrt(variance) };
}

/* ---------- Random market paths ---------- */

interface Draws {
  seed: number;
  /** Gross nominal stock return per path and year, index path * MAX_YEARS + year. */
  stocks: Float64Array;
  bonds: Float64Array;
  /** Inflation deviation from the assumed rate. */
  inflation: Float64Array;
}

function lognormal(mean: number, vol: number) {
  const variance = Math.log(1 + (vol * vol) / ((1 + mean) * (1 + mean)));
  return { mu: Math.log(1 + mean) - variance / 2, sigma: Math.sqrt(variance) };
}

function gaussian(rand: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    const u = 1 - rand();
    const v = rand();
    const radius = Math.sqrt(-2 * Math.log(u));
    spare = radius * Math.sin(2 * Math.PI * v);
    return radius * Math.cos(2 * Math.PI * v);
  };
}

function makeDraws(seed: number): Draws {
  const normal = gaussian(rng(seed));
  const size = PATHS * MAX_YEARS;
  const stocks = new Float64Array(size);
  const bonds = new Float64Array(size);
  const inflation = new Float64Array(size);
  const s = lognormal(ASSETS.stocks.mean, ASSETS.stocks.vol);
  const b = lognormal(ASSETS.bonds.mean, ASSETS.bonds.vol);
  const rho = ASSETS.correlation;
  const rest = Math.sqrt(1 - rho * rho);
  const shock = INFLATION_VOL * Math.sqrt(1 - INFLATION_PERSISTENCE ** 2);
  for (let p = 0; p < PATHS; p += 1) {
    let dev = normal() * INFLATION_VOL;
    const row = p * MAX_YEARS;
    for (let t = 0; t < MAX_YEARS; t += 1) {
      const z1 = normal();
      const z2 = rho * z1 + rest * normal();
      stocks[row + t] = Math.exp(s.mu + s.sigma * z1);
      bonds[row + t] = Math.exp(b.mu + b.sigma * z2);
      dev = INFLATION_PERSISTENCE * dev + shock * normal();
      inflation[row + t] = dev;
    }
  }
  return { seed, stocks, bonds, inflation };
}

let cachedDraws: Draws | null = null;

/** The market paths for a seed, generated once and reused by every run. */
function drawsFor(seed: number): Draws {
  if (!cachedDraws || cachedDraws.seed !== seed) cachedDraws = makeDraws(seed);
  return cachedDraws;
}

/* ---------- Scratch buffers, allocated once ---------- */

interface Scratch {
  balance: Float64Array;
  spend: Float64Array;
  finals: Float64Array;
  lows: Float64Array;
  failAt: Int16Array;
  weight: Float64Array;
  pension: Float64Array;
  annuity: Float64Array;
  pensionValue: Float64Array;
  stockMul: Float64Array;
  bondMul: Float64Array;
  stockSet: Float64Array;
  bondSet: Float64Array;
  inflationAdd: Float64Array;
}

let buffers: Scratch | null = null;

function scratch(): Scratch {
  if (buffers) return buffers;
  const year = () => new Float64Array(MAX_YEARS);
  buffers = {
    balance: new Float64Array((MAX_YEARS + 1) * PATHS),
    spend: new Float64Array(MAX_YEARS * PATHS),
    finals: new Float64Array(PATHS),
    lows: new Float64Array(PATHS),
    failAt: new Int16Array(PATHS),
    weight: year(),
    pension: year(),
    annuity: year(),
    pensionValue: year(),
    stockMul: year(),
    bondMul: year(),
    stockSet: year(),
    bondSet: year(),
    inflationAdd: year(),
  };
  return buffers;
}

/* ---------- The model ---------- */

type Level = 0 | 1 | 2;
const Level = { Success: 0, Summary: 1, Full: 2 } as const;

interface Core {
  years: number;
  retireAt: number;
  reached: number;
  cutPaths: number;
  deflator: Float64Array;
}

function core(plan: Plan, draws: Draws, scenario: ScenarioId, level: Level): Core {
  const s = scratch();
  const years = clamp(Math.round(plan.endAge - plan.age), 1, MAX_YEARS);
  const retireAt = clamp(Math.round(plan.retireAge - plan.age), 0, years);
  const fee = plan.fee / 100;
  const inflation = plan.inflation / 100;
  const need = plan.spending;
  const floor = need * FLOOR - 0.5;
  const contrib = plan.monthly * 12;
  const wNow = plan.stocksNow / 100;
  const wLater = plan.stocksLater / 100;
  const v = 1 / (1 + DISCOUNT);
  const deflator = new Float64Array(years + 1);
  deflator[0] = 1;

  for (let t = 0; t < years; t += 1) {
    const age = plan.age + t;
    const r = t - retireAt;
    s.weight[t] = t >= retireAt ? wLater : wNow + ((wLater - wNow) * t) / retireAt;
    s.pension[t] = age >= plan.pensionAge ? plan.pension : 0;
    const left = years - t;
    s.annuity[t] = (1 - v ** left) / (1 - v);
    const wait = Math.max(0, plan.pensionAge - age);
    s.pensionValue[t] = wait < left ? (plan.pension * (v ** wait - v ** left)) / (1 - v) : 0;
    s.stockMul[t] = 1;
    s.bondMul[t] = 1;
    s.stockSet[t] = 0;
    s.bondSet[t] = 0;
    s.inflationAdd[t] = 0;
    if (r >= 0) {
      if (scenario === "decade" && r < 20) {
        const sign = r < 10 ? -1 : 1;
        s.stockMul[t] = Math.exp(sign * DECADE_STOCKS);
        s.bondMul[t] = Math.exp(sign * DECADE_BONDS);
      } else if (scenario === "crash" && r === 0) {
        s.stockSet[t] = CRASH_STOCKS;
        s.bondSet[t] = CRASH_BONDS;
      } else if (scenario === "inflation" && r < HIGH_INFLATION_YEARS) {
        s.inflationAdd[t] = HIGH_INFLATION;
      }
    }
    deflator[t + 1] = deflator[t] * (1 + inflation + s.inflationAdd[t]);
  }

  const { stocks, bonds } = draws;
  const drift = draws.inflation;
  const rule = plan.rule;
  const pensionAmount = plan.pension;
  let reached = 0;
  let cutPaths = 0;

  for (let p = 0; p < PATHS; p += 1) {
    const row = p * MAX_YEARS;
    let balance = plan.savings;
    let factor = 1;
    let atRetire = 0;
    let funded0 = 0;
    let failAt = -1;
    let low = Infinity;
    let cut = false;

    for (let t = 0; t < years; t += 1) {
      if (level === Level.Full) s.balance[t * PATHS + p] = balance;
      const gs = s.stockSet[t] > 0 ? s.stockSet[t] : stocks[row + t] * s.stockMul[t];
      const gb = s.bondSet[t] > 0 ? s.bondSet[t] : bonds[row + t] * s.bondMul[t];
      const w = s.weight[t];
      let rate = inflation + drift[row + t] + s.inflationAdd[t];
      if (rate < -0.02) rate = -0.02;
      let growth = (w * gs + (1 - w) * gb - fee) / (1 + rate);
      if (growth < 0.02) growth = 0.02;

      if (t < retireAt) {
        balance = balance * growth + contrib * Math.sqrt(growth);
        continue;
      }

      const r = t - retireAt;
      const pension = s.pension[t];
      if (r === 0) {
        atRetire = balance;
        funded0 = (balance + s.pensionValue[t]) / (need * s.annuity[t]);
      }

      let target: number;
      if (rule === "fixed") {
        target = need;
      } else if (rule === "percent") {
        const share = atRetire > 1 ? balance / atRetire : 0;
        target = Math.max(need * FLOOR, pension + Math.max(0, need - pension) * share);
      } else {
        if (r > 0) {
          const funded = (balance + s.pensionValue[t]) / (factor * need * s.annuity[t]);
          if (funded < funded0 * (1 - GUARD_BAND) && factor > FLOOR) {
            factor = Math.max(FLOOR, factor * (1 - GUARD_STEP));
            cut = true;
          } else if (funded > funded0 * (1 + GUARD_BAND) && factor < GUARD_CAP) {
            factor = Math.min(GUARD_CAP, factor * (1 + GUARD_STEP));
          }
        }
        target = factor * need;
      }

      let draw = target - pension;
      if (draw < 0) draw = 0;
      if (draw > balance) draw = balance;
      const spent = pension + draw;
      if (spent < floor && failAt < 0) failAt = t;
      if (spent < low) low = spent;
      if (level === Level.Full) s.spend[r * PATHS + p] = spent;
      balance = (balance - draw) * growth;
    }

    if (level === Level.Full) s.balance[years * PATHS + p] = balance;
    if (failAt < 0) reached += 1;
    if (cut) cutPaths += 1;
    if (level !== Level.Success) {
      s.finals[p] = balance;
      s.lows[p] = low === Infinity ? Math.max(need, pensionAmount) : low;
      s.failAt[p] = failAt;
    }
  }

  return { years, retireAt, reached, cutPaths, deflator };
}

function quantile(sorted: Float64Array, q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.min(sorted.length - 1, lo + 1);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export interface Summary {
  scenario: ScenarioId;
  /** Share of markets where spending never fell below the floor. */
  success: number;
  finalMid: number;
  finalLow: number;
  /** Lowest yearly spending in the worst 10% of markets, today's money. */
  lowIncome: number;
  /** Age by which 10% of markets have fallen short, or the end age. */
  holdsTo: number;
  /** Share of markets in which guardrails cut spending at least once. */
  cutShare: number;
}

export interface Outcome extends Summary {
  age: number;
  retireAge: number;
  endAge: number;
  pensionAge: number;
  spending: number;
  rule: Rule;
  /** Balance percentiles at the start of each age, today's money. Length endAge - age + 1. */
  p10: Float64Array;
  p25: Float64Array;
  p50: Float64Array;
  p75: Float64Array;
  p90: Float64Array;
  /** Price level at each age at the assumed inflation, 1 today. */
  deflator: Float64Array;
  /** Pension and spending for each retirement year, today's money. Length endAge - retireAge. */
  pension: Float64Array;
  spendMid: Float64Array;
  spendLow: Float64Array;
  /** Sorted final balances, today's money. */
  finals: Float64Array;
  /** Share of markets that have not yet fallen short, at the start of each age. Length endAge - age + 1. */
  onTrack: Float64Array;
  atRetire: number;
  ms: number;
}

function summarize(plan: Plan, scenario: ScenarioId, c: Core): Summary {
  const s = scratch();
  s.finals.sort();
  s.lows.sort();
  const counts = new Int32Array(c.years + 1);
  for (let p = 0; p < PATHS; p += 1) if (s.failAt[p] >= 0) counts[s.failAt[p]] += 1;
  let holdsTo = plan.endAge;
  let total = 0;
  for (let t = 0; t <= c.years; t += 1) {
    total += counts[t];
    if (total >= PATHS * 0.1) {
      holdsTo = plan.age + t;
      break;
    }
  }
  return {
    scenario,
    success: c.reached / PATHS,
    finalMid: quantile(s.finals, 0.5),
    finalLow: quantile(s.finals, 0.1),
    lowIncome: quantile(s.lows, 0.1),
    holdsTo,
    cutShare: c.cutPaths / PATHS,
  };
}

/** Share of markets that fund the plan. The cheapest run, used by the sensitivity and spending searches. */
function successOf(plan: Plan, draws: Draws, scenario: ScenarioId): number {
  return core(plan, draws, scenario, Level.Success).reached / PATHS;
}

function summaryOf(plan: Plan, draws: Draws, scenario: ScenarioId): Summary {
  return summarize(plan, scenario, core(plan, draws, scenario, Level.Summary));
}

function outcomeOf(plan: Plan, draws: Draws, scenario: ScenarioId): Outcome {
  const startedAt = performance.now();
  const c = core(plan, draws, scenario, Level.Full);
  const summary = summarize(plan, scenario, c);
  const s = scratch();
  const points = c.years + 1;
  const p10 = new Float64Array(points);
  const p25 = new Float64Array(points);
  const p50 = new Float64Array(points);
  const p75 = new Float64Array(points);
  const p90 = new Float64Array(points);
  for (let t = 0; t < points; t += 1) {
    const column = s.balance.subarray(t * PATHS, (t + 1) * PATHS);
    column.sort();
    p10[t] = quantile(column, 0.1);
    p25[t] = quantile(column, 0.25);
    p50[t] = quantile(column, 0.5);
    p75[t] = quantile(column, 0.75);
    p90[t] = quantile(column, 0.9);
  }
  const onTrack = new Float64Array(points);
  const fails = new Int32Array(points);
  for (let p = 0; p < PATHS; p += 1) if (s.failAt[p] >= 0) fails[s.failAt[p]] += 1;
  let fallen = 0;
  for (let t = 0; t < points; t += 1) {
    onTrack[t] = 1 - fallen / PATHS;
    fallen += fails[t];
  }
  const retired = c.years - c.retireAt;
  const pension = new Float64Array(retired);
  const spendMid = new Float64Array(retired);
  const spendLow = new Float64Array(retired);
  for (let r = 0; r < retired; r += 1) {
    const column = s.spend.subarray(r * PATHS, (r + 1) * PATHS);
    column.sort();
    pension[r] = s.pension[c.retireAt + r];
    spendMid[r] = quantile(column, 0.5);
    spendLow[r] = quantile(column, 0.1);
  }
  return {
    ...summary,
    age: plan.age,
    retireAge: plan.age + c.retireAt,
    endAge: plan.age + c.years,
    pensionAge: plan.pensionAge,
    spending: plan.spending,
    rule: plan.rule,
    p10,
    p25,
    p50,
    p75,
    p90,
    deflator: c.deflator,
    pension,
    spendMid,
    spendLow,
    finals: s.finals.slice(),
    onTrack,
    atRetire: p50[c.retireAt],
    ms: performance.now() - startedAt,
  };
}

/** The highest spending that still funds the plan in 90% of markets, by bisection. */
function sustainable(plan: Plan, draws: Draws, scenario: ScenarioId): number {
  const at = (spending: number) => successOf({ ...plan, spending }, draws, scenario);
  let lo = 0;
  let hi = Math.max(plan.spending * 2.5, 120_000);
  if (at(hi) >= SAFE_ODDS) return hi;
  for (let i = 0; i < 13; i += 1) {
    const mid = (lo + hi) / 2;
    if (at(mid) >= SAFE_ODDS) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo / 500) * 500;
}

/* ---------- Sensitivity ---------- */

interface Lever {
  key: PlanKey;
  label: string;
  short: string;
  step: number;
  /** Relative step as a share of the current value, with `step` as the minimum. */
  share?: number;
  text: (value: number) => string;
}

const LEVERS: Lever[] = [
  { key: "retireAge", label: "Retirement age", short: "Retire at", step: 2, text: (v) => `Retire at ${v}` },
  { key: "spending", label: "Spending", short: "Spending", step: 2_000, share: 0.1, text: (v) => `Spend ${money(v)} a year` },
  { key: "monthly", label: "Monthly saving", short: "Saving", step: 500, text: (v) => `Save ${dollars(v)} a month` },
  { key: "savings", label: "Savings today", short: "Savings", step: 50_000, share: 0.25, text: (v) => `${money(v)} saved today` },
  { key: "stocksLater", label: "Stocks at retirement", short: "Stocks later", step: 20, text: (v) => `${v}% stocks at retirement` },
  { key: "stocksNow", label: "Stocks today", short: "Stocks now", step: 20, text: (v) => `${v}% stocks today` },
  { key: "fee", label: "Fees", short: "Fees", step: 0.5, text: (v) => `Fees ${v.toFixed(2)}% a year` },
  { key: "inflation", label: "Inflation", short: "Inflation", step: 1, text: (v) => `Inflation ${v.toFixed(1)}%` },
  { key: "pension", label: "Pension", short: "Pension", step: 5_000, share: 0.25, text: (v) => `Pension ${money(v)} a year` },
  { key: "pensionAge", label: "Pension age", short: "Pension age", step: 2, text: (v) => `Pension from ${v}` },
  { key: "endAge", label: "Plan to age", short: "Plan to", step: 5, text: (v) => `Plan to age ${v}` },
];

export interface TornadoRow {
  key: PlanKey;
  label: string;
  short: string;
  lowText: string;
  highText: string;
  low: number;
  high: number;
}

/** The plan variants the sensitivity chart re-runs, one lower and one higher setting per input. */
function leverVariants(plan: Plan): { lever: Lever; low: Plan; high: Plan }[] {
  return LEVERS.map((lever) => {
    const value = plan[lever.key];
    const step = lever.share ? Math.max(lever.step, value * lever.share) : lever.step;
    const range = RANGES[lever.key];
    const snap = (x: number) => Math.round(x / range.step) * range.step;
    const low = normalize({ ...plan, [lever.key]: clamp(snap(value - step), range.min, range.max) }, lever.key);
    const high = normalize({ ...plan, [lever.key]: clamp(snap(value + step), range.min, range.max) }, lever.key);
    return { lever, low, high };
  });
}

/* ---------- The pipeline the worker runs ---------- */

export interface Request {
  key: string;
  seed: number;
  scenario: ScenarioId;
  plan: Plan;
  planB: Plan;
}

export type Reply =
  | { key: string; kind: "main"; base: Outcome; active: Outcome | null }
  | { key: string; kind: "stress"; rows: Summary[] }
  | { key: string; kind: "compare"; outcome: Outcome }
  | { key: string; kind: "safe"; spending: number }
  | { key: string; kind: "tornado"; base: number; rows: TornadoRow[] };

/** The headline results, cheap enough to compute on every slider move. */
export function mainReply(req: Request): Reply & { kind: "main" } {
  const draws = drawsFor(req.seed);
  const base = outcomeOf(req.plan, draws, "base");
  const active = req.scenario === "base" ? null : outcomeOf(req.plan, draws, req.scenario);
  return { key: req.key, kind: "main", base, active };
}

/**
 * Runs every stage for one request, yielding between stages so a newer request can take over.
 * `stale` returns true once a newer request is waiting.
 */
export async function runPipeline(req: Request, send: (reply: Reply) => void, stale: () => boolean, pause: () => Promise<void>): Promise<void> {
  const draws = drawsFor(req.seed);
  send(mainReply(req));
  await pause();
  if (stale()) return;

  send({ key: req.key, kind: "stress", rows: SCENARIOS.map((s) => summaryOf(req.plan, draws, s.id)) });
  await pause();
  if (stale()) return;

  send({ key: req.key, kind: "compare", outcome: outcomeOf(req.planB, draws, req.scenario) });
  await pause();
  if (stale()) return;

  send({ key: req.key, kind: "safe", spending: sustainable(req.plan, draws, req.scenario) });
  await pause();
  if (stale()) return;

  const base = successOf(req.plan, draws, req.scenario);
  const rows: TornadoRow[] = [];
  for (const { lever, low, high } of leverVariants(req.plan)) {
    rows.push({
      key: lever.key,
      label: lever.label,
      short: lever.short,
      lowText: lever.text(low[lever.key]),
      highText: lever.text(high[lever.key]),
      low: successOf(low, draws, req.scenario),
      high: successOf(high, draws, req.scenario),
    });
    await pause();
    if (stale()) return;
  }
  const spread = (row: TornadoRow) => Math.abs(row.high - base) + Math.abs(row.low - base);
  rows.sort((a, b) => spread(b) - spread(a));
  send({ key: req.key, kind: "tornado", base, rows });
}

/* ---------- Survival ---------- */

/** Share of people alive at `age` who live to `to`, from the SSA's period life table. */
export function survival(sex: "male" | "female", age: number, to: number): number {
  const lives = LIVES[sex];
  const at = (a: number) => lives[Math.max(0, Math.min(lives.length - 1, Math.round(a) - LIVES.from))];
  const from = at(age);
  return from > 0 ? at(to) / from : 0;
}

/* ---------- Formatting ---------- */

function trim(fixed: string): string {
  return fixed.replace(/\.?0+$/, "");
}

export function money(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e7) return `${sign}$${trim((abs / 1e6).toFixed(1))}M`;
  if (abs >= 1e6) return `${sign}$${trim((abs / 1e6).toFixed(2))}M`;
  if (abs >= 1e3) return `${sign}$${Math.round(abs / 1e3)}K`;
  return `${sign}$${Math.round(abs)}`;
}

export function dollars(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

/** A change in percentage points, with a true minus sign. */
export function points(delta: number): string {
  const v = Math.round(delta * 100);
  if (v === 0) return "no change";
  return `${v > 0 ? "+" : "−"}${Math.abs(v)} pts`;
}

function niceStep(raw: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= raw) ?? 10;
  return step * magnitude;
}

export interface Bin {
  from: number;
  to: number;
  count: number;
}

/** Bins final balances. The first bin holds the markets that ran out. */
export function histogram(sorted: Float64Array, scale: number, count = 16): { empty: number; bins: Bin[] } {
  let empty = 0;
  while (empty < sorted.length && sorted[empty] < 1_000) empty += 1;
  const top = Math.max(quantile(sorted, 0.95) * scale, 10_000);
  const step = niceStep(top / count);
  const bins: Bin[] = Array.from({ length: Math.max(1, Math.ceil(top / step)) }, (_, i) => ({ from: i * step, to: (i + 1) * step, count: 0 }));
  const last = bins.length - 1;
  for (let i = empty; i < sorted.length; i += 1) bins[Math.min(last, Math.floor((sorted[i] * scale) / step))].count += 1;
  return { empty, bins };
}
