---
title: Multi-axis chart
line: Lines with different units in one chart
search: Multi-axis charts for different units
description: Draw lines with different units in one chart, each with its own axis that the reader can bring forward or switch off.
---

A multi-axis chart shows lines with different units, such as kilometers and years. Each unit has its own axis, in the color of its line, and each line uses the full height of the chart.

Readers can compare the shapes of the lines, for example which ones rise together. They can't compare the heights, because each line has its own scale. Readers can also hide an axis or move it.

This page shows you how to build a multi-axis chart and set up each axis.

```js example title="Three measures of eight planets" height=460 try="Boxes to switch lines = allowSelection: 0|1" try="Year axis on the left = dataSource.axis.1.axisOnLeft: 0|1"
{
  type: "multiaxisline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Eight planets on three scales",
      allowSelection: 1,
      drawAnchors: 1,
    },
    categories: [
      {
        category: [
          { label: "Mercury" }, { label: "Venus" }, { label: "Earth" }, { label: "Mars" },
          { label: "Jupiter" }, { label: "Saturn" }, { label: "Uranus" }, { label: "Neptune" },
        ],
      },
    ],
    axis: [
      {
        title: "Distance, million km",
        color: "#8A6EFF",
        dataset: [
          {
            seriesName: "Distance",
            color: "#8A6EFF",
            data: [
              { value: 57.9 }, { value: 108.2 }, { value: 149.6 }, { value: 227.9 },
              { value: 778.3 }, { value: 1429.4 }, { value: 2875 }, { value: 4504.5 },
            ],
          },
        ],
      },
      {
        title: "Year, in Earth years",
        color: "#F0722A",
        axisOnLeft: 0,
        dataset: [
          {
            seriesName: "Length of a year",
            color: "#F0722A",
            data: [
              { value: 0.24 }, { value: 0.62 }, { value: 1 }, { value: 1.88 },
              { value: 11.86 }, { value: 29.46 }, { value: 84.02 }, { value: 164.77 },
            ],
          },
        ],
      },
      {
        title: "Density",
        color: "#1FBD87",
        axisOnLeft: 0,
        dataset: [
          {
            seriesName: "Density",
            color: "#1FBD87",
            data: [
              { value: 5.43 }, { value: 5.24 }, { value: 5.51 }, { value: 3.93 },
              { value: 1.33 }, { value: 0.69 }, { value: 1.27 }, { value: 1.64 },
            ],
          },
        ],
      },
    ],
  },
}
```

The planets are sorted by distance. The length of a year rises with the distance, and even faster. Density doesn't follow: the four rocky planets on the left have a high density, and the four giants on the right a low one.

## When to use a multi-axis chart

Use a multi-axis chart to compare the course of three or more measures that share the same labels.

| Your data | Use instead |
| --- | --- |
| Two units | A [combination chart](/docs/charts/combination) with an axis on each side, which is easier to read |
| Several series with one unit | A [multi-series chart](/docs/charts/multi-series) |
| Exact values matter | Small charts below each other, one for each measure |
| One item with many scores | A [radar chart](/docs/charts/radar) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The multi-axis chart is in the module `fusioncharts/powercharts`, which you load after the main one.

## Build a multi-axis chart

1. **Set the type** to `multiaxisline`.
2. **Add the labels** in `categories`. All lines share them.
3. **Add an axis for each unit.** Each entry in `axis` has a `title`. Write the unit into it.
4. **Add the lines.** Each axis has its own `dataset` with the series that use its unit.
5. **Color each axis like its line.** Set the same `color` on the axis and on its series.
6. **Use both sides.** `axisOnLeft: 0` moves an axis to the right.

```js program title="A first multi-axis chart"
{
  type: "multiaxisline",
  dataSource: {
    chart: { caption: "Wind and solar power in the UK", theme: "nova-light" },
    categories: [{ category: [{ label: "2019" }, { label: "2022" }, { label: "2025" }] }],
    axis: [
      {
        title: "Generation, TWh",
        color: "#3E92F0",
        dataset: [
          { seriesName: "Wind", color: "#3E92F0", data: [{ value: 63.8 }, { value: 80.2 }, { value: 86.5 }] },
        ],
      },
      {
        title: "Share of all power, %",
        color: "#D6469E",
        axisOnLeft: 0,
        dataset: [
          { seriesName: "Share", color: "#D6469E", data: [{ value: 23.3 }, { value: 29 }, { value: 36.3 }] },
        ],
      },
    ],
  },
}
```

You see one line for each axis, and each axis in the color of its line. "No data to display" means that `dataset` isn't inside an entry of `axis`. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a multi-axis chart

```js parts title="The parts of a multi-axis chart" height=470
{
  type: "multiaxisline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Eight planets on three scales",
      allowSelection: 1,
      drawAnchors: 1,
    },
    categories: [
      {
        category: [
          { label: "Mercury" }, { label: "Venus" }, { label: "Earth" }, { label: "Mars" },
          { label: "Jupiter" }, { label: "Saturn" }, { label: "Uranus" }, { label: "Neptune" },
        ],
      },
    ],
    axis: [
      {
        title: "Distance, million km",
        color: "#8A6EFF",
        dataset: [
          {
            seriesName: "Distance",
            color: "#8A6EFF",
            data: [
              { value: 57.9 }, { value: 108.2 }, { value: 149.6 }, { value: 227.9 },
              { value: 778.3 }, { value: 1429.4 }, { value: 2875 }, { value: 4504.5 },
            ],
          },
        ],
      },
      {
        title: "Year, in Earth years",
        color: "#F0722A",
        axisOnLeft: 0,
        dataset: [
          {
            seriesName: "Length of a year",
            color: "#F0722A",
            data: [
              { value: 0.24 }, { value: 0.62 }, { value: 1 }, { value: 1.88 },
              { value: 11.86 }, { value: 29.46 }, { value: 84.02 }, { value: 164.77 },
            ],
          },
        ],
      },
      {
        title: "Density",
        color: "#1FBD87",
        axisOnLeft: 0,
        dataset: [
          {
            seriesName: "Density",
            color: "#1FBD87",
            data: [
              { value: 5.43 }, { value: 5.24 }, { value: 5.51 }, { value: 3.93 },
              { value: 1.33 }, { value: 0.69 }, { value: 1.27 }, { value: 1.64 },
            ],
          },
        ],
      },
    ],
  },
}
---
- 300,150 [Line](#the-data-of-a-multi-axis-chart) Measured on the axis of its color.
- 70,152 [Axis](#set-up-an-axis) Has its own unit and its own limits.
- 33,226 [Axis title](#set-up-an-axis) Names the measure and the unit.
- 34,398 [Box](#what-the-reader-can-do) Hides the lines of this axis, and shows them again.
- 702,140 [Outer axis](#what-the-reader-can-do) A click moves it next to the chart.
- 178,418 [Legend](/docs/customization/legend) A click on a name hides that one line.
```

## Chart types

| Type | Draws |
| --- | --- |
| `multiaxisline` | Lines on as many axes as you add |

## The data of a multi-axis chart

A multi-axis chart has no `dataset` at the top level. Each entry of `axis` has its own.

```js
categories: [{ category: [{ label: "2022" }, { label: "2025" }] }],
axis: [
  {
    title: "Energy",
    dataset: [{ seriesName: "Wind", data: [{ value: 80.2 }, { value: 86.5 }] }],
  },
  {
    title: "Share",
    axisOnLeft: 0,
    dataset: [{ seriesName: "Share", data: [{ value: 29 }, { value: 36.3 }] }],
  },
]
```

Put series with the same unit on the same axis, so that readers can compare their heights.

## Set up an axis

Settings such as the limits and the unit belong to each axis, not to `chart`:

```settings multiaxisline axis
title
axisOnLeft
minValue
maxValue
numDivLines
numberSuffix
color
lineThickness
showAxis
```

- The limits are `minValue` and `maxValue`. `yAxisMinValue` has no effect on this chart.
- `color` colors the axis and its line, but not the legend. Set the same `color` on the series.
- `showAxis: 0` hides an axis and keeps its scale. Use it for a measure of which only the course matters.

```js example title="Two series on one axis, the share on another" height=440 try="Top of the share axis = dataSource.axis.1.maxValue: 40|100" try="Thickness of the share line = dataSource.axis.1.lineThickness: 2|5"
{
  type: "multiaxisline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wind and solar power in the UK",
      allowSelection: 0,
      drawAnchors: 1,
    },
    categories: [
      {
        category: [
          { label: "2010" }, { label: "2013" }, { label: "2016" }, { label: "2019" }, { label: "2022" }, { label: "2025" },
        ],
      },
    ],
    axis: [
      {
        title: "Generation",
        numberSuffix: " TWh",
        minValue: 0,
        maxValue: 100,
        color: "#8A90A6",
        dataset: [
          {
            seriesName: "Wind",
            color: "#3E92F0",
            data: [
              { value: 10.3 }, { value: 28.4 }, { value: 37.2 }, { value: 63.8 }, { value: 80.2 }, { value: 86.5 },
            ],
          },
          {
            seriesName: "Solar",
            color: "#C99A1E",
            data: [
              { value: 0 }, { value: 2 }, { value: 10.4 }, { value: 12.4 }, { value: 14 }, { value: 20.1 },
            ],
          },
        ],
      },
      {
        title: "Share of all power",
        numberSuffix: "%",
        minValue: 0,
        maxValue: 40,
        axisOnLeft: 0,
        lineThickness: 2,
        color: "#D6469E",
        dataset: [
          {
            seriesName: "Share",
            color: "#D6469E",
            data: [
              { value: 2.7 }, { value: 8.5 }, { value: 14 }, { value: 23.3 }, { value: 29 }, { value: 36.3 },
            ],
          },
        ],
      },
    ],
  },
}
```

Wind and solar are both in terawatt-hours, so they share the axis on the left. The share is a percentage and has its own axis on the right. The left axis is gray, because it belongs to two lines.

Set the top of the share axis to 100, and its line drops, although the numbers are the same. The look of a multi-axis chart depends on the limits you choose.

## What the reader can do

- **Hide the lines of an axis** with the box below it, and show them again.
- **Move an axis** next to the chart with a click on its numbers.
- **Hide one line** with a click in the legend. Its axis stays.

```settings multiaxisline
allowSelection
allowAxisShift
checkBoxColor
```

With two axes, readers rarely need the boxes. `allowSelection: 0` removes them.

## Text of the tooltip

One tooltip lists all lines at a label, each with the unit of its axis. The common [placeholders](/docs/customization/tooltips) work.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The `dataset` is at the top level. Put it inside an entry of `axis` |
| `yAxisMinValue` has no effect | Set `minValue` and `maxValue` on the axis |
| The legend shows other colors than the lines | Give the series the same `color` as its axis |
| The lines are squeezed together | Too many axes take the room, above all on a phone. Use three at most |
| Readers see a meaning where lines cross | The place depends on the limits of the axes. Say so, or use separate charts |
| Readers can't match numbers and lines | Color each axis like its line |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Multi-axis demo](/demos/charts/multi-axis-line) The chart with its code in every framework.
- [Multi-axis settings](/docs/api/settings/multiaxisline) Every setting, by the part of the chart it changes.
- [Combination chart](/docs/charts/combination) Columns and lines on two axes.
- [Axes](/docs/customization/axes) Limits, titles and steps.
```
