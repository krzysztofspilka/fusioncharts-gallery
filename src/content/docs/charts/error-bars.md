---
title: Error bars
line: Show how sure a value is
search: Error bars on column, line and other charts
description: Show how sure a value is, with error bars that are the same on both sides or different on each. Works on several chart types.
---

An error bar shows how uncertain a value is. It is a thin line through the value, from the lowest to the highest number that is still likely. If the error bars of two values overlap widely, the difference between the values may not be real.

FusionCharts has three charts with error bars: `errorbar2d` for columns, `errorline` for lines and `errorscatter` for dots. This page shows you how to build them and how to set the size of each error.

```js example title="Counting India's tigers" height=440 try="Draw as = type: errorbar2d|errorline" try="Lower half too = halfErrorBar: 1|0"
{
  type: "errorbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wild tigers in India",
      subCaption: "Best estimate, with a range for three of the surveys",
      yAxisMinValue: 0,
      yAxisMaxValue: 4000,
      errorBarColor: "#8A90A6",
      errorBarThickness: 2,
      errorBarWidthPercent: 30,
      showLegend: 0,
    },
    categories: [
      { category: [{ label: "2006" }, { label: "2010" }, { label: "2014" }, { label: "2018" }, { label: "2022" }] },
    ],
    dataset: [
      {
        seriesName: "Tigers",
        data: [
          { value: 1411, errorValue: 246, color: "#8A6EFF" },
          { value: 1706, color: "#1FBD87" },
          { value: 2226, positiveErrorValue: 265, negativeErrorValue: 281, color: "#F0722A" },
          { value: 2967, color: "#3E92F0" },
          { value: 3682, positiveErrorValue: 243, negativeErrorValue: 515, color: "#F0507A" },
        ],
      },
    ],
  },
}
```

The number of tigers more than doubled in 16 years. The error bars of 2006 and 2022 don't overlap, so the rise is real. The entries for 2010 and 2018 have no error value, so those columns have no bar.

## When to use error bars

Use error bars when a value is an estimate, for example from a survey or a measurement.

| Your data | Use instead |
| --- | --- |
| All the single measurements | A [box and whisker chart](/docs/charts/box-and-whisker) |
| A price with its high and low | A [candlestick chart](/docs/charts/candlestick) |
| Exact counts, such as sales | [Columns](/docs/charts/column-and-bar) without error bars |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The three charts are in the module `fusioncharts/powercharts`, which you load after the main one.

Find out what your error means. It can be one standard deviation or a range that is 95% sure, and the two differ by a lot. Write it into the subtitle of the chart.

## Build a chart with error bars

1. **Set the type** to `errorbar2d` for columns.
2. **Name the groups.** Add one `label` for each column to `categories[0].category`.
3. **Add the values.** Put a `value` for each group into the `data` of a `dataset`.
4. **Add the errors.** Write an `errorValue` next to each value. It is the distance from the value to the end of the bar.
5. **Draw both sides** with `halfErrorBar: 0`. By default only the upper half shows.

```js program title="A first chart with error bars"
{
  type: "errorbar2d",
  dataSource: {
    chart: {
      caption: "Wild tigers in India",
      halfErrorBar: 0,
      showLegend: 0,
      theme: "nova-light",
    },
    categories: [{ category: [{ label: "2006" }, { label: "2014" }, { label: "2022" }] }],
    dataset: [
      {
        seriesName: "Tigers",
        data: [
          { value: 1411, errorValue: 246, color: "#8A6EFF" },
          { value: 2226, positiveErrorValue: 265, negativeErrorValue: 281, color: "#F0722A" },
          { value: 3682, positiveErrorValue: 243, negativeErrorValue: 515, color: "#1FBD87" },
        ],
      },
    ],
  },
}
```

You see columns with a thin line through the top of each, ending in a cap above and below. If only the upper half shows, `halfErrorBar` isn't `0`. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of an error bar chart

```js parts title="The parts of an error bar chart" height=430
{
  type: "errorbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wild tigers in India",
      yAxisName: "Tigers, best estimate",
      yAxisMaxValue: 4000,
      halfErrorBar: 0,
      errorBarColor: "#1F1B3A",
      errorBarThickness: 3,
      errorBarWidthPercent: 40,
      plotSpacePercent: 55,
      showLegend: 0,
    },
    categories: [{ category: [{ label: "2006" }, { label: "2014" }, { label: "2022" }] }],
    dataset: [
      {
        seriesName: "Tigers",
        data: [
          { value: 1411, errorValue: 246, color: "#8A6EFF" },
          { value: 2226, positiveErrorValue: 265, negativeErrorValue: 281, color: "#F0722A" },
          { value: 3682, positiveErrorValue: 243, negativeErrorValue: 515, color: "#1FBD87" },
        ],
      },
    ],
  },
}
---
- 92,64 [Value axis](/docs/customization/axes) It has to leave room above the highest error bar.
- 168,325 [Column](#the-data-of-an-error-bar-chart) Its height is the best estimate.
- 440,178 [Upper error](#the-data-of-an-error-bar-chart) How far the true value may lie above the estimate.
- 440,220 [Lower error](#the-data-of-an-error-bar-chart) How far it may lie below. It is off until you turn it on.
- 656,70 [Cap](#style-the-error-bars) The short line at each end of the bar.
- 656,382 [Label](/docs/charts/multi-series) The name of the group.
```

## Chart types

| Type | Draws | Use it for |
| --- | --- | --- |
| `errorbar2d` | Columns with an error bar on each | Groups, on an axis that starts at zero |
| `errorline` | A line with an error bar at each point | A value that changes over time |
| `errorscatter` | Points with an error bar upward, sideways or both | Two measured numbers for every item |

## The data of an error bar chart

The data has the form of a [multi-series chart](/docs/charts/multi-series), with the error next to the value.

```settings errorbar2d data
errorValue
positiveErrorValue
negativeErrorValue
```

```js
data: [
  { value: 1411, errorValue: 246 },
  { value: 1706 },
  { value: 3682, positiveErrorValue: 243, negativeErrorValue: 515 },
]
```

- The error is a distance from the value, not the end of the bar. For a value of 1411 that may be as high as 1657, write 246.
- Use `errorValue` when both sides are the same. Use `positiveErrorValue` and `negativeErrorValue` when they differ.
- A value without an error has no bar.

> [!WARNING]
> With `errorValue` alone, only the upper half of the error bar is drawn, as in the first column above. Set `halfErrorBar: 0` to draw both sides.

### Errors as a percentage

Set `errorInPercent: 1` when the error is a share of the value. The chart then reads each `errorValue` as a percentage: 5 next to a value of 200 draws a bar of 10.

```js
chart: { errorInPercent: 1, halfErrorBar: 0 },
dataset: [{ data: [{ value: 200, errorValue: 5 }, { value: 340, errorValue: 5 }] }],
```

## Points without a line

Use dots instead of columns when all values are far from zero and close to each other. Columns have to start at zero, so their differences would be too small to see. To get dots, take `errorline` and hide its line.

```js example title="Four ways to measure how fast the universe grows" height=440 try="Line = dataSource.dataset.0.alpha: 0|100" try="Thickness = errorBarThickness: 1|2|4"
{
  type: "errorline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How fast is the universe growing?",
      subCaption: "Hubble constant, km/s per megaparsec",
      yAxisMinValue: 55,
      yAxisMaxValue: 85,
      lineThickness: 4,
      errorBarThickness: 2,
      errorBarAlpha: 100,
      errorBarWidth: 14,
      halfErrorBar: 0,
      showLegend: 0,
    },
    categories: [
      { category: [{ label: "Early light" }, { label: "Red giants" }, { label: "Cepheids" }, { label: "Star collision" }] },
    ],
    dataset: [
      {
        seriesName: "Hubble constant",
        alpha: 0,
        errorBarColor: "#8A6EFF",
        drawAnchors: 1,
        anchorRadius: 7,
        anchorAlpha: 100,
        anchorBgColor: "#F0722A",
        anchorBorderColor: "#F0722A",
        data: [
          { value: 67.4, errorValue: 0.5 },
          { value: 69.8, errorValue: 1.7 },
          { value: 73.04, errorValue: 1.04 },
          { value: 70, positiveErrorValue: 12, negativeErrorValue: 8 },
        ],
      },
    ],
  },
}
```

The value from the oldest light and the value from the Cepheid stars are both very exact, and their error bars don't meet. The value from colliding stars agrees with all others, because its error bar is long.

To build this chart:

1. Set `alpha: 0` on the series, which hides the line.
2. Show the dots with `drawAnchors: 1` and `anchorAlpha: 100`.
3. Raise `lineThickness` if you want thick error bars. A bar can't be thicker than the line, even when the line is hidden.

## Errors in two directions

A dot in an `errorscatter` chart has two numbers, and both can be uncertain. `verticalErrorValue` belongs to `y`, and `horizontalErrorValue` belongs to `x`. The sideways bars are off by default. Turn them on with `useHorizontalErrorBar: 1`.

```js example title="Seven planets around one star" height=460 try="Sideways bars = useHorizontalErrorBar: 0|1" try="Upward bars = useVerticalErrorBar: 0|1"
{
  type: "errorscatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The planets of TRAPPIST-1",
      subCaption: "Size and weight, Earth = 1",
      xAxisName: "Radius",
      yAxisName: "Mass",
      xAxisMinValue: 0.7,
      xAxisMaxValue: 1.2,
      yAxisMinValue: 0,
      yAxisMaxValue: 1.6,
      numDivLines: 3,
      useHorizontalErrorBar: 1,
      useVerticalErrorBar: 1,
      halfHorizontalErrorBar: 0,
      halfVerticalErrorBar: 0,
      errorBarWidth: 6,
    },
    categories: [
      { category: [{ x: 0.7, label: "0.7" }, { x: 0.8, label: "0.8" }, { x: 0.9, label: "0.9" }, { x: 1, label: "1" }, { x: 1.1, label: "1.1" }, { x: 1.2, label: "1.2" }] },
    ],
    dataset: [
      {
        seriesName: "Inner planets",
        color: "#F0507A",
        anchorBgColor: "#F0507A",
        errorBarColor: "#F0507A",
        data: [
          { x: 1.116, y: 1.374, horizontalErrorValue: 0.014, verticalErrorValue: 0.069 },
          { x: 1.097, y: 1.308, horizontalErrorValue: 0.014, verticalErrorValue: 0.056 },
          { x: 0.788, y: 0.388, horizontalErrorValue: 0.011, verticalErrorValue: 0.012 },
        ],
      },
      {
        seriesName: "Outer planets",
        color: "#12C0DE",
        anchorBgColor: "#12C0DE",
        errorBarColor: "#12C0DE",
        data: [
          { x: 0.92, y: 0.692, horizontalErrorValue: 0.013, verticalErrorValue: 0.022 },
          { x: 1.045, y: 1.039, horizontalErrorValue: 0.013, verticalErrorValue: 0.031 },
          { x: 1.129, y: 1.321, horizontalErrorValue: 0.015, verticalErrorValue: 0.038 },
          { x: 0.755, y: 0.326, horizontalErrorValue: 0.014, verticalErrorValue: 0.02 },
        ],
      },
    ],
  },
}
```

Each planet lies near the middle of its cross. The three heaviest planets have the longest bars for their weight.

If both errors are the same number, set one `errorValue`. The first two settings below also work on a series or on a single dot:

```settings errorscatter
useHorizontalErrorBar
useVerticalErrorBar
halfHorizontalErrorBar
halfVerticalErrorBar
errorBarWidth
```

## Style the error bars

```settings errorbar2d
halfErrorBar
errorBarColor
errorBarAlpha
errorBarThickness
errorBarWidthPercent
```

- `errorBarWidthPercent` is the width of the caps, as a share of the width of the column.
- A series can have its own `errorBarColor` and `errorBarThickness`, which helps to tell the bars of several series apart.
- On `errorscatter`, each direction has its own settings, such as `horizontalErrorBarColor`.
- Printed values and error bars cover each other. Hide the values with `showValues: 0`, or move them into the column with `placeValuesInside: 1`.

## Text of the tooltip

The column and the error bar have separate tooltips. The column shows its value. The caps show the number they reach, such as 1657 for the first column. To show the size of the error there, set `cumulativeValueOnErrorBar: 0`.

To put the value and the error into the tooltip of the column, set `plotToolText`:

```js
plotToolText: "$label: <b>$dataValue</b>, plus or minus $errorDataValue",
```

| Placeholder | Prints |
| --- | --- |
| `$errorDataValue` | The value of `errorValue` |
| `$errorPercentValue` | The error as a share of the value |
| `$positiveErrorDataValue` | The error above the value |
| `$negativeErrorDataValue` | The error below the value |
| `$horizontalErrorDataValue` | On `errorscatter`, the sideways error |
| `$verticalErrorDataValue` | On `errorscatter`, the upward error |

For more placeholders, see [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| Only the upper half of the bars | Set `halfErrorBar: 0` |
| No sideways bars | Set `useHorizontalErrorBar: 1` on `errorscatter` |
| Bars that are far too long | The error is a distance from the value, not the end of the bar |
| Bars that run out of the chart | Raise `yAxisMaxValue` |
| Thin bars on a line, whatever you set | Raise `lineThickness` too |
| Bars of several series cover each other | Show fewer series, or draw one chart for each |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Error bar demo](/demos/charts/error-bar) Columns with their code in every framework.
- [Error scatter demo](/demos/charts/error-scatter) Points with errors in both directions.
- [Error bar settings](/docs/api/settings/errorbar2d) Every setting, by the part of the chart it changes.
- [Box and whisker chart](/docs/charts/box-and-whisker) The spread of many single values.
```
