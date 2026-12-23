import { rng } from "@/lib/data";
import { BOOK, REGIONS, SECTORS, STRATEGIES, type Spec } from "@/components/dashboards/HedgeFund.book";
import { FUND_CLOSES, FUND_DAYS, FUND_REPLAY } from "@/components/dashboards/HedgeFund.real";

/**
 * A simulated fund on a real market backdrop. Rates and dollar moves are real: each day's change in the ten-year
 * Treasury yield and in the euro against the dollar, from 2023 on. Equities, credit, crowding and the fund itself
 * are simulated, drawn so that they correlate with the real moves as the model assumes. Live sessions replay real
 * days from December 2026: the rates and dollar paths within a day are a model that ends on the real close.
 */

/** Real milliseconds per simulated minute: a trading day replays in about three minutes. */
export const TICK_MS = 500;
const SESSION = 390;
const OPEN = 9 * 60 + 30;
const WARM = 120;
const RF = 0.04;
const FEE = 0.025 / 252;
const NAV_CLOSE = 6412;
const SEED = 28;
const Z95 = 1.645;

const FACTORS = ["eq", "rates", "credit", "usd", "crowd"] as const;
type Factor = (typeof FACTORS)[number];
type Vec = Record<Factor, number>;
type Rand = () => number;

const SIGMA: Vec = { eq: 0.0095, rates: 0.0006, credit: 0.0003, usd: 0.0045, crowd: 0.0032 };
const CORR = [
  [1, 0.25, -0.6, -0.3, 0.2],
  [0.25, 1, -0.2, 0.2, 0],
  [-0.6, -0.2, 1, 0.2, -0.2],
  [-0.3, 0.2, 0.2, 1, 0],
  [0.2, 0, -0.2, 0, 1],
];

function cholesky(m: number[][]): number[][] {
  const n = m.length;
  const l = m.map(() => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = m[i][j];
      for (let k = 0; k < j; k++) s -= l[i][k] * l[j][k];
      l[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / l[j][j];
    }
  }
  return l;
}

/** The same correlations with the two real factors first, so the others can be drawn given them. */
const REAL_FIRST: Factor[] = ["rates", "usd", "eq", "credit", "crowd"];
const CHOL_REAL = cholesky(REAL_FIRST.map((a) => REAL_FIRST.map((b) => CORR[FACTORS.indexOf(a)][FACTORS.indexOf(b)])));

const zero = (): Vec => ({ eq: 0, rates: 0, credit: 0, usd: 0, crowd: 0 });
const dot = (a: Vec, b: Vec) => FACTORS.reduce((t, f) => t + a[f] * b[f], 0);

function gauss(r: Rand): number {
  const u = Math.max(r(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/**
 * A factor move given the real rates and dollar moves: those two are kept as they are, and equities, credit and
 * crowding are drawn from their distribution given them.
 */
function drawGiven(r: Rand, scale: number, rates: number, usd: number): Vec {
  const L = CHOL_REAL;
  const w0 = rates / SIGMA.rates / scale / L[0][0];
  const w1 = (usd / SIGMA.usd / scale - L[1][0] * w0) / L[1][1];
  const w = [w0, w1, gauss(r), gauss(r), gauss(r)];
  const out = zero();
  out.rates = rates;
  out.usd = usd;
  for (let i = 2; i < 5; i++) {
    let x = 0;
    for (let k = 0; k <= i; k++) x += L[i][k] * w[k];
    out[REAL_FIRST[i]] = x * SIGMA[REAL_FIRST[i]] * scale;
  }
  return out;
}

/* Real days ------------------------------------------------------------------------------------------- */

const pad2 = (n: number) => String(n).padStart(2, "0");
const DATES: string[] = (() => {
  const [y, m, d] = FUND_DAYS.first.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d));
  const out = [FUND_DAYS.first];
  for (const g of FUND_DAYS.gaps) {
    at.setUTCDate(at.getUTCDate() + Number(g));
    out.push(`${at.getUTCFullYear()}-${pad2(at.getUTCMonth() + 1)}-${pad2(at.getUTCDate())}`);
  }
  return out;
})();
const REPLAY = Math.max(2, DATES.indexOf(FUND_REPLAY));
/** Days of history before the replay starts. */
const HISTORY = REPLAY;

/** The real backdrop: the ten-year and two-year yields in percent, the euro in dollars and Brent in dollars. */
interface Macro {
  ust10: number;
  ust2: number;
  eur: number;
  brent: number;
}
const MACRO_KEYS = ["ust10", "ust2", "eur", "brent"] as const;
const SCALE: Record<(typeof MACRO_KEYS)[number], number> = { ust10: 100, ust2: 100, eur: 10000, brent: 100 };
const macroAt = (day: number): Macro =>
  Object.fromEntries(MACRO_KEYS.map((k) => [k, FUND_CLOSES[k][Math.max(0, Math.min(DATES.length - 1, day))] / SCALE[k]])) as unknown as Macro;

/** The real rates and dollar factor moves from one day's close to the next: yields in decimals, the dollar as a log change. */
function realMove(from: Macro, to: Macro): { rates: number; usd: number } {
  return { rates: (to.ust10 - from.ust10) / 100, usd: -Math.log(to.eur / from.eur) };
}

/** Usual daily move of each backdrop series in the year before the replay, for the intraday paths. */
const MACRO_SIGMA: Macro = (() => {
  const out = {} as Macro;
  for (const k of MACRO_KEYS) {
    const xs: number[] = [];
    for (let i = Math.max(1, REPLAY - 252); i < REPLAY; i++) {
      const a = macroAt(i - 1)[k];
      const b = macroAt(i)[k];
      xs.push(k === "eur" || k === "brent" ? Math.log(b / a) : b - a);
    }
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    out[k] = Math.sqrt(xs.reduce((t, x) => t + (x - m) ** 2, 0) / (xs.length - 1));
  }
  return out;
})();

function load(s: Spec, sign: number): Vec {
  return { eq: s.beta, rates: -s.dur, credit: -s.sdur, usd: -s.fx, crowd: sign * s.crowd };
}

export type ScenarioId = "live" | "eq" | "rates" | "usd" | "credit";

export interface Scenario {
  id: Exclude<ScenarioId, "live">;
  label: string;
  shock: Vec;
  vol: number;
}

export const SCENARIOS: Scenario[] = [
  { id: "eq", label: "Equity −10%", shock: { eq: -0.1, rates: -0.0015, credit: 0.0035, usd: 0.02, crowd: -0.03 }, vol: 1.6 },
  { id: "rates", label: "Rates +100bp", shock: { eq: -0.03, rates: 0.01, credit: 0.001, usd: 0.015, crowd: -0.01 }, vol: 1.25 },
  { id: "usd", label: "USD +5%", shock: { eq: -0.015, rates: 0.0005, credit: 0.0005, usd: 0.05, crowd: 0 }, vol: 1.2 },
  { id: "credit", label: "Credit +50bp", shock: { eq: -0.04, rates: -0.001, credit: 0.005, usd: 0.01, crowd: -0.015 }, vol: 1.3 },
];

export const scenarioOf = (id: ScenarioId) => SCENARIOS.find((s) => s.id === id) ?? null;

export interface Pos {
  spec: Spec;
  mv: number;
  price: number;
  prev: number;
  pnl: number;
  mtd: number;
}

export interface Day {
  date: string;
  fund: number;
  bench: number;
  ret: number;
  bret: number;
  contrib: number[];
  nav: number;
  gross: number;
  net: number;
  var95: number;
}

export interface Sample {
  minute: number;
  pnl: number;
  beta: number;
}

export interface Fund {
  days: Day[];
  dd: number[];
  hwm: number;
  book: Pos[];
  date: string;
  minute: number;
  navOpen: number;
  betaOpen: number;
  cum: Vec;
  samples: Sample[];
  /** The replayed day as an index into the real days, the day before's close, the day's close and now. */
  day: number;
  prev: Macro;
  target: Macro;
  now: Macro;
  tick: number;
  session: number;
}

const DRIFT = new Map(
  STRATEGIES.map((s) => {
    const gross = BOOK.filter((b) => b.strategy === s.id).reduce((t, b) => t + Math.abs(b.weight), 0);
    return [s.id, (s.alloc * s.alpha) / 252 / gross];
  }),
);

const EXPO = STRATEGIES.map((s) => {
  const rows = BOOK.filter((b) => b.strategy === s.id);
  const e = zero();
  rows.forEach((p) => {
    const l = load(p, Math.sign(p.weight));
    FACTORS.forEach((f) => {
      e[f] += p.weight * l[f];
    });
  });
  const idio = Math.sqrt(rows.reduce((t, p) => t + (p.weight * p.idio) ** 2, 0));
  return { e, idio, alpha: (s.alloc * s.alpha) / 252 };
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function dayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function clock(minute: number): string {
  const t = OPEN + minute;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

const STRESS_WINDOWS = [
  [HISTORY - 760, 16],
  [HISTORY - 430, 14],
  [HISTORY - 170, 12],
];

function inStress(t: number): boolean {
  return STRESS_WINDOWS.some(([s, n]) => t >= s && t < s + n);
}

function walk(r: Rand, n: number, keep: number, size: number): number[] {
  const out: number[] = [];
  let x = 0;
  for (let i = 0; i < n; i++) {
    x = x * keep + gauss(r) * size;
    out.push(x);
  }
  const last = out[n - 1];
  return out.map((v) => v - last);
}

function history(r: Rand, now: Snapshot): Day[] {
  const dates = DATES.slice(0, HISTORY);
  const scales: number[] = [];
  const raw: { ret: number; bret: number; contrib: number[] }[] = [{ ret: 0, bret: 0, contrib: STRATEGIES.map(() => 0) }];
  let calm = 0;
  scales.push(1);
  for (let t = 1; t < HISTORY; t++) {
    const stress = inStress(t);
    calm = calm * 0.97 + gauss(r) * 0.05;
    const scale = stress ? 2.1 : 0.95 + Math.abs(calm);
    scales.push(scale);
    const real = realMove(macroAt(t - 1), macroAt(t));
    const f = drawGiven(r, scale, real.rates, real.usd);
    f.eq += stress ? -0.004 : 0.00048;
    f.crowd += stress ? -0.0015 : 0;
    f.credit += stress ? 0.00012 : 0;
    const contrib = EXPO.map((x) => dot(x.e, f) + x.idio * Math.sqrt(scale) * gauss(r) + x.alpha * (stress ? 0.2 : 1));
    raw.push({ ret: contrib.reduce((a, b) => a + b, 0) - FEE, bret: f.eq, contrib });
  }
  const grossWalk = walk(r, HISTORY, 0.96, 0.012);
  const netWalk = walk(r, HISTORY, 0.95, 0.012);
  const varWalk = walk(r, HISTORY, 0.95, 0.03);
  let fund = 100;
  let bench = 100;
  const levels = raw.map((x) => {
    fund *= 1 + x.ret;
    bench *= 1 + x.bret;
    return { fund, bench };
  });
  const end = levels[HISTORY - 1].fund;
  const scaleEnd = scales[HISTORY - 1];
  return raw.map((x, i) => ({
    date: dates[i],
    fund: levels[i].fund,
    bench: levels[i].bench,
    ret: x.ret,
    bret: x.bret,
    contrib: x.contrib,
    nav: (NAV_CLOSE * levels[i].fund) / end,
    gross: now.gross * (1 + grossWalk[i]),
    net: now.net + netWalk[i],
    var95: now.var95 * Math.sqrt(scales[i] / scaleEnd) * (1 + varWalk[i]),
  }));
}

function drawdowns(days: Day[]): number[] {
  let peak = -Infinity;
  return days.map((d) => {
    peak = Math.max(peak, d.fund);
    return d.fund / peak - 1;
  });
}

/** Positions whose price is a real series: they open on the day before's close and follow the replayed path. */
const REAL_PRICE: Record<string, keyof Macro> = { EURUSD: "eur", BRENT: "brent" };
const realPrices = (m: Macro) => new Map(Object.entries(REAL_PRICE).map(([id, k]) => [id, m[k]]));

function openBook(nav: number, prices: Map<string, number>, mtd: Map<string, number>): Pos[] {
  return BOOK.map((spec) => {
    const price = prices.get(spec.id) ?? spec.price;
    return { spec, mv: spec.weight * nav, price, prev: price, pnl: 0, mtd: mtd.get(spec.id) ?? 0 };
  });
}

const betaOf = (book: Pos[]) => book.reduce((t, p) => t + p.mv * p.spec.beta, 0);

function seedMtd(r: Rand, days: Day[], today: string): Map<string, number> {
  const month = today.slice(0, 7);
  const out = new Map<string, number>();
  STRATEGIES.forEach((s, si) => {
    let total = 0;
    for (let i = days.length - 1; i > 0 && days[i].date.slice(0, 7) === month; i--) total += days[i].contrib[si] * days[i - 1].nav;
    const rows = BOOK.filter((b) => b.strategy === s.id);
    const gross = rows.reduce((t, b) => t + Math.abs(b.weight), 0);
    const noise = rows.map((b) => gauss(r) * Math.abs(b.weight) * NAV_CLOSE * 0.006);
    const noiseSum = noise.reduce((a, b) => a + b, 0);
    rows.forEach((b, i) => {
      const share = Math.abs(b.weight) / gross;
      out.set(b.id, total * share + noise[i] - noiseSum * share);
    });
  });
  return out;
}

export function createFund(): { fund: Fund; rand: Rand } {
  const rand = rng(SEED);
  const date = DATES[REPLAY];
  const prev = macroAt(REPLAY - 1);
  const initial = openBook(NAV_CLOSE, realPrices(prev), new Map());
  const days = history(rand, snapshot(initial, NAV_CLOSE));
  const book = openBook(NAV_CLOSE, realPrices(prev), seedMtd(rand, days, date));
  const dd = drawdowns(days);
  let fund: Fund = {
    days,
    dd,
    hwm: Math.max(...days.map((x) => x.nav)),
    book,
    date,
    minute: 0,
    navOpen: NAV_CLOSE,
    betaOpen: betaOf(book),
    cum: zero(),
    samples: [{ minute: 0, pnl: 0, beta: 0 }],
    day: REPLAY,
    prev,
    target: macroAt(REPLAY),
    now: prev,
    tick: 0,
    session: 0,
  };
  for (let i = 0; i < WARM; i++) fund = step(fund, rand);
  return { fund, rand };
}

const TICK_SCALE = 1 / Math.sqrt(SESSION);

/** One minute of the backdrop: each series on a bridge from where it is to the day's real close. */
function bridge(f: Fund, r: Rand): Macro {
  const left = SESSION - f.minute;
  const out = {} as Macro;
  for (const k of MACRO_KEYS) {
    const log = k === "eur" || k === "brent";
    const x = log ? Math.log(f.now[k]) : f.now[k];
    const t = log ? Math.log(f.target[k]) : f.target[k];
    const next = left <= 1 ? t : x + (t - x) / left + MACRO_SIGMA[k] * TICK_SCALE * Math.sqrt((left - 1) / left) * gauss(r);
    out[k] = log ? Math.exp(next) : next;
  }
  return out;
}

export function step(f: Fund, r: Rand): Fund {
  if (f.minute >= SESSION) return roll(f);
  const now = bridge(f, r);
  const real = realMove(f.now, now);
  const move = drawGiven(r, TICK_SCALE, real.rates, real.usd);
  move.eq += 0.00036 / SESSION;
  const book = f.book.map((p) => {
    const sign = p.mv < 0 ? -1 : 1;
    const real = REAL_PRICE[p.spec.id];
    const dp = real ? now[real] / p.price - 1 : dot(load(p.spec, sign), move) + p.spec.idio * TICK_SCALE * gauss(r) + (sign * (DRIFT.get(p.spec.strategy) ?? 0)) / SESSION;
    const pnl = p.mv * dp;
    return { ...p, mv: p.mv + pnl, price: p.price * (1 + dp), pnl: p.pnl + pnl };
  });
  const cum = zero();
  FACTORS.forEach((k) => {
    cum[k] = f.cum[k] + move[k];
  });
  const minute = f.minute + 1;
  const pnl = book.reduce((t, p) => t + p.pnl, 0);
  return {
    ...f,
    book,
    cum,
    minute,
    now,
    tick: f.tick + 1,
    samples: [...f.samples, { minute, pnl, beta: f.betaOpen * cum.eq }],
  };
}

function roll(f: Fund): Fund {
  // The replay has reached the last real day: start it again.
  if (f.day + 1 >= DATES.length) {
    const fresh = createFund().fund;
    return { ...fresh, tick: f.tick + 1, session: f.session + 1 };
  }
  const pnl = f.book.reduce((t, p) => t + p.pnl, 0);
  const ret = pnl / f.navOpen - FEE;
  const nav = f.navOpen * (1 + ret);
  const last = f.days[f.days.length - 1];
  const snap = snapshot(f.book, f.navOpen + pnl);
  const day: Day = {
    date: f.date,
    fund: last.fund * (1 + ret),
    bench: last.bench * (1 + f.cum.eq),
    ret,
    bret: f.cum.eq,
    contrib: STRATEGIES.map((s) => f.book.filter((p) => p.spec.strategy === s.id).reduce((t, p) => t + p.pnl, 0) / f.navOpen),
    nav,
    gross: snap.gross,
    net: snap.net,
    var95: snap.var95,
  };
  const days = [...f.days, day];
  const next = DATES[f.day + 1];
  const sameMonth = next.slice(0, 7) === f.date.slice(0, 7);
  const prices = new Map(f.book.map((p) => [p.spec.id, p.price]));
  const mtd = new Map(f.book.map((p) => [p.spec.id, sameMonth ? p.mtd + p.pnl : 0]));
  const book = openBook(nav, prices, mtd);
  return {
    ...f,
    days,
    dd: drawdowns(days),
    hwm: Math.max(f.hwm, nav),
    book,
    date: next,
    minute: 0,
    navOpen: nav,
    betaOpen: betaOf(book),
    cum: zero(),
    samples: [{ minute: 0, pnl: 0, beta: 0 }],
    day: f.day + 1,
    prev: macroAt(f.day),
    target: macroAt(f.day + 1),
    now: macroAt(f.day),
    tick: f.tick + 1,
    session: f.session + 1,
  };
}

export interface Expo {
  long: number;
  short: number;
  net: number;
}

export interface Snapshot {
  nav: number;
  gross: number;
  long: number;
  short: number;
  net: number;
  beta: number;
  var95: number;
  largest: { name: string; value: number };
  sector: { name: string; value: number };
  liquid: number;
  bySector: Expo[];
  byStrategy: Expo[];
  byRegion: Expo[];
}

const RISK_ASSETS = new Set(["Equity", "Credit", "Index"]);
const SINGLE_NAMES = new Set(["Equity", "Credit"]);
const isName = (p: Pos) => SINGLE_NAMES.has(p.spec.asset) && p.spec.sector !== "Index & baskets";

function expo(rows: Pos[], nav: number): Expo {
  const long = rows.reduce((t, p) => t + Math.max(p.mv, 0), 0) / nav;
  const short = rows.reduce((t, p) => t + Math.min(p.mv, 0), 0) / nav;
  return { long, short, net: long + short };
}

export function snapshot(book: Pos[], nav: number, volMult = 1): Snapshot {
  const grossUsd = book.reduce((t, p) => t + Math.abs(p.mv), 0);
  const risk = book.filter((p) => RISK_ASSETS.has(p.spec.asset));
  const e = zero();
  let idio = 0;
  book.forEach((p) => {
    const w = p.mv / nav;
    const l = load(p.spec, p.mv < 0 ? -1 : 1);
    FACTORS.forEach((f) => {
      e[f] += w * l[f];
    });
    idio += (w * p.spec.idio) ** 2;
  });
  let variance = idio;
  FACTORS.forEach((f, i) => {
    FACTORS.forEach((g, j) => {
      variance += e[f] * e[g] * SIGMA[f] * SIGMA[g] * CORR[i][j];
    });
  });
  const bySector = SECTORS.map((s) => expo(book.filter((p) => p.spec.sector === s), nav));
  const sectorIndex = bySector.slice(0, -1).reduce((best, x, i, all) => (Math.abs(x.net) > Math.abs(all[best].net) ? i : best), 0);
  const names = book.filter(isName);
  const top = names.reduce((best, p) => (Math.abs(p.mv) > Math.abs(best.mv) ? p : best), names[0]);
  const all = expo(risk, nav);
  return {
    nav,
    gross: grossUsd / nav,
    long: book.reduce((t, p) => t + Math.max(p.mv, 0), 0) / nav,
    short: book.reduce((t, p) => t + Math.min(p.mv, 0), 0) / nav,
    net: all.net,
    beta: e.eq,
    var95: Z95 * Math.sqrt(variance) * volMult,
    largest: { name: top.spec.id, value: Math.abs(top.mv) / nav },
    sector: { name: SECTORS[sectorIndex], value: bySector[sectorIndex].net },
    liquid: book.filter((p) => p.spec.days <= 5).reduce((t, p) => t + Math.abs(p.mv), 0) / grossUsd,
    bySector,
    byStrategy: STRATEGIES.map((s) => expo(book.filter((p) => p.spec.strategy === s.id), nav)),
    byRegion: REGIONS.map((g) => expo(risk.filter((p) => p.spec.region === g.id), nav)),
  };
}

export interface Shock {
  book: Pos[];
  pnl: number;
  byStrategy: number[];
  byPos: number[];
}

export function shock(book: Pos[], sc: Scenario): Shock {
  const byPos = book.map((p) => p.mv * dot(load(p.spec, p.mv < 0 ? -1 : 1), sc.shock));
  const next = book.map((p, i) => ({ ...p, mv: p.mv + byPos[i], price: p.price * (1 + byPos[i] / (p.mv || 1)), pnl: p.pnl + byPos[i] }));
  return {
    book: next,
    pnl: byPos.reduce((a, b) => a + b, 0),
    byStrategy: STRATEGIES.map((s) => byPos.reduce((t, v, i) => t + (book[i].spec.strategy === s.id ? v : 0), 0)),
    byPos,
  };
}

export type Status = "ok" | "warn" | "breach";

export interface Limit {
  id: string;
  label: string;
  value: number;
  limit: number;
  warn: number;
  kind: "max" | "min";
  unit: "%" | "x";
  digits: number;
  note: string;
  util: number;
  status: Status;
}

type LimitInput = Omit<Limit, "util" | "status">;

function rate(l: LimitInput): Limit {
  const util = l.kind === "max" ? l.value / l.limit : l.limit / Math.max(l.value, 1e-9);
  const status: Status =
    l.kind === "max" ? (l.value >= l.limit ? "breach" : l.value >= l.warn ? "warn" : "ok") : l.value <= l.limit ? "breach" : l.value <= l.warn ? "warn" : "ok";
  return { ...l, util, status };
}

export function limits(s: Snapshot, drawdown: number, worst: { label: string; value: number }): Limit[] {
  return [
    { id: "var", label: "VaR 95% (1 day)", value: s.var95 * 100, limit: 0.65, warn: 0.52, kind: "max" as const, unit: "%" as const, digits: 2, note: "% of NAV" },
    { id: "lev", label: "Gross leverage", value: s.gross, limit: 3.75, warn: 3, kind: "max" as const, unit: "x" as const, digits: 2, note: "x NAV" },
    { id: "net", label: "Net exposure", value: Math.abs(s.net) * 100, limit: 50, warn: 40, kind: "max" as const, unit: "%" as const, digits: 1, note: "Risk assets" },
    { id: "name", label: "Largest single name", value: s.largest.value * 100, limit: 5, warn: 4, kind: "max" as const, unit: "%" as const, digits: 1, note: s.largest.name },
    { id: "sector", label: "Largest sector net", value: Math.abs(s.sector.value) * 100, limit: 15, warn: 12, kind: "max" as const, unit: "%" as const, digits: 1, note: s.sector.name },
    { id: "dd", label: "Drawdown from peak", value: Math.abs(Math.min(drawdown, 0)) * 100, limit: 7.5, warn: 5, kind: "max" as const, unit: "%" as const, digits: 2, note: "Cut at 5%" },
    { id: "liq", label: "Illiquid beyond 5 days", value: (1 - s.liquid) * 100, limit: 20, warn: 15, kind: "max" as const, unit: "%" as const, digits: 1, note: "Share of gross" },
    { id: "stress", label: "Worst stress loss", value: Math.abs(Math.min(worst.value, 0)) * 100, limit: 3, warn: 2.4, kind: "max" as const, unit: "%" as const, digits: 2, note: worst.label },
  ].map(rate);
}

export type RangeId = "1M" | "3M" | "6M" | "YTD" | "1Y" | "SI";
export const RANGES: RangeId[] = ["1M", "3M", "6M", "YTD", "1Y", "SI"];

function baseIndex(days: Day[], range: RangeId, today: string): number {
  const last = days.length - 1;
  const back = { "1M": 21, "3M": 63, "6M": 126, "1Y": 252 } as const;
  if (range === "SI") return 0;
  if (range === "YTD") return periodBase(days, today.slice(0, 4), 4);
  return Math.max(0, last - back[range]);
}

function periodBase(days: Day[], prefix: string, length: number): number {
  for (let i = days.length - 1; i >= 0; i--) if (days[i].date.slice(0, length) < prefix) return i;
  return 0;
}

function quarterKey(date: string): string {
  const m = Number(date.slice(5, 7));
  return `${date.slice(0, 4)}-${String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, "0")}`;
}

export function periodReturns(days: Day[], today: string) {
  const last = days[days.length - 1];
  const of = (i: number) => ({ fund: last.fund / days[i].fund - 1, bench: last.bench / days[i].bench - 1, base: i });
  return {
    mtd: of(periodBase(days, today.slice(0, 7), 7)),
    qtd: of(periodBase(days, quarterKey(today), 7)),
    ytd: of(periodBase(days, today.slice(0, 4), 4)),
    si: of(0),
  };
}

export interface Stats {
  ret: number;
  bret: number;
  excess: number;
  ann: number;
  vol: number;
  sharpe: number;
  sortino: number;
  maxdd: number;
  beta: number;
  corr: number;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(xs.length, 1);

function std(xs: number[]): number {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((t, x) => t + (x - m) ** 2, 0) / Math.max(xs.length - 1, 1));
}

function covar(a: number[], b: number[]): number {
  const ma = mean(a);
  const mb = mean(b);
  return a.reduce((t, x, i) => t + (x - ma) * (b[i] - mb), 0) / Math.max(a.length - 1, 1);
}

function correlation(a: number[], b: number[]): number {
  const d = std(a) * std(b);
  return d ? covar(a, b) / d : 0;
}

function sharpeOf(r: number[]): number {
  const v = std(r) * Math.sqrt(252);
  return v ? (mean(r) * 252 - RF) / v : 0;
}

function sortinoOf(r: number[]): number {
  const down = Math.sqrt(mean(r.map((x) => Math.min(x - RF / 252, 0) ** 2))) * Math.sqrt(252);
  return down ? (mean(r) * 252 - RF) / down : 0;
}

export function stats(days: Day[], dd: number[], from: number, to: number): Stats {
  const slice = days.slice(from + 1, to + 1);
  const r = slice.map((d) => d.ret);
  const b = slice.map((d) => d.bret);
  const ret = days[to].fund / days[from].fund - 1;
  const bret = days[to].bench / days[from].bench - 1;
  const bv = std(b) ** 2;
  return {
    ret,
    bret,
    excess: ret - bret,
    ann: (1 + ret) ** (252 / Math.max(to - from, 1)) - 1,
    vol: std(r) * Math.sqrt(252),
    sharpe: sharpeOf(r),
    sortino: sortinoOf(r),
    maxdd: Math.min(0, ...dd.slice(from, to + 1)),
    beta: bv ? covar(r, b) / bv : 0,
    corr: correlation(r, b),
  };
}

interface Point {
  index: number;
  date: string;
  fund: number;
  bench: number;
  dd: number;
}

export interface RangeView {
  range: RangeId;
  from: number;
  to: number;
  points: Point[];
  stats: Stats;
  contrib: number[];
  fee: number;
  strat: { ret: number; vol: number }[];
  corr: number[][];
}

export function rangeView(days: Day[], dd: number[], range: RangeId, today: string): RangeView {
  const to = days.length - 1;
  const from = baseIndex(days, range, today);
  const span = to - from;
  const stride = Math.max(1, Math.ceil(span / 280));
  const base = days[from];
  const points: Point[] = [];
  for (let i = from; i <= to; i += stride) points.push({ index: i, date: days[i].date, fund: (100 * days[i].fund) / base.fund, bench: (100 * days[i].bench) / base.bench, dd: dd[i] });
  if (points[points.length - 1].index !== to) points.push({ index: to, date: days[to].date, fund: (100 * days[to].fund) / base.fund, bench: (100 * days[to].bench) / base.bench, dd: dd[to] });
  const contrib = STRATEGIES.map(() => 0);
  let fee = 0;
  const series = STRATEGIES.map(() => [] as number[]);
  for (let i = from + 1; i <= to; i++) {
    const g = days[i - 1].fund / base.fund;
    days[i].contrib.forEach((c, s) => {
      contrib[s] += c * g;
      series[s].push(c / STRATEGIES[s].alloc);
    });
    fee += (days[i].contrib.reduce((a, b) => a + b, 0) - days[i].ret) * g;
  }
  const bench = days.slice(from + 1, to + 1).map((d) => d.bret);
  const all = [...series, bench];
  return {
    range,
    from,
    to,
    points,
    stats: stats(days, dd, from, to),
    contrib,
    fee,
    strat: series.map((s) => ({ ret: s.reduce((t, x) => t * (1 + x), 1) - 1, vol: std(s) * Math.sqrt(252) })),
    corr: all.map((a) => all.map((b) => correlation(a, b))),
  };
}

export interface Sparks {
  mtd: number[];
  qtd: number[];
  ytd: number[];
  sharpe: number[];
  sortino: number[];
  vol: number[];
  dd: number[];
  gross: number[];
  net: number[];
  lev: number[];
  var95: number[];
  beta: number[];
  nav: { date: string; nav: number }[];
}

function cumulative(days: Day[], from: number): number[] {
  return days.slice(from).map((d) => (d.fund / days[from].fund - 1) * 100);
}

function every<T>(xs: T[], n: number): T[] {
  const out = xs.filter((_, i) => (xs.length - 1 - i) % n === 0);
  return out;
}

export function sparks(days: Day[], dd: number[], today: string): Sparks {
  const last = days.length - 1;
  const start = Math.max(0, last - 252);
  const window = (n: number, fn: (r: number[], b: number[]) => number) => {
    const out: number[] = [];
    for (let i = start; i <= last; i += 5) {
      const s = days.slice(Math.max(1, i - n + 1), i + 1);
      out.push(fn(s.map((d) => d.ret), s.map((d) => d.bret)));
    }
    return out;
  };
  const p = periodReturns(days, today);
  const year = days.slice(start);
  return {
    mtd: cumulative(days, p.mtd.base),
    qtd: cumulative(days, p.qtd.base),
    ytd: every(cumulative(days, p.ytd.base), 2),
    sharpe: window(63, sharpeOf),
    sortino: window(63, sortinoOf),
    vol: window(21, (r) => std(r) * Math.sqrt(252) * 100),
    dd: every(dd.slice(start), 3).map((x) => x * 100),
    gross: every(year, 3).map((d) => (d.gross * d.nav) / 1000),
    net: every(year, 3).map((d) => d.net * 100),
    lev: every(year, 3).map((d) => d.gross),
    var95: every(year, 3).map((d) => d.var95 * 100),
    beta: window(63, (r, b) => {
      const v = std(b) ** 2;
      return v ? covar(r, b) / v : 0;
    }),
    nav: every(year, 3).map((d) => ({ date: d.date, nav: d.nav })),
  };
}

export const worstOf = (results: { label: string; value: number }[]) => results.reduce((w, x) => (x.value < w.value ? x : w), results[0]);
