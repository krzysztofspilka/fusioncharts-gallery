import type { ChartContent } from "@/lib/catalog/types";

export const timeFinanceContent: Record<string, ChartContent> = {
  "time-series": {
    description:
      "FusionCharts TimeSeries handles large, date-indexed datasets natively — a binned line with a zoom/pan range selector and a crosshair tooltip. Use it when a plain line chart would struggle with the number of points. Built for metrics that span weeks to years.",
    bestFor: {
      intro: "Best for metrics recorded over weeks or years, where the reader needs to zoom into a period and read exact values.",
      points: [
        "Data: date-indexed values, from hundreds to many thousands of points",
        "Finance: daily prices or revenue over several years",
        "Marketing: traffic or conversions across campaigns and seasons",
        "IT: system metrics with a long history",
        "Retail: sales by day with seasonal peaks",
      ],
    },
  },
  "zoom-line": {
    description:
      "Zoom Line is built for high-density time data: drag to zoom into any window and pan along the axis. The crosshair gives precise values. Use it when a normal line chart would be too crowded to read.",
    bestFor: {
      intro: "Useful when a series has too many points for a normal line chart, and the reader needs to zoom in on a stretch of it.",
      points: [
        "Data: one or more dense series, such as thousands of readings",
        "IoT: sensor readings sampled every few seconds",
        "IT: server or application metrics over days",
        "Finance: tick or minute-level market data",
        "Energy: meter readings at short intervals",
      ],
    },
  },
  "zoom-line-dual-axis": {
    description:
      "Zoom Line, Dual Axis is the zoom line chart with a secondary y-axis. One axis sits on the left and one on the right, so two measures with different scales can share a dense series and still be read clearly. Users drag to zoom into any window and pan along it. Use it when the relationship between two measures is the story.",
    bestFor: {
      intro: "Best when two measures on different scales need to be compared across a long or dense series.",
      points: [
        "Data: two measures on different scales, recorded at many time points",
        "IoT: temperature against humidity from a sensor",
        "IT: traffic volume against response time",
        "Finance: price against traded volume",
        "Energy: power use against outside temperature",
      ],
    },
  },
  "candlestick": {
    description:
      "A candlestick chart summarises each period's price movement as a single candle, the standard view for financial price action. Green and red bodies make up- and down-periods instantly legible. Each candle also shows the period's high and low as thin wicks.",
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
  "kagi": {
    description:
      "A Kagi chart is a price chart that ignores time. It draws a vertical line that continues while the price moves in one direction and switches to a new column only when the price reverses by a set amount. Thick lines mark demand phases and thin lines mark supply phases. By filtering out small moves, it makes the main trend and its turning points easier to see.",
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
  "waterfall": {
    description:
      "A waterfall chart shows how an initial value is increased and decreased by a sequence of steps to reach a final total — the clearest way to explain a bridge: revenue to profit, or budget to spend.",
    bestFor: {
      intro: "Best for explaining how a starting value becomes an ending value through a sequence of increases and decreases.",
      points: [
        "Data: a starting value, a list of positive and negative steps, and a total",
        "Finance: revenue to profit, showing each cost along the way",
        "Budgeting: plan to actual, showing each variance",
        "Inventory: opening to closing stock through receipts and sales",
        "HR: headcount change through hires and leavers",
      ],
    },
  },
};
