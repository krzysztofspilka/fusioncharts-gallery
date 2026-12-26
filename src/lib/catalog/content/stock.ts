import type { ChartContent } from "@/lib/catalog/types";

export const stockContent: Record<string, ChartContent> = {
  "candlestick": {
    description:
      "Traders look at this chart all day. Each candle is one stretch of time, here a week. The thick part runs from the first price to the last, and the thin lines reach the highest and the lowest. Green closed higher than it opened, red closed lower. The example is the US dollar in Japanese yen through 2026. Of the 50 weeks, 29 were green. Now find the long red one at the end of July: the dollar opened near its high for the year and lost more than four yen by Friday. For people who only want the direction, a plain line is quicker to read.",
    bestFor: {
      intro: "It shows what a price did inside each period, and not just where it ended.",
      points: [
        "Trading: the main view of any price screen",
        "Currency desks: weekly moves of a pair",
        "Commodities: oil or gold through a year",
        "Research: a price around an important event",
        "Weather: warmest and coldest hour of each day",
      ],
    },
  },
  "ohlc-chart": {
    description:
      "The same four prices as a candle, drawn with less ink. A thin bar runs from the week's low to its high. The tick on the left is the first price and the tick on the right is the last. Because the bars are so slim, two years fit where candles would touch each other. The example has 102 weeks of the dollar in yen. You can follow it down to 141 in April 2025 and up to almost 164 in July 2026. The ticks are small, so nobody will read them on a phone. There, use candles, or a line of closing prices.",
    bestFor: {
      intro: "It answers how prices moved within each period, over a stretch too long for candles.",
      points: [
        "Trading: a dense view of two or more years",
        "Print: price charts in black and white",
        "Research: many charts in one report",
        "Commodities: long histories of a contract",
        "Teaching: the four prices of a period",
      ],
    },
  },
  "stock-chart-with-volume": {
    description:
      "Price on top, volume below, one calendar for both. The bars at the bottom say how many shares changed hands that day. That matters, because a jump with heavy trading tells you more than the same jump on a quiet day. Zoom in, and both panels follow. The prices and the volume here are simulated, since no open source publishes trading volume. The made-up share dips to 45 dollars in June and then climbs to over 60, while its volume stays about the same. In real life you would ask why nobody got excited. If you need no volume, a candlestick chart alone gives the price more room.",
    bestFor: {
      intro: "It tells you if a price move had real trading behind it.",
      points: [
        "Trading: check a breakout before you believe it",
        "Investor relations: the share on the company site",
        "Research: reactions to a set of results",
        "Crypto: price and turnover of a coin",
        "Trading apps: the standard screen for one stock",
      ],
    },
  },
  "candlestick-with-moving-average": {
    description:
      "A price jumps around, and an average of the last ten weeks doesn't. Put both on one chart and you see the noise and the direction at the same time. When the price stays above the line, the trend is up. The example is the dollar in yen, week by week. From October 2025 the candles closed above the orange line 16 weeks in a row, and in late January they fell through it. The average is always late, because it needs the past. A short one reacts sooner and gives more false alarms. To compare a fast and a slow one, look at the crossover chart.",
    bestFor: {
      intro: "It separates the direction of a price from its daily noise.",
      points: [
        "Trading: is the trend still in place?",
        "Currency desks: the direction of a pair",
        "Sales: weekly orders with a smooth line on top",
        "Energy: gas prices without the spikes",
        "Teaching: a first lesson about trends",
      ],
    },
  },
  "kagi": {
    description:
      "A kagi chart has no calendar. The line goes up as long as the price goes up, no matter how many weeks that takes. It turns only when the price comes back by a set amount, here 1%. Then it steps to the right and runs the other way. Passing the last high makes the line thick and green. Dropping below the last low makes it thin and red. The example squeezes 102 weeks of the dollar in yen into a few dozen turns. You lose the dates, so you can't say how fast anything happened. When timing matters, stay with candles.",
    bestFor: {
      intro: "It strips the small moves away and shows which way a price is really going.",
      points: [
        "Trading: long trends of a currency or a share",
        "Commodities: turning points of gold",
        "Research: how often a market changes its mind",
        "Crypto: calm view of a nervous coin",
        "Teaching: how price charts looked before screens",
      ],
    },
  },
  "real-time-candlestick": {
    description:
      "This is a candlestick chart that doesn't stand still. New candles join on the right as the prices come in. The older ones stay, so you can zoom back while the chart goes on. The prices here are simulated, because no open source publishes prices by the minute. To keep you from waiting, a one-minute candle arrives every second. In your app you send new prices to the chart as they come in. A moving chart is hard to discuss in a meeting. For a report, take a finished day as a normal candlestick chart.",
    bestFor: {
      intro: "It shows what the price is doing at this moment, with the last hour for context.",
      points: [
        "Trading apps: the live price of a share",
        "Crypto: a market that never closes",
        "Currency desks: a pair during the trading day",
        "Energy: power prices through the day",
        "Demos: a screen at a trade fair",
      ],
    },
  },
  "bollinger-bands": {
    description:
      "Two lines wrap around the price, one above and one below. They sit at an equal distance from the 20-week average, and that distance grows when the price is wild. So the width tells you how nervous the market is. Most of the time the price stays inside. In the example, the dollar in yen, the bands were narrowest in mid July 2026. One week later the price closed above them, and the week after that it fell by more than four yen. A narrow band says that something may happen, but not which way. To see only how nervous the market is, use average true range.",
    bestFor: {
      intro: "Use it to judge if a price is unusually high or low for how much it normally moves.",
      points: [
        "Trading: calm periods before a larger move",
        "Currency desks: how far a pair has stretched",
        "Quality control: a measurement with moving limits",
        "Commodities: swings of an oil price",
        "Research: volatility and price in one picture",
      ],
    },
  },
  "rsi": {
    description:
      "RSI tells you, on a scale up to 100, who has been winning lately. It compares the gains with the losses of the last 14 weeks. Above 70 the price has risen so much that many call it overbought, and below 30 it is oversold. The example teaches a useful lesson. The dollar went from 142 to 164 yen in these two years, and RSI never left the middle: it stayed between 34 and 68. So a long, steady climb doesn't have to look extreme. In a strong trend the reverse happens, and the number sits above 70 for weeks. Never use it alone.",
    bestFor: {
      intro: "It measures if a move has gone too far, too fast.",
      points: [
        "Trading: a second opinion before buying",
        "Currency desks: pairs that have run hot",
        "Screeners: shares with an extreme reading",
        "Crypto: spotting a rush in a coin",
        "Teaching: what momentum means",
      ],
    },
  },
  "macd": {
    description:
      "MACD measures the gap between a fast and a slow average of the price. When the gap widens, the move is gaining speed. A second line follows it a little later, and the columns show how far apart the two are. The columns are the part to watch: they start to shrink before the lines cross. In the example the gap is largest in January 2026, and a pin marks the crossing two weeks later. The dollar in yen dipped for a few weeks and then climbed on. That's typical, because MACD tells you about speed and not about direction. To judge the strength of a trend, look at ADX.",
    bestFor: {
      intro: "It tells a trend that is speeding up from one that is running out of breath.",
      points: [
        "Trading: momentum on daily or weekly prices",
        "Currency desks: when a trend begins to tire",
        "Commodities: turning points in oil",
        "Screeners: shares that crossed this week",
        "Teaching: how two averages make an indicator",
      ],
    },
  },
  "technical-analysis-dashboard": {
    description:
      "The price with its bands is on top, and two indicators sit below it. They share a calendar, so when you zoom into a month, every panel shows that month. The idea is to ask several questions about the same week. Go to April 2025. The dollar is close to its low. RSI drops to 34, and the MACD columns are at their deepest. Three witnesses, one story, but remember that all of them were calculated from the same price. There is no volume panel, because no open source publishes trading volume for currencies. On a phone, show the price with one indicator at most.",
    bestFor: {
      intro: "It puts the usual indicators next to the price, so you can check one against the other.",
      points: [
        "Trading: a full screen for one market",
        "Research: a page in a weekly report",
        "Trading apps: the expert view",
        "Currency desks: a morning look at one pair",
        "Teaching: how indicators agree and disagree",
      ],
    },
  },
  "money-flow-chart": {
    description:
      "Who is stronger, buyers or sellers? This chart looks for the answer in the volume. A day that closes near its high on heavy trading counts for the buyers, and one that closes near its low counts for the sellers. The bottom panel averages that over 20 days, green for buyers and red for sellers. Prices and volume are simulated here, because no open source publishes trading volume. In the story they tell, the price peaks on 20 August, and three weeks later the panel turns red and stays red. Four panels need the full height of a screen. If you have less, use Chaikin money flow with just two.",
    bestFor: {
      intro: "It looks for money coming into a share or leaving it.",
      points: [
        "Trading: is a rise backed by buying?",
        "Funds: signs that large holders are selling",
        "Research: volume behind a new high",
        "Crypto: flows into a coin",
        "Trading apps: a tab for advanced users",
      ],
    },
  },
  "performance-comparison": {
    description:
      "You can't put a yen and a euro on one axis, since one costs less than a cent and the other more than a dollar. So this chart sets them all to zero on the first day and shows the change in percent. Now they race fairly. In 2026 the yuan is the only one of five that gained on the US dollar, 4.25%. The euro came last with a loss of 8.9%. Mind the start date, because another one can turn the ranking around. Up to about six lines you can follow. For more, use bars of the final change, or small charts next to each other.",
    bestFor: {
      intro: "It lets several prices race from the same starting line.",
      points: [
        "Investors: shares of rivals since January",
        "Funds: a fund against its index",
        "Treasury: currencies you are paid in",
        "Sales: regions since the start of the year",
        "Marketing: channels since a campaign began",
      ],
    },
  },
  "stock-events-and-levels": {
    description:
      "A price shows that something happened. The notes on it say what. Each flag here marks the week of a piece of news, and the columns below show how many yen Japan's finance ministry bought that week. At the end of April 2026 the dollar reached 160 yen, and Japan stepped in. A month later the dollar was above 160 again. At the end of July it stood at almost 164, and Japan bought more yen in one day than ever before. By September the dollar cost 153.5 yen, and in December it was past 160 once more. So the line at 160 matters: it is where people start to expect the ministry. Keep a chart like this to five or six notes. With twenty, there is always one that seems to explain everything.",
    bestFor: {
      intro: "It shows a price together with the news that moved it.",
      points: [
        "Trading: levels to watch this week",
        "Investor relations: results and news on the share price",
        "Currency desks: round numbers that matter",
        "Research: a story told on one chart",
        "Journalism: a price with its turning points",
      ],
    },
  },
  "intraday-with-vwap": {
    description:
      "VWAP is the average price of the day, with large trades counting more. It tells you whether you paid more or less than the others today. The chart shows five trading days in steps of 15 minutes and leaves out the nights. The line starts fresh each morning, because yesterday's trades don't belong in today's average. Prices and volume are simulated, as no open source publishes prices during the day. In the first hour the line jumps, since there is little to average, and by the afternoon it hardly moves. It says nothing over weeks. For an average since a certain event, use anchored VWAP.",
    bestFor: {
      intro: "It compares the current price with what others paid today.",
      points: [
        "Trading desks: was a large order filled well?",
        "Brokers: a benchmark for the client's report",
        "Day trading: the line everybody watches",
        "Crypto: the average price since midnight",
        "Energy: hourly power prices and their average",
      ],
    },
  },
  "heikin-ashi": {
    description:
      "These candles are smoothed. Each one is averaged with the one before, so small reversals vanish and long runs of one color stand out. It's a calm way to look at a trend. But calm has a price: the candles no longer show the real prices. That's why the dotted line gives the true close of the dollar in yen. Look at March 2025. After nine red candles the first green one appears, and yet the dollar fell for another month. In July 2026 eleven green ones end with a red pin, and that time it was right. For orders and exact levels, go back to normal candles.",
    bestFor: {
      intro: "It shows if a trend is still running, without the nervous back and forth.",
      points: [
        "Trading: staying in a trend",
        "Currency desks: long moves of a pair",
        "Crypto: a clearer picture of a wild price",
        "Commodities: seasons of rising prices",
        "Teaching: what smoothing gives and takes",
      ],
    },
  },
  "depth-chart": {
    description:
      "Here are all the waiting orders, added up from the middle. The buyers are on the left and the sellers on the right. The gap between them is where the price is now. The higher the slope, the more someone would have to buy or sell to push the price that far. The order book is simulated, because no open source publishes one. A steep step is called a wall. Here a large order to buy waits at $98.00, and one to sell at $102.50. Walls can vanish in a second, since orders can be canceled. To see each price and its size, look at the order book.",
    bestFor: {
      intro: "It gives you a feeling for how much trading it would take to move the price.",
      points: [
        "Crypto exchanges: the chart next to the order form",
        "Trading desks: placing a large order in parts",
        "Market makers: how thin a market is",
        "Energy: bids for power in an auction",
        "Teaching: how a price comes about",
      ],
    },
  },
  "volume-profile": {
    description:
      "Normal volume bars ask when people traded. This chart asks at what price. Every row is a price range, and the longer it is, the more shares changed hands there. The rows in full color hold about 70% of all trading. The prices and the volume are simulated, because no open source publishes trading volume. The longest row, at 101.60 dollars, is where most buyers and sellers agreed. From 120 dollars up, the rows get shorter and shorter. Long rows often slow a price down when it comes back. You can't see time here, so keep the price chart next to it.",
    bestFor: {
      intro: "It finds the prices where most of the trading happened.",
      points: [
        "Trading: prices where a move may slow down",
        "Funds: at what level most holders bought",
        "Auctions: bids by price range",
        "Crypto: busy price zones of a coin",
        "Retail: units sold at each price",
      ],
    },
  },
  "market-map": {
    description:
      "One picture for a whole market. Every tile is a member, its size is its weight and its color is how it did. Red lost and green gained. Here the members are the currencies in the Federal Reserve's broad dollar index, grouped by region. The year 2026 is mostly red, because nearly all of them lost against the dollar. The two green tiles stand out at once: the won with 7.7% and the yuan with 4.3%. The largest tile is the euro. Small tiles have no room for a name, so give them a tooltip. To rank the changes exactly, use bars.",
    bestFor: {
      intro: "One look tells you how the whole market did, and who pulled it up or down.",
      points: [
        "Trading: the index at the end of the day",
        "Funds: holdings by size and result",
        "Investor news: the picture above the article",
        "Crypto: coins by market value",
        "Retail: departments by sales and growth",
      ],
    },
  },
  "monthly-returns-heat-map": {
    description:
      "This is a calendar of results. Years go down and months go across, and every cell tells how that month went. Green gained and red lost, and the darker, the more. Read across for the story of one year. Read down to see whether a month has a habit. The example is the dollar against the yen since 2019. October gained in 6 of 8 years, by 2% on average. July gained in only 2 of 8. That's interesting, but eight years are few, and one wild month moves an average a lot. For what you would have earned by the end, use a line of the running total.",
    bestFor: {
      intro: "It lays out the good and the bad months, year after year.",
      points: [
        "Funds: the results page of a factsheet",
        "Trading: checking whether a season effect is real",
        "Retail: sales growth by month",
        "Energy: mild and cold months",
        "Web: change in visits by month",
      ],
    },
  },
  "moving-average-crossover": {
    description:
      "Two averages follow the price. When the fast one crosses above the slow one, many read it as the start of a rise. Crossing below means the opposite. The example has the dollar in yen with 10 and 40 weeks. It gives four signals in two years. The one of October 2025 came at 152 yen and was followed by a long climb. The one of September 2026 came after the fall was over. That's the weakness of all averages: they confirm, they don't warn. In a market that goes sideways they cross all the time, and ADX can tell you when that is the case.",
    bestFor: {
      intro: "It marks the weeks when a trend may have changed direction.",
      points: [
        "Trading: a simple rule to test",
        "Funds: when to look at a position again",
        "Commodities: long swings of a metal",
        "Sales: recent orders against the yearly pace",
        "Teaching: why a signal comes late",
      ],
    },
  },
  "stochastic-oscillator": {
    description:
      "Where did the week close within its recent range, near the top or near the bottom? That is all this indicator asks. At 100 the price closed at the highest point of 14 weeks, at 0 at the lowest. The second line is an average of the first. Many people take a reading above 80 as too high. The example shows why that can go wrong. From October 2025 to January 2026 the line stayed above 80 for 14 weeks, while the dollar kept climbing. It works better in a market that moves sideways. If a trend is on, moving averages are the better guide.",
    bestFor: {
      intro: "It places today's price between the top and the bottom of its recent range.",
      points: [
        "Trading: swings in a quiet market",
        "Currency desks: pairs without a clear trend",
        "Screeners: shares at the edge of their range",
        "Commodities: short swings of an oil price",
        "Teaching: the difference between high and too high",
      ],
    },
  },
  "ichimoku-cloud": {
    description:
      "There is a lot on this chart, so start with the cloud. When the candles are above it, the trend is up. When they are below, it is down, and inside it nobody knows. The cloud is built from prices of half a year earlier. The two thin lines are short-term guides. In the example, the dollar in yen climbs out of the cloud in October 2025 and never drops through it again. The purple line is the price itself, moved back by half a year. The whole thing takes practice. For a quick answer to the same question, one moving average is enough.",
    bestFor: {
      intro: "It tells you with one look at a cloud where the trend stands.",
      points: [
        "Trading: trends that last for months",
        "Currency desks: the yen, where the method comes from",
        "Crypto: long swings of a coin",
        "Research: support and trend on one chart",
        "Trading apps: an option for experienced users",
      ],
    },
  },
  "fibonacci-retracement": {
    description:
      "After a big move, how much is given back? This chart marks the answer with lines. It takes a low and a high and divides the distance at fixed percentages, such as 38.2% and 50%. The example uses the climb of the dollar from 146 to 164 yen, from September 2025 to July 2026. Then it fell. Arrows show how it closed below three of the levels, one after another. It stopped just short of the fourth, 61.8%, and turned up again. The numbers have no deep reason, but enough people watch them. Choose another low or high, and all lines move. So always say which swing you used.",
    bestFor: {
      intro: "It measures how much of a rise has been lost again.",
      points: [
        "Trading: where a fall may pause",
        "Currency desks: levels everybody is looking at",
        "Crypto: pullbacks after a steep rise",
        "Research: comparing how deep corrections went",
        "Teaching: how a habit becomes a rule",
      ],
    },
  },
  "supertrend": {
    description:
      "One line, and it's either below the price or above it. Below means the trend is up, above means it's down. The line keeps a distance that depends on how much the price usually moves, so it doesn't jump at every small dip. When the price breaks through, it switches sides, and a pin marks the week. In these two years of the dollar in yen it switched six times. The switch of February 2026 was a false alarm, reversed four weeks later. That will happen in any market that goes sideways. It is easy to read, and that's its strength. For how strong a trend is, use ADX.",
    bestFor: {
      intro: "One line says it: the trend is up, or the trend is down.",
      points: [
        "Trading: a simple rule for getting in and out",
        "Trading apps: a first indicator for beginners",
        "Currency desks: the state of ten pairs in a minute",
        "Commodities: long moves in metals",
        "Teaching: how a stop can follow a price",
      ],
    },
  },
  "trend-channel": {
    description:
      "Draw the straight line that fits a price best, and add one line above and one below at an equal distance. That's the channel. It gives you the direction of the price and how far it strays from it. In the example, the dollar gains about 15 yen along the middle line in two years. The first four weeks closed above the channel. After that, no week closed outside it. Keep in mind that the line was fitted afterwards, with everything known. It describes the past and moves when new weeks come in. If the price bends rather than follows a straight line, use a moving average.",
    bestFor: {
      intro: "It sketches where a price has been heading and what counts as a normal swing.",
      points: [
        "Trading: a price at the edge of its channel",
        "Research: the pace of a long rise",
        "Real estate: house prices over some years",
        "Sales: revenue around its trend",
        "Energy: demand that grows year by year",
      ],
    },
  },
  "drawdown-chart": {
    description:
      "How far are you below your best day? This chart asks that every week. At a new peak the line is at zero. When the price falls, it sinks, and it stays down until the old peak is reached again. The depth is the loss, and the width is the wait. The example is the euro in dollars. It peaked at the end of January 2026 at $1.1885. By December it was 10% lower, and that is the deepest point on the chart, with no recovery yet. People feel losses more than gains, so show this next to any success. For gains by month, use the returns heat map.",
    bestFor: {
      intro: "It shows how bad it got, and how long it took to recover.",
      points: [
        "Funds: risk in a language clients understand",
        "Trading: an honest look at a strategy",
        "Pension plans: how a crisis was digested",
        "Crypto: the falls between the headlines",
        "Sales: revenue compared with its best month",
      ],
    },
  },
  "order-book": {
    description:
      "Who is ready to trade, and at what price? The order book lists them. Sellers are at the top in red and buyers at the bottom in green. The gap in the middle is the spread, here 50 cents. The longer the bar, the more is waiting at that price. The book is simulated, because no open source publishes one. One order dwarfs the rest: 240 to buy at $98.00. It may hold the price up, or it may be gone in a second. You see only the best eight prices on each side. For the sum of everything further out, use the depth chart.",
    bestFor: {
      intro: "It lets you look at the offers behind the price.",
      points: [
        "Trading apps: the panel beside the chart",
        "Crypto exchanges: live orders for a coin",
        "Trading desks: splitting up a large order",
        "Ticket resale: offers and requests by price",
        "Teaching: how buyers and sellers meet",
      ],
    },
  },
  "renko-chart": {
    description:
      "A brick appears only when the price has moved by a full step, here one yen. If nothing much happens, nothing is drawn. So noise is gone, and a trend looks like stairs. The bottom axis counts bricks and not days. The example takes 492 daily rates of the dollar and turns them into 103 bricks. May 2025 alone made twelve of them, and in the quiet April of 2026 there were two. The size of the brick decides everything. Make it smaller and the noise comes back, make it larger and you see turns late. If the date matters to your reader, use candles.",
    bestFor: {
      intro: "It shows the trend of a price with everything smaller than one step removed.",
      points: [
        "Trading: trends in a noisy market",
        "Currency desks: moves that are worth a call",
        "Crypto: a coin without the hourly drama",
        "Commodities: long rises and falls of a metal",
        "Teaching: what a chart looks like without time",
      ],
    },
  },
  "relative-rotation-graph": {
    description:
      "The dots here are currencies, and they wander around four corners. Those on the right are stronger than before against the dollar, and those at the top are gaining speed. So the healthy ones sit in the top right. The usual path goes clockwise, and the tail shows the last eight weeks. In December 2026 all five dots are on the left, so all have lost ground to the dollar. Only the Australian one is at the top left, where things begin to improve. Beyond ten items the tails tangle. For a first impression, a performance chart is easier to explain.",
    bestFor: {
      intro: "It sorts the leaders from those who are about to take over.",
      points: [
        "Funds: sectors compared with the index",
        "Trading: where money is moving next",
        "Currency desks: several pairs against one",
        "Sales: regions against the company average",
        "Research: a weekly page on market leaders",
      ],
    },
  },
  "hollow-candlestick": {
    description:
      "Normal candles compare the close with the open. These also compare it with the week before. The body tells you about this week: hollow means the price rose, filled means it fell. The color tells you about the change since last week. Most of the time both agree. The interesting candles are those where they don't. In the example, 13 weeks are hollow and red: the dollar opened lower, gained during the week and still ended below the last one. A normal candle would have been green and hidden that. You have to explain this to readers once. If you can't, use normal candles.",
    bestFor: {
      intro: "It answers who won this week, and whether that was enough to beat last week.",
      points: [
        "Trading: gaps between one day and the next",
        "Currency desks: moves over a weekend",
        "Research: how a market opened after news",
        "Trading apps: an option for the candle style",
        "Teaching: the difference between open and last close",
      ],
    },
  },
  "weekly-data-grouping": {
    description:
      "Give the chart daily prices and it makes the weekly candles itself. The first rate of the week becomes the open and the last one the close, and you don't have to prepare anything. The example puts in 492 days of the dollar in yen and gets about a hundred candles. Your data stays daily, so the same table can also be shown by month. Daily candles over two years would be a forest of thin lines, and by week you see the trees. Small moves inside the week are lost. If your readers care about single days, zoom in or show fewer months.",
    bestFor: {
      intro: "It turns many days into a few candles without touching your data.",
      points: [
        "Trading: one switch from days to weeks",
        "Web teams: less work before the data goes in",
        "Energy: hourly prices shown by day",
        "Research: long histories in a readable form",
        "Logistics: daily freight rates by week",
      ],
    },
  },
  "average-true-range": {
    description:
      "How much does this price move in a normal week? ATR gives the answer in yen, not in percent, averaged over 14 weeks. It doesn't care about direction. The lower panel shows it. In May 2025 the dollar moved 2.68 yen in a typical week, and in June 2026 only 1.49. The pink line under the candles sits two ATRs below each close. Many people put a stop at such a distance, so that a normal swing doesn't throw them out. A higher ATR is not a bad sign, it only means a bumpier road. To compare markets with different prices, turn it into a percentage first.",
    bestFor: {
      intro: "It puts a normal move into money.",
      points: [
        "Trading: how far away to put a stop",
        "Risk teams: smaller positions in wild weeks",
        "Currency desks: what to expect until Friday",
        "Energy: daily swings in power prices",
        "Insurance: normal range before a claim counts",
      ],
    },
  },
  "on-balance-volume": {
    description:
      "The idea is simple. On days when the price rises, add the volume, and on days when it falls, take it away. The running sum is this line. If it climbs together with the price, more shares change hands on good days than on bad ones. The prices and the volume are simulated, because no open source publishes trading volume. Here the line and the price peak on the same day, 20 August, and fall together afterwards. What you look for is a new high in price without one in the line. The level itself has no meaning. For a measure you can compare, use Chaikin money flow.",
    bestFor: {
      intro: "It checks if volume goes along with the price or against it.",
      points: [
        "Trading: a rise that nobody joins",
        "Research: quiet buying before the news",
        "Crypto: volume behind a rally",
        "Funds: a check before adding to a position",
        "Teaching: the first indicator built on volume",
      ],
    },
  },
  "awesome-oscillator": {
    description:
      "Forget the name, it's a plain tool. It subtracts a long average of the price from a short one and draws the result as columns. Above zero the last weeks were higher than usual, and below zero lower. Green means the column grew, red means it shrank. In the example the columns stand tallest in December 2025, months before the dollar reached its high in yen. So the fastest part of a climb often comes well before the top. Pins mark patterns that some traders follow, and there are many of them, so don't take each one seriously. MACD does nearly the same and is better known.",
    bestFor: {
      intro: "It compares the push of the latest weeks with the long run.",
      points: [
        "Trading: momentum with one row of columns",
        "Currency desks: the pace of a pair",
        "Crypto: when a rally loses speed",
        "Trading apps: one more choice in the indicator list",
        "Teaching: speed and price are not the same",
      ],
    },
  },
  "keltner-channels": {
    description:
      "A band around the price, like Bollinger's, but built from the usual size of a week's move. That makes it smoother, because one big jump hardly changes it. When the price closes outside, something out of the ordinary is going on. The example marks two such weeks, both upward, in October 2025 and in June 2026. After the first one the dollar went on climbing for months. After the second the rise lasted about a month, and then it fell hard. So a close outside tells you about strength today, and not about how long it lasts. To spot the quiet times, use the volatility squeeze.",
    bestFor: {
      intro: "It flags the weeks when a price leaves its normal range.",
      points: [
        "Trading: the start of a strong move",
        "Currency desks: a pair that breaks out",
        "Commodities: oil or gas after a shock",
        "Quality control: a process that leaves its limits",
        "Research: calm and unusual weeks",
      ],
    },
  },
  "price-channels": {
    description:
      "The upper line is the highest price of the last 20 weeks, and the lower line is the lowest. Nothing is averaged, so you can check it with a pencil. As long as no record is broken, the lines are flat. A close beyond them is a breakout. Between January 2025 and December 2026 there are three. The one of October 2025, at 152 yen, came early in a long rise. The one of August 2026 pointed down, a week before the dollar turned up again. Breakouts look good in hindsight and fail often. For a band that also shows how nervous the price is, use Bollinger Bands.",
    bestFor: {
      intro: "It shows when a price has set a new high or low for its period.",
      points: [
        "Trading: a classic rule for breakouts",
        "Commodities: highest price of the last months",
        "Energy: record demand of the season",
        "Weather: warmest and coldest day of the month",
        "Sales: best and worst week of the quarter",
      ],
    },
  },
  "zig-zag": {
    description:
      "Here the chart does what you do with a pencil: it joins the highs and the lows and skips the rest. A move counts only if it is larger than 3%. In the example, two years of the dollar in yen shrink to six straight lines. Down almost 10% by April 2025, then up 11% until January 2026, and so on. Higher highs and higher lows, that's what a rise looks like. The last line is a guess, because the turn isn't confirmed. So use it to describe the past, and never as a signal. For the trend of today, take a moving average.",
    bestFor: {
      intro: "It keeps the big swings and drops the small ones.",
      points: [
        "Trading: the waves of a market",
        "Research: how large and how long moves were",
        "Reports: a short story of the year",
        "Commodities: booms and slumps of a metal",
        "Teaching: what a higher low is",
      ],
    },
  },
  "cumulative-profit-and-loss": {
    description:
      "Would this rule have made money? The upper panel adds up the results week by week, and the lower one shows each week alone. Here the rule is simple: hold 10,000 dollars after each week that closes above its 10-week average, and nothing otherwise. The honest answer for 2026 is no. It ends with a loss of 43,700 yen. One week in late July cost 45,500 on its own, so without it the year would have been slightly positive. That's what the two panels are for. It's a test of the chart and not advice. To see how deep the losses went, add a drawdown chart.",
    bestFor: {
      intro: "It adds up what was made or lost, and shows which weeks did it.",
      points: [
        "Trading: a rule before real money is used",
        "Funds: results of a strategy by month",
        "Projects: monthly surplus and running balance",
        "Retail: profit of a shop since it opened",
        "Betting markets: a season, week by week",
      ],
    },
  },
  "logarithmic-price": {
    description:
      "On a normal scale, a step from 10 to 20 dollars is as tall as one from 100 to 110. On a logarithmic one, it's as tall as the step from 100 to 200, because both double the price. For long histories that is fairer. The example has the oil price since 1987, on both scales. At the top, the fall of 1998 looks like nothing. Below you see that oil lost 59% of its value then, not much less than the 70% of 2008. A log scale can't show zero or negative numbers. For a year or two, or for readers who don't know it, use a plain scale.",
    bestFor: {
      intro: "It lets you compare rises and falls in percent, decades apart.",
      points: [
        "Investors: a share since the company went public",
        "Commodities: decades of oil or gold",
        "Crypto: a coin that grew a hundredfold",
        "Startups: users from the first ten to a million",
        "Science: growth of anything that doubles",
      ],
    },
  },
  "point-and-figure": {
    description:
      "It looks like tic-tac-toe, but with prices. A column of X means the price is rising, a column of O means it's falling, and every box is one yen. A new column begins only when the price turns by three boxes. So 492 days of the dollar fit into 17 columns. The second one is a long row of O's from 157 down to 141, all of early 2025 in one stroke. Gold boxes mark where a column goes beyond the last one of its kind. People drew this by hand once, and it is still good for levels. Time is missing. If you need dates, use candles.",
    bestFor: {
      intro: "It shows where a price breaks its old highs and lows, and ignores everything else.",
      points: [
        "Trading: price targets the old way",
        "Currency desks: support and resistance of a pair",
        "Commodities: long moves on one page",
        "Research: comparing markets without a calendar",
        "Teaching: a chart you can draw yourself",
      ],
    },
  },
  "impulse-candles": {
    description:
      "Candles with a traffic light. Green means that trend and speed both point up, red means both point down. Blue means they disagree, and that's the color to watch. The trend comes from the 13-week average, the gray line, and the speed from MACD. In the example nine blue candles in a row start in late November 2025, and then the first red one comes. At the end of July 2026 green turns to red without any blue, because that fall came in a single week. The color no longer tells you whether the week closed higher, so explain it in the legend. For that, use normal candles.",
    bestFor: {
      intro: "Its colors say if trend and speed agree about a price.",
      points: [
        "Trading: when to do nothing",
        "Currency desks: pairs with a clear push",
        "Trading apps: a color mode for candles",
        "Research: how often a trend fades before it turns",
        "Teaching: two ideas in one color",
      ],
    },
  },
  "moving-average-ribbon": {
    description:
      "Take eight averages instead of one, from 5 weeks to 40, and draw them together. In a strong trend they spread like a fan. When the trend gets tired, they come together and start to cross. So you read the shape and not the single lines. In the example the fan opens in autumn 2025 and stays open for most of a year. In October and November 2026 it folds up, and the fastest line crosses the slowest three times within a few weeks. That's how a market without direction looks. Eight colors are a lot on a small screen. If you only need the signal, two averages do it.",
    bestFor: {
      intro: "It shows how healthy a trend is by the shape of a fan.",
      points: [
        "Trading: strong trends at first sight",
        "Currency desks: when a pair goes sideways",
        "Crypto: long runs and their end",
        "Energy: demand over short and long spans",
        "Teaching: how the length of an average matters",
      ],
    },
  },
  "pivot-points": {
    description:
      "Last month's prices are enough to calculate five levels for this month. The middle one is the pivot. Two levels lie above it and two below. Everybody who does the sum gets the same lines, and that's why people watch them. The steps on the chart show how the levels change with each month. In the week of 31 March 2025 the dollar closed below the first support and fell further. After the same signal in late April 2026 it soon turned up. The levels are a map and not a forecast. For prices where the market really turned, look at events and levels.",
    bestFor: {
      intro: "It gives you the prices to watch this month, from last month's numbers.",
      points: [
        "Day trading: levels before the market opens",
        "Currency desks: a plan for the week",
        "Brokers: the morning note to clients",
        "Commodities: levels for a contract",
        "Trading apps: lines that update by themselves",
      ],
    },
  },
  "candlestick-patterns": {
    description:
      "Some shapes of candles have names, and people have looked for them for a long time. A hammer has a long tail below, because the price fell and came back. A doji has almost no body, because nobody won. This chart shows five of them with a light band behind each. The prices are simulated, made by hand, since a real market seldom offers five clean ones in a row. Each comes with the move you would hope for afterwards. In real life it often doesn't. So treat a pattern as a hint and look for a second reason, such as an old support level or heavy volume.",
    bestFor: {
      intro: "It explains what those candle names mean, and what they look like.",
      points: [
        "Teaching: the lesson after the basics",
        "Trading apps: a help page for new users",
        "Trading: a checklist for turning points",
        "Books: a page with examples",
        "Research: a test of whether patterns work",
      ],
    },
  },
  "adx-trend-strength": {
    description:
      "ADX tells you how strong a trend is and says nothing about its direction. For that there are two more lines, green for the buyers and red for the sellers. Above 25 most people speak of a trend. Below that the market drifts, and trend signals are often wrong. In the example the dark line passes 25 in November 2025 and stays above it until May. But look at spring 2025. The dollar fell by 15 yen, and ADX never got past 25. It is slow, because it averages over 14 weeks, twice. When you want to know early that a move is starting, watch the price channel.",
    bestFor: {
      intro: "It answers whether there is a trend worth following at all.",
      points: [
        "Trading: which rule fits this market",
        "Currency desks: sort pairs into trending and drifting",
        "Funds: when trend strategies tend to work",
        "Commodities: the strength of a boom",
        "Screeners: markets that are on the move",
      ],
    },
  },
  "relative-strength-ratio": {
    description:
      "Divide one price by another and you see who is doing better. When the line rises, the first one is ahead, even if both are falling. The example divides the yen by the euro, both in US dollars, for 2026. Both lost against the dollar. But the euro lost more, so the ratio climbs to 106 by December, which means the yen did about 6% better. The turn came at the end of August. Don't mix this up with RSI, which compares a price only with its own past. For more than two at a time, use the performance comparison.",
    bestFor: {
      intro: "It picks the better of two, whatever the market did.",
      points: [
        "Funds: a share against its index",
        "Trading: one bank against another",
        "Commodities: gold against silver",
        "Treasury: two currencies you hold",
        "Retail: a store against the chain average",
      ],
    },
  },
  "mini-chart-grid": {
    description:
      "Twelve small charts on one page, all the same size and without axes. You don't read them, you let your eyes run over them, and the odd one catches you. Each is a currency pair over the last 26 weeks, with its change in the title. The Mexican one climbs hardest, with 15.8%. The Korean one falls all the way, by 12.8%, and the yen ends where it started. Every chart has its own scale. So a pair that moved 1% can look as dramatic as one that moved 15, and only the number in the title helps. To compare sizes, put them on one axis as a performance comparison.",
    bestFor: {
      intro: "It helps you find the one of many that deserves a closer look.",
      points: [
        "Trading: a watch list on one screen",
        "Currency desks: all pairs before the morning call",
        "IT: the same metric for every server",
        "Retail: sales of each store",
        "Public health: cases by state",
      ],
    },
  },
  "three-line-break": {
    description:
      "Another Japanese chart without a calendar. A new block comes only when the price closes beyond the last one. To change color it has to pass the last three blocks, and that's a high bar. So small dips don't show up at all. In the example, 492 daily rates of the dollar become 121 blocks, 72 up and 49 down. When the color changes, something has really happened. The price for this patience is that the change comes late, after a good part of the move. The number of blocks isn't fixed by a step in yen, as with renko, but by the prices themselves. For exact timing, use candles.",
    bestFor: {
      intro: "It tells a real turn from a pause.",
      points: [
        "Trading: staying in until a real reversal",
        "Currency desks: long trends of a pair",
        "Commodities: a calm view of a metal",
        "Research: how long trends last",
        "Teaching: charts from before the computer",
      ],
    },
  },
  "anchored-vwap": {
    description:
      "Pick a day that mattered and ask what people have paid on average since then. That's one line. This chart has three, and the first starts on the day of an earnings report. The prices and the volume are simulated, because no open source publishes trading volume. At the end the price is $108.08 and all three lines are above it. So the average buyer since each of those days is losing money, and some may sell once they get back to zero. The start day is your choice, and it decides the result. For the average of one trading day, use plain VWAP.",
    bestFor: {
      intro: "It shows if the buyers since a certain day are winning or losing.",
      points: [
        "Trading: price paid since the last results",
        "Funds: how the buyers of a new share are doing",
        "Crypto: average cost since a crash",
        "Research: who is under water after a peak",
        "Investor relations: the mood since a big announcement",
      ],
    },
  },
  "volatility-squeeze": {
    description:
      "Quiet markets don't stay quiet. This chart finds those times and shades them. Under the hood it compares two bands, and when Bollinger's fits inside Keltner's, the market is unusually calm. The columns below show which way the pressure goes. In the example there are two quiet times. The first lasted 16 weeks and ended in October 2025. In the two months after that the dollar went from 153 to about 157 yen. The end of a squeeze tells you that something is moving, and only the columns hint at the direction. For everyday use, Bollinger Bands alone are easier to explain.",
    bestFor: {
      intro: "It spots the calm that may come before a larger move.",
      points: [
        "Trading: a list of markets to watch",
        "Options: periods when protection is cheap",
        "Currency desks: pairs that have gone to sleep",
        "Crypto: the calm before a jump",
        "Research: how long quiet times last",
      ],
    },
  },
  "chaikin-money-flow": {
    description:
      "Where in the day's range did the price close, and how much was traded? Put both together over 20 days and you get this. Green columns mean most trading happened on days that closed near the high, a sign of buying. Red means the opposite. The prices and the volume are simulated, because no open source publishes trading volume. In this made-up share the columns turn red on 10 September and grow to −24%, while the price is on its way down. A value near zero says nothing, so don't read too much into small ones. If you want the raw running total, use on-balance volume.",
    bestFor: {
      intro: "It weighs buyers against sellers over the last month.",
      points: [
        "Trading: is the rise supported by money?",
        "Funds: early signs of selling",
        "Crypto: pressure behind a coin",
        "Research: comparing shares of different size",
        "Trading apps: a panel below the price",
      ],
    },
  },
  "multi-timeframe-view": {
    description:
      "The same price appears three times here, in longer and longer periods. Start with the quarters on the right, because they show the big picture. Then go left for the details. The shaded parts cover the same weeks in all of them, so you never get lost. In the example the fall of summer 2026 runs from the top of the weekly chart almost to the bottom. In the quarterly one it fits into a single candle. That's a healthy thing to see before anyone panics. Each chart has its own scale, so compare the shapes. When space is short, one chart with a zoom does the job.",
    bestFor: {
      intro: "It puts a scary week into the long run.",
      points: [
        "Trading: the long trend before the entry",
        "Investors: a cool head after bad news",
        "Currency desks: short and long view of a pair",
        "Energy: today's price against the season",
        "Sales: this week against the year",
      ],
    },
  },
  "pitchfork": {
    description:
      "Think of the prongs of a fork: three lines that run parallel. You choose three turning points. The middle line starts at the first and goes through the center between the other two. The idea is that the price swings around the middle and stays between the outer ones. In the example, the dollar in yen ends 2026 right next to the middle line, 161.67 against 162.08. With only three points it's easy to see what you want to see. Another choice gives another fork. If you prefer a line that nobody can argue about, use the trend channel, which is calculated from every price.",
    bestFor: {
      intro: "It draws where a price might go if it keeps its rhythm.",
      points: [
        "Trading: a target for the next weeks",
        "Currency desks: the slope of a trend",
        "Commodities: swings of oil around a middle",
        "Research: ideas to be tested later",
        "Teaching: how much a choice shapes a chart",
      ],
    },
  },
};
