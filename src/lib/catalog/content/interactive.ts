import type { ChartContent } from "@/lib/catalog/types";

export const interactiveContent: Record<string, ChartContent> = {
  "drag-column": {
    description:
      "A draggable column chart looks like a standard column chart, but each column can be dragged up or down to change its value. The chart updates as you drag, and the new values can be read back with the chart API. It turns a chart into an input: users can try out a plan or forecast visually instead of typing numbers into a table.",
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
      "A draggable line chart lets users grab any point on a line and move it up or down. The line redraws as you drag, and the changed values can be read back with the chart API. It is a natural fit for shaping a trend, such as a forecast or target curve, where dragging a point is easier than typing a number for each period.",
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
      "A draggable area chart lets users grab points on the top edge of a filled area and move them up or down. The fill follows, and the new values can be read back with the chart API. It suits input where the size of a quantity over time matters, such as a volume or budget plan, and gives the plan more visual weight than a draggable line.",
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
      "A drag node chart draws nodes joined by connectors, and users can drag any node to a new position. The connectors follow, so a crowded layout can be tidied by hand until the relationships are easy to read. It suits diagrams where layout is a choice, such as a network or a process map, and where a fixed automatic layout would not suit every viewer.",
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
      "A select scatter chart plots points on two numeric axes, and users drag a selection box over the chart to pick out a subset. It is built for exploring clusters and outliers: select the group you are curious about and act on it. Choose it over a plain scatter plot when the selection itself is the output, such as a segment to review or export.",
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
};
