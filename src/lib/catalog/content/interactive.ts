import type { ChartContent } from "@/lib/catalog/types";

export const interactiveContent: Record<string, ChartContent> = {
  "drag-column": {
    description:
      "A draggable column chart looks like a standard column chart, but each column's top edge can be dragged up or down to change its value. The chart updates as you drag, and the new values can be read back with the chart API. Here the fixed columns are the European Space Agency's budget for 2026 in five domains, and the orange set starts on the same values for you to try your own split.",
    bestFor: {
      intro: "Best when users need to set or adjust values by dragging them, and then see or save the result.",
      points: [
        "Data: one value per category that users should be able to adjust",
        "Finance: what-if budget by department or quarter",
        "Sales: forecast input by region or product",
        "Operations: capacity or staffing plans by shift",
        "Product: scoring or prioritising features by dragging bars",
      ],
    },
  },
  "drag-line": {
    description:
      "A draggable line chart lets users grab any point on a line and move it up or down. The line redraws as you drag, and the changed values can be read back with the chart API. Here the solid line is wind and solar's share of the world's electricity. The dashed line starts on it, so you can sketch a faster or slower path.",
    bestFor: {
      intro: "Useful when users shape a trend over time by moving points, such as a forecast or a target path.",
      points: [
        "Data: an ordered series, such as months or quarters, where users edit the values",
        "Finance: revenue or cost forecast adjusted by an analyst",
        "Sales: target path across a year",
        "Supply chain: demand projection for the coming periods",
        "Energy: expected load profile through a day",
      ],
    },
  },
  "drag-area": {
    description:
      "A draggable area chart lets users grab points on the top edge of a filled area and move them up or down. The fill follows, and the new values can be read back with the chart API. Here the blue area is the share of the seafloor mapped so far. The orange area is an even path to a full map by 2030, ready to reshape.",
    bestFor: {
      intro: "Best when users plan a quantity over time by dragging, and the filled area helps them see its overall size.",
      points: [
        "Data: an ordered series of positive values that users can edit",
        "Finance: cash flow or spend plan by month",
        "HR: headcount plan across quarters",
        "Operations: production volume plan",
        "Marketing: budget phasing across a campaign",
      ],
    },
  },
  "drag-node": {
    description:
      "A drag node chart draws nodes joined by connectors, and users can drag any node to a new position. The connectors follow, so a crowded layout can be tidied by hand. Here the nodes are the land masses and seven bridges of Königsberg. Drag them anywhere: the connections stay the same, which is the insight that started graph theory.",
    bestFor: {
      intro: "Useful for diagrams of connected things, where the reader benefits from rearranging nodes to follow the links.",
      points: [
        "Data: a set of nodes with labelled connections between them",
        "IT: network or system architecture diagrams",
        "Business: process flows and dependency maps",
        "HR: organisation or reporting structure",
        "Supply chain: links between suppliers and plants",
      ],
    },
  },
  "select-scatter": {
    description:
      "A select scatter chart plots points on two numeric axes, and users drag a box over the chart to pick out a subset. It is built for exploring clusters and outliers, and the selection itself can be the output. Here each point is a meteor shower, placed by its entry speed and its peak rate. Select the fast, busy corner, or the slow showers born of asteroids.",
    bestFor: {
      intro: "Best for exploring a cloud of points, picking out clusters or outliers, and working with the selected group.",
      points: [
        "Data: many points with two numeric measures each, such as x and y values",
        "Sales: accounts by deal size and win rate, picking a segment to review",
        "Quality: parts by two measurements, selecting outliers to inspect",
        "Marketing: customers by spend and frequency, selecting a group to target",
        "Finance: transactions by amount and risk score, selecting those to audit",
      ],
    },
  },
  "drill-down-column": {
    description:
      "A drill-down column chart starts with a summary and opens the detail on click. Selecting a century swaps in its solar eclipses by type, and a Back button returns to the overview. Every level can live in one data source, so readers explore without leaving the chart.",
    bestFor: {
      intro: "Use it when a total raises the question \"what is behind this?\" and the answer has a clear next level.",
      points: [
        "Data: one measure with two or more levels, such as year, quarter and month",
        "Sales: revenue by region, then by store",
        "Finance: cost by department, then by account",
        "Support: tickets by product, then by issue type",
        "Operations: downtime by plant, then by line",
      ],
    },
  },
};
