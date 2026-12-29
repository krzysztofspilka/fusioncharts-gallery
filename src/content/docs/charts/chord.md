---
title: Chord diagram
line: Show what moves between places, both ways
search: Chord diagrams for flows in both ways
description: Show how much moves both ways between a few places, such as people or trade, drawn as ribbons across a circle.
---

A chord diagram shows how much several places exchange with each other in both directions, such as trade between countries.

- Each place is a **node**, drawn as an arc on the edge of a circle.
- A **ribbon** joins two nodes that exchange something. Each end of the ribbon is as wide as the amount that goes one way.

This page shows you how to build a chord diagram and how to choose what the arcs and the colors stand for.

```js example title="Electricity across the Nordic borders" height=480 try="Arcs = mode: pre|post" try="Ring = nodeThickness: 8|16|32"
{
  type: "chord",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Electricity traded between Nordic countries in 2025",
      numberSuffix: " TWh",
      mode: "pre",
      linkColorByDominance: 0,
      nodeThickness: 16,
    },
    nodes: [
      { label: "Sweden", color: "#3E92F0" },
      { label: "Norway", color: "#F0507A" },
      { label: "Denmark", color: "#F0722A" },
      { label: "Finland", color: "#1FBD87" },
    ],
    links: [
      { from: "Sweden", to: "Denmark", value: 11.11 },
      { from: "Sweden", to: "Finland", value: 10.61 },
      { from: "Sweden", to: "Norway", value: 6.66 },
      { from: "Norway", to: "Denmark", value: 8.32 },
      { from: "Norway", to: "Sweden", value: 3.07 },
      { from: "Norway", to: "Finland", value: 0.28 },
      { from: "Denmark", to: "Norway", value: 1.16 },
      { from: "Denmark", to: "Sweden", value: 0.38 },
      { from: "Finland", to: "Sweden", value: 0.66 },
      { from: "Finland", to: "Norway", value: 0.05 },
    ],
  },
}
```

The arcs show what each country sends, and Sweden sends the most. A ribbon has the color of the country that sends more. The ribbon between Sweden and Finland is wide on the Swedish side and very narrow on the Finnish side. Point at it to read both amounts.

## When to use a chord diagram

Use a chord diagram for four to eight places that exchange something with each other. Many readers don't know this chart, so explain it in the title or the subtitle.

| Your data | Use instead |
| --- | --- |
| Everything flows one way, in steps | A [Sankey diagram](/docs/charts/sankey) |
| Readers need every number | A [heat map](/docs/charts/heat-map) with the same places on both sides |
| One place and its partners | A [bar chart](/docs/charts/column-and-bar) of the partners |
| Places on a map | [Markers and lines on a map](/docs/fusionmaps/markers) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The chord diagram is in the module `fusioncharts/powercharts`, which you load after the main one.

## Build a chord diagram

1. **Set the type** to `chord`.
2. **List the nodes.** Give each place a `label` and a `color` in `nodes`.
3. **List the links.** Each entry in `links` goes `from` one node `to` another. Its `value` is the amount. Write one entry for each direction.
4. **Choose what the arcs show.** For what each node sends, set `mode: "pre"` together with `linkColorByDominance: 0`.
5. **Explain the arcs.** Say in the title or the subtitle whether a long arc means "sends a lot" or "receives a lot".

```js program title="A first chord diagram"
{
  type: "chord",
  dataSource: {
    chart: {
      caption: "Electricity sent across the border in 2025",
      numberSuffix: " TWh",
      mode: "pre",
      linkColorByDominance: 0,
      theme: "nova-light",
    },
    nodes: [
      { label: "Sweden", color: "#3E92F0" },
      { label: "Norway", color: "#F0507A" },
      { label: "Denmark", color: "#F0722A" },
    ],
    links: [
      { from: "Sweden", to: "Denmark", value: 11.11 },
      { from: "Denmark", to: "Sweden", value: 0.38 },
      { from: "Sweden", to: "Norway", value: 6.66 },
      { from: "Norway", to: "Sweden", value: 3.07 },
      { from: "Norway", to: "Denmark", value: 8.32 },
      { from: "Denmark", to: "Norway", value: 1.16 },
    ],
  },
}
```

You see a circle with one arc for each node and a ribbon between the nodes that are linked. If a ribbon ends in a point, one direction has no entry in `links`. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a chord diagram

```js parts title="The parts of a chord diagram" height=470
{
  type: "chord",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Electricity traded between Nordic countries in 2025",
      numberSuffix: " TWh",
      mode: "pre",
      linkColorByDominance: 0,
      nodeThickness: 18,
    },
    nodes: [
      { label: "Sweden", color: "#3E92F0" },
      { label: "Norway", color: "#F0507A" },
      { label: "Denmark", color: "#F0722A" },
      { label: "Finland", color: "#1FBD87" },
    ],
    links: [
      { from: "Sweden", to: "Denmark", value: 11.11 },
      { from: "Denmark", to: "Sweden", value: 0.38 },
      { from: "Sweden", to: "Finland", value: 10.61 },
      { from: "Finland", to: "Sweden", value: 0.66 },
      { from: "Sweden", to: "Norway", value: 6.66 },
      { from: "Norway", to: "Sweden", value: 3.07 },
      { from: "Norway", to: "Denmark", value: 8.32 },
      { from: "Denmark", to: "Norway", value: 1.16 },
    ],
  },
}
---
- 472,206 [Arc](#sent-or-received) One node. The longer it is, the more it sends or receives.
- 336,176 [Ribbon](#the-data-of-a-chord-diagram) What two nodes exchange, in both directions.
- 446,244 [Ribbon end](#the-data-of-a-chord-diagram) What goes one way. It is as wide as the amount.
- 254,122 [Node label](#shape-and-labels) The name of the node, outside the circle.
- 178,414 [Legend](/docs/customization/legend) A click on a name takes the node out.
```

## Chart types

| Type | Draws |
| --- | --- |
| `chord` | A circle of nodes with ribbons across it |

## The data of a chord diagram

`nodes` lists the places. `links` says how much goes from one node to the other. Each direction is its own entry.

```js
nodes: [{ label: "Sweden" }, { label: "Norway" }],
links: [
  { from: "Sweden", to: "Norway", value: 6.66 },
  { from: "Norway", to: "Sweden", value: 3.07 },
]
```

The two entries make one ribbon. Its Swedish end is about twice as wide as its Norwegian end.

- A node can link to itself. The ribbon then starts and ends on the same arc. Use it for what stays in place, such as customers who didn't switch.
- The nodes follow the order in which the links first name them. Sort the links to put two nodes next to each other.

## Sent or received

The length of an arc is a total. `mode` sets which one, and `linkColorByDominance` sets which node gives a ribbon its color. Set the two together:

| To show | `mode` | `linkColorByDominance` |
| --- | --- | --- |
| What each node sends | `pre` | `0` |
| What each node receives. This is the default | `post` | `1` |

For customers who switch between two phone companies, `pre` shows how many customers each company loses, and `post` shows how many it wins.

The next chart shows the same trade as the first one, in half a circle. Its arcs show what each country receives.

```js example title="Sent and received in half a circle" height=440 try="Arcs = mode: post|pre" try="Circle = totalAngle: 180|270|360" try="Space between = nodeSpacing: 2|5|12"
{
  type: "chord",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Who receives electricity from its neighbors",
      subCaption: "Nordic countries in 2025",
      numberSuffix: " TWh",
      mode: "post",
      linkColorByDominance: 1,
      startingAngle: 270,
      totalAngle: 180,
      nodeSpacing: 5,
      nodeThickness: 20,
      showLegend: 0,
    },
    nodes: [
      { label: "Sweden", color: "#3E92F0" },
      { label: "Norway", color: "#F0507A" },
      { label: "Denmark", color: "#F0722A" },
      { label: "Finland", color: "#1FBD87" },
    ],
    links: [
      { from: "Sweden", to: "Denmark", value: 11.11 },
      { from: "Denmark", to: "Sweden", value: 0.38 },
      { from: "Sweden", to: "Finland", value: 10.61 },
      { from: "Finland", to: "Sweden", value: 0.66 },
      { from: "Sweden", to: "Norway", value: 6.66 },
      { from: "Norway", to: "Sweden", value: 3.07 },
      { from: "Norway", to: "Denmark", value: 8.32 },
      { from: "Denmark", to: "Norway", value: 1.16 },
      { from: "Norway", to: "Finland", value: 0.28 },
      { from: "Finland", to: "Norway", value: 0.05 },
    ],
  },
}
```

Denmark receives the most. Press `pre`, and its arc becomes short, because Denmark sends little.

## Follow one ribbon

When a reader points at a ribbon, the others fade. `unfocussedAlpha` sets how far.

A click on a node, or on its name in the legend, takes the node out of the diagram. The other nodes then share the whole circle. The node keeps a small place, and a second click brings it back.

```js example title="Follow one ribbon" height=460 try="The others = unfocussedAlpha: 10|50|100" try="Click to take out = enableToggle: 0|1"
{
  type: "chord",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Point at a ribbon, then click a country",
      numberSuffix: " TWh",
      mode: "pre",
      linkColorByDominance: 0,
      unfocussedAlpha: 10,
      enableToggle: 1,
      linkToolText: "$dominantNode sends $dominantFlowDataValue<br>$subservientNode sends $subservientFlowDataValue",
    },
    nodes: [
      { label: "Sweden", color: "#8A6EFF" },
      { label: "Norway", color: "#1FBD87" },
      { label: "Denmark", color: "#C99A1E" },
      { label: "Finland", color: "#12C0DE" },
    ],
    links: [
      { from: "Sweden", to: "Denmark", value: 11.11 },
      { from: "Sweden", to: "Finland", value: 10.61 },
      { from: "Sweden", to: "Norway", value: 6.66 },
      { from: "Norway", to: "Denmark", value: 8.32 },
      { from: "Norway", to: "Sweden", value: 3.07 },
      { from: "Denmark", to: "Norway", value: 1.16 },
      { from: "Denmark", to: "Sweden", value: 0.38 },
      { from: "Finland", to: "Sweden", value: 0.66 },
    ],
  },
}
```

`minNodeSize` sets the size of a node that is out. `enableToggle: 0` turns off this feature.

## Shape and labels

```settings chord
chordRadius
startingAngle
totalAngle
nodeThickness
nodeSpacing
nodeLinkPadding
nodeLabelPosition
showNodeLabels
enableToggle
unfocussedAlpha
```

- `totalAngle: 180` draws half a circle.
- `startingAngle` turns the diagram.
- `nodeLabelPosition` puts the labels away from the ring by default, so that the names of small nodes stay readable. `outside` and `inside` need more room.

## Text of the tooltip

The tooltip of a ribbon lists both directions. To write your own text, set `linkToolText`:

| Placeholder | Prints |
| --- | --- |
| `$dominantNode` | The node that gives the ribbon its color |
| `$dominantFlowDataValue` | What that node sends with `mode: "pre"`, or receives with `post` |
| `$subservientNode` | The node on the other side |
| `$subservientFlowDataValue` | The same number for that node |

For the nodes, set `plotToolText`. `$label` prints the name of a node and `$nodeDataValue` its total. `toolText` on one node or link changes only that one.

## React to a click

The event `linkClick` runs when a reader clicks a ribbon. It passes both nodes in `linkedNodes` and the two amounts:

```js
events: {
  linkClick(event, args) {
    console.log(args.linkedNodes, args.dominantFlowValue, args.subservientFlowValue);
  },
}
```

A click on a node takes it out of the diagram, unless `enableToggle` is `0`.

## Common problems

| What you see | What to do |
| --- | --- |
| Too many ribbons to follow | Combine small nodes into one. Use at most about ten |
| A ribbon that ends in a point | One direction has no entry. Add it, unless nothing comes back |
| Long arcs in the wrong place | By default a long arc receives a lot. Set `mode: "pre"` for what is sent |
| The ribbons have the color of the smaller side | `mode` and `linkColorByDominance` don't fit together. See [the table](#sent-or-received) |
| The circle is small | Long labels take the room. Shorten them, or raise `chordRadius` |
| Readers don't know what to look at | Write one finding into the title, such as "Sweden sends the most" |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Chord demo](/demos/charts/chord-diagram) The chart with its code in every framework.
- [Chord settings](/docs/api/settings/chord) Every setting, by the part of the chart it changes.
- [Sankey diagram](/docs/charts/sankey) Flows that run one way, step by step.
- [Colors](/docs/customization/colors) Palettes for the nodes.
```
