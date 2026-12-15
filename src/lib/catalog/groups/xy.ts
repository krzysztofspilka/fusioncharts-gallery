import type { ChartGroup } from "@/lib/catalog/types";

export const xy: ChartGroup = {
  id: "xy",
  label: "XY & Distribution",
  items: [
    {
      slug: "scatter-plot",
      title: "Scatter Plot",
      type: "scatter",
      packs: ["charts"],
      blurb: "Relationship between two measures",
      tags: ["correlation", "distribution", "x-y", "relationship", "outliers"],
    },
    {
      slug: "bubble-chart",
      title: "Bubble Chart",
      type: "bubble",
      packs: ["charts"],
      blurb: "Two axes plus bubble size",
      tags: ["three-dimensional", "x-y-size", "portfolio", "relationship"],
    },
    {
      slug: "zoom-scatter",
      title: "Zoom Scatter",
      type: "zoomscatter",
      packs: ["zoomscatter"],
      blurb: "Multi-series scatter with drag-to-zoom",
      tags: ["scatter", "zoom", "correlation", "multi-series", "distribution", "outliers"],
    },
    {
      slug: "box-plot",
      title: "Box and Whisker",
      type: "boxandwhisker2d",
      packs: ["powercharts"],
      blurb: "Distribution: median, quartiles, range",
      tags: ["distribution", "quartiles", "median", "spread", "statistics"],
    },
    {
      slug: "error-bar",
      title: "Error Bar",
      type: "errorbar2d",
      packs: ["powercharts"],
      blurb: "Point estimates with confidence-interval whiskers",
      tags: ["error bar", "confidence interval", "A/B test", "uncertainty", "statistics"],
    },
    {
      slug: "error-line",
      title: "Error Line",
      type: "errorline",
      packs: ["powercharts"],
      blurb: "A trend line with error bars at each point",
      tags: ["error line", "uncertainty", "confidence interval", "trend", "statistics"],
    },
    {
      slug: "error-scatter",
      title: "Error Scatter",
      type: "errorscatter",
      packs: ["powercharts"],
      blurb: "Scatter points with horizontal and vertical error bars",
      tags: ["error scatter", "uncertainty", "x-y", "error bars", "statistics"],
    },
  ],
};
