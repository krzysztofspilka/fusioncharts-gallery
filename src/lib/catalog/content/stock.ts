import type { ChartContent } from "@/lib/catalog/types";

export const stockContent: Record<string, ChartContent> = {
  "candlestick": {
    description:
      "A candlestick chart shows how a price moved within each period, with one candle for each period. The body spans the opening and closing prices, and the wicks reach the highest and lowest prices.\n\nThis example shows the dollar in yen through 2026, with one candle for each week. In 29 of the 50 weeks, the rate closed above its open. In the last week of July, the dollar opened close to its high for the year and lost more than four yen by Friday.\n\nA candlestick chart is suitable when the range within each period matters. A line chart of closing prices is a better choice when only the direction is of interest.",
    components: [
      "Body: the range between the opening and the closing rate of the week",
      "Wicks: thin lines that extend to the highest and the lowest rate",
      "Color: green for a close above the open, red for a close below it",
      "Time axis: the weeks of 2026, labeled by month",
      "Price axis: the value of one dollar in yen",
    ],
    bestFor: [
      "Brokerage: daily share prices on the main screen of a trading app",
      "Treasury: weekly movement of a currency pair before payments abroad",
      "Commodities: price of crude oil futures over the life of a contract",
      "Equity research: price reaction around an earnings release",
      "Meteorology: daily temperature range with a morning and an evening reading",
    ],
  },
  "ohlc-chart": {
    description:
      "An OHLC chart draws the open, high, low and close of each period on one thin vertical bar. The bar spans the low to the high. A tick on the left marks the open, and a tick on the right marks the close.\n\nThis example shows 102 weeks of the dollar in yen. The rate fell to about 141 yen in April 2025 and reached almost 164 yen in July 2026.\n\nAn OHLC chart has room for more periods than a candlestick chart because its bars are narrower. The ticks are hard to read on a small screen, where candles or a line of closing prices are more suitable.",
    components: [
      "Vertical bar: the range from the lowest to the highest rate of the week",
      "Left tick: the first rate of the week",
      "Right tick: the last rate of the week",
      "Range selector: buttons that show one year or the full period",
      "Time navigator: a small overview with handles that set the visible dates",
    ],
    bestFor: [
      "Publishing: price history in black-and-white print",
      "Energy trading: two years of natural gas futures in one view",
      "Fund research: price history of a security in a compact report",
      "Agriculture: weekly wheat prices across several harvests",
      "University courses: the four prices of a trading period in an introductory lecture",
    ],
  },
  "stock-chart-with-volume": {
    description:
      "A stock chart with volume combines a price chart with a panel that shows how much was traded in each period. Both panels share one time axis. Analysts read a price change on high volume as better supported than the same change on low volume.\n\nThis example uses simulated daily prices and volume because no open source publishes trading volume. The price falls to about 45 dollars in June and then rises above 60 dollars, while the volume stays at a similar level.\n\nThe volume panel takes space from the price. A candlestick chart is more suitable when volume is not relevant.",
    components: [
      "Candles: the daily price of the simulated share in the upper panel",
      "Volume columns: the number of shares traded on each day",
      "Shared time axis: the trading days of both panels",
      "Value axes: separate scales for dollars and shares",
      "Range selector: buttons for the last six months or all data",
      "Time navigator: an overview that zooms both panels at once",
    ],
    bestFor: [
      "Investor relations: share price and turnover on a company website",
      "Brokerage apps: the default view of a listed company",
      "Cryptocurrency: price and traded amount of a coin on an exchange",
      "Equity research: trading activity on the day of quarterly results",
      "Market surveillance: unusual volume before a public announcement",
    ],
  },
  "candlestick-with-moving-average": {
    description:
      "A candlestick chart with a moving average shows each price together with the average of a fixed number of past periods. The average removes short-term variation and makes the direction visible. Analysts read closes above the average as a rising trend and closes below it as a falling trend.\n\nThis example shows the dollar in yen with the average of the last 10 weekly closes. From October 2025 the rate closed above the average for 16 weeks in a row. The series ended in late January 2026.\n\nA moving average follows the price with a delay because it uses past values. A shorter average reacts sooner but gives more false signals. A moving average crossover chart compares a short and a long average.",
    components: [
      "Candles: the weekly range and direction of the rate",
      "Average line: the mean close of the past 10 weeks",
      "Value axis: the exchange rate in yen per dollar",
      "Time axis: the weeks from January 2025 to December 2026",
      "Crossline: the date under the pointer, with the rate in a tooltip",
    ],
    bestFor: [
      "Foreign exchange: direction of a currency pair without weekly fluctuations",
      "Utilities: wholesale gas prices and their underlying trend",
      "Portfolio management: position of a share relative to its recent average",
      "Procurement: steel prices against a 10-week average before contract talks",
      "Investor education: effect of averaging on a price series",
    ],
  },
  "kagi": {
    description:
      "A kagi chart shows the direction of a price with one continuous line and leaves out time. The line extends while the price moves in one direction. When the price reverses by a set amount, the line steps to the right and continues in the opposite direction.\n\nThis example shows 102 weekly closes of the dollar in yen, with a reversal amount of 1%. The line becomes thick and green above the previous high. Below the previous low, the line becomes thin and red.\n\nA kagi chart does not show how long a movement lasted. A candlestick chart is a better choice when dates matter.",
    components: [
      "Vertical lines: movements of the rate in one direction",
      "Horizontal steps: reversals of 1% or more",
      "Thick green line: a rate above the previous high",
      "Thin red line: a rate below the previous low",
      "Price axis: the weekly close in yen per dollar",
    ],
    bestFor: [
      "Precious metals: main turning points of the gold price",
      "Currency research: number of reversals in a pair over two years",
      "Cryptocurrency: direction of a volatile coin without small fluctuations",
      "Long-term investing: major movements of a share over several years",
      "Financial history: price charting methods that predate computers",
    ],
  },
  "real-time-candlestick": {
    description:
      "A real-time candlestick chart adds new candles as prices arrive. Earlier candles remain in the chart, so users can zoom into past data while the chart continues to update.\n\nThis example simulates one-minute candles because no open source publishes intraday prices. A new candle arrives every second, which shortens the wait for an update. In an application, the candles come from a live price feed.\n\nA live chart is less suitable for reports because its content changes. A standard candlestick chart of a completed trading day serves that purpose better.",
    components: [
      "Candles: one minute of simulated prices each",
      "Latest candle: the most recent minute, added on the right",
      "Time axis: the minutes after the market opens at 09:30",
      "Price axis: the simulated price in dollars",
      "Time navigator: an overview of all candles received so far",
      "Pause button: a control that stops and resumes the updates",
    ],
    bestFor: [
      "Brokerage apps: current price of a share during market hours",
      "Crypto exchanges: a market that trades around the clock",
      "Power trading: intraday electricity prices in a control room",
      "Foreign exchange: a currency pair on the screen of a dealing desk",
      "Broadcasting: a live market price in a financial news studio",
    ],
  },
  "bollinger-bands": {
    description:
      "Bollinger Bands are two lines at an equal distance above and below a 20-period moving average of a price. The distance is two standard deviations of the same 20 closes. The bands therefore widen when the price varies more, and they narrow when it varies less.\n\nThis example applies the bands to weekly rates of the dollar in yen. The bands were narrowest in mid-July 2026. One week later the rate closed above the upper band, and in the following week the dollar fell by more than four yen.\n\nBollinger Bands show how far a price is from its average, but not the direction of the next movement. Average true range is more suitable when only volatility is of interest.",
    components: [
      "Upper band: the 20-week average plus two standard deviations",
      "Lower band: the 20-week average minus two standard deviations",
      "Middle line: the average of the last 20 weekly closes",
      "Candles: weekly rates, which close inside the bands most of the time",
      "Marker S: the week with the narrowest bands",
    ],
    bestFor: [
      "Options trading: periods of low volatility in an underlying share",
      "Treasury: distance of an exchange rate from its 20-week average",
      "Quality control: process measurements inside limits that adapt to variation",
      "Oil trading: volatility of crude prices around supply news",
      "Quantitative research: price and volatility in a single chart",
    ],
  },
  "rsi": {
    description:
      "The relative strength index (RSI) measures the momentum of a price on a scale from 0 to 100. The index compares the average gain with the average loss of the last 14 periods. Analysts call a reading above 70 overbought and a reading below 30 oversold.\n\nThis example calculates RSI from weekly closes of the dollar in yen. The rate rose from 142 yen in April 2025 to almost 164 yen in July 2026, while RSI stayed between 34 and 68. A long and steady rise therefore does not require an extreme reading.\n\nIn a strong trend, RSI can remain above 70 for many weeks. The index is therefore usually read together with a second indicator, for example ADX for trend strength.",
    components: [
      "RSI line: the 14-week index in the lower panel",
      "Normal range: the shaded zone between 30 and 70",
      "Index axis: the fixed scale from 0 to 100",
      "Candles: the weekly rate in the upper panel",
      "Marker D: a divergence, where the rate made a higher high and RSI a lower one",
    ],
    bestFor: [
      "Stock screening: shares with a reading above 70 or below 30",
      "Currency research: momentum of several pairs on one common scale",
      "Cryptocurrency: speed of a price rise over 14 days",
      "Brokerage apps: a momentum panel below the share price",
      "Investor education: difference between the level and the momentum of a price",
    ],
  },
  "macd": {
    description:
      "Moving average convergence divergence (MACD) measures momentum as the difference between a fast and a slow exponential average. The averages cover 12 and 26 periods. A nine-period average of the difference forms the signal line, and a histogram shows the gap between the two lines.\n\nThis example calculates MACD from weekly closes of the dollar in yen. The MACD line reached its highest value in mid-January 2026 and crossed below the signal line two weeks later. The rate declined until February and then resumed its rise.\n\nTraders read a cross above the signal line as rising momentum and a cross below it as falling momentum. MACD does not measure the strength of a trend, for which ADX is more suitable.",
    components: [
      "MACD line: the 12-week exponential average minus the 26-week average",
      "Signal line: the nine-week exponential average of the MACD line",
      "Histogram: the MACD line minus the signal line",
      "Markers B and S: crossings above and below the signal line",
      "Marker Z: a crossing of the zero line",
      "Candles: the weekly rate above the MACD panel",
    ],
    bestFor: [
      "Futures trading: momentum of crude oil on daily or weekly prices",
      "Foreign exchange: loss of momentum in a long currency trend",
      "Stock screening: shares that crossed the signal line in the past week",
      "Technical research: comparison of momentum phases in market history",
      "Financial training: construction of an indicator from two averages",
    ],
  },
  "technical-analysis-dashboard": {
    description:
      "A technical analysis dashboard combines a price chart with several indicators in separate panels. All panels share one time axis, so a change of the visible period applies to each of them. Analysts compare the price and the indicators for the same week.\n\nThis example shows the dollar in yen with Bollinger Bands, above panels for RSI and MACD. In April 2025 the rate was close to its low, and RSI fell to 34. The MACD histogram reached its lowest value in the same week.\n\nEvery panel is calculated from the same price, so agreement between the indicators is not independent confirmation. On a phone, a price chart with one indicator is easier to read.",
    components: [
      "Price panel: weekly candles inside Bollinger Bands",
      "RSI panel: the 14-week index with the range from 30 to 70 shaded",
      "MACD panel: two lines and a histogram of their difference",
      "Shared time axis: the same weeks in all three panels",
      "Crossline: a vertical line that marks one date in the panels",
      "Range selector: buttons for one year or the complete history",
    ],
    bestFor: [
      "Trading desks: a complete technical view of one market",
      "Sell-side research: the chart page of a weekly currency report",
      "Brokerage apps: an advanced view for experienced clients",
      "Energy trading: price and momentum of a futures contract before the opening",
      "Professional training: agreement and conflict between common indicators",
    ],
  },
  "money-flow-chart": {
    description:
      "A money flow chart shows whether trading volume is concentrated on days that close near the high or near the low of their range. Closes near the high count as buying pressure, and closes near the low count as selling pressure. The money flow value averages this pressure over 20 days.\n\nThis example analyzes simulated prices and volume, because open sources do not provide trading volume. The price reaches its peak on 20 August. Three weeks later, the money flow turns negative and remains below zero.\n\nFour panels need the full height of a screen. When space is limited, a Chaikin money flow chart shows the price and the indicator in two panels.",
    components: [
      "Price bars: the daily open, high, low and close of the simulated share",
      "Volume columns: shares traded on rising and on falling days",
      "A/D line: the running total of volume, weighted by the position of each close",
      "Money flow area: buying pressure in green above zero, selling pressure in red below it",
      "Marker Z: a change of sign that lasts for ten days or more",
      "Marker D: a divergence between the price and the money flow",
    ],
    bestFor: [
      "Institutional trading: buying and selling pressure in a share over 20 days",
      "Fund management: signs of distribution in a large holding",
      "Market research: volume behind a new annual high",
      "Crypto exchanges: net pressure on a coin in an advanced chart view",
      "Compliance: unusual accumulation ahead of a takeover offer",
    ],
  },
  "performance-comparison": {
    description:
      "A performance comparison chart shows the percentage change of several prices since a common start date. Every line starts at zero, so prices with different units and levels become comparable.\n\nThis example compares five currencies against the dollar in 2026. The yuan is the only currency that gained, with a rise of 4.25%. The euro recorded the largest loss, at 8.9%.\n\nThe result depends on the start date, and another date can change the order of the lines. The chart is suitable for up to about six lines. For more items, a bar chart of the final change is clearer.",
    components: [
      "Lines: the change in value of each currency since 2 January 2026",
      "Zero line: the common starting level",
      "Percentage axis: the gain or loss against the dollar",
      "Legend: the five currencies and their colors",
      "Time navigator: a control that limits the view to a shorter period",
    ],
    bestFor: [
      "Fund reporting: a fund against its benchmark index",
      "Corporate treasury: invoice currencies against the home currency",
      "Investor relations: the company share against its main competitors",
      "Retail: sales growth of regions since the start of the year",
      "Marketing: growth of channels since the launch of a campaign",
    ],
  },
  "stock-events-and-levels": {
    description:
      "Stock events and levels are annotations that place a price chart in context. A flag marks the period of a news event, and a horizontal line marks a price that the market has returned to several times.\n\nThis example shows the dollar in yen with five news events and a line at 160 yen. At the end of April 2026 the rate passed 160 yen, and Japan began to buy yen. At the end of July, when the rate was almost 164 yen, Japan bought a record amount in one day.\n\nA flag shows that an event and a price change occurred together, not that one caused the other. Five or six annotations are a practical limit. A table is more suitable for a complete list of events.",
    components: [
      "Candles: the weekly rate of the dollar in yen",
      "Flags: news events, with the details in a tooltip",
      "Level line: the rate of 160 yen per dollar",
      "Lower columns: the yen bought by Japan in each week, in trillions",
      "Time axis: the common dates of the rate and the purchases",
    ],
    bestFor: [
      "Investor relations: quarterly results and announcements on the share price",
      "Central banking: an exchange rate and the dates of market interventions",
      "Financial journalism: a price history with its turning points",
      "Commodities: production decisions and their dates on the oil price",
      "Compliance: share price around the publication of inside information",
    ],
  },
  "intraday-with-vwap": {
    description:
      "An intraday chart with VWAP shows prices within the trading day together with the volume-weighted average price. VWAP is the average price since the start of the session, with each price weighted by its volume. A price above VWAP is higher than the average paid on that day.\n\nThis example covers five trading days in steps of 15 minutes. The data is simulated because intraday prices are not available from an open source. The average starts again each morning.\n\nVWAP varies most in the first hour, when few trades contribute to the average. The measure does not extend beyond one session. Anchored VWAP is a better choice for an average since a certain date.",
    components: [
      "Candles: simulated prices in steps of 15 minutes",
      "VWAP line: the average price paid since the start of the day",
      "Band: one standard deviation above and below VWAP",
      "Volume columns: the volume of rising and falling intervals",
      "Time axis: trading hours only, without the nights",
    ],
    bestFor: [
      "Trade execution: fill price of a large order against the daily average",
      "Brokerage: an execution benchmark in a client report",
      "Power trading: hourly electricity prices against their weighted average",
      "Cryptocurrency: average price of a coin since midnight",
      "Transaction cost analysis: execution quality across several brokers",
    ],
  },
  "heikin-ashi": {
    description:
      "A Heikin Ashi chart is a candlestick chart with averaged prices. Each candle combines the prices of its own period with the previous candle. Short reversals therefore disappear, and longer movements keep one color.\n\nThis example shows weekly candles of the dollar in yen, with the real close as a dotted line. In March 2025 the first green candle appeared after nine red ones, but the rate did not reach its low until mid-April. In late July 2026 a red candle ended a series of 11 green ones, and the decline continued.\n\nAveraged candles do not show real prices. A standard candlestick chart is a better choice for orders and exact price levels.",
    components: [
      "Averaged open: the midpoint of the body of the previous candle",
      "Averaged close: the mean of the four prices of the week",
      "Dotted line: the real close of each week",
      "Marker G: the first green candle after six or more red ones",
      "Marker R: the first red candle after six or more green ones",
    ],
    bestFor: [
      "Trend research: length of price trends in different markets",
      "Commodities: sustained rises in raw material prices",
      "Crypto trading: trend of a coin with high daily volatility",
      "Brokerage apps: an alternative candle style for clients",
      "Technical training: benefits and limits of smoothed prices",
    ],
  },
  "depth-chart": {
    description:
      "A depth chart shows the total size of the orders that wait in a market up to each price. Buy orders accumulate to the left of the current price, and sell orders accumulate to the right. A steep step, known as a wall, represents a large order at one price.\n\nThis example is based on a simulated order book because no open source publishes one. A large order to buy waits at $98.00, and a large order to sell waits at $102.50.\n\nOrders can be canceled at any time, so a depth chart describes only the current moment. An order book is more suitable for the size at each individual price.",
    components: [
      "Bid area: the total size of the buy orders down to each price",
      "Ask area: the total size of the sell orders up to each price",
      "Mid price: the dashed line at $100.00, halfway between the best orders",
      "Price axis: the levels from $95.00 to $105.00",
      "Size axis: the orders waiting, added up from the mid price",
    ],
    bestFor: [
      "Crypto exchanges: market depth beside the order form",
      "Institutional trading: price impact of a large order before execution",
      "Market making: liquidity on both sides of the spread",
      "Electricity markets: supply and demand bids in an auction",
      "Economics courses: price formation from supply and demand",
    ],
  },
  "volume-profile": {
    description:
      "A volume profile shows how much was traded at each price over a period. Each row represents a price range, and its length represents the volume. The value area is the group of rows that holds about 70% of the volume.\n\nThis example distributes simulated volume over 14 price ranges, because no open source publishes real volume. The longest row, near $101.60, is the point of control. Above $120.00, each row is shorter than the one below it.\n\nA volume profile does not show when the trades took place. A stock chart with volume is a better choice for the volume of each day.",
    components: [
      "Rows: 14 price ranges of equal width",
      "Green and red segments: the volume of rising and falling days",
      "Value area: the rows in full color, with 71% of the volume",
      "Point of control: the row with the highest volume, labeled POC",
      "Volume axis: the traded volume in millions",
    ],
    bestFor: [
      "Futures trading: price ranges with high and low liquidity",
      "Fund management: price levels at which most shares changed hands",
      "Auction houses: number of bids in each price range",
      "Cryptocurrency: most traded price ranges of a coin",
      "Retail pricing: units sold at each price point",
    ],
  },
  "market-map": {
    description:
      "A market map shows the members of a market as tiles in a tree map. The area of a tile represents the weight of a member, and the color represents its change in value.\n\nThis example shows 16 currencies from the broad dollar index of the Federal Reserve, grouped by region. Only two of them gained against the dollar in 2026. The won rose by 7.7% and the yuan by 4.3%.\n\nSmall tiles have little room for a label, so a tooltip provides the details. A bar chart is more suitable for an exact ranking of the changes.",
    components: [
      "Tiles: one for each currency, sized by its weight in the index",
      "Tile color: red for a loss and green for a gain against the dollar",
      "Groups: the three regions that contain the tiles",
      "Tile labels: the name of the currency and its change in percent",
      "Color scale: the range from the weakest to the strongest change",
    ],
    bestFor: [
      "Stock exchanges: index members at the close of trading",
      "Asset management: portfolio holdings by size and return",
      "Financial news: a market overview above the daily report",
      "Cryptocurrency: coins by market capitalization and daily change",
      "Retail: departments by revenue and annual growth",
    ],
  },
  "monthly-returns-heat-map": {
    description:
      "A monthly returns heat map shows the percentage change of a price in a grid of years and months. Green cells represent gains, and red cells represent losses. A stronger color represents a larger change.\n\nThis example shows the dollar against the yen since 2019. October was positive in six of eight years, with an average gain of 2%. July was positive in only two of eight years.\n\nEight years are a small sample, and one extreme month changes an average considerably. A line chart of the running total is more suitable for the overall result.",
    components: [
      "Rows: the years from 2019 to 2026",
      "Columns: the months from January to December",
      "Cells: the change of one month in percent",
      "Average row: the mean change of each month over all years",
      "Color scale: the relation between color and percentage change",
    ],
    bestFor: [
      "Fund reporting: the track record in a monthly factsheet",
      "Commodities: seasonal patterns in natural gas prices",
      "Retail planning: year-on-year sales growth by month",
      "Tourism: change in overnight stays by season",
      "Web analytics: monthly change in visits over several years",
    ],
  },
  "moving-average-crossover": {
    description:
      "A moving average crossover is the point where a fast average of a price crosses a slow average. Traders read a cross above the slow average as the start of a rise. A cross below the slow average is read as the start of a decline.\n\nThis example shows the dollar in yen with averages over 10 and 40 weeks, which cross four times in two years. The cross of October 2025, at 152 yen, preceded a long rise. The cross of September 2026 came after the decline had ended.\n\nAverages react with a delay, so a crossover confirms a trend and does not predict one. In a market without a trend, the averages cross often. ADX is more suitable for the question of whether a trend is present.",
    components: [
      "Fast average: the mean close of 10 weeks, which reacts sooner",
      "Slow average: the mean close of 40 weeks, which reacts later",
      "Marker B: a cross of the fast average above the slow average",
      "Marker S: a cross of the fast average below the slow average",
      "Candles: the weekly rate behind both averages",
    ],
    bestFor: [
      "Systematic trading: historical tests of a rule-based trend strategy",
      "Fund management: trend changes in long-term positions",
      "Metals trading: multi-month cycles in copper prices",
      "Supply chain planning: recent demand against the average of the year",
      "Finance courses: delay of signals that are based on averages",
    ],
  },
  "stochastic-oscillator": {
    description:
      "The stochastic oscillator shows where a price closed within its recent range, on a scale from 0 to 100. A value of 100 represents the highest price of the last 14 periods, and 0 represents the lowest. Analysts call a reading above 80 overbought and a reading below 20 oversold.\n\nThis example applies the oscillator to weekly rates of the dollar in yen. From October 2025 to January 2026, the %K line stayed above 80 for 14 weeks while the rate continued to rise.\n\nThe oscillator is most informative in a market that moves sideways. Moving averages are more suitable for a market with a strong trend.",
    components: [
      "Line %K: the position within the 14-week range, averaged over three weeks",
      "Line %D: the three-week average of %K",
      "Normal range: the shaded zone from 20 to 80",
      "Marker H: a week when %K falls back below 80",
      "Marker L: a week when %K rises back above 20",
      "Candles: the weekly prices that define the range",
    ],
    bestFor: [
      "Foreign exchange: short-term swings in a pair without a clear trend",
      "Stock screening: shares close to the top or bottom of their 14-day range",
      "Oil trading: position of the price within a stable trading range",
      "Algorithmic trading: a normalized input for rule-based models",
      "Professional certification: exam material on momentum oscillators",
    ],
  },
  "ichimoku-cloud": {
    description:
      "The Ichimoku cloud is a trend indicator with five lines, two of which enclose a shaded area called the cloud. Analysts read a price above the cloud as a rising trend and a price below the cloud as a falling trend. Within the cloud, the trend is unclear.\n\nThis example shows the dollar in yen by week. The rate closed above the cloud in October 2025 and did not close below it again. The cloud of each week is calculated from prices of half a year earlier.\n\nThe Ichimoku cloud contains many elements and requires practice. A single moving average is a better choice for a quick view of the trend.",
    components: [
      "Candles: the weekly rate in relation to the cloud",
      "Conversion and base lines: the midpoints of the 9-week and 26-week ranges",
      "Span A: the average of the conversion and base lines, moved 26 weeks ahead",
      "Span B: the midpoint of the 52-week range, moved 26 weeks ahead",
      "Cloud: the area between both spans, green when span A is the higher one",
      "Lagging span: the weekly close, moved back by 26 weeks",
    ],
    bestFor: [
      "Foreign exchange: medium-term trend of yen pairs",
      "Asset management: trends that last for several months",
      "Cryptocurrency: long price cycles on weekly data",
      "Technical research: support levels and trend in one chart",
      "Brokerage apps: an optional indicator for experienced users",
    ],
  },
  "fibonacci-retracement": {
    description:
      "Fibonacci retracement is a set of horizontal levels that divide the distance between a low and a high at fixed percentages. The levels show how much of a price movement has been reversed.\n\nThis example measures the rise of the dollar from 146 to 164 yen between September 2025 and July 2026. The rate then closed below the first three levels. The decline ended slightly above the fourth level, 61.8%.\n\nThe percentages are a convention, and their influence comes from the number of traders who observe them. The levels depend on the selected low and high, so a report has to name both. Pivot points are more suitable when levels must follow a fixed calculation.",
    components: [
      "Level 0%: the high of the movement, at ¥163.86",
      "Level 100%: the low of the movement, at ¥146.36",
      "Intermediate levels: five fixed percentages, from 23.6% to 78.6%",
      "Arrow markers: the first close below each level after the high",
      "Candles: weekly rates before and after the high",
    ],
    bestFor: [
      "Technical trading: depth of a decline after a strong rise",
      "Currency research: comparison of corrections in different pairs",
      "Commodities: share of a copper price rise that has been reversed",
      "Cryptocurrency: extent of a pullback after a rally",
      "Behavioral finance: effect of price levels that many traders observe",
    ],
  },
  "supertrend": {
    description:
      "Supertrend is a single line that shows the direction of a trend by its position. The line is below the price in a rising trend and above the price in a falling trend. The distance depends on average true range, a measure of how much the price usually moves.\n\nThis example shows the dollar in yen with a distance of three average true ranges, each calculated over 14 weeks. The line changed sides six times in two years. The change of February 2026 was reversed four weeks later.\n\nSupertrend produces false changes in a market that moves sideways, and the line does not show how strong a trend is. ADX is a better choice for the strength of a trend.",
    components: [
      "Green line: the trend line below the rate during a rising trend",
      "Red line: the trend line above the rate during a falling trend",
      "Marker B: a close above the line, which moves below the rate",
      "Marker S: a close below the line, which moves above the rate",
      "Candles: the weekly closes that decide the side of the line",
    ],
    bestFor: [
      "Brokerage apps: a first trend indicator for new investors",
      "Foreign exchange: trend direction of ten pairs in one overview",
      "Metals trading: long price movements in silver and platinum",
      "Risk management: a stop level that follows the price",
      "Quantitative research: a baseline rule for comparison with trend models",
    ],
  },
  "trend-channel": {
    description:
      "A trend channel is a straight line fitted to a price series, with one parallel line above and one below. The middle line shows the direction of the price. The outer lines show how far the price usually deviates from that direction.\n\nThis example fits the line to 102 weekly closes of the dollar in yen. The middle line rises by about 15 yen in two years. Only the first four weeks closed outside the channel, above the upper line.\n\nThe channel is fitted to the complete period and changes when new data arrives. A moving average is more suitable for a price that does not follow a straight line.",
    components: [
      "Middle line: the straight line with the best fit to the weekly closes",
      "Outer lines: two standard deviations above and below the middle line",
      "Shaded area: the range of normal deviation from the trend",
      "Candles: weekly rates inside and outside the channel",
      "Time axis: the two years that the line is fitted to",
    ],
    bestFor: [
      "Real estate: house prices in relation to their long-term trend",
      "Equity research: pace of a price rise over several years",
      "Revenue planning: monthly revenue above and below its trend",
      "Energy forecasting: annual growth in electricity demand",
      "Pension funds: deviation of an index from its historical trend",
    ],
  },
  "drawdown-chart": {
    description:
      "A drawdown chart shows how far a value is below its highest level so far. The line is at zero when the value reaches a new peak. The depth of the area represents the loss, and its width represents the time to recovery.\n\nThis example shows the weekly value of the euro in dollars. The euro reached its peak of $1.1885 at the end of January 2026. By December the value was 10% lower, which is the deepest point of the chart.\n\nA drawdown chart contains losses only. A monthly returns heat map is a better choice for gains and losses by month.",
    components: [
      "Euro line: the weekly close in dollars",
      "Peak line: the highest close so far",
      "Drawdown area: the distance below the peak in percent",
      "Marker M: the deepest point of the period",
      "Value axes: dollars in the upper panel and percent in the lower panel",
    ],
    bestFor: [
      "Fund reporting: maximum loss and recovery time in a client document",
      "Risk management: loss of a trading strategy against its limit",
      "Pension funds: effect of a market crisis on total assets",
      "Private banking: risk of a portfolio in a client meeting",
      "Online retail: distance of weekly revenue from its best week",
    ],
  },
  "order-book": {
    description:
      "An order book lists the orders that wait in a market at each price. Sell orders are above the spread, and buy orders are below it. The spread is the difference between the lowest selling price and the highest buying price.\n\nThis example shows the best eight prices on each side, with a spread of 50 cents. The orders are simulated because real order books are not published as open data. The largest order, with a size of 240, is an order to buy at $98.00.\n\nAn order book shows only the prices nearest to the spread, and any order can be canceled within a second. A depth chart is more suitable for the total size over a wider price range.",
    components: [
      "Red bars: the size of the sell orders at each price",
      "Green bars: the size of the buy orders at each price",
      "Spread row: the empty row between both sides, labeled $0.50",
      "Price labels: steps of 25 cents along the vertical axis",
      "Bar labels: the exact size at each price",
    ],
    bestFor: [
      "Trading platforms: current bids and offers beside the price chart",
      "Trade execution: division of a large order into smaller parts",
      "Ticket resale: offers and requests at each price",
      "Carbon markets: open bids for emission allowances",
      "Market structure research: width of the spread at different times of day",
    ],
  },
  "renko-chart": {
    description:
      "A renko chart shows price movement as bricks of equal size, without a time axis. A new brick appears only when the price has moved by the full brick size. Smaller fluctuations disappear, and a trend forms a series of steps in one direction.\n\nThis example converts 492 daily rates of the dollar in yen into 103 bricks of one yen each. May 2025 produced 12 bricks, and April 2026 produced only two.\n\nThe brick size determines the level of detail. Small bricks show more fluctuation, and large bricks show a reversal later. A candlestick chart is more suitable when the timing of a movement is relevant.",
    components: [
      "Green bricks: rises of one yen",
      "Red bricks: falls of one yen",
      "Brick axis: the order of the bricks, labeled with the month",
      "Price axis: the rate at the edges of each brick",
      "Tooltip: the price range of a brick and the day it formed",
    ],
    bestFor: [
      "Foreign exchange: trends without fluctuations below a set size",
      "Crypto trading: price direction of a coin without hourly variation",
      "Procurement: metal price changes that exceed a contract threshold",
      "Algorithmic trading: price data converted to equal steps",
      "Finance courses: comparison of price-based and time-based charts",
    ],
  },
  "relative-rotation-graph": {
    description:
      "A relative rotation graph plots several items by relative strength and momentum. The two axes divide the graph into four quadrants, and items usually move through them in a clockwise direction. A trail shows the recent path of each item.\n\nThis example shows five currencies against the dollar over the last eight weeks. In December 2026 all five were on the left side, which means below their 10-week average. Only the Australian dollar was in the improving quadrant.\n\nThe trails overlap when the graph contains more than about ten items. A performance comparison chart is easier to explain to a general audience.",
    components: [
      "Trails: the last eight weekly positions of each currency",
      "Large dot: the latest week",
      "Strength axis: the value in relation to its 10-week average, which equals 100",
      "Momentum axis: the strength in relation to four weeks earlier, which equals 100",
      "Quadrants: leading, weakening, lagging and improving",
      "Legend: the color of each currency",
    ],
    bestFor: [
      "Portfolio management: sectors relative to a benchmark index",
      "Currency strategy: rotation of several currencies against one base",
      "Equity research: a weekly page on changes in market leadership",
      "Sales management: regions relative to the company average",
      "Fund selection: momentum of country funds over recent weeks",
    ],
  },
  "hollow-candlestick": {
    description:
      "A hollow candlestick chart shows two comparisons in each candle. The body compares the close with the open: a hollow body means a rise, and a filled body means a fall. The color compares the close with the close of the previous period.\n\nThis example shows the dollar in yen over 102 weeks. In 10 of these weeks the candle is hollow and red: the rate rose during the week but closed below the previous week. A standard candlestick chart would show these weeks in green.\n\nReaders need an explanation of both comparisons. A standard candlestick chart is a better choice for a general audience.",
    components: [
      "Hollow body: a close above the open of the week",
      "Filled body: a close below the open of the week",
      "Green candle: a close above the close of the previous week",
      "Red candle: a close below the close of the previous week",
      "Wicks: the full range of rates within the week",
    ],
    bestFor: [
      "Stock trading: price gaps between one session and the next",
      "Foreign exchange: weekend movement of a currency pair",
      "News analysis: opening price after an announcement outside trading hours",
      "Brokerage apps: an additional candle style in the chart settings",
      "Investor education: difference between the open and the previous close",
    ],
  },
  "weekly-data-grouping": {
    description:
      "Weekly data grouping combines daily values into one candle for each week. The first value of the week becomes the open, and the last value becomes the close. The chart performs the calculation, so the source data remains daily.\n\nThis example receives 492 daily rates of the dollar in yen and draws about 100 weekly candles. The same daily table can also be shown by month.\n\nWeekly candles hide the movements within a week. A chart of daily values over fewer months is more suitable when single days matter.",
    components: [
      "Weekly candles: a summary of the daily rates of each week",
      "Wicks: the highest and the lowest daily rate of the week",
      "Time axis: two years in weekly intervals",
      "Range selector: buttons for the last year or the complete data",
      "Time navigator: an overview for the selection of a shorter period",
    ],
    bestFor: [
      "Web development: aggregation in the chart instead of the database",
      "Energy management: hourly consumption grouped by day",
      "Logistics: daily freight rates shown by week",
      "Economic research: long daily series in a readable form",
      "Brokerage apps: a switch between daily and weekly candles",
    ],
  },
  "average-true-range": {
    description:
      "Average true range (ATR) measures how much a price usually moves in one period. The true range is the distance between the high and the low, extended to the previous close when the price opens with a gap. ATR is the smoothed average of this range over 14 periods.\n\nThis example calculates ATR from weekly rates of the dollar in yen. The average weekly range was ¥2.68 in May 2025 and only ¥1.49 in June 2026.\n\nATR shows the size of movements, not their direction. The value is expressed in the unit of the price. A comparison of markets with different prices requires a conversion to percent.",
    components: [
      "ATR line: the average range of 14 weeks, in yen",
      "Line below the candles: the weekly close minus two ATR",
      "Candles: the weekly rate in the main panel",
      "Marker H: the week with the highest ATR",
      "Marker L: the week with the lowest ATR",
    ],
    bestFor: [
      "Risk management: position size in relation to price volatility",
      "Trading: distance of a stop order from the current price",
      "Treasury: usual weekly movement of a payment currency",
      "Energy trading: average daily range of power prices",
      "Insurance: normal variation of a weather index in a parametric policy",
    ],
  },
  "on-balance-volume": {
    description:
      "On-balance volume (OBV) is a running total of trading volume. The volume of a period is added when the price closes higher and subtracted when the price closes lower. Analysts read a rising line as volume that supports a price rise.\n\nThis example is based on simulated daily data because trading volume is not available from an open source. The price and the OBV line both reach their peak on 20 August and decline afterwards.\n\nOnly the direction of the line is meaningful, because its level depends on the start date. Chaikin money flow is more suitable for a comparison between securities.",
    components: [
      "OBV line: the running total of volume, in millions",
      "Volume columns: the daily volume, green for rising days and red for falling days",
      "Candles: the simulated daily price in the top panel",
      "Marker P: the peak of the OBV line",
      "Common time axis: the trading days of all three panels",
    ],
    bestFor: [
      "Equity trading: volume behind a price rise",
      "Fund management: accumulation of a share before company news",
      "Crypto research: volume trend during a rally",
      "Stock screening: shares with a price high but no OBV high",
      "Technical training: the principle of volume-based indicators",
    ],
  },
  "awesome-oscillator": {
    description:
      "The awesome oscillator measures momentum as the difference between a short and a long moving average. The averages cover 5 and 34 periods and use the midpoint between the high and the low. A value above zero means that recent prices are higher than the longer average.\n\nThis example calculates the oscillator from weekly rates of the dollar in yen. The highest column appears in December 2025, more than seven months before the rate reached its peak. Momentum can therefore decline long before a price does.\n\nThe markers identify patterns that occur often, so a single marker carries little information. MACD follows the same principle and is more widely known.",
    components: [
      "Green columns: values higher than in the previous week",
      "Red columns: values lower than in the previous week",
      "Zero line: the level at which both averages are equal",
      "Marker Z: a change between positive and negative values",
      "Markers S and T: the patterns known as saucer and twin peaks",
      "Candles: the weekly rate above the oscillator",
    ],
    bestFor: [
      "Currency trading: acceleration and slowdown of a pair",
      "Cryptocurrency: decline in momentum during a price rally",
      "Futures trading: change of momentum in stock index contracts",
      "Brokerage apps: an entry in the list of momentum indicators",
      "Technical analysis courses: recognition of saucer and twin peaks patterns",
    ],
  },
  "keltner-channels": {
    description:
      "Keltner Channels are two lines above and below an exponential moving average of a price. The distance is a multiple of average true range, which changes slowly. A single large movement therefore affects Keltner Channels less than Bollinger Bands.\n\nThis example uses a 20-week average and a distance of two average true ranges for the dollar in yen. After the marked close of October 2025, the rate rose for months. After the marked close of June 2026, the rise lasted about one month and a sharp fall followed.\n\nA close outside the channel shows current strength, not how long a movement will last. A volatility squeeze chart is a better choice for the identification of calm periods.",
    components: [
      "Upper channel line: the average plus two average true ranges",
      "Lower channel line: the average minus two average true ranges",
      "Center line: the exponential average of the weekly close over 20 weeks",
      "Candles: weekly rates in relation to the channel",
      "Arrow markers: the first close outside the channel after ten weeks inside",
    ],
    bestFor: [
      "Commodity trading: oil prices after a supply disruption",
      "Foreign exchange: first close of a pair outside its usual range",
      "Process engineering: measurements that leave their expected range",
      "Volatility research: calm and exceptional weeks in a price history",
      "Grain trading: wheat prices during a drought",
    ],
  },
  "price-channels": {
    description:
      "Price channels show the highest and the lowest price of a fixed number of past periods. The lines stay flat until the price sets a new extreme. A close beyond a line is called a breakout.\n\nThis example uses the 20 weeks before each candle for the dollar in yen. The breakout of October 2025, at 152 yen, came early in a long rise. The downward breakout of August 2026 came one week before the decline ended.\n\nMany breakouts are not followed by a longer movement, and the channel does not measure volatility. Bollinger Bands are more suitable when volatility is of interest.",
    components: [
      "Upper line: the highest rate of the previous 20 weeks",
      "Lower line: the lowest rate of the previous 20 weeks",
      "Middle line: the midpoint between the upper and the lower line",
      "Candles: the weekly rate inside the channel or beyond it",
      "Arrow markers: closes beyond the channel in a new direction",
    ],
    bestFor: [
      "Systematic trading: breakout rules based on 20-day extremes",
      "Procurement: highest and lowest purchase price of recent months",
      "Grid operation: record electricity demand of the season",
      "Climate monitoring: temperature records over a moving period",
      "Sales reporting: best and weakest week of the quarter",
    ],
  },
  "zig-zag": {
    description:
      "Zig zag is an indicator that connects the main highs and lows of a price with straight lines. A new line starts only when the price reverses by a set percentage. Smaller movements are ignored.\n\nThis example uses a threshold of 3% for the weekly close of the dollar in yen, which reduces two years to six lines. The first line is a fall of almost 10% to April 2025. The second line is a rise of 11% to January 2026.\n\nThe last line is provisional because its end point is not yet confirmed. Zig zag therefore describes the past and is not suitable as a signal. A moving average is a better choice for the current trend.",
    components: [
      "Zig zag line: movements of 3% or more between two turning points",
      "Marker H: a high, with the change since the previous turning point",
      "Marker L: a low, with the change since the previous turning point",
      "Last segment: a movement that is not yet confirmed",
      "Candles: the weekly data behind the simplified line",
    ],
    bestFor: [
      "Equity research: size and duration of past market movements",
      "Annual reports: main phases of a share price in one year",
      "Metals markets: sequence of rises and declines in the copper price",
      "Risk modeling: sample of historical declines above a threshold",
      "Trading courses: higher highs and higher lows in a rising trend",
    ],
  },
  "cumulative-profit-and-loss": {
    description:
      "Cumulative profit and loss is the running total of the results of an investment or a rule. The chart combines this total with the gain or loss of each period, so readers can identify the periods with the largest effect.\n\nThis example tests a rule for 2026 that holds $10,000 in each week after a close above the 10-week average. The rule ends the year with a loss of 43,700 yen. One week in late July lost 45,500 yen, which is more than the total loss.\n\nThe rule illustrates the chart and is not investment advice. A drawdown chart is more suitable for the depth and duration of losses.",
    components: [
      "Running total: the sum of all weekly results so far, in yen",
      "Green columns: weeks with a gain",
      "Red columns: weeks with a loss",
      "Plus and minus markers: the best and the worst week",
      "Shared time axis: the 50 weeks of 2026 in both panels",
    ],
    bestFor: [
      "Quantitative trading: historical test of a strategy before use",
      "Fund reporting: contribution of each month to the annual result",
      "Project finance: monthly surplus and cumulative balance",
      "Retail: profit of a branch since its opening",
      "Proprietary trading: daily result of a desk and its total for the quarter",
    ],
  },
  "logarithmic-price": {
    description:
      "A logarithmic price chart uses a scale on which equal distances represent equal percentage changes. A rise from 10 to 20 dollars has the same height as a rise from 100 to 200 dollars. On a linear scale, the second rise is ten times as high.\n\nThis example shows the price of Brent crude oil since 1987 on both scales. The 59% fall that ended in 1998 is barely visible on the linear scale. The logarithmic scale shows that this fall was not much smaller than the 70% fall of 2008.\n\nA logarithmic scale cannot represent zero or negative values. A linear scale is a better choice for a period of one or two years and for readers who do not know logarithms.",
    components: [
      "Upper line: the monthly price on a linear scale",
      "Lower line: the same price on a logarithmic scale",
      "Markers: the lowest point of each fall of 40% or more",
      "Price axes: dollars a barrel on both scales",
      "Time axis: the months since May 1987",
    ],
    bestFor: [
      "Long-term investing: a share price since the initial public offering",
      "Energy economics: oil price shocks over several decades",
      "Cryptocurrency: price history of a coin that grew a hundredfold",
      "Venture capital: user growth of a young company",
      "Epidemiology: case numbers during exponential growth",
    ],
  },
  "point-and-figure": {
    description:
      "A point and figure chart shows price movement in columns of X and O, without a time axis. A column of X represents a rising price, and a column of O represents a falling price. A new column starts only after a reversal of a set number of boxes.\n\nThis example uses boxes of one yen and a reversal of three boxes. The 492 daily rates of the dollar form 17 columns. The second column shows the fall from 157 to 141 yen in early 2025.\n\nThe chart emphasizes price levels and contains no dates. A candlestick chart is a better choice for the timing of a movement.",
    components: [
      "X columns: rising rates, with one X for each yen",
      "O columns: falling rates, with one O for each yen",
      "Breakout boxes: the first box beyond the previous column of the same kind",
      "Price axis: one grid line for each yen",
      "Legend: the symbols for rising and falling columns",
    ],
    bestFor: [
      "Foreign exchange: support and resistance levels of a pair",
      "Commodities: price movements of several years on one page",
      "Technical research: comparison of markets without calendar effects",
      "Equity trading: breakouts above earlier highs of a share",
      "University courses: a chart type that students can draw by hand",
    ],
  },
  "impulse-candles": {
    description:
      "Impulse candles are candles colored by trend and momentum instead of price direction. Green means that both rise, and red means that both fall. Blue means that trend and momentum disagree.\n\nThis example uses a 13-week exponential average for the trend and the MACD histogram for the momentum of the dollar in yen. Nine blue candles in a row started in late November 2025, followed by a red candle. In late July 2026 the color changed from green to red without a blue candle.\n\nThe color does not show whether a week closed higher or lower than it opened. A standard candlestick chart is more suitable for that purpose.",
    components: [
      "Green candles: a rising average and a rising histogram",
      "Red candles: a falling average and a falling histogram",
      "Blue candles: one of the two measures rises while the other falls",
      "Gray line: the exponential average of 13 weeks",
      "Color key: the meaning of the three colors, inside the chart",
    ],
    bestFor: [
      "Momentum trading: weeks when trend and momentum point in one direction",
      "Foreign exchange: identification of pairs with a clear direction",
      "Brokerage apps: a color mode for candles that includes two indicators",
      "Market research: frequency of neutral phases before a reversal",
      "Technical training: combination of two indicators in one color",
    ],
  },
  "moving-average-ribbon": {
    description:
      "A moving average ribbon is a group of moving averages with different lengths on one price chart. The averages spread apart during a strong trend and converge when the trend weakens. The shape of the group is more important than any single line.\n\nThis example draws eight averages over 5 to 40 weeks for the dollar in yen. The ribbon opened in autumn 2025 and stayed open for most of a year. In October and November 2026 the fastest average crossed the slowest three times, which is typical of a market without direction.\n\nEight lines are difficult to distinguish on a small screen. A moving average crossover chart is a better choice when only the change of direction matters.",
    components: [
      "Average lines: eight exponential averages in steps of five weeks",
      "Close line: the weekly close, drawn as a thicker line",
      "Marker U: a cross of the 5-week average above the 40-week average",
      "Marker D: a cross of the 5-week average below the 40-week average",
      "Legend: the length of each average",
    ],
    bestFor: [
      "Trend trading: strength of a trend from the distance between averages",
      "Foreign exchange: transition of a pair from a trend to a sideways phase",
      "Cryptocurrency: start and end of a long rise",
      "Utilities: electricity demand over short and long periods",
      "Investor education: influence of the averaging period on the result",
    ],
  },
  "pivot-points": {
    description:
      "Pivot points are price levels for one period that are calculated from the high, low and close of the previous period. The central level, the pivot, is the average of these prices. Support levels are below the pivot, and resistance levels are above it.\n\nThis example calculates five levels for each month from the month before, for the dollar in yen. In the week of 31 March 2025 the rate closed below the first support level and fell further. After the same signal in late April 2026, the rate soon rose again.\n\nPivot points follow a fixed formula and do not predict a reversal. A chart with events and levels is more suitable for prices at which a market has turned in the past.",
    components: [
      "Pivot: the average of the high, low and close of the previous month",
      "Support 1 and 2: two levels below the pivot",
      "Resistance 1 and 2: two levels above the pivot",
      "Marker R: a close above the first resistance level",
      "Marker S: a close below the first support level",
      "Candles: weekly rates in relation to the monthly levels",
    ],
    bestFor: [
      "Day trading: reference levels before the market opens",
      "Brokerage research: price levels in a morning report to clients",
      "Foreign exchange: a weekly outlook with levels that readers can verify",
      "Futures trading: monthly levels for a grain contract",
      "Trading platforms: levels that update at the start of each month",
    ],
  },
  "candlestick-patterns": {
    description:
      "Candlestick patterns are named shapes of one or more candles that traders associate with a possible turn in price. A hammer has a long lower wick because the price fell and then recovered. A doji has almost no body because the open and the close are nearly equal.\n\nThis example marks five patterns in simulated prices. The prices were created by hand because a real market rarely contains five clear patterns in a row.\n\nA pattern does not determine the next movement, and the expected turn often does not occur. Analysts therefore combine a pattern with other evidence, for example a support level or high volume.",
    components: [
      "Candles: 23 days of simulated prices",
      "Shaded bands: the candles that belong to each pattern",
      "Pattern names: labels from hammer to shooting star",
      "Price axis: the scale of the simulated prices",
      "Tooltip: the four prices of a day",
    ],
    bestFor: [
      "Investor education: a visual reference for pattern names",
      "Brokerage apps: a help page for new clients",
      "Technical publishing: illustrations in a book on chart analysis",
      "Quantitative research: statistical tests of pattern reliability",
      "Analyst training: exercises in pattern recognition",
    ],
  },
  "adx-trend-strength": {
    description:
      "The average directional index (ADX) measures the strength of a trend on a scale from 0 to 100, regardless of direction. Analysts commonly read a value above 25 as a trend. Two additional lines, +DI and -DI, show the strength of upward and downward movement.\n\nThis example calculates ADX over 14 weeks for the dollar in yen. ADX rose above 25 in November 2025 and stayed above this level until May 2026. In early 2025 the rate fell by 15 yen, but ADX did not reach 25.\n\nADX reacts slowly because the calculation smooths the data twice. Price channels are a better choice for early signs of a new movement.",
    components: [
      "ADX line: the strength of the trend over 14 weeks",
      "Green line, +DI: the strength of upward movement",
      "Red line, -DI: the strength of downward movement",
      "Dashed line: the threshold of 25",
      "Markers T and D: weeks when ADX rises above or falls below 25",
      "Markers B and S: weeks when +DI and -DI cross, shown on the candles",
    ],
    bestFor: [
      "Strategy selection: choice between trend rules and range rules",
      "Foreign exchange: separation of trending pairs from sideways pairs",
      "Fund management: market phases that suit trend-following strategies",
      "Energy markets: strength of a price rise in natural gas",
      "Stock screening: shares with an ADX value above 25",
    ],
  },
  "relative-strength-ratio": {
    description:
      "A relative strength ratio divides the price of one asset by the price of another. A rising line means that the first asset performs better than the second, even when both lose value.\n\nThis example compares the yen with the euro, both priced in dollars, for 2026. Both currencies lost value, but the euro lost more. The ratio started at 100 and reached 106 in December, which means that the yen performed about 6% better.\n\nThe ratio differs from the relative strength index (RSI), which compares a price only with its own past. A performance comparison chart is more suitable for more than two assets.",
    components: [
      "Upper lines: the value of the yen and the euro, with 2 January set to 100",
      "Ratio line: the value of the yen divided by the value of the euro",
      "Average line: the 10-week average of the ratio",
      "Dashed line: the level of 100, where both currencies perform equally",
      "Markers A and B: lasting crosses of the ratio above and below its average",
    ],
    bestFor: [
      "Fund management: a share in relation to its benchmark index",
      "Pair trading: performance of one bank share against another",
      "Precious metals: gold price in relation to the silver price",
      "Treasury: relative value of two cash holdings",
      "Retail management: revenue of one store against the chain average",
    ],
  },
  "mini-chart-grid": {
    description:
      "A mini chart grid shows many small charts of equal size on one page. The charts omit axes and labels, so readers compare shapes and find exceptions quickly.\n\nThis example shows 12 currency pairs over the last 26 weeks, with the change of each pair in its title. The dollar rose by 15.8% against the Mexican peso and fell by 12.8% against the Korean won. The yen rate ended almost where it started.\n\nEach chart has its own scale, so a change of 1% can look as large as a change of 15%. A performance comparison chart is a better choice for a comparison of sizes.",
    components: [
      "Small charts: 26 weekly candles for each currency pair",
      "Titles: the currency pair and its change in percent",
      "Title color: green for a rise and red for a fall",
      "Tooltip: the open and the close of a week",
    ],
    bestFor: [
      "Brokerage: a watch list with 12 markets on one screen",
      "Currency research: overview of all pairs before a morning meeting",
      "IT operations: the same metric for every server",
      "Retail: weekly sales of each store",
      "Public health: reported cases by region",
    ],
  },
  "three-line-break": {
    description:
      "A three line break chart shows price movement in blocks, without a time axis. A new block appears when the price closes beyond the last block. A change of color requires a close beyond the last three blocks, so small corrections do not appear.\n\nThis example draws 121 blocks from 492 daily rates of the dollar in yen. The chart contains 72 rising blocks and 49 falling blocks.\n\nA reversal appears late, after a considerable part of the movement. Unlike a renko chart, a three line break chart has no fixed block size. A candlestick chart is more suitable for exact timing.",
    components: [
      "Green blocks: closes above the earlier blocks",
      "Red blocks: closes below the earlier blocks",
      "Block height: the size of the movement in yen",
      "Block axis: the order of the blocks, without dates",
      "Tooltip: the date and the price range of a block",
    ],
    bestFor: [
      "Position trading: reversals that exceed the last three movements",
      "Foreign exchange: long trends without small corrections",
      "Commodities: simplified price history of silver",
      "Market research: typical length of a trend",
      "Financial history: Japanese charting methods from before the computer",
    ],
  },
  "anchored-vwap": {
    description:
      "Anchored VWAP is the volume-weighted average price since a selected date. The date usually marks an event, for example an earnings report. A price below the line means that the average buyer since that date has a loss.\n\nThis example draws three averages over simulated prices, because no open source publishes trading volume. On the last day the price is $108.08, and all three lines are above it. The average buyer since each start date therefore has a loss.\n\nThe result depends on the selected date. An intraday chart with VWAP is a better choice for the average of a single trading day.",
    components: [
      "Line since earnings: the average price paid from the earnings report on 17 June",
      "Line since the low: the average price paid from the summer low on 29 June",
      "Line since the high: the average price paid from the highest price on 20 August",
      "Candles: simulated daily prices",
      "Lettered markers: the start date of each average",
    ],
    bestFor: [
      "Equity research: average price paid since the latest results",
      "Initial public offerings: result of early buyers after the listing",
      "Cryptocurrency: average purchase price since a market crash",
      "Fund management: price level of recent buyers in a large holding",
      "Investor relations: market response since a strategic announcement",
    ],
  },
  "volatility-squeeze": {
    description:
      "A volatility squeeze is a period when Bollinger Bands lie inside Keltner Channels. This position means that the price varies unusually little. Traders observe such periods because a larger movement can follow.\n\nThis example marks two squeezes in the weekly rate of the dollar in yen. The first lasted 16 weeks and ended in October 2025. In the following two months the rate rose from 153 to about 157 yen.\n\nThe end of a squeeze shows that the price varies more again, but not in which direction. Only the momentum columns indicate a direction. Bollinger Bands alone are easier to explain to a general audience.",
    components: [
      "Shaded periods: the weeks of each squeeze",
      "Momentum columns: direction and speed of the price in the lower panel",
      "Column color: green above zero and red below zero, paler when momentum fades",
      "Markers S and B: the start and the end of a squeeze",
      "Candles: the weekly rate during and after quiet periods",
    ],
    bestFor: [
      "Options trading: quiet phases in an equity index",
      "Foreign exchange: a watch list of pairs with little movement",
      "Crypto trading: consolidation phases of a coin",
      "Volatility research: duration of calm periods in different markets",
      "Commodity trading: narrow price ranges in sugar and coffee futures",
    ],
  },
  "chaikin-money-flow": {
    description:
      "Chaikin money flow (CMF) measures buying and selling pressure from the position of each close within its daily range. The indicator weights this position by volume over 20 days. Values above zero indicate buying pressure, and values below zero indicate selling pressure.\n\nThis example applies the indicator to simulated prices and volume, because real volume is not published as open data. The columns turn negative on 10 September and reach -24% while the price declines.\n\nValues close to zero carry little information. On-balance volume is a better choice for a running total of volume.",
    components: [
      "Green columns: net buying pressure over 20 days",
      "Red columns: net selling pressure over 20 days",
      "Percentage axis: money flow as a share of the total volume",
      "Candles: the simulated daily price above the indicator",
      "Markers B and S: changes of sign that last for two weeks or more",
    ],
    bestFor: [
      "Equity research: comparison of shares with different trading volumes",
      "Institutional sales: demand for a share over one month",
      "Cryptocurrency: pressure behind a price change",
      "Brokerage apps: an optional volume panel below the price",
      "Fund trading: demand for an exchange-traded fund during a market decline",
    ],
  },
  "multi-timeframe-view": {
    description:
      "A multi-timeframe view shows one price in several charts with different period lengths. The long periods show the general trend, and the short periods show recent detail.\n\nThis example shows the dollar in yen in weekly, monthly and quarterly candles. The decline of summer 2026 covers almost the full range of the weekly chart. In the quarterly chart, the same decline fits into a single candle.\n\nEach chart has its own scale, so the views are comparable in shape but not in size. One chart with a zoom function is more suitable when space is limited.",
    components: [
      "Weekly chart: the last 44 weeks",
      "Monthly chart: the last 24 months",
      "Quarterly chart: the last 16 quarters",
      "Shaded area: the weeks of the weekly chart within the longer views",
      "Candles: the range of rates in one week, month or quarter",
    ],
    bestFor: [
      "Swing trading: long-term trend behind a short-term movement",
      "Private banking: a recent decline in its historical context",
      "Treasury: short and long view of an exchange rate on one page",
      "Energy procurement: current gas price against previous seasons",
      "Business intelligence: weekly revenue beside monthly and quarterly results",
    ],
  },
  "pitchfork": {
    description:
      "A pitchfork consists of three parallel lines that start from three turning points of a price. The middle line runs from the first point through the midpoint between the other two. The method assumes that the price moves around the middle line and stays between the outer lines.\n\nThis example applies a pitchfork to the dollar in yen, with three turning points in 2026. In the last week the rate closed at 161.67 yen, close to the middle line at 162.08 yen.\n\nThe result depends on the selected points, and other points produce different lines. A trend channel is a better choice for an objective calculation because it uses every price.",
    components: [
      "Middle line: a line from the first point through the midpoint of the other two",
      "Upper and lower lines: parallels that start at the second and the third point",
      "Markers 1 to 3: the turning points that define the lines",
      "Candles: the weekly rate between the outer lines",
    ],
    bestFor: [
      "Technical trading: possible range of a price in the coming weeks",
      "Foreign exchange: slope of a trend between two parallel lines",
      "Oil trading: movement of a price around a rising middle line",
      "Quantitative research: hypotheses for a later statistical test",
      "Trading courses: influence of the selected points on a chart",
    ],
  },
};
