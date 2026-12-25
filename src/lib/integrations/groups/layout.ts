import { ADD } from "@/lib/integrations/groups/add";
import type { IntegrationGroup } from "@/lib/integrations/types";

export const LAYOUT: IntegrationGroup = {
  id: "layout",
  title: "Layout",
  tint: "orange",
  items: [
    {
      slug: "dnd-kit",
      name: "dnd-kit",
      line: "Drag chart tiles into your own order",
      kind: "live",
      docs: "https://dndkit.com/legacy/presets/sortable/overview/",
      install: `${ADD} @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`,
      try: "Drag a tile by its handle.",
      steps: ["Each tile has a handle, so the charts keep their own clicks and tooltips.", "On a keyboard, Space picks a tile up and the arrow keys move it."],
      files: ["SortableTiles.tsx"],
    },
    {
      slug: "resizable-panels",
      name: "react-resizable-panels",
      line: "Charts refit as you drag the divider",
      kind: "live",
      docs: "https://react-resizable-panels.vercel.app/",
      install: `${ADD} react-resizable-panels`,
      try: "Drag a divider, or focus it and use the arrow keys.",
      steps: ["Each chart has a height of `100%`, so it fills its panel.", "FusionCharts redraws when its panel changes size, so there is no resize code to write."],
      files: ["ResizableCharts.tsx"],
    },
  ],
};
