---
title: Marimekko charts
line: Show the size of each group and its parts
search: Marimekko charts with columns to scale
description: Show the size of each group as the width of a column, and its split as the parts inside. Includes how to set the widths yourself.
---

A Marimekko chart is a stacked column chart in which the width has a meaning too. The width of a column is the size of its group, and the blocks inside show how the group is split. The area of a block shows how much it counts in the whole. The chart is also called a mosaic plot or a Mekko.

Use a Marimekko chart for a few groups of different sizes, each split into the same parts. Don't use it when readers need exact values, because people compare areas less well than lengths. Use a [stacked chart](/docs/charts/stacked) with totals for that.

The chart below shows World Heritage sites. Each column is a country, and the blocks show the kinds of sites. Turn off "Heights as shares" to see amounts instead of percentages.

```js example title="World Heritage sites" height=460 try="Heights as shares = usePercentDistribution: 0|1" try="Running width = showXAxisPercentValues: 0|1"
{
  type: "marimekko",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World Heritage sites in four countries",
      xAxisName: "The width shows all sites together",
      usePercentDistribution: 1,
      showXAxisPercentValues: 0,
      paletteColors: "#F0722A,#1FBD87,#8A6EFF",
    },
    categories: [{ category: [{ label: "Italy" }, { label: "China" }, { label: "France" }, { label: "Germany" }] }],
    dataset: [
      { seriesName: "Mixed", data: [{ value: 0 }, { value: 4 }, { value: 2 }, { value: 0 }] },
      { seriesName: "Natural", data: [{ value: 6 }, { value: 15 }, { value: 7 }, { value: 3 }] },
      { seriesName: "Cultural", data: [{ value: 56 }, { value: 42 }, { value: 47 }, { value: 52 }] },
    ],
  },
}
```

Italy has the widest column, so it has the most sites. China comes second, and a quarter of its sites are natural. The chart worked out these widths and shares from the plain counts in `dataset`.

## When to use a Marimekko chart

| Your data | Use |
| --- | --- |
| A few groups of different sizes, split into the same parts | A Marimekko chart |
| Groups of about the same size | A [stacked chart](/docs/charts/stacked) in 100% mode |
| Values that readers need exactly | A [stacked chart](/docs/charts/stacked) with the totals on top |
| Many groups, or parts that differ from group to group | A [treemap](/docs/charts/treemap) |
| Two groupings and only one number | A [heat map](/docs/charts/heat-map) |
| Change over time | A [stacked area chart](/docs/charts/stacked) |

## Build a Marimekko chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). The Marimekko chart is in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `marimekko`. There are no other types.
2. Write the names of your groups in `categories`, one for each column.
3. Add one `dataset` entry for each part, with a value for every column.
4. Pass plain amounts. The chart works out the shares and the widths.
5. In `dataSource.chart`, say in `xAxisName` what the width means. Readers don't expect the width to have a meaning.
6. Set a `caption`, and set `theme` to `nova-light`.

This program follows the six steps. It also turns off the [running total of the widths](#print-numbers-on-the-chart):

```js program title="A first Marimekko chart"
{
  type: "marimekko",
  dataSource: {
    chart: {
      caption: "World Heritage sites",
      xAxisName: "The width shows all sites together",
      theme: "nova-light",
      showXAxisPercentValues: 0,
    },
    categories: [{ category: [{ label: "Italy" }, { label: "China" }, { label: "France" }] }],
    dataset: [
      { seriesName: "Natural", data: [{ value: 6 }, { value: 15 }, { value: 7 }] },
      { seriesName: "Cultural", data: [{ value: 56 }, { value: 42 }, { value: 47 }] },
    ],
  },
}
```

You should see three columns of the same height and different widths, each with two blocks. If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of a Marimekko chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a Marimekko chart"
{
  type: "marimekko",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World Heritage sites in four countries",
      xAxisName: "The width shows all sites together",
      showSum: 1,
      paletteColors: "#F0722A,#1FBD87,#8A6EFF",
    },
    categories: [{ category: [{ label: "Italy" }, { label: "China" }, { label: "France" }, { label: "Germany" }] }],
    dataset: [
      { seriesName: "Mixed", data: [{ value: 0 }, { value: 4 }, { value: 2 }, { value: 0 }] },
      { seriesName: "Natural", data: [{ value: 6 }, { value: 15 }, { value: 7 }, { value: 3 }] },
      { seriesName: "Cultural", data: [{ value: 56 }, { value: 42 }, { value: 47 }, { value: 52 }] },
    ],
  },
}
---
- 582,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 347,67 [Total](#print-numbers-on-the-chart) The sum of the column, in your own unit.
- 40,98 [Y-axis](#show-shares-or-amounts) The share of each part, from 0% to 100%.
- 329,180 **Block** One part of one column. Its area shows how much it counts overall.
- 595,259 **Width** The share of this column in the grand total.
- 278,287 [Running total](#print-numbers-on-the-chart) The widths up to this line, added up.
- 181,317 [Label](/docs/customization/labels) The name of the column.
- 512,345 [X-axis name](/docs/customization/axes) The best place to explain the width.
- 544,388 [Legend](#control-what-a-click-in-the-legend-does) The name and the color of each part.
```

## Data for a Marimekko chart

A Marimekko chart takes the data of a [stacked chart](/docs/charts/stacked). The columns go in `categories`, and each part is one entry in `dataset`. The chart adds up each column to set its width.

```js
categories: [{ category: [{ label: "Italy" }, { label: "China" }] }],
dataset: [
  { seriesName: "Natural", data: [{ value: 6 }, { value: 15 }] },
  { seriesName: "Cultural", data: [{ value: 56 }, { value: 42 }] },
]
```

- Send `{}` for a part that a column doesn't have, so that the values after it stay in place.
- Don't send negative values. The chart drops the minus sign and draws them as positive ones.

## Show shares or amounts

`usePercentDistribution` decides what the height of a column means:

| `usePercentDistribution` | Height of a column | Axis |
| --- | --- | --- |
| `1`, the default | All columns are equally tall, and the blocks are shares | From 0% to 100% |
| `0` | The total of the column | Your own numbers |

With `0`, a larger group is both wider and taller, so its size counts twice. Use `0` when you [set the widths yourself](#set-the-widths-yourself).

```settings marimekko
usePercentDistribution
showXAxisPercentValues
showSum
showValues
```

## Set the widths yourself

The width of a column can also be a different measure from its height. Give each category a `widthPercent`, and set `usePercentDistribution` to `0` so that the heights keep your own unit.

In the chart below, the width is the share of the ocean's surface, and the height is the average depth. The area is the amount of water.

```js example title="How much water each ocean holds" height=440
{
  type: "marimekko",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How much water each ocean holds",
      xAxisName: "Share of the ocean's surface",
      yAxisName: "Average depth",
      numberSuffix: " m",
      formatNumberScale: 0,
      usePercentDistribution: 0,
      showXAxisPercentValues: 0,
      showLegend: 0,
      labelDisplay: "stagger",
      plotToolText: "<b>$label</b><br>$dataValue deep<br>$xAxisPercentValue of the surface",
    },
    categories: [
      {
        category: [
          { label: "Pacific", widthPercent: 46.6 },
          { label: "Atlantic", widthPercent: 23.5 },
          { label: "Indian", widthPercent: 19.5 },
          { label: "Southern", widthPercent: 6.1 },
          { label: "Arctic", widthPercent: 4.3 },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Average depth",
        data: [
          { value: 3970, color: "#3E92F0" },
          { value: 3646, color: "#1FBD87" },
          { value: 3741, color: "#F0722A" },
          { value: 3270, color: "#8A6EFF" },
          { value: 1205, color: "#F0507A" },
        ],
      },
    ],
  },
}
```

The Pacific is the widest and the deepest, so its block holds about half of all the water.

> [!NOTE]
> The widths must add up to 100. If they don't, the chart ignores all of them and works out its own.

## Print numbers on the chart

A Marimekko chart can print four kinds of numbers. Turn on the ones your readers need, and leave the rest to the tooltip.

| Setting | Prints | With a Nova theme |
| --- | --- | --- |
| `showXAxisPercentValues` | A running total of the widths, between the columns | On |
| `showSum` | The total of each column, above it | Off |
| `showValues` | The amount in each block | Off |
| `showPercentValues` | The share of each block in its column, together with `showValues` | Off |

Without a theme, `showSum` and `showValues` are on. Set them to `0` or `1` to get the same chart with any theme.

The running total can confuse readers. The number after the second column is the width of the first two columns together, not of the second one alone. Set `showXAxisPercentValues` to `0` to remove it, and put the width in the tooltip.

## Tooltip placeholders in a Marimekko chart

One tooltip shows all parts of the column under the pointer. To write your own text, use these in `plotToolText`, together with the [common placeholders](/docs/customization/tooltips):

| Placeholder | Gives |
| --- | --- |
| `$dataValue` | The amount in the block |
| `$percentValue` | The share of the part in its column |
| `$xAxisPercentValue` | The width of the column |
| `$sum` | The total of the column |

## Control what a click in the legend does

A click on a name in the legend hides that part. The chart then works out all shares and widths again, so every column moves. In the chart of World Heritage sites, China becomes the widest column when you hide the cultural sites.

To keep the chart as it is, set `interactiveLegend` to `0`. The legend then shows the names without reacting to clicks.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The data has the shape for one series. Put the labels in `categories` and the values in `dataset` |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| Blocks too thin to read | Keep about six columns and six parts, and add up the rest |
| Names that overlap | Set `labelDisplay` to `"stagger"`, which puts the names on two lines |
| Widths that are ignored | Make the `widthPercent` values add up to 100 |
| A zero printed at the top of a column | Put the part with the most zeros in the first `dataset` entry, so that it sits at the bottom |
| Percentages that don't fit any column | They are the running total. Set `showXAxisPercentValues` to `0` |
| Column names on their side after a click in the legend | Set `interactiveLegend` to `0` |

## Related

```tiles
- [Marimekko demo](/demos/charts/marimekko) The same chart with its code in every framework.
- [Variable width column demo](/demos/charts/variable-width-column) Widths that come from your own data.
- [All Marimekko settings](/docs/api/settings/marimekko) Every setting, by the part of the chart it changes.
- [Treemap](/docs/charts/treemap) Areas for many more parts.
```
