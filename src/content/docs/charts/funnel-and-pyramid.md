---
title: Funnel and pyramid charts
line: Show what remains after each stage
search: Funnel and pyramid charts in JavaScript
description: Show how many remain after each stage with a funnel, or how a whole is built up in layers with a pyramid.
---

A funnel shows how many people or things are left after each stage. Every stage is a part of the one before, and readers look for the step where most drop out. A pyramid shows a whole in layers, usually with the smallest at the top. The layers add up to the whole, and nobody moves from one to the next.

Use a funnel for steps toward a goal, such as visitors who fill a basket and then pay. Use a pyramid for ordered layers, such as income groups. Don't use a funnel when people can skip a stage, because it shows losses that never happened.

The chart below is a funnel with three stages. Turn on the percentages, or turn off "Draw the steps" to get one slice for each stage.

```js example title="From the trip to the drive" height=440 try="Percentages = showPercentValues: 0|1" try="Draw the steps = streamlinedData: 0|1"
{
  type: "funnel",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "People who reached the Moon",
      showPercentValues: 0,
      streamlinedData: 1,
      showLabelsAtCenter: 1,
      paletteColors: "#3E92F0,#F0722A,#1FBD87",
    },
    data: [
      { label: "Traveled to the Moon", value: 28 },
      { label: "Walked on the Moon", value: 12 },
      { label: "Rode the lunar rover", value: 6 },
    ],
  },
}
```

The funnel draws the steps between the stages, so three stages make two slices. The blue slice is the tallest, because the first step lost the most people. `showPercentValues` switches between numbers and percentages.

## When to use a funnel or a pyramid

| Your data | Use |
| --- | --- |
| Stages where each one is a part of the one before | A funnel |
| Ordered layers that add up to a whole | A pyramid |
| Parts of a whole without an order | A [pie or doughnut](/docs/charts/pie-and-doughnut) |
| The same stages for two groups | [Columns](/docs/charts/multi-series) side by side |
| Stages where people can go back or take different routes | A [Sankey diagram](/docs/charts/sankey) |
| A total that rises and falls on the way | A [waterfall](/docs/charts/waterfall) |
| Stages that readers compare exactly | [Bars](/docs/charts/column-and-bar) in the order of the stages |

## Build a funnel or a pyramid

Before you start, [install FusionCharts](/docs/getting-started/quick-start). Both types are in the `fusioncharts/widgets` file, which you load beside the main library.

1. Set `type` to `funnel` or `pyramid`.
2. Add a list called `data` to `dataSource`. Give each stage or layer a `label` and a `value`.
3. In `dataSource.chart`, set `showPercentValues` to `0` for numbers, or to `1` for percentages.
4. Set `showLabelsAtCenter` to `1` to print short names on the slices. Leave it out for long names, which then stand beside the chart.
5. Set a `caption` that names the first stage or the whole, and set `theme` to `nova-light`.

This program follows the five steps:

```js program title="A first funnel chart"
{
  type: "funnel",
  dataSource: {
    chart: {
      caption: "People who reached the Moon",
      theme: "nova-light",
      showPercentValues: 0,
      showLabelsAtCenter: 1,
    },
    data: [
      { label: "Traveled to the Moon", value: 28 },
      { label: "Walked on the Moon", value: 12 },
      { label: "Rode the lunar rover", value: 6 },
    ],
  },
}
```

You should see a funnel with two slices and the name of the first stage above it. If you see a message in place of the funnel, look it up under [common problems](#common-problems).

## The parts of a funnel chart

Funnels and pyramids have no axis. The numbers stand on the slices or beside them.

```js parts title="The parts of a funnel chart"
{
  type: "funnel",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "People who reached the Moon",
      subCaption: "From 1968 to 2026",
      showPercentValues: 0,
      showLabelsAtCenter: 1,
      showLegend: 1,
      paletteColors: "#8CC2F7,#F89A66,#6FD9AE",
    },
    data: [
      { label: "Traveled to the Moon", value: 28 },
      { label: "Walked on the Moon", value: 12 },
      { label: "Rode the lunar rover", value: 6, isSliced: 1 },
    ],
  },
}
---
- 526,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 456,57 [Subcaption](/docs/customization/titles) A second line for the unit, the period or the source.
- 472,93 **First stage** The number everything starts from. It has no slice of its own.
- 540,145 [Slice](#choose-what-a-slice-of-a-funnel-shows) One step. The taller it is, the more were lost on the way.
- 472,188 [Label and value](#place-the-labels) The next stage, and how many reached it.
- 580,324 [Slice pulled out](#pull-a-slice-out) It stands apart to catch the eye. A click does the same.
- 561,388 [Legend](/docs/customization/legend) The names once more, with the color of each slice.
```

## Data for a funnel or a pyramid

Each entry in `data` is one stage or one layer. Pass how many are left at each stage, not how many were lost.

```js
data: [
  { label: "Traveled to the Moon", value: 28 },
  { label: "Walked on the Moon", value: 12 },
]
```

- A funnel sorts the stages from large to small.
- A pyramid keeps your order, with the first entry at the top.

```settings funnel data
label
value
color
isSliced
link
toolText
```

Keep to five or six slices. With more, the names no longer fit, so join the small ones.

## Choose what a slice of a funnel shows

`streamlinedData` decides whether a funnel draws the steps or the stages:

| `streamlinedData` | Slices | Height of a slice |
| --- | --- | --- |
| `1`, the default | One for each step between two stages | How many were lost in the step |
| `0` | One for each stage | How many the stage has |

With `1`, the label of a slice names the stage at its lower edge. The first stage has no slice, so its name stands above the funnel.

## Show percentages in a funnel

A funnel can count its percentages in two ways:

| Settings | Each stage as a share of | Answers |
| --- | --- | --- |
| `showPercentValues: 1` | The first stage | How many made it this far? |
| `showPercentValues: 1` and `percentOfPrevious: 1` | The stage before | Where do we lose the most? |

Switch between the two below:

```js example title="Two ways to count percentages" height=420 try="Compared with the stage before = percentOfPrevious: 0|1" try="Same slant = useSameSlantAngle: 0|1" try="Flat = is2D: 0|1"
{
  type: "funnel",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "People who reached the Moon",
      showPercentValues: 1,
      percentOfPrevious: 0,
      useSameSlantAngle: 0,
      is2D: 1,
      showLabelsAtCenter: 1,
      paletteColors: "#8A6EFF,#F0507A",
    },
    data: [
      { label: "Traveled to the Moon", value: 28 },
      { label: "Walked on the Moon", value: 12 },
      { label: "Rode the lunar rover", value: 6 },
    ],
  },
}
```

The two ways give different numbers for the same stage, so say in the caption which one you show:

| Stage | Of the first stage | Of the stage before |
| --- | --- | --- |
| Walked on the Moon | 42.86% | 42.86% |
| Rode the lunar rover | 21.43% | 50% |

> [!WARNING]
> With `streamlinedData: 0`, the percentages are shares of all values added up. Set `showPercentValues` to `0` there.

## Read and style a pyramid

In a pyramid, the height of a layer follows its value, and its percentage is the share of the total. The chart below shows what the universe is made of. Turn off "Flat" to give it depth, or pull the layers apart.

```js example title="Most of the universe can't be seen" height=440 try="Flat = is2D: 0|1" try="Pull the layers apart = isSliced: 0|1"
{
  type: "pyramid",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the universe is made of",
      is2D: 1,
      isSliced: 0,
      showLabels: 0,
      showLegend: 1,
      showPercentValues: 1,
      paletteColors: "#F0722A,#8A6EFF,#3E92F0",
    },
    data: [
      { label: "Ordinary matter", value: 5 },
      { label: "Dark matter", value: 27 },
      { label: "Dark energy", value: 68 },
    ],
  },
}
```

Compare the heights of the layers, not their areas. The lowest layer looks larger than its value, because it is also the widest.

The top layer is too small for a label, so `showLabels: 0` and `showLegend: 1` move the names to the legend.

## Pull a slice out

A click pulls a slice out, and another click puts it back. To start with a slice pulled out, set `isSliced: 1` on its entry in `data`. The same setting in `chart` separates all slices. Pull out one slice only, so that readers know where to look.

## Place the labels

The names of a funnel or a pyramid have three possible places:

| Place | Set | Good for |
| --- | --- | --- |
| Beside the slices | Nothing, this is the default | Long names on a wide chart |
| On the slices | `showLabelsAtCenter: 1` | Short names, and phones |
| In the legend | `showLabels: 0` and `showLegend: 1` | Slices too thin for text |

On a phone, long names beside the slices are cut off. The legend of a funnel lists the slices, so the first stage is missing from it. Name that stage in the caption.

## Draw the chart flat or with depth

With the Nova themes, both charts are flat, and flat slices are easier to compare. These settings change the shape:

| Setting | What it does |
| --- | --- |
| `is2D: 0` | Draws a round funnel, or a solid pyramid |
| `isHollow: 0` | Closes the open top of a round funnel |
| `use3DLighting: 1` | Gives a flat pyramid a light and a dark half |
| `useSameSlantAngle: 1` | Gives a funnel straight sides. The width of a slice then no longer follows its value |
| `showPlotBorder: 1` | Draws lines between the slices, on a flat chart only |

```settings funnel
is2D
isHollow
useSameSlantAngle
showPlotBorder
plotBorderColor
plotBorderThickness
```

## Tooltip placeholders in a funnel or a pyramid

Use these in `plotToolText`, beside `$label` and `$value`:

| Placeholder | In a funnel | In a pyramid |
| --- | --- | --- |
| `$percentValue` | The share of the first stage | The share of the total |
| `$percentOfPrevValue` | The share of the stage before | Has no use, as the layers are not stages |
| `$sum` | The value of the first stage | The total |

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported" | Load `fusioncharts/widgets` as well |
| Two slices for three stages | A funnel draws the steps. Set `streamlinedData` to `0` for one slice each |
| A stage without a slice | The stage has the same value as the one before, so nothing was lost. Set `streamlinedData` to `0` to see all stages |
| Stages in the wrong order | A funnel sorts by value. If a later stage is larger than an earlier one, use another chart |
| Names cut to a few letters | Set `showLabelsAtCenter` to `1`, or move the names to the legend |
| Percentages that add up to 100 in a funnel | `streamlinedData` is `0`. Show the values instead |

## Related

```tiles
- [Funnel demo](/demos/charts/funnel) The same chart with its code in every framework.
- [Pyramid demo](/demos/charts/pyramid) Energy at each level of a spring in Florida.
- [All funnel settings](/docs/api/settings/funnel) Every setting, by the part of the chart it changes.
- [All pyramid settings](/docs/api/settings/pyramid) Every setting, by the part of the chart it changes.
```
