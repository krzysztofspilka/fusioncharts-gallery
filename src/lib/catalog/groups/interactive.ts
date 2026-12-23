import type { ChartGroup } from "@/lib/catalog/types";

export const interactive: ChartGroup = {
  id: "interactive",
  label: "Interactive",
  items: [
    {
      slug: "drag-column",
      title: "Draggable Column",
      type: "dragcolumn2d",
      packs: ["powercharts"],
      blurb: "Columns the user can drag up or down to change values",
      tags: ["drag", "interactive", "column", "what-if", "planning"],
    },
    {
      slug: "drag-line",
      title: "Draggable Line",
      type: "dragline",
      packs: ["powercharts"],
      blurb: "A line whose points the user can drag to change values",
      tags: ["drag", "interactive", "line", "forecast", "what-if"],
    },
    {
      slug: "drag-area",
      title: "Draggable Area",
      type: "dragarea",
      packs: ["powercharts"],
      blurb: "An area chart whose points the user can drag",
      tags: ["drag", "interactive", "area", "planning", "what-if"],
    },
    {
      slug: "drag-node",
      title: "Drag Node",
      type: "dragnode",
      packs: ["powercharts"],
      blurb: "A network of nodes and connectors users can rearrange",
      tags: ["drag node", "network", "diagram", "connectors", "interactive"],
    },
    {
      slug: "select-scatter",
      title: "Select Scatter",
      type: "selectscatter",
      packs: ["powercharts"],
      blurb: "A scatter plot where users drag a box to select points",
      tags: ["scatter", "selection", "interactive", "outliers", "clusters"],
      phoneAspect: "1/1",
    },
    {
      slug: "drill-down-column",
      title: "Drill-down Column",
      type: "column2d",
      packs: ["charts"],
      variant: "drilldown",
      blurb: "Click a column to open the detail behind it",
      tags: ["drill-down", "LinkedCharts", "interactive", "hierarchy", "exploration"],
      related: ["column-chart", "bar-chart", "multi-level-pie", "sunburst", "tree-map", "waterfall"],
    },
  ],
};
