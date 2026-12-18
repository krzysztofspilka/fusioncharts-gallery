import { rng } from "@/lib/data";

/** Daily history for the simulated securities. Bars are built the first time a security is asked for. */

export interface Bar {
  date: string;
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  sma20: number;
  sma50: number;
  upper: number;
  lower: number;
}

interface MarketEvent {
  date: string;
  t: number;
  kind: "earnings" | "dividend";
  title: string;
  detail: string;
}

export interface Market {
  symbol: string;
  name: string;
  sector: string;
  profile: string;
  volume: number;
  seed: number;
  bars: Bar[];
  events: MarketEvent[];
}

export type Group = "Technology" | "Health care" | "Financials" | "Energy" | "Industrials" | "Consumer" | "Utilities" | "Communication";

export const GROUPS: Group[] = ["Technology", "Health care", "Financials", "Energy", "Industrials", "Consumer", "Utilities", "Communication"];

export interface Security {
  symbol: string;
  name: string;
  sector: string;
  group: Group;
  profile: string;
  seed: number;
  start: number;
  drift: number;
  /** Daily volatility of the history, also used for the intraday walk. */
  vol: number;
  volume: number;
  eps: number;
  epsGrowth: number;
  dividend?: number;
  revert?: number;
  cycle?: number;
  late?: number;
  switchAt?: number;
  shock?: number;
  /** Sensitivity to the equity market. */
  beta: number;
  /** Return in percent for a 100 bp rise in the two-year yield. */
  rate: number;
  /** Market value in billions of dollars, used to size the sector map. */
  cap: number;
}

/** Every security on the desk. All names are fictional. */
export const SECURITIES: Security[] = [
  { symbol: "NOVA", name: "Nova Systems", sector: "Software", group: "Technology", profile: "Steady compounder", seed: 4101, start: 84, drift: 0.0011, vol: 0.011, volume: 3_400_000, dividend: 0.22, eps: 0.92, epsGrowth: 0.06, beta: 1.1, rate: -5, cap: 182 },
  { symbol: "QBYT", name: "Qubyte", sector: "Semiconductors", group: "Technology", profile: "Momentum", seed: 8812, start: 61, drift: 0.0019, vol: 0.027, volume: 14_600_000, eps: 0.41, epsGrowth: 0.11, beta: 1.5, rate: -6, cap: 240 },
  { symbol: "VYNT", name: "Vyntra Cloud", sector: "Software", group: "Technology", profile: "High growth", seed: 5511, start: 64, drift: 0.0012, vol: 0.024, volume: 6_800_000, eps: 0.35, epsGrowth: 0.09, beta: 1.35, rate: -8, cap: 72 },
  { symbol: "LMRA", name: "Lumora Devices", sector: "Hardware", group: "Technology", profile: "Quality", seed: 7720, start: 118, drift: 0.0007, vol: 0.016, volume: 5_100_000, dividend: 0.24, eps: 1.42, epsGrowth: 0.04, beta: 1.15, rate: -4, cap: 115 },
  { symbol: "KRYO", name: "Kryo Labs", sector: "Biotech", group: "Health care", profile: "Choppy", seed: 1977, start: 46, drift: 0, vol: 0.032, revert: 0.045, volume: 9_800_000, eps: -0.18, epsGrowth: 0.02, beta: 1.2, rate: -5, cap: 6 },
  { symbol: "HLXR", name: "Helixor", sector: "Biotech", group: "Health care", profile: "Binary events", seed: 5150, start: 27, drift: 0.0004, vol: 0.017, revert: 0.01, shock: 2.6, volume: 6_100_000, eps: -0.32, epsGrowth: 0.04, beta: 1, rate: -4, cap: 3 },
  { symbol: "CRDL", name: "Cordial Pharma", sector: "Pharma", group: "Health care", profile: "Defensive", seed: 3303, start: 118, drift: 0.0004, vol: 0.009, volume: 2_300_000, dividend: 0.62, eps: 1.88, epsGrowth: 0.02, beta: 0.6, rate: -1, cap: 95 },
  { symbol: "MRDX", name: "Meridex Bank", sector: "Banks", group: "Financials", profile: "Range-bound", seed: 9020, start: 39, drift: 0, vol: 0.013, revert: 0.035, volume: 11_200_000, dividend: 0.3, eps: 0.88, epsGrowth: 0.01, beta: 1.1, rate: 18, cap: 41 },
  { symbol: "BRMX", name: "Bramix Insurance", sector: "Insurance", group: "Financials", profile: "Income", seed: 3390, start: 71, drift: 0.0005, vol: 0.011, revert: 0.02, volume: 2_600_000, dividend: 0.55, eps: 1.61, epsGrowth: 0.03, beta: 0.8, rate: 12, cap: 33 },
  { symbol: "KSTV", name: "Kestova Capital", sector: "Asset managers", group: "Financials", profile: "Cyclical", seed: 8143, start: 44, drift: 0.0006, vol: 0.019, volume: 3_300_000, dividend: 0.28, eps: 0.82, epsGrowth: 0.04, beta: 1.25, rate: 0, cap: 19 },
  { symbol: "FJRD", name: "Fjord Energy", sector: "Energy", group: "Energy", profile: "Cyclical", seed: 7071, start: 74, drift: 0, vol: 0.016, revert: 0.06, cycle: 0.22, volume: 7_400_000, dividend: 0.52, eps: 1.35, epsGrowth: 0, beta: 0.9, rate: -1, cap: 64 },
  { symbol: "PYRL", name: "Pyralis Oil", sector: "Oil and gas", group: "Energy", profile: "Commodity", seed: 6262, start: 96, drift: 0.0002, vol: 0.017, revert: 0.04, cycle: 0.15, volume: 8_900_000, dividend: 0.82, eps: 2.1, epsGrowth: 0, beta: 0.95, rate: -1, cap: 88 },
  { symbol: "PLTX", name: "Pallatix Freight", sector: "Logistics", group: "Industrials", profile: "Structural decline", seed: 2718, start: 138, drift: -0.0013, vol: 0.019, volume: 5_200_000, dividend: 0.41, eps: 1.64, epsGrowth: -0.07, beta: 1, rate: -2, cap: 22 },
  { symbol: "ZENT", name: "Zenteq Robotics", sector: "Industrials", group: "Industrials", profile: "Breakout", seed: 4477, start: 33, drift: 0, late: 0.0034, switchAt: 330, vol: 0.018, revert: 0.03, volume: 4_800_000, eps: 0.22, epsGrowth: 0.08, beta: 1.3, rate: -4, cap: 9 },
  { symbol: "ORBT", name: "Orbita Aerospace", sector: "Aerospace", group: "Industrials", profile: "Trending", seed: 1234, start: 92, drift: 0.0009, vol: 0.018, volume: 3_900_000, eps: 1.02, epsGrowth: 0.04, beta: 1.05, rate: -2, cap: 48 },
  { symbol: "LUXA", name: "Luxara Hotels", sector: "Leisure", group: "Consumer", profile: "Recovery", seed: 3141, start: 71, drift: -0.0021, late: 0.0024, switchAt: 260, vol: 0.021, volume: 5_600_000, eps: 0.64, epsGrowth: 0.03, beta: 1.25, rate: -4, cap: 17 },
  { symbol: "CLRA", name: "Clarion Retail", sector: "Retail", group: "Consumer", profile: "Slow fade", seed: 2020, start: 58, drift: -0.0006, vol: 0.015, volume: 8_300_000, dividend: 0.15, eps: 0.77, epsGrowth: -0.03, beta: 1, rate: -3, cap: 12 },
  { symbol: "SOLE", name: "Solenne Apparel", sector: "Apparel", group: "Consumer", profile: "Volatile", seed: 6006, start: 22, drift: 0.0002, vol: 0.029, revert: 0.015, volume: 12_900_000, eps: 0.12, epsGrowth: 0.02, beta: 1.3, rate: -4, cap: 4 },
  { symbol: "HOLN", name: "Hollin Foods", sector: "Food", group: "Consumer", profile: "Defensive", seed: 1357, start: 49, drift: 0.0002, vol: 0.009, volume: 3_100_000, dividend: 0.34, eps: 0.93, epsGrowth: 0.02, beta: 0.55, rate: -2, cap: 36 },
  { symbol: "VRDA", name: "Verdana Power", sector: "Utilities", group: "Utilities", profile: "Low volatility", seed: 6620, start: 52, drift: 0.0003, vol: 0.007, revert: 0.02, volume: 1_900_000, dividend: 0.38, eps: 0.71, epsGrowth: 0.01, beta: 0.45, rate: -7, cap: 28 },
  { symbol: "BKMR", name: "Brookmere Water", sector: "Water", group: "Utilities", profile: "Bond-like", seed: 2468, start: 38, drift: 0.0003, vol: 0.008, revert: 0.02, volume: 1_400_000, dividend: 0.27, eps: 0.61, epsGrowth: 0.02, beta: 0.4, rate: -6, cap: 14 },
  { symbol: "TLVR", name: "Telvaro Media", sector: "Media", group: "Communication", profile: "Value", seed: 9191, start: 31, drift: -0.0003, vol: 0.02, revert: 0.02, volume: 7_700_000, eps: 0.38, epsGrowth: -0.01, beta: 1.05, rate: -3, cap: 26 },
  { symbol: "MNTR", name: "Mintara Games", sector: "Gaming", group: "Communication", profile: "High growth", seed: 4242, start: 26, drift: 0.0015, vol: 0.028, volume: 9_400_000, eps: 0.21, epsGrowth: 0.1, beta: 1.35, rate: -6, cap: 21 },
];

export const SYMBOLS = SECURITIES.map((s) => s.symbol);

export function securityIndex(symbol: string): number {
  return SYMBOLS.indexOf(symbol);
}

const SHOWN = 500;
const WARMUP = 60;
const END = new Date(2026, 11, 11);
const EARNINGS_EVERY = 63;
const EARNINGS_OFFSET = 38;
const DIVIDEND_LAG = 12;

const round = (n: number) => Math.round(n * 100) / 100;
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

let calendar: Date[] | null = null;

function tradingDays(): Date[] {
  if (calendar) return calendar;
  const days: Date[] = [];
  const d = new Date(END);
  while (days.length < SHOWN + WARMUP) {
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) days.push(new Date(d));
    d.setDate(d.getDate() - 1);
  }
  calendar = days.reverse();
  return calendar;
}

export function gaussian(rand: () => number): () => number {
  return () => {
    const u = Math.max(rand(), 1e-9);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function quarterName(d: Date): string {
  const q = Math.floor(d.getMonth() / 3);
  return q === 0 ? `Q4 ${d.getFullYear() - 1}` : `Q${q} ${d.getFullYear()}`;
}

function build(spec: Security, days: Date[]): Market {
  const z = gaussian(rng(spec.seed));
  const total = days.length;
  const div = spec.dividend ?? 0;
  const raw: { o: number; h: number; l: number; c: number; v: number }[] = [];
  const events: MarketEvent[] = [];
  let prev = spec.start;
  let anchor = Math.log(spec.start);
  let eps = spec.eps;

  for (let i = 0; i < total; i += 1) {
    const earnings = i % EARNINGS_EVERY === EARNINGS_OFFSET;
    const dividend = div > 0 && i % EARNINGS_EVERY === (EARNINGS_OFFSET + DIVIDEND_LAG) % EARNINGS_EVERY;
    const drift = spec.switchAt !== undefined && i >= spec.switchAt ? (spec.late ?? spec.drift) : spec.drift;
    anchor += z() * spec.vol * 0.25 + drift;
    const level = spec.cycle ? Math.log(spec.start) + spec.cycle * Math.sin((2 * Math.PI * i) / 190) : anchor;
    const pull = spec.revert ? spec.revert * (level - Math.log(prev)) : drift;
    let gap = z() * spec.vol * 0.35;
    let surprise = 0;
    if (earnings) {
      surprise = z();
      gap += surprise * spec.vol * 3.2 * (spec.shock ?? 1);
    }
    const o = Math.max(1, prev * Math.exp(gap) - (dividend ? div : 0));
    const body = pull + z() * spec.vol * 0.85 + (earnings ? surprise * spec.vol * 0.8 : 0);
    const c = Math.max(1, o * Math.exp(body));
    const wick = spec.vol * (earnings ? 0.9 : 0.45);
    const h = Math.max(o, c) * (1 + Math.abs(z()) * wick);
    const l = Math.min(o, c) * (1 - Math.abs(z()) * wick);
    const move = Math.abs(Math.log(c / prev)) / spec.vol;
    const spike = earnings ? 2.8 * (spec.shock ?? 1) : dividend ? 1.5 : 1;
    const v = spec.volume * Math.exp(z() * 0.22) * (0.55 + 0.45 * move) * spike;
    raw.push({ o: round(o), h: round(h), l: round(l), c: round(c), v: Math.round(v) });

    if (earnings) {
      const estimate = eps * (1 + spec.epsGrowth);
      eps = estimate + surprise * Math.max(0.05, Math.abs(spec.eps)) * 0.08;
      if (i >= WARMUP) {
        events.push({
          date: iso(days[i]),
          t: days[i].getTime(),
          kind: "earnings",
          title: `${quarterName(days[i])} earnings`,
          detail: `EPS $${eps.toFixed(2)} vs $${estimate.toFixed(2)} est. ${eps >= estimate ? "Beat" : "Miss"}`,
        });
      }
    }
    if (i >= WARMUP && dividend) {
      events.push({ date: iso(days[i]), t: days[i].getTime(), kind: "dividend", title: "Ex-dividend", detail: `$${div.toFixed(2)} per share` });
    }
    prev = c;
  }

  const closes = raw.map((r) => r.c);
  const bars: Bar[] = [];
  for (let i = WARMUP; i < total; i += 1) {
    const w20 = closes.slice(i - 19, i + 1);
    const mid = mean(w20);
    const sd = Math.sqrt(mean(w20.map((x) => (x - mid) ** 2)));
    bars.push({
      date: iso(days[i]),
      t: days[i].getTime(),
      ...raw[i],
      sma20: round(mid),
      sma50: round(mean(closes.slice(i - 49, i + 1))),
      upper: round(mid + 2 * sd),
      lower: round(mid - 2 * sd),
    });
  }

  return { symbol: spec.symbol, name: spec.name, sector: spec.sector, profile: spec.profile, volume: spec.volume, seed: spec.seed, bars, events };
}

const markets = new Map<string, Market>();

/** A security's daily history, built on first use and kept for the page's lifetime. */
export function market(symbol: string): Market {
  let m = markets.get(symbol);
  if (!m) {
    const spec = SECURITIES[securityIndex(symbol)] ?? SECURITIES[0];
    m = build(spec, tradingDays());
    markets.set(symbol, m);
  }
  return m;
}

export const SCHEMA = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Open", type: "number" },
  { name: "High", type: "number" },
  { name: "Low", type: "number" },
  { name: "Close", type: "number" },
  { name: "Volume", type: "number" },
  { name: "SMA 20", type: "number" },
  { name: "SMA 50", type: "number" },
  { name: "Upper band", type: "number" },
  { name: "Lower band", type: "number" },
];

export function rows(bars: Bar[]): (string | number)[][] {
  return bars.map((b) => [b.date, b.o, b.h, b.l, b.c, b.v, b.sma20, b.sma50, b.upper, b.lower]);
}

export interface Stats {
  periodReturn: number;
  high52: number;
  low52: number;
  volatility: number;
  drawdown: number;
  days: number;
  from: number;
  to: number;
}

export function computeStats(bars: Bar[], start: number | null, end: number | null): Stats {
  const year = bars.slice(-252);
  let high52 = -Infinity;
  let low52 = Infinity;
  for (const b of year) {
    if (b.h > high52) high52 = b.h;
    if (b.l < low52) low52 = b.l;
  }
  const lo = start ?? -Infinity;
  const hi = end ?? Infinity;
  let win = bars.filter((b) => b.t >= lo && b.t <= hi);
  if (win.length < 2) win = bars.slice(-2);
  const rets = win.slice(1).map((b, i) => Math.log(b.c / win[i].c));
  const mu = mean(rets);
  const sd = Math.sqrt(rets.reduce((a, r) => a + (r - mu) ** 2, 0) / Math.max(1, rets.length - 1));
  let peak = win[0].c;
  let dd = 0;
  for (const b of win) {
    peak = Math.max(peak, b.c);
    dd = Math.min(dd, b.c / peak - 1);
  }
  return {
    periodReturn: win[win.length - 1].c / win[0].c - 1,
    high52,
    low52,
    volatility: sd * Math.sqrt(252),
    drawdown: dd,
    days: win.length,
    from: win[0].t,
    to: win[win.length - 1].t,
  };
}
