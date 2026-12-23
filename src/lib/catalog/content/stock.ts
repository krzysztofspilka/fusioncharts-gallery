import type { ChartContent } from "@/lib/catalog/types";

export const stockContent: Record<string, ChartContent> = {
  "candlestick": {
    description:
      "A candlestick chart sums up each period's price movement as a single candle, the standard view for financial prices. Here each candle is one week of the US dollar in Japanese yen through 2026, built from the Federal Reserve's daily noon rates. Green and red bodies make rising and falling weeks easy to read. The thin wicks show each week's highest and lowest rate.",
    bestFor: {
      intro: "Best for price action over time, where the reader needs the full price range of each period, not just the close.",
      points: [
        "Data: OHLC price values for each period, plus optional volume",
        "Trading: share prices by day or hour",
        "Crypto: price movement on any exchange pair",
        "Finance: tracking a fund or index over time",
        "Research: spotting reversals and gaps",
      ],
    },
  },
  "ohlc-chart": {
    description:
      "An OHLC chart shows each period as a thin vertical bar from low to high, with small ticks for the opening and closing price. It holds the same data as a candlestick with less ink, so long periods stay readable. Here each bar is one week of the US dollar in yen over two years, from the Federal Reserve's daily noon rates.",
    bestFor: {
      intro: "Use it for longer price histories, or for readers who prefer bars to candles.",
      points: [
        "Data: open, high, low and close for each period",
        "Trading: a stock over six months or more",
        "Currency: daily exchange rates",
        "Commodities: oil or metal prices",
        "Education: teaching how to read price bars",
      ],
    },
  },
  "stock-chart-with-volume": {
    description:
      "This stock chart puts price candlesticks in the top panel and trading volume below, both on one time axis. Zooming moves the two panels together, which makes it easy to see whether a price move came with heavy trading. Its prices and volume are simulated, because no open source publishes trading volume.",
    bestFor: {
      intro: "Use it when readers need to judge price moves alongside the activity behind them.",
      points: [
        "Data: open, high, low, close and volume for each trading day",
        "Trading: daily review of a single stock",
        "Crypto: price and volume over several months",
        "Commodities: futures prices with contracts traded",
        "Investor relations: share price history on a company site",
      ],
    },
  },
  "candlestick-with-moving-average": {
    description:
      "This chart draws a moving average over the price candles. The candles show each week of the US dollar in yen in full, while the 10-week average smooths out the noise so the direction is easier to see. Where the rate crosses the line, the trend may be changing.",
    bestFor: {
      intro: "Use it when prices jump around and readers need to see the underlying direction.",
      points: [
        "Data: open, high, low and close values plus a calculated average",
        "Trading: short-term moves against the longer trend",
        "Crypto: smoothing very uneven prices",
        "Commodities: seasonal direction over several months",
        "Education: teaching how averages lag behind price",
      ],
    },
  },
  "kagi": {
    description:
      "A Kagi chart is a price chart that ignores time. It draws a vertical line that continues while the price moves in one direction and switches to a new column only when the price reverses by a set amount. Here that amount is 1% of the dollar's weekly close in yen, over two years. Thick lines mark demand phases and thin lines mark supply phases. By filtering out small moves, it makes the main trend and its turning points easier to see.",
    bestFor: {
      intro: "Useful for traders who want to filter out small price moves and focus on the main trend and its reversals.",
      points: [
        "Data: a series of prices, with a reversal amount chosen by the analyst",
        "Trading: share or index prices, with noise filtered out",
        "Currency: exchange-rate swings and trend changes",
        "Commodities: price phases of oil",
        "Research: spotting demand and supply phases over a long history",
      ],
    },
  },
  "real-time-candlestick": {
    description:
      "A real-time candlestick chart adds new price candles as data arrives. Earlier candles stay on screen for context, and readers can still zoom into any period while the chart keeps updating. The candles are simulated, because no open source publishes intraday prices.",
    bestFor: {
      intro: "Use it when people watch prices during the day and need the latest move in context.",
      points: [
        "Data: a stream of open, high, low and close values",
        "Trading: watching a stock during market hours",
        "Crypto: prices that move around the clock",
        "Currency: exchange rates on a trading desk",
        "Energy: spot prices through the day",
      ],
    },
  },
  "bollinger-bands": {
    description:
      "Bollinger Bands wrap the price in a shaded band two standard deviations either side of its 20-week average. Here the price is the US dollar in yen, week by week. The band widens when the rate swings and tightens when it is calm. The S pin marks the squeeze, where the band is at its narrowest, and its tooltip names the first close outside the band after it. A tight band often comes before a larger move.",
    bestFor: {
      intro: "Use it to judge whether a price move is large compared with recent weeks.",
      points: [
        "Data: weekly prices plus an average and two band values",
        "Trading: calm and volatile periods in one stock",
        "Crypto: sudden changes in volatility",
        "Commodities: price swings through a season",
        "Education: how standard deviation works on real shapes",
      ],
    },
  },
  "rsi": {
    description:
      "The Relative Strength Index compares the gains and losses of the past 14 periods and turns them into a number from 0 to 100. Here the periods are weeks of the US dollar in yen. Above 70 counts as overbought and below 30 as oversold, and the light band marks the range between. D pins mark divergence, where the rate makes a new high or low that the RSI does not confirm. The price panel is the larger one, as on most trading screens.",
    bestFor: {
      intro: "Use it below a price chart to see how strong a move is.",
      points: [
        "Data: weekly prices plus one calculated value",
        "Trading: momentum behind a rally",
        "Crypto: comparing one surge with the last",
        "Education: how an oscillator is built",
        "Research: testing simple trading rules",
      ],
    },
  },
  "macd": {
    description:
      "MACD is the gap between a 12-week and a 26-week average of the US dollar in yen, with a 9-week signal line that smooths it. The columns show the distance between the two lines. Their color says whether that distance is growing or fading, above or below zero. B and S pins mark crossings of the signal line, and Z pins mark crossings of zero. A fading histogram shows momentum slowing before the lines cross.",
    bestFor: {
      intro: "Use it to see when a trend is gaining or losing strength.",
      points: [
        "Data: weekly prices plus three calculated values",
        "Trading: changes in trend on one stock",
        "Currency: longer moves in exchange rates",
        "Education: how averages combine into a signal",
        "Research: comparing signals across markets",
      ],
    },
  },
  "technical-analysis-dashboard": {
    description:
      "This dashboard stacks three views of the US dollar in yen on one time axis. Weekly candles with Bollinger Bands take the most room. Below them is RSI with its 30 to 70 band, and MACD sits at the bottom. Zooming into a month shows that month in every panel. It has no volume panel, because no open source publishes trading volume for currencies.",
    bestFor: {
      intro: "Use it when readers want the full picture of one price without switching charts.",
      points: [
        "Data: weekly prices plus calculated indicators",
        "Trading: end-of-day review",
        "Research: a snapshot for a stock report",
        "Education: how indicators relate to each other",
        "Product: a starting point for a trading screen",
      ],
    },
  },
  "money-flow-chart": {
    description:
      "A full-height chart with four panels on one time axis. Daily price bars fill the largest panel at the top, with volume below them. The accumulation/distribution line adds up volume, weighted by where each day closed in its range. The money flow panel averages the same idea over 20 days. It turns green when buyers lead and red when sellers lead. Z pins mark crossings of zero that last at least ten days, and D pins mark divergence from price. Its prices and volume are simulated, because no open source publishes trading volume.",
    bestFor: {
      intro: "Use it when price and the pressure behind it need to be read together.",
      points: [
        "Data: daily prices and volume",
        "Trading: checking whether a rise has buyers behind it",
        "Research: a full-page chart for a stock report",
        "Education: how volume confirms a trend",
        "Product: the main view of a charting screen",
      ],
    },
  },
  "performance-comparison": {
    description:
      "Prices of different currencies cannot be compared directly, because a dollar buys about 160 yen but less than one euro. This chart turns each one into its change in value against the US dollar since 2 January 2026. All lines start at zero, so the strongest and the weakest currency of the year are clear.",
    bestFor: {
      intro: "Use it to compare investments that have very different prices.",
      points: [
        "Data: percentage change since the start for each series",
        "Trading: a stock against its competitors",
        "Funds: a portfolio against its benchmark",
        "Crypto: coins with very different prices",
        "Real estate: price growth by city",
      ],
    },
  },
  "stock-events-and-levels": {
    description:
      "This chart marks what happened and where the price stopped. Flags mark the lowest and the highest noon rate of the two years, with details in the tooltip. Two lines mark support and resistance, the levels where the rate has turned before. Resistance sits at ¥160, which held the dollar back in early 2026. Pins mark the first weekly close above it and the first close back below it.",
    bestFor: {
      intro: "Use it to explain why a price moved and which levels matter.",
      points: [
        "Data: weekly prices, a list of dated events and a few price levels",
        "Trading: notes on a chart shared with others",
        "Investor relations: share price with company news",
        "Research: price reaction to announcements",
        "Education: how support and resistance are drawn",
      ],
    },
  },
  "intraday-with-vwap": {
    description:
      "This chart shows five trading days in 15-minute steps and leaves out the nights, so one session follows the next. The line is the volume-weighted average price. It starts again each morning, so zoomed in to a day it breaks between sessions. The shaded band sits one standard deviation either side. Price above the line means buyers are paying more than the day's average. Volume sits below, colored by rising and falling bars. Its prices and volume are simulated, because no open source publishes intraday prices.",
    bestFor: {
      intro: "Use it for data recorded only during opening hours.",
      points: [
        "Data: prices every few minutes plus a calculated average",
        "Trading: buying and selling within the day",
        "Retail: sales during opening hours",
        "Support: calls during office hours",
        "Manufacturing: output during shifts",
      ],
    },
  },
  "heikin-ashi": {
    description:
      "Heikin Ashi candles average each week with the week before. Runs of one color last longer and small reversals disappear, so the trend stands out. The price of this clarity is accuracy, so the line shows the real close of the US dollar in yen. Pins mark the first candle of the other color after a run of six or more.",
    bestFor: {
      intro: "Use it to follow a trend, next to a standard candlestick chart for exact prices.",
      points: [
        "Data: open, high, low and close values, averaged in code",
        "Trading: staying with a trend",
        "Crypto: calming very uneven prices",
        "Commodities: seasonal direction",
        "Education: comparing smoothed and real candles",
      ],
    },
  },
  "depth-chart": {
    description:
      "A depth chart adds up the orders waiting at each price. Buyers build the slope on the left and sellers the slope on the right. The dashed line marks the mid price, in the gap between the best bid and the best ask. A sudden step is a wall: one large order at a single price. Here a wall of bids sits at $98.00 and a wall of asks at $102.50. The order book is simulated, because no open source publishes one.",
    bestFor: {
      intro: "Use it to show how much can be traded before the price moves.",
      points: [
        "Data: total bid and ask volume at each price level",
        "Crypto: liquidity on an exchange",
        "Trading: balance between buyers and sellers",
        "Energy: supply and demand by price",
        "Education: how a market price forms",
      ],
    },
  },
  "volume-profile": {
    description:
      "A volume profile turns volume on its side. Each bar shows how much was traded near one price, split into rising and falling days. The busiest range is the point of control, or POC. The full-color rows are the value area, which holds 70% of the volume. Long bars often act as support or resistance, while short ones are prices the market passed through quickly. Its prices and volume are simulated, because no open source publishes trading volume.",
    bestFor: {
      intro: "Use it to find the prices that matter most in a period.",
      points: [
        "Data: traded volume grouped by price and by rising or falling day",
        "Trading: likely support and resistance",
        "Crypto: prices with the most activity",
        "Auctions: bids by price",
        "Education: volume by price and by day compared",
      ],
    },
  },
  "market-map": {
    description:
      "A market map gives every item a tile. Here the tiles are the currencies in the Federal Reserve's broad dollar index that both the Fed and the ECB publish. Size shows each currency's weight in the index. Color shows its change in value against the US dollar in 2026, from red through gray to green. Tiles are grouped by region, so a good or bad year for one part of the world is visible in seconds.",
    bestFor: {
      intro: "Use it for a one-screen view of what moved and how much it matters.",
      points: [
        "Data: size, change and group for each item",
        "Trading: the start-of-day overview",
        "Funds: contribution of each holding",
        "Business: product lines by revenue and growth",
        "Retail: categories by sales and change",
      ],
    },
  },
  "monthly-returns-heat-map": {
    description:
      "This heat map puts years in rows and months in columns, and prints each month's change in its cell. Here the change is in the yen price of a US dollar, from one month end to the next. Green cells mean the dollar gained and red cells mean it lost. Reading down a column shows whether a month tends to be strong, and reading across shows how a year unfolded. The last row is each month's average, and its tooltip says in how many years that month gained.",
    bestFor: {
      intro: "Use it to review results over several years and look for patterns.",
      points: [
        "Data: one change for each month over several years",
        "Funds: a track record for investors",
        "Trading: results of a strategy",
        "Retail: monthly growth in sales",
        "Energy: monthly change in consumption",
      ],
    },
  },
  "moving-average-crossover": {
    description:
      "Two moving averages follow the price at different speeds. A B pin marks the 10-week average crossing above the 40-week one, and an S pin the reverse. On two years of the US dollar in yen the rule gives only a few signals, and some arrive late.",
    bestFor: {
      intro: "Use it to show how a rule-based signal behaves on past data.",
      points: [
        "Data: weekly prices, two averages and the crossing dates",
        "Trading: reviewing a simple strategy",
        "Education: why averages lag behind price",
        "Web: short and long trends in traffic",
        "Operations: early signs of a change in demand",
      ],
    },
  },
  "stochastic-oscillator": {
    description:
      "The stochastic oscillator shows where the latest close sits between the highest and lowest prices of the past 14 weeks. This is the slow version, smoothed over 3 weeks, with a second line that averages it again. Above 80 the close is near the top of its range, and below 20 near the bottom. H and L pins mark the line leaving those zones. Here the price is the US dollar in yen, and in a strong trend the line can stay in one zone for months.",
    bestFor: {
      intro: "Use it for markets that move sideways inside a range.",
      points: [
        "Data: weekly prices plus two calculated values",
        "Trading: turns within a range",
        "Currency: pairs without a clear trend",
        "Education: comparing it with RSI",
        "Research: testing entry rules",
      ],
    },
  },
  "ichimoku-cloud": {
    description:
      "The Ichimoku Cloud adds three lines and a shaded cloud to the candles of the US dollar in yen. The cloud is green while its first span is above the second and red while it is below. Price above the cloud suggests an upward trend, and price below it a downward one. T pins mark the conversion line crossing the base line, and C pins mark the close moving through the cloud. The lagging span is the close drawn 26 weeks back.",
    bestFor: {
      intro: "Use it for readers who already know candlesticks and want more context.",
      points: [
        "Data: weekly prices plus four calculated values",
        "Trading: trend direction at a glance",
        "Currency: longer moves in a pair",
        "Crypto: markets that never close",
        "Education: a well-known Japanese method",
      ],
    },
  },
  "fibonacci-retracement": {
    description:
      "Fibonacci retracement divides a swing from a low to a high into set percentages and draws a line at each one. Here the swing runs from the September 2025 low to the July 2026 high of the US dollar in yen, and pins mark both ends. Arrows mark the first close below each level as the rate falls back. Many traders watch these levels to see how much of a move is given back.",
    bestFor: {
      intro: "Use it to discuss how far a price has pulled back.",
      points: [
        "Data: weekly prices plus six levels between a high and a low",
        "Trading: planning around a pullback",
        "Crypto: levels that many people follow",
        "Education: how the levels are calculated",
        "Media: explaining a chart in an article",
      ],
    },
  },
  "supertrend": {
    description:
      "Supertrend draws a line below the price while it rises and above it while it falls. The line keeps its distance according to recent volatility, and it jumps to the other side when the price breaks through. B and S pins mark those switches on the weekly candles of the US dollar in yen. This one uses a 14-week average true range, where many trading screens use 10.",
    bestFor: {
      intro: "Use it to show trend direction with as little detail as possible.",
      points: [
        "Data: weekly prices plus two calculated lines",
        "Trading: following a trend",
        "Crypto: keeping distance in volatile markets",
        "Education: how volatility sets a level",
        "Research: comparing trend rules",
      ],
    },
  },
  "trend-channel": {
    description:
      "A trend channel fits a straight line through the prices and shades a band two standard deviations above and below it. It shows the overall direction and how closely the price follows it. Arrows would mark the first close outside the band. Over these two years the weekly close of the US dollar in yen never left it.",
    bestFor: {
      intro: "Use it to describe a steady trend over a few months.",
      points: [
        "Data: weekly prices plus three points on straight lines",
        "Trading: price against its usual path",
        "Real estate: price growth and exceptions",
        "Web: traffic against its long-term growth",
        "Education: linear regression on real shapes",
      ],
    },
  },
  "drawdown-chart": {
    description:
      "A drawdown chart measures the drop from the highest point so far. It sits at zero at each new peak and falls while the price is below it. Depth shows the size of a loss, and width shows how long the recovery takes. Here the price is the euro's value in US dollars at each week's close. The gray line on the price panel is its peak so far, and the pin marks the deepest point.",
    bestFor: {
      intro: "Use it to talk about risk, not only about returns.",
      points: [
        "Data: a price and its distance from the highest point so far",
        "Funds: the worst period for investors",
        "Trading: risk of a strategy",
        "Pensions: recovery after a crisis",
        "Web: traffic lost since the best month",
      ],
    },
  },
  "order-book": {
    description:
      "An order book lists the buy and sell orders waiting near the current price. Asks sit at the top and bids at the bottom, and the best prices meet at the spread in the middle. Bar length shows the size at each price. Here buyers outnumber sellers, and one large bid waits at $98.00. It gives the detail that a depth chart sums up. The order book is simulated, because no open source publishes one.",
    bestFor: {
      intro: "Use it to compare both sides of a market level by level.",
      points: [
        "Data: bid and ask size for each price level",
        "Crypto: a live exchange screen",
        "Trading: balance near the current price",
        "Marketplaces: offers and requests by price",
        "Education: how orders wait in a queue",
      ],
    },
  },
  "renko-chart": {
    description:
      "A Renko chart adds a brick only when the price has moved by a set amount, here ¥1 on the dollar's daily rate in yen. Days with small changes leave no trace, so noise disappears and trends look like staircases. The horizontal axis counts bricks, not days. A label marks the first brick of each month, which shows how unevenly time passes.",
    bestFor: {
      intro: "Use it to see direction when daily changes are distracting.",
      points: [
        "Data: closing prices turned into bricks in code",
        "Trading: trends without small moves",
        "Crypto: markets with constant noise",
        "Commodities: long price moves",
        "Education: what a chart loses without time",
      ],
    },
  },
  "relative-rotation-graph": {
    description:
      "A relative rotation graph places each item by its strength and its momentum against a benchmark. Here the items are five currencies, and the benchmark is the US dollar itself. The trail shows the past eight weeks and the large dot shows the latest week. Items usually move clockwise around the four quadrants named in its corners.",
    bestFor: {
      intro: "Use it to compare the direction of several sectors or funds.",
      points: [
        "Data: strength and momentum for each item over several weeks",
        "Funds: moving between sectors",
        "Trading: finding groups that are improving",
        "Product: growth and size of product lines",
        "Marketing: channels gaining or losing strength",
      ],
    },
  },
  "hollow-candlestick": {
    description:
      "Hollow candles compare each week twice. A hollow body means the close was above the open, and a filled body means it was below. Green means the close was above the week before, and red means it was below. So a green filled candle fell during the week but still closed up on the week before. A red hollow candle rose during the week but still closed down. Here the candles are the US dollar in yen.",
    bestFor: {
      intro: "Use it when each candle should show both its own move and the change from the one before.",
      points: [
        "Data: open, high, low and close values",
        "Trading: spotting days that gap and then reverse",
        "Research: comparing the day's move with the overnight change",
        "Accessibility: shape carries part of the meaning",
        "Education: reading a candle by its shape",
      ],
    },
  },
  "weekly-data-grouping": {
    description:
      "This chart takes daily prices and shows one candle for each week. Each day is the Federal Reserve's noon rate for the US dollar in yen, so a week's candle opens at its first rate and closes at its last. The data stays daily, so the same table can also be shown by day or by month.",
    bestFor: {
      intro: "Use it when daily detail hides the longer picture.",
      points: [
        "Data: daily prices",
        "Trading: a weekly view of a stock",
        "Web: weekly totals from daily visits",
        "Energy: weekly use from daily readings",
        "Retail: weekly sales from daily receipts",
      ],
    },
  },
  "average-true-range": {
    description:
      "Average True Range measures the typical size of a move, including gaps between periods. It says nothing about direction. Here it is worked out over 14 weeks of the US dollar in yen. The line on the price panel sits two ATRs under each close, a distance often used for a stop level. L and H pins mark the quietest and the busiest weeks.",
    bestFor: {
      intro: "Use it to compare how calm or restless a market is over time.",
      points: [
        "Data: weekly prices plus one calculated value",
        "Trading: setting distance for a stop level",
        "Risk: spotting restless periods",
        "Crypto: comparing volatility by month",
        "Education: direction and volatility compared",
      ],
    },
  },
  "on-balance-volume": {
    description:
      "On-balance volume keeps a running total: it adds the day's volume when the price rises and subtracts it when the price falls. The volume bars are green and red to match. When the line climbs with the price, the move has volume behind it. The pin marks the line's peak, and its tooltip names the day of the price peak. Its prices and volume are simulated, because no open source publishes trading volume.",
    bestFor: {
      intro: "Use it to check whether volume supports a price move.",
      points: [
        "Data: daily prices and volume plus a running total",
        "Trading: strength behind a rally",
        "Crypto: interest in a rising coin",
        "Research: volume compared with price",
        "Education: how a running total works",
      ],
    },
  },
  "awesome-oscillator": {
    description:
      "The Awesome Oscillator subtracts a 34-week average of each week's middle price from a 5-week one and draws the result as columns. Here the price is the US dollar in yen. A green column is higher than the one before, and a red column is lower. Z pins mark crossings of the zero line, where momentum changes side. S pins mark saucers: two columns against the trend, then one with it, all on the same side of zero. T pins mark twin peaks, where a second peak falls short of the first.",
    bestFor: {
      intro: "Use it below a price chart to confirm a trend and spot where momentum turns.",
      points: [
        "Data: weekly prices plus one calculated value",
        "Trading: momentum at a glance",
        "Crypto: turns in fast markets",
        "Education: a simple oscillator to build",
        "Research: comparing momentum measures",
      ],
    },
  },
  "keltner-channels": {
    description:
      "Keltner Channels place a band two average true ranges either side of a 20-week exponential average. Here the price is the US dollar in yen. The result is smoother than Bollinger Bands and reacts less to single large moves. Arrows mark the first close outside the band after ten weeks inside it. A close outside often comes with a strong trend.",
    bestFor: {
      intro: "Use it for a calmer view of volatility around a trend.",
      points: [
        "Data: weekly prices plus three calculated values",
        "Trading: trends with steady volatility",
        "Commodities: price against its usual range",
        "Education: comparing it with Bollinger Bands",
        "Research: testing breakouts",
      ],
    },
  },
  "price-channels": {
    description:
      "Price channels follow the highest high and the lowest low of the 20 weeks before. The edges stay flat until a new extreme is set, so a candle that pokes out is breaking out of its recent range. Arrows mark each breakout in a new direction on the US dollar in yen. The middle line sits halfway between the edges.",
    bestFor: {
      intro: "Use it to spot a move beyond the recent high or low.",
      points: [
        "Data: weekly prices plus a rolling high and low",
        "Trading: breakouts from a range",
        "Commodities: seasonal highs and lows",
        "Weather: records over the past months",
        "Operations: demand beyond the usual range",
      ],
    },
  },
  "zig-zag": {
    description:
      "Zig Zag joins the main highs and lows with straight lines and ignores any move smaller than 3%. Pins name each turn, such as a higher high or a higher low, and the tooltip gives the size of the swing. The last leg is not yet a confirmed turn. It turns two years of weekly candles of the US dollar in yen into a few clear swings.",
    bestFor: {
      intro: "Use it to summarize the big swings of a period.",
      points: [
        "Data: weekly prices plus the turning points",
        "Trading: marking the main swings",
        "Media: explaining a year in a few lines",
        "Education: how a filter removes noise",
        "Research: measuring the length of moves",
      ],
    },
  },
  "cumulative-profit-and-loss": {
    description:
      "This chart tests a simple rule on the US dollar in yen through 2026. The rule holds $10,000 through each week that follows a close above the 10-week average, and nothing otherwise. The top panel adds up the weekly results in yen, and the lower panel shows each week on its own, green for gains and red for losses. Together they show how much was made in total, and whether it came from steady gains or a few large weeks. Pins mark the best and the worst week.",
    bestFor: {
      intro: "Use it to report results that build up over time.",
      points: [
        "Data: a daily result and its running total",
        "Trading: results of a strategy",
        "Sales: revenue built up through the year",
        "Projects: spending against a budget",
        "Charity: donations during a campaign",
      ],
    },
  },
  "logarithmic-price": {
    description:
      "On a logarithmic scale, a rise from 10 to 20 takes as much space as one from 100 to 200, because both double. The top panel uses a plain scale and the lower one a log scale. The line is the monthly average price of Brent crude oil since 1987, and pins mark the falls of 40% or more. On the plain scale the falls of the 1990s barely show, while the one of 2008 looks huge. On the log scale, falls of the same share look the same size.",
    bestFor: {
      intro: "Use it for prices that have grown many times over.",
      points: [
        "Data: one price over a long period",
        "Trading: decades of a stock index",
        "Crypto: growth from cents to thousands",
        "Science: growth of a population",
        "Business: users of a fast-growing product",
      ],
    },
  },
  "point-and-figure": {
    description:
      "Point and figure charts date from the days of paper and pencil. A column of X marks rising prices and a column of O falling ones. A new column starts only after a clear reversal, so small moves and quiet days never appear. Here each box is one yen on the dollar's daily rate. Gold boxes mark the classic signals. One is a column of X that rises above the last one, called a double top. The other is a column of O that falls below the last one, called a double bottom.",
    bestFor: {
      intro: "Use it for readers who know the method, or to show a classic.",
      points: [
        "Data: prices turned into boxes and reversals in code",
        "Trading: clear breakouts and reversals",
        "Education: charting before computers",
        "Commodities: long price moves",
        "Research: rules without a time axis",
      ],
    },
  },
  "impulse-candles": {
    description:
      "Each candle is colored by a simple rule, not only by whether the price rose. Green means trend and momentum both point up, red means both point down, and blue means they disagree. The color changes show where a move starts to lose force. Here the candles are weeks of the US dollar in yen, and the gray line is the 13-week average that sets the trend.",
    bestFor: {
      intro: "Use it to add one more signal without adding a second panel.",
      points: [
        "Data: weekly prices plus a color for each week",
        "Trading: spotting a tiring move",
        "Crypto: filtering noisy days",
        "Education: combining two indicators",
        "Research: testing a color rule",
      ],
    },
  },
  "moving-average-ribbon": {
    description:
      "Eight averages of different lengths run side by side. They spread apart when a trend is strong and squeeze together when it fades. When the colors swap order, the direction is changing. Here the averages follow the weekly close of the US dollar in yen. Pin U marks where the 5-week average crosses above the 40-week, and pin D where it crosses below.",
    bestFor: {
      intro: "Use it to judge the strength of a trend, not only its direction.",
      points: [
        "Data: a price and eight averages",
        "Trading: staying with a strong trend",
        "Crypto: spotting a slowdown",
        "Commodities: long seasonal moves",
        "Education: short and long averages compared",
      ],
    },
  },
  "pivot-points": {
    description:
      "The high, low and close of last month's weeks set five levels for this month. The middle line is the pivot, with two resistance levels above it and two support levels below. Traders watch how the price behaves near each one. Here the price is the US dollar in yen. Pin R marks a close above the first resistance level, and pin S a close below the first support level.",
    bestFor: {
      intro: "Use it to mark likely turning points before the month starts.",
      points: [
        "Data: weekly prices grouped by month",
        "Trading: planning entry and exit levels",
        "Forex: levels for the week",
        "Futures: levels for the day",
        "Education: where support levels come from",
      ],
    },
  },
  "candlestick-patterns": {
    description:
      "This chart marks five well-known candle shapes where they appear: hammer, bullish engulfing, doji, morning star and shooting star. Each name describes the balance between buyers and sellers. A pattern is a hint and never a promise. A light band shows the candles that make up each pattern. The prices are hand-made, because real prices rarely hold five textbook patterns in a row.",
    bestFor: {
      intro: "Use it to teach patterns, or to label them for your readers.",
      points: [
        "Data: daily prices and pattern labels",
        "Education: a visual glossary",
        "Trading: notes on a setup",
        "Media: explaining a market day",
        "Apps: automatic pattern labels",
      ],
    },
  },
  "adx-trend-strength": {
    description:
      "The dark line shows how strong the trend is, whether it is up or down. Above 25 most traders call it a trend, and below that the market is drifting. The green and red lines show which side is in control. Here the price is the US dollar in yen, week by week. Pin T marks where ADX rises above 25, and pin D where it falls back. On the price, pin B marks where buyers take the lead and pin S where sellers do.",
    bestFor: {
      intro: "Use it to decide whether a trend strategy makes sense at all.",
      points: [
        "Data: weekly prices plus three calculated lines",
        "Trading: avoiding flat markets",
        "Futures: following long moves",
        "Forex: comparing currency pairs",
        "Research: filtering signals",
      ],
    },
  },
  "relative-strength-ratio": {
    description:
      "The top panel shows the yen and the euro, each priced in US dollars, from the same start on 2 January 2026. The bottom panel divides one by the other. A rising line means the yen is doing better than the euro, even in weeks when both fall. It is not the RSI, which compares a price with its own past. Above the dashed line, the yen has done better than the euro since the start. Pin A marks where the ratio rises above its average, and pin B where it falls below.",
    bestFor: {
      intro: "Use it to find leaders, not only prices that go up.",
      points: [
        "Data: two price series",
        "Investing: choosing between funds",
        "Trading: finding sector leaders",
        "Reporting: fund against benchmark",
        "Commodities: gold against silver",
      ],
    },
  },
  "mini-chart-grid": {
    description:
      "Twelve small charts sit side by side, each with its name and change. Here each one is a currency pair, with a candle for each of the last 26 weeks. Axes and labels are removed so the shape stands out. The eye finds the unusual one quickly, and a click can open the full chart. Each chart has its own scale, so compare shapes, not heights.",
    bestFor: {
      intro: "Use it as a watchlist or the front page of a dashboard.",
      points: [
        "Data: about 26 prices for each item",
        "Trading: a daily watchlist",
        "Retail: sales by store",
        "Operations: one chart per machine",
        "Marketing: results by campaign",
      ],
    },
  },
  "three-line-break": {
    description:
      "This Japanese chart ignores time. A new block appears only when the price closes beyond the last block. To change direction it must pass the last three blocks, so small moves disappear. Here the closes are the dollar's daily rate in yen, and the bottom axis counts blocks, not days.",
    bestFor: {
      intro: "Use it to see the main direction without daily noise.",
      points: [
        "Data: closing prices",
        "Trading: confirming a reversal",
        "Forex: long, steady trends",
        "Crypto: filtering sharp swings",
        "Education: charts without a time axis",
      ],
    },
  },
  "anchored-vwap": {
    description:
      "Each line shows the average price paid since a chosen day, with busy days counting more. Here one line starts at an earnings report. The other two start at a low and at a high. A price above a line means the average buyer since then is in profit. Each line starts at a pin with its letter. Its prices and volume are simulated, because no open source publishes trading volume.",
    bestFor: {
      intro: "Use it to see who is winning since a key date.",
      points: [
        "Data: daily prices, volume and start dates",
        "Trading: buyers since earnings",
        "Investing: position since a big low",
        "Crypto: average since a launch",
        "Research: reaction to an event",
      ],
    },
  },
  "volatility-squeeze": {
    description:
      "The shaded area marks a squeeze, a quiet spell when the Bollinger Bands fit inside the Keltner Channels. The bars below show momentum: green above zero and red below. Dark bars are gaining force and pale ones are losing it. Pin S marks where a squeeze starts, and pin B where it ends and the bands widen. Here the price is the US dollar in yen, and a squeeze counts once it lasts three weeks.",
    bestFor: {
      intro: "Use it to watch for a breakout after a calm period.",
      points: [
        "Data: weekly prices plus momentum values",
        "Trading: preparing for a breakout",
        "Options: periods of low volatility",
        "Crypto: calm before sharp moves",
        "Education: combining two bands",
      ],
    },
  },
  "chaikin-money-flow": {
    description:
      "Green bars mean most trading happened while the price closed near its daily high, a sign of buying. Red bars mean it closed near its low. Taller bars show stronger pressure over the last 20 days. The values are shown here as percentages. Many tools show them from -1 to 1. Pin B marks where money starts to flow in for two weeks or more, and pin S where it starts to flow out. Its prices and volume are simulated, because no open source publishes trading volume.",
    bestFor: {
      intro: "Use it to check whether volume supports a price move.",
      points: [
        "Data: daily prices and volume",
        "Trading: confirming a rally",
        "Investing: quiet buying before a rise",
        "Crypto: pressure behind a move",
        "Education: linking price and volume",
      ],
    },
  },
  "multi-timeframe-view": {
    description:
      "The US dollar in yen appears three times, grouped by a longer period in each chart. The quarterly chart gives the big picture and the weekly chart shows the detail. A weekly drop often looks small once you see the quarter. The shaded part of the monthly and quarterly charts covers the weeks of the weekly chart.",
    bestFor: {
      intro: "Use it to check a short-term view against the long-term trend.",
      points: [
        "Data: long daily history, grouped three ways",
        "Trading: matching entry to the trend",
        "Investing: stepping back from noise",
        "Crypto: short and long cycles",
        "Web: visits by week and by month",
      ],
    },
  },
  "pitchfork": {
    description:
      "Pick three turning points and draw a middle line from the first through the center of the other two. Two parallel lines complete the fork. Many traders expect the price to stay between the outer lines. Here the fork is drawn on weekly candles of the US dollar in yen, and pins 1 to 3 mark the turning points. Flag A marks a close above the upper line, and flag B a close below the lower line.",
    bestFor: {
      intro: "Use it to project a trend from its first three turns.",
      points: [
        "Data: weekly prices and three points",
        "Trading: following a trend channel",
        "Futures: long swings",
        "Forex: weekly trends",
        "Education: drawing tools explained",
      ],
    },
  },
};
