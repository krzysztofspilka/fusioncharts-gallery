/** Small static tables for the desk: indices, currencies, the yield curve, the calendar, news and the scenario script. */

export const HOUR = 3600;
export const OPEN_S = 9.5 * HOUR;
export const CLOSE_S = 16 * HOUR;
export const DECISION_S = 14 * HOUR;
/** Policy rate before the decision, in percent. */
export const POLICY = 4.25;

export type Region = "Americas" | "Europe" | "Asia Pacific";

export interface IndexSpec {
  code: string;
  name: string;
  region: Region;
  /** Previous close. */
  close: number;
  beta: number;
  digits: number;
}

export const INDICES: IndexSpec[] = [
  { code: "USLC", name: "US large cap", region: "Americas", close: 5842.12, beta: 1, digits: 2 },
  { code: "USTK", name: "US tech", region: "Americas", close: 20410.6, beta: 1.3, digits: 1 },
  { code: "USSC", name: "US small cap", region: "Americas", close: 2214.87, beta: 1.2, digits: 2 },
  { code: "CAN", name: "Canada", region: "Americas", close: 24962.3, beta: 0.75, digits: 1 },
  { code: "BRA", name: "Brazil", region: "Americas", close: 128410, beta: 0.9, digits: 0 },
  { code: "EUR", name: "Euro area", region: "Europe", close: 4915.4, beta: 0.85, digits: 1 },
  { code: "UK", name: "UK", region: "Europe", close: 8241.6, beta: 0.7, digits: 1 },
  { code: "GER", name: "Germany", region: "Europe", close: 19880.2, beta: 0.9, digits: 1 },
  { code: "FRA", name: "France", region: "Europe", close: 7420.8, beta: 0.85, digits: 1 },
  { code: "JPN", name: "Japan", region: "Asia Pacific", close: 38952, beta: 0.7, digits: 0 },
  { code: "HKG", name: "Hong Kong", region: "Asia Pacific", close: 19621.5, beta: 0.8, digits: 1 },
  { code: "AUS", name: "Australia", region: "Asia Pacific", close: 8310.4, beta: 0.6, digits: 1 },
];

export const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CHF", "AUD"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Dollars per unit at the previous close. */
export const FX_CLOSE: Record<Currency, number> = { USD: 1, EUR: 1.0842, GBP: 1.2716, JPY: 1 / 151.35, CHF: 1 / 0.8812, AUD: 0.6551 };

/** Change in each currency's dollar value at the height of the scenario. */
export const FX_SHOCK: Record<Currency, number> = { USD: 0, EUR: -0.011, GBP: -0.009, JPY: -0.015, CHF: -0.006, AUD: -0.016 };

export const TENORS = ["3M", "6M", "1Y", "2Y", "3Y", "5Y", "7Y", "10Y", "20Y", "30Y"];
export const TWO_YEAR = 3;
export const TEN_YEAR = 7;
/** Government yields in percent at the previous close, and a month earlier. */
export const CURVE_CLOSE = [4.31, 4.27, 4.14, 3.98, 3.92, 3.95, 4.04, 4.18, 4.47, 4.41];
export const CURVE_MONTH = [4.36, 4.3, 4.19, 4.09, 4.04, 4.06, 4.13, 4.24, 4.5, 4.43];
/** How a one-point twist moves each tenor. */
export const SLOPE = [-1, -0.8, -0.55, -0.3, -0.15, 0.1, 0.3, 0.5, 0.8, 1];
/** The scenario's move at each tenor, in basis points: the front end jumps most. */
export const CURVE_SHOCK = [48, 46, 42, 38, 33, 27, 23, 19, 14, 12];

export interface CalendarEvent {
  id: string;
  t: number;
  region: string;
  name: string;
  actual?: string;
  forecast?: string;
  prior?: string;
  impact: 1 | 2 | 3;
}

export const CALENDAR: CalendarEvent[] = [
  { id: "uk-cpi", t: 2 * HOUR, region: "UK", name: "Inflation, year on year", actual: "2.6%", forecast: "2.5%", prior: "2.3%", impact: 3 },
  { id: "ez-conf", t: 5 * HOUR, region: "EZ", name: "Business confidence", actual: "94.8", forecast: "95.1", prior: "95.0", impact: 2 },
  { id: "us-claims", t: 8.5 * HOUR, region: "US", name: "Jobless claims", actual: "218K", forecast: "225K", prior: "231K", impact: 2 },
  { id: "us-retail", t: 8.5 * HOUR, region: "US", name: "Retail sales, month", actual: "0.4%", forecast: "0.3%", prior: "0.1%", impact: 3 },
  { id: "us-sent", t: 10 * HOUR, region: "US", name: "Consumer sentiment", actual: "71.2", forecast: "70.5", prior: "69.8", impact: 2 },
  { id: "us-crude", t: 10.5 * HOUR, region: "US", name: "Crude stocks", actual: "−2.1M", forecast: "−1.5M", prior: "0.8M", impact: 1 },
  { id: "us-auction", t: 13 * HOUR, region: "US", name: "10-year bond auction", actual: "4.19%", prior: "4.11%", impact: 2 },
  { id: "decision", t: DECISION_S, region: "US", name: "Rate decision", forecast: "4.25%", prior: "4.25%", impact: 3 },
  { id: "press", t: 14.5 * HOUR, region: "US", name: "Central bank press conference", impact: 3 },
  { id: "jp-trade", t: 18 * HOUR + 50 * 60, region: "JP", name: "Trade balance", forecast: "−0.4T", prior: "−0.6T", impact: 1 },
];

export type Sentiment = -1 | 0 | 1;

export interface Headline {
  text: string;
  source: string;
  tags: string[];
  sentiment: Sentiment;
  breaking?: boolean;
}

/** Company news drawn at random. `{name}` is the company. */
export const COMPANY_NEWS: { text: string; source: string; sentiment: Sentiment }[] = [
  { text: "{name} wins a large multi-year contract", source: "Wire", sentiment: 1 },
  { text: "{name} raises its full-year outlook", source: "Filing", sentiment: 1 },
  { text: "Analysts lift {name} to buy", source: "Research", sentiment: 1 },
  { text: "{name} announces a share buyback", source: "Filing", sentiment: 1 },
  { text: "{name} shares climb on strong orders", source: "Wire", sentiment: 1 },
  { text: "{name} cuts its sales forecast", source: "Filing", sentiment: -1 },
  { text: "Analysts cut {name} to sell", source: "Research", sentiment: -1 },
  { text: "{name} delays a product launch", source: "Wire", sentiment: -1 },
  { text: "Regulator opens a review of {name}", source: "Wire", sentiment: -1 },
  { text: "{name} finance chief steps down", source: "Filing", sentiment: -1 },
  { text: "{name} to present at an industry conference", source: "Exchange", sentiment: 0 },
  { text: "{name} sets a date for quarterly results", source: "Exchange", sentiment: 0 },
  { text: "{name} names a new board chair", source: "Filing", sentiment: 0 },
  { text: "Options trading picks up in {name}", source: "Desk note", sentiment: 0 },
];

export const MACRO_NEWS: Headline[] = [
  { text: "Oil steady ahead of inventory data", source: "Wire", tags: ["OIL"], sentiment: 0 },
  { text: "Bond auction draws solid demand", source: "Rates", tags: ["RATES"], sentiment: 1 },
  { text: "Dollar little changed before the rate decision", source: "FX", tags: ["USD"], sentiment: 0 },
  { text: "Retail sales beat forecasts for a second month", source: "Macro", tags: ["US"], sentiment: 1 },
  { text: "Factory orders slow in the euro area", source: "Macro", tags: ["EZ"], sentiment: -1 },
];

export interface ScriptLine extends Headline {
  at: number;
}

/** Headlines the rate shock scenario sends, by seconds since it started. */
export const SCRIPT: ScriptLine[] = [
  { at: 0.5, text: "Rate decision due at 14:00, a hold is expected", source: "Rates", tags: ["RATES"], sentiment: 0 },
  { at: 8, text: "Central bank raises rates by half a point in a surprise move", source: "Wire", tags: ["RATES", "USD"], sentiment: -1, breaking: true },
  { at: 11, text: "Two-year yield jumps the most in a year", source: "Rates", tags: ["RATES"], sentiment: -1, breaking: true },
  { at: 16, text: "Growth stocks lead the sell-off", source: "Wire", tags: ["QBYT", "VYNT"], sentiment: -1 },
  { at: 24, text: "Bank shares rise as lending margins are seen widening", source: "Wire", tags: ["MRDX", "BRMX"], sentiment: 1 },
  { at: 31, text: "Volatility index jumps to its highest level in months", source: "Desk note", tags: ["VOL"], sentiment: -1, breaking: true },
  { at: 38, text: "Central bank chair says more hikes are possible", source: "Wire", tags: ["RATES"], sentiment: -1, breaking: true },
  { at: 48, text: "Dollar gains against every major currency", source: "FX", tags: ["USD"], sentiment: 0 },
  { at: 56, text: "Dip buyers return as yields ease from their highs", source: "Wire", tags: ["EQUITY"], sentiment: 1 },
  { at: 67, text: "Utilities lag as bond yields stay high", source: "Wire", tags: ["VRDA", "BKMR"], sentiment: -1 },
  { at: 76, text: "Markets steady after the surprise hike", source: "Wire", tags: ["EQUITY"], sentiment: 0 },
];

export const SCENARIO_S = 80;
/** The scenario restarts the session this long before the decision, in simulated seconds. */
export const SCENARIO_LEAD = 80;
/** Seconds into the scenario when the decision lands. */
export const SCENARIO_DECISION = 8;

type Keys = [number, number][];

/** Equity market move, as a log return. */
const EQ: Keys = [[0, 0], [8, 0], [12, -0.012], [20, -0.024], [30, -0.032], [40, -0.03], [50, -0.026], [60, -0.022], [70, -0.024], [80, -0.024]];
/** Share of the full curve move. */
const RATE: Keys = [[0, 0], [8, 0], [10, 0.6], [14, 1], [30, 1.04], [42, 1.1], [60, 0.93], [80, 0.9]];
/** Share of the full dollar move. */
const USD: Keys = [[0, 0], [8, 0], [12, 0.7], [20, 1], [60, 0.86], [80, 0.85]];
/** Points added to the volatility index. */
const VOL: Keys = [[0, 0], [8, 0], [12, 3], [20, 8], [31, 12.5], [42, 11], [55, 8], [80, 7]];
/** Order book thinness: 1 is normal. */
const THIN: Keys = [[0, 1], [8, 1], [11, 2.6], [30, 3], [50, 1.8], [80, 1.4]];
/** Trading activity: 1 is normal. */
const ACT: Keys = [[0, 1], [8, 1], [10, 4], [30, 3], [60, 2], [80, 1.5]];

function at(keys: Keys, t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const u = (t - t0) / Math.max(1e-6, t1 - t0);
      const s = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * s;
    }
  }
  return keys[keys.length - 1][1];
}

export interface Shock {
  eq: number;
  rate: number;
  usd: number;
  vol: number;
  thin: number;
  act: number;
}

export const CALM: Shock = { eq: 0, rate: 0, usd: 0, vol: 0, thin: 1, act: 1 };

export function shockAt(t: number): Shock {
  return { eq: at(EQ, t), rate: at(RATE, t), usd: at(USD, t), vol: at(VOL, t), thin: at(THIN, t), act: at(ACT, t) };
}

export interface Phase {
  from: number;
  title: string;
  detail: string;
}

export const PHASES: Phase[] = [
  { from: 0, title: "Rate decision due at 14:00", detail: "Markets expect a hold at 4.25%" },
  { from: SCENARIO_DECISION, title: "Surprise rate hike", detail: "Rates up half a point. A hold was expected" },
  { from: 16, title: "Equities sell off as yields jump", detail: "Growth stocks fall hardest while banks rise" },
  { from: 30, title: "Volatility spikes", detail: "Spreads widen and order books thin out" },
  { from: 45, title: "Selling eases", detail: "Yields hold near their highs" },
  { from: 62, title: "Markets settle at lower levels", detail: "Volatility stays high into the close" },
];
