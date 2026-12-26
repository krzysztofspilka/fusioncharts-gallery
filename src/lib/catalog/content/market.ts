import type { ChartContent } from "@/lib/catalog/types";

export const marketContent: Record<string, ChartContent> = {
  "advance-decline-line": {
    description:
      "When an index rises, is everybody rising or only a few giants? This chart counts. Each day it takes the number that went up and subtracts the number that went down. The result is added to a running line. If the line and the index climb together, the move is broad. The example counts 18 currencies against the US dollar. The line climbs through 2025 and drops well below zero in late 2026, when most of them were losing. For shares, count every stock in the index the same way. Only the direction of the line matters. To know how many are strong today, use percent above moving average.",
    bestFor: {
      intro: "It answers whether a move is shared by many or carried by a few.",
      points: [
        "Trading: check a rally in an index",
        "Research: compare the breadth of two markets",
        "Crypto: count coins that rise and fall",
        "Funds: see how many holdings help the result",
        "Commodities: count which raw materials gain",
      ],
    },
  },
  "percent-above-moving-average": {
    description:
      "Take every member of a group and ask whether its price is above its own average. This line is the share that says yes. The example has 18 currencies against the dollar, with one line for the 50-day average and one for the 200-day. In August 2026, 17 of the 18 stood above the shorter one. By December only one was left. Pins mark the days when the share leaves the middle zone. In a small group a single member moves the line a lot, so the reading gets better with hundreds. For one price alone, draw the price with its average.",
    bestFor: {
      intro: "It counts how many in a group are doing well, not how well the group is doing.",
      points: [
        "Trading: the health of an index",
        "Portfolios: how many holdings are in an uptrend",
        "Research: sectors compared side by side",
        "Crypto: how broad a rally is",
        "Sales: stores above their own average",
      ],
    },
  },
  "volatility-index": {
    description:
      "Volatility is how much a price jumps around, whichever way it goes. This chart draws it below the price, as a percentage for a whole year, the way option traders quote it. High means nervous, low means quiet. The example works it out from the last 21 daily changes of the euro against the dollar. In April 2025 it shot up to almost 14%, while the euro was rising. So a high reading doesn't have to mean a fall. The dashed lines mark the calmest and the busiest tenth of days since 1999. It looks back and predicts nothing. To see whether today's price is unusual, use Bollinger Bands.",
    bestFor: {
      intro: "It answers how nervous a market is right now, compared with its own past.",
      points: [
        "Trading: how large a position to take",
        "Risk teams: a warning when markets get rough",
        "Treasury: when to protect a payment in dollars",
        "Options: compare it with what the market expects",
        "Energy: how wild power prices are",
      ],
    },
  },
  "yield-curve": {
    description:
      "What does a government pay to borrow for a month, and what for thirty years? Put the answers in a row and you have the yield curve. Normally it rises, because lenders want more for waiting longer. When it bends down, many people expect lower rates ahead. The example draws the US curve on three days. At the end of 2025 it dips to 3.47% at two years and then climbs steeply. A year later all rates are higher. The steps along the bottom are even, though the times aren't, so the short end looks stretched. To follow a single rate over the years, use a time series.",
    bestFor: {
      intro: "It shows what borrowing costs for short and long periods on a given day.",
      points: [
        "Banks: pricing of loans and deposits",
        "Pension funds: matching long promises",
        "Economics: what markets expect of interest rates",
        "Corporate finance: when and how long to borrow",
        "Teaching: why longer loans tend to cost more",
      ],
    },
  },
  "yield-spread-and-recessions": {
    description:
      "This line is what the US pays to borrow for ten years minus what it pays for two. Economists watch for the moment it falls below zero. That is odd, since lending for longer should pay more, and it often came before a recession. The gray areas are the four recessions since 1990. The gap was below zero before those of 2001 and 2008. From July 2022 it stayed there for 26 months, the longest time on the chart, and no recession has been dated since. So treat it as a hint. For rates of all lengths on one day, draw the yield curve.",
    bestFor: {
      intro: "It answers whether the bond market is sending its old warning sign.",
      points: [
        "Economics: a watch list for downturns",
        "Banks: the margin between saving and lending rates",
        "Investors: context for a decision on bonds",
        "Journalism: a story about the economy",
        "Teaching: why a signal is not a proof",
      ],
    },
  },
  "valuation-bands": {
    description:
      "Is it cheap or expensive? This chart answers by comparing a value with its own history. The dashed line is the long average, and the band covers what is usual, here 10% to each side. The example judges the euro, measured against 40 currencies and adjusted for prices. In 2000 it was about 11% below its average, which is cheap. In 2009 it was 12% above, which is expensive. In 2026 it sits almost exactly in the middle. For a share you would use its price against its earnings. Cheap can stay cheap for years, so this isn't a signal to buy. For short-term swings, Bollinger Bands fit better.",
    bestFor: {
      intro: "It tells you if something is cheap or expensive compared with its own past.",
      points: [
        "Investors: a share against its usual multiple",
        "Treasury: a currency before a large payment",
        "Real estate: prices against local incomes",
        "Commodities: today's price in long perspective",
        "Research: a sector against its average",
      ],
    },
  },
  "seasonality": {
    description:
      "Some prices have a calendar. This chart puts all Januaries together, then all Februaries, and so on. The columns count in how many years the price rose that month, and the line shows by how much on average. You need both, because one wild year can lift an average on its own. The example is US natural gas over 20 years. In May it rose 15 times. In February and in March it rose only 6 times each, when the heating season runs out. Twenty years are still a small sample, and the past doesn't have to repeat. To see one particular year, draw it as a plain line.",
    bestFor: {
      intro: "It tells you if a month is usually good or bad, and how reliably.",
      points: [
        "Energy: when gas or power gets expensive",
        "Retail: strong and weak months of a product",
        "Travel: when prices go up",
        "Farming: harvest prices through the year",
        "Trading: a check on a saying about the month of May",
      ],
    },
  },
  "new-highs-and-lows": {
    description:
      "Two counts and a zero line are all there is here. Green bars show how many members of a group reached their highest value in a year that day. Red bars hang down and count the ones at their lowest. Many green bars mean strength is widespread. The example follows 18 currencies against the US dollar. In January 2026 they set 63 new highs between them. In December of the same year they set 61 new lows, and the picture had turned over. A one-year high needs a year of data first, so new members don't count at once. For a smoother view, use the advance-decline line.",
    bestFor: {
      intro: "It answers how many are breaking records, and in which direction.",
      points: [
        "Trading: strength behind a new high of the index",
        "Research: the breadth of a sector",
        "Crypto: how many coins join a rally",
        "Commodities: shortages that show up in prices",
        "Retail: products with record or worst sales",
      ],
    },
  },
  "rolling-correlation": {
    description:
      "Do two things move together? The answer changes, so this chart asks again every day, looking at the last 20. Bars above zero mean the two went the same way, and bars below mean they went apart. The example compares the Mexican peso and the Japanese yen, both against the dollar. For most of the two years they moved together. In December 2026 the bars were below zero again. A window of 20 days reacts quickly but jumps a lot, and a longer one is calmer. Moving together doesn't mean one causes the other. For a single verdict, draw a scatter plot.",
    bestFor: {
      intro: "It answers when two things moved together, and when they stopped.",
      points: [
        "Portfolios: whether two holdings still balance each other",
        "Treasury: a hedge that may have stopped working",
        "Trading: pairs that usually move as one",
        "Marketing: ad spend and sales over time",
        "IT: load and response time of a service",
      ],
    },
  },
  "mcclellan-oscillator": {
    description:
      "Is a market's breadth getting better or worse? The oscillator takes each day's risers minus its fallers and averages them twice, once fast and once slow. The bars are the difference. Above zero more members are joining the rise, and below zero more are leaving it. The line at the bottom adds up the bars and gives the slow view. Here 18 currencies stand in for the stocks of an index. The deepest red bars, in September 2026, mark weeks when the dollar pushed most of them back. It flips often, so don't act on every pin. Beginners read the advance-decline line more easily.",
    bestFor: {
      intro: "It answers whether more members of a market are joining a move or leaving it.",
      points: [
        "Trading: early signs that a rally is tired",
        "Research: breadth of an index over the years",
        "Futures: short-term swings of the whole market",
        "Crypto: breadth across many coins",
        "Teaching: how a breadth indicator is built",
      ],
    },
  },
};
