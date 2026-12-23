import type { ChartContent } from "@/lib/catalog/types";

export const columnBarContent: Record<string, ChartContent> = {
  "column-chart": {
    description:
      "The column chart — a vertical bar chart — is the workhorse of categorical comparison: each bar's height encodes a single measure across discrete categories, so differences read instantly. It scales comfortably from a handful of bars to a few dozen and is the safest default whenever you need to compare “how much” across named groups.",
    bestFor: {
      intro: "Use it to compare one measure across named categories when readers need to see which category is highest and how far apart they are.",
      points: [
        "Data: one measure across a handful to a few dozen named categories",
        "Retail: units sold by product line or store",
        "Marketing: leads or revenue by acquisition channel",
        "HR: headcount by department or location",
        "Operations: output or defect counts by plant or shift",
      ],
    },
  },
  "bar-chart": {
    description:
      "A bar chart turns columns on their side. Horizontal bars give long category names room to breathe and make ranked, top-to-bottom lists effortless to scan, like a leaderboard or a “top N” table. Reach for it whenever your labels are wordy or the ranking itself is the story.",
    bestFor: {
      intro: "Choose it when category names are long or the list is a ranking, because horizontal bars leave room for labels and read top to bottom.",
      points: [
        "Data: one measure across categories with long names, often sorted by value",
        "Surveys: share of respondents choosing each answer option",
        "Sales: top ten customers or products by revenue",
        "Finance: spend by cost centre, ranked highest to lowest",
        "Sport: leaderboard scores by player or team",
      ],
    },
  },
  "multi-series-column": {
    description:
      "Grouped (multi-series) columns place several series next to each other inside every category, so you can compare both within a category and across them. It's the standard view for period-over-period or segment-by-segment breakdowns where each series deserves equal, un-stacked attention.",
    bestFor: {
      intro: "Use it when two or more series share the same categories and the reader needs to compare them side by side within each category.",
      points: [
        "Data: two to four series measured over the same set of categories",
        "Finance: budget versus actual spend by quarter",
        "Retail: this year against last year by month",
        "Sales: revenue by region for each product family",
        "Product: feature usage across several customer segments",
      ],
    },
  },
  "multi-series-bar": {
    description:
      "The horizontal counterpart of grouped columns: multiple series compared within each category and laid out horizontally so dense or lengthy labels stay legible. Ideal when you need multi-series comparison but your categories read better stacked top-to-bottom.",
    bestFor: {
      intro: "Use it for side-by-side comparison of several series when category labels are long enough that horizontal bars read better than columns.",
      points: [
        "Data: several series across categories with long or many labels",
        "HR: survey scores by department for two review cycles",
        "Retail: store sales by city, current period against prior",
        "Education: average results by subject for several cohorts",
        "Operations: planned and actual hours by project or team",
      ],
    },
  },
  "stacked-column": {
    description:
      "Stacked columns sum their series into a single bar, so you read the category total and each series' contribution at the same time. Best when the whole matters as much as the split, such as a revenue mix where totals and composition both tell the story.",
    bestFor: {
      intro: "Use it when the total per category and the contribution of each part both matter, such as a revenue mix over time.",
      points: [
        "Data: a total split into a few parts, repeated across categories or periods",
        "Finance: revenue by product line for each quarter",
        "Marketing: leads by channel for each month",
        "Support: tickets by priority for each week",
        "Energy: generation by source for each year",
      ],
    },
  },
  "stacked-bar": {
    description:
      "Stacked bars combine ranking with composition: each horizontal bar shows a category total broken into its contributing series. The horizontal layout suits a budget split or any part-to-whole comparison with wordy category labels.",
    bestFor: {
      intro: "Use it to compare totals and their makeup across categories with long names, or when ranking by total matters.",
      points: [
        "Data: category totals divided into a few parts, with long category labels",
        "Budgeting: spend by expense type for each department",
        "Surveys: answer counts by level of agreement for each question",
        "Sales: pipeline value by stage for each sales team",
        "Logistics: shipments by status for each depot",
      ],
    },
  },
  "stacked-grouped-column": {
    description:
      "A multi-series stacked column combines grouping and stacking in one frame: each category holds several side-by-side clusters, and every cluster bar is itself a stack of sub-series. Here each nation has one bar for each of two Paralympic Games, and each bar stacks its medals by colour. Group comparison and bar composition read at once. The data is a dataset-of-datasets: each group nests its own stacked series.",
    bestFor: {
      intro: "Use it when each category holds several groups and each group is itself a breakdown. Grouping and composition then appear in one chart.",
      points: [
        "Data: groups within categories, each group split into stacked sub-series",
        "Sales: new versus expansion revenue for each region, per quarter",
        "Finance: capex and opex by business unit for each year",
        "Manufacturing: good and rejected units by line, for each shift",
        "Healthcare: inpatient and outpatient cases by hospital, per month",
      ],
    },
  },
  "multi-series-stacked-bar": {
    description:
      "A stacked grouped bar chart lays out clusters of horizontal bars within each category, and every bar in a cluster is itself a stack of sub-series. You can compare groups and read each bar's composition in one frame. It suits categories with long labels. Use it instead of a plain stacked bar when each category has more than one group to compare.",
    bestFor: {
      intro: "Use it to compare clusters of horizontal bars where every bar is also a breakdown, with room for long category names.",
      points: [
        "Data: groups of horizontal bars per category, each bar split into parts",
        "Sales: new and renewal revenue by region, for each product",
        "Finance: planned and actual spend split by cost type, per department",
        "HR: full-time and contract headcount by site, for each year",
        "Logistics: on-time and late deliveries by carrier, per warehouse",
      ],
    },
  },
  "overlapped-column": {
    description:
      "An overlapped column chart draws each series in the same slot instead of side by side. FusionCharts makes each later series narrower, so the first becomes a wide frame and the next a solid column inside it. It works well for target and actual, where the gap between the two is the point. List the target first and keep to two series. For unrelated series, grouped columns are clearer.",
    bestFor: {
      intro: "Use it to compare two measures that belong in the same slot, such as a target and the result, without placing bars side by side.",
      points: [
        "Data: two related series per category where one is a benchmark for the other",
        "Sales: quota against actual revenue by rep or region",
        "Finance: budget against actual spend by month",
        "Operations: planned against delivered units by plant",
        "Education: target against achieved scores by class",
      ],
    },
  },
  "overlapped-bar": {
    description:
      "An overlapped bar chart draws each series in the same row instead of side by side. FusionCharts makes each later series thinner, so the first becomes a wide band and the next a solid bar inside it. It is a compact way to show target against actual, where the gap between the two is what matters. List the target first and keep to two series. Use grouped bars for unrelated series.",
    bestFor: {
      intro: "Use it to show a target and an actual in the same row of horizontal bars, especially when category names are long.",
      points: [
        "Data: two related series per category, one overlaid on the other, with long labels",
        "Projects: planned against actual effort by workstream",
        "Sales: forecast against closed revenue by account manager",
        "Logistics: capacity against used capacity by warehouse",
        "Support: target against actual resolution volume by team",
      ],
    },
  },
  "column-3d": {
    description:
      "A 3D column chart adds depth to the classic vertical bars — the same categorical comparison with a presentation-ready look. Best kept to a handful of categories where the extra dimension reads as polish, not clutter.",
    bestFor: {
      intro: "Use it when a short list of categories is going into a presentation and a three-dimensional look suits the setting more than exact reading.",
      points: [
        "Data: one measure across a small set of categories, five to eight at most",
        "Sales: revenue by region for a board slide",
        "Marketing: campaign results by channel in a review deck",
        "Retail: category sales for an executive summary",
        "Education: enrolment by programme in an open-day display",
      ],
    },
  },
  "bar-3d": {
    description:
      "A 3D bar chart turns columns on their side and adds depth, giving ranked horizontal comparisons a presentation-ready look while long category names keep room to breathe. Each bar's length encodes one measure across discrete categories, so the ranking reads top-to-bottom at a glance. Reserve it for a handful of bars where the extra dimension reads as polish rather than clutter; for dense or precise comparisons the flat bar chart is the safer default.",
    bestFor: {
      intro: "Use it for short ranked lists in presentations where depth adds visual weight. Depth makes exact values harder to read, so keep the list brief.",
      points: [
        "Data: one measure across a few categories with fairly long names",
        "Sales: top regions by revenue in an executive slide",
        "Surveys: most common answers shown in a report cover page",
        "Finance: largest cost centres in a summary deck",
        "Sport: team rankings for a media graphic",
      ],
    },
  },
  "multi-series-column-3d": {
    description:
      "A 3D multi-series column chart places several series side by side inside each category, drawn with depth. The data model is the same as the 2D grouped column chart, so it reads and works the same way; only the presentation changes. The depth looks polished on slides but makes exact values harder to read, so prefer the 2D version when precision matters.",
    bestFor: {
      intro: "Use it for presentation slides comparing a few series across a few categories. Depth looks polished but makes exact values harder to read.",
      points: [
        "Data: two or three series across a small number of categories",
        "Finance: budget against actual by quarter in a board pack",
        "Retail: this year against last year by season in a deck",
        "Sales: product family results by region in a summary slide",
        "Marketing: spend and leads by channel in a review",
      ],
    },
  },
  "multi-series-bar-3d": {
    description:
      "A 3D multi-series bar chart places several series side by side in each category as horizontal bars with depth. It uses the same data model as the 2D grouped bar chart, so only the look changes. Long category names keep their room, and the depth suits slides. The trade-off is that exact values are harder to read, so use the 2D chart for precise comparison.",
    bestFor: {
      intro: "Use it for presentation graphics comparing a few series across categories with longer names. The depth adds style but blurs exact values.",
      points: [
        "Data: two or three series across a few categories with long labels",
        "HR: survey scores by department for two cycles in a briefing",
        "Retail: store sales by city, this year against last",
        "Education: results by subject for several cohorts in a report",
        "Operations: planned against actual hours by team in a review",
      ],
    },
  },
  "stacked-column-3d": {
    description:
      "A 3D stacked column chart sums its series into a single column per category, drawn with depth. The data model matches the 2D stacked column chart, so you still read totals and each series' contribution together. The depth adds visual weight for slides but makes segment sizes harder to judge, so use the 2D version when exact comparison matters.",
    bestFor: {
      intro: "Use it in presentations to show totals and their parts for a few categories. Depth adds polish but makes segment sizes harder to judge.",
      points: [
        "Data: totals split into a few parts across a small number of categories",
        "Finance: revenue by product line over a few quarters in a deck",
        "Marketing: leads by channel per month in a review slide",
        "Energy: generation by source across several years in a report",
        "Support: tickets by priority per week for a briefing",
      ],
    },
  },
  "stacked-bar-3d": {
    description:
      "A 3D stacked bar chart breaks each horizontal bar into its contributing series, drawn with depth. The data model matches the 2D stacked bar chart, so you still read category totals and the split together. The depth suits presentation slides, but it makes segment lengths harder to judge, so choose the 2D version when readers need exact values.",
    bestFor: {
      intro: "Use it for presentation slides showing category totals broken into parts when labels are long. Depth looks good but obscures exact segment values.",
      points: [
        "Data: a few parts per category, with long category names and few rows",
        "Budgeting: spend by expense type per department in a deck",
        "Surveys: answer counts by level of agreement per question",
        "Sales: pipeline value by stage for each team in a summary",
        "Logistics: shipment status by depot in a review",
      ],
    },
  },
  "pareto": {
    description:
      "A Pareto chart pairs descending bars with a cumulative-percentage line, making the 80/20 rule visible: the few categories that drive most of the total. The go-to view for root-cause and prioritisation work.",
    bestFor: {
      intro: "Use it to find the few causes that account for most of the effect, when you need to decide where to focus effort first.",
      points: [
        "Data: counts or costs per cause, sorted largest first, with a cumulative total",
        "Quality: defects by type, to find the vital few",
        "Support: tickets by root cause or product area",
        "Operations: downtime minutes by machine or failure reason",
        "Finance: revenue or spend concentrated in a few customers",
      ],
    },
  },
  "pareto-3d": {
    description:
      "A 3D Pareto chart pairs bars sorted in descending order with a cumulative-percentage line, drawn with depth. The data model is the same as the 2D Pareto chart: it shows which few categories account for most of the total. The depth adds polish for slides, but it makes bar heights and the cumulative line harder to read exactly.",
    bestFor: {
      intro: "Use it in presentations to show which few causes dominate. Depth adds style but makes bar heights and the cumulative line harder to read.",
      points: [
        "Data: counts or costs per cause, sorted descending, with a cumulative percentage",
        "Quality: defect types in a management review deck",
        "Support: ticket causes in a quarterly briefing",
        "Operations: downtime reasons in a plant report",
        "Sales: revenue concentration by customer in a board slide",
      ],
    },
  },
  "log-column": {
    description:
      "A logarithmic column chart plots grouped columns against a logarithmic y-axis, where each gridline is a multiple of the last. Series that differ by orders of magnitude stay readable, which a linear axis would squash. Bar heights show relative scale rather than absolute difference, so label the axis clearly. Use a linear column chart when values are of similar size.",
    bestFor: {
      intro: "Use it when series differ by orders of magnitude, so small values stay readable beside large ones on the same chart.",
      points: [
        "Data: several series spanning very different scales, such as hundreds to millions",
        "Finance: revenue across business units of very different size",
        "Technology: requests or events per service, from rare to heavy",
        "Science: measurements that grow by multiples, such as concentrations",
        "Public sector: population or cases by region of very different size",
      ],
    },
  },
  "log-stacked-column": {
    description:
      "A logarithmic stacked column chart stacks its series on a logarithmic y-axis, so totals that differ by orders of magnitude stay readable. Each gridline is a multiple of the one below. Segment heights show relative scale rather than absolute amounts, which can mislead, so use it with care and label the axis clearly. A linear stacked column is better when totals are similar. Here each column counts the stars of one brightness, split between the northern and southern sky.",
    bestFor: {
      intro: "Use it when stacked totals span orders of magnitude and a linear axis would flatten the smaller categories.",
      points: [
        "Data: stacked parts per category where totals differ by factors of ten",
        "Finance: revenue by segment for companies of very different size",
        "Technology: traffic by source across sites with unequal volume",
        "Health: case counts by age band for regions of different size",
        "Energy: capacity by source for countries of very different scale",
      ],
    },
  },
  "inverse-column": {
    description:
      "An inverse y-axis column chart flips the vertical axis so that lower values appear higher. This suits metrics where lower is better, such as response time, because the best result ends up at the top. Readers should be told the axis is reversed, since it runs against the usual direction. For metrics where higher is better, use a standard column chart.",
    bestFor: {
      intro: "Use it for metrics where lower is better, so the best results sit highest and the chart reads as a ranking.",
      points: [
        "Data: values where a smaller number is a better outcome, such as rank or time",
        "Sport: league positions by team over several seasons",
        "Support: average response time by team, fastest on top",
        "Quality: defect rates by plant, best performers on top",
        "Search: ranking position of keywords over several months",
      ],
    },
  },
  "negative-columns": {
    description:
      "A column chart with both positive and negative values renders each bar from a shared zero baseline — gains rise above it, losses drop below — so the direction and magnitude of change read instantly. Per-point colour reinforces the sign: warm above zero and cool below, as the planets' temperatures read here. Forcing the axis to include zero keeps the baseline visible and the comparison honest. It is the natural view for any signed metric, such as a temperature or a change from last year.",
    bestFor: {
      intro: "Use it for signed measures where direction matters as much as size. Gains and losses are then clear against a zero baseline.",
      points: [
        "Data: values that can be positive or negative, such as change or variance",
        "Finance: net profit or loss by quarter or business unit",
        "Budgeting: over and under spend against plan by department",
        "Sales: month-on-month growth or decline by region",
        "Treasury: net cash flow by period",
      ],
    },
  },
  "population-pyramid": {
    description:
      "A population pyramid is a back-to-back horizontal bar chart that compares two groups across ordered age bands. One series is fed negative values so its bars extend left of the zero axis; the other stays positive and extends right, producing the classic mirrored profile, while per-point tooltips show absolute counts so the minus sign that drives the layout never reaches the reader. The standard view for demographic structure — and the same technique fits any two-sided comparison such as in-flow versus out-flow.",
    bestFor: {
      intro: "Use it to compare two groups across ordered bands, with one group mirrored on each side of a central axis.",
      points: [
        "Data: two groups measured over ordered bands, such as age ranges",
        "Demographics: male and female population by age band",
        "HR: workforce age profile by gender or contract type",
        "Healthcare: patients by age band for two admission types",
        "Trade: imports against exports across product tiers",
      ],
    },
  },
  "data-labels": {
    description:
      "This column chart turns on data labels so the exact value is printed on every bar, removing the need to read heights against the axis. The labels sit inside the top of each column in bold white type, which reads cleanly on the coloured fills in both light and dark themes. Number scaling is off, so every length prints in full. Use it whenever precise figures matter as much as the visual comparison — such as a board deck or any chart that doubles as a data table.",
    bestFor: {
      intro: "Use it when readers need exact figures as well as the visual comparison, such as in a deck or a chart that doubles as a table.",
      points: [
        "Data: one measure across a small set of categories where exact values matter",
        "Finance: quarterly revenue shown on each bar in a board deck",
        "Sales: headline KPIs by region, readable at a glance",
        "Marketing: campaign results printed on the bars in a report",
        "Operations: monthly output with figures shown on each column",
      ],
    },
  },
  "rotated-labels": {
    description:
      "When a column chart has many categories with long names, horizontal axis labels collide and get truncated. Slanting the labels angles them about 45 degrees so every one of a dozen-plus names stays readable without widening the chart. This demo charts the twelve largest moons, each named with its planet. Reach for it any time you have ten or more categories or wordy labels and a plain column chart would clip the axis.",
    bestFor: {
      intro: "Use it when a column chart has many categories or long names that would overlap on a horizontal axis.",
      points: [
        "Data: ten or more categories, or categories with long names",
        "Sales: revenue by country or market",
        "Retail: sales by store name or location",
        "Education: results by course or institution name",
        "Operations: output by plant or supplier with full names",
      ],
    },
  },
  "100-stacked-column": {
    description:
      "A 100% stacked column chart stretches every column to the same height, so each segment shows a share instead of an amount. It makes changes in the mix easy to compare, even when one period is far larger than another.",
    bestFor: {
      intro: "Use it when the split matters more than the total.",
      points: [
        "Data: a few parts for each category or period",
        "Sales: revenue mix by channel each quarter",
        "Marketing: traffic share by source each month",
        "HR: contract types by department",
        "Energy: generation mix by year",
      ],
    },
  },
  "100-stacked-bar": {
    description:
      "A 100% stacked bar chart gives every row the same length and splits it into shares. The horizontal layout leaves room for long labels, which makes it a natural fit for survey questions and named groups. Here each bar is a gemstone, split into the elements it is made of by weight.",
    bestFor: {
      intro: "Use it to compare the split of answers or parts across rows with long names.",
      points: [
        "Data: a few parts for each named row",
        "Research: agree, neutral and disagree by question",
        "HR: engagement answers by team",
        "Retail: product mix by store",
        "Finance: cost split by project",
      ],
    },
  },
  "patterned-columns": {
    description:
      "Patterned columns fill each series with lines, dots or squares. Readers can tell the series apart without relying on color, which helps people with color blindness and charts printed in black and white.",
    bestFor: {
      intro: "Use it when a chart will be printed, or when color alone should not carry the meaning.",
      points: [
        "Data: two or three series across a few categories",
        "Reporting: actual and forecast values",
        "Government: publications with accessibility rules",
        "Education: worksheets printed in black and white",
        "Finance: audited and unaudited figures",
      ],
    },
  },
  "diverging-stacked-bar": {
    description:
      "A diverging stacked bar places negative answers to the left of zero and positive answers to the right. The balance of opinion is visible from which side is longer, and darker shades can show how strongly people feel. Here each bar is a state convention's vote on the US Constitution, for to the right and against to the left.",
    bestFor: {
      intro: "Use it for rating scales where the balance between two sides is the main message.",
      points: [
        "Data: shares for each answer, split into two opposite sides",
        "HR: engagement survey results by question",
        "Product: satisfaction ratings by feature",
        "Research: agree and disagree answers by statement",
        "Marketing: positive and negative feedback by campaign",
      ],
    },
  },
  "column-with-target-line": {
    description:
      "This column chart adds a horizontal line at the target value. Each column can be read twice: how it compares with its neighbors, and whether it reached the goal. The line carries its own label, so no legend is needed.",
    bestFor: {
      intro: "Use it when every category or period is measured against the same goal.",
      points: [
        "Data: one measure by category plus a single target value",
        "Sales: monthly revenue against plan",
        "Support: response times against the promised level",
        "Manufacturing: daily output against quota",
        "Finance: spending against a budget limit",
      ],
    },
  },
  "highlighted-column": {
    description:
      "This column chart gives one column a strong color and keeps the others pale. Readers see the point of the chart first and can still compare it with the rest, which suits slides and reports that make a single argument.",
    bestFor: {
      intro: "Use it when the chart has one message and one column carries it.",
      points: [
        "Data: one measure by category, with one value to point out",
        "Sales: the best month of the year",
        "Marketing: the channel that brought the most leads",
        "HR: the team with the highest turnover",
        "Operations: the shift with the most defects",
      ],
    },
  },
  "lollipop-chart": {
    description:
      "A lollipop chart replaces each column with a thin stem and a dot. The value sits at the dot, which draws the eye to the end of the stem. With many high values it looks much lighter than a wall of solid columns. Here the foggiest month at Milan's city airport, December, takes a second colour.",
    bestFor: {
      intro: "Use it when many similar values would make a column chart feel heavy.",
      points: [
        "Data: one measure across a set of categories",
        "Sales: revenue by month",
        "Web: visits by page",
        "Survey: average score by question",
        "Operations: tickets closed by agent",
      ],
    },
  },
  "dumbbell-chart": {
    description:
      "A dumbbell chart marks two values for each category and joins them with a bar. The length of the bar is the gap, so the chart answers which categories are furthest apart and which have closed the distance.",
    bestFor: {
      intro: "Use it when the difference between two values is the story.",
      points: [
        "Data: two values for each category",
        "HR: pay for two groups by role",
        "Retail: price at two stores by product",
        "Education: scores at the start and end of a course",
        "Real estate: asking and selling price by city",
      ],
    },
  },
  "variable-width-column": {
    description:
      "In a variable-width column chart, height shows one measure and width shows a second. The area combines the two, so a narrow, tall column can be compared fairly with a wide, low one.",
    bestFor: {
      intro: "Use it when a rate only makes sense next to the size of the group behind it.",
      points: [
        "Data: a rate and a size for each category",
        "Economics: GDP per person by population",
        "Sales: margin by revenue share",
        "Energy: cost per unit by amount produced",
        "HR: average pay by team size",
      ],
    },
  },
};
