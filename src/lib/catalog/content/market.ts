import type { ChartContent } from "@/lib/catalog/types";

export const marketContent: Record<string, ChartContent> = {
  "advance-decline-line": {
    description:
      "Each day the bars show how many more of 18 currencies rose against the US dollar than fell. The line adds those numbers up. It climbed through 2025 as the dollar weakened, then turned down in 2026 as the dollar recovered. The index on top is the 18 currencies' average value in dollars. For stocks, count every stock in an index the same way.",
    bestFor: {
      intro: "Use it to check how broad a move really is.",
      points: [
        "Data: rising and falling members per day",
        "Investing: health of a rally",
        "Forex: how broad a dollar move is",
        "Risk: early signs of weakness",
        "Education: what market breadth means",
      ],
    },
  },
  "percent-above-moving-average": {
    description:
      "The lines show the share of 18 currencies trading above their 50-day and 200-day averages against the US dollar. High values mean most of them are gaining on the dollar. Very high or very low values often come before a pause. Pin H marks where more than 70% rise above their 50-day average, and pin L where fewer than 30% stay above it.",
    bestFor: {
      intro: "Use it as a simple health check of a market or a sector.",
      points: [
        "Data: a daily share for each average",
        "Investing: strength of a market",
        "Trading: spotting extremes",
        "Media: one number for a report",
        "Risk: a fast drop in participation",
      ],
    },
  },
  "volatility-index": {
    description:
      "The euro's price in dollars is on top, and below it how much that price swings. Volatility is worked out from the last 21 daily changes and scaled to a year, the way options traders quote it. It jumped in April 2025, when the euro rose fast, then settled near its calmest levels since 1999. The dashed lines mark the calmest and the busiest tenth of days since 1999. Pin B marks where volatility rises into the busiest tenth, and pin E where it falls back.",
    bestFor: {
      intro: "Use it to show market mood next to price.",
      points: [
        "Data: a daily price, with volatility worked out from it",
        "Risk: when to reduce exposure",
        "Options: cheap and expensive periods",
        "Media: explaining a rough week",
        "Treasury desks: timing currency hedges",
      ],
    },
  },
  "yield-curve": {
    description:
      "Each line shows what the US government paid to borrow, from one month to 30 years, at the close of one day. In January 2025 short and long rates were close, with a dip around one year. By the end of 2025 short rates had fallen, so the curve rose steeply from two years on. In December 2026 every rate was higher. The maturities are evenly spaced, so the short end looks stretched.",
    bestFor: {
      intro: "Use it to compare interest rates on two or three dates.",
      points: [
        "Data: a rate for each maturity",
        "Economics: signs of a slowdown",
        "Banking: pricing loans",
        "Investing: choosing bond lengths",
        "Education: how interest rates work",
      ],
    },
  },
  "yield-spread-and-recessions": {
    description:
      "The line is the gap between 10-year and 2-year Treasury yields, as a monthly average. Gray areas mark the four recessions NBER has dated since 1990. The gap dropped below zero before the recessions of 2001 and 2008. From July 2022 it stayed below zero for 26 months, the longest stretch on the chart, and no recession has been dated since. Pin I marks where the gap drops below zero.",
    bestFor: {
      intro: "Use it whenever background periods explain the line.",
      points: [
        "Data: a monthly value and period dates",
        "Economics: signs before a recession",
        "Investing: a long view of risk",
        "Media: context for a rate decision",
        "Public policy: periods of government or law",
      ],
    },
  },
  "valuation-bands": {
    description:
      "The line is the euro's real exchange rate: its value against 40 trading partners, adjusted for prices at home and abroad. The band runs 10% either side of its average since 1999. Below the band the euro was cheap, as in 2000 and 2001. Above it, as in 2008 and 2009, it was dear. In 2026 it sits inside the usual range. A stock is judged against its earnings in the same way.",
    bestFor: {
      intro: "Use it to separate a rising price from a rising value.",
      points: [
        "Data: a monthly value over many years",
        "Investing: when an asset looks cheap",
        "Research: comparing with past levels",
        "Property: price against rent",
        "Media: is the currency overvalued?",
      ],
    },
  },
  "seasonality": {
    description:
      "Columns show how often US natural gas cost more than in the month before, and the line shows the average change. Together they separate a steady pattern from one lucky year. Gas rose in February and March in only 6 of 20 years, as heating demand fades. It rose in May in 15. Past patterns do not have to repeat.",
    bestFor: {
      intro: "Use it to look for patterns across the calendar year.",
      points: [
        "Data: monthly prices over many years",
        "Investing: strong and weak months",
        "Retail: sales by month",
        "Travel: busy seasons",
        "Energy: demand through the year",
      ],
    },
  },
  "new-highs-and-lows": {
    description:
      "Green bars count currencies at their highest value against the US dollar in a year. Red bars below the line count those at their lowest. Highs crowded in around the turn of 2026, as the dollar fell. Lows took over in late 2026, as it recovered. The lows are stored as negative numbers so that they hang below the line.",
    bestFor: {
      intro: "Use it to see leaders and laggards across the whole market.",
      points: [
        "Data: counts of new highs and lows per day",
        "Investing: strength behind a rally",
        "Trading: finding turning points",
        "Media: a daily market report",
        "Research: comparing market cycles",
      ],
    },
  },
  "rolling-correlation": {
    description:
      "The bars show how closely the Mexican peso and the Japanese yen moved against the dollar over the last 20 days. Above zero they moved the same way, usually because the dollar itself moved. Below zero they moved apart, as when investors buy the yen for safety and sell the peso. The link changes over time, which one number would hide. Pin T marks where the two start to move together for two weeks or more, and pin A where they start to move apart.",
    bestFor: {
      intro: "Use it to test whether two investments really balance each other.",
      points: [
        "Data: two daily price series",
        "Investing: building a balanced portfolio",
        "Risk: links that appear in a crisis",
        "Forex: related currencies",
        "Research: how relationships change",
      ],
    },
  },
  "mcclellan-oscillator": {
    description:
      "This oscillator compares a fast and a slow average of rising minus falling currencies, each day as a share of those that moved. Above zero, more of the 18 currencies are gaining on the US dollar. The lower line adds the values up and shows the longer trend. For stocks, use every stock in an index. Pin U marks where the oscillator turns above zero for two weeks or more, and pin D where it turns below.",
    bestFor: {
      intro: "Use it to time short swings in the whole market.",
      points: [
        "Data: rising and falling members per day",
        "Trading: short market swings",
        "Investing: turning points in breadth",
        "Research: comparing past rallies",
        "Education: MACD applied to breadth",
      ],
    },
  },
};
