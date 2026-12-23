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
  "area-range": {
    description:
      "An area range chart fills the space between a low and a high value at each point in time. The height of the band shows how much values vary, and its path shows the trend. It suits any measure where the spread matters as much as the level.",
    bestFor: {
      intro: "Use it when each date has a minimum and a maximum and readers need to see the gap widen or narrow.",
      points: [
        "Data: a low and a high value for each date",
        "Weather: daily minimum and maximum temperature",
        "Forecasting: lower and upper bounds of a prediction",
        "Finance: daily price range",
        "Engineering: sensor readings within each hour",
      ],
    },
  },
  "multi-panel-time-series": {
    description:
      "This chart gives each measure its own panel and scale while all panels share one time axis. Zooming affects every panel together. Measures with different units can be compared by timing without squeezing them onto one scale.",
    bestFor: {
      intro: "Use it when several measures share a timeline but not a unit.",
      points: [
        "Data: two to four measures recorded at the same times",
        "IT: processor, memory and errors for a server",
        "Manufacturing: temperature, pressure and output",
        "Health: heart rate, steps and sleep",
        "Marketing: spend, visits and orders",
      ],
    },
  },
  "time-series-with-events": {
    description:
      "This time series adds context to the line. A shaded period marks a stretch of time, and pins mark single events. A horizontal line marks a level to compare against. Readers can link a change in the data to what was happening at that moment.",
    bestFor: {
      intro: "Use it when readers will ask why the line moved.",
      points: [
        "Data: one measure over time plus a short list of dated events",
        "Software: error rate with release dates",
        "Marketing: visits with campaign periods",
        "Finance: share price with earnings dates",
        "Operations: output with maintenance windows",
      ],
    },
  },
  "column-range": {
    description:
      "A column range chart draws a floating column from the low to the high value of each period. Each period stands on its own, so it is easier to compare one day with another than in a continuous band.",
    bestFor: {
      intro: "Use it when single periods matter more than the overall flow.",
      points: [
        "Data: a low and a high value for each period",
        "Weather: temperature range by day",
        "Health: blood pressure readings by day",
        "Finance: price range by week",
        "Logistics: fastest and slowest delivery by day",
      ],
    },
  },
  "half-a-million-points": {
    description:
      "This chart holds 527,040 readings, one for every minute of a year, loaded from a compact file once a quick overview has drawn. FusionTime groups them into periods that fit the screen, so the chart stays fast. Each period is drawn as a band from its lowest to its highest reading, which keeps short spikes in view. The line shows the average, and it smooths the spikes away. Zoom in and the periods shrink until single minutes appear.",
    bestFor: {
      intro: "Use it when a series is too long to draw point by point, but rare peaks still matter.",
      points: [
        "Data: one value per time step, in hundreds of thousands of rows",
        "Energy: years of meter readings",
        "Finance: tick data over long periods",
        "Industry: sensor logs with rare alarms",
        "IT: server metrics kept for years",
      ],
    },
  },
  "large-time-series": {
    description:
      "This time series holds tens of thousands of readings and groups them to fit the space available. The full range shows the overall shape, and zooming in brings back the detail. The navigator below keeps the whole period in view.",
    bestFor: {
      intro: "Use it when the data is too dense to plot point by point but the detail still matters.",
      points: [
        "Data: one measure recorded every minute or hour for months or years",
        "IT: server metrics collected around the clock",
        "Energy: hourly consumption over several years",
        "Manufacturing: sensor readings from a machine",
        "Weather: hourly temperature records",
      ],
    },
  },
  "stacked-waterfall": {
    description:
      "A stacked waterfall follows money in and out, step by step, and splits each step into its parts. Here revenue rises from zero and spending brings it back down. Each block floats where the last one ended, and the grey column shows where the year finished.",
    bestFor: {
      intro: "Use it when a plain waterfall hides what makes up each step.",
      points: [
        "Data: money in and out for each step, split into parts",
        "Budgets: income by source against spending by area",
        "Finance: revenue to profit, with each cost broken down",
        "Projects: funding against costs by work stream",
        "Households: pay against bills by category",
      ],
    },
  },
};
