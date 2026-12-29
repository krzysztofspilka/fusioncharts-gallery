---
title: Trend lines and zones
line: Mark a target or a safe zone
search: Add trend lines and target zones to a chart
description: Mark a target with a line, shade a range such as a safe zone, or draw a sloped line from one value to another.
---

Mark a value or a range on a chart, so readers can compare every column or point with it. A **trend line** marks one value, such as a target. A **trend zone** shades everything between two values, such as a safe range.

Use a trend line when you know the value, because you give it yourself. FusionCharts doesn't calculate it. For a line that the chart calculates from many points, use `showRegressionLine` on a [scatter chart](/docs/charts/scatter-and-bubble).

You need a chart with axes on your page first. The [quick start](/docs/getting-started/quick-start) makes one. Pie and funnel charts have no axis, so they have no trend lines.

## Mark one value

Add `trendlines` to `dataSource`, and give the line a `startValue`. `displayValue` is the text beside it.

```js example title="The tallest known trees" height=420 try="Text = dataSource.trendlines.0.line.0.valueOnRight: 0|1" try="Thickness = dataSource.trendlines.0.line.0.thickness: 1|2|4"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The tallest known tree of five species",
      numberSuffix: " m",
      yAxisMaxValue: 125,
      labelDisplay: "rotate",
      slantLabel: 1,
      paletteColors: "#1FBD87,#3E92F0,#F0722A,#8A6EFF,#C99A1E",
    },
    data: [
      { label: "Redwood", value: 116.1 },
      { label: "Cypress", value: 102.3 },
      { label: "Meranti", value: 100.8 },
      { label: "Spruce", value: 100.2 },
      { label: "Sequoia", value: 94.9 },
    ],
    trendlines: [
      {
        line: [
          { startValue: 100, displayValue: "100 m", color: "#F0507A", thickness: 2, dashed: "1", dashLen: 6, dashGap: 4, valueOnRight: 0 },
        ],
      },
    ],
  },
}
```

Four of the five trees are taller than the line, and one is shorter. The line shows that without a look at the axis.

### Add your own line

1. Add `trendlines` to `dataSource`, on the same level as `chart` and `data`. It is a list with one object in it.
2. In that object, add a list called `line`. Each entry is one line or one zone.
3. Give the entry a `startValue`. The line appears at that value.
4. Give it a short `displayValue`, such as "Goal". Without one, the line has no text.
5. Set the `color`. The line and its text share it.

The smallest version looks like this:

```js
dataSource: {
  chart: { theme: "nova" },
  data: [ /* your data */ ],
  trendlines: [{ line: [{ startValue: 100, displayValue: "Goal", color: "#F0507A" }] }],
}
```

The line now crosses the chart at 100, with "Goal" beside the axis. If you see no line, check that `trendlines` isn't inside `chart`.

The axis grows to include the line. With a line at 500 over columns that end at 100, the scale reaches 500 and the columns get short. So choose a value close to the data.

> [!WARNING]
> Write `dashed: "1"` with the quotes. As a bare number it has no effect on a trend line.

### Place the text

The text of a trend line is on the left, among the numbers of the axis. `valueOnRight: 1` moves it to the right side, where it has more space.

The chart gets narrower to make room for the text, so keep it to one or two words. `<br>` starts a new line. For a longer explanation, use `toolText`. It appears when the mouse is over the line. A trend line without `toolText` has no tooltip.

```js
line: [{ startValue: 100, displayValue: "Goal", toolText: "Our goal for the whole year is $startDataValue" }]
```

The settings that start with `trendValue`, such as `trendValueFontSize`, go into `chart`. They style the text of all trend lines.

## Shade a zone

Give the entry an `endValue` and `isTrendZone: 1`, and the line becomes a band. A low `alpha` keeps the chart visible through it. One chart can have several lines and zones:

```js example title="Fine dust in Beijing" height=420 try="Zone in front = dataSource.trendlines.0.line.0.showOnTop: 0|1"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Fine dust in Beijing's air",
      subCaption: "Yearly average in micrograms per cubic meter",
      yAxisMaxValue: 100,
      anchorAlpha: 100,
      anchorRadius: 5,
      paletteColors: "#8A6EFF",
    },
    data: [
      { label: "2013", value: 89.5 },
      { label: "2017", value: 58 },
      { label: "2020", value: 38 },
      { label: "2021", value: 33 },
      { label: "2022", value: 30 },
      { label: "2023", value: 32 },
      { label: "2025", value: 27 },
    ],
    trendlines: [
      {
        line: [
          { startValue: 0, endValue: 35, isTrendZone: 1, color: "#1FBD87", alpha: 25, showOnTop: 0 },
          { startValue: 35, displayValue: "Limit until 2026", color: "#1FBD87", valueOnRight: 1 },
        ],
      },
    ],
  },
}
```

The green zone covers every value up to 35, China's national limit until March 2026. The data enters the zone in 2021 and stays there. A new standard set the limit to 30 in March 2026.

The example has two entries, because the text of a zone gets the zone's `alpha` and comes out pale. The first entry is the zone, without a text. The second is a line at the edge of the zone, and it holds the text.

You can stack zones, for example a green one below a red one. Start each zone where the one below ends. Keep them pale, so the data stays the strongest part of the chart.

### Put a line in front of the data

Trend lines and zones are behind the data. Over columns, you see such a line only in the gaps. Two settings bring it to the front:

- `showOnTop: 1` on a line does it for that line.
- `showTrendlinesOnTop: 1` in `chart` does it for all lines.

## Draw a sloped line

A line with an `endValue` and without `isTrendZone` goes from the first value on the left to the second on the right. Use it for a plan that grows over time, or to compare data with steady growth.

```js example title="Faster than a straight line" height=400 try="Text on the right = dataSource.trendlines.0.line.0.valueOnRight: 0|1"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wind and solar in the world's electricity",
      numberSuffix: "%",
      yAxisMaxValue: 20,
      lineThickness: 4,
      paletteColors: "#1FBD87",
    },
    data: [
      { label: "2016", value: 5.2 },
      { label: "2018", value: 7 },
      { label: "2020", value: 9.2 },
      { label: "2022", value: 11.9 },
      { label: "2024", value: 15.1 },
    ],
    trendlines: [
      {
        line: [
          { startValue: 5.2, endValue: 15.1, displayValue: "Steady growth", color: "#F0722A", thickness: 2, dashed: "1", valueOnRight: 1 },
        ],
      },
    ],
  },
}
```

The orange line connects the first and the last year. The green line stays below it, so the growth was slower at first and faster later.

## Mark a value on the other axis

Scatter and bubble charts have numbers on both axes. `trendlines` marks a value on the y-axis. `vtrendlines` marks a value on the x-axis, with the same settings, and draws an upright line.

```js example title="Which planet would float" height=420
{
  type: "scatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Which planet would float in water",
      xAxisName: "Density (grams per cubic centimeter)",
      yAxisName: "Gravity (meters per second squared)",
      xAxisMinValue: 0,
      xAxisMaxValue: 6,
      yAxisMaxValue: 30,
      anchorRadius: 7,
    },
    categories: [
      { category: [{ x: 0, label: "0" }, { x: 2, label: "2" }, { x: 4, label: "4" }, { x: 6, label: "6" }] },
    ],
    dataset: [
      { seriesName: "Gas giants", data: [{ x: 1.33, y: 24.8 }, { x: 0.69, y: 10.4 }] },
      { seriesName: "Ice giants", data: [{ x: 1.27, y: 8.9 }, { x: 1.64, y: 11.1 }] },
      { seriesName: "Rocky planets", data: [{ x: 5.43, y: 3.7 }, { x: 5.24, y: 8.9 }, { x: 5.51, y: 9.8 }, { x: 3.93, y: 3.7 }] },
    ],
    vtrendlines: [
      { line: [{ startValue: 1, displayValue: "Water", color: "#3E92F0", thickness: 2 }] },
    ],
  },
}
```

Every planet to the left of the line is lighter than water. Saturn is the only one.

On a column chart, the x-axis has names and no numbers, so `vtrendlines` has no value to mark. To draw a line between two columns, use a [separator](/docs/customization/grid-lines#separate-groups-with-a-line).

### Trend lines on other chart types

The settings are the same on every chart with axes, but the line looks different:

| Chart | What happens |
| --- | --- |
| Two y-axes | The line follows the left axis. With `parentYAxis: "S"` it follows the right one, and its text moves there |
| Bar chart | The line is upright, because the values go from left to right |
| Radar chart | The line is a ring around the center |

## Common problems

| What you see | What to do |
| --- | --- |
| No line at all | `trendlines` belongs next to `chart`, not inside it |
| Only pieces of the line show | It is behind the columns. Set `showOnTop` to `1` |
| `dashed` has no effect | Write it as text: `dashed: "1"` |
| The columns got short | The axis grew to reach the line. Choose a value closer to the data |
| The text of a zone is pale | Put the words on a second line, without `alpha` |
| No line on a pie or funnel chart | These charts have no axis, so there is nothing to mark |

## All trend line settings

Set these on an entry of `line`:

```settings column2d trendlines.line
startValue
endValue
displayValue
isTrendZone
color
thickness
alpha
showOnTop
valueOnRight
dashed
dashLen
dashGap
toolText
```

These go into `chart` and style every trend line:

```settings column2d
trendlineColor
trendlineThickness
trendlineAlpha
trendValueFont
trendValueFontSize
trendValueFontBold
trendValueBgColor
trendValueBorderColor
```

## Related

```tiles
- [Grid lines](/docs/customization/grid-lines) Style the lines across the chart, and separate groups.
- [Annotations](/docs/customization/annotations) Draw arrows, boxes and notes anywhere on a chart.
- [Axes](/docs/customization/axes) Set where the axis starts and ends.
```
