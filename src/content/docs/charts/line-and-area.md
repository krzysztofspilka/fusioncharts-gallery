---
title: Line and area charts
line: Show how a number changes over time
search: Line and area charts in JavaScript
description: Show how one number changes over time, as a line or as a filled area. Includes missing values, target lines and very long series.
---

A line chart joins the values of one series from left to right. The slope shows whether the number rises or falls, and how fast. An area chart is the same line with the space under it filled.

Use a line or an area for labels with a natural order, such as years. An area suits amounts, such as people or energy. A line suits rates and temperatures. Don't use either one for labels without an order, such as countries, because a line suggests a path from one label to the next.

The chart below has twelve points. Turn the points on to see where the values are, or switch the type to fill the space under the line.

```js example title="Women at the Summer Olympics" try="Chart = type: line|area2d" try="Points = drawAnchors: 0|1"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Women's share of athletes at the Summer Olympics",
      numberSuffix: "%",
      drawAnchors: 0,
      anchorAlpha: 100,
      paletteColors: "#8A6EFF",
    },
    data: [
      { label: "1980", value: 21.5 },
      { label: "1984", value: 23 },
      { label: "1988", value: 26.1 },
      { label: "1992", value: 28.8 },
      { label: "1996", value: 34 },
      { label: "2000", value: 38.2 },
      { label: "2004", value: 40.7 },
      { label: "2008", value: 42.4 },
      { label: "2012", value: 44.2 },
      { label: "2016", value: 45 },
      { label: "2020", value: 47.8 },
      { label: "2024", value: 49 },
    ],
  },
}
```

Only `type` differs between the two charts, and the data stays the same. Readers don't have to hit a point to see its value, because the [crosshair](/docs/customization/crosshair) picks the nearest one.

## When to use a line or area chart

| Your data | Use |
| --- | --- |
| One number that changes over time | A line chart, or an area chart for amounts |
| Labels without an order, such as countries | [Columns](/docs/charts/column-and-bar) |
| Two or more lines | A [multi-series chart](/docs/charts/multi-series) |
| Parts that add up to a total over time | A [stacked area](/docs/charts/stacked) |
| A value that holds and then jumps, such as a price | A [step line](/docs/charts/spline-and-step) |
| Hundreds of points that readers want to look into | A [zoom line chart](/docs/charts/zoom-line) |
| Dates with uneven gaps between them | [FusionStock](/docs/fusionstock/overview), which has a real time axis |

## Build a line chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). Line and area charts are in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `line`, or to `area2d` for a filled area.
2. Add a list called `data` to `dataSource`. Give each entry a `label` and a `value`, with the oldest entry first.
3. In `dataSource.chart`, set a `caption` that says what the chart shows. Set `yAxisName` to what the values measure.
4. Add the unit of the numbers with `numberPrefix` or `numberSuffix`.
5. Set `theme` to `nova-light`. The theme sets the look of the whole chart.

This program follows the five steps:

```js program title="A first line chart"
{
  type: "line",
  dataSource: {
    chart: {
      caption: "Women's share of athletes at the Summer Olympics",
      yAxisName: "Women among athletes",
      numberSuffix: "%",
      theme: "nova-light",
    },
    data: [
      { label: "2012", value: 44.2 },
      { label: "2016", value: 45 },
      { label: "2020", value: 47.8 },
      { label: "2024", value: 49 },
    ],
  },
}
```

You should see a line that rises through four years, and a tooltip when you point at it. If you see a message in place of the line, look it up under [common problems](#common-problems).

## The parts of a line chart

A line chart shares most of its parts with a column chart. The line and the points are its own.

```js parts title="The parts of a line chart"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Fine dust in the air of Beijing",
      subCaption: "Yearly average",
      xAxisName: "Year",
      yAxisName: "Micrograms per cubic meter",
      drawAnchors: 1,
      anchorAlpha: 100,
      anchorRadius: 6,
      showValues: 0,
      connectNullData: 0,
      paletteColors: "#F0722A",
    },
    data: [
      { label: "2017", value: 58 },
      { label: "2018" },
      { label: "2019" },
      { label: "2020", value: 38, showValue: 1 },
      { label: "2021", value: 33 },
      { label: "2022", value: 30 },
      { label: "2023", value: 32 },
    ],
    trendLines: [{ line: [{ startValue: 35, displayValue: "Limit", color: "#8A6EFF", valueOnRight: 1 }] }],
  },
}
---
- 526,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 450,56 [Subcaption](/docs/customization/titles) A second line for the unit, the period or the source.
- 33,118 [Y-axis name](/docs/customization/axes) What the values measure.
- 42,349 [Y-axis values](/docs/customization/numbers) The numbers beside the grid lines. The chart picks round ones.
- 235,125 [Gap](/docs/data/missing-values) Two years without a value. The line stops and starts again.
- 440,176 **Line** It joins the points from left to right.
- 387,196 [Point](/docs/customization/columns-lines-and-markers) One entry of your data. The settings call its marker an anchor.
- 412,163 [Value](/docs/customization/values) The exact number of a point.
- 722,174 [Trend line](/docs/customization/trend-lines) A line you add at a value that matters, such as a limit.
- 150,304 [Grid lines](/docs/customization/grid-lines) They lead the eye from a point to its number.
- 622,367 [Label](/docs/customization/labels) The name of a point, here the year.
- 418,394 [X-axis name](/docs/customization/axes) What the labels have in common.
```

## Line and area chart types

| Type | Draws |
| --- | --- |
| `line` | One line |
| `area2d` | One filled area |

Both types draw one series. For several series, use `msline` or `msarea`, which take their data in [another shape](/docs/charts/multi-series).

To let readers switch between a line and an area, call `chart.chartType("area2d")` from a button of your own. See [change a chart](/docs/interactivity/change-a-chart).

## Data for a line or area chart

Each entry in `data` is one point. The chart draws the points from left to right, in the order of the list.

```js
data: [
  { label: "2020", value: 47.8 },
  { label: "2024", value: 49 },
]
```

> [!WARNING]
> All points stand the same distance apart, because the chart doesn't read the labels as dates. A step from 2010 to 2011 looks as wide as a step from 2011 to 2020. Add the missing years without a `value`, or use [FusionStock](/docs/fusionstock/overview), which has a real time axis.

An entry can also carry settings that change that point alone:

```settings line data
label
value
color
dashed
showValue
anchorRadius
toolText
link
```

## Leave a gap or join it

An entry without a `value` breaks the line, and its label keeps its place on the axis. `connectNullData` decides what happens at the gap:

| `connectNullData` | The line |
| --- | --- |
| `0` | Stops before the gap and starts again after it |
| `1` | Runs across the gap |

The chart below has several gaps. Turn on "Line across the gaps" to join them.

```js example title="Fine dust in Beijing" try="Line across the gaps = connectNullData: 0|1" try="Points = drawAnchors: 0|1"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Fine dust in the air of Beijing",
      subCaption: "Yearly average, micrograms per cubic meter",
      connectNullData: 0,
      drawAnchors: 1,
      anchorAlpha: 100,
      anchorRadius: 5,
      paletteColors: "#F0722A",
    },
    data: [
      { label: "2013", value: 89.5 },
      { label: "2014" },
      { label: "2015" },
      { label: "2016" },
      { label: "2017", value: 58 },
      { label: "2018" },
      { label: "2019" },
      { label: "2020", value: 38 },
      { label: "2021", value: 33 },
      { label: "2022", value: 30 },
      { label: "2023", value: 32 },
      { label: "2024" },
      { label: "2025", value: 27 },
    ],
  },
}
```

A joined line is a claim about the years in between, so keep the gap when you don't know what happened there.

A value between two gaps has no line. If you turn the points off, years such as 2017 and 2025 disappear from the chart. Keep `drawAnchors` on and `anchorAlpha` at `100` when your data has such values. [Missing values](/docs/data/missing-values) shows how to join a gap with dashes instead.

## Mark a target or a moment

A line chart can show two kinds of reference lines:

- A **trend line** runs across the chart at one value, such as a limit. Add it to `trendLines`, beside `data`.
- A **vertical line** marks one moment. Add it to `data`, between two points, as an entry with `vLine: 1`.

The chart below has one of each. The "Vertical line" buttons move the vertical line from the 23rd to the 24th.

```js example title="Moonlight in December 2026" height=420 try="Name on the right = dataSource.trendLines.0.line.0.valueOnRight: 0|1" try="Vertical line = dataSource.data.8.linePosition: 0|0.5|1"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How much of the Moon is lit in December 2026",
      numberSuffix: "%",
      yAxisMaxValue: 100,
      numDivLines: 3,
      paletteColors: "#8A6EFF",
    },
    data: [
      { label: "16 Dec", value: 37.9 },
      { label: "17 Dec", value: 47.7 },
      { label: "18 Dec", value: 57.9 },
      { label: "19 Dec", value: 68.2 },
      { label: "20 Dec", value: 77.9 },
      { label: "21 Dec", value: 86.6 },
      { label: "22 Dec", value: 93.5 },
      { label: "23 Dec", value: 98.1 },
      { vLine: 1, label: "Full moon", linePosition: 1, labelPosition: 0.9, color: "#F0722A", thickness: 2 },
      { label: "24 Dec", value: 99.9 },
      { label: "25 Dec", value: 98.6 },
      { label: "26 Dec", value: 94.3 },
      { label: "27 Dec", value: 87.6 },
      { label: "28 Dec", value: 78.9 },
    ],
    trendLines: [
      { line: [{ startValue: 50, displayValue: "Half", color: "#1FBD87", thickness: 2, valueOnRight: 0 }] },
    ],
  },
}
```

These settings place the vertical line and its text:

| Setting | Value | Position |
| --- | --- | --- |
| `linePosition` | `0` | On the point before it in the list |
| `linePosition` | `0.5` | Halfway between the two points |
| `linePosition` | `1` | On the point after it |
| `labelPosition` | `0` to `1` | The text, from the top of the chart to the bottom |

To mark a range of values instead of one value, see [trend lines and zones](/docs/customization/trend-lines).

## Mark a forecast

To show which part of a line is a forecast, set `dashed: 1` on a point. The piece of line that leaves that point turns dashed. Start with the last real value, so that the dashes begin there.

```js
data: [
  { label: "2025", value: 62 },
  { label: "2026", value: 66, dashed: 1 },
  { label: "2027", value: 71, dashed: 1 },
  { label: "2028", value: 75 },
]
```

Here 2026 is the last real value, so it is the first entry with `dashed`. The last entry needs none, because no line leaves it. A `color` on a point works the same way and colors the piece of line that follows.

## Style a line or an area

With the Nova themes, a line chart hides its points until the pointer comes near. Set `anchorAlpha` to `100` to show them all the time. That helps on lines with fewer than about ten points.

```settings line
lineThickness
lineColor
lineDashed
drawAnchors
anchorAlpha
anchorRadius
connectNullData
```

An area chart has settings for its fill. `plotFillAlpha` takes a number from `0`, which is clear, to `100`, which is solid. A lighter fill lets the grid lines show through.

```settings area2d
plotFillAlpha
showPlotBorder
plotBorderColor
plotBorderThickness
drawFullAreaBorder
```

[Columns, lines and markers](/docs/customization/columns-lines-and-markers) shows the shapes a marker can take.

## Where the axis of a line chart starts

When all values are positive, the axis of a line or area chart starts at zero. That flattens a line whose values sit close together. Set `setAdaptiveYMin` to `1` to start the axis near the lowest value instead.

Try the setting on the area below, and then on the line.

```js example title="People aged 100 and over" height=360 try="Axis starts near the lowest value = setAdaptiveYMin: 0|1" try="Chart = type: area2d|line"
{
  type: "area2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "People aged 100 and over in Japan",
      setAdaptiveYMin: 0,
      paletteColors: "#1FBD87",
    },
    data: [
      { label: "2015", value: 61568 },
      { label: "2016", value: 65692 },
      { label: "2017", value: 67771 },
      { label: "2018", value: 69785 },
      { label: "2019", value: 71274 },
      { label: "2020", value: 80450 },
      { label: "2021", value: 86510 },
      { label: "2022", value: 90526 },
      { label: "2023", value: 92139 },
      { label: "2024", value: 95119 },
      { label: "2025", value: 99763 },
      { label: "2026", value: 107677 },
    ],
  },
}
```

Use `setAdaptiveYMin` for lines only. A line shows change, so its axis may start anywhere. The fill of an area stands for the whole amount, and here an axis that starts at 50,000 would hide about half of it. To set both ends of the axis yourself, see [axes](/docs/customization/axes).

## Draw thousands of points

A line chart can take far more points than the screen has pixels. The chart then leaves out points that would land on top of each other, but keeps the highest and the lowest ones. A line with 20,000 points is drawn with about 3,600 pieces, and a single spike stays visible.

- `plotBinSize` sets the smallest width for each point, in pixels. A higher number leaves out more points, and `0` draws every point.
- `labelBinSize` does the same for the labels.

```settings line
plotBinSize
labelBinSize
labelStep
```

If readers want to look into those points, use a [zoom line chart](/docs/charts/zoom-line) or [FusionStock](/docs/fusionstock/overview), which draw more detail as people zoom in. [Performance](/docs/advanced/performance) compares them.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | Move `data` into `dataSource`, beside `chart` and not inside it |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| Values, but no line | Every value stands between two gaps. Set `anchorAlpha` to `100` to show the points, or `connectNullData` to `1` to join them |
| A line that falls to zero in the middle | Missing values arrive as `0`. Leave `value` out instead |
| A line that goes back and forth in time | Sort the rows by date before you give them to the chart |
| A nearly flat line | Set `setAdaptiveYMin` to `1` |
| A trend line behind the area | Set `showOnTop: 1` on the trend line |
| Labels that run into each other | Show every second or third label with `labelStep` |

## Related

```tiles
- [Line chart demo](/demos/charts/line-chart) The same chart with its code in every framework.
- [Area chart demo](/demos/charts/area-chart) One amount over the years.
- [All line settings](/docs/api/settings/line) Every setting, by the part of the chart it changes.
- [Missing values](/docs/data/missing-values) What each chart does with an empty row.
```
