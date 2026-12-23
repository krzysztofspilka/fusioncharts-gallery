import type { ChartContent } from "@/lib/catalog/types";

export const combinationContent: Record<string, ChartContent> = {
  "combination-chart": {
    description:
      "A combination chart mixes geometries in one plot, so two related stories share a single frame. Here columns count the kākāpō chicks of each breeding season, and a line follows the whole population. Use it to pair a measured quantity with a total or a target, without asking the reader to compare two separate charts.",
    bestFor: {
      intro: "Best for pairing different kinds of measure that share a unit, such as actual results against a target or forecast.",
      points: [
        "Data: two or three related measures with one shared unit and category axis",
        "Sales: monthly revenue columns against a target line",
        "Finance: actual spend against budget",
        "Operations: units produced against planned capacity",
        "Retail: sales against last year's average",
      ],
    },
  },
  "dual-axis": {
    description:
      "A dual-axis (secondary-Y) combination chart plots two measures with different units on one canvas. Here new electric cars, counted in thousands, read against the left axis, while their share of all new cars reads against a percentage axis on the right. Marking the line dataset secondary keeps a small rate and a large count legible together, instead of one flattening the other. It is the standard view for relating a volume to a ratio over the same periods.",
    bestFor: {
      intro: "Best for relating a volume to a rate, or any two measures in different units, over the same categories or periods.",
      points: [
        "Data: two measures with different units or scales over the same categories",
        "Marketing: ad spend columns with a conversion rate line",
        "Sales: revenue with profit margin percentage",
        "E-commerce: order count with average order value",
        "Support: ticket volume with satisfaction score",
      ],
    },
  },
  "combination-3d": {
    description:
      "A 3D combination chart mixes columns and lines on one shared y-axis, drawn with a three-dimensional look. Each series can use its own plot type, so measured values and targets sit in a single frame. Here the columns count each season's kākāpō chicks and the pale area the older birds. The line is the population they make together. The 3D styling adds depth but can make exact values harder to read, so use the 2D version when precision matters.",
    bestFor: {
      intro: "Best for presentation views that combine columns and lines on one scale and benefit from a 3D look.",
      points: [
        "Data: several related series with one shared unit and category axis",
        "Sales: revenue columns with a target line",
        "Finance: actuals against forecast by quarter",
        "Operations: output against capacity by plant",
        "Executive reporting: headline KPIs in a slide-ready view",
      ],
    },
  },
  "dual-axis-3d": {
    description:
      "A 3D dual-axis combination chart mixes plot types and gives some series a secondary y-axis, so measures with different units or scales can share a plot. Primary series read against the left axis and secondary series against the right. The 3D styling adds depth but can reduce precision, so use the 2D version when exact reading matters.",
    bestFor: {
      intro: "Best for showing two measures with different units together in a presentation-style 3D view.",
      points: [
        "Data: two measures in different units over the same categories",
        "Sales: revenue columns with profit margin on a second axis",
        "Marketing: spend with conversion rate",
        "Operations: output volume with defect rate",
        "Executive reporting: a volume and a ratio on one slide",
      ],
    },
  },
  "column-line-3d": {
    description:
      "This chart draws 3D columns for one or more series and overlays a line for another on the same y-axis. The columns show measured values per category, and the line carries a target or trend. The 3D look adds depth but makes exact reading harder, so prefer the 2D combination chart when precision is the priority.",
    bestFor: {
      intro: "Best for comparing category totals with a target or trend line on the same scale, in a 3D presentation style.",
      points: [
        "Data: category values with one related line series in the same unit",
        "Sales: revenue by region with a target line",
        "Finance: quarterly cost with a budget line",
        "Operations: output by shift with a rolling average",
        "Retail: store sales with a company average",
      ],
    },
  },
  "column-line-3d-dual-axis": {
    description:
      "This chart draws 3D columns against the primary y-axis and a line against a secondary axis on the right. The two axes let you combine measures with different units, such as a volume and a percentage. The 3D look adds depth but makes exact reading harder, so prefer the 2D dual-axis chart when precision is the priority.",
    bestFor: {
      intro: "Best for pairing a volume with a rate or ratio in a 3D view, each on its own scale.",
      points: [
        "Data: a volume measure and a ratio or rate measure by category",
        "Marketing: leads by channel with conversion rate",
        "Sales: units sold with average discount",
        "Operations: output volume with defect rate",
        "Finance: revenue with margin percentage",
      ],
    },
  },
  "stacked-column-line": {
    description:
      "This chart stacks several series into columns, so each column shows a total and its parts, and overlays a line on the same y-axis. The line commonly carries a target or a related total. It lets you read composition and a benchmark in one frame. Here each column stacks the games won with White and with Black in a world chess title match, and the line counts the draws. Because everything shares one scale, use the dual-axis version when the line uses a different unit.",
    bestFor: {
      intro: "Best for showing the make-up of a total by category alongside a target or trend in the same unit.",
      points: [
        "Data: additive series per category plus one line in the same unit",
        "Sales: revenue by product line stacked, with a target line",
        "Finance: cost components stacked, with a budget line",
        "Operations: output by shift stacked, with planned capacity",
        "HR: headcount by role stacked, with approved headcount",
      ],
    },
  },
  "stacked-column-line-dual-axis": {
    description:
      "This chart stacks several series into columns on the primary y-axis and plots a line against a secondary axis. It shows how a total is built up while relating it to a measure in a different unit or scale. Use it when the line is a rate or ratio that would be flattened on the same axis as the columns.",
    bestFor: {
      intro: "Best for showing the make-up of a total alongside a measure with a different unit, such as a rate or percentage.",
      points: [
        "Data: additive series per category plus a measure in a different unit",
        "Sales: revenue by product stacked, with profit margin",
        "Marketing: leads by source stacked, with conversion rate",
        "Operations: output by line stacked, with defect rate",
        "Finance: cost by type stacked, with cost as a share of revenue",
      ],
    },
  },
  "stacked-column-3d-line": {
    description:
      "This chart stacks series into 3D columns and overlays a line on the same y-axis. Each column shows a total and its parts, and the line carries a target or a related total. It draws the same chess title matches as the 2D version. The 3D look adds depth but reduces precision, so prefer the 2D version when exact comparison matters.",
    bestFor: {
      intro: "Best for presentation views of a total's composition alongside a target or trend in the same unit.",
      points: [
        "Data: additive series per category plus one line in the same unit",
        "Sales: revenue by product stacked, with a target line",
        "Finance: spend by department stacked, with a budget line",
        "Operations: units by plant stacked, with capacity",
        "Retail: sales by category stacked, with prior-year average",
      ],
    },
  },
  "stacked-column-3d-line-dual-axis": {
    description:
      "This chart stacks series into 3D columns on the primary y-axis and plots a line on a secondary axis. It shows composition of a total together with a measure in a different unit or scale. The 3D look adds depth but reduces precision, so prefer the 2D version when exact comparison matters.",
    bestFor: {
      intro: "Best for showing a total's composition together with a rate or ratio in a 3D presentation view.",
      points: [
        "Data: additive series per category plus a measure in a different unit",
        "Sales: revenue by product stacked, with margin percentage",
        "Marketing: leads by source stacked, with conversion rate",
        "Operations: output by line stacked, with defect rate",
        "Finance: cost by type stacked, with cost per unit",
      ],
    },
  },
  "stacked-area-line-dual-axis": {
    description:
      "This chart stacks several series as filled areas on the primary y-axis and plots a line against a secondary axis. The stacked area shows how a total and its parts change over time, while the line adds a measure in a different unit. Use it for continuous time series where cumulative volume and a rate need to be read together.",
    bestFor: {
      intro: "Best for time series where the make-up of a total and a measure in another unit need to be read together.",
      points: [
        "Data: additive series over time plus a measure in a different unit",
        "Marketing: sessions by channel stacked, with conversion rate",
        "Energy: generation by source stacked, with price per unit",
        "Operations: requests by service stacked, with error rate",
        "Finance: revenue by segment stacked, with margin percentage",
      ],
    },
  },
  "stacked-grouped-column-line": {
    description:
      "This chart groups stacked columns into clusters within each category, so you can compare several stacks side by side, and adds a line on a secondary y-axis. Here each decade shows a stack for each science prize, split into women and men, with women's share on the right axis. It suits comparisons where both composition and grouping matter.",
    bestFor: {
      intro: "Best for comparing several stacked totals side by side within each category, with a rate or ratio on a second axis.",
      points: [
        "Data: additive series in two or more stack groups per category, plus a line measure",
        "Finance: actual versus budget stacks by quarter, with margin",
        "Sales: this year versus last year stacks by region, with growth rate",
        "Operations: planned versus actual output stacks, with defect rate",
        "HR: headcount stacks by site and year, with attrition rate",
      ],
    },
  },
  "stacked-grouped-column-spline": {
    description:
      "This chart groups stacked columns into clusters within each category and adds a smooth spline on a secondary y-axis. It shows composition and side-by-side comparison, with a continuous measure in a different unit drawn as a curve. Use it when the secondary measure changes gradually, and the line version when straight segments are better.",
    bestFor: {
      intro: "Best for side-by-side stacked comparisons with a smoothly changing secondary measure on its own axis.",
      points: [
        "Data: additive series in two or more stack groups per category, plus a smooth measure",
        "Energy: generation by source for two years, with demand curve",
        "Sales: stacks by region and year, with average price",
        "Operations: output stacks by plan and actual, with utilisation",
        "Finance: cost stacks by year and department, with inflation rate",
      ],
    },
  },
  "dual-axis-spline": {
    description:
      "This chart draws several series as smooth curves, with some series on a primary y-axis and others on a secondary axis. It lets you compare the shape and timing of measures that have different units or scales, such as temperature and sales. The curves are interpolated, so use straight lines when exact in-between values matter.",
    bestFor: {
      intro: "Best for comparing the timing of two continuous measures in different units, such as a volume and a rate.",
      points: [
        "Data: two sets of continuous series with different units over one time axis",
        "Retail: temperature against ice cream sales",
        "Energy: demand against price",
        "Health: heart rate against activity level",
        "Marketing: traffic against conversion rate",
      ],
    },
  },
  "multi-axis-line": {
    description:
      "A multi-axis line chart gives each measure its own y-axis and scale, so series with different units and ranges can share a time axis without one flattening another. It is useful for seeing whether measures rise and fall together. Because each axis has its own scale, judge the timing of the lines rather than their height, and keep the number of axes small.",
    bestFor: {
      intro: "Best for comparing the timing and shape of three or more measures that use different units or ranges.",
      points: [
        "Data: three or more measures with different units over one time axis",
        "Finance: a stock's price and trading volume",
        "Operations: temperature and pressure from a process",
        "Health: heart rate and blood pressure",
        "Marketing: traffic and conversion rate",
      ],
    },
  },
};
