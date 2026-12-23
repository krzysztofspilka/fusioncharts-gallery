/** Small static tables for the desk: session hours, the currency matrix and the replay of the decision. */

const HOUR = 3600;
export const OPEN_S = 9.5 * HOUR;
export const CLOSE_S = 16 * HOUR;
/** Fed decisions are released at 14:00 New York time. */
export const DECISION_S = 14 * HOUR;

/** The currency matrix, with the instrument behind each currency's dollar value. */
export const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CHF", "AUD"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const FX_SOURCE: Record<Exclude<Currency, "USD">, { symbol: string; invert: boolean }> = {
  EUR: { symbol: "EURUSD", invert: false },
  GBP: { symbol: "GBPUSD", invert: false },
  JPY: { symbol: "USDJPY", invert: true },
  CHF: { symbol: "USDCHF", invert: true },
  AUD: { symbol: "AUDUSD", invert: false },
};

export type Sentiment = -1 | 0 | 1;

/** How long the decision replay runs, in real seconds. */
export const SCENARIO_S = 80;
/** The replay starts this long before the decision, in simulated seconds. */
export const SCENARIO_LEAD = 80;

/** Share of the day's remaining move that lands in the minutes after a decision. */
export const DECISION_JUMP = 0.55;
/** How fast the stir after a decision fades, in simulated seconds. */
export const DECISION_FADE = 900;
