import { CLOSES, CURVE_TAIL, DAYS, FED_MEETINGS, FED_MOVES, REPLAY_FROM } from "@/components/dashboards/TradingDesk.real";
import { gauss, pad2, roundTo } from "@/lib/math";

/**
 * The desk's instruments and their real daily closes, 2024 to 2026: currencies from the Fed's H.10, Treasury yields
 * from the Treasury's par curve and energy from the EIA. Daily bars are built the first time they are asked for.
 */

/** A Fed rate move, as its flag on the chart says it. */
export interface MarketEvent {
  date: string;
  title: string;
  detail: string;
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
    out.push(`${at.getUTCFullYear()}-${pad2(at.getUTCMonth() + 1)}-${pad2(at.getUTCDate())}`);
  }
  return out;
})();

export const TIMES = DATES.map(localTime);

/** The replay runs from this day to the last one, then starts again. */
export const FIRST_DAY = Math.max(1, DATES.indexOf(REPLAY_FROM));
export const LAST_DAY = DATES.length - 1;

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

/** The Fed's rate moves announced before `day`, for their flags on the price. */
export function fedMoves(day: number): MarketEvent[] {
  return FED.filter((m) => m.date < DATES[day]).map((m) => ({
    date: m.date,
    title: `Fed ${m.change > 0 ? "hike" : "cut"}, ${Math.abs(m.change)} bp`,
    detail: `Target ${rangeText(m.low, m.high)}`,
  }));
}

/* Weekly candles ------------------------------------------------------------------------------------- */

/** A week of real daily closes as one candle, with what a chartist reads beside it. */
interface Week {
  date: string;
  o: number;
  h: number;
  l: number;
  c: number;
  average: number;
  upper: number;
  lower: number;
  rsi: number;
  macd: number;
  signal: number;
}

/** The Monday of a date's week. */
const mondayOf = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
/** Weeks behind an average, and so the weeks that have to pass before the chart starts. */
const AVERAGE_WEEKS = 20;

/** An instrument's weeks up to the day before `day`. The current week is still open, so its candle has the days so far. */
export function weeks(symbol: string, day: number): Week[] {
  const digits = security(symbol).digits + 2;
  const candles: { date: string; closes: number[] }[] = [];
  closes[symbol].slice(0, day).forEach((close, i) => {
    const date = mondayOf(DATES[i]);
    const last = candles[candles.length - 1];
    if (last?.date === date) last.closes.push(close);
    else candles.push({ date, closes: [close] });
  });
  const ends = candles.map((week) => week.closes[week.closes.length - 1]);
  let [gain, loss, fast, slow, signal] = [0, 0, ends[0], ends[0], 0];
  return candles
    .map(({ date, closes: days }, i) => {
      const c = ends[i];
      const change = i ? c - ends[i - 1] : 0;
      gain = (gain * 13 + Math.max(change, 0)) / 14;
      loss = (loss * 13 + Math.max(-change, 0)) / 14;
      fast += (c - fast) * (2 / 13);
      slow += (c - slow) * (2 / 27);
      signal += (fast - slow - signal) * 0.2;
      const back = ends.slice(Math.max(0, i - AVERAGE_WEEKS + 1), i + 1);
      const average = mean(back);
      const spread = 2 * Math.sqrt(mean(back.map((x) => (x - average) ** 2)));
      return {
        date,
        // A week opens where the last one closed, as currencies trade around the clock.
        o: i ? ends[i - 1] : days[0],
        h: Math.max(i ? ends[i - 1] : days[0], ...days),
        l: Math.min(i ? ends[i - 1] : days[0], ...days),
        c,
        average: roundTo(average, digits),
        upper: roundTo(average + spread, digits),
        lower: roundTo(average - spread, digits),
        rsi: roundTo(loss ? 100 - 100 / (1 + gain / loss) : 100, 1),
        macd: roundTo(fast - slow, digits),
        signal: roundTo(signal, digits),
      };
    })
    .slice(AVERAGE_WEEKS - 1);
}

export const WEEK_SCHEMA = [{ name: "Week", type: "date", format: "%Y-%m-%d" }, ...["Open", "High", "Low", "Close", "Average", "Upper", "Lower", "RSI", "Above zero", "Below zero", "MACD", "Signal"].map((name) => ({ name, type: "number" }))];

export function weekRows(list: Week[]): (string | number | null)[][] {
  return list.map((w) => {
    const rest = w.macd - w.signal;
    return [w.date, w.o, w.h, w.l, w.c, w.average, w.upper, w.lower, w.rsi, rest >= 0 ? rest : null, rest < 0 ? rest : null, w.macd, w.signal];
  });
}

/** The week a Fed move fell in, for its flag on the price. */
export const weekOf = mondayOf;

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

/** Standard normal draws from a uniform stream. */
export const gaussian = (rand: () => number) => () => gauss(rand);
