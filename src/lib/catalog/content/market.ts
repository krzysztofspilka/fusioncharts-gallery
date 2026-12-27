import type { ChartContent } from "@/lib/catalog/types";

export const marketContent: Record<string, ChartContent> = {
  "advance-decline-line": {
    description:
      "An advance-decline line measures how many members of a market take part in a move. Each day, the number of falling members is subtracted from the number of rising ones, and the result is added to a running total. A line that climbs together with the index indicates a broad move.\n\nThis example counts 18 currencies against the dollar. The line climbs through 2025 and drops well below zero in late 2026, when most of the currencies lost value.\n\nOnly the direction of the line carries meaning, not its level. Percent above moving average is a better choice for the strength of a market on one day.",
    components: [
      "Index panel: the combined value of the 18 currencies, which starts at 100",
      "Advance-decline line: the running total of the net results",
      "Net columns: rising minus falling currencies in each period",
      "Column colors: one for a majority of rising currencies and one for falling ones",
      "Time axis: business days, shared by the three panels",
      "Crosshair: the values of all panels on one date",
    ],
    bestFor: [
      "Equity research: number of stocks that take part in the rise of an index",
      "Fund management: number of holdings that contribute to a gain",
      "Currency analysis: breadth of a move in the dollar",
      "Commodity research: share of raw materials that follow a price trend",
      "Financial education: introduction to the concept of market breadth",
    ],
  },
  "percent-above-moving-average": {
    description:
      "Percent above moving average is the share of a group whose prices are higher than their own moving averages. A high reading means that most members are in an uptrend, and a low reading means that few are.\n\nThis example tracks 18 currencies against the dollar, with a 50-day and a 200-day average. In August 2026, 17 of the 18 currencies were above their 50-day average. By December, only one remained above it.\n\nIn a small group, a single member has a strong effect on the reading, so larger groups give more reliable results. For one instrument, a price chart with its moving average is a better choice.",
    components: [
      "Share lines: the percentage above the 50-day and the 200-day average",
      "Normal range: a shaded zone between 30% and 70%",
      "Pins: dates when the share moves above or below the normal range",
      "Percentage axis: a fixed scale from 0% to 100%",
      "Index panel: the value of the whole group on the same dates",
      "Legend: the color of each line",
    ],
    bestFor: [
      "Index analysis: share of member stocks in an uptrend",
      "Wealth management: share of portfolio holdings above their average",
      "Sector research: comparison of breadth between industries",
      "Digital assets: number of coins that support a rally",
      "Retail operations: share of stores above their own average sales",
    ],
  },
  "volatility-index": {
    description:
      "A volatility index measures the size of recent price changes, regardless of their direction. The value is a percentage scaled to one year, which is the convention in options markets.\n\nThis example calculates volatility from the last 21 daily changes of the euro against the dollar. In April 2025, volatility rose to almost 14% while the euro gained value. A high reading therefore does not imply a falling price.\n\nThe measure describes the past and does not predict future changes. Bollinger Bands are a better choice for the position of the current price within its recent range.",
    components: [
      "Price panel: the value of the euro in dollars",
      "Volatility area: the size of the last 21 daily changes, scaled to one year",
      "Calm level: a dashed line at 5%, the limit of the calmest tenth of days",
      "Busy level: a dashed line at 12.7%, the limit of the busiest tenth of days",
      "Pins: the start and the end of each busy period",
      "Time axis: business days, shared by both panels",
    ],
    bestFor: [
      "Risk management: alerts when market conditions become unstable",
      "Corporate treasury: uncertainty of payments in a foreign currency",
      "Options trading: comparison of past volatility with the expected level",
      "Energy trading: variability of daily power prices",
      "Finance research: comparison of calm and turbulent periods",
    ],
  },
  "yield-curve": {
    description:
      "A yield curve shows the interest rates of one borrower for different loan periods on a single day. The curve normally rises, because lenders expect a higher rate for a longer term. A falling section often reflects an expectation of lower rates.\n\nThis example compares the curve of the United States Treasury on three days. At the end of 2025, the curve falls to 3.47% at two years and then rises steeply. About a year later, the rates are higher at every maturity.\n\nThe maturities are evenly spaced although the intervals between them differ, so the short end of the curve looks stretched. A time series chart is a better choice for the history of a single rate.",
    components: [
      "Curves: one for each day, drawn through the published rates",
      "Markers: the rate at each maturity",
      "Maturity axis: loan periods from one month to 30 years",
      "Yield axis: the annual interest rate in percent",
      "Legend: the date of each curve",
    ],
    bestFor: [
      "Retail banking: pricing of loans and term deposits",
      "Pension funds: comparison of assets with long-term obligations",
      "Economics: market expectations of future interest rates",
      "Corporate finance: borrowing costs by length of the loan",
      "Government debt offices: cost of new bonds by maturity",
    ],
  },
  "yield-spread-and-recessions": {
    description:
      "A yield spread and recessions chart plots the difference between a long-term and a short-term interest rate, with recessions shaded. A value below zero means that long-term borrowing costs less than short-term borrowing. Economists monitor this condition because it has often preceded a recession.\n\nThis example shows the gap between the 10-year and the 2-year Treasury yield since 1990. The gap was negative before the recessions of 2001 and 2008. The longest negative period began in July 2022 and lasted 26 months, and no recession has been dated since.\n\nThe spread is an indicator, not a proof. A yield curve is a better choice for the rates of all maturities on one day.",
    components: [
      "Spread line: the 10-year yield minus the 2-year yield, by month",
      "Zero line: a dashed level that marks the start of negative values",
      "Shaded periods: the four recessions since 1990",
      "Pins: months in which the spread falls below zero",
      "Value axis: the size of the spread in percent",
    ],
    bestFor: [
      "Economic research: history of a common recession indicator",
      "Commercial banking: margin between deposit and lending rates",
      "Fixed income: slope of the yield curve over several decades",
      "Financial journalism: background graphic for a report on the economy",
      "Economics teaching: difference between an indicator and a forecast",
    ],
  },
  "valuation-bands": {
    description:
      "Valuation bands compare a value with its own long-term average. A shaded band marks the usual range around the average, so a value outside the band is unusually high or low.\n\nThis example measures the euro against 40 currencies, adjusted for prices, with a band of 10% on each side of the average. The euro was about 11% below its average in 2000 and 12% above it in 2009. In 2026, the euro is almost exactly at the average.\n\nA value can remain outside the band for years, so the bands are not a trading signal. Bollinger Bands are a better choice for short-term price movements.",
    components: [
      "Value line: the real exchange rate of the euro",
      "Average line: a dashed level at the mean since 1999",
      "Band: the usual range, 10% above and below the average",
      "Band edges: the limits that the legend names dear and cheap",
      "Index axis: values relative to the first quarter of 1999, which equals 100",
    ],
    bestFor: [
      "Equity analysis: price-to-earnings ratio of a share against its history",
      "International treasury: level of a currency against its long-term average",
      "Real estate: home prices relative to local incomes",
      "Commodities: oil price in a perspective of several decades",
      "Industry research: valuation of a sector against its own average",
    ],
  },
  "seasonality": {
    description:
      "A seasonality chart shows how a price typically behaves in each calendar month. The columns represent the share of years in which the price rose, and the line represents the average change. Both measures are necessary, because one exceptional year can distort an average.\n\nThis example covers 20 years of natural gas prices in the United States. The price rose most often in May, in 15 of the 20 years. The steepest average decline, about 7%, occurs in March, when the heating season ends.\n\nA sample of 20 years is small, and past patterns do not have to repeat. A line chart is a better choice for the course of one specific year.",
    components: [
      "Columns: the percentage of years in which the price rose",
      "Line: the average change from the previous month",
      "Left axis: the scale for the columns, from 0% to 100%",
      "Right axis: the scale for the average change",
      "Reference line: a dashed level at half of the years",
      "Legend: the measure behind the columns and the line",
    ],
    bestFor: [
      "Energy procurement: months in which gas or power prices usually rise",
      "Demand planning: strong and weak sales months of a product",
      "Travel agencies: ticket prices by month of departure",
      "Agriculture: grain prices before and after the harvest",
      "Investment research: average return of an index by calendar month",
    ],
  },
  "new-highs-and-lows": {
    description:
      "New highs and lows are counts of the market members that reach their highest or lowest value in a year. Columns above zero represent new highs, and columns below zero represent new lows. A large number of new highs indicates widespread strength.\n\nThis example covers 18 currencies against the dollar. The currencies set 63 one-year highs in January 2026 and 61 one-year lows in December 2026, which indicates a reversal of the trend.\n\nThe count requires a full year of history, so a new member does not contribute at first. The advance-decline line is a better choice for a smoother view of the same market.",
    components: [
      "High columns: the number of new one-year highs, above zero",
      "Low columns: the number of new one-year lows, below zero",
      "Count axis: the number of records in each period",
      "Index panel: the combined value of the 18 currencies",
      "Time axis: two years of business days",
    ],
    bestFor: [
      "Stock exchanges: number of record prices in daily market statistics",
      "Sector analysis: strength within one industry",
      "Digital asset research: number of coins at a one-year high",
      "Raw materials: supply shortages that appear as price records",
      "Merchandising: products with record or lowest sales by week",
    ],
  },
  "rolling-correlation": {
    description:
      "Rolling correlation measures how closely two series move together within a moving window of recent observations. Values above zero indicate movement in the same direction, and values below zero indicate movement in opposite directions.\n\nThis example compares the Mexican peso and the Japanese yen against the dollar over a window of 20 days. The correlation is positive for most of the two years and negative in December 2026.\n\nA short window reacts quickly but fluctuates, while a longer window is more stable. Correlation does not prove cause and effect. A scatter plot is a better choice for one overall result.",
    components: [
      "Price panel: the peso and the yen, both set to 100 at the start",
      "Correlation columns: the result for the last 20 daily changes",
      "Column colors: one for movement together and one for movement apart",
      "Correlation axis: a fixed scale from -1 to 1",
      "Pins: dates when the relationship changes for two weeks or more",
      "Legend: the series and the two directions of movement",
    ],
    bestFor: [
      "Portfolio construction: diversification effect between two holdings",
      "Currency hedging: effectiveness of a hedge over time",
      "Quantitative research: stability of pairs that usually move together",
      "Marketing analytics: relationship between advertising spend and sales",
      "IT operations: relationship between server load and response time",
    ],
  },
  "mcclellan-oscillator": {
    description:
      "The McClellan oscillator measures whether participation in a market move grows or shrinks. The calculation takes the daily number of rising members minus falling members and subtracts its slow average from its fast average. Values above zero mean that more members join the rise.\n\nThis example uses 18 currencies against the dollar in place of the stocks of an index. The lowest values occur in September 2026, when most of the currencies lost value against the dollar.\n\nThe oscillator crosses zero often, so a single crossing has limited meaning. The advance-decline line is a better choice for readers who are new to this type of indicator.",
    components: [
      "Oscillator columns: the difference between the fast and the slow average",
      "Column colors: one for values above zero and one for values below",
      "Summation line: the running total of the oscillator, which moves slowly",
      "Pins: crossings of zero that last two weeks or more",
      "Index panel: the value of the 18 currencies as one line",
    ],
    bestFor: [
      "Technical analysis: loss of participation during a rally",
      "Index research: breadth of a stock market over several years",
      "Futures markets: short-term swings of the market as a whole",
      "Crypto research: participation across a large set of coins",
      "University courses: construction of a breadth indicator",
    ],
  },
};
