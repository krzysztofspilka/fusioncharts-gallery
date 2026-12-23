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
  "gantt-with-dependencies": {
    description:
      "This Gantt chart draws a line from each task to the one that waits for it, and marks key dates with a milestone. It shows more than when work happens: it shows which delays will push other work back.",
    bestFor: {
      intro: "Use it when tasks have to happen in order and a late one affects the rest.",
      points: [
        "Data: tasks with start and end dates, plus the links between them",
        "Construction: permits, groundwork, building and handover",
        "Software: design, build, test and release",
        "Events: booking, promotion, setup and opening day",
        "Manufacturing: tooling, trial run and full production",
      ],
    },
  },
  "draggable-gantt": {
    description:
      "A draggable Gantt lets people move a task to new dates by dragging its bar. The tooltip shows the new dates as the bar moves, and the chart sends events that an app can use to save the change.",
    bestFor: {
      intro: "Use it when the schedule is still being worked out and people need to try different dates.",
      points: [
        "Data: tasks with start and end dates that users may change",
        "Projects: planning sessions with the whole team",
        "Staffing: moving assignments between weeks",
        "Production: shifting jobs around maintenance",
        "Marketing: lining up campaign dates",
      ],
    },
  },
  "gantt-with-progress": {
    description:
      "This Gantt chart fills each bar by how much of the task is done and prints the percentage above it. The schedule becomes a status report: it shows what is finished, what is under way and what has not started.",
    bestFor: {
      intro: "Use it in status meetings to compare progress with the plan.",
      points: [
        "Data: tasks with dates and a completion percentage",
        "Projects: weekly status for the whole team",
        "Construction: progress by stage of work",
        "Software: features under way in a release",
        "Training: modules completed by a group",
      ],
    },
  },
  "gantt-with-non-working-days": {
    description:
      "This Gantt chart shades the days off across the plan and draws a line at today's date. Readers see which days carry no work, and which tasks should already be done or under way.",
    bestFor: {
      intro: "Use it when work stops on some days and the schedule has to allow for it.",
      points: [
        "Data: tasks with dates, plus the days off",
        "Projects: schedules that run across public holidays",
        "Construction: site work that pauses at weekends",
        "Retail: campaigns around bank holidays",
        "Support: rotas that skip days off",
      ],
    },
  },
  "gantt-with-baseline": {
    description:
      "This Gantt chart draws each task twice: a thin bar for the original plan and a full bar for what actually happened. The gap between them shows where the schedule slipped, and by how much.",
    bestFor: {
      intro: "Use it to review a project against the plan it started with.",
      points: [
        "Data: planned and actual dates for each task",
        "Projects: progress reviews with sponsors",
        "Construction: delays against the signed schedule",
        "Software: releases against the roadmap",
        "Events: preparation against the original timeline",
      ],
    },
  },
  "gantt-with-task-table": {
    description:
      "This Gantt chart adds columns next to the task names, as a project plan in a spreadsheet would. Readers find the owner and length of each task without hovering, while the bars keep the timing in view.",
    bestFor: {
      intro: "Use it when the schedule is also where people look for who does what.",
      points: [
        "Data: tasks with dates plus columns such as owner and length",
        "Projects: team plans shared in meetings",
        "IT: change schedules with an owner for each step",
        "Agencies: client work across several people",
        "Facilities: maintenance with the team responsible",
      ],
    },
  },
  "gantt-with-critical-path": {
    description:
      "The critical path is the chain of tasks with no room to slip: a day lost on any of them moves the end date. This chart draws that chain in a strong color, and shows the slack on other tasks as a pale extension of their bars.",
    bestFor: {
      intro: "Use it to decide where extra people or time will actually bring the end date forward.",
      points: [
        "Data: tasks with dates, the links between them and the slack on each",
        "Projects: deciding which delays matter",
        "Construction: protecting the handover date",
        "Software: planning a release with a fixed date",
        "Events: keeping opening day on time",
      ],
    },
  },
  "gantt-with-work-breakdown": {
    description:
      "This Gantt chart numbers every task by its place in the plan, as a work breakdown structure does. Each phase gets a bold row and a thin bar that spans its tasks. A table beside the bars holds the details of every task, so the plan reads like a spreadsheet with a timeline attached.",
    bestFor: {
      intro: "Use it when the plan is shared as a document and people look for numbers as well as bars.",
      points: [
        "Data: numbered tasks with dates and an owner",
        "Projects: plans signed off by a client",
        "Construction: work packages by trade",
        "IT: release plans with sign-off steps",
        "Events: preparation by team",
      ],
    },
  },
  "gantt-with-summary-tasks": {
    description:
      "This Gantt chart shows a full schedule. Each phase has a summary bar over its tasks, and diamonds mark the milestones. Arrows show which task waits for which, and the fill in each bar shows how much is done. A line marks today.",
    bestFor: {
      intro: "Use it to show where a project stands against its plan.",
      points: [
        "Data: tasks grouped in phases, with links between them",
        "Projects: weekly status reports",
        "Product: release plans",
        "Construction: phases on site",
        "Consulting: client work by stage",
      ],
    },
  },
  "scrollable-gantt": {
    description:
      "A scrollable Gantt shows a long plan through a window of twelve days. Scroll bars move the view across the days and down the task list, and any bar can be dragged to new dates. The chart stays readable however many tasks the plan holds.",
    bestFor: {
      intro: "Use it for long plans that would be too dense to show at once.",
      points: [
        "Data: many tasks over several months",
        "Projects: large plans across several teams",
        "Manufacturing: production schedules",
        "Media: content calendars",
        "Education: course timetables",
      ],
    },
  },
  "serpentine-timeline": {
    description:
      "A serpentine timeline folds a long period into a winding path. Events follow the line in order, turning at the end of each row, so many milestones fit on one screen without a scrollbar.",
    bestFor: {
      intro: "Use it to tell a story with many milestones in a limited space.",
      points: [
        "Data: a list of events in order",
        "Company: history from founding to today",
        "Product: releases and major features",
        "Projects: phases and key decisions",
        "Education: events in a period of history",
      ],
    },
  },
  "network-waterfall": {
    description:
      "Each bar is one file or request, placed at the moment it started. Its colours split the time into phases, from connecting to downloading. Long bars and late starts show where a page loses time.",
    bestFor: {
      intro: "Use it to find slow or blocked steps in a sequence.",
      points: [
        "Data: a start time and phase lengths",
        "Web: page load analysis",
        "DevOps: steps in a build",
        "APIs: slow requests",
        "Operations: phases of an order",
      ],
    },
  },
};
