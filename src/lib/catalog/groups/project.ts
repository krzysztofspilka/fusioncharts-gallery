import type { ChartGroup } from "@/lib/catalog/types";

export const project: ChartGroup = {
  id: "project",
  label: "Project",
  items: [
    {
      slug: "gantt",
      title: "Gantt Chart",
      type: "gantt",
      packs: ["gantt"],
      blurb: "Tasks and milestones on a timeline",
      tags: ["gantt", "project", "timeline", "schedule", "roadmap"],
    },
  ],
};
