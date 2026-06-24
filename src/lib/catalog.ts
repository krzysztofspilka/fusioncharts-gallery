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
  | "zoomscatter"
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
        packs: ["charts"],
        shape: "single",
        blurb: "Bars plus a cumulative-% line (80/20).",
        description:
          "A Pareto chart pairs descending bars with a cumulative-percentage line, making the 80/20 rule visible: the few categories that drive most of the total. The go-to view for root-cause and prioritisation work.",
        tags: ["pareto", "80/20", "cumulative", "prioritisation", "quality"],
        useCases: ["Defect causes", "Support-ticket drivers", "Revenue concentration", "Churn reasons", "Cost drivers"],
      }),
      live({
        slug: "bar-3d",
        title: "3D Bar",
        type: "bar3d",
        packs: ["charts"],
        shape: "single",
        blurb: "Horizontal bars with depth for presentations.",
        description:
          "A 3D bar chart turns columns on their side and adds depth, giving ranked horizontal comparisons a presentation-ready look while long category names keep room to breathe. Each bar's length encodes one measure across discrete categories, so the ranking reads top-to-bottom at a glance. Reserve it for a handful of bars where the extra dimension reads as polish rather than clutter; for dense or precise comparisons the flat bar chart is the safer default.",
        tags: ["3D", "bar", "horizontal", "comparison", "ranking", "presentation"],
        useCases: ["Revenue by acquisition channel", "Top products by sales", "Headcount by department", "Boardroom headline numbers", "Survey results by question"],
      }),
      live({
        slug: "stacked-grouped-column",
        title: "Stacked + Grouped Column",
        type: "msstackedcolumn2d",
        packs: ["charts"],
        shape: "multi",
        blurb: "Grouped clusters where every bar is itself a stack.",
        description:
          "A multi-series stacked column combines grouping and stacking in one frame: each category holds several side-by-side clusters, and every cluster bar is itself a stack of sub-series. Here the three regions form the groups within each quarter and each region bar stacks new against expansion revenue, so inter-group comparison, intra-bar composition and the per-bar total all read at once. The data is a dataset-of-datasets: each group nests its own stacked series.",
        tags: ["grouped + stacked", "multi-series stacked", "composition", "part-to-whole", "dataset-of-datasets"],
        useCases: ["Region clusters split by new vs expansion per quarter", "Product lines stacked by plan tier", "This year vs last year by segment", "Channels stacked by device type", "Teams stacked by ticket priority"],
      }),
      live({
        slug: "negative-columns",
        title: "Negative Columns",
        type: "column2d",
        packs: ["charts"],
        shape: "single",
        variant: "negative",
        blurb: "Columns above and below a zero baseline for gains and losses.",
        description:
          "A column chart with both positive and negative values renders each bar from a shared zero baseline — gains rise above it, losses drop below — so the direction and magnitude of change read instantly. Per-point colour (green for positive, pink for negative) reinforces the sign, and forcing the axis to include zero keeps the baseline visible and the comparison honest. The natural view for any signed metric: net profit and loss, period-over-period variance, budget over- and under-runs, or net flow.",
        tags: ["negative values", "zero baseline", "profit and loss", "variance", "diverging"],
        useCases: ["Monthly net profit and loss", "Budget variance by department", "Period-over-period revenue change", "Net cash flow by month", "Inventory net change"],
      }),
      live({
        slug: "population-pyramid",
        title: "Population Pyramid",
        type: "msbar2d",
        packs: ["charts"],
        shape: "multi",
        variant: "pyramid",
        blurb: "Mirrored bars by age band — one group left, one right.",
        description:
          "A population pyramid is a back-to-back horizontal bar chart that compares two groups across ordered age bands. One series is fed negative values so its bars extend left of the zero axis; the other stays positive and extends right, producing the classic mirrored profile, while per-point tooltips show absolute counts so the minus sign that drives the layout never reaches the reader. The standard view for demographic structure — and the same technique fits any two-sided comparison such as in-flow versus out-flow.",
        tags: ["population pyramid", "demographics", "back-to-back", "age bands", "mirrored bars"],
        useCases: ["Population structure by age and gender", "Joiners vs leavers by tenure band", "Inflow vs outflow by category", "This year vs last year by segment", "Agree vs disagree by question"],
      }),
      live({
        slug: "data-labels",
        title: "Data Labels",
        type: "column2d",
        packs: ["charts"],
        shape: "single",
        variant: "labels",
        blurb: "Columns with styled value labels printed on every bar.",
        description:
          "This column chart turns on data labels so the exact value is printed on every bar, removing the need to read heights against the axis. The labels sit inside the top of each column in bold white type, which reads cleanly on the coloured fills in both light and dark themes, and number scaling keeps them compact. Use it whenever precise figures matter as much as the visual comparison — board decks, single-glance KPI bars, or any chart that doubles as a data table.",
        tags: ["data labels", "value labels", "annotated", "column", "presentation"],
        useCases: ["Revenue by channel with exact figures", "Headline KPI columns for a deck", "Units sold per product", "Survey scores annotated for a report", "A column chart that replaces a small table"],
      }),
      live({
        slug: "rotated-labels",
        title: "Rotated Labels",
        type: "column2d",
        packs: ["charts"],
        shape: "single",
        variant: "rotated",
        blurb: "Many long category labels, slanted to stay legible.",
        description:
          "When a column chart has many categories with long names, horizontal axis labels collide and get truncated. Slanting the labels angles them about 45 degrees so every one of a dozen-plus names stays readable without widening the chart. This demo charts revenue across twelve markets with full country names — reach for it any time you have ten or more categories or wordy labels and a plain column chart would clip the axis.",
        tags: ["rotated labels", "slanted labels", "long labels", "many categories", "x-axis"],
        useCases: ["Revenue across a dozen-plus countries", "Sales by product with long names", "Campaign performance by full name", "Survey results across many questions", "Metrics across many city names"],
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
        packs: ["powercharts"],
        shape: "multi",
        blurb: "Values that hold, then jump.",
        description:
          "A stepped line holds each value until the next change, drawing right-angled steps rather than slopes. Ideal for quantities that stay constant between discrete events — pricing tiers, inventory levels or rate changes.",
        tags: ["step", "discrete", "levels", "trend"],
        useCases: ["Price-tier changes", "Inventory levels", "Rate adjustments", "Plan limits over time", "Staffing levels"],
      }),
      live({
        slug: "dual-axis",
        title: "Dual-Axis Combination",
        type: "mscombidy2d",
        packs: ["charts"],
        shape: "combo",
        blurb: "Two measures, two Y axes — revenue columns and a conversion line.",
        description:
          "A dual-axis (secondary-Y) combination chart plots two measures with different units on one canvas: revenue columns read against a primary dollar axis on the left while a conversion-rate line reads against an independent percentage axis on the right. Marking the line dataset secondary keeps a small-magnitude rate and a large-magnitude currency series legible together instead of one flattening the other — the standard view for correlating an absolute volume with a ratio over the same periods.",
        tags: ["dual-axis", "secondary-y", "combination", "columns + line", "actual vs rate"],
        useCases: ["Revenue vs conversion rate", "Sales volume vs profit margin", "Sessions vs bounce rate", "Units shipped vs on-time %", "Spend vs return on ad spend"],
      }),
      live({
        slug: "log-axis-line",
        title: "Log-axis Line",
        type: "logmsline",
        packs: ["powercharts"],
        shape: "multi",
        blurb: "Multi-series lines on a logarithmic Y axis.",
        description:
          "A logarithmic-axis line chart compresses a Y scale spanning several orders of magnitude so series that differ by 100x or 1000x stay readable on one plot. Each decade (10, 100, 1000, …) occupies equal vertical space, so proportional change reads by slope rather than absolute height. The right view when small and large series must share a frame — request volume across cache, app and database tiers, or any metric where a linear axis would flatten the smaller series into the baseline.",
        tags: ["logarithmic", "log scale", "multi-series", "orders of magnitude", "trend"],
        useCases: ["Requests per second across tiers", "Error count beside total throughput", "Latency percentiles spanning ms to s", "Revenue across very different markets", "Sensor readings spanning decades"],
      }),
      live({
        slug: "trend-zones",
        title: "Line with Trend Zones",
        type: "msline",
        packs: ["charts"],
        shape: "multi",
        variant: "trendzones",
        blurb: "A trend line with shaded SLA target zones.",
        description:
          "This demo overlays shaded trend zones on a line chart to mark a target band — here an SLA uptime threshold — directly behind the data. Each zone is a translucent horizontal region with a start and end value, so the reader instantly sees whether each point lands in the green target band, the amber at-risk band, or below. Trend zones turn an abstract goal into visible context without a second axis or a separate legend, which is why they are the standard treatment for SLA dashboards, control limits and budget guardrails.",
        tags: ["trend zone", "SLA band", "threshold", "target range", "control limits"],
        useCases: ["Uptime against an SLA target band", "Latency against a healthy range", "Error rate against a threshold zone", "KPI against a target / stretch band", "Process metric against control limits"],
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
      live({
        slug: "donut-3d",
        title: "3D Donut",
        type: "doughnut3d",
        packs: ["charts"],
        shape: "single",
        blurb: "Composition as a ring with depth and a hole for a headline figure.",
        description:
          "A 3D donut chart shows share-of-whole as a ring with depth, freeing the centre for a headline total while the slices carry composition. The added dimension gives dashboards and decks a polished look; reserve it for a small number of slices where relative proportion — not precise value comparison — is the point. Here it splits the same revenue-by-channel total into its five contributing slices, with smart labels and percentage values.",
        tags: ["3D", "donut", "doughnut", "share", "proportion", "composition"],
        useCases: ["KPI total with a channel breakdown", "Plan / tier distribution", "Revenue by segment", "Spend by category", "Status or health mix"],
      }),
      live({
        slug: "pie-styling",
        title: "Styled Pie",
        type: "pie2d",
        packs: ["charts"],
        shape: "single",
        variant: "styled",
        blurb: "A polished pie: gradient slices, one sliced out, smart leader-line labels.",
        description:
          "A styling showcase built on the standard 2D pie: the same share-of-whole composition, dressed for a dashboard hero or marketing screenshot. Each slice carries a plot gradient that fades toward a highlight for a glossy sheen, the leading slice is exploded out with a slicing gap, a custom starting angle rotates the layout for balance, and smart labels sit outside the ring on thin leader lines so even small slices stay legible — all without changing the chart type or data.",
        tags: ["pie", "styled", "gradient", "exploded slice", "smart labels", "cosmetics"],
        useCases: ["Dashboard hero composition tile", "Marketing chart screenshot", "Highlighting one dominant segment", "Market-share split with polished labels", "Branded revenue-by-segment visual"],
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
      live({
        slug: "zoom-scatter",
        title: "Zoom Scatter",
        type: "zoomscatter",
        packs: ["zoomscatter"],
        shape: "xy",
        blurb: "Multi-series scatter with drag-to-zoom.",
        description:
          "Zoom Scatter plots two measures as x/y points across several colour-coded series and lets you drag-select any region to zoom in, then reset — built for dense point clouds that a static scatter would smear into an unreadable blob. Each series renders as a separate cluster (here Enterprise, Mid-market and SMB cohorts of monthly spend versus conversion), so you can spot correlation, clustering and outliers while still drilling into a crowded corner of the plot.",
        tags: ["scatter", "zoom", "correlation", "multi-series", "distribution", "outliers"],
        useCases: ["Spend vs conversion by segment", "Latency vs payload across requests", "Price vs demand by region", "Risk vs return across a portfolio", "Effort vs impact across a backlog"],
      }),
      live({
        slug: "error-bar",
        title: "Error Bar Chart",
        type: "errorbar2d",
        packs: ["powercharts"],
        shape: "multi",
        blurb: "Point estimates with confidence-interval whiskers.",
        description:
          "An error-bar chart plots a point estimate for each category and draws a whisker showing its uncertainty — a confidence interval, standard deviation or measurement tolerance — so you can see not just which value is highest but whether the difference is statistically meaningful. Each point carries its own error magnitude, making it the standard view for A/B/n experiment results, lab measurements with tolerance, or any metric reported with a margin of error. Overlapping whiskers immediately flag when two variants are not reliably different.",
        tags: ["error bar", "confidence interval", "A/B test", "uncertainty", "statistics"],
        useCases: ["A/B/n conversion with 95% CI", "Mean response time with std dev", "Lab measurements with tolerance", "Survey scores with margin of error", "Forecasts with prediction intervals"],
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
        packs: ["charts"],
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
      live({
        slug: "bullet-graph",
        title: "Bullet Graph",
        type: "hbullet",
        packs: ["widgets"],
        shape: "gauge",
        blurb: "A measure vs a target on qualitative bands.",
        description:
          "A bullet graph packs a single KPI into one horizontal track: a slim measure bar reads against a target marker, both laid over qualitative bands (poor / satisfactory / good) so a reader sees the number and its status at once. Designed as a space-efficient replacement for dashboard gauges, it suits SLA attainment, quota attainment, budget-to-actual and any goal-versus-threshold metric where vertical space is tight and you need value, target and rating in a single row.",
        tags: ["bullet graph", "KPI", "target vs actual", "qualitative bands", "SLA"],
        useCases: ["SLA attainment vs target", "Sales quota attainment", "Budget actual vs plan", "NPS against benchmark", "Capacity utilisation vs threshold"],
      }),
      live({
        slug: "sparkline",
        title: "Sparkline",
        type: "sparkline",
        packs: ["widgets"],
        shape: "single",
        blurb: "A 12-point trend in a single compact tile.",
        description:
          "A sparkline is a word-sized line chart with no axes, gridlines or legend — just the shape of a trend, sized to sit inline beside a number. FusionCharts highlights the open, close, high and low points with coloured anchors and prints their values, so a single tile reads as a KPI: where the metric started, where it ended, and its peak and trough across the period. Ideal for dashboards and tables that pack one trend per row, where a full chart would be overkill.",
        tags: ["sparkline", "KPI", "trend", "inline", "compact", "micro-chart"],
        useCases: ["Monthly revenue trend in a KPI tile", "Per-row metric trend in a table", "Price ticker mini-chart", "Daily active users at a glance", "Open-rate trend per campaign"],
      }),
      live({
        slug: "spark-column",
        title: "Spark Column",
        type: "sparkcolumn",
        packs: ["widgets"],
        shape: "single",
        blurb: "Tiny columns showing a 12-point sequence at a glance.",
        description:
          "A spark column is the bar-chart cousin of the sparkline: a row of tiny columns, no axes or legend, sized to sit inline beside a metric. Each column encodes one period's value, and FusionCharts auto-highlights the single highest and lowest columns in distinct colours so peaks and troughs jump out without reading any numbers. It suits discrete, count-like series — weekly signups, daily orders, calls per hour — where individual periods matter more than a continuous trend line.",
        tags: ["spark column", "KPI", "micro-chart", "columns", "compact", "inline"],
        useCases: ["Weekly signups in a KPI tile", "Daily order counts per row", "Hourly traffic distribution", "Tickets closed per day", "Builds per week in CI"],
      }),
      live({
        slug: "win-loss",
        title: "Win/Loss",
        type: "sparkwinloss",
        packs: ["widgets"],
        shape: "single",
        blurb: "Win / loss / tie streak across periods at a glance.",
        description:
          "A win/loss sparkline reduces a sequence of binary (or ternary) outcomes to a row of identical up/down ticks: a win sits above the midline, a loss below, and a tie at the midline, each in its own colour. It carries no magnitude — only direction — which is exactly the point when you only care whether each period met its goal. The classic use is a weekly target tracker, where a row of ticks tells you the streak, the hit rate and the recent run far faster than a table of pass/fail.",
        tags: ["win/loss", "KPI", "binary outcome", "streak", "target tracking", "micro-chart"],
        useCases: ["Weekly sales target met vs missed", "Sprint goal hit/miss streak", "SLA pass/fail per day", "A/B test winner per round", "Match results over a season"],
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
