---
title: Axes
line: Set where an axis starts and what it shows
search: Set the start, end and name of a chart axis
description: Set where a chart's axis starts and ends, name it, choose its numbers, move it, or add a second y-axis.
---

Set the range of an axis and the numbers along it. You can also name an axis, move it to the other side or add a second one.

A chart picks a range with round numbers that fits your data. Change it when small differences are hard to see, or when two charts need the same scale. Don't cut the start of the axis on columns, bars or areas, because a small difference then looks large.

FusionCharts uses two names, and they don't depend on the direction. The **x-axis** holds the labels, and the **y-axis** holds the numbers. On a bar chart, the x-axis is on the left and the y-axis runs along the bottom.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. All settings here go into `chart`, inside `dataSource`.

```js example title="Winning times in the 100 m freestyle" height=420 try="Start at = yAxisMinValue: 0|30|45" try="Grid lines = numDivLines: 1|4|9"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Olympic 100 m freestyle, winning times",
      xAxisName: "Olympic Games",
      yAxisName: "Seconds",
      yAxisMinValue: 45,
      yAxisMaxValue: 55,
      numDivLines: 4,
    },
    categories: [
      { category: [{ label: "2000" }, { label: "2004" }, { label: "2008" }, { label: "2012" }, { label: "2016" }, { label: "2020" }, { label: "2024" }] },
    ],
    dataset: [
      { seriesName: "Women", data: [{ value: 53.83 }, { value: 53.84 }, { value: 53.12 }, { value: 53 }, { value: 52.7 }, { value: 51.96 }, { value: 52.16 }] },
      { seriesName: "Men", data: [{ value: 48.3 }, { value: 48.17 }, { value: 47.21 }, { value: 47.52 }, { value: 47.58 }, { value: 47.02 }, { value: 46.4 }] },
    ],
  },
}
```

`yAxisMinValue` and `yAxisMaxValue` set the range, here from 45 to 55 seconds. Press "0" in the first row. The lines are still correct, but the change over 24 years is hard to see.

## The parts of an axis

The picture shows what each part is called. Each link leads to the page about that part.

```js parts title="The parts of the axes" height=440
{
  type: "mscombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Daylight and the distance to the Sun",
      xAxisName: "Month",
      pYAxisName: "Daylight (hours)",
      sYAxisName: "Distance (million km)",
      pYAxisMaxValue: 20,
      sYAxisMinValue: 146,
      sYAxisMaxValue: 154,
      showYAxisLine: 1,
    },
    categories: [
      { category: [{ label: "Jan" }, { label: "Mar" }, { label: "May" }, { label: "Jul" }, { label: "Sep" }, { label: "Nov" }] },
    ],
    dataset: [
      { seriesName: "Daylight", data: [{ value: 7.1 }, { value: 10.7 }, { value: 15.4 }, { value: 17.5 }, { value: 13.8 }, { value: 9.2 }] },
      { seriesName: "Distance", parentYAxis: "S", renderAs: "line", data: [{ value: 147.1 }, { value: 148.2 }, { value: 150.7 }, { value: 152.1 }, { value: 151 }, { value: 148.5 }] },
    ],
  },
}
---
- 34,118 **Y-axis name** Says what the numbers measure.
- 36,62 **Upper limit** The number at the top of the axis.
- 88,110 [Axis values](/docs/customization/numbers) The numbers beside the grid lines.
- 620,110 [Grid line](/docs/customization/grid-lines) Leads the eye from a point to its number.
- 88,254 **Y-axis line** The line of the axis itself. The Nova themes leave it out until you ask for it.
- 40,302 **Lower limit** The number at the bottom.
- 252,318 [Label](/docs/customization/labels) A name along the x-axis.
- 406,346 **X-axis name** Says what the labels have in common.
- 722,100 **Second y-axis** Another scale, for the line in this chart.
```

## Name the axes

`xAxisName` and `yAxisName` write a name along each axis. Name an axis when a reader could ask "of what?" or "in what?". Leave the name out when the title or the unit already answers. For example, an axis with months doesn't need the word "Month".

```js
chart: {
  xAxisName: "Olympic Games",
  yAxisName: "Seconds",
}
```

The name of the y-axis is turned on its side to save space. These settings change its layout:

| To | Set |
| --- | --- |
| Write it level | `rotateYAxisName: 0` |
| Limit how much room a level name takes | `yAxisNameWidth: 60` |
| Break it into lines yourself | `<br>` in the name |

The font settings start with `xAxisNameFont` and `yAxisNameFont`, as in `yAxisNameFontSize`. A name can also have a box. `yAxisNameBgColor` fills the box, and `yAxisNameBorderColor` with `yAxisNameBorderPadding` draws a line around it.

## Choose where the axis starts

A line chart can start at any value, because readers follow its shape. Two settings bring out small changes on large numbers:

- `setAdaptiveYMin: 1` lets the chart choose a start close to your data. Use it when the data changes and you don't know the range in advance.
- `yAxisMinValue` sets a fixed start. Use it when the range must stay the same, for example on two charts side by side.

Keep the start at zero for columns, bars and areas. Their length stands for the value, so a higher start makes a small difference look large. The buttons under this chart show the effect:

```js example title="What a cut axis does to columns" height=360 try="Start at = yAxisMinValue: 0|5000"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on five continents",
      numberSuffix: " m",
      formatNumberScale: 0,
      yAxisMinValue: 0,
      yAxisMaxValue: 10000,
      numDivLines: 4,
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
    ],
  },
}
```

With a start at `5000`, the first column is six times as tall as the last one. The mountain is only about one and a half times as high. To show small differences, write the values on the columns instead.

### Limits inside your data

`yAxisMaxValue` and `yAxisMinValue` can't hide data:

- If the largest value is 80 and `yAxisMaxValue` is `50`, the axis still goes past 80.
- If `yAxisMinValue` is above the smallest value, the chart ignores it.

To show only a part of the data, leave the other rows out of the data.

## Set the numbers along the axis

`numDivLines` sets how many lines divide the axis, without its two ends. The chart may use a few more or fewer, because it prefers round numbers such as 200 and 400.

To get the exact number of lines, set both limits and turn the rounding off with `adjustDiv: 0`:

```js example title="Numbers at the steps you choose" height=360 try="Lines = numDivLines: 1|3|7" try="Write every = yAxisValuesStep: 1|2"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Orbital launches a year",
      yAxisMinValue: 0,
      yAxisMaxValue: 400,
      numDivLines: 3,
      adjustDiv: 0,
      yAxisValuesStep: 1,
      paletteColors: "#F0722A",
    },
    data: [
      { label: "2020", value: 114 },
      { label: "2021", value: 146 },
      { label: "2022", value: 186 },
      { label: "2023", value: 223 },
      { label: "2024", value: 262 },
      { label: "2025", value: 329 },
    ],
  },
}
```

Three lines divide the range from 0 to 400 into four steps of 100. With seven lines, each step is 50. `yAxisValuesStep: 2` then keeps all the lines but writes only every second number.

These settings choose which numbers appear:

| To | Set |
| --- | --- |
| Show numbers at every 10 from 0 to 50 | `yAxisMinValue: 0, yAxisMaxValue: 50, numDivLines: 4, adjustDiv: 0` |
| Write every second number | `yAxisValuesStep: 2` |
| Hide all numbers | `showYAxisValues: 0` |
| Hide only the first and the last | `showLimits: 0` |
| Keep only the first and the last | `showDivLineValues: 0` |
| Leave more room beside them | `yAxisValuesPadding: 16` |

If every column shows its value, hide the numbers of the axis with `showYAxisValues: 0`. The chart then shows each number once.

For units and decimals, see [Number formats](/docs/customization/numbers). For the names along the x-axis, see [Labels](/docs/customization/labels).

## Style the numbers

The settings for the numbers on the y-axis start with `yAxisValue`:

```js
chart: {
  yAxisValueFontSize: 14,
  yAxisValueFontColor: "#6D4BFF",
  yAxisValueFontBold: 1,
}
```

`yAxisValueBgColor` and `yAxisValueBorderColor` put each number in a small box. `showXAxisLine` and `showYAxisLine` draw the line of the axis itself, with settings for its color and thickness.

## Move an axis to the other side

`yAxisPosition: "right"` puts the numbers on the right side. Use it on a chart over time, where the newest values are at the right end.

```js example title="Axes on the other side" height=380 try="Numbers = yAxisPosition: left|right" try="Labels = xAxisPosition: bottom|top"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Orbital launches a year",
      yAxisPosition: "right",
      xAxisPosition: "bottom",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE",
    },
    data: [
      { label: "2020", value: 114 },
      { label: "2021", value: 146 },
      { label: "2022", value: 186 },
      { label: "2023", value: 223 },
      { label: "2024", value: 262 },
      { label: "2025", value: 329 },
    ],
  },
}
```

On a bar chart, the two settings take other values. `yAxisPosition: "top"` moves the numbers up, and `xAxisPosition: "right"` moves the labels to the right.

The legend doesn't move with an axis. In a [scroll chart](/docs/charts/scroll), `scrollPosition` moves the scroll bar.

## Use two y-axes

Use two y-axes when two series have different units, such as hours and kilometers. Chart types with "dual y-axis" in their name, such as `mscombidy2d`, have a scale on each side.

Two rules set up the second axis:

- `parentYAxis: "S"` on a series sends it to the right axis.
- Settings for the right axis have an `s` in front, for secondary. Settings for the left axis have a `p`, for primary.

```js example title="Two scales, one chart" height=420 try="Same scale on both = syncAxisLimits: 0|1"
{
  type: "mscombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Earth, the Sun and daylight in Edinburgh",
      pYAxisName: "Daylight (hours)",
      sYAxisName: "Distance to the Sun (million km)",
      pYAxisMaxValue: 20,
      sYAxisMinValue: 146,
      sYAxisMaxValue: 154,
      syncAxisLimits: 0,
    },
    categories: [
      { category: [{ label: "Jan" }, { label: "Mar" }, { label: "May" }, { label: "Jul" }, { label: "Sep" }, { label: "Nov" }] },
    ],
    dataset: [
      { seriesName: "Daylight", data: [{ value: 7.1 }, { value: 10.7 }, { value: 15.4 }, { value: 17.5 }, { value: 13.8 }, { value: 9.2 }] },
      { seriesName: "Distance to the Sun", parentYAxis: "S", renderAs: "line", data: [{ value: 147.1 }, { value: 148.2 }, { value: 150.7 }, { value: 152.1 }, { value: 151 }, { value: 148.5 }] },
    ],
  },
}
```

The limits 146 and 154 on the right axis make the change in the distance visible. Without them, the axis starts at zero and the line is almost flat. `setAdaptiveSYMin: 1` finds a start by itself.

`syncAxisLimits: 1` gives both sides one scale. Use it when both series have the same unit, so equal heights mean equal values. In this chart the units differ, and the setting only makes the columns shorter.

The settings come in pairs:

| Left axis | Right axis | Sets |
| --- | --- | --- |
| `pYAxisName` | `sYAxisName` | The name |
| `pYAxisMinValue` | `sYAxisMinValue` | Where it starts |
| `pYAxisMaxValue` | `sYAxisMaxValue` | Where it ends |
| `setAdaptiveYMin` | `setAdaptiveSYMin` | A start that fits the data |
| `numberSuffix` | `sNumberSuffix` | The unit |
| `showYAxisValues` | `showSecondaryLimits` and `showDivLineSecondaryValue` | The numbers |

Always name both axes, because the reader has to match each series to its side. For three scales or more, see [Multi-axis charts](/docs/charts/multi-axis).

## Turn an axis upside down

For ranks and depths, a small number belongs at the top. Scatter and bubble charts take `reverseXAxis` and `reverseYAxis`. Other charts have a type of their own for this, listed under [Inverse axis](/docs/charts/inverse-axis).

For data that runs from ones to millions, use a [logarithmic axis](/docs/charts/logarithmic).

## An x-axis with numbers

In scatter and bubble charts, both axes hold numbers. The settings for the x-axis have an `x` in the name. For example, `xAxisMinValue` and `xAxisMaxValue` set its range. [Scatter and bubble charts](/docs/charts/scatter-and-bubble) shows them in use.

## Common problems

| What you see | What to do |
| --- | --- |
| A line that looks flat | Set `setAdaptiveYMin` to `1` |
| A limit you set is ignored | It lies inside your data. Check the smallest and the largest value |
| More or fewer lines than you asked for | Set `adjustDiv` to `0`, and both limits |
| Odd steps such as 736 and 772 | Set both limits, or change `numDivLines` |
| "1K" at the top and "800" below it | Set `formatNumberScale` to `0`. See [number formats](/docs/customization/numbers) |
| `sYAxisName` shows nothing | The chart has one axis. Use a type with two, such as `mscombidy2d` |

## All axis settings

```settings column2d
xAxisName
yAxisName
yAxisMinValue
yAxisMaxValue
setAdaptiveYMin
numDivLines
adjustDiv
showYAxisValues
yAxisValuesStep
showLimits
showDivLineValues
yAxisValuesPadding
xAxisPosition
yAxisPosition
rotateYAxisName
yAxisNameWidth
yAxisNameFontSize
yAxisNameFontColor
yAxisValueFontSize
yAxisValueFontColor
showXAxisLine
xAxisLineColor
xAxisLineThickness
showYAxisLine
yAxisLineColor
yAxisLineThickness
```

## Related

```tiles
- [Grid lines](/docs/customization/grid-lines) Style the lines across the chart, or remove them.
- [Trend lines and zones](/docs/customization/trend-lines) Mark a target or a limit on the axis.
- [Number formats](/docs/customization/numbers) Add units, and shorten large numbers.
- [Multi-axis charts](/docs/charts/multi-axis) A scale for every series.
```
