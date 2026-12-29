---
title: Sankey diagram
line: Show how an amount splits and joins
search: Sankey diagrams that show where it goes
description: Show how an amount splits and joins on its way through steps, with links as wide as the amount they carry.
---

A Sankey diagram shows how an amount moves through several steps, such as money from income to spending. Each place it passes through is a **node**. Each band between two nodes is a **link**, and its width is the amount it carries.

You list the nodes and the links, and FusionCharts works out where they go. This page shows you how to build a Sankey diagram and how to guide readers to one path in it.

```js example title="How the crew of the Endurance got home" height=440 try="Links colored by = linkColor: source|target|blend" try="Curve = linkCurvature: 0|0.5|0.9"
{
  type: "sankey",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How all 28 men of the Endurance got home in 1916",
      linkColor: "source",
      linkCurvature: 0.5,
      showLegend: 0,
    },
    nodes: [
      { label: "Crew", color: "#8A6EFF" },
      { label: "Island", color: "#1FBD87" },
      { label: "Boat", color: "#F0722A" },
      { label: "Walked", color: "#F0507A" },
      { label: "Waited", color: "#C99A1E" },
      { label: "Safe", color: "#3E92F0" },
    ],
    links: [
      { from: "Crew", to: "Island", value: 22 },
      { from: "Crew", to: "Boat", value: 6 },
      { from: "Boat", to: "Walked", value: 3 },
      { from: "Boat", to: "Waited", value: 3 },
      { from: "Island", to: "Safe", value: 22 },
      { from: "Walked", to: "Safe", value: 3 },
      { from: "Waited", to: "Safe", value: 3 },
    ],
  },
}
```

In 1915 the ice crushed Ernest Shackleton's ship near Antarctica. Six men left the island by boat for help, and three of them crossed the mountains. All 28 men of the first node reach the last one.

## When to use a Sankey diagram

Use a Sankey diagram when an amount passes through at least two steps and the question is how it is divided on the way.

| Your data | Use instead |
| --- | --- |
| One path that loses some at every step | A [funnel](/docs/charts/funnel-and-pyramid) |
| Things that move both ways between the same places | A [chord diagram](/docs/charts/chord) |
| Shares of a total, without steps | A [pie or doughnut](/docs/charts/pie-and-doughnut) |
| Connections without amounts | A [network of nodes](/docs/charts/draggable#boxes-and-lines) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The Sankey diagram is in the module `fusioncharts/powercharts`, which you load after the main one.

## Build a Sankey diagram

1. **Set the type** to `sankey`.
2. **List the nodes.** Give each place a `label` and a `color` in `nodes`. Their order doesn't matter.
3. **List the links.** Each entry in `links` goes `from` one node `to` another, by their labels. Its `value` is the amount.
4. **Check the sums.** What flows into a node should flow out of it again, except at the start and the end. The chart doesn't check this.
5. **Hide the legend** with `showLegend: 0`. The nodes carry their names, so the diagram can use the space.

```js program title="A first Sankey diagram"
{
  type: "sankey",
  dataSource: {
    chart: {
      caption: "Where the sunlight that reaches Earth goes, in watts for each square meter",
      showLegend: 0,
      theme: "nova-light",
    },
    nodes: [
      { label: "Sunlight", color: "#C99A1E" },
      { label: "Absorbed", color: "#F0722A" },
      { label: "Reflected", color: "#3E92F0" },
      { label: "Ground", color: "#1FBD87" },
      { label: "Air", color: "#F0507A" },
    ],
    links: [
      { from: "Sunlight", to: "Absorbed", value: 240.4 },
      { from: "Sunlight", to: "Reflected", value: 99.9 },
      { from: "Absorbed", to: "Ground", value: 163.3 },
      { from: "Absorbed", to: "Air", value: 77.1 },
    ],
  },
}
```

You see the nodes in columns from left to right, joined by bands. If a node is missing, its label is spelled in two ways. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a Sankey diagram

```js parts title="The parts of a Sankey diagram" height=430
{
  type: "sankey",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Sweden's electricity in 2024, in TWh",
      showNodeValues: 1,
      nodeWidth: 18,
      linkCurvature: 0.5,
    },
    nodes: [
      { label: "Hydro, wind and solar", color: "#12C0DE" },
      { label: "Thermal plants", color: "#8A6EFF" },
      { label: "Imports", color: "#C99A1E" },
      { label: "Electricity", color: "#3E92F0" },
      { label: "Homes and services", color: "#1FBD87", labelPosition: "start" },
      { label: "Industry", color: "#D6469E", labelPosition: "start" },
      { label: "Exports", color: "#F0722A", labelPosition: "start" },
      { label: "Other uses and losses", color: "#8A90A6", labelPosition: "start" },
    ],
    links: [
      { from: "Hydro, wind and solar", to: "Electricity", value: 109 },
      { from: "Thermal plants", to: "Electricity", value: 62.9 },
      { from: "Imports", to: "Electricity", value: 5.7 },
      { from: "Electricity", to: "Homes and services", value: 69 },
      { from: "Electricity", to: "Industry", value: 44.3 },
      { from: "Electricity", to: "Exports", value: 39.1 },
      { from: "Electricity", to: "Other uses and losses", value: 25.2 },
    ],
  },
}
---
- 34,96 [Node](#the-data-of-a-sankey-diagram) A place the amount passes through. Its height is its total.
- 230,110 [Link](#the-data-of-a-sankey-diagram) What goes from one node to the next. Its width is its amount.
- 108,226 [Node label](#nodes-and-labels) The name of the node, inside the diagram or beside it.
- 424,204 [Node value](#nodes-and-labels) The total, if you turn it on.
- 636,62 [Column](#the-data-of-a-sankey-diagram) One step. FusionCharts works out how many there are.
- 186,375 [Legend](/docs/customization/legend) The nodes and their colors. You can often leave it out.
```

## Chart types

| Type | Draws |
| --- | --- |
| `sankey` | Nodes in columns, joined by links |

## The data of a Sankey diagram

`nodes` lists the places. `links` says how much goes from one node to the next.

```js
nodes: [{ label: "Crew" }, { label: "Island" }],
links: [{ from: "Crew", to: "Island", value: 22 }],
```

- A link finds its nodes by their `label`. If you give the nodes an `id`, the links must use the `id` instead.
- Add every node once to `nodes`.
- Add one link for each pair of nodes. If a pair is listed twice, the diagram draws two bands.

FusionCharts puts the nodes in columns by following the links. It makes each node as tall as the total that passes through it.

These are the settings of one node:

```settings sankey nodes
label
color
showLabel
showValue
labelPosition
```

These are the settings of one link:

```settings sankey links
from
to
value
color
alpha
curvature
```

## Colors

Each node has a `color`. `linkColor` in `chart` sets the color of the links:

| `linkColor` | Each link has | Use it to show |
| --- | --- | --- |
| `source`, the default | The color of the node it leaves | Where things come from |
| `target` | The color of the node it reaches | Where things end up |
| `blend` | A blend from one color to the other | Both ends |
| `#8A6EFF` | That color | A quiet background for one marked link |

To mark one path, set a gray `linkColor` for all links and give one link its own `color`. The next chart marks the electricity that Sweden sends abroad.

```js example title="One link in color" height=450 try="All the others = linkColor: #C9CCDA|source|blend" try="Opacity = linkAlpha: 20|45|80"
{
  type: "sankey",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "A fifth of Sweden's electricity goes abroad",
      subCaption: "Terawatt-hours in 2024",
      linkColor: "#C9CCDA",
      linkAlpha: 45,
      showNodeValues: 1,
      showLegend: 0,
    },
    nodes: [
      { label: "Hydro, wind and solar", color: "#12C0DE" },
      { label: "Thermal plants", color: "#8A6EFF" },
      { label: "Imports", color: "#C99A1E" },
      { label: "Electricity", color: "#3E92F0" },
      { label: "Homes and services", color: "#1FBD87", labelPosition: "start" },
      { label: "Industry", color: "#D6469E", labelPosition: "start" },
      { label: "Exports", color: "#F0722A", labelPosition: "start" },
      { label: "Other uses and losses", color: "#8A90A6", labelPosition: "start" },
    ],
    links: [
      { from: "Hydro, wind and solar", to: "Electricity", value: 109 },
      { from: "Thermal plants", to: "Electricity", value: 62.9 },
      { from: "Imports", to: "Electricity", value: 5.7 },
      { from: "Electricity", to: "Homes and services", value: 69 },
      { from: "Electricity", to: "Industry", value: 44.3 },
      { from: "Electricity", to: "Exports", value: 39.1, color: "#F0722A", alpha: 80 },
      { from: "Electricity", to: "Other uses and losses", value: 25.2 },
    ],
  },
}
```

The orange link has its own `color` and `alpha`, and both win over the settings in `chart`. Say in the caption what the marked link shows.

## Top to bottom

`orientation: "vertical"` runs the diagram from top to bottom. It suits a narrow page and short names. For long names, stay with the horizontal layout.

```js example title="Where the sunlight goes" height=460 try="Direction = orientation: vertical|horizontal" try="Values = showNodeValues: 0|1"
{
  type: "sankey",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where the sunlight that reaches Earth goes",
      subCaption: "Watts for each square meter",
      orientation: "vertical",
      showNodeValues: 1,
      decimals: 0,
      linkColor: "target",
      showLegend: 0,
    },
    nodes: [
      { label: "Sunlight", color: "#C99A1E" },
      { label: "Absorbed", color: "#F0722A" },
      { label: "Reflected", color: "#3E92F0" },
      { label: "Ground", color: "#1FBD87" },
      { label: "Air", color: "#F0507A" },
    ],
    links: [
      { from: "Sunlight", to: "Absorbed", value: 240.4 },
      { from: "Sunlight", to: "Reflected", value: 99.9 },
      { from: "Absorbed", to: "Ground", value: 163.3 },
      { from: "Absorbed", to: "Air", value: 77.1 },
    ],
  },
}
```

The ground takes in twice as much sunlight as the air. The links have the color of the node they reach, so the colors show the result.

## Nodes and labels

```settings sankey
nodeWidth
nodeSpacing
nodeRelaxation
nodeLabelPosition
nodeLabelPadding
nodeLinkPadding
showNodeLabels
showNodeValues
```

- `nodeSpacing` is the gap between the nodes of a column. A larger gap leaves less height for the bands.
- `nodeWidth: 0` hides the nodes and draws only the bands.
- `nodeLabelPosition` puts the names after the nodes by default. It also takes `start` and `inside`.
- `labelPosition` on a node changes only that node. Set it to `start` in the last column if long names are cut off, as in the chart above.
- `showNodeValues: 1` prints the total behind each name. `showValue` on a node does it for that node alone.

## The links

| Setting | Effect |
| --- | --- |
| `linkCurvature` | How much the bands bend, from 0 for straight edges to 1 |
| `linkAlpha` | The opacity of the bands. Keep it well below 100, so that crossing links stay visible |
| `nodeLinkPadding` | A gap between a node and its links |

## What readers can do

A Sankey diagram reacts to the mouse without any code:

- **Point at a link** to fade everything that isn't on it. The tooltip shows the amount.
- **Point at a node** to mark all its links.
- **Drag a node** up or down. The nodes around it move out of the way, unless `nodeRelaxation` is 0.

The diagram doesn't save the new places of the nodes. To stop readers from moving them, set `enableDrag: 0`.

## Text of the tooltip

Nodes and links have separate texts. Set `plotToolText` for the nodes and `linkToolText` for the links. `toolText` on one node or link changes only that one.

| Placeholder | Works on | Prints |
| --- | --- | --- |
| `$label` | Nodes | The name of the node |
| `$nodeDataValue` | Nodes | The total of the node, formatted |
| `$from` | Links | Where the link starts |
| `$to` | Links | Where the link ends |
| `$linkDataValue` | Links | What the link carries, formatted |

`$nodeValue` and `$linkValue` print the same numbers without a format.

```js
linkToolText: "$linkDataValue TWh from $from to $to",
```

## React to a click

The event `dataPlotClick` runs for a node and passes its `label` and its `value`. The event `linkClick` runs for a link and also passes its two ends as `from` and `to`.

```js
events: {
  dataPlotClick(event, args) {
    console.log(args.label, args.value);
  },
  linkClick(event, args) {
    console.log(`${args.from} to ${args.to}: ${args.value}`);
  },
}
```

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | Add `nodes`. The links alone aren't enough |
| "Self loops and circular links are not supported" | A link goes back to an earlier step or to its own node. Take it out, or use a [chord diagram](/docs/charts/chord) |
| A node and its links are missing | Add the node to `nodes`, or correct the spelling of its label |
| Two bands between the same nodes | The link is listed twice. Add the two amounts first |
| A node is taller than its links on one side | More comes in than goes out. Add the missing link, for example one to "Losses" |
| Very thin bands | Combine the smallest flows into one link |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Sankey demo](/demos/charts/sankey-diagram) The chart with its code in every framework.
- [A larger Sankey](/demos/charts/advanced-sankey-diagram) A country's energy, from source to use.
- [Sankey settings](/docs/api/settings/sankey) Every setting, by the part of the chart it changes.
- [Chord diagram](/docs/charts/chord) Flows that go both ways.
```
