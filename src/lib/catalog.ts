/**
 * The catalog is the single source of truth for the demo site: every route,
 * gallery tile, sidebar entry, breadcrumb, prev/next link and SEO block derives
 * from here.
 *
 * `status: "live"` charts have a real interactive page. `"soon"` entries render
 * in the nav as disabled (honestly labelled, not faked). `"na"` entries are
 * Highcharts-only product areas FusionCharts doesn't ship — kept as reference.
 */

export type Pack =
  | "charts"
  | "powercharts"
  | "widgets"
  | "treemap"
  | "zoomline"
  | "gantt"
  | "timeseries"
  | "maps"
  | "map-world"
  | "map-usa";

export type Shape =
  | "single"
  | "multi"
  | "stacked"
  | "combo"
  | "xy"
  | "bubble"
  | "matrix"
  | "flow"
  | "hierarchy"
  | "gauge";

export type ChartStatus = "live" | "soon" | "na";

export interface ChartMeta {
  slug: string;
  title: string;
  /** FusionCharts render alias, e.g. "column2d". */
  type: string;
  packs: Pack[];
  shape?: Shape;
  /** Distinguishes demos that share a `type` (e.g. several world-map variants). */
  variant?: string;
  /** One-line summary for sidebar + tile. */
  blurb: string;
  /** Keyword-rich paragraph(s) for the detail page and SEO. */
  description: string;
  /** Short keyword chips for search + tiles. */
  tags: string[];
  /** Typical, concrete applications. */
  useCases: string[];
  status: ChartStatus;
  /** Override for the chart-attributes doc URL; defaults to `type`. */
  apiAlias?: string;
}

export interface ChartGroup {
  id: string;
  label: string;
  items: ChartMeta[];
}

const live = (m: Omit<ChartMeta, "status">): ChartMeta => ({ status: "live", ...m });

export const GROUPS: ChartGroup[] = [
  {
    id: "column-bar",
    label: "Column & Bar",
    items: [
      live({
        slug: "column-chart",
        title: "Column Chart",
        type: "column2d",
        packs: ["charts"],
        shape: "single",
        blurb: "Compare values across categories with vertical bars.",
        description:
          "The column chart — a vertical bar chart — is the workhorse of categorical comparison: each bar's height encodes a single measure across discrete categories, so differences read instantly. It scales comfortably from a handful of bars to a few dozen and is the safest default whenever you need to compare “how much” across named groups.",
        tags: ["comparison", "categorical", "vertical bars", "ranking", "KPI"],
        useCases: [
          "Revenue by acquisition channel",
          "Units sold by product",
          "Headcount by department",
          "Survey scores by question",
          "Page views by source",
        ],
      }),
      live({
        slug: "bar-chart",
        title: "Bar Chart",
        type: "bar2d",
        packs: ["charts"],
        shape: "single",
        blurb: "Horizontal bars, ideal for long labels and rankings.",
        description:
          "A bar chart turns columns on their side. Horizontal bars give long category names room to breathe and make ranked, top-to-bottom lists effortless to scan — leaderboards, survey breakdowns and “top N” tables. Reach for it whenever your labels are wordy or the ranking itself is the story.",
        tags: ["horizontal bars", "ranking", "leaderboard", "comparison", "categorical"],
        useCases: [
          "Top products by revenue",
          "Country-level rankings",
          "Survey response breakdown",
          "Feature-request votes",
          "Longest-running tasks",
        ],
      }),
      live({
        slug: "multi-series-column",
        title: "Multi-series Column",
        type: "mscolumn2d",
        packs: ["charts"],
        shape: "multi",
        blurb: "Grouped columns compare several series side by side.",
        description:
          "Grouped (multi-series) columns place several series next to each other inside every category, so you can compare both within a category and across them. It's the standard view for period-over-period or segment-by-segment breakdowns where each series deserves equal, un-stacked attention.",
        tags: ["grouped columns", "multi-series", "comparison", "period-over-period"],
        useCases: [
          "Revenue by region per quarter",
          "Plan tier by month",
          "This year vs last year",
          "Spend by channel per campaign",
          "Scores by team per sprint",
        ],
      }),
      live({
        slug: "multi-series-bar",
        title: "Multi-series Bar",
        type: "msbar2d",
        packs: ["charts"],
        shape: "multi",
        blurb: "Grouped horizontal bars for multi-series ranking.",
        description:
          "The horizontal counterpart of grouped columns: multiple series compared within each category and laid out horizontally so dense or lengthy labels stay legible. Ideal when you need multi-series comparison but your categories read better stacked top-to-bottom.",
        tags: ["grouped bars", "multi-series", "ranking", "comparison"],
        useCases: [
          "Segment performance by region",
          "Product mix by quarter",
          "A/B cohort comparison",
          "Budget vs actual by team",
          "Ratings by attribute",
        ],
      }),
      live({
        slug: "stacked-column",
        title: "Stacked Column",
        type: "stackedcolumn2d",
        packs: ["charts"],
        shape: "stacked",
        blurb: "Show part-to-whole and category totals together.",
        description:
          "Stacked columns sum their series into a single bar, so you read the category total and each series' contribution at the same time. Best when the whole matters as much as the split — revenue mix, cost structure or channel contribution where totals and composition both tell the story.",
        tags: ["stacked", "part-to-whole", "composition", "totals", "cumulative"],
        useCases: [
          "Revenue mix by quarter",
          "Cost breakdown by month",
          "Channel contribution to total",
          "Ticket volume by priority",
          "Inventory by warehouse",
        ],
      }),
      live({
        slug: "stacked-bar",
        title: "Stacked Bar",
        type: "stackedbar2d",
        packs: ["charts"],
        shape: "stacked",
        blurb: "Horizontal part-to-whole comparison.",
        description:
          "Stacked bars combine ranking with composition: each horizontal bar shows a category total broken into its contributing series. The horizontal layout suits funnels, budget splits and any part-to-whole comparison with wordy category labels.",
        tags: ["stacked", "horizontal", "part-to-whole", "composition"],
        useCases: [
          "Budget allocation by team",
          "Funnel-stage composition",
          "Feature usage by plan",
          "Survey sentiment breakdown",
          "Time spent by activity",
        ],
      }),
      live({
        slug: "column-3d",
        title: "3D Column",
        type: "column3d",
        packs: ["charts"],
        shape: "single",
        blurb: "Columns with depth for presentations.",
        description:
          "A 3D column chart adds depth to the classic vertical bars — the same categorical comparison with a presentation-ready look. Best kept to a handful of categories where the extra dimension reads as polish, not clutter.",
        tags: ["3D", "column", "comparison", "presentation"],
        useCases: ["Revenue by channel", "Quarterly headline numbers", "Survey results", "Boardroom decks", "Category totals"],
      }),
      live({
        slug: "pareto",
        title: "Pareto Chart",
        type: "pareto2d",
        packs: ["powercharts"],
        shape: "single",
        blurb: "Bars plus a cumulative-% line (80/20).",
        description:
          "A Pareto chart pairs descending bars with a cumulative-percentage line, making the 80/20 rule visible: the few categories that drive most of the total. The go-to view for root-cause and prioritisation work.",
        tags: ["pareto", "80/20", "cumulative", "prioritisation", "quality"],
        useCases: ["Defect causes", "Support-ticket drivers", "Revenue concentration", "Churn reasons", "Cost drivers"],
      }),
    ],
  },
  {
    id: "line-area",
    label: "Line & Area",
    items: [
      live({
        slug: "line-chart",
        title: "Line Chart",
        type: "msline",
        packs: ["charts"],
        shape: "multi",
        blurb: "Compare several trends on one shared axis.",
        description:
          "The line chart is the default for trends over a continuous axis: ordered points joined into a line so the eye follows direction, slope and inflection. Overlaying several series makes it easy to compare how each one moves, where they cross and where they diverge.",
        tags: ["trend", "multi-series", "time series", "comparison", "over time"],
        useCases: [
          "Revenue trend by region",
          "Daily active users by plan",
          "Response time by service",
          "Cohort comparison",
          "Price movement by asset",
        ],
      }),
      live({
        slug: "area-chart",
        title: "Area Chart",
        type: "msarea",
        packs: ["charts"],
        shape: "multi",
        blurb: "Several translucent areas showing volume and trend.",
        description:
          "An area chart fills the region beneath each line, emphasising magnitude and accumulated volume alongside the trend. With several translucent series layered together you can compare both the shape and the relative size of each contributor at a glance.",
        tags: ["trend", "volume", "multi-series", "filled", "comparison"],
        useCases: [
          "Traffic volume by source",
          "Storage growth by tier",
          "Revenue by segment",
          "Usage by platform",
          "Energy by region",
        ],
      }),
      live({
        slug: "multi-series-line",
        title: "Multi-series Line",
        type: "msline",
        packs: ["charts"],
        shape: "multi",
        blurb: "Several trends on one shared axis.",
        description:
          "Multi-series lines overlay several trends on one shared scale, making it easy to compare their shape, crossover points and divergence over time. The go-to chart for comparing cohorts, regions or competing metrics as they evolve.",
        tags: ["multi-series", "trends", "comparison", "time series", "cohorts"],
        useCases: [
          "Revenue trend by region",
          "Cohort retention curves",
          "Metric A vs metric B",
          "Traffic by device type",
          "Conversion by channel over time",
        ],
      }),
      live({
        slug: "combination-chart",
        title: "Combination Chart",
        type: "mscombi2d",
        packs: ["charts"],
        shape: "combo",
        blurb: "Columns and a line in one plot.",
        description:
          "A combination chart mixes geometries in one plot — here columns for actuals against a line for target — so two related stories share a single frame. Use it to pair a measured quantity with a goal, forecast or benchmark without forcing the reader to compare two separate charts.",
        tags: ["combination", "columns + line", "actual vs target", "dual geometry"],
        useCases: [
          "Actual revenue vs target",
          "Sales vs forecast",
          "Volume vs goal line",
          "Bookings vs quota",
          "Output vs capacity",
        ],
      }),
      live({
        slug: "spline",
        title: "Spline Chart",
        type: "msspline",
        packs: ["charts"],
        shape: "multi",
        blurb: "Smoothly curved multi-series lines.",
        description:
          "A spline chart joins points with smooth curves instead of straight segments, which reads well for continuous, organic data like temperatures or rates. Several series overlay cleanly for comparison.",
        tags: ["spline", "smooth", "trend", "multi-series"],
        useCases: ["Temperature curves", "Conversion-rate trend", "Latency percentiles", "Sensor smoothing", "Forecast vs actual"],
      }),
      live({
        slug: "spline-area",
        title: "Spline Area",
        type: "mssplinearea",
        packs: ["charts"],
        shape: "multi",
        blurb: "Smooth curves with filled volume.",
        description:
          "Spline area combines smooth curves with a translucent fill, conveying both the gentle shape of a trend and the magnitude beneath it. Layer a few series to compare contributions over time.",
        tags: ["spline", "area", "smooth", "volume"],
        useCases: ["Traffic by source", "Revenue by segment", "Capacity over time", "Engagement volume", "Cumulative growth"],
      }),
      live({
        slug: "stacked-area",
        title: "Stacked Area",
        type: "stackedarea2d",
        packs: ["charts"],
        shape: "multi",
        blurb: "Part-to-whole volume over time.",
        description:
          "A stacked area chart sums its series into a single filled band, so you read the total and each layer's contribution as they evolve. Best when the cumulative total matters as much as the mix.",
        tags: ["stacked", "area", "part-to-whole", "cumulative"],
        useCases: ["Revenue mix over time", "Traffic composition", "Usage by feature", "Cost build-up", "Headcount by team"],
      }),
      live({
        slug: "stepped-line",
        title: "Stepped Line",
        type: "msstepline",
        packs: ["charts"],
        shape: "multi",
        blurb: "Values that hold, then jump.",
        description:
          "A stepped line holds each value until the next change, drawing right-angled steps rather than slopes. Ideal for quantities that stay constant between discrete events — pricing tiers, inventory levels or rate changes.",
        tags: ["step", "discrete", "levels", "trend"],
        useCases: ["Price-tier changes", "Inventory levels", "Rate adjustments", "Plan limits over time", "Staffing levels"],
      }),
    ],
  },
  {
    id: "pie-donut",
    label: "Pie & Donut",
    items: [
      live({
        slug: "pie-chart",
        title: "Pie Chart",
        type: "pie2d",
        packs: ["charts"],
        shape: "single",
        blurb: "Share of a whole across a few slices.",
        description:
          "A pie chart shows composition: each slice is a share of the whole, so rough proportions read at a glance. It works best with a small number of categories where the relative split — not precise value comparison — is the point.",
        tags: ["share", "proportion", "part-to-whole", "percentage", "composition"],
        useCases: [
          "Market share",
          "Traffic by source",
          "Budget split",
          "Revenue by segment",
          "Device / browser share",
        ],
      }),
      live({
        slug: "donut-chart",
        title: "Donut Chart",
        type: "doughnut2d",
        packs: ["charts"],
        shape: "single",
        blurb: "A pie with a center for a headline figure.",
        description:
          "The donut chart frees its centre for a headline total or KPI while the ring carries composition. A clean dashboard choice when one number should lead and the breakdown supports it — total revenue in the middle, the mix around the edge.",
        tags: ["donut", "share", "proportion", "KPI", "composition"],
        useCases: [
          "KPI with breakdown",
          "Plan distribution",
          "Status / health mix",
          "Spend by category",
          "Storage used vs free",
        ],
      }),
      live({
        slug: "pie-3d",
        title: "3D Pie",
        type: "pie3d",
        packs: ["charts"],
        shape: "single",
        blurb: "A pie with depth for a few slices.",
        description:
          "A 3D pie adds depth to the classic share-of-whole view. Reserve it for a small number of slices and dashboards where the extra dimension reads as polish.",
        tags: ["3D", "pie", "share", "composition"],
        useCases: ["Market share", "Traffic sources", "Budget split", "Revenue by segment", "Device share"],
      }),
      live({
        slug: "funnel",
        title: "Funnel Chart",
        type: "funnel",
        packs: ["widgets"],
        shape: "single",
        blurb: "Stage-by-stage drop-off.",
        description:
          "A funnel chart shows how a quantity narrows across sequential stages, making conversion and drop-off between steps obvious. The standard view for acquisition, sales and onboarding flows.",
        tags: ["funnel", "conversion", "stages", "drop-off"],
        useCases: ["Sales pipeline", "Signup funnel", "Checkout flow", "Hiring pipeline", "Onboarding steps"],
      }),
      live({
        slug: "pyramid",
        title: "Pyramid Chart",
        type: "pyramid",
        packs: ["widgets"],
        shape: "single",
        blurb: "Tiered proportions as a pyramid.",
        description:
          "A pyramid chart stacks proportional bands into a triangle, reading well for hierarchies and tiered populations where the base is largest. A compact alternative to a funnel.",
        tags: ["pyramid", "hierarchy", "proportion", "tiers"],
        useCases: ["Audience tiers", "Market segments", "Customer tiers", "Population bands", "Maturity levels"],
      }),
    ],
  },
  {
    id: "xy",
    label: "XY & Distribution",
    items: [
      live({
        slug: "scatter-plot",
        title: "Scatter Plot",
        type: "scatter",
        packs: ["charts"],
        shape: "xy",
        blurb: "Relationship between two measures.",
        description:
          "A scatter plot maps two measures to the x and y axes, revealing correlation, clusters and outliers that aggregates hide. It's the first chart to reach for when you're asking whether two variables move together — and where the exceptions are.",
        tags: ["correlation", "distribution", "x-y", "relationship", "outliers"],
        useCases: [
          "Ad spend vs conversion",
          "Price vs demand",
          "Latency vs payload size",
          "Effort vs impact",
          "Height vs weight",
        ],
      }),
      live({
        slug: "bubble-chart",
        title: "Bubble Chart",
        type: "bubble",
        packs: ["charts"],
        shape: "bubble",
        blurb: "Three dimensions: x, y and size.",
        description:
          "A bubble chart extends the scatter plot with a third measure encoded as marker size, so each point carries x, y and magnitude at once. Perfect for portfolio-style views where you weigh two trade-offs against a volume — spend vs ROI sized by reach, risk vs return sized by position.",
        tags: ["three-dimensional", "x-y-size", "portfolio", "relationship"],
        useCases: [
          "Spend vs ROI by reach",
          "Risk vs return by holding",
          "Effort vs impact by count",
          "Price vs rating by sales",
          "GDP vs life-expectancy by population",
        ],
      }),
      live({
        slug: "box-plot",
        title: "Box & Whisker",
        type: "boxandwhisker2d",
        packs: ["powercharts"],
        shape: "multi",
        blurb: "Distribution: median, quartiles, range.",
        description:
          "A box-and-whisker plot summarises a distribution — median, interquartile range and extremes — so you can compare spread and skew across groups, not just averages. Essential for understanding variability.",
        tags: ["distribution", "quartiles", "median", "spread", "statistics"],
        useCases: ["Deal-size spread", "Response-time distribution", "Scores by class", "Salary bands", "Sensor variability"],
      }),
    ],
  },
  {
    id: "relationship",
    label: "Relationship & Hierarchy",
    items: [
      live({
        slug: "heat-map",
        title: "Heat Map",
        type: "heatmap",
        packs: ["powercharts"],
        shape: "matrix",
        blurb: "Density across a two-dimensional grid.",
        description:
          "A heat map encodes a value as colour across a grid of two categories, surfacing patterns — peaks, gaps and rhythms — that a table of numbers would bury. Ideal for dense matrices like activity-by-time, cohort grids and correlation tables.",
        tags: ["matrix", "density", "two-dimensional", "color scale", "patterns"],
        useCases: [
          "Activity by day and hour",
          "Cohort retention grid",
          "Correlation matrix",
          "Sales by region and month",
          "Server load by host and time",
        ],
      }),
      live({
        slug: "sankey-diagram",
        title: "Sankey Diagram",
        type: "sankey",
        packs: ["powercharts"],
        shape: "flow",
        blurb: "Flow and proportion between stages.",
        description:
          "A Sankey diagram draws flows as proportionally weighted links between nodes, so it's easy to see where volume concentrates and where it leaks across a multi-stage process. The clearest way to visualise movement, conversion and distribution through a system.",
        tags: ["flow", "proportion", "nodes & links", "funnel", "movement"],
        useCases: [
          "Acquisition / conversion funnel",
          "Budget allocation flow",
          "Energy or material flow",
          "User-journey paths",
          "Traffic source to outcome",
        ],
      }),
      live({
        slug: "tree-map",
        title: "Tree Map",
        type: "treemap",
        packs: ["treemap"],
        shape: "hierarchy",
        blurb: "Nested rectangles sized by value.",
        description:
          "A tree map nests rectangles sized by value, packing a hierarchy into a fixed space. It trades pinpoint precision for density, making it excellent for spotting the big contributors among many small ones — revenue by product and plan, disk usage, portfolio weighting.",
        tags: ["hierarchy", "nested", "proportion", "space-filling", "drill-down"],
        useCases: [
          "Revenue by product and plan",
          "Disk / file-system usage",
          "Portfolio weighting",
          "Budget by department and line",
          "Sales by category and SKU",
        ],
      }),
      live({
        slug: "radar",
        title: "Radar Chart",
        type: "radar",
        packs: ["powercharts"],
        shape: "multi",
        blurb: "Compare profiles across many axes.",
        description:
          "A radar (spider) chart plots several variables on axes radiating from a centre, so each series forms a shape you can compare at a glance. Useful for multi-attribute profiles and scorecards.",
        tags: ["radar", "spider", "multi-axis", "profile", "scorecard"],
        useCases: ["Product comparison", "Skill assessment", "Feature coverage", "Team scorecards", "Vendor evaluation"],
      }),
      live({
        slug: "marimekko",
        title: "Marimekko",
        type: "marimekko",
        packs: ["powercharts"],
        shape: "multi",
        blurb: "Two-dimensional part-to-whole.",
        description:
          "A Marimekko chart encodes two dimensions at once: column width shows one share and segment height another, so market structure and segment mix read together in a single frame.",
        tags: ["marimekko", "mekko", "two-dimensional", "market share"],
        useCases: ["Market by segment", "Revenue by region and product", "Spend share", "Portfolio mix", "Category structure"],
      }),
    ],
  },
  {
    id: "kpi",
    label: "Gauges & KPI",
    items: [
      live({
        slug: "angular-gauge",
        title: "Angular Gauge",
        type: "angulargauge",
        packs: ["widgets"],
        shape: "gauge",
        blurb: "A single value against a target range.",
        description:
          "An angular gauge places a single value on a dial split into coloured bands, reading like a speedometer. Purpose-built for one KPI measured against thresholds — at a glance you see not just the number but whether it's in the green, amber or red.",
        tags: ["gauge", "KPI", "single value", "threshold", "dial"],
        useCases: [
          "SLA attainment",
          "NPS score",
          "Capacity / utilisation",
          "Goal completion %",
          "Health / risk score",
        ],
      }),
      live({
        slug: "linear-gauge",
        title: "Linear Gauge",
        type: "hlineargauge",
        packs: ["widgets"],
        shape: "gauge",
        blurb: "A KPI on a horizontal banded track.",
        description:
          "A linear gauge places a single value on a horizontal track split into coloured bands, reading like a progress meter. A compact KPI tile for dashboards where vertical space is tight.",
        tags: ["gauge", "KPI", "linear", "threshold"],
        useCases: ["SLA attainment", "Quota progress", "Capacity used", "Health score", "Goal completion"],
      }),
      live({
        slug: "thermometer",
        title: "Thermometer",
        type: "thermometer",
        packs: ["widgets"],
        shape: "gauge",
        blurb: "A single value as a fill level.",
        description:
          "A thermometer widget shows one value as a vertical fill against a range — instantly readable for utilisation, attainment or any 0-to-target metric.",
        tags: ["thermometer", "KPI", "fill", "single value"],
        useCases: ["Capacity used", "Fundraising progress", "Goal attainment", "Utilisation", "Health index"],
      }),
    ],
  },
  {
    id: "maps",
    label: "Maps",
    items: [
      live({
        slug: "world-choropleth",
        title: "World Choropleth",
        type: "maps/world",
        packs: ["maps", "map-world"],
        variant: "revenue",
        blurb: "Revenue shaded across world regions.",
        description:
          "A choropleth world map shades each region by a measure, turning a geographic distribution into an instant read. This demo uses a smooth gradient from low to high revenue across the six continents.",
        tags: ["map", "choropleth", "geo", "regions", "gradient"],
        useCases: ["Revenue by region", "Adoption by continent", "Traffic by geography", "Coverage map", "Risk by region"],
      }),
      live({
        slug: "world-region-heat",
        title: "World Region Heat",
        type: "maps/world",
        packs: ["maps", "map-world"],
        variant: "users",
        blurb: "Active users per continent, hot to cold.",
        description:
          "The same world geography mapped to a warm-to-cool scale, emphasising where activity concentrates. Hover any region for its exact figure; the legend doubles as a quick scale reference.",
        tags: ["map", "heat", "geo", "regions", "density"],
        useCases: ["Active users by region", "Demand heat", "Support load by geo", "Signups by continent", "Engagement map"],
      }),
      live({
        slug: "world-market-tiers",
        title: "World Market Tiers",
        type: "maps/world",
        packs: ["maps", "map-world"],
        variant: "bands",
        blurb: "Regions grouped into discrete market tiers.",
        description:
          "Instead of a continuous scale, this map sorts regions into labelled bands — Tier 1 to Tier 3 — so categorical status reads at a glance. Ideal for go-to-market coverage, rollout phases or service availability.",
        tags: ["map", "categorical", "geo", "tiers", "bands"],
        useCases: ["Go-to-market tiers", "Rollout phases", "Service availability", "Compliance zones", "Pricing regions"],
      }),
      live({
        slug: "usa-choropleth",
        title: "USA Choropleth",
        type: "maps/usa",
        packs: ["maps", "map-usa"],
        variant: "revenue",
        blurb: "Revenue shaded across US states.",
        description:
          "A state-level choropleth of the United States with a gradient scale — the standard way to show a metric distributed across all fifty states plus DC. Every state carries a hover tooltip with its value.",
        tags: ["map", "choropleth", "usa", "states", "gradient"],
        useCases: ["Sales by state", "Users by state", "Tax / pricing by state", "Shipping zones", "Election-style maps"],
      }),
      live({
        slug: "usa-state-heat",
        title: "USA State Heat",
        type: "maps/usa",
        packs: ["maps", "map-usa"],
        variant: "users",
        blurb: "Customer density across US states.",
        description:
          "The US states map on a warm-to-cool density scale, surfacing where customers concentrate. A clean base for territory planning, demand mapping or regional performance reviews.",
        tags: ["map", "heat", "usa", "states", "density"],
        useCases: ["Customer density", "Demand by state", "Territory planning", "Field coverage", "Regional KPIs"],
      }),
      live({
        slug: "usa-coverage-tiers",
        title: "USA Coverage Tiers",
        type: "maps/usa",
        packs: ["maps", "map-usa"],
        variant: "bands",
        blurb: "States grouped into discrete coverage tiers.",
        description:
          "A categorical view of the US map: states fall into labelled coverage bands rather than a gradient, making availability, support tiers or rollout status unmistakable.",
        tags: ["map", "categorical", "usa", "tiers", "coverage"],
        useCases: ["Service coverage", "Support tiers", "Rollout status", "Regulatory zones", "Plan availability"],
      }),
    ],
  },
  {
    id: "time-finance",
    label: "Time & Finance",
    items: [
      live({
        slug: "time-series",
        title: "Time Series",
        type: "timeseries",
        packs: ["timeseries"],
        shape: "single",
        blurb: "Date-indexed values with zoom and crosshair.",
        description:
          "FusionCharts TimeSeries handles large, date-indexed datasets natively — a binned line with a zoom/pan range selector, crosshair tooltip and smart date axis. Built for metrics that span weeks to years.",
        tags: ["time series", "trend", "zoom", "dates", "range"],
        useCases: ["Daily active users", "Revenue over time", "Sensor / IoT readings", "Web traffic", "Price history"],
      }),
      live({
        slug: "candlestick",
        title: "Candlestick",
        type: "candlestick",
        packs: ["powercharts"],
        blurb: "OHLC financial price action.",
        description:
          "A candlestick chart encodes open, high, low and close for each period as a single candle, the standard view for financial price action. Green and red bodies make up- and down-periods instantly legible.",
        tags: ["finance", "OHLC", "candlestick", "trading", "stock"],
        useCases: ["Stock price (OHLC)", "Crypto candles", "FX rates", "Commodity prices", "Backtesting views"],
      }),
      live({
        slug: "zoom-line",
        title: "Zoom Line",
        type: "zoomline",
        packs: ["zoomline"],
        shape: "multi",
        blurb: "Pan and zoom across a dense series.",
        description:
          "Zoom Line is built for high-density time data: drag to zoom into any window, pan along the axis and read precise values from the crosshair. Use it when a normal line chart would be too crowded to read.",
        tags: ["zoom", "pan", "dense", "trend", "interactive"],
        useCases: ["High-frequency metrics", "Log / event timelines", "Long histories", "Multi-series drill-in", "Performance traces"],
      }),
      live({
        slug: "waterfall",
        title: "Waterfall",
        type: "waterfall2d",
        packs: ["powercharts"],
        shape: "single",
        blurb: "Cumulative additive change to a total.",
        description:
          "A waterfall chart shows how an initial value is increased and decreased by a sequence of steps to reach a final total — the clearest way to explain a bridge: revenue to profit, or budget to spend.",
        tags: ["waterfall", "bridge", "cumulative", "variance", "finance"],
        useCases: ["Revenue → profit bridge", "Budget variance", "Cash-flow steps", "Headcount changes", "Inventory movement"],
      }),
    ],
  },
  {
    id: "project",
    label: "Project",
    items: [
      live({
        slug: "gantt",
        title: "Gantt Chart",
        type: "gantt",
        packs: ["gantt"],
        blurb: "Schedules, tasks and milestones on a timeline.",
        description:
          "A Gantt chart lays tasks along a time axis grouped by workstream, so durations, overlaps and milestones are obvious at a glance. The backbone of any project or roadmap view.",
        tags: ["gantt", "project", "timeline", "schedule", "roadmap"],
        useCases: ["Project plan", "Product roadmap", "Sprint schedule", "Release timeline", "Resource planning"],
      }),
    ],
  },
];

export const ALL: ChartMeta[] = GROUPS.flatMap((g) => g.items);
export const LIVE: ChartMeta[] = ALL.filter((c) => c.status === "live");

const BY_SLUG = new Map(ALL.map((c) => [c.slug, c]));

export const DEFAULT_SLUG = "column-chart";

export function getChart(slug: string): ChartMeta | undefined {
  return BY_SLUG.get(slug);
}

export function groupOf(slug: string): ChartGroup | undefined {
  return GROUPS.find((g) => g.items.some((c) => c.slug === slug));
}

/** Previous / next over the flattened LIVE order, for in-page navigation. */
export function neighbors(slug: string): { prev?: ChartMeta; next?: ChartMeta } {
  const i = LIVE.findIndex((c) => c.slug === slug);
  if (i === -1) return {};
  return { prev: LIVE[i - 1], next: LIVE[i + 1] };
}

/** Related live charts: same group first, then filled from the rest. */
export function related(slug: string, limit = 6): ChartMeta[] {
  const group = groupOf(slug);
  const same = (group?.items ?? []).filter((c) => c.status === "live" && c.slug !== slug);
  const rest = LIVE.filter((c) => c.slug !== slug && !same.includes(c));
  return [...same, ...rest].slice(0, limit);
}

/** Per-chart documentation (chart-attributes) page, opened from the chart frame. */
export function apiUrl(meta: ChartMeta): string {
  return `https://www.fusioncharts.com/dev/chart-attributes/${meta.apiAlias ?? meta.type}`;
}

/* ----------------------------------------------------------------- site nav */
// Real fusioncharts.com destinations (header + footer). Single source of truth.

const FC = "https://www.fusioncharts.com";

export interface NavLink {
  label: string;
  href: string;
}

export const NAV_PRODUCTS: NavLink[] = [
  { label: "Charts", href: `${FC}/charts/` },
  { label: "Time", href: `${FC}/time/` },
  { label: "Grid", href: `${FC}/grid/` },
  { label: "Maps", href: `${FC}/maps/` },
  { label: "Gantts", href: `${FC}/gantts/` },
];

export const NAV_DEVELOPERS: NavLink[] = [
  { label: "Get Started", href: "https://resources.fusioncharts.com/getting-started/" },
  { label: "Blog", href: `${FC}/blog/` },
  { label: "Documentation", href: `${FC}/dev/` },
  { label: "Integrations", href: `${FC}/integrations/` },
];

export const NAV_LINKS: NavLink[] = [
  { label: "FusionDev AI", href: `${FC}/askfusiondev-ai/` },
  { label: "POC", href: `${FC}/fusioncharts-poc/` },
  { label: "Support", href: `${FC}/contact-support/` },
];

export const DOCS_URL = `${FC}/dev/`;
export const PRICING_URL = "https://cart.fusioncharts.com/";
export const TRIAL_URL = "https://resources.fusioncharts.com/download-free-trial/";
export const CART_URL = "https://cart.fusioncharts.com/";
/** One-click deploy of this demo. Swap the repo URL for your fork. */
export const VERCEL_DEPLOY_URL =
  "https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ffusioncharts%2Ffusioncharts-demo-catalog";

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export const FOOTER_COLUMNS: FooterColumn[] = [
  { title: "Product", links: NAV_PRODUCTS },
  {
    title: "Developer",
    links: [
      { label: "Blog", href: `${FC}/blog/` },
      { label: "Documentation", href: `${FC}/dev/` },
      { label: "Integrations", href: `${FC}/integrations/` },
      { label: "Pricing", href: CART_URL },
      { label: "POC", href: `${FC}/fusioncharts-poc/` },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Contact Us", href: `${FC}/contact-sales/` },
      { label: "Careers", href: "https://www.ideracorp.com/careers" },
      { label: "Legal", href: "https://www.ideracorp.com/legal/fusioncharts" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Privacy Policy", href: "https://www.ideracorp.com/en/legal/privacypolicy" },
      { label: "Support and Upgrades", href: `${FC}/contact-support/` },
    ],
  },
];

export type SocialIconName = "x" | "linkedin" | "facebook" | "github" | "rss";

export const SOCIAL_LINKS: { label: string; href: string; icon: SocialIconName }[] = [
  { label: "X (Twitter)", href: "https://x.com/fusioncharts", icon: "x" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/fusioncharts/", icon: "linkedin" },
  { label: "Facebook", href: "https://www.facebook.com/FusionChart/", icon: "facebook" },
  { label: "GitHub", href: "https://github.com/fusioncharts/", icon: "github" },
  { label: "Blog", href: `${FC}/blog/`, icon: "rss" },
];

export const COPYRIGHT = "© 2026 FusionCharts – An Idera, Inc. Company. All Rights Reserved.";
