import type { ChartGroup } from "@/lib/catalog/types";

export const relationship: ChartGroup = {
  id: "relationship",
  label: "Relationship & Hierarchy",
  items: [
    {
      slug: "heat-map",
      title: "Heat Map",
      type: "heatmap",
      packs: ["powercharts"],
      blurb: "Density across a two-dimensional grid",
      tags: ["matrix", "density", "two-dimensional", "color scale", "patterns"],
    },
    {
      slug: "tree-map",
      title: "Tree Map",
      type: "treemap",
      packs: ["treemap"],
      blurb: "Nested rectangles sized by value",
      tags: ["hierarchy", "nested", "proportion", "space-filling", "drill-down"],
    },
    {
      slug: "sunburst",
      title: "Sunburst",
      type: "sunburst",
      packs: ["powercharts"],
      blurb: "Concentric rings for a multi-level hierarchy",
      tags: ["hierarchy", "radial", "part-to-whole", "drill-down", "nested"],
    },
    {
      slug: "sankey-diagram",
      title: "Sankey Diagram",
      type: "sankey",
      packs: ["powercharts"],
      blurb: "Flow and proportion between stages",
      tags: ["flow", "proportion", "nodes & links", "funnel", "movement"],
    },
    {
      slug: "chord-diagram",
      title: "Chord Diagram",
      type: "chord",
      packs: ["powercharts"],
      blurb: "Flows between entities around a circle",
      tags: ["chord", "relationships", "flows", "network", "matrix"],
    },
    {
      slug: "radar",
      title: "Radar",
      type: "radar",
      packs: ["powercharts"],
      blurb: "Compare profiles across many axes",
      tags: ["radar", "spider", "multi-axis", "profile", "scorecard"],
    },
    {
      slug: "marimekko",
      title: "Marimekko",
      type: "marimekko",
      packs: ["charts"],
      blurb: "Two-dimensional part-to-whole",
      tags: ["marimekko", "mekko", "two-dimensional", "market share"],
    },
  ],
};
