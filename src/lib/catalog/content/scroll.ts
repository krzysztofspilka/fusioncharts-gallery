import type { ChartContent } from "@/lib/catalog/types";

export const scrollContent: Record<string, ChartContent> = {
  "scroll-column": {
    description:
      "A scroll column chart shows a large number of categories in a plot of fixed width and adds a horizontal scrollbar to move through them. It keeps columns readable instead of squeezing them together. Use it when a standard column chart would crowd its labels, such as long date ranges or many items. For a handful of categories, a plain column chart is simpler.",
    bestFor: {
      intro: "Use it when there are too many categories for a normal column chart and labels would crowd, such as a long timeline.",
      points: [
        "Data: one or more series across dozens to hundreds of categories",
        "Finance: daily or monthly revenue over several years",
        "Retail: sales by SKU or store across a large estate",
        "IT: daily active users or incidents over a long period",
        "Operations: hourly output readings across a long run",
      ],
    },
  },
  "scroll-bar": {
    description:
      "A scroll bar chart fits many categories into a fixed-height plot and adds a vertical scrollbar to move through them. Horizontal bars keep long labels readable, and the scrolling avoids squeezing the bars. It suits long ranked lists such as products or accounts. For a short list that fits on screen, a standard bar chart is simpler.",
    bestFor: {
      intro: "Use it for long ranked lists that do not fit on screen, with horizontal bars keeping long labels readable.",
      points: [
        "Data: a long list of named items with one or more measures",
        "Sales: revenue by customer or account across a large book",
        "Retail: units sold by product across a big catalogue",
        "HR: headcount or tenure by team in a large organisation",
        "Support: ticket volume by product area or agent",
      ],
    },
  },
  "scroll-line": {
    description:
      "A scroll line chart shows one or more lines across many categories in a plot of fixed width, with a horizontal scrollbar to move along the axis. It keeps long trends readable without compressing the points. It is a good fit for long time series such as daily or hourly readings. For short series, a standard line chart is enough.",
    bestFor: {
      intro: "Use it for long trends where a standard line chart would squeeze the points together.",
      points: [
        "Data: one or more series over a long run of ordered points",
        "Finance: daily closing prices or balances over years",
        "IoT: sensor readings over many hours or days",
        "IT: response times or traffic across long periods",
        "Energy: hourly demand across weeks or months",
      ],
    },
  },
  "scroll-area": {
    description:
      "A scroll area chart draws filled areas across many categories in a plot of fixed width, with a horizontal scrollbar to move along the axis. The fill emphasises volume over time while the scroll keeps long periods readable. It suits long running totals or cumulative measures. For a short period, a standard area chart is simpler.",
    bestFor: {
      intro: "Use it for long periods where the filled area conveys volume or accumulation over time.",
      points: [
        "Data: one or more series with a measure that builds up or varies in volume",
        "Finance: cumulative revenue or cash position across years",
        "IT: traffic or bandwidth volume over long periods",
        "Energy: consumption or generation across many months",
        "Logistics: parcel volumes through the year",
      ],
    },
  },
  "scroll-stacked-column": {
    description:
      "A scroll stacked column chart stacks several series into each column and adds a horizontal scrollbar so many categories fit in a fixed-width plot. You read totals and composition together without crowding the axis. It suits long runs of categories, such as every element from hydrogen to krypton. For few categories, use a standard stacked column.",
    bestFor: {
      intro: "Use it when totals and their makeup must be shown across more categories than a normal stacked column can hold.",
      points: [
        "Data: a few parts per period across many categories or periods",
        "Finance: revenue by product line per month over several years",
        "Marketing: leads by channel per week across a long campaign",
        "Support: tickets by priority per day over a quarter",
        "Energy: generation by source per month over many years",
      ],
    },
  },
  "scroll-stacked-bar": {
    description:
      "A scroll stacked bar chart splits each horizontal bar into its series and adds a vertical scrollbar, so a long list of categories fits in a fixed-height plot. Totals and composition both stay readable, and long labels have room. It suits long lists such as stores or accounts with a breakdown. For a short list, use a standard stacked bar.",
    bestFor: {
      intro: "Use it for long lists of items where each bar is a breakdown and labels are long.",
      points: [
        "Data: many categories with a total split into a few parts",
        "Retail: sales by channel for each store in a large estate",
        "Finance: spend by type for each cost centre",
        "Surveys: response split for each question in a long questionnaire",
        "Logistics: shipment status by depot across a network",
      ],
    },
  },
  "scroll-stacked-grouped-column": {
    description:
      "A scroll stacked grouped column chart combines grouping and stacking: each category holds several clusters, and every bar is a stack of sub-series. A horizontal scrollbar lets many categories fit in a fixed-width plot. Use it for long periods where each period has several groups with a breakdown. For few categories, use the non-scrolling version.",
    bestFor: {
      intro: "Use it when many periods each hold several groups, and each group is a breakdown.",
      points: [
        "Data: groups per category, each split into stacked parts, across many categories",
        "Sales: new and expansion revenue by region across many months",
        "Finance: capex and opex by business unit per quarter over years",
        "Manufacturing: good and rejected output by line across many shifts",
        "Healthcare: inpatient and outpatient cases by site over many months",
      ],
    },
  },
  "scroll-stacked-grouped-column-line": {
    description:
      "This scrollable chart adds a line on a secondary y-axis to grouped stacked columns. Columns show grouped breakdowns, and the line tracks a related measure with its own scale, such as a rate or margin. A horizontal scrollbar fits many categories in a fixed-width plot. Use it when a breakdown and a separate measure belong in one view over a long period.",
    bestFor: {
      intro: "Use it when a grouped breakdown over a long period needs a related rate or ratio shown as a line on its own axis.",
      points: [
        "Data: grouped stacked values plus one measure on a different scale",
        "Finance: revenue breakdown by region with margin percentage as a line",
        "Manufacturing: output by line with yield rate as a line",
        "Marketing: spend by channel group with cost per lead as a line",
        "Support: tickets by team with satisfaction score as a line",
      ],
    },
  },
  "scroll-combination": {
    description:
      "A scroll combination chart mixes columns and lines on one shared y-axis, with a horizontal scrollbar to move across many categories. It lets related measures share a view, such as volume as columns and a target as a line. Use it for long periods that need more than one style. For different units, choose the dual-axis version.",
    bestFor: {
      intro: "Use it when a long series mixes different kinds of measures that share a scale, such as results and a target.",
      points: [
        "Data: several series in the same units, each with its own plot type",
        "Finance: monthly revenue as columns with a target as a line",
        "Sales: bookings as columns with a rolling average as a line",
        "Operations: units produced as columns with capacity as an area",
        "IT: requests as columns with an error threshold as a line",
      ],
    },
  },
  "scroll-dual-axis": {
    description:
      "A scroll dual-axis combination chart mixes columns and lines and adds a secondary y-axis, so measures with different units or scales can share one plot. A horizontal scrollbar moves across many categories. Typical pairs are counts as columns and a rate as a line, such as matches and goals per match. Use it for long periods with two measures; for one scale, the single-axis version is simpler.",
    bestFor: {
      intro: "Use it for a long series where two measures use different units or scales and need separate y-axes.",
      points: [
        "Data: series in different units over many categories, such as amounts and rates",
        "Finance: revenue as columns with margin percentage as a line",
        "Marketing: spend as columns with conversion rate as a line",
        "Operations: units produced as columns with defect rate as a line",
        "Retail: sales as columns with average basket value as a line",
      ],
    },
  },
};
