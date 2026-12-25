import type { ChartMeta } from "@/lib/catalog/types";

/**
 * The heading over a demo's description, as a question about its chart: "What is a Pareto Chart?", "What are Negative
 * Columns?". Most names follow the rules below. The ones that don't are written out here, each with its verb.
 */
const WRITTEN: Record<string, string> = {
  // More than one of something.
  "negative-columns": "are Negative Columns",
  "data-labels": "are Data Labels",
  "rotated-labels": "are Rotated Labels",
  "patterned-columns": "are Patterned Columns",
  "curved-columns": "are Curved Columns",
  "trend-zones": "are Trend Zones",
  "world-map-projections": "are World Map Projections",
  "bollinger-bands": "are Bollinger Bands",
  "keltner-channels": "are Keltner Channels",
  "price-channels": "are Price Channels",
  "impulse-candles": "are Impulse Candles",
  "pivot-points": "are Pivot Points",
  "candlestick-patterns": "are Candlestick Patterns",
  "stock-events-and-levels": "are Stock Events and Levels",
  "valuation-bands": "are Valuation Bands",
  "new-highs-and-lows": "are New Highs and Lows",

  // Measures and methods, which take no article.
  rsi: "is RSI",
  macd: "is MACD",
  supertrend: "is Supertrend",
  "zig-zag": "is Zig Zag",
  "anchored-vwap": "is Anchored VWAP",
  "average-true-range": "is Average True Range",
  "on-balance-volume": "is On-Balance Volume",
  "chaikin-money-flow": "is Chaikin Money Flow",
  "adx-trend-strength": "is ADX Trend Strength",
  "fibonacci-retracement": "is Fibonacci Retracement",
  "rolling-correlation": "is Rolling Correlation",
  "weekly-data-grouping": "is Weekly Data Grouping",
  "cumulative-profit-and-loss": "is Cumulative Profit and Loss",
  "percent-above-moving-average": "is Percent Above Moving Average",

  // The one thing of its name.
  "ichimoku-cloud": "is the Ichimoku Cloud",
  "awesome-oscillator": "is the Awesome Oscillator",
  "stochastic-oscillator": "is the Stochastic Oscillator",
  "mcclellan-oscillator": "is the McClellan Oscillator",

  // Names that need a word more than "Chart", or in another place.
  pyramid: "is a Pyramid Chart",
  clock: "is a Clock Gauge",
  compass: "is a Compass Gauge",
  thermometer: "is a Thermometer Gauge",
  "realtime-thermometer": "is a Real-time Thermometer Gauge",
  "realtime-bulb": "is a Real-time Bulb Gauge",
  "realtime-cylinder": "is a Real-time Cylinder Gauge",
  "horizontal-led": "is a Horizontal LED Gauge",
  "vertical-led": "is a Vertical LED Gauge",
  "box-plot": "is a Box and Whisker Plot",
  "connected-scatter": "is a Connected Scatter Plot",
  "polar-scatter": "is a Polar Scatter Plot",
  "vertical-sankey": "is a Vertical Sankey Diagram",
  "half-a-million-points": "is a Chart with Half a Million Points",

  // One name with another inside it.
  "column-with-target-line": "is a Column Chart with a Target Line",
  "line-with-legend-highlight": "is a Line Chart with a Legend Highlight",
  "line-with-missing-data": "is a Line Chart with Missing Data",
  "scatter-with-regression-line": "is a Scatter Plot with a Regression Line",
  "scatter-with-polynomial-trend": "is a Scatter Plot with a Polynomial Trend",
  "scatter-with-labels": "is a Scatter Plot with Labels",
  "histogram-with-normal-curve": "is a Histogram with a Normal Curve",
  "box-plot-with-mean-and-outliers": "is a Box Plot with Mean and Outliers",
  "time-series-with-events": "is a Time Series Chart with Events",
  "stock-chart-with-volume": "is a Stock Chart with Volume",
  "candlestick-with-moving-average": "is a Candlestick Chart with a Moving Average",
  "intraday-with-vwap": "is an Intraday Chart with VWAP",
  "gantt-with-dependencies": "is a Gantt Chart with Dependencies",
  "gantt-with-progress": "is a Gantt Chart with Progress",
  "gantt-with-non-working-days": "is a Gantt Chart with Non-working Days",
  "gantt-with-baseline": "is a Gantt Chart with a Baseline",
  "gantt-with-task-table": "is a Gantt Chart with a Task Table",
  "gantt-with-critical-path": "is a Gantt Chart with a Critical Path",
  "gantt-with-work-breakdown": "is a Gantt Chart with a Work Breakdown",
  "gantt-with-summary-tasks": "is a Gantt Chart with Summary Tasks",
  "globe-with-flight-arcs": "is a Globe with Flight Arcs",
  "globe-with-bubbles": "is a Globe with Bubbles",
  "globe-with-3d-columns": "is a Globe with 3D Columns",
};

/** Names that already say what kind of thing they are. Any other name gets "Chart" after it. */
const COMPLETE =
  /(?:chart|plot|map|diagram|graph|gauge|globe|matrix|histogram|dashboard|pictogram|cloud|rose|tree|timeline|spark line|spark column|population pyramid|chart race|chart grid|curve|index|ribbon|crossover|channel|profile|order book|pitchfork|squeeze|strength ratio|advance-decline line|timeframe view)$/i;

const DUAL_AXIS = ", Dual Axis";

/** The question a demo's description answers, as the heading over it. */
export function chartQuestion({ slug, title }: Pick<ChartMeta, "slug" | "title">): string {
  if (WRITTEN[slug]) return `What ${WRITTEN[slug]}?`;
  const name = title.endsWith(DUAL_AXIS) ? `Dual-axis ${title.slice(0, -DUAL_AXIS.length)}` : title;
  const article = /^[AEIO]/.test(name) ? "an" : "a";
  return `What is ${article} ${COMPLETE.test(name) ? name : `${name} Chart`}?`;
}
