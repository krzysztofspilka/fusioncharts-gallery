---
title: Draggable charts
line: Let readers change the numbers by dragging
search: Draggable charts your readers can edit
description: Let readers change the numbers by dragging columns, points or nodes, then read the new values from your own code.
---

In a draggable chart, readers change a value by dragging a column or a point. Your code then reads the new value. Use it to collect input, for example for a plan or a budget.

FusionCharts has four draggable chart types. In three of them, readers change values. In the fourth, `dragnode`, they move the boxes of a diagram.

This page shows you how to build a draggable chart and read the new values. The [diagram](#boxes-and-lines) is at the end.

```js example title="A space budget" height=440 try="Only stop at grid lines = snapToDivOnly: 0|1" try="Values = showValues: 0|1"
{
  type: "dragcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "European Space Agency, budget for 2026",
      subCaption: "Million euros",
      yAxisMaxValue: 3000,
      snapToDivOnly: 0,
      showValues: 1,
      formatNumberScale: 0,
      decimals: 0,
      showLegend: 0,
      labelDisplay: "stagger",
    },
    categories: [
      {
        category: [
          { label: "Earth" }, { label: "Navigation" }, { label: "Exploration" }, { label: "Transport" }, { label: "Science" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Budget",
        data: [
          { id: "earth", value: 2439, color: "#1FBD87" },
          { id: "navigation", value: 1207, color: "#8A6EFF" },
          { id: "exploration", value: 818, color: "#F0722A" },
          { id: "transport", value: 698, color: "#3E92F0" },
          { id: "science", value: 692, color: "#F0507A" },
        ],
      },
    ],
  },
  events: {
    dataPlotDragEnd(event, args) {
      console.log(args.id, "from", Math.round(args.startValue), "to", Math.round(args.endValue));
    },
  },
  actions: {
    "Read all values": (chart) => console.log(chart.getData()),
    "Start over": (chart) => chart.setJSONData(chart.getJSONData()),
  },
}
```

Drag the top of a column. The box under the chart shows what your code receives. The columns are parts of a real budget. The chart doesn't keep their total the same, so if your plan has a fixed sum, check it in your own code.

## When to use a draggable chart

Use a draggable chart when people adjust numbers by comparing them with each other, and when a rough number is enough at first.

| Your readers want to | Use instead |
| --- | --- |
| Look at numbers without changing them | A [column chart](/docs/charts/column-and-bar) or a [line chart](/docs/charts/line-and-area) |
| Enter exact numbers | A number field in your page |
| Edit whole tables | [FusionGrid](/docs/fusiongrid/overview) |
| Set one single value | An [angular gauge](/docs/gauges/angular) with a needle to drag |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The draggable charts are in the module `fusioncharts/powercharts`, which you load after the main one.

## Build a draggable chart

1. **Set the type** to `dragcolumn2d`.
2. **Add labels and values.** Use `categories` for the labels and `dataset` for the values, even for a single series.
3. **Give each value an `id`.** Your code gets it back with every change.
4. **Leave room at the top.** Set `yAxisMaxValue` above your largest value, because a drag stops at the end of the axis.
5. **Listen for changes.** The event `dataPlotDragEnd` runs each time the reader lets go.

```js program title="A first draggable chart"
{
  type: "dragcolumn2d",
  dataSource: {
    chart: {
      caption: "Our space budget, in million euros",
      subCaption: "Drag a column to change it",
      yAxisMaxValue: 3000,
      showValues: 1,
      formatNumberScale: 0,
      decimals: 0,
      theme: "nova-light",
    },
    categories: [
      { category: [{ label: "Earth" }, { label: "Navigation" }, { label: "Exploration" }] },
    ],
    dataset: [
      {
        seriesName: "Budget",
        data: [
          { id: "earth", value: 2439 },
          { id: "navigation", value: 1207 },
          { id: "exploration", value: 818 },
        ],
      },
    ],
  },
  events: {
    dataPlotDragEnd(event, args) {
      console.log(args.id, Math.round(args.endValue));
    },
  },
}
```

You see a column chart. Drag the top of a column, and its number changes while you move. If a column can't go higher, raise `yAxisMaxValue`. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a draggable chart

```js parts title="The parts of a draggable column chart" height=450
{
  type: "dragcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "European Space Agency, budget for 2026",
      subCaption: "Million euros",
      yAxisMaxValue: 3000,
      showValues: 1,
      formatNumberScale: 0,
      showLegend: 0,
    },
    categories: [
      {
        category: [
          { label: "Earth" }, { label: "Navigation" }, { label: "Exploration" }, { label: "Transport" }, { label: "Science" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Budget",
        data: [
          { value: 2439, color: "#1FBD87" },
          { value: 1207, color: "#8A6EFF" },
          { value: 818, color: "#F0722A" },
          { value: 698, color: "#3E92F0" },
          { value: 692, color: "#F0507A" },
        ],
      },
    ],
  },
}
---
- 293,266 [Top edge](#build-a-draggable-chart) Pull here to change the value.
- 428,291 [Value](/docs/customization/values) Changes while the reader drags.
- 738,44 [Menu](#limits-and-locks) Restores the numbers, or moves the ends of the axis.
- 76,80 [Highest number](#limits-and-locks) A click lets the reader type a new end for the axis.
- 500,203 [Grid line](#limits-and-locks) A value let go close to one jumps onto it.
- 314,405 [Label](/docs/customization/labels) The name of the column.
```

## Chart types

| Type | The reader drags | Use it for |
| --- | --- | --- |
| `dragcolumn2d` | The top of a column | Separate items, such as a budget |
| `dragline` | The points of a line | Plans over time |
| `dragarea` | The points on the edge of an area | Plans over time |
| `dragnode` | Boxes joined by lines | Diagrams |

On lines and areas, set `anchorRadius` to 6 or more, so that the points are large enough to grab.

## The data of a draggable chart

The three charts with values take `categories` and `dataset`, like every [multi-series chart](/docs/charts/multi-series). Give each value an `id`. With several series, give each series an `id` too.

To show last year next to a plan, put it into its own series and lock it:

```js
dataset: [
  { seriesName: "2025", allowDrag: 0, data: lastYear },
  { seriesName: "2026", data: plan },
]
```

## Read the new values

> [!WARNING]
> After a drag, `getJSONData()` and `getDataAsCSV()` still return the numbers you sent. Use `getData()` or `getDataWithId()` to get the new ones.

`getData()` returns rows. The first row has the names of the series:

```js
chart.getData();
// [["", "Budget"], ["Earth", 2439], ["Navigation", 1207], …]
```

`getDataWithId()` returns the same rows, with ids:

```js
chart.getDataWithId();
// [["", "Budget"], ["Earth", ["earth", 2439]], ["Navigation", ["navigation", 1207]], …]
```

To react to each change, listen to `dataPlotDragEnd`. The event passes:

| Value | Holds |
| --- | --- |
| `id` | The `id` of the value |
| `startValue`, `endValue` | The number before and after |
| `dataIndex`, `datasetIndex` | The place of the value and of its series, counted from zero |
| `datasetName` | The name of the series |

A drag can stop between two whole numbers, so round `endValue` before you save it.

**Undo all changes.** Restore in the menu of the chart returns every value to the one you sent. It runs the event `dataRestored`, so you can reset the rest of your page too.

**Save the plan.** Send the result of `getDataWithId()` with `fetch`. The chart can also post its data by itself with `enableSubmit` and `formAction`, which work [as on the select scatter chart](/docs/charts/select-scatter#send-it-to-your-server).

## Limits and locks

| Setting | Effect |
| --- | --- |
| `yAxisMaxValue` | The highest value a reader can reach |
| `allowDrag: 0` on a value or a series | Locks it |
| `allowNegativeDrag: 1` | Lets readers drag a positive column below zero. Set `yAxisMinValue` below zero too |
| `doNotSnap: 1` | Stops values near a grid line from jumping onto it |
| `snapToDivOnly: 1` | Allows only the values of the grid lines |
| `allowAxisChange: 0` | Stops readers from moving the ends of the axis, which they can do from the menu or with a click on the highest or lowest number |

`chart.setUpperLimit(5000)` moves the end of the axis from your code. It returns `false` and changes nothing if a column is higher than that. `setLowerLimit()` does the same at the bottom. `getUpperLimit()` returns the current end.

In the next chart, the first year is locked, because it is in the past.

```js example title="A plan to map the ocean floor" height=420 try="Chart = type: dragarea|dragline" try="2026 can move = dataSource.dataset.0.data.0.allowDrag: 0|1"
{
  type: "dragarea",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Share of the ocean floor that is mapped",
      subCaption: "A straight path from 2026 to a full map in 2030",
      numberSuffix: "%",
      yAxisMinValue: 0,
      yAxisMaxValue: 100,
      anchorRadius: 6,
      allowAxisChange: 0,
      showLegend: 0,
    },
    categories: [
      { category: [{ label: "2026" }, { label: "2027" }, { label: "2028" }, { label: "2029" }, { label: "2030" }] },
    ],
    dataset: [
      {
        seriesName: "Mapped",
        color: "#3E92F0",
        data: [
          { value: 28.7, allowDrag: 0 }, { value: 46.5 }, { value: 64.4 }, { value: 82.2 }, { value: 100 },
        ],
      },
    ],
  },
  events: {
    dataPlotDragEnd(event, args) {
      console.log("Now", Math.round(args.endValue), "% instead of", Math.round(args.startValue), "%");
    },
  },
}
```

The straight path adds almost 18 points every year. Drag the middle points down to see how steep the last year becomes after a slower start.

```settings dragcolumn2d
snapToDivOnly
snapToDivRelaxation
allowAxisChange
enableRestore
```

## Boxes and lines

`dragnode` draws a diagram of nodes joined by lines. Each entry in `data` is a node, with its place in `x` and `y`. Each entry in `connectors` is a line between two nodes, by their `id`. The lines follow when a reader moves a node.

The places use the scale of two hidden axes. Set both axes from 0 to 100, and the places are percentages of the chart.

```js example title="The seven bridges of Königsberg" height=460 try="Only move the nodes = viewMode: 0|1"
{
  type: "dragnode",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Seven bridges joined four parts of Königsberg",
      subCaption: "The thicker lines stand for two bridges",
      xAxisMinValue: 0,
      xAxisMaxValue: 100,
      yAxisMinValue: 0,
      yAxisMaxValue: 100,
      viewMode: 1,
    },
    dataset: [
      {
        data: [
          { id: "north", label: "North bank", x: 50, y: 88, shape: "rectangle", width: 100, height: 40, color: "#1FBD87" },
          { id: "kneiphof", label: "Kneiphof", x: 20, y: 50, shape: "rectangle", width: 100, height: 40, color: "#F0722A" },
          { id: "lomse", label: "Lomse", x: 80, y: 50, shape: "rectangle", width: 100, height: 40, color: "#F0722A" },
          { id: "south", label: "South bank", x: 50, y: 12, shape: "rectangle", width: 100, height: 40, color: "#1FBD87" },
        ],
      },
    ],
    connectors: [
      {
        stdThickness: 8,
        color: "#8A6EFF",
        connector: [
          { from: "north", to: "kneiphof", strength: 1, arrowAtStart: 0, arrowAtEnd: 0 },
          { from: "south", to: "kneiphof", strength: 1, arrowAtStart: 0, arrowAtEnd: 0 },
          { from: "north", to: "lomse", strength: 0.4, arrowAtStart: 0, arrowAtEnd: 0 },
          { from: "south", to: "lomse", strength: 0.4, arrowAtStart: 0, arrowAtEnd: 0 },
          { from: "kneiphof", to: "lomse", strength: 0.4, arrowAtStart: 0, arrowAtEnd: 0 },
        ],
      },
    ],
    labels: {
      label: [{ text: "Can one walk cross each bridge once?", x: 80, y: 90, bgColor: "#FFD84D", padding: 6 }],
    },
  },
  events: {
    dataPlotDragEnd(event, args) {
      console.log(args.id, "is now at", Math.round(args.x), Math.round(args.y));
    },
  },
}
```

This puzzle about a walk over all seven bridges started the mathematics of networks. Euler showed that no such walk exists, because each of the four parts of the city has an odd number of bridges.

### Nodes

A node is a rectangle by default. A circle or a polygon takes a `radius` instead of a width and a height. A polygon also needs `numSides`. To show an image in the node, set `imageNode: 1` and give its `imageURL`.

```settings dragnode data
shape
radius
numSides
imageNode
imageURL
imageAlign
labelAlign
allowDrag
```

### Lines and notes

```settings dragnode connectors.connector
from
to
label
strength
arrowAtStart
arrowAtEnd
dashed
```

- The thickness of a line is its `strength` multiplied by `stdThickness` of the group. Keep real numbers in `strength`, and change all lines at once with `stdThickness`.
- Lines have arrows at both ends by default. Turn them off with `arrowAtStart: 0` and `arrowAtEnd: 0`.
- `labels` holds notes that belong to no node, such as the yellow one above. Readers can drag them too.

### Let readers edit the diagram

| `viewMode` | Readers can |
| --- | --- |
| `1` | Move nodes |
| `0` | Also add nodes, lines and labels from the menu, and change or delete a node after a long press on it |

Each change runs its own [event](/docs/interactivity/events), such as `nodeAdded` or `connectorAdded`.

To save the layout, keep the `id` and the new place from `dataPlotDragEnd`. `getJSONData()` returns the places you sent, not the new ones.

## Common problems

| What you see | What to do |
| --- | --- |
| A column can't be raised | It is at the end of the axis. Set a higher `yAxisMaxValue` |
| A column doesn't move at all | The column or its series has `allowDrag: 0` |
| Your code gets the old numbers | You used `getJSONData()`. Call `getData()` |
| Values such as 1206.7415 | A drag gives exact positions. Round them, or set `snapToDivOnly: 1` |
| Values jump when the reader lets go | They move to a grid line. Set `doNotSnap: 1` |
| Points of a line are hard to grab | Raise `anchorRadius` |
| Nodes on top of each other | Two of them have the same place, or the axes have other limits than you expect. Set the four limits of the axes |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Drag column demo](/demos/charts/drag-column) The same chart with its code in every framework.
- [Drag node demo](/demos/charts/drag-node) A diagram that readers can rearrange.
- [All drag column settings](/docs/api/settings/dragcolumn2d) Every setting, by the part of the chart it changes.
- [All drag node settings](/docs/api/settings/dragnode) Nodes, connectors and labels.
```
