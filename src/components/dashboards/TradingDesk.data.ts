import { CLOSES, CURVE_TAIL, DAYS, FED_MEETINGS, FED_MOVES, REPLAY_FROM } from "@/components/dashboards/TradingDesk.real";

/**
 * The desk's instruments and their real daily closes, 2024 to 2026: currencies from the Fed's H.10, Treasury yields
 * from the Treasury's par curve and energy from the EIA. Daily bars are built the first time they are asked for.
 */

export interface Bar {
  date: string;
  t: number;
  c: number;
  /** Change on the day before: percent, or basis points for a yield. */
  chg: number;
  sma20: number;
  sma50: number;
  upper: number;
  lower: number;
}

interface MarketEvent {
  date: string;
  t: number;
  title: string;
  detail: string;
}

export interface Market {
  symbol: string;
  bars: Bar[];
  events: MarketEvent[];
}

export type Group = "Currencies" | "Rates" | "Energy";

export const GROUPS: Group[] = ["Currencies", "Rates", "Energy"];

export interface Security {
  /** Command-bar code, such as EURUSD. */
  symbol: string;
  /** Screen label, such as EUR/USD. */
  label: string;
  name: string;
  group: Group;
  /** Where the daily close comes from. */
  source: string;
  digits: number;
  kind: "fx" | "yield" | "price";
  /** Quoted as units per dollar, so P&L lands in the other currency. */
  perUsd?: boolean;
  /** Rates are watched, not traded, on this desk. */
  tradable: boolean;
  /** Price step of the simulated order book. */
  tick: number;
  /** Typical size at one level of the simulated book, in `unit`. */
  lot: number;
  unit: string;
  /** Quick sizes on the order ticket. */
  sizes: number[];
  /** Largest order the ticket takes. */
  max: number;
  /** Sign against the group's common move: +1 moves with a stronger dollar, higher yields or dearer oil. */
  lean: number;
}

const FX = { group: "Currencies" as const, source: "Fed H.10 noon rate", kind: "fx" as const, tradable: true, lot: 5_000_000, sizes: [1_000_000, 5_000_000, 10_000_000, 25_000_000], max: 500_000_000 };
const UST = { group: "Rates" as const, source: "Treasury par yield", kind: "yield" as const, digits: 2, tradable: false, tick: 0.01, lot: 0, unit: "", sizes: [], max: 0, lean: 1 };
const OIL = { group: "Energy" as const, source: "EIA spot price", kind: "price" as const, tradable: true, digits: 2, tick: 0.01, lot: 25_000, unit: "barrels", sizes: [10_000, 50_000, 100_000, 250_000], max: 5_000_000, lean: 1 };

/** Every instrument on the desk, in watchlist order. */
export const SECURITIES: Security[] = [
  { ...FX, symbol: "EURUSD", label: "EUR/USD", name: "Euro in dollars", digits: 4, tick: 0.0001, unit: "EUR", lean: -1 },
  { ...FX, symbol: "USDJPY", label: "USD/JPY", name: "Dollar in yen", digits: 2, tick: 0.01, unit: "USD", perUsd: true, lean: 1 },
  { ...FX, symbol: "GBPUSD", label: "GBP/USD", name: "Pound in dollars", digits: 4, tick: 0.0001, unit: "GBP", lean: -1 },
  { ...FX, symbol: "USDCHF", label: "USD/CHF", name: "Dollar in Swiss francs", digits: 4, tick: 0.0001, unit: "USD", perUsd: true, lean: 1 },
  { ...FX, symbol: "AUDUSD", label: "AUD/USD", name: "Australian dollar", digits: 4, tick: 0.0001, unit: "AUD", lean: -1 },
  { ...FX, symbol: "USDCAD", label: "USD/CAD", name: "Dollar in Canadian dollars", digits: 4, tick: 0.0001, unit: "USD", perUsd: true, lean: 1 },
  { ...FX, symbol: "USDCNY", label: "USD/CNY", name: "Dollar in yuan", digits: 4, tick: 0.0001, unit: "USD", perUsd: true, lean: 1 },
  { ...FX, symbol: "USDMXN", label: "USD/MXN", name: "Dollar in pesos", digits: 4, tick: 0.0005, unit: "USD", perUsd: true, lean: 1 },
  { ...UST, symbol: "UST2Y", label: "US 2Y", name: "Two-year Treasury yield" },
  { ...UST, symbol: "UST5Y", label: "US 5Y", name: "Five-year Treasury yield" },
  { ...UST, symbol: "UST10Y", label: "US 10Y", name: "Ten-year Treasury yield" },
  { ...UST, symbol: "UST30Y", label: "US 30Y", name: "Thirty-year Treasury yield" },
  { ...OIL, symbol: "BRENT", label: "Brent", name: "Brent crude oil" },
  { ...OIL, symbol: "WTI", label: "WTI", name: "West Texas crude oil" },
  { ...OIL, symbol: "NATGAS", label: "US gas", name: "Henry Hub natural gas", digits: 3, tick: 0.005, lot: 500_000, unit: "MMBtu", sizes: [100_000, 500_000, 1_000_000, 2_500_000], max: 50_000_000, lean: 0 },
];

export const SYMBOLS = SECURITIES.map((s) => s.symbol);

export function securityIndex(symbol: string): number {
  return SYMBOLS.indexOf(symbol);
}

export const security = (symbol: string): Security => SECURITIES[Math.max(0, securityIndex(symbol))];

/* Calendar ----------------------------------------------------------------------------------------- */

const pad = (n: number) => String(n).padStart(2, "0");
const localTime = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
};

/** Every kept day, oldest first. */
export const DATES: string[] = (() => {
  const [y, m, d] = DAYS.first.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d));
  const out = [DAYS.first];
  for (const g of DAYS.gaps) {
    at.setUTCDate(at.getUTCDate() + Number(g));
    out.push(`${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`);
  }
  return out;
})();

export const TIMES = DATES.map(localTime);

/** The replay runs from this day to the last one, then starts again. */
export const FIRST_DAY = Math.max(1, DATES.indexOf(REPLAY_FROM));
export const LAST_DAY = DATES.length - 1;
/** The daily chart starts here; the days before only settle the averages. */
const SHOW_FROM = Math.max(50, DATES.findIndex((d) => d >= "2025-01-01"));

const closes: Record<string, number[]> = Object.fromEntries(Object.entries(CLOSES).map(([k, v]) => [k, v.values.map((x) => x / 10 ** v.digits)]));

/** An instrument's real close on a kept day. */
export function closeAt(symbol: string, day: number): number {
  return closes[symbol][Math.max(0, Math.min(LAST_DAY, day))];
}

/* Curve ------------------------------------------------------------------------------------------- */

export const TENORS = ["3M", "6M", "1Y", "2Y", "3Y", "5Y", "7Y", "10Y", "20Y", "30Y"] as const;
export type Tenor = (typeof TENORS)[number];
export const TWO_YEAR = 3;
export const TEN_YEAR = 7;
/** The tenors that are also instruments. The rest come from `CURVE_TAIL`, kept for the replay's last weeks. */
export const TENOR_SYMBOL: Partial<Record<Tenor, string>> = { "2Y": "UST2Y", "5Y": "UST5Y", "10Y": "UST10Y", "30Y": "UST30Y" };
/** Business days in a month, for the curve's comparison. */
export const MONTH_DAYS = 21;

/** A tenor's real close, in percent. */
export function tenorAt(tenor: Tenor, day: number): number {
  const s = TENOR_SYMBOL[tenor];
  if (s) return closeAt(s, day);
  const tail = CURVE_TAIL[tenor as keyof typeof CURVE_TAIL] as readonly number[];
  return tail[Math.max(0, Math.min(tail.length - 1, day - CURVE_TAIL.from))] / 100;
}

/* Fed ---------------------------------------------------------------------------------------------- */

export interface FedMove {
  date: string;
  change: number;
  low: number;
  high: number;
}

const FED: readonly FedMove[] = FED_MOVES;

export const rangeText = (low: number, high: number) => `${low.toFixed(2)}–${high.toFixed(2)}%`;

/** The target range in force at the start of a day. */
export function rangeBefore(date: string): { low: number; high: number } {
  let r = { low: 4.25, high: 4.5 };
  for (const m of FED) if (m.date < date) r = { low: m.low, high: m.high };
  return r;
}

/** The year's Fed decisions: the day, the change in basis points and the target range after it. */
export function meetings(): FedMove[] {
  return FED_MEETINGS.map((date) => FED.find((m) => m.date === date) ?? { date, change: 0, ...rangeBefore(date) });
}

/** The Fed decision announced on a day, if there was a meeting. */
export const decisionOn = (date: string): FedMove | null => meetings().find((m) => m.date === date) ?? null;

/* Daily history ------------------------------------------------------------------------------------- */

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** Change from one value to another: percent, or basis points for a yield. */
export function changeOf(s: Security, last: number, prev: number): number {
  return s.kind === "yield" ? (last - prev) * 100 : (last / prev - 1) * 100;
}

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

function build(s: Security, day: number): Market {
  const all = closes[s.symbol].slice(0, day);
  const bars: Bar[] = [];
  const d = s.digits + 1;
  for (let i = SHOW_FROM; i < all.length; i += 1) {
    const w20 = all.slice(i - 19, i + 1);
    const mid = mean(w20);
    const spread = Math.sqrt(mean(w20.map((x) => (x - mid) ** 2)));
    bars.push({
      date: DATES[i],
      t: TIMES[i],
      c: all[i],
      chg: round(changeOf(s, all[i], all[i - 1]), 2),
      sma20: round(mid, d),
      sma50: round(mean(all.slice(i - 49, i + 1)), d),
      upper: round(mid + 2 * spread, d),
      lower: round(mid - 2 * spread, d),
    });
  }
  const first = DATES[SHOW_FROM];
  const events = FED.filter((m) => m.date >= first && m.date < DATES[day]).map((m) => ({
    date: m.date,
    t: localTime(m.date),
    title: `Fed ${m.change > 0 ? "hike" : "cut"}, ${Math.abs(m.change)} bp`,
    detail: `Target ${rangeText(m.low, m.high)}`,
  }));
  return { symbol: s.symbol, bars, events };
}

const markets = new Map<string, Market>();

/** An instrument's daily history up to the day before `day`, built on first use and kept for the page's lifetime. */
export function market(symbol: string, day: number): Market {
  const key = `${symbol}|${day}`;
  let m = markets.get(key);
  if (!m) {
    m = build(security(symbol), day);
    markets.set(key, m);
  }
  return m;
}

export function schema(s: Security) {
  return [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Close", type: "number" },
    { name: s.kind === "yield" ? "Change, bp" : "Change, %", type: "number" },
    { name: "SMA 20", type: "number" },
    { name: "SMA 50", type: "number" },
    { name: "Upper band", type: "number" },
    { name: "Lower band", type: "number" },
  ];
}

export function rows(bars: Bar[]): (string | number)[][] {
  return bars.map((b) => [b.date, b.c, b.chg, b.sma20, b.sma50, b.upper, b.lower]);
}

/* Statistics ---------------------------------------------------------------------------------------- */

/** Daily moves in model terms, up to the day before `day`: log returns, or yield changes in points. */
function moves(s: Security, day: number, n: number): number[] {
  const c = closes[s.symbol];
  const out: number[] = [];
  for (let i = Math.max(1, day - n); i < day; i += 1) out.push(s.kind === "yield" ? c[i] - c[i - 1] : Math.log(c[i] / c[i - 1]));
  return out;
}

function sd(xs: number[]): number {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, xs.length - 1));
}

/** The usual size of a day's move over the last three months, in model terms. */
export function dailySigma(s: Security, day: number): number {
  return Math.max(s.kind === "yield" ? 0.01 : 0.0005, sd(moves(s, day, 63)));
}

/** Realised volatility over one, three and six months, annualised, in percent. */
export function realised(s: Security, day: number): number[] {
  return [21, 63, 126].map((n) => sd(moves(s, day, n)) * Math.sqrt(252) * 100);
}

/** Correlation of daily moves over three months, for the desk's value at risk. */
export function correlations(list: Security[], day: number): number[][] {
  const z = list.map((s) => {
    const xs = moves(s, day, 63);
    const m = mean(xs);
    const v = sd(xs) || 1;
    return xs.map((x) => (x - m) / v);
  });
  return z.map((a) => z.map((b) => a.reduce((t, x, i) => t + x * b[i], 0) / Math.max(1, a.length - 1)));
}

export interface Stats {
  change: number;
  high52: number;
  low52: number;
  volatility: number;
  drawdown: number;
  days: number;
  from: number;
  to: number;
}

/** Figures for a stretch of the daily chart. Yields report basis points, the rest percent. */
export function computeStats(s: Security, bars: Bar[], start: number | null, end: number | null): Stats {
  const year = bars.slice(-252);
  let high52 = -Infinity;
  let low52 = Infinity;
  for (const b of year) {
    if (b.c > high52) high52 = b.c;
    if (b.c < low52) low52 = b.c;
  }
  const lo = start ?? -Infinity;
  const hi = end ?? Infinity;
  let win = bars.filter((b) => b.t >= lo && b.t <= hi);
  if (win.length < 2) win = bars.slice(-2);
  const steps = win.slice(1).map((b, i) => (s.kind === "yield" ? (b.c - win[i].c) * 100 : Math.log(b.c / win[i].c) * 100));
  let peak = win[0].c;
  let dd = 0;
  for (const b of win) {
    peak = Math.max(peak, b.c);
    dd = Math.min(dd, changeOf(s, b.c, peak));
  }
  return {
    change: changeOf(s, win[win.length - 1].c, win[0].c),
    high52,
    low52,
    volatility: sd(steps) * Math.sqrt(252),
    drawdown: dd,
    days: win.length,
    from: win[0].t,
    to: win[win.length - 1].t,
  };
}

export function gaussian(rand: () => number): () => number {
  return () => {
    const u = Math.max(rand(), 1e-9);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
}
