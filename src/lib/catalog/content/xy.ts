import type { ChartContent } from "@/lib/catalog/types";

export const xyContent: Record<string, ChartContent> = {
  "scatter-plot": {
    description:
      "A scatter plot maps two measures to the x and y axes. It reveals correlation and outliers that aggregates hide. It's the first chart to reach for when you're asking whether two variables move together — and where the exceptions are.",
    bestFor: {
      intro: "Best for testing whether two measures move together and for spotting clusters and outliers across many observations.",
      points: [
        "Data: many observations, each with two numeric measures",
        "Marketing: ad spend against leads generated",
        "Sales: deal size against sales cycle length",
        "HR: tenure against salary",
        "Product: session length against purchases",
      ],
    },
  },
  "bubble-chart": {
    description:
      "A bubble chart extends the scatter plot with a third measure encoded as marker size, so each point carries a position and a magnitude at once. Perfect for portfolio-style views where you weigh two trade-offs against a volume, such as spend against ROI sized by reach.",
    bestFor: {
      intro: "Best for comparing items on two measures while a third, such as size or volume, shows how much each one matters.",
      points: [
        "Data: items with two numeric axis values and one size value",
        "Finance: risk against return, sized by position",
        "Marketing: spend against ROI, sized by reach",
        "Sales: deal count against win rate, sized by revenue",
        "Public sector: income against life expectancy, sized by population",
      ],
    },
  },
  "zoom-scatter": {
    description:
      "Zoom Scatter plots two measures as x/y points across several colour-coded series and lets you drag-select any region to zoom in, then reset — built for dense point clouds that a static scatter would smear into an unreadable blob. Each series renders as a separate cluster (here, customer cohorts of monthly spend versus conversion), so you can spot correlation and outliers while still drilling into a crowded corner of the plot.",
    bestFor: {
      intro: "Best for dense point clouds with several groups, where users need to zoom into a crowded area to see individual points.",
      points: [
        "Data: hundreds or thousands of x/y points across several series",
        "Marketing: spend against conversion by customer segment",
        "Science: measurement readings from several experiments",
        "IoT: sensor readings from several device types",
        "Finance: price against volume across many instruments",
      ],
    },
  },
  "box-plot": {
    description:
      "A box-and-whisker plot summarises a distribution through its median and quartiles, so you can compare spread and skew across groups, not just averages. Essential for understanding variability, and a better choice than a column chart of averages when outliers matter.",
    bestFor: {
      intro: "Best for comparing how values are spread across groups, including the median and outliers.",
      points: [
        "Data: many raw values per group, summarised as quartiles and range",
        "Operations: delivery times by carrier",
        "HR: salary spread by job level",
        "Quality: part measurements by production line",
        "Education: exam scores by class",
      ],
    },
  },
  "error-bar": {
    description:
      "An error-bar chart plots a point estimate for each category and draws a whisker showing its uncertainty, such as a confidence interval, so you can see not just which value is highest but whether the difference is statistically meaningful. Each point carries its own error magnitude, making it the standard view for A/B/n experiment results or any metric reported with a margin of error. Overlapping whiskers immediately flag when two variants are not reliably different.",
    bestFor: {
      intro: "Best for presenting estimates together with their uncertainty, so readers can judge whether differences are meaningful.",
      points: [
        "Data: one estimate per category with a margin of error",
        "Product: A/B test conversion rate by variant",
        "Science: lab measurements with tolerance",
        "Research: survey results with margin of error",
        "Engineering: benchmark timings with run-to-run variation",
      ],
    },
  },
  "error-line": {
    description:
      "An error line chart plots a line over time or categories and adds an error band or whisker at each point to show uncertainty. You read the line for the trend and the whiskers for how reliable each value is. Use it instead of a plain line when each point is an estimate, such as a forecast with a margin.",
    bestFor: {
      intro: "Best for showing a trend where every point carries a margin of error, so readers can judge how firm the trend is.",
      points: [
        "Data: a series over time or categories, each point with an upper and lower error value",
        "Science: repeated measurements over time with standard deviation",
        "Finance: forecast with confidence range by month",
        "Research: survey tracking results with margin of error",
        "Quality: process mean with variation by batch",
      ],
    },
  },
  "error-scatter": {
    description:
      "An error scatter chart plots points on x and y axes and draws error bars in both directions, showing the uncertainty in each measure. Use it when both coordinates are estimates, so you can see whether apparent clusters or correlations hold up once the margins are considered. It is a standard view for experimental data.",
    bestFor: {
      intro: "Best for comparing two uncertain measures at once, where the margin in both x and y affects the conclusion.",
      points: [
        "Data: x/y points, each with an error value for both axes",
        "Science: paired lab measurements with tolerance on each",
        "Engineering: calibration readings against reference values",
        "Research: group means on two outcomes with intervals",
        "Quality: measured against specified dimensions with tolerance",
      ],
    },
  },
};
