import { BRENT_SOURCES, FX_SOURCES, WEIGHTS_SOURCE } from "@/lib/real-data/markets-shared";
import type { Real, RealCopy, Source } from "@/lib/real-data/types";

/**
 * The Stock & Trading demos that draw open data: their titles, notes and sources. The values come from
 * `markets-shared.ts`; `first` is the first date each chart shows, the data before it warms up the indicators. The
 * research behind them is in docs/real-world-data/stock.md. The demos with no open source draw simulated data and are
 * not listed here.
 */
export interface StockData {
  /** The first day, week or month the chart shows. */
  first: string;
}

const YEN: Pick<RealCopy, "source" | "prefix" | "yAxis"> = { source: ["Federal Reserve", "ECB"], prefix: "¥", yAxis: "Yen per dollar" };

/** Where the news on "Stock Events and Levels" comes from. Two sources confirm each event. */
const YEN_NEWS: readonly Source[] = [
  { name: "Ministry of Finance, Japan: yen bought, April to June 2026", url: "https://www.mof.go.jp/english/policy/international_policy/reference/feio/quarter/2026_2Qe.html" },
  { name: "Ministry of Finance, Japan: yen bought, July to September 2026", url: "https://www.mof.go.jp/english/policy/international_policy/reference/feio/quarter/2026_3Qe.html" },
  { name: "LSEG: Japan's intervention of 2026, and those before it", url: "https://www.lseg.com/en/insights/ftse-russell/time-for-an-intervention" },
  { name: "The Nation: Japan's record day", url: "https://www.nationthailand.com/business/banking-finance/40073293" },
  { name: "S&P Global: The joint intervention of July 2026", url: "https://www.spglobal.com/market-intelligence/en/news-insights/research/2026/08/picture-this-us-japan-yen-intervention-financial-stability" },
  { name: "Brookings: Tariff turmoil in markets", url: "https://www.brookings.edu/articles/tariff-turmoil-in-markets/" },
  { name: "Bloomberg: The yen after the US tariffs", url: "https://www.bloomberg.com/news/articles/2025-04-02/yen-outperforms-major-peers-as-trump-tariffs-fuel-haven-bid" },
  { name: "MUFG: The yen after the party vote of October 2025", url: "https://mufgresearch.com/fx/markets-focus-ldp-leadership-election-yen-weakens-after-takaichis-victory/" },
  { name: "Fortune: The dollar and the yen after the party vote", url: "https://fortune.com/2025/10/05/dollar-vs-yen-japan-prime-minister-sanae-takaichi-bonds-us-debt-treasury-yield/" },
  { name: "Al Jazeera: Japan's highest rate since 1995", url: "https://aljazeera.com/economy/2026/12/18/japan-hikes-interest-rates-to-highest-level-since-1995" },
  { name: "Trading Economics: Japan raises its policy rate", url: "https://tradingeconomics.com/japan/interest-rate/news/511284" },
];

const WEEKLY =
  "Each candle is one week of the Federal Reserve's noon buying rates in New York. It opens at the week's first rate and closes at its last, and its wick spans the week's range. The ECB's reference rates confirm every day within 2.2%.";
const DAILY = "The chart is built from the Federal Reserve's noon buying rate in New York on each business day. The ECB's reference rates confirm every day within 2.2%.";
const WORKED = " The indicator is worked out from these candles.";

const weeklyYen = (caption: string, note = WEEKLY + WORKED, first = "2025-01-06"): Real<StockData> => ({
  copy: { caption, ...YEN },
  data: { first },
  note,
  sources: FX_SOURCES,
});

const DATA = {
  candlestick: weeklyYen("The US dollar in Japanese yen, week by week in 2026", WEEKLY, "2026-01-05"),
  "ohlc-chart": weeklyYen("The US dollar in yen as weekly price bars", WEEKLY),
  "candlestick-with-moving-average": weeklyYen("The dollar in yen, weekly, with a 10-week average"),
  kagi: {
    copy: { caption: "The dollar's weekly close in yen as a kagi line", ...YEN },
    data: { first: "2025-01-06" },
    note: "Each point is a week's last noon buying rate from the Federal Reserve in New York. The ECB's reference rates confirm every day within 2.2%. A new line starts when the rate turns by 1% or more.",
    sources: FX_SOURCES,
  },
  "bollinger-bands": weeklyYen("The dollar in yen, weekly, inside Bollinger Bands"),
  rsi: weeklyYen("The dollar in yen, weekly, with its 14-week RSI"),
  macd: weeklyYen("The dollar in yen, weekly, with MACD below"),
  "technical-analysis-dashboard": weeklyYen("The dollar in yen, weekly, on an indicator dashboard", `${WEEKLY} Every panel is worked out from these candles.`),
  "performance-comparison": {
    copy: { caption: "Five currencies against the US dollar in 2026", source: ["Federal Reserve", "ECB"], yAxis: "Change since 2 January", suffix: "%" },
    data: { first: "2026-01-02" },
    note: "Each line is a currency's value in US dollars at each week's last noon buying rate from the Federal Reserve in New York. The ECB's reference rates confirm every day within 2.2%.",
    sources: FX_SOURCES,
  },
  "stock-events-and-levels": {
    copy: { caption: "The dollar in yen, and the news that moved it", source: ["Federal Reserve", "Japan's Ministry of Finance"], prefix: "¥", yAxis: "Yen per dollar" },
    data: { first: "2025-01-06" },
    note: `${WEEKLY} The columns are the yen that Japan's finance ministry bought in the week, which it publishes day by day. It reports none in the other weeks up to 26 November 2026. The flags mark news on the days the sources give.`,
    sources: [...FX_SOURCES, ...YEN_NEWS],
  },
  "heikin-ashi": weeklyYen("The dollar in yen as weekly Heikin Ashi candles", `${WEEKLY} Heikin Ashi averages each candle with the one before.`),
  "market-map": {
    copy: { caption: "Dollar index currencies: weight and change in 2026", source: ["Federal Reserve", "ECB"], suffix: "%" },
    data: { first: "2026-01-02" },
    note: "Each tile is sized by the currency's weight in the Fed's broad dollar index for 2026. Its color is the change in its value in US dollars since 2 January, from the Fed's noon buying rates. The ECB's reference rates confirm every day within 2.7%. Taiwan's dollar is left out, because the ECB does not publish it.",
    sources: [...FX_SOURCES, WEIGHTS_SOURCE],
  },
  "monthly-returns-heat-map": {
    copy: { caption: "The dollar against the yen, month by month since 2019", source: ["Federal Reserve", "ECB"], suffix: "%" },
    data: { first: "2018-12" },
    note: "Each cell is the change in the yen price of a US dollar from the last business day of the month before, from the Federal Reserve's noon buying rates. The ECB's reference rates confirm every month end within 1.1%. December 2026 is left out until it ends.",
    sources: FX_SOURCES,
  },
  "moving-average-crossover": weeklyYen("The dollar in yen, weekly, with 10 and 40-week averages", `${WEEKLY} The averages are worked out from these candles.`),
  "stochastic-oscillator": weeklyYen("The dollar in yen, weekly, with the slow stochastic"),
  "ichimoku-cloud": weeklyYen("The dollar in yen, weekly, with the Ichimoku cloud", `${WEEKLY} The cloud's lines are worked out from these candles.`),
  "fibonacci-retracement": weeklyYen("Retracement levels of the dollar's last swing in yen", `${WEEKLY} The levels divide the swing from the lowest low to the highest high shown.`),
  supertrend: weeklyYen("The dollar in yen, weekly, with a supertrend line"),
  "trend-channel": weeklyYen("The dollar in yen, weekly, inside its trend channel", `${WEEKLY} The channel is fitted to the closes shown.`),
  "drawdown-chart": {
    copy: { caption: "The euro below its peak against the dollar", source: ["Federal Reserve", "ECB"], prefix: "$", yAxis: "Dollars per euro" },
    data: { first: "2025-01-02" },
    note: "The line is the euro's value in US dollars at each week's last noon buying rate from the Federal Reserve. The ECB's own euro rate confirms every day within 1.4%.",
    sources: FX_SOURCES,
  },
  "renko-chart": {
    copy: { caption: "The dollar in yen as ¥1 renko bricks, 2025 to 2026", ...YEN },
    data: { first: "2025-01-02" },
    note: `${DAILY} A brick forms each time the rate moves a whole yen past the last brick.`,
    sources: FX_SOURCES,
  },
  "relative-rotation-graph": {
    copy: { caption: "Five currencies rotating against the US dollar", source: ["Federal Reserve", "ECB"] },
    data: { first: "2026-01-05" },
    note: "Strength compares each currency's weekly value in US dollars with its 10-week average. Momentum compares that strength with four weeks before. Both come from the Federal Reserve's noon buying rates, which the ECB's reference rates confirm every day within 2.2%.",
    sources: FX_SOURCES,
  },
  "hollow-candlestick": weeklyYen("The dollar in yen as weekly hollow candles", WEEKLY),
  "weekly-data-grouping": {
    copy: { caption: "Daily rates of the dollar in yen, grouped by week", ...YEN },
    data: { first: "2025-01-02" },
    note: `${DAILY} The chart groups the days into weekly candles itself.`,
    sources: FX_SOURCES,
  },
  "average-true-range": weeklyYen("The dollar in yen, weekly, with its average true range"),
  "awesome-oscillator": weeklyYen("The dollar in yen, weekly, with the awesome oscillator"),
  "keltner-channels": weeklyYen("The dollar in yen, weekly, inside Keltner Channels"),
  "price-channels": weeklyYen("The dollar in yen, weekly, inside its 20-week channel"),
  "zig-zag": weeklyYen("The dollar's swings against the yen, week by week", `${WEEKLY} The line joins the closes where the rate turned by 3% or more.`),
  "cumulative-profit-and-loss": {
    copy: { caption: "A simple trend rule, tested on the dollar in yen", source: ["Federal Reserve", "ECB"], prefix: "¥" },
    data: { first: "2026-01-05" },
    note: "Each week closes at the Federal Reserve's last noon buying rate of the week, which the ECB's reference rates confirm every day within 2.2%. The rule holds $10,000 through each week that follows a close above the 10-week average, and nothing otherwise. It is a test of the chart, not advice.",
    sources: FX_SOURCES,
  },
  "logarithmic-price": {
    copy: { caption: "Brent crude oil since 1987, plain and logarithmic", source: ["EIA", "World Bank"], prefix: "$", yAxis: "Dollars a barrel" },
    data: { first: "1987-05" },
    note: "Each point is the month's average Brent spot price from the US Energy Information Administration. The World Bank's Pink Sheet confirms every month within 5.3%, except April 2020, when the EIA's price fell further.",
    sources: BRENT_SOURCES,
  },
  "point-and-figure": {
    copy: { caption: "The dollar in yen as point and figure, 2025 to 2026", ...YEN },
    data: { first: "2025-01-02" },
    note: `${DAILY} Each box is one yen, and a column turns after a move of three boxes.`,
    sources: FX_SOURCES,
  },
  "impulse-candles": weeklyYen("The dollar in yen, weekly, colored by trend and momentum", `${WEEKLY} The colors are worked out from these candles.`, "2025-07-07"),
  "moving-average-ribbon": weeklyYen("The dollar in yen, weekly, with eight averages", `${WEEKLY} The averages are worked out from the weekly closes.`),
  "pivot-points": weeklyYen("The dollar in yen, weekly, with monthly pivot levels", `${WEEKLY} Each month's levels come from the weeks that started in the month before.`),
  "adx-trend-strength": weeklyYen("The dollar in yen, weekly, with its trend strength"),
  "relative-strength-ratio": {
    copy: { caption: "The yen against the euro, both priced in dollars", source: ["Federal Reserve", "ECB"] },
    data: { first: "2025-12-29" },
    note: "Both currencies' values in US dollars come from the Federal Reserve's last noon buying rate of each week. The ECB's reference rates confirm every day within 2.2%.",
    sources: FX_SOURCES,
  },
  "mini-chart-grid": {
    copy: { caption: "Twelve currencies against the US dollar, weekly", source: ["Federal Reserve", "ECB"] },
    data: { first: "2026-06-22" },
    note: `Each candle is one week of the Federal Reserve's noon buying rates in New York, quoted as traders quote the pair. It opens at the week's first rate and closes at its last. The ECB's reference rates confirm every day within 2.7%.`,
    sources: FX_SOURCES,
  },
  "three-line-break": {
    copy: { caption: "The dollar in yen as three line break blocks", ...YEN },
    data: { first: "2025-01-02" },
    note: `${DAILY} A new block forms only when a close passes the last block, or the last three to turn.`,
    sources: FX_SOURCES,
  },
  "volatility-squeeze": weeklyYen("The dollar in yen, weekly, with its quiet spells marked"),
  "multi-timeframe-view": {
    copy: { caption: "The dollar in yen by week, month and quarter", ...YEN },
    data: { first: "2023-01-03" },
    note: "Each candle groups the Federal Reserve's noon buying rates in New York. It opens at the first rate of its week, month or quarter and closes at the last. The ECB's reference rates confirm every day within 2.2%.",
    sources: FX_SOURCES,
  },
  pitchfork: weeklyYen("The dollar in yen, weekly, inside a pitchfork", `${WEEKLY} The three turning points are the weekly low, high and low the fork is drawn from.`),
} satisfies Record<string, Real<StockData>>;

export type StockSlug = keyof typeof DATA;
export const STOCK: Readonly<Record<StockSlug, Real<StockData>>> = DATA;

