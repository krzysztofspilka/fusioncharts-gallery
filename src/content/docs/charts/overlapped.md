---
title: Overlapped column and bar charts
line: Set a result against its target
search: Overlapped columns: a result on its target
description: Put one column in front of another to compare a result with its target, or this year with last year.
---

An overlapped chart draws one column in front of another. The column at the back is wide and the one in front is narrower, so readers see both. Where the front column ends above the back one, the result is higher than its target.

Use an overlapped chart when one of two numbers is the background for the other, such as a target for a result. Don't use it for two numbers of equal weight, such as two countries. Put those side by side in a [multi-series chart](/docs/charts/multi-series).

The chart below compares four countries with their targets for renewable energy. Switch the type to draw it as bars, or change the space between the countries.

```js example title="Renewable energy targets" try="Chart = type: overlappedcolumn2d|overlappedbar2d" try="Space between groups = plotSpacePercent: 10|30|60"
{
  type: "overlappedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Renewable energy in 2020, target and result",
      numberSuffix: "%",
      plotSpacePercent: 30,
    },
    categories: [
      { category: [{ label: "Sweden" }, { label: "Finland" }, { label: "Austria" }, { label: "Estonia" }] },
    ],
    dataset: [
      {
        seriesName: "Target",
        color: "#C9BEFF",
        data: [{ value: 49 }, { value: 38 }, { value: 34 }, { value: 25 }],
      },
      {
        seriesName: "Achieved",
        color: "#6D4BFF",
        data: [{ value: 60.1 }, { value: 43.9 }, { value: 36.5 }, { value: 30.1 }],
      },
    ],
  },
}
```

The first `dataset` entry, "Target", is at the back in a pale `color`. The second entry, "Achieved", is in front in a strong one. All four countries passed their targets, and Sweden passed its target by the most.

## When to use an overlapped chart

| Your data | Use |
| --- | --- |
| Two numbers for each label, where one gives meaning to the other | An overlapped chart |
| Two numbers of equal weight | A [multi-series chart](/docs/charts/multi-series), with the columns side by side |
| One goal for the whole chart | Plain columns with a [trend line](/docs/customization/trend-lines) |
| One single number and its target | A [bullet gauge](/docs/gauges/bullet), which takes less room |
| A result and a target in different units | A [combination chart](/docs/charts/combination) |
| Parts of a total | A [stacked chart](/docs/charts/stacked) |

An overlapped chart adds nothing up. Both columns start at zero, while a stacked chart puts one part on top of the other.

## Build an overlapped chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). Each [overlapped type](#overlapped-chart-types) has a file of its own, such as `fusioncharts/overlappedcolumn2d`, which you load beside the main library.

1. Set `type` to `overlappedcolumn2d`, or to `overlappedbar2d` for bars.
2. Write the labels once, in `categories`.
3. Add the background as the first entry in `dataset`, such as the target or last year. Give it a pale `color`.
4. Add the result as the second entry. Give it a strong `color`.
5. In `dataSource.chart`, set `caption` and `yAxisName`, and add the unit of the numbers.
6. Set `theme` to `nova-light`.

This program follows the six steps, and loads the file of its type:

```js program title="A first overlapped chart"
{
  type: "overlappedcolumn2d",
  dataSource: {
    chart: {
      caption: "Renewable energy in 2020",
      yAxisName: "Share of energy use",
      numberSuffix: "%",
      theme: "nova-light",
    },
    categories: [{ category: [{ label: "Sweden" }, { label: "Finland" }] }],
    dataset: [
      { seriesName: "Target", color: "#C9BEFF", data: [{ value: 49 }, { value: 38 }] },
      { seriesName: "Achieved", color: "#6D4BFF", data: [{ value: 60.1 }, { value: 43.9 }] },
    ],
  },
}
```

You should see two pale columns, each with a strong one in front that is half as wide. The chart works out both widths. If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of an overlapped chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of an overlapped chart"
{
  type: "overlappedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Renewable energy in 2020",
      yAxisName: "Share of energy use",
      numberSuffix: "%",
      plotSpacePercent: 40,
    },
    categories: [
      { category: [{ label: "Sweden" }, { label: "Finland" }, { label: "Austria" }, { label: "Estonia" }] },
    ],
    dataset: [
      { seriesName: "Target", color: "#C9BEFF", data: [{ value: 49 }, { value: 38 }, { value: 34 }, { value: 25 }] },
      { seriesName: "Achieved", color: "#6D4BFF", data: [{ value: 60.1 }, { value: 43.9 }, { value: 36.5 }, { value: 30.1 }] },
    ],
  },
}
---
- 538,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 32,120 [Y-axis name](/docs/customization/axes) What both numbers measure.
- 34,62 [Y-axis values](/docs/customization/numbers) The numbers beside the grid lines. The chart picks round ones.
- 572,100 [Grid lines](/docs/customization/grid-lines) They lead the eye from a column to its number.
- 130,240 **Back column** The first dataset. It is wide, and it sets the yardstick.
- 166,200 **Front column** The second dataset. It is half as wide, and it carries the message.
- 204,345 [Label](/docs/customization/labels) The name that both columns share.
- 514,388 [Legend](/docs/customization/legend) The name and the color of each series. A click hides or shows it.
```

## Overlapped chart types

| Type | Draws | File |
| --- | --- | --- |
| `overlappedcolumn2d` | Columns in front of each other | `fusioncharts/overlappedcolumn2d` |
| `overlappedbar2d` | Bars in front of each other | `fusioncharts/overlappedbar2d` |

Both types take the same data. Use bars when the names are long.

## Data for an overlapped chart

An overlapped chart takes `categories` and `dataset`, like every [multi-series chart](/docs/charts/multi-series). The order of `dataset` decides what readers see. The first entry is the widest and stands at the back. Each later entry is narrower and closer to the front.

> [!TIP]
> Put the target or last year first, in a pale color. Put the result last, in a strong one.

- Where a target has no result yet, send `{}` for the result. The back column then stands alone.
- You can add a third series, but each one is narrower than the last. Two series are the easiest to read.

## Show a goal that stays the same

When every label has the same goal, the back bars form a band, and the front bars show who passed it. In 2010, Nepal set out to have 250 wild tigers by 2022. The chart below shows when it got there.

```js example title="Wild tigers in Nepal" height=420 try="Chart = type: overlappedbar2d|overlappedcolumn2d" try="Values = dataSource.dataset.1.showValues: 0|1"
{
  type: "overlappedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wild tigers in Nepal, goal and count",
    },
    categories: [
      { category: [{ label: "2009" }, { label: "2013" }, { label: "2018" }, { label: "2022" }, { label: "2026" }] },
    ],
    dataset: [
      {
        seriesName: "Goal",
        color: "#9AD9C1",
        data: [{ value: 250 }, { value: 250 }, { value: 250 }, { value: 250 }, { value: 250 }],
      },
      {
        seriesName: "Counted",
        color: "#F0722A",
        showValues: 1,
        data: [{ value: 121 }, { value: 198 }, { value: 235 }, { value: 355 }, { value: 429 }],
      },
    ],
  },
}
```

`showValues` sits on the second `dataset` entry, so only the counts are printed. The two colors differ in both hue and brightness, so readers don't confuse them.

If the goal is one number for the whole chart, you can also draw it as a [trend line](/docs/customization/trend-lines) over plain columns.

## Print the values of one series

Set `showValues: 1` on one `dataset` entry, and not in `chart`. The columns of an overlapped chart stand in the same place, so two sets of numbers land on top of each other. Print the result, and let the tooltip show both numbers.

```js
dataset: [
  { seriesName: "Goal", data: goals },
  { seriesName: "Counted", showValues: 1, data: counts },
]
```

## Set the width of overlapped columns

Two settings change the width of the columns in an overlapped chart. Use one of them, because `maxColWidth` has no effect when `plotSpacePercent` is set.

- `plotSpacePercent` sets the share of the width that stays empty between the groups. A lower number makes all columns wider.
- `maxColWidth` limits the width of the front column, in pixels. The default is 50, and the back column of two is always twice as wide. In a bar chart, use `maxBarHeight`.

```settings overlappedcolumn2d
plotSpacePercent
maxColWidth
showValues
```

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The data has the shape for one series. Put the labels in `categories` and the values in `dataset` |
| "Chart type not supported" | Load the file of the type, such as `fusioncharts/overlappedcolumn2d` |
| A result hidden behind its target | Put the target first in `dataset` and the result second |
| Two columns that look like one | Make the color of the back column much paler |
| Numbers on top of each other | Set `showValues` on the front series only |
| Very thin columns in front | Keep two series, or use a [multi-series chart](/docs/charts/multi-series) |

## Related

```tiles
- [Overlapped column demo](/demos/charts/overlapped-column) The same chart with its code in every framework.
- [Overlapped bar demo](/demos/charts/overlapped-bar) The same idea on its side.
- [All overlapped column settings](/docs/api/settings/overlappedcolumn2d) Every setting, by the part of the chart it changes.
- [All overlapped bar settings](/docs/api/settings/overlappedbar2d) The same list for bars.
```
