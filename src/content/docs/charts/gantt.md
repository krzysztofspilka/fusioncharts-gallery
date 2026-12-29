---
title: Gantt chart
line: Plan a project on a timeline
search: Gantt charts with linked tasks in JavaScript
description: Plan a project on a timeline, with links between the tasks and a table beside them. Long projects can scroll.
---

A Gantt chart shows the tasks of a project as bars on a timeline. Each bar runs from the start date of a task to its end date. You see when each task happens and which tasks run at the same time.

This page shows you how to build a Gantt chart and add details to it, such as links between tasks or a table beside the rows. Most examples show one project, NASA's Artemis II flight around the Moon in 2026.

```js example title="A project in seven steps" height=440 try="Names above the bars = showTaskLabels: 0|1" try="Rounded ends = taskBarRoundRadius: 0|5|12"
{
  type: "gantt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Artemis II, from the launch pad to the Moon",
      dateFormat: "yyyy-mm-dd",
      outputDateFormat: "ddds mnl yyyy",
      showTaskLabels: 0,
      taskBarRoundRadius: 5,
      ganttWidthPercent: 72,
    },
    categories: [
      {
        category: [
          { start: "2026-01-01", end: "2026-02-01", label: "Jan" },
          { start: "2026-02-01", end: "2026-03-01", label: "Feb" },
          { start: "2026-03-01", end: "2026-04-01", label: "Mar" },
          { start: "2026-04-01", end: "2026-05-01", label: "Apr" },
        ],
      },
    ],
    processes: {
      headerText: "Step",
      align: "left",
      process: [{ id: "1", label: "On the pad" }, { id: "2", label: "Fuel test 1" }, { id: "3", label: "New seals" }, { id: "4", label: "Fuel test 2" }, { id: "5", label: "Repair" }, { id: "6", label: "Countdown" }, { id: "7", label: "Flight" }],
    },
    tasks: {
      task: [
        { processId: "1", label: "Rollout and checks", start: "2026-01-17", end: "2026-01-31", color: "#3E92F0" },
        { processId: "2", label: "First fuel test", start: "2026-01-31", end: "2026-02-04", color: "#8A6EFF" },
        { processId: "3", label: "New seals", start: "2026-02-04", end: "2026-02-17", color: "#C99A1E" },
        { processId: "4", label: "Second fuel test", start: "2026-02-17", end: "2026-02-20", color: "#12C0DE" },
        { processId: "5", label: "Helium repair", start: "2026-02-25", end: "2026-03-20", color: "#F0722A" },
        { processId: "6", label: "Pad work, countdown", start: "2026-03-20", end: "2026-04-01", color: "#F0507A" },
        { processId: "7", label: "Around the Moon", start: "2026-04-01", end: "2026-04-11", color: "#1FBD87" },
      ],
    },
  },
}
```

Point at a bar to read its dates. The empty days between the second fuel test and the repair are a gap in the project.

## When to use a Gantt chart

Use a Gantt chart when both the start and the end of each item matter. Besides project plans, it suits work shifts and room bookings.

| Your data | Use instead |
| --- | --- |
| How long each task took, but not when | A [bar chart](/docs/charts/column-and-bar) |
| Measurements over time | A [line chart](/docs/charts/line-and-area) or [FusionStock](/docs/fusionstock) |
| Amounts that flow from step to step | A [Sankey diagram](/docs/charts/sankey) |
| A plan that readers should change | A [draggable Gantt](/demos/charts/draggable-gantt) |

A plan with more than about twenty rows is hard to read. Show one phase at a time, or let the chart [scroll](#scroll-a-long-project).

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The Gantt chart is in the module `fusioncharts/gantt`, which you load after the main one.

## Build a Gantt chart

1. **Set the type** to `gantt`.
2. **Say how your dates are written.** Set `dateFormat` in `chart`, such as `yyyy-mm-dd`. Every date in the data uses this format.
3. **Draw the timeline.** In `categories`, add one heading for each period. A heading has a `start` and an `end`, and its text is the `label`.
4. **Name the rows.** In `processes`, give each row an `id` and a `label`.
5. **Add the bars.** In `tasks`, give each task a `start` and an `end`. Write the `id` of its row into `processId`.

This program draws the first three steps of the project:

```js program title="A first Gantt chart"
{
  type: "gantt",
  dataSource: {
    chart: {
      caption: "Artemis II before the launch",
      dateFormat: "yyyy-mm-dd",
      theme: "nova-light",
    },
    categories: [
      {
        category: [
          { start: "2026-01-01", end: "2026-02-01", label: "January" },
          { start: "2026-02-01", end: "2026-03-01", label: "February" },
        ],
      },
    ],
    processes: {
      process: [
        { id: "pad", label: "On the pad" },
        { id: "test", label: "Fuel test" },
        { id: "seals", label: "New seals" },
      ],
    },
    tasks: {
      task: [
        { processId: "pad", start: "2026-01-17", end: "2026-01-31" },
        { processId: "test", start: "2026-01-31", end: "2026-02-04" },
        { processId: "seals", start: "2026-02-04", end: "2026-02-17" },
      ],
    },
  },
}
```

You see three rows with one bar each, below the names of the months. If the rows appear without bars, check that each `processId` matches the `id` of a row and that the dates match `dateFormat`. If the box says "Chart type not supported", load `fusioncharts/gantt`.

## The parts of a Gantt chart

A Gantt chart needs a timeline, and rows with tasks in them. All the other parts are optional.

```js parts title="The parts of a Gantt chart" height=470
{
  type: "gantt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Artemis II in 2026",
      dateFormat: "yyyy-mm-dd",
      taskBarRoundRadius: 5,
      ganttWidthPercent: 66,
      legendCaption: "Kind of work",
    },
    categories: [
      { category: [{ start: "2026-01-12", end: "2026-04-16", label: "2026" }] },
      {
        category: [
          { start: "2026-01-12", end: "2026-02-01", label: "January" },
          { start: "2026-02-01", end: "2026-03-01", label: "February" },
          { start: "2026-03-01", end: "2026-04-01", label: "March" },
          { start: "2026-04-01", end: "2026-04-16", label: "April" },
        ],
      },
    ],
    processes: {
      headerText: "Step",
      align: "left",
      process: [{ id: "1", label: "On the pad" }, { id: "2", label: "Fuel test 1" }, { id: "3", label: "New seals" }, { id: "4", label: "Fuel test 2" }, { id: "5", label: "Repair" }, { id: "6", label: "Countdown" }, { id: "7", label: "Flight" }],
    },
    datatable: { datacolumn: [{ headerText: "Days", align: "right", text: [{ label: "14" }, { label: "4" }, { label: "13" }, { label: "3" }, { label: "23" }, { label: "12" }, { label: "10" }] }] },
    tasks: {
      task: [
        { processId: "1", id: "t1", start: "2026-01-17", end: "2026-01-31", color: "#3E92F0" },
        { processId: "2", id: "t2", start: "2026-01-31", end: "2026-02-04", color: "#8A6EFF" },
        { processId: "3", id: "t3", start: "2026-02-04", end: "2026-02-17", color: "#F0722A" },
        { processId: "4", id: "t4", start: "2026-02-17", end: "2026-02-20", color: "#8A6EFF" },
        { processId: "5", id: "t5", start: "2026-02-25", end: "2026-03-20", color: "#F0722A" },
        { processId: "6", id: "t6", start: "2026-03-20", end: "2026-04-01", color: "#3E92F0" },
        { processId: "7", id: "t7", start: "2026-04-01", end: "2026-04-11", color: "#1FBD87" },
      ],
    },
    connectors: [{ connector: [{ fromTaskId: "t1", toTaskId: "t2" }, { fromTaskId: "t2", toTaskId: "t3" }, { fromTaskId: "t3", toTaskId: "t4" }, { fromTaskId: "t4", toTaskId: "t5" }, { fromTaskId: "t5", toTaskId: "t6" }, { fromTaskId: "t6", toTaskId: "t7" }] }],
    milestones: { milestone: [{ taskId: "t7", date: "2026-04-10", shape: "star", radius: 10, color: "#F0507A" }] },
    trendlines: [{ line: [{ start: "2026-03-10", displayValue: "Today", color: "#F0507A", thickness: 2 }] }],
    legend: { item: [{ label: "Pad", color: "#3E92F0" }, { label: "Test", color: "#8A6EFF" }, { label: "Repair", color: "#F0722A" }, { label: "Flight", color: "#1FBD87" }] },
  },
}
---
- 560,74 [Timeline headings](#the-timeline) The dates along the top, in one row or several.
- 84,329 [Row](#rows-and-tasks) One step, person or machine. The data calls it a process.
- 118,362 [Table column](#the-table) Extra facts for every row, such as an owner or a cost.
- 455,241 [Task](#rows-and-tasks) A bar from its start to its end.
- 277,143 [Connector](#link-the-tasks) A line from a task to the one that waits for it.
- 511,190 [Trend line](#mark-a-day-or-a-period) A day that matters, across every row.
- 713,330 [Milestone](#milestones) A mark on one day of a task.
- 566,415 [Legend](#compare-the-plan-with-what-happened) What the colors mean. You write its items yourself.
```

## The data of a Gantt chart

A Gantt chart takes several lists that point at each other by `id`. The first three are required.

| Part | Holds | Points at |
| --- | --- | --- |
| `categories` | The headings of the timeline, such as months | |
| `processes` | The rows | |
| `tasks` | The bars | A row, with `processId` |
| `connectors` | Lines from one task to the next | Two tasks, with `fromTaskId` and `toTaskId` |
| `milestones` | Marks on a single day | A task, with `taskId` |
| `datatable` | More columns beside the names of the rows | Rows, by their order |
| `trendlines` | Days and periods across all rows | |
| `legend` | What the colors mean | |

If your data comes from a database, use its keys as ids. The key of a person or a machine fits a row, and the key of a job fits a task.

## Dates

Set `dateFormat` to the format of the dates in your data. These formats work:

| `dateFormat` | The second of January 2026 |
| --- | --- |
| `yyyy-mm-dd` | `2026-01-02` |
| `yyyy/mm/dd` | `2026/01/02` |
| `dd-mm-yyyy` | `02-01-2026` |
| `dd/mm/yyyy` | `02/01/2026` |
| `mm-dd-yyyy` | `01-02-2026` |
| `mm/dd/yyyy` | `01/02/2026` |

Without `dateFormat`, the chart reads dates with slashes as month first. It leaves out a bar that starts on `21/01/2026`, and it draws `02/01/2026` in February. Neither case gives a message.

> [!WARNING]
> An end date without a time is the start of that day. For a task that finishes on the evening of 24 July, set `end` to `2026-07-25`.

### Hours and minutes

Add the time after the date on a 24-hour clock, as in `2026-01-02 09:30:00`.

For a plan of one day, such as the shifts of a team, leave out the dates and write only the times. The headings of the timeline then hold times as well:

```js
categories: [
  {
    category: [
      { start: "00:00:00", end: "11:59:59", label: "Morning" },
      { start: "12:00:00", end: "23:59:59", label: "Afternoon" },
    ],
  },
],
tasks: {
  task: [{ processId: "early", label: "Early shift", start: "08:00:00", end: "12:30:00" }],
}
```

### How the chart prints dates

`outputDateFormat` sets how a Gantt chart prints dates in tooltips and beside the bars. Build it from these parts:

| Part | Prints | Part | Prints |
| --- | --- | --- | --- |
| `dd` | 2 | `dnl` | Friday |
| `ddds` | 2nd | `dns` | Fri |
| `mm` | 1 | `hh` | 13, on a 24-hour clock |
| `mns` | Jan | `hh12` | 1, on a 12-hour clock |
| `mnl` | January | `mn` | 30, the minutes |
| `yy` | 26 | `ss` | 20, the seconds |
| `yyyy` | 2026 | `ampm` | PM |

For example, `dnl, ddds mnl yyyy` prints Friday, 2nd January 2026. `hh12:mn ampm` prints 1:30 PM.

`showTaskStartDate` and `showTaskEndDate` in `chart` print the dates at both ends of every bar. `showStartDate` and `showEndDate` on a task do the same for that bar.

## The timeline

Each entry in `categories` is one row of headings, from top to bottom. Two entries give two rows, such as quarters above months:

```js
categories: [
  { category: [{ start: "2026-01-01", end: "2026-04-01", label: "First quarter" }] },
  {
    category: [
      { start: "2026-01-01", end: "2026-02-01", label: "January" },
      { start: "2026-02-01", end: "2026-03-01", label: "February" },
      { start: "2026-03-01", end: "2026-04-01", label: "March" },
    ],
  },
]
```

Every heading has its own start and end, so headings can have different lengths, as months do. The headings also set where the timeline starts and ends. The chart cuts off a bar that runs past the last heading.

## Rows and tasks

Each entry in `processes` is a row. A task names its row in `processId`, so one row can hold several tasks. Use this for a schedule in which each row is a person or a machine.

In the next chart, each row is a kind of stage in the Tour de France:

```js example title="Several tasks in one row" height=380 try="Shade of the rest day = dataSource.trendlines.0.line.0.alpha: 0|15|40" try="Names above the bars = showTaskLabels: 0|1"
{
  type: "gantt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Twelve stages of the Tour de France 2025",
      dateFormat: "yyyy-mm-dd",
      outputDateFormat: "dnl, ddds mnl",
      showTaskLabels: 0,
      taskBarRoundRadius: 4,
      plotToolText: "$label, $processName{br}$start",
    },
    categories: [
      { category: [{ start: "2025-07-05", end: "2025-07-18", label: "July 2025" }] },
      {
        category: [
          { start: "2025-07-05", end: "2025-07-07", label: "Weekend" },
          { start: "2025-07-07", end: "2025-07-12", label: "Monday to Friday" },
          { start: "2025-07-12", end: "2025-07-14", label: "Weekend" },
          { start: "2025-07-14", end: "2025-07-18", label: "Monday to Thursday" },
        ],
      },
    ],
    processes: { headerText: "Stage", align: "left", process: [{ id: "flat", label: "Flat" }, { id: "hilly", label: "Hilly" }, { id: "up", label: "Mountain" }, { id: "time", label: "Time trial" }] },
    tasks: {
      task: [
        { processId: "flat", label: "Lille", start: "2025-07-05", end: "2025-07-06", color: "#1FBD87" },
        { processId: "hilly", label: "Boulogne", start: "2025-07-06", end: "2025-07-07", color: "#C99A1E" },
        { processId: "flat", label: "Dunkerque", start: "2025-07-07", end: "2025-07-08", color: "#1FBD87" },
        { processId: "hilly", label: "Rouen", start: "2025-07-08", end: "2025-07-09", color: "#C99A1E" },
        { processId: "time", label: "Caen", start: "2025-07-09", end: "2025-07-10", color: "#8A6EFF" },
        { processId: "hilly", label: "Vire", start: "2025-07-10", end: "2025-07-11", color: "#C99A1E" },
        { processId: "hilly", label: "Guerlédan", start: "2025-07-11", end: "2025-07-12", color: "#C99A1E" },
        { processId: "flat", label: "Laval", start: "2025-07-12", end: "2025-07-13", color: "#1FBD87" },
        { processId: "flat", label: "Châteauroux", start: "2025-07-13", end: "2025-07-14", color: "#1FBD87" },
        { processId: "up", label: "Le Mont-Dore", start: "2025-07-14", end: "2025-07-15", color: "#F0507A" },
        { processId: "flat", label: "Toulouse", start: "2025-07-16", end: "2025-07-17", color: "#1FBD87" },
        { processId: "up", label: "Hautacam", start: "2025-07-17", end: "2025-07-18", color: "#F0507A" },
      ],
    },
    trendlines: [{ line: [{ start: "2025-07-15", end: "2025-07-16", isTrendZone: 1, displayValue: "Rest", color: "#3E92F0", alpha: 15 }] }],
  },
}
```

Five tasks are in the row "Flat", because all of them have `processId: "flat"`. The shaded day is a rest day. The names above the bars are the `label` of each task. They fit only on wide bars, so the tooltip repeats them.

These are the settings of one task:

```settings gantt tasks.task
processId
id
label
start
end
color
link
toolText
percentComplete
height
topPadding
showAsGroup
```

## Compare the plan with what happened

To show the plan and the real dates of the same work, add two tasks to one row. Set two things on each of them:

- `height`, to about a third of the row, such as `"30%"`.
- `topPadding`, which pushes the second bar below the first one.

```js example title="The plan above the real dates" height=440
{
  type: "gantt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Unfolding the Webb telescope",
      dateFormat: "yyyy-mm-dd",
      outputDateFormat: "dd mns yyyy",
      plotToolText: "$processName, $label{br}$start to $end",
      ganttWidthPercent: 72,
    },
    categories: [
      {
        category: [
          { start: "2021-12-25", end: "2022-01-01", label: "Dec 2021" },
          { start: "2022-01-01", end: "2022-01-26", label: "Jan 2022" },
        ],
      },
    ],
    processes: { headerText: "Step", align: "left", process: [{ id: "1", label: "Pallets" }, { id: "2", label: "Sunshield" }, { id: "3", label: "Small mirror" }, { id: "4", label: "Main mirror" }, { id: "5", label: "Orbit" }] },
    tasks: {
      task: [
        { processId: "1", label: "plan", start: "2021-12-28", end: "2021-12-29", color: "#B9B4CC", height: "30%", topPadding: "18%" },
        { processId: "1", label: "actual", start: "2021-12-28", end: "2021-12-29", color: "#8A6EFF", height: "30%", topPadding: "52%" },
        { processId: "2", label: "plan", start: "2022-01-01", end: "2022-01-03", color: "#B9B4CC", height: "30%", topPadding: "18%" },
        { processId: "2", label: "actual", start: "2022-01-03", end: "2022-01-05", color: "#8A6EFF", height: "30%", topPadding: "52%" },
        { processId: "3", label: "plan", start: "2022-01-04", end: "2022-01-05", color: "#B9B4CC", height: "30%", topPadding: "18%" },
        { processId: "3", label: "actual", start: "2022-01-05", end: "2022-01-06", color: "#8A6EFF", height: "30%", topPadding: "52%" },
        { processId: "4", label: "plan", start: "2022-01-06", end: "2022-01-08", color: "#B9B4CC", height: "30%", topPadding: "18%" },
        { processId: "4", label: "actual", start: "2022-01-07", end: "2022-01-09", color: "#8A6EFF", height: "30%", topPadding: "52%" },
        { processId: "5", label: "plan", start: "2022-01-23", end: "2022-01-24", color: "#B9B4CC", height: "30%", topPadding: "18%" },
        { processId: "5", label: "actual", start: "2022-01-24", end: "2022-01-25", color: "#8A6EFF", height: "30%", topPadding: "52%" },
      ],
    },
    legend: { item: [{ label: "Plan", color: "#B9B4CC" }, { label: "Actual", color: "#8A6EFF" }] },
  },
}
```

A Gantt chart doesn't make a legend by itself. Write one entry in `legend.item` for each color, with a `label` and a `color`. `legendCaption` is its title.

## Link the tasks

A connector is a line from the end of one task to the start of the next. It says that the second task waits for the first. A connector finds its two tasks by their `id`, so give every linked task an `id`.

```js example title="Tasks that wait for each other" height=460 try="Dashed lines = dataSource.connectors.0.isDashed: 0|1" try="Thickness = dataSource.connectors.0.thickness: 1|2|3"
{
  type: "gantt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Artemis I, around the Moon in 2022",
      dateFormat: "yyyy-mm-dd",
      outputDateFormat: "ddds mnl",
      taskBarRoundRadius: 5,
      ganttWidthPercent: 72,
    },
    categories: [
      {
        category: [
          { start: "2022-11-14", end: "2022-12-01", label: "November" },
          { start: "2022-12-01", end: "2022-12-14", label: "December" },
        ],
      },
    ],
    processes: { headerText: "Phase", align: "left", process: [{ id: "a", label: "Fly out", isBold: 1 }, { id: "a1", label: "To the Moon" }, { id: "b", label: "Orbit", isBold: 1 }, { id: "b1", label: "Reach orbit" }, { id: "b2", label: "Half an orbit" }, { id: "c", label: "Return", isBold: 1 }, { id: "c1", label: "Back past it" }, { id: "c2", label: "To Earth" }] },
    tasks: {
      task: [
        { processId: "a", start: "2022-11-16", end: "2022-11-21", showAsGroup: 1, color: "#3E92F0" },
        { processId: "a1", id: "a1", start: "2022-11-16", end: "2022-11-21", color: "#3E92F0" },
        { processId: "b", start: "2022-11-21", end: "2022-12-01", showAsGroup: 1, color: "#8A6EFF" },
        { processId: "b1", id: "b1", start: "2022-11-21", end: "2022-11-25", color: "#8A6EFF" },
        { processId: "b2", id: "b2", start: "2022-11-25", end: "2022-12-01", color: "#8A6EFF" },
        { processId: "c", start: "2022-12-01", end: "2022-12-11", showAsGroup: 1, color: "#1FBD87" },
        { processId: "c1", id: "c1", start: "2022-12-01", end: "2022-12-05", color: "#1FBD87" },
        { processId: "c2", id: "c2", start: "2022-12-05", end: "2022-12-11", color: "#1FBD87" },
      ],
    },
    connectors: [
      {
        isDashed: 0,
        thickness: 1,
        color: "#F0722A",
        connector: [
          { fromTaskId: "a1", toTaskId: "b1" },
          { fromTaskId: "b1", toTaskId: "b2" },
          { fromTaskId: "b2", toTaskId: "c1" },
          { fromTaskId: "c1", toTaskId: "c2" },
        ],
      },
    ],
  },
}
```

`isDashed` and `color` on the outer entry of `connectors` apply to all of its lines. On one connector, they change only that line.

The three phases of the flight are group tasks, drawn as brackets with `showAsGroup: 1`. This setting changes only the look. The chart doesn't add up the tasks below a group, so give the group the dates of its first and its last task.

To link tasks at other ends:

| Relation | Setting |
| --- | --- |
| Both tasks start together | `fromTaskConnectStart: 1` |
| Both tasks end together | `toTaskConnectStart: 0` |

```settings gantt connectors.connector
fromTaskId
toTaskId
fromTaskConnectStart
toTaskConnectStart
color
thickness
isDashed
```

The chart doesn't check the links. If a task starts before the task it waits for, the chart draws it that way.

## Milestones

A milestone marks one `date` on the bar of a task, such as a launch or a deadline. `taskId` names the task. `shape` is a `star` or a `polygon`, and `numSides` is its number of points or sides. A polygon with four sides is a diamond.

```js
milestones: {
  milestone: [
    { taskId: "t7", date: "2026-04-10", shape: "polygon", numSides: 4, radius: 10, color: "#F0507A", toolText: "Splashdown, 10 April" },
  ],
}
```

A `label` prints text over the mark and covers part of the bar. Keep it short, or write it into `toolText`, which shows when a reader points at the mark.

```settings gantt milestones.milestone
taskId
date
shape
numSides
radius
color
label
toolText
link
```

## Mark a day or a period

`trendlines` marks days across every row. An entry with only a `start` is a line. An entry with an `end` and `isTrendZone: 1` is a shaded period, such as a holiday.

```js
trendlines: [
  {
    line: [
      { start: "2026-03-10", displayValue: "Today", color: "#F0507A", thickness: 2 },
      { start: "2026-04-03", end: "2026-04-07", isTrendZone: 1, displayValue: "Easter", color: "#3E92F0", alpha: 15 },
    ],
  },
]
```

`displayValue` prints a name below the timeline. To mark today, set `start` to the current date each time you draw the chart.

## Progress and the table

`percentComplete` on a task fills its bar up to the share of the work that is done. The rest of the bar, called the slack, is red. Change its color with `slackFillColor`, or leave it empty with `showSlackAsFill: 0`.

The next chart shows a project on 24 March 2022. Five steps are done, one is under way and one hasn't begun.

```js example title="Progress, with a table on the left" height=500 try="Percent above the bars = showPercentLabel: 0|1" try="Room for the timeline = ganttWidthPercent: 50|60|70"
{
  type: "gantt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Aligning the mirrors of the Webb telescope",
      subCaption: "As it stood on 24 March 2022",
      dateFormat: "yyyy-mm-dd",
      outputDateFormat: "dd mns",
      showPercentLabel: 0,
      ganttWidthPercent: 60,
      forceGanttWidthPercent: 1,
      slackFillColor: "#B9B4CC",
    },
    categories: [
      {
        category: [
          { start: "2022-02-01", end: "2022-03-01", label: "Feb" },
          { start: "2022-03-01", end: "2022-04-01", label: "Mar" },
          { start: "2022-04-01", end: "2022-05-01", label: "Apr" },
        ],
      },
    ],
    processes: {
      headerText: "Step",
      align: "left",
      process: [{ id: "s1", label: "Find" }, { id: "s2", label: "Align" }, { id: "s3", label: "Stack" }, { id: "s4", label: "Coarse" }, { id: "s5", label: "Fine" }, { id: "s6", label: "All tools" }, { id: "s7", label: "Correct" }],
    },
    datatable: {
      datacolumn: [
        { headerText: "Days", text: [{ label: "7" }, { label: "11" }, { label: "3" }, { label: "9" }, { label: "8" }, { label: "21" }, { label: "22" }] },
      ],
    },
    tasks: {
      task: [
        { processId: "s1", start: "2022-02-02", end: "2022-02-09", percentComplete: 100, color: "#1FBD87" },
        { processId: "s2", start: "2022-02-09", end: "2022-02-20", percentComplete: 100, color: "#1FBD87" },
        { processId: "s3", start: "2022-02-20", end: "2022-02-23", percentComplete: 100, color: "#1FBD87" },
        { processId: "s4", start: "2022-02-23", end: "2022-03-04", percentComplete: 100, color: "#1FBD87" },
        { processId: "s5", start: "2022-03-04", end: "2022-03-12", percentComplete: 100, color: "#1FBD87" },
        { processId: "s6", start: "2022-03-12", end: "2022-04-02", percentComplete: 57, color: "#8A6EFF" },
        { processId: "s7", start: "2022-04-02", end: "2022-04-24", percentComplete: 0, color: "#8A6EFF" },
      ],
    },
    trendlines: [{ line: [{ start: "2022-03-24", displayValue: "Today", color: "#F0507A", thickness: 2 }] }],
  },
}
```

The line "Today" crosses the sixth bar where its two colors meet, so the work was on time. `showPercentLabel` prints the share above each bar.

`taskBarRoundRadius` rounds the corners of bars. It has no effect on a bar with `percentComplete`.

### The table

`datatable` adds columns between the names of the rows and the timeline, such as the owner of a task. Each entry in `datacolumn` is one column. Its `headerText` is the heading, and its `text` lists the cells in the order of the rows. A `link` on a cell opens a page on a click.

`ganttWidthPercent` divides the width between the table and the timeline:

| The table | What happens |
| --- | --- |
| Needs less room than its share | The timeline takes the rest, unless `forceGanttWidthPercent` is `1` |
| Needs more room | It gets its own scroll bar. With `showFullDataTable: 0`, its text is wrapped and shortened |

The names of the rows are a column of this table too. `processes` and every `datacolumn` take the same settings for their look:

```settings gantt datatable.datacolumn
headerText
width
align
headerAlign
headerBgColor
fontColor
bgColor
isBold
```

## Scroll a long project

By default a Gantt chart fits the whole timeline into its width. To show a part of it and let the reader scroll, set two values:

- `ganttPaneDuration` is how much of the timeline shows at once.
- `ganttPaneDurationUnit` is the unit, such as `d` for days or `m` for months.

The next project is thirteen weeks long, and the chart shows six weeks at a time. Drag the bar below the timeline.

```js example title="Scroll through a long project" height=440 try="Days in view = ganttPaneDuration: 28|42|91" try="Opens at = scrollToDate: 2026-01-12|2026-02-16|2026-03-02"
{
  type: "gantt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The Artemis II campaign, week by week",
      dateFormat: "yyyy-mm-dd",
      outputDateFormat: "ddds mnl",
      ganttPaneDuration: 42,
      ganttPaneDurationUnit: "d",
      scrollToDate: "2026-02-16",
      useVerticalScrolling: 0,
      taskBarRoundRadius: 5,
    },
    categories: [
      { category: [{ start: "2026-01-12", end: "2026-02-01", label: "January" }, { start: "2026-02-01", end: "2026-03-01", label: "February" }, { start: "2026-03-01", end: "2026-04-01", label: "March" }, { start: "2026-04-01", end: "2026-04-13", label: "April" }] },
      {
        category: [
          { start: "2026-01-12", end: "2026-01-19", label: "12 Jan" }, { start: "2026-01-19", end: "2026-01-26", label: "19 Jan" }, { start: "2026-01-26", end: "2026-02-02", label: "26 Jan" },
          { start: "2026-02-02", end: "2026-02-09", label: "2 Feb" }, { start: "2026-02-09", end: "2026-02-16", label: "9 Feb" }, { start: "2026-02-16", end: "2026-02-23", label: "16 Feb" },
          { start: "2026-02-23", end: "2026-03-02", label: "23 Feb" }, { start: "2026-03-02", end: "2026-03-09", label: "2 Mar" }, { start: "2026-03-09", end: "2026-03-16", label: "9 Mar" },
          { start: "2026-03-16", end: "2026-03-23", label: "16 Mar" }, { start: "2026-03-23", end: "2026-03-30", label: "23 Mar" }, { start: "2026-03-30", end: "2026-04-06", label: "30 Mar" }, { start: "2026-04-06", end: "2026-04-13", label: "6 Apr" },
        ],
      },
    ],
    processes: { headerText: "Step", align: "left", process: [{ id: "1", label: "On the pad" }, { id: "2", label: "Fuel test 1" }, { id: "3", label: "New seals" }, { id: "4", label: "Fuel test 2" }, { id: "5", label: "Repair" }, { id: "6", label: "Review" }, { id: "7", label: "Countdown" }, { id: "8", label: "Flight" }] },
    tasks: {
      task: [
        { processId: "1", start: "2026-01-17", end: "2026-01-31", color: "#3E92F0" },
        { processId: "2", start: "2026-01-31", end: "2026-02-04", color: "#8A6EFF" },
        { processId: "3", start: "2026-02-04", end: "2026-02-17", color: "#C99A1E" },
        { processId: "4", start: "2026-02-17", end: "2026-02-20", color: "#12C0DE" },
        { processId: "5", start: "2026-02-25", end: "2026-03-20", color: "#F0722A" },
        { processId: "6", start: "2026-03-11", end: "2026-03-13", color: "#D6469E" },
        { processId: "7", start: "2026-03-20", end: "2026-04-01", color: "#F0507A" },
        { processId: "8", id: "flight", start: "2026-04-01", end: "2026-04-11", color: "#1FBD87" },
      ],
    },
    milestones: { milestone: [{ taskId: "flight", date: "2026-04-10", shape: "star", radius: 10, color: "#F0507A", toolText: "Splashdown, 10 April" }] },
  },
}
```

`scrollToDate` is the date the chart opens at, written in your `dateFormat`. It works only together with the two settings above. On a phone the same number of weeks has less room, so test the chart there.

When the rows don't fit the height, the chart scrolls down as well. `useVerticalScrolling: 0` fits all rows into the height instead, as in this example.

```settings gantt
ganttPaneDuration
ganttPaneDurationUnit
scrollToDate
useVerticalScrolling
showFullDataTable
scrollHeight
```

The scroll bar takes its color from the theme. With `nova-light` and `nova-dark`, set `scrollThumbColor` for the part you drag and `scrollTrackColor` for the bar behind it. `scrollColor` has no effect there.

## Highlight what the reader points at

When a reader points at a heading, a pale band marks its period in every row. On the name of a row, the band marks the row. Tasks and connectors change their color.

`showHoverEffect: 0` turns all of this off. `showHoverBand: 0` turns off only the bands.

```settings gantt
showHoverEffect
showHoverBand
hoverBandColor
hoverBandAlpha
taskHoverFillColor
connectorHoverColor
```

## Text of the tooltip

The tooltip of a task shows its name and its two dates. `dateInToolTip: 0` leaves out the dates. To write your own text, set `plotToolText` in `chart`, or `toolText` on a milestone. These placeholders are filled in:

| Placeholder | Prints | Works in |
| --- | --- | --- |
| `$processName` | The name of the row | Tasks and milestones |
| `$label` | The name of the task | Tasks |
| `$start` | The start of the task | Tasks |
| `$end` | The end of the task | Tasks |
| `$percentComplete` | How much is done | Tasks |
| `$date` | The day of the milestone | Milestones |
| `$taskStartDate` | The start of its task | Milestones |
| `$taskEndDate` | The end of its task | Milestones |

For colors and longer texts, see [tooltips](/docs/customization/tooltips).

## React to clicks

Each part of a Gantt chart has its own click [event](/docs/interactivity/events). The event of a task passes its `taskId` and `processId`, so you can find the task in your own data.

| Event | Runs when someone clicks |
| --- | --- |
| `dataPlotClick` | A task |
| `processClick` | The name of a row, or a cell of the table |
| `categoryClick` | A heading of the timeline |
| `connectorClick` | A line between two tasks |
| `milestoneClick` | A milestone |

Most parts also have two events for the pointer, such as `processRollOver` and `processRollOut`.

To open a page, set `link` on a task. Milestones and rows take `link` too. You don't need an event for that.

## Common problems

| What you see | What to do |
| --- | --- |
| Rows and headings, but no bars | Check that every `processId` is the `id` of a row, and that the dates match `dateFormat` |
| Bars in the wrong month | Day and month are swapped. Set `dateFormat` to the format of your data |
| Every bar ends a day early | An end without a time is the start of that day. Use the next day |
| One task is missing | Its `processId` has no row. The chart leaves the task out without a message |
| Bars with no heading above them | Let each heading start where the last one ends |
| The timeline is wider than you asked for | Set `forceGanttWidthPercent: 1` |
| "Chart type not supported" | Load `fusioncharts/gantt` |

## Related

```tiles
- [Gantt demos](/demos/charts/gantt) The chart with its code in every framework.
- [Drag tasks to new dates](/demos/charts/draggable-gantt) A plan that readers can change.
- [Gantt settings](/docs/api/settings/gantt) Every setting, by the part of the chart it changes.
- [Events](/docs/interactivity/events) Run your own code on a click.
```
