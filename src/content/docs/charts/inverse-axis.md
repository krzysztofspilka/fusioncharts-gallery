---
title: Inverse axis
line: For numbers where lower is better
search: Charts with an inverted axis for ranks
description: Turn the value axis of a chart upside down, for data where a lower number is better, such as race times and ranks.
---

An inverse axis has the lowest value at the top. Use it for data where a lower number is better, such as race times and ranks. A line that goes up then means that things get better.

FusionCharts has three chart types with an inverse axis. This page shows you how to build one and how to tell readers about the direction. Without that explanation, an inverse axis misleads them.

```js example title="Faster swimmers, higher lines" height=440 try="Draw as = type: inversemsline|inversemsarea|msline" try="Labels = xAxisPosition: top|bottom"
{
  type: "inversemsline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Winning times in the Olympic 100 m freestyle",
      subCaption: "Seconds, faster is higher",
      yAxisMinValue: 45,
      yAxisMaxValue: 55,
      numDivLines: 4,
      numberSuffix: " s",
      xAxisPosition: "bottom",
      drawAnchors: 1,
      plotFillAlpha: 30,
    },
    categories: [
      {
        category: [
          { label: "2000" }, { label: "2004" }, { label: "2008" }, { label: "2012" }, { label: "2016" }, { label: "2020" }, { label: "2024" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Men",
        color: "#3E92F0",
        data: [
          { value: 48.3 }, { value: 48.17 }, { value: 47.21 }, { value: 47.52 }, { value: 47.58 }, { value: 47.02 }, { value: 46.4 },
        ],
      },
      {
        seriesName: "Women",
        color: "#F0507A",
        data: [
          { value: 53.83 }, { value: 53.84 }, { value: 53.12 }, { value: 53 }, { value: 52.7 }, { value: 51.96 }, { value: 52.16 },
        ],
      },
    ],
  },
}
```

Both lines go up, because the men and the women got faster. Switch to `msline` to see the same numbers on a normal axis, where the progress looks like a decline. The subtitle explains the direction.

## When to use an inverse axis

Use an inverse axis only when less is better and your readers know it.

| Your data | Use instead |
| --- | --- |
| More is better, or neither | A normal [line](/docs/charts/line-and-area) or [column chart](/docs/charts/column-and-bar) |
| Costs or losses | A normal axis. Readers expect high costs at the top |
| Ranks over a wide range, such as 1 to 1,000 | A [logarithmic chart](/docs/charts/logarithmic) with `invertYAxis: 1` |

An inverse axis also suits depths, such as those under the sea.

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The three charts are in the module `fusioncharts/powercharts`, which you load after the main one.

## Build a chart with an inverse axis

1. **Set the type** to `inversemsline`.
2. **Add labels and values.** Use `categories` and `dataset`, even for a single series.
3. **Set the ends of the axis** with `yAxisMinValue` and `yAxisMaxValue`. By default the axis starts at zero, and race times become a flat line at the bottom.
4. **Move the labels to the bottom** with `xAxisPosition: "bottom"`.
5. **Explain the direction** in the subtitle or in `yAxisName`, for example "faster is higher".

```js program title="A first chart with an inverse axis"
{
  type: "inversemsline",
  dataSource: {
    chart: {
      caption: "Winning times in the men's Olympic 100 m freestyle",
      subCaption: "Seconds, faster is higher",
      yAxisMinValue: 46,
      yAxisMaxValue: 49,
      xAxisPosition: "bottom",
      theme: "nova-light",
    },
    categories: [
      { category: [{ label: "2012" }, { label: "2016" }, { label: "2020" }, { label: "2024" }] },
    ],
    dataset: [
      { seriesName: "Men", data: [{ value: 47.52 }, { value: 47.58 }, { value: 47.02 }, { value: 46.4 }] },
    ],
  },
}
```

You see a line that rises while its numbers fall. If the line is flat at one edge, set `yAxisMinValue` near the best value. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of the chart

```js parts title="The parts of a chart with an inverse axis" height=450
{
  type: "inversemsline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Winning times in the Olympic 100 m freestyle",
      subCaption: "Seconds, faster is higher",
      yAxisMinValue: 45,
      yAxisMaxValue: 55,
      numDivLines: 4,
      numberSuffix: " s",
      drawAnchors: 1,
    },
    categories: [
      {
        category: [
          { label: "2000" }, { label: "2004" }, { label: "2008" }, { label: "2012" }, { label: "2016" }, { label: "2020" }, { label: "2024" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Men",
        color: "#3E92F0",
        data: [
          { value: 48.3 }, { value: 48.17 }, { value: 47.21 }, { value: 47.52 }, { value: 47.58 }, { value: 47.02 }, { value: 46.4 },
        ],
      },
      {
        seriesName: "Women",
        color: "#F0507A",
        data: [
          { value: 53.83 }, { value: 53.84 }, { value: 53.12 }, { value: 53 }, { value: 52.7 }, { value: 51.96 }, { value: 52.16 },
        ],
      },
    ],
  },
}
---
- 488,57 [Subtitle](/docs/customization/titles) The place to explain the direction.
- 66,108 [Lowest value](#set-the-axis) At the top, where the best result belongs.
- 66,350 [Highest value](#set-the-axis) At the bottom.
- 312,86 [Label](#set-the-axis) At the top, unless you move it.
- 451,187 [Line](#the-data) Goes up when the numbers go down.
- 322,396 [Legend](/docs/customization/legend) A click on a name hides its line.
```

## Chart types

| Type | Draws |
| --- | --- |
| `inversemsline` | Lines |
| `inversemsarea` | Areas that hang from the top |
| `inversemscolumn2d` | Columns that hang from the top |

Prefer lines. In an area chart, the color fills the space above the line, so a better result has less color. That suits a depth, but not a race.

Some other charts can turn their axis with a setting. Use `reverseYAxis: 1` on [scatter and bubble charts](/docs/charts/scatter-and-bubble), and `invertYAxis: 1` on [logarithmic charts](/docs/charts/logarithmic).

## The data

The data is that of any [multi-series chart](/docs/charts/multi-series): the labels in `categories` and the values in `dataset`. Send the values as they are, without a minus sign.

Negative values work as well. The chart draws them above the zero line and positive ones below it.

## Set the axis

```settings inversemsline
xAxisPosition
yAxisMinValue
yAxisMaxValue
setAdaptiveYMin
```

- `yAxisMinValue` is the smallest number, so it sets the top of the axis.
- The axis starts at zero unless you set a limit. For lines, start it near your best value.
- The labels are at the top by default, next to the lowest value. `xAxisPosition: "bottom"` moves them down.

A [trend line](/docs/customization/trend-lines) can mark a goal, such as a qualifying time. Results above the line have reached it.

## Hanging columns

In `inversemscolumn2d`, columns grow down from zero, so the shortest one is the best. Use it to compare a few records.

```js example title="Cube records as hanging columns" height=440 try="Values on the columns = showValues: 0|1" try="Labels = xAxisPosition: top|bottom"
{
  type: "inversemscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World records in speedcubing",
      subCaption: "Seconds, shorter is better. As of 23 December 2026",
      xAxisPosition: "top",
      yAxisMaxValue: 8,
      showValues: 0,
      rotateValues: 0,
      placeValuesInside: 0,
    },
    categories: [{ category: [{ label: "Skewb" }, { label: "Clock" }, { label: "Cube" }, { label: "Square-1" }, { label: "One hand" }] }],
    dataset: [
      {
        seriesName: "Single solve",
        color: "#1FBD87",
        data: [
          { value: 0.73 }, { value: 1.53 }, { value: 2.51 }, { value: 2.85 }, { value: 5.62 },
        ],
      },
      {
        seriesName: "Average of five",
        color: "#8A6EFF",
        data: [
          { value: 1.37 }, { value: 2.14 }, { value: 3.51 }, { value: 4.63 }, { value: 6.99 },
        ],
      },
    ],
  },
}
```

The Skewb has the shortest columns, so it takes the least time. Keep the labels at the top on this chart, next to zero, where the columns begin.

Let the axis of a column chart start at zero. Readers compare the lengths of columns, and a shorter axis changes them.

## Text of the tooltip

The common [placeholders](/docs/customization/tooltips) work on all three charts.

## Common problems

| What you see | What to do |
| --- | --- |
| Lines pressed flat against one edge | The axis starts at zero. Set `yAxisMinValue` near the best value |
| Labels at the top of the chart | Set `xAxisPosition: "bottom"` |
| Readers think that things got worse | Add a line such as "faster is higher" to the subtitle or the axis title |
| Two charts on a page seem to disagree | One of them has an inverse axis. Use the same direction for both |
| A loss looks like a gain | Falling sales on this axis look like growth. Use it only for data where less is better |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Inverse line demo](/demos/charts/inverse-line) Lines with their code in every framework.
- [Inverse column demo](/demos/charts/inverse-column) Columns that hang from the top.
- [Inverse line settings](/docs/api/settings/inversemsline) Every setting, by the part of the chart it changes.
- [Axes](/docs/customization/axes) Limits, titles and steps.
```
