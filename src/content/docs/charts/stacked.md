---
title: Stacked charts
line: Show how parts add up to a total
search: Stacked column and bar charts, with groups
description: Show how parts add up to a total with stacked columns or bars, as amounts or as shares of 100%, and put stacks in groups.
---

A stacked chart shows how parts add up to a total. The series stand on top of each other. The height of a whole column is the total, and each color in it is one part.

Use a stacked chart when readers need both the total and what it is made of. Don't use it for values that can't be added up, such as averages or temperatures. Draw those as [lines](/docs/charts/multi-series).

The chart below has five parts and four years. Turn on "Shares of 100%" to compare the mix of each year without its total.

```js example title="Where electricity comes from" height=440 try="Chart = type: stackedcolumn2d|stackedbar2d|stackedarea2d|stackedcolumn3d" try="Shares of 100% = stack100Percent: 0|1"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where Britain's electricity comes from",
      numberSuffix: " TWh",
      stack100Percent: 0,
    },
    categories: [
      { category: [{ label: "2010" }, { label: "2015" }, { label: "2020" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Coal", data: [{ value: 107.6 }, { value: 75.9 }, { value: 5.7 }, { value: 0 }] },
      { seriesName: "Gas", data: [{ value: 175.7 }, { value: 99.9 }, { value: 111.9 }, { value: 93.2 }] },
      { seriesName: "Nuclear", data: [{ value: 62.1 }, { value: 70.3 }, { value: 50.2 }, { value: 35.9 }] },
      { seriesName: "Renewables", data: [{ value: 26.2 }, { value: 83.4 }, { value: 133.6 }, { value: 153 }] },
      { seriesName: "Oil and other", data: [{ value: 10.5 }, { value: 9.4 }, { value: 8.8 }, { value: 11.5 }] },
    ],
  },
}
```

Each part is one entry in `dataset`, and the type puts the entries on top of each other. As amounts, the chart shows that the total fell over the years. With `stack100Percent` on, the total is hidden, and the growing share of renewables stands out.

## When to use a stacked chart

Use a stacked chart for two to about six parts.

| Your data | Use |
| --- | --- |
| Parts that add up to a total, for several labels | A stacked chart |
| One part that readers compare across the columns | A [multi-series chart](/docs/charts/multi-series), where every column starts at zero |
| One whole and a few parts | A [pie or doughnut](/docs/charts/pie-and-doughnut) |
| Columns whose width has a meaning too | A [marimekko chart](/docs/charts/marimekko) |
| Steps that lead from a start to an end | A [waterfall chart](/docs/charts/waterfall) |
| Values that can't be added up, such as rates | [Lines](/docs/charts/multi-series) |

In a stacked chart, only the bottom part starts from a common line. The parts above it are hard to compare from column to column. Put the part that matters most at the bottom.

## Build a stacked chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). All stacked types are in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `stackedcolumn2d`, or to another [stacked type](#stacked-chart-types).
2. Write the labels once, in `categories`, with one label for each column.
3. Add one `dataset` entry for each part. Give it a `seriesName` and its values in `data`, in the order of the labels.
4. Put the part that matters most first. The first entry sits at the bottom of the stack, or at the left in a bar chart.
5. In `dataSource.chart`, set `showSum` to `1` to print the totals.
6. Describe the chart with `caption` and `yAxisName`, and set `theme` to `nova-light`.

This program follows the six steps:

```js program title="A first stacked chart"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      caption: "How many teeth mammals have",
      yAxisName: "Permanent teeth",
      showSum: 1,
      theme: "nova-light",
    },
    categories: [{ category: [{ label: "Human" }, { label: "Dog" }] }],
    dataset: [
      { seriesName: "Molars", data: [{ value: 12 }, { value: 10 }] },
      { seriesName: "Premolars", data: [{ value: 8 }, { value: 16 }] },
      { seriesName: "Incisors", data: [{ value: 8 }, { value: 12 }] },
      { seriesName: "Canines", data: [{ value: 4 }, { value: 4 }] },
    ],
  },
}
```

You should see two columns with four colors each. The totals over them are 32 and 42. If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of a stacked chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a stacked chart"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How many teeth mammals have",
      yAxisName: "Permanent teeth",
      showSum: 1,
      showValues: 1,
    },
    categories: [
      { category: [{ label: "Human" }, { label: "Dog" }, { label: "Cat" }, { label: "Pig" }] },
    ],
    dataset: [
      { seriesName: "Molars", data: [{ value: 12 }, { value: 10 }, { value: 4 }, { value: 12 }] },
      { seriesName: "Premolars", data: [{ value: 8 }, { value: 16 }, { value: 10 }, { value: 16 }] },
      { seriesName: "Incisors", data: [{ value: 8 }, { value: 12 }, { value: 12 }, { value: 12 }] },
      { seriesName: "Canines", data: [{ value: 4 }, { value: 4 }, { value: 4 }, { value: 4 }] },
    ],
  },
}
---
- 558,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 32,130 [Y-axis name](/docs/customization/axes) What the total and the parts measure.
- 34,62 [Y-axis values](/docs/customization/numbers) The numbers beside the grid lines. The chart picks round ones.
- 405,115 [Grid lines](/docs/customization/grid-lines) They lead the eye from the top of a stack to its number.
- 347,95 [Total](/docs/customization/values) All the parts of one column added up.
- 127,205 **Stack** One whole column. It belongs to one label.
- 676,222 **Part** One value of one series. Its height is the value.
- 178,296 [Value](/docs/customization/values) The number of one part.
- 196,345 [Label](/docs/customization/labels) The name of a column.
- 617,388 [Legend](/docs/customization/legend) The name and the color of each part. A click hides or shows it.
```

## Stacked chart types

| Type | Draws |
| --- | --- |
| `stackedcolumn2d` | Stacked columns |
| `stackedcolumn3d` | Stacked columns with depth |
| `stackedbar2d` | Stacked bars |
| `stackedbar3d` | Stacked bars with depth |
| `stackedarea2d` | Stacked areas |
| `msstackedcolumn2d` | Groups of stacked columns |
| `msstackedbar2d` | Groups of stacked bars |

- Use columns for a few steps in time, and areas for many.
- Use bars for long names, because each name gets a line of its own.
- To add a line on top of the stacks, use a [combination chart](/docs/charts/combination).
- For more columns than fit on the screen, use a [scroll chart](/docs/charts/scroll).

## Data for a stacked chart

A stacked chart takes the data of a [multi-series chart](/docs/charts/multi-series). The labels go in `categories`, and each part goes in `dataset`. You can turn one chart into the other by changing `type` alone.

Send `{}` where a part has no value for a label. Otherwise all later values of that part move one place to the left.

## Show amounts or shares of 100%

Set `stack100Percent` to `1` to give every column the same height. The chart then shows how the mix changes and hides how the total changes. The axis switches to percent, and so do the values and the tooltips of columns and bars.

The chart below compares four race distances. As amounts, the short races are hard to see. Turn on "Shares of 100%" to read all four.

```js example title="A triathlon, leg by leg" height=400 try="Shares of 100% = stack100Percent: 0|1" try="Totals = showSum: 0|1"
{
  type: "stackedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How far you go in a triathlon",
      numberSuffix: " km",
      showSum: 1,
      stack100Percent: 0,
    },
    categories: [
      { category: [{ label: "Sprint" }, { label: "Standard" }, { label: "Middle" }, { label: "Long" }] },
    ],
    dataset: [
      { seriesName: "Swim", color: "#3E92F0", data: [{ value: 0.75 }, { value: 1.5 }, { value: 1.9 }, { value: 4 }] },
      { seriesName: "Bike", color: "#F0722A", data: [{ value: 20 }, { value: 40 }, { value: 90 }, { value: 120 }] },
      { seriesName: "Run", color: "#1FBD87", data: [{ value: 5 }, { value: 10 }, { value: 20 }, { value: 30 }] },
    ],
  },
}
```

`showSum` prints the total over each column, or at the end of each bar. It prints the real total in a 100% chart too.

To mix amounts and shares in one chart:

| To show | Set |
| --- | --- |
| Amounts in the tooltip of a 100% chart | `showPercentInToolTip` to `0` |
| Shares in the tooltip of a chart with amounts | `showPercentInToolTip` to `1` |
| Shares on the parts themselves | `showValues` and `showPercentValues` to `1` |

```settings stackedcolumn2d
stack100Percent
showSum
showPercentValues
showPercentInToolTip
```

## Stack values below zero

In a stacked chart, negative values stack on the other side of zero. That suits votes for and against, or money that comes in and goes out. Write the numbers of one side with a minus sign.

```js example title="Votes on the US Constitution" height=420 try="Lead at the end of each bar = showSum: 0|1" try="Chart = type: stackedbar2d|stackedcolumn2d"
{
  type: "stackedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How four states voted on the US Constitution",
      showSum: 1,
      showValues: 1,
    },
    categories: [
      { category: [{ label: "Pennsylvania" }, { label: "Massachusetts" }, { label: "Virginia" }, { label: "New York" }] },
    ],
    dataset: [
      {
        seriesName: "Against",
        color: "#F0722A",
        data: [
          { value: -23, displayValue: "23" }, { value: -168, displayValue: "168" },
          { value: -79, displayValue: "79" }, { value: -27, displayValue: "27" },
        ],
      },
      { seriesName: "For", color: "#1FBD87", data: [{ value: 46 }, { value: 187 }, { value: 89 }, { value: 30 }] },
    ],
  },
}
```

`displayValue` writes the votes against without their minus. `showSum` adds up both sides, minus signs included, so the number at the end of a bar is the lead. New York voted yes by three votes.

Don't use `stack100Percent` with negative values. The chart then adds up the numbers without their minus, so `showSum` prints a different total.

## Put stacks in groups

`msstackedcolumn2d` and `msstackedbar2d` put several stacks next to each other at every label. Use them to compare the same whole at two moments, or in two places. Each stack is an entry in `dataset` that holds a `dataset` list of its own.

The chart below has two stacks for every country, the first for Tokyo and the second for Paris.

```js example title="Medals at two Paralympics" height=440 try="Chart = type: msstackedcolumn2d|msstackedbar2d" try="Totals = showSum: 0|1"
{
  type: "msstackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Paralympic medals, Tokyo first and then Paris",
      showSum: 1,
      plotToolText: "$seriesName: <b>$value</b>",
    },
    categories: [
      { category: [{ label: "China" }, { label: "Great Britain" }, { label: "United States" }] },
    ],
    dataset: [
      {
        dataset: [
          { seriesName: "Gold", color: "#C99A1E", data: [{ value: 96 }, { value: 41 }, { value: 37 }] },
          { seriesName: "Silver", color: "#8C97AD", data: [{ value: 60 }, { value: 38 }, { value: 36 }] },
          { seriesName: "Bronze", color: "#F0722A", data: [{ value: 51 }, { value: 45 }, { value: 31 }] },
        ],
      },
      {
        dataset: [
          { seriesName: "Gold", color: "#C99A1E", includeInLegend: 0, data: [{ value: 94 }, { value: 49 }, { value: 36 }] },
          { seriesName: "Silver", color: "#8C97AD", includeInLegend: 0, data: [{ value: 76 }, { value: 44 }, { value: 42 }] },
          { seriesName: "Bronze", color: "#F0722A", includeInLegend: 0, data: [{ value: 51 }, { value: 31 }, { value: 27 }] },
        ],
      },
    ],
  },
}
```

- Give both inner lists the same parts in the same order, and the same `color` for the same part.
- Set `includeInLegend: 0` on the parts of the second stack, so that the legend names each part once.
- Say in the caption which stack comes first, because the chart doesn't write a name under each stack.

## Tooltip placeholders in a stacked chart

A stacked chart knows the total of each stack, so `plotToolText` takes three more placeholders than the [common ones](/docs/customization/tooltips):

| Placeholder | Gives |
| --- | --- |
| `$percentValue` | The part's share of its stack, such as `28.16%` |
| `$sum` | The total of the stack, formatted like the axis |
| `$unformattedSum` | The total as a plain number |

```js
plotToolText: "$seriesName: <b>$percentValue</b> of $sum"
```

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The data has the shape for one series. Put the labels in `categories` and the values in `dataset` |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| Numbers on thin parts that run into each other | Set `minPlotHeightForValue`, which hides the numbers that don't fit |
| Too many colors to tell apart | Keep five or six parts, and join the small ones into "Other" |
| A total that means nothing | The values can't be added up. Use [lines](/docs/charts/multi-series) |
| Columns that all have the same height | Set `stack100Percent` to `0`, or add `showSum` |

## Related

```tiles
- [Stacked column demo](/demos/charts/stacked-column) The same chart with its code in every framework.
- [Stacked area demo](/demos/charts/stacked-area) A mix that changes over the years.
- [All stacked column settings](/docs/api/settings/stackedcolumn2d) Every setting, by the part of the chart it changes.
- [Combination charts](/docs/charts/combination) Add a line on top of the stacks.
```
