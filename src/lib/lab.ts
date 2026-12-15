export interface LabItem {
  slug: string;
  title: string;
  kicker: "Financial" | "Creative" | "Industry";
  tagline: string;
  summary: string;
  built: string[];
}

export const LAB_NAME = "Advanced";

export function matchesLab(item: LabItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [item.title, item.tagline, item.kicker, item.summary].some((field) => field.toLowerCase().includes(q));
}

export const LAB: LabItem[] = [
  {
    slug: "trading-desk",
    title: "Trading Desk",
    kicker: "Financial",
    tagline: "A professional stock workstation",
    summary: "Every indicator shares one FusionTime axis with the price, and the risk panel updates as you switch markets.",
    built: [
      "FusionTime candlesticks with a linked volume pane",
      "Moving averages and Bollinger Bands computed in the browser",
      "Earnings and dividend markers pinned to the time axis",
      "Navigator and range selector out of the box",
    ],
  },
  {
    slug: "retirement-odds",
    title: "Retirement Odds",
    kicker: "Financial",
    tagline: "Monte Carlo planning for long-term savings",
    summary: "Each slider move runs a thousand market simulations in your browser and redraws the plan instantly.",
    built: [
      "Percentile fan drawn with stacked areas",
      "Angular gauge for the chance of success",
      "Histogram of every simulated outcome",
      "In-place updates through the chart API",
    ],
  },
  {
    slug: "ops-center",
    title: "Live Ops Center",
    kicker: "Creative",
    tagline: "A live control room for a cloud platform",
    summary: "One simulation drives the whole wall. Trigger an incident and watch it spread from widget to widget.",
    built: [
      "Real-time charts fed through feedData",
      "Gauges that share the same heartbeat",
      "Status bulbs for every region",
      "Incident mode that changes the model, not the charts",
    ],
  },
  {
    slug: "revenue-drilldown",
    title: "Revenue Drill-down",
    kicker: "Financial",
    tagline: "A revenue workspace where every click filters",
    summary: "A revenue workspace for a fictional company. Every filter and click recomputes the page.",
    built: [
      "Click any chart to filter the workspace",
      "LinkedCharts drill-down that filters the workspace",
      "Revenue against budget and forecast",
      "P&L table with inline variance",
    ],
  },
  {
    slug: "election-night",
    title: "Election Night",
    kicker: "Creative",
    tagline: "Live results as the map fills in",
    summary: "A fictional election plays out live. States get called one by one while the race to a majority climbs beside the map.",
    built: [
      "USA map recoloured on every call",
      "Stacked bar racing to the majority line",
      "Live ticker of the latest calls",
      "Replay controls driving one shared timeline",
    ],
  },
  {
    slug: "match-day",
    title: "Match Day",
    kicker: "Creative",
    tagline: "Players and tactics in a replayed match",
    summary: "A simulated match replayed minute by minute. Follow any player and switch the game plan to watch the shape change.",
    built: [
      "Passing networks drawn with dragnode",
      "Heatmaps on pitches drawn with annotations",
      "Player spotlight with rating line and radar",
      "Tactics toggle that re-runs the simulation",
    ],
  },
  {
    slug: "rank-race",
    title: "Rank Race",
    kicker: "Creative",
    tagline: "Two decades of the smartphone market in motion",
    summary: "Fictional phone makers rise, fall and merge as the lead changes hands year after year.",
    built: [
      "Bar chart race pushed frame by frame with setChartData",
      "Treemap of the current year's market share",
      "Share history with event markers on a line chart",
      "Key moments that jump the timeline",
    ],
  },
  {
    slug: "chart-art",
    title: "Chart Art",
    kicker: "Creative",
    tagline: "Generative art drawn with a chart",
    summary: "Rose curves and spirographs plotted point by point. Move the sliders and the artwork redraws itself.",
    built: [
      "Thousands of points on a single scatter chart",
      "Rose and spirograph equations computed live",
      "Palettes applied through dataset colours",
      "Export the artwork as an image from the chart menu",
    ],
  },
  {
    slug: "nuclear-plant",
    title: "Reactor Control Room",
    kicker: "Industry",
    tagline: "Monitoring a nuclear power unit",
    summary: "A simulated nuclear unit laid out the way control-room standards ask for: calm when normal, impossible to miss when not.",
    built: [
      "High-performance HMI layout with greyscale normal states",
      "Gauges and trends for the reactor, primary loop and turbine",
      "Alarm list prioritised by severity",
      "Scenario controls that drive the whole plant model",
    ],
  },
  {
    slug: "warehouse-flow",
    title: "Warehouse Flow Control",
    kicker: "Industry",
    tagline: "Goods moving through a distribution centre",
    summary: "A distribution centre in motion. Goods flow from inbound docks through storage to outbound waves, with bottlenecks surfacing as they form.",
    built: [
      "Sankey of goods moving through the building",
      "Live throughput and dock utilisation",
      "Zone heat map of pick activity",
      "Wave progress against cut-off times",
    ],
  },
  {
    slug: "offshore-platform",
    title: "Offshore Production",
    kicker: "Industry",
    tagline: "Production monitoring for an offshore platform",
    summary: "A simulated offshore platform with its wells, separators and export systems, tracked against the daily production target.",
    built: [
      "Well status board with live rates",
      "Production trends against target",
      "Separator and export pressure gauges",
      "Metocean conditions that limit operations",
    ],
  },
  {
    slug: "hedge-fund",
    title: "Hedge Fund Monitor",
    kicker: "Financial",
    tagline: "Performance and risk for a multi-strategy fund",
    summary: "A multi-strategy fund on one screen. Performance, risk and exposure read together, so the story behind the numbers is visible.",
    built: [
      "NAV and benchmark on one time axis",
      "Exposure and attribution views",
      "Drawdown and risk limits with clear thresholds",
      "Strategy breakdown that drills into positions",
    ],
  },
];

export function getLab(slug: string): LabItem | undefined {
  return LAB.find((l) => l.slug === slug);
}
