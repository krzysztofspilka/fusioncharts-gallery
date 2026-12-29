---
title: Scatter and bubble charts
line: Show how two numbers relate
search: Scatter and bubble charts in JavaScript
description: Show how two numbers relate with a dot for each item, and add a third number as the size of a bubble.
---

A scatter chart shows how two numbers relate. Each item is one dot. One number sets how far to the right the dot is, and the other sets how high. A bubble chart adds a third number as the size of the dot.

This page shows you how to build both charts and how to make a pattern visible, for example with a trend line.

```js example title="Penguins" height=440 try="Trend through each group = showRegressionLine: 0|1" try="Dot size = anchorRadius: 3|5|8"
{
  type: "scatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Penguins with longer flippers weigh more",
      xAxisName: "Flipper length",
      yAxisName: "Weight",
      xNumberSuffix: " mm",
      yNumberSuffix: " g",
      formatNumberScale: 0,
      yAxisMinValue: 2500,
      showRegressionLine: 0,
      anchorRadius: 5,
    },
    dataset: [
      {
        seriesName: "Adélie",
        data: [
          { x: 181, y: 3750 }, { x: 186, y: 3800 }, { x: 195, y: 3250 }, { x: 193, y: 3450 }, { x: 190, y: 3650 },
          { x: 181, y: 3625 }, { x: 195, y: 4675 }, { x: 193, y: 3475 }, { x: 190, y: 4250 }, { x: 186, y: 3300 },
          { x: 180, y: 3700 }, { x: 182, y: 3200 }, { x: 191, y: 3800 }, { x: 198, y: 4400 }, { x: 185, y: 3700 },
        ],
      },
      {
        seriesName: "Chinstrap",
        data: [
          { x: 192, y: 3500 }, { x: 196, y: 3900 }, { x: 193, y: 3650 }, { x: 188, y: 3525 }, { x: 197, y: 3725 },
          { x: 198, y: 3950 }, { x: 178, y: 3250 }, { x: 197, y: 3750 }, { x: 195, y: 4150 }, { x: 198, y: 3700 },
          { x: 193, y: 3800 }, { x: 194, y: 3775 }, { x: 185, y: 3700 }, { x: 201, y: 4050 }, { x: 190, y: 3575 },
        ],
      },
      {
        seriesName: "Gentoo",
        data: [
          { x: 211, y: 4500 }, { x: 230, y: 5700 }, { x: 210, y: 4450 }, { x: 218, y: 5700 }, { x: 215, y: 5400 },
          { x: 210, y: 4550 }, { x: 211, y: 4800 }, { x: 219, y: 5200 }, { x: 209, y: 4400 }, { x: 215, y: 5150 },
          { x: 214, y: 4650 }, { x: 216, y: 5550 }, { x: 214, y: 4650 }, { x: 213, y: 5850 }, { x: 210, y: 4200 },
        ],
      },
    ],
  },
}
```

Every dot is one penguin. Turn on the trend to draw a line through each of the three species. All three lines point up, so a longer flipper goes with a heavier bird within every species.

## When to use a scatter or a bubble chart

Use a scatter chart when each item has two numbers and you want to know whether they rise or fall together. It works with ten items and with a few hundred.

Use a bubble chart when a third number matters and you have fewer than about twenty items. More bubbles cover each other.

| Your data | Use instead |
| --- | --- |
| Thousands of points | A [zoom scatter](/docs/charts/zoom-scatter) |
| Points that readers should select | A [select scatter](/docs/charts/select-scatter) |
| One number that changes over time | A [line chart](/docs/charts/line-and-area) |
| One number for each name | A [bar chart](/docs/charts/column-and-bar) |
| Measurements with a margin of error | An [error chart](/docs/charts/error-bars) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). Both charts are in the module `fusioncharts/charts`, which you load after the main one.

## Build a scatter chart

1. **Set the type.** Use `scatter` for dots, or `bubble` for bubbles.
2. **Add the points.** Put one series into `dataset`. Give each point in its `data` an `x` and a `y`. A bubble also needs a `z`.
3. **Name both axes** with `xAxisName` and `yAxisName`. The dots have no labels, so readers need these names.
4. **Set the units.** `xNumberSuffix` and `yNumberSuffix` go after the numbers. `xNumberPrefix` and `yNumberPrefix` go before them.
5. **Split the points into groups**, if they have any. Add one series for each group, with a `seriesName`.

```js program title="A first scatter chart"
{
  type: "scatter",
  dataSource: {
    chart: {
      caption: "Larger lakes aren't always deeper",
      xAxisName: "Surface",
      yAxisName: "Deepest point",
      xNumberSuffix: " km²",
      yNumberSuffix: " m",
      theme: "nova-light",
    },
    dataset: [
      {
        seriesName: "Great Lakes",
        data: [
          { x: 82100, y: 406 },
          { x: 57800, y: 282 },
          { x: 25700, y: 64 },
          { x: 18960, y: 244 },
        ],
      },
    ],
  },
}
```

You see one dot for each point, with numbers on both axes. If the chart is empty, check that the points are in `dataset`, not in a `data` list of their own.

## The parts of a scatter chart

```js parts title="The parts of a scatter chart" height=460
{
  type: "scatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Penguins with longer flippers weigh more",
      xAxisName: "Flipper length",
      yAxisName: "Weight",
      xNumberSuffix: " mm",
      yNumberSuffix: " g",
      formatNumberScale: 0,
      yAxisMinValue: 3000,
      yAxisMaxValue: 6000,
      drawQuadrant: 1,
      quadrantXVal: 205,
      quadrantYVal: 4300,
      quadrantLabelTL: "Short and heavy",
      quadrantLabelBR: "Long and light",
      anchorRadius: 6,
    },
    dataset: [
      { seriesName: "Adélie", data: [{ x: 181, y: 3750 }, { x: 186, y: 3800 }, { x: 195, y: 3250 }, { x: 193, y: 3450 }, { x: 190, y: 3650 }, { x: 182, y: 3200 }] },
      { seriesName: "Gentoo", showRegressionLine: 1, data: [{ x: 211, y: 4500 }, { x: 230, y: 5700, displayValue: "The largest", showValue: 1 }, { x: 210, y: 4450 }, { x: 218, y: 5700 }, { x: 215, y: 5400 }, { x: 219, y: 5200 }] },
    ],
  },
}
---
- 34,120 [Y-axis](/docs/customization/axes) The number that sets how high a dot sits.
- 498,366 [X-axis](#the-x-axis) The number that sets how far to the right it sits.
- 197,247 [Dot](#the-data-of-a-scatter-chart) One item, where its two numbers meet.
- 646,102 [Value](/docs/customization/values) The text next to a dot. Here one dot has a text of its own.
- 520,128 [Regression line](#add-a-trend-line) The straight line that fits a series best.
- 300,193 [Quadrant line](#split-the-chart-into-quadrants) One of two lines that cut the chart into four.
- 219,73 [Quadrant label](#split-the-chart-into-quadrants) What a corner of the chart stands for.
- 516,404 [Legend](/docs/customization/legend) The series. A click hides or shows one.
```

## Chart types

| Type | Draws |
| --- | --- |
| `scatter` | A dot for each pair of numbers |
| `bubble` | A bubble whose size is a third number |

## The data of a scatter chart

Points are in `dataset`, grouped into series. Each point has an `x` and a `y`, and a bubble also has a `z`.

```js
dataset: [
  { seriesName: "Lakes", data: [{ x: 82100, y: 406, z: 12100, name: "Superior" }] },
]
```

Compared with a [multi-series chart](/docs/charts/multi-series):

- Scatter charts need no `categories`, so each series can have its own number of points.
- The order of the points doesn't matter, unless you [join them with a line](#join-the-dots).

These settings belong to one point:

```settings scatter data
x
y
displayValue
toolText
link
anchorBgColor
```

## The size of bubbles

The area of a bubble stands for its `z`. A lake with four times the water gets four times the area, which is twice the width.

The chart picks the size of the largest bubble and scales the others to it. Two settings change that:

- `bubbleScale` makes all bubbles larger or smaller by the same factor.
- `minBubbleRadius` sets the smallest radius in pixels, so that small values stay visible.

```js example title="The Great Lakes" height=420 try="Bubble size = bubbleScale: 0.5|1|1.5" try="Names = showValues: 0|1"
{
  type: "bubble",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The Great Lakes",
      subCaption: "Bubble size shows the volume of water",
      xAxisName: "Surface",
      yAxisName: "Deepest point",
      xNumberSuffix: " km²",
      yNumberSuffix: " m",
      yAxisMaxValue: 500,
      bubbleScale: 1,
      minBubbleRadius: 6,
      showValues: 1,
      showLegend: 0,
      plotToolText: "<b>Lake $name</b>{br}Water: $zValue km³",
    },
    dataset: [
      {
        data: [
          { name: "Superior", x: 82100, y: 406, z: 12100, color: "#3E92F0" },
          { name: "Michigan", x: 57800, y: 282, z: 4920, color: "#1FBD87" },
          { name: "Huron", x: 59600, y: 229, z: 3540, color: "#F0722A" },
          { name: "Erie", x: 25700, y: 64, z: 484, color: "#F0507A" },
          { name: "Ontario", x: 18960, y: 244, z: 1640, color: "#8A6EFF" },
        ],
      },
    ],
  },
}
```

Lake Superior leads on all three numbers. Lake Ontario has the smallest surface but holds over three times as much water as Lake Erie, because it is far deeper.

With `showValues: 1`, a bubble shows its `name`. On a scatter chart, the text beside a dot comes from `displayValue`.

```settings bubble
bubbleScale
minBubbleRadius
showValues
showPlotBorder
plotFillAlpha
```

If bubbles overlap, lower `plotFillAlpha` to see through them. Readers compare areas less exactly than lengths. Put the two most important numbers on the axes and the third one in the size.

## Show a trend or a limit

Three tools make a pattern in the dots visible. The sections below show one each.

### Add a trend line

`showRegressionLine: 1` draws the straight line that fits the dots best, also called the linear regression. Set it in `chart` for a line through every series, or on one entry of `dataset` for that series alone. The line runs from the first dot to the last.

By default the line predicts `y` from `x`. To predict `x` from `y`, set `showYOnX: 0`. The more the dots are scattered, the more the two lines differ.

```settings scatter
showRegressionLine
showYOnX
regressionLineColor
regressionLineThickness
regressionLineAlpha
```

A trend doesn't prove a cause. Two numbers that rise together may both depend on a third one.

### Split the chart into quadrants

`drawQuadrant: 1` splits the chart into four parts with two lines. The lines cross in the middle, or at the point in `quadrantXVal` and `quadrantYVal`. Use an average or a goal for that point.

`quadrantLabelTL` names the corner at the top left, and `quadrantLabelBR` the one at the bottom right. The other two corners have settings of the same kind.

```js example title="Vitamin C and fiber in fruit" height=420 try="Quadrants = drawQuadrant: 0|1" try="Names = showValues: 0|1"
{
  type: "scatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Vitamin C and fiber in 100 g of fruit",
      xAxisName: "Fiber",
      yAxisName: "Vitamin C",
      xNumberSuffix: " g",
      yNumberSuffix: " mg",
      xAxisMinValue: 0,
      xAxisMaxValue: 8,
      yAxisMaxValue: 250,
      showValues: 1,
      showLegend: 0,
      drawQuadrant: 1,
      quadrantXVal: 2.7,
      quadrantYVal: 37,
      quadrantLabelTL: "More vitamin C",
      quadrantLabelTR: "More of both",
    },
    dataset: [
      {
        anchorBgColor: "#F0722A",
        data: [
          { x: 5.4, y: 228, displayValue: "Guava" },
          { x: 3, y: 92.7, displayValue: "Kiwifruit" },
          { x: 1.7, y: 60.9, displayValue: "Papaya" },
          { x: 6.5, y: 26.2, displayValue: "Raspberries" },
          { x: 3.1, y: 4.3, displayValue: "Pear" },
          { x: 0.9, y: 3.2, displayValue: "Grapes" },
        ],
      },
    ],
  },
}
```

The lines cross at 2.7 g of fiber and 37 mg of vitamin C. Guava and kiwifruit are above both numbers, in the corner "More of both".

```settings scatter
drawQuadrant
quadrantXVal
quadrantYVal
quadrantLabelTL
quadrantLabelTR
quadrantLabelBL
quadrantLabelBR
quadrantLineColor
quadrantLineDashed
quadrantLabelFontColor
```

### Join the dots

`drawLine: 1` on a series joins its points in the order of the data. Use it when the points follow each other, such as one point for each year.

```js example title="A path through the years" height=420 try="Line = dataSource.dataset.0.drawLine: 0|1" try="Years = showValues: 0|1"
{
  type: "scatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Longer lives and fewer births worldwide",
      xAxisName: "Life expectancy at birth",
      yAxisName: "Births per woman",
      xNumberSuffix: " years",
      xAxisMinValue: 55,
      xAxisMaxValue: 75,
      yAxisMinValue: 2,
      yAxisMaxValue: 5,
      showValues: 1,
      showLegend: 0,
      anchorRadius: 6,
    },
    dataset: [
      {
        drawLine: 1,
        lineColor: "#B9B4CC",
        data: [
          { x: 56.3, y: 4.83, displayValue: "1970", anchorBgColor: "#8A6EFF" },
          { x: 60.5, y: 3.74, displayValue: "1980", anchorBgColor: "#3E92F0" },
          { x: 64, y: 3.31, displayValue: "1990", anchorBgColor: "#12C0DE" },
          { x: 66.4, y: 2.75, displayValue: "2000", anchorBgColor: "#1FBD87" },
          { x: 70.1, y: 2.6, displayValue: "2010", anchorBgColor: "#C99A1E" },
          { x: 71.9, y: 2.32, displayValue: "2020", anchorBgColor: "#F0722A" },
          { x: 73.2, y: 2.25, displayValue: "2023", anchorBgColor: "#F0507A" },
        ],
      },
    ],
  },
}
```

The path runs from 1970 to 2023. Without the line, the order of the seven dots is lost.

Set `drawLine` on an entry of `dataset`. In `chart` it has no effect.

## The x-axis

The x-axis of a scatter chart picks round limits and prints numbers at even steps, like the y-axis. `xAxisMinValue` and `xAxisMaxValue` set the limits yourself.

### Words in place of numbers

To write words at certain places of the x-axis, add `categories`. Each entry has an `x` and a `label`. `showVerticalLine: 1` also draws a line there.

```js
categories: [
  { category: [{ x: 180, label: "Short" }, { x: 210, label: "Long", showVerticalLine: 1 }] },
]
```

`xAxisLabelMode` sets what the axis shows:

| `xAxisLabelMode` | The axis shows |
| --- | --- |
| `auto` | Numbers, even if there are `categories` |
| `categories` | Only your words. This is the default once there are `categories` |
| `mixed` | Both. Where a word and a number meet, the axis shows the word |

### Vertical lines and bands

`numVDivLines` sets the number of vertical grid lines. Each line has a number, and `xAxisValuesStep: 2` prints only every second one.

`vTrendlines` marks values on the x-axis. An entry with only a `startValue` is a line. An entry with an `endValue` and `isTrendZone: 1` is a shaded band.

```js
vTrendlines: [
  {
    line: [
      { startValue: 170, endValue: 190, isTrendZone: 1, displayValue: "Small", color: "#8A6EFF", alpha: 15 },
      { startValue: 210, displayValue: "Limit", color: "#F0507A" },
    ],
  },
]
```

For bands across the y-axis, use `trendlines`. See [trend lines and zones](/docs/customization/trend-lines).

```settings scatter
xAxisMinValue
xAxisMaxValue
xAxisLabelMode
numVDivLines
showXAxisValues
xAxisValuesStep
showAlternateVGridColor
```

## The size and shape of dots

| Setting | Effect |
| --- | --- |
| `anchorRadius` | The size of every dot, in pixels |
| `anchorAlpha` | The opacity of the dots, from 0 to 100 |
| `anchorSides` | The shape: 3 is a triangle and 4 a diamond |

Give each series its own shape for readers who can't tell the colors apart. Set `anchorSides` on each entry of `dataset`:

```js
dataset: [
  { seriesName: "Adélie", anchorSides: 3, data: [/* … */] },
  { seriesName: "Gentoo", anchorSides: 4, data: [/* … */] },
]
```

## Text of the tooltip

Scatter and bubble charts have their own [placeholders](/docs/customization/tooltips). `$label` and `$value` have no meaning on them.

| Placeholder | Prints |
| --- | --- |
| `$xDataValue`, `$yDataValue` | The two numbers, formatted like their axes |
| `$xValue`, `$yValue` | The same numbers as you sent them |
| `$zValue` | The size of a bubble, as you sent it |
| `$name` | The `name` of a bubble |
| `$seriesName` | The name of the series |

> [!NOTE]
> `$zDataValue` takes the unit of the y-axis. If the third number has another unit, write that unit after `$zValue`, as the example with the lakes does.

## React to a click

The event `dataPlotClick` runs when a reader clicks a dot. It passes both numbers as `x` and `y`. `datasetName` and `dataIndex` name the series and the place of the point in it.

```js
events: {
  dataPlotClick(event, args) {
    console.log(args.datasetName, args.x, args.y);
  },
}
```

## Common problems

| What you see | What to do |
| --- | --- |
| Dots on top of dots | Lower `anchorAlpha` or `anchorRadius`, or use a [heat map](/docs/charts/heat-map) |
| All the dots in one corner | One point is far away from the rest. Check it, or set the limits of the axes |
| 3.75K where you want 3,750 | Set `formatNumberScale: 0` |
| No names next to the dots | Set `showValues: 1`, and give each point a `displayValue` |
| One large bubble and many tiny ones | Set `minBubbleRadius`, or use the logarithm of the third number |
| A line that jumps back and forth | `drawLine` follows the order of the data. Sort the points first |

## Related

```tiles
- [Scatter demo](/demos/charts/scatter-plot) 342 penguins, with the code in every framework.
- [Bubble demo](/demos/charts/bubble-chart) Three numbers in one chart.
- [All scatter settings](/docs/api/settings/scatter) Every setting, by the part of the chart it changes.
- [All bubble settings](/docs/api/settings/bubble) The same list for bubbles.
```
