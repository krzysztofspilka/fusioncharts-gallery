import type { ChartContent } from "@/lib/catalog/types";

export const relationshipContent: Record<string, ChartContent> = {
  "heat-map": {
    description:
      "A heat map encodes a value as colour across a grid of two categories, surfacing patterns that a table of numbers would bury. Ideal for dense matrices like activity by time of day.",
    bestFor: {
      intro: "Best for dense grids where position gives context and colour reveals patterns and gaps at a glance.",
      points: [
        "Data: a value for every combination of two categories, such as a matrix",
        "Web: traffic by day of week and hour",
        "Product: cohort retention by sign-up month",
        "Operations: incident counts by service and week",
        "Analytics: correlation between metrics",
      ],
    },
  },
  "tree-map": {
    description:
      "A tree map nests rectangles sized by value, packing a hierarchy into a fixed space. It trades pinpoint precision for density, making it excellent for spotting the big contributors among many small ones, such as revenue by product and plan.",
    bestFor: {
      intro: "Best for showing how a total divides across many items and nested groups, and where the biggest contributors sit.",
      points: [
        "Data: a hierarchy with a positive size value for each leaf item",
        "Finance: portfolio weighting by sector and holding",
        "Retail: revenue by category and product",
        "IT: disk or storage usage by folder",
        "Marketing: spend by channel and campaign",
      ],
    },
  },
  "sunburst": {
    description:
      "A sunburst chart shows a hierarchy as concentric rings, with the root at the centre and each outer ring a deeper level. The angle of each segment shows its share of its parent, so you can read proportion and structure together. Use it for hierarchies of two to four levels; for a flatter layout with exact comparisons, a tree map or bar chart is easier to read.",
    bestFor: {
      intro: "Best for showing how a whole divides across several levels. Structure and proportion appear in a single view.",
      points: [
        "Data: a hierarchy of two to four levels with a value for each leaf",
        "Finance: expenses by department and team",
        "Retail: sales by region and country",
        "IT: storage by drive and folder",
        "Web: site traffic by section and page",
      ],
    },
  },
  "sankey-diagram": {
    description:
      "A Sankey diagram draws flows as proportionally weighted links between nodes, so it's easy to see where volume concentrates and where it leaks across a multi-stage process. The clearest way to visualise movement through a system.",
    bestFor: {
      intro: "Best for tracing how a quantity moves between stages, and where it concentrates or drops out.",
      points: [
        "Data: one value for each flow between a source and a target node",
        "Marketing: visitors from channel to conversion",
        "Energy: supply sources to end uses",
        "Finance: income streams to spending categories",
        "HR: hiring pipeline from applicants to hires",
      ],
    },
  },
  "chord-diagram": {
    description:
      "A chord diagram arranges entities around a circle and joins them with ribbons. Ribbon width shows the volume between two entities, and it counts in both directions, so you can see how strongly each pair is connected. It suits a moderate number of entities with many cross-links. For one-way flows through stages, a Sankey diagram is usually clearer.",
    bestFor: {
      intro: "Best for showing how strongly a set of entities connect to each other, when flows run in both directions.",
      points: [
        "Data: a matrix of volumes between a handful of entities",
        "Trade: imports and exports between countries or regions",
        "Migration: movement of people between cities",
        "Telecom: call volume between regions",
        "Business: shared customers between product lines",
      ],
    },
  },
  "radar": {
    description:
      "A radar (spider) chart plots several variables on axes radiating from a centre, so each series forms a shape you can compare at a glance. Useful for multi-attribute profiles and scorecards.",
    bestFor: {
      intro: "Best for comparing the overall profile of items across several attributes that share a scale.",
      points: [
        "Data: several items each scored on five to ten attributes with a common scale",
        "HR: skills assessment of a candidate against a role profile",
        "Product: feature ratings across competing products",
        "Sports: player attributes compared across players",
        "Quality: supplier scorecards across criteria",
      ],
    },
  },
  "marimekko": {
    description:
      "A Marimekko chart encodes two dimensions at once: column width shows one share and segment height another, so market structure and segment mix read together in a single frame. It works best with a small number of columns and segments.",
    bestFor: {
      intro: "Best for showing two levels of share at once, such as segment size and the mix inside each segment.",
      points: [
        "Data: two categorical dimensions with a value for each combination",
        "Strategy: market share by region and competitor",
        "Retail: revenue by store type and product category",
        "Finance: portfolio by asset class and holding",
        "Marketing: customer segments by size and product mix",
      ],
    },
  },
};
