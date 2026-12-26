import { ROUTES } from "@/lib/routes";
import type { WebsiteEntry } from "@/lib/website/pages";

/**
 * The guides under /resources as pages, for `pages.ts` and for the tiles of the overview. The guides themselves are in
 * the `guides` folder. They are kept apart because the site's search loads this list in the browser, and has no use for
 * every guide's words. The addresses are those of the old fusioncharts.com, so links from elsewhere still work.
 */
export type GuideGroup = "chart-primers" | "charting-best-practices" | "dashboard-primers" | "whitepapers";

export interface GuideEntry extends WebsiteEntry {
  group: GuideGroup;
}

const guides =
  (group: GuideGroup, ...always: string[]) =>
  (slug: string, name: string, line: string, title: string, ...extras: string[]): GuideEntry => ({ group, path: `${ROUTES.resources}/${group}/${slug}`, name, line, title, extras: [...extras, ...always] });

const chart = guides("chart-primers", "Try the live demo.", "It opens with a live chart of real data.");
const practice = guides("charting-best-practices", "Short and free to read.", "Try it free for 14 days.");
const dashboard = guides("dashboard-primers", "Read the guide.", "See live dashboards with their code.");
const paper = guides("whitepapers", "Read what it covers, then ask for your copy.");

export const GUIDE_PAGES: readonly GuideEntry[] = [
  chart("area-chart", "Area chart guide", "Show the amount as well as the trend", "Area chart: when to use one, and how"),
  chart("box-and-whisker-chart", "Box and whisker plot guide", "See how a set of values is spread", "Box and whisker plot: how to read one"),
  chart("bubble-chart", "Bubble chart guide", "Compare items by three numbers", "Bubble chart: show three numbers at once"),
  chart("bullet-graph", "Bullet graph guide", "Set one number against its target", "Bullet graph: a number and its target"),
  chart("candlestick-chart", "Candlestick chart guide", "Read a price's highs and lows", "Candlestick chart: how to read a candle"),
  chart("chord-diagram", "Chord diagram guide", "See what groups send to each other", "Chord diagram: flows that go both ways"),
  chart("funnel-chart", "Funnel chart guide", "Find the step where people leave", "Funnel chart: see where people drop out"),
  chart("heat-map-chart", "Heat map guide", "Turn a table into a picture", "Heat map: see the pattern in a table"),
  chart("marimekko-chart", "Marimekko chart guide", "Show two breakdowns at once", "Marimekko chart: two breakdowns in one"),
  chart("multi-level-pie-chart", "Multi-level pie chart guide", "Break a total down, ring by ring", "Multi-level pie chart: parts of a part"),
  chart("pie-and-doughnut-charts", "Pie and doughnut chart guide", "Show the parts of a whole", "Pie and doughnut charts: when they work"),
  chart("radar-chart", "Radar chart guide", "Compare the profile of a few items", "Radar chart: compare many scores at once"),
  chart("sankey-diagram", "Sankey diagram guide", "Follow energy or money to its end", "Sankey diagram: see where it all goes"),
  chart("spark-charts", "Spark chart guide", "Put a trend beside a number", "Spark charts: a trend the size of a word"),
  chart("sunburst-chart", "Sunburst chart guide", "Show every level of a hierarchy", "Sunburst chart: a hierarchy in rings"),
  chart("treemap-chart", "Tree map guide", "Fit a large hierarchy in a small space", "Tree map: large data in a small space"),
  chart("waterfall-chart", "Waterfall chart guide", "Explain how a total changed", "Waterfall chart: explain what changed"),
  chart("zoom-charts", "Zoom chart guide", "Keep thousands of points readable", "Zoom charts: from the trend to one point"),

  practice("selecting-the-right-chart-type-for-your-data", "Choose the right chart", "Start from the question you want to answer", "Choose the right chart type for your data"),
  practice("5-tips-for-writing-chart-captions", "Write a good caption", "Say what the chart shows in one line", "How to write a chart caption: five tips"),
  practice("6-usability-tips-for-charts", "Six tips for clear charts", "Small changes that most charts need", "Six tips to make charts easier to read"),
  practice("advanced-chart-usability-tips", "Three finer touches", "Finish a chart that is already clear", "Chart tips: rounding, forecasts and dates"),
  practice("drill-down-interface", "Design a drill-down", "Let people go deeper without getting lost", "How to design a drill-down chart people use"),
  practice("how-to-report-poor-performance", "How charts hide bad news", "Seven tricks to spot, and to avoid", "Misleading charts: seven tricks to spot"),
  practice("choosing-a-charting-library", "Choose a charting library", "Five questions to ask first", "How to choose a JavaScript chart library", "Compare the libraries side by side."),

  dashboard("conceptualizing-an-effective-business-dashboard", "Plan a business dashboard", "Three layers, from the overview to the detail", "How to plan a business dashboard in layers"),
  dashboard("ten-commandments-of-designing-information-dashboard", "Ten dashboard rules", "A short list to check before you ship", "Dashboard design: ten rules to follow"),
  dashboard("google-analytics-dashboard", "Build a responsive dashboard", "A layout for every screen, with the code", "Build a responsive dashboard with charts"),
  dashboard("collaboration-dashboard", "Add comments to a chart", "Keep questions beside the data", "Add comments to a chart in a dashboard"),
  dashboard("how-cleartrip-tracks-payment-failure-in-milliseconds", "Cleartrip's live dashboards", "How a travel site watched its payments", "Cleartrip: live dashboards for payments"),
  dashboard("server-density-dashboard", "Server Density's dashboards", "What the team learned from building them", "Server Density: lessons from a dashboard"),

  paper("principles-of-data-visualization", "Principles of data visualization", "Why we understand charts so quickly", "Principles of data visualization: paper"),
  paper("real-time-data-visualization-guide", "Real-time data visualization", "From the first reading to the moving chart", "Real-time data visualization: the guide"),
  paper("effective-decision-making-through-data-visualization", "Decisions with data", "How six companies use visualization", "Data visualization for better decisions"),
  paper("dashboards-as-competitive-advantage-for-isvs", "Dashboards in your product", "What software companies gain from them", "Dashboards for software companies: paper"),
  paper("design-as-differentiator-for-software-products", "Designed to succeed", "Six products that won people over", "Product design: six software examples"),
  paper("emerging-dashboard-design-trends", "Dashboard design trends", "Ten ways dashboards have changed", "Dashboard design trends: a white paper"),
];
