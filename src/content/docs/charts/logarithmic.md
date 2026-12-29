---
title: Logarithmic axis
line: Tiny and huge values in one chart
search: Charts with a logarithmic axis, explained
description: Show values from ones to billions in one chart, with an axis where every step multiplies by ten instead of adding.
---

On a logarithmic axis, every step multiplies the value, as in 1, 10, 100. On a normal axis, every step adds the same amount. A logarithmic axis shows very small and very large values in one chart.

It also changes the meaning of a slope: equal distances stand for equal growth in percent. A value that doubles every year is a straight line.

FusionCharts has three chart types with a logarithmic axis. This page shows you how to build one, set its steps and help readers to read it.

```js example title="Records in digits, on two kinds of axis" height=460 try="Axis = type: logmsline|msline" try="Each step times = base: 10|1000"
{
  type: "logmsline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Digits of pi against the largest known Mersenne prime",
      subCaption: "The record at the end of each year",
      base: 1000,
      numberScaleValue: "1000,1000,1000,1000",
      numberScaleUnit: "K,M,B,T",
      drawAnchors: 1,
    },
    categories: [
      {
        category: [
          { label: "1950" }, { label: "1960" }, { label: "1970" }, { label: "1980" }, { label: "1990" },
          { label: "2000" }, { label: "2010" }, { label: "2020" }, { label: "2025" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Digits of pi computed",
        color: "#8A6EFF",
        data: [
          { value: 2037 }, { value: 16167 }, { value: 500000 }, { value: 1001250 },
          { value: 1073740799 }, { value: 206158430000 }, { value: 5000000000000 }, { value: 50000000000000 },
          { value: 314000000000000 },
        ],
      },
      {
        seriesName: "Digits of the largest known Mersenne prime",
        color: "#F0722A",
        data: [
          { value: 39 }, { value: 969 }, { value: 3376 }, { value: 13395 }, { value: 65050 },
          { value: 2098960 }, { value: 12978189 }, { value: 24862048 }, { value: 41024320 },
        ],
      },
    ],
  },
}
```

Pi grew from two thousand known digits to 314 trillion. A Mersenne prime is one less than a power of two. Switch to the normal axis, and all values but the last ones lie flat on the bottom.

## When to use a logarithmic axis

Use a logarithmic axis when the largest value is at least a hundred times the smallest, or when growth in percent matters more than the amount.

| Your data | Use instead |
| --- | --- |
| Values of a similar size | A normal [line](/docs/charts/line-and-area) or [column chart](/docs/charts/column-and-bar) |
| Zeros or negative values | A normal axis. A logarithm of zero doesn't exist |
| One very large value among small ones | A normal axis without the large value, which you name in the subtitle |
| Two units with different sizes | A [combination chart](/docs/charts/combination) with an axis on each side |

Many readers don't know this axis. For a general audience, prefer a normal one.

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The three charts are in the module `fusioncharts/powercharts`, which you load after the main one.

Take values of zero or below out of your data. A logarithmic axis has no place for them.

## Build a chart with a logarithmic axis

1. **Set the type.** Use `logmsline` for a change over time, or `logmscolumn2d` to compare items.
2. **Add labels and values.** Use `categories` and `dataset`, even for a single series. Send the plain numbers, not their logarithms.
3. **Name the axis.** Write "log scale" into `yAxisName`.
4. **Print the values** with `showValues: 1`, if there are only a few.

```js program title="A first chart with a logarithmic axis"
{
  type: "logmscolumn2d",
  dataSource: {
    chart: {
      caption: "How long a year lasts",
      yAxisName: "Earth days, log scale",
      formatNumberScale: 0,
      showValues: 1,
      theme: "nova-light",
    },
    categories: [
      { category: [{ label: "Mercury" }, { label: "Earth" }, { label: "Jupiter" }, { label: "Neptune" }] },
    ],
    dataset: [
      { seriesName: "Year", data: [{ value: 88 }, { value: 365 }, { value: 4333 }, { value: 60190 }] },
    ],
  },
}
```

You see an axis with the numbers 1, 10, 100 and so on. If a column is missing, its value is zero or sits on the lowest step. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of the chart

```js parts title="The parts of a chart with a logarithmic axis" height=450
{
  type: "logmscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How long a day and a year last on each planet",
      yAxisName: "Earth days, log scale",
      formatNumberScale: 0,
      numMinorDivLines: 8,
      minorDivLineColor: "#8A90A6",
      minorDivLineAlpha: 30,
    },
    categories: [
      {
        category: [
          { label: "Mercury" }, { label: "Venus" }, { label: "Earth" }, { label: "Mars" },
          { label: "Jupiter" }, { label: "Saturn" }, { label: "Uranus" }, { label: "Neptune" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Day",
        color: "#F0722A",
        data: [
          { value: 176 }, { value: 117 }, { value: 1 }, { value: 1.03 }, { value: 0.41 }, { value: 0.44 }, { value: 0.72 }, { value: 0.67 },
        ],
      },
      {
        seriesName: "Year",
        color: "#8A6EFF",
        data: [
          { value: 88 }, { value: 225 }, { value: 365 }, { value: 687 }, { value: 4333 }, { value: 10759 }, { value: 30687 }, { value: 60190 },
        ],
      },
    ],
  },
}
---
- 470,200 [Column](#reading-columns) Starts at the lowest step, not at zero.
- 112,153 [Step](#the-axis) Ten times the one below.
- 342,176 [Line between](#the-axis) Closer together toward the next step.
- 32,118 [Axis title](/docs/customization/titles) Says that the scale is logarithmic.
- 254,356 [Label](/docs/customization/labels) The name of the group.
- 336,396 [Legend](/docs/customization/legend) A click on a name hides its columns.
```

## Chart types

| Type | Draws |
| --- | --- |
| `logmsline` | Lines |
| `logmscolumn2d` | Columns next to each other |
| `logstackedcolumn2d` | Columns stacked on top of each other |

Prefer lines. Readers look at their slope, while they compare the heights of columns, which have no direct meaning here. Other chart types have no setting for a logarithmic axis.

## The data

The data is that of any [multi-series chart](/docs/charts/multi-series), with plain values. The tooltip shows your numbers.

> [!WARNING]
> A logarithmic axis has no zero. The chart leaves out a value of 0 and draws a negative value as if it were positive, both without a message. Take such values out first.

## The axis

`base` is the number that each step multiplies by. It is 10 by default. Use 2 for values that double again and again, such as the memory of computers. The first example uses 1,000, so each step is the next unit, from thousand to million and on.

```settings logmscolumn2d
base
yAxisMinValue
yAxisMaxValue
numMinorDivLines
showMinorDivLineValues
invertYAxis
```

- The axis starts and ends at whole steps. With a base of 10 and a `yAxisMaxValue` of 700, it runs to 1,000.
- Values below 1 work. The steps go on to 0.1 and 0.01.
- `numMinorDivLines` adds lines between the steps. With a base of 10 and 8 lines, they stand for 20, 30 and so on up to 90.
- `invertYAxis: 1` puts the smallest value at the top, for example for ranks. For an axis without logarithms, see [inverse axis](/docs/charts/inverse-axis).

```js example title="Stars you can see, by brightness" height=440 try="Lines between = numMinorDivLines: 0|8" try="Draw as = type: logmscolumn2d|logstackedcolumn2d" try="Upside down = invertYAxis: 0|1"
{
  type: "logmscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Many faint stars, few bright ones",
      xAxisName: "Magnitude, lower is brighter",
      yAxisName: "Stars",
      invertYAxis: 0,
      numMinorDivLines: 0,
      minorDivLineColor: "#8A90A6",
      minorDivLineAlpha: 25,
      formatNumberScale: 0,
    },
    categories: [
      {
        category: [
          { label: "< 1" }, { label: "1 to 2" }, { label: "2 to 3" },
          { label: "3 to 4" }, { label: "4 to 5" }, { label: "5 to 6" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Northern sky",
        color: "#3E92F0",
        data: [
          { value: 7 }, { value: 13 }, { value: 53 }, { value: 156 }, { value: 525 }, { value: 1618 },
        ],
      },
      {
        seriesName: "Southern sky",
        color: "#F0507A",
        data: [
          { value: 8 }, { value: 21 }, { value: 70 }, { value: 187 }, { value: 566 }, { value: 1768 },
        ],
      },
    ],
  },
}
```

The steps from one column to the next are almost equal. This means that each class of brightness has about three times as many stars as the one before.

## Reading columns

On a logarithmic axis, a column that is twice as tall doesn't stand for twice as much. Print the numbers with `showValues` when readers compare columns.

- Columns start at the lowest step of the axis. A value on that step has no height, so its column is missing. Set `yAxisMinValue` one step lower to show it.
- In a stacked column, the same number is tall at the bottom and thin at the top. Use `logstackedcolumn2d` for the totals only.

## Mark a value

A [trend line](/docs/customization/trend-lines) works as on every other chart. Set its `startValue` to the plain number, such as 1000.

## Text of the tooltip

The common [placeholders](/docs/customization/tooltips) work on all three charts. `logstackedcolumn2d` has two more:

| Placeholder | Prints |
| --- | --- |
| `$percentValue` | The share of the column |
| `$sum` | The total of the column |

## Common problems

| What you see | What to do |
| --- | --- |
| A point or a column is missing | Its value is zero, or it sits on the lowest step. Take zeros out, or lower `yAxisMinValue` |
| A loss looks like a gain | Negative values are drawn as positive. Use a normal axis for them |
| Two different values look alike | On this axis 1,000 and 1,500 are close together. Print the values, or use a normal axis |
| The axis ends higher than you set it | It always ends at a whole step |
| Large numbers print as 1K and 1M | Set `formatNumberScale: 0`, or choose units with `numberScaleValue` and `numberScaleUnit` |
| Readers take the axis for a normal one | Write "log scale" into the axis title, and show the lines between the steps |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Log axis demo](/demos/charts/log-axis-line) Lines with their code in every framework.
- [Log column demo](/demos/charts/log-column) Columns on the same kind of axis.
- [Log line settings](/docs/api/settings/logmsline) Every setting, by the part of the chart it changes.
- [Axes](/docs/customization/axes) Limits and steps on every other chart.
```
