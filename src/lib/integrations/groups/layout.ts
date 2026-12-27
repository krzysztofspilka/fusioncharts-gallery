import { ADD } from "@/lib/integrations/groups/add";
import type { IntegrationGroup } from "@/lib/integrations/types";

export const LAYOUT: IntegrationGroup = {
  id: "layout",
  title: "Layout",
  tint: "green",
  items: [
    {
      slug: "dnd-kit",
      name: "dnd-kit",
      line: "Chart tiles to drag into a new order",
      kind: "live",
      docs: "https://dndkit.com/legacy/presets/sortable/overview/",
      install: `${ADD} @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`,
      steps: ["Each tile has a handle, so clicks and tooltips on the charts continue to work.", "On a keyboard, the Space key picks up a tile and the arrow keys move it."],
      files: ["SortableTiles.tsx"],
    },
    {
      slug: "resizable-panels",
      name: "react-resizable-panels",
      line: "Charts that refit when a divider moves",
      kind: "live",
      docs: "https://react-resizable-panels.vercel.app/",
      install: `${ADD} react-resizable-panels`,
      steps: ["Each chart has a height of `100%`, so the chart fills its panel.", "FusionCharts redraws a chart when its panel changes size, so no resize code is necessary."],
      files: ["ResizableCharts.tsx"],
    },
  ],
};
