import type { ChartContent } from "@/lib/catalog/types";

export const projectContent: Record<string, ChartContent> = {
  "gantt": {
    description:
      "A Gantt chart lays tasks along a time axis grouped by workstream. Durations and overlaps are obvious at a glance. The backbone of any project or roadmap view, and the clearest way to show what runs in parallel.",
    bestFor: {
      intro: "Best for planning and tracking work across time, where tasks overlap and depend on each other.",
      points: [
        "Data: tasks with start and end dates, grouped by workstream or owner",
        "Project management: delivery plans with milestones and dependencies",
        "Product: release and roadmap planning",
        "Construction: build phases and handover dates",
        "Operations: maintenance schedules",
      ],
    },
  },
};
