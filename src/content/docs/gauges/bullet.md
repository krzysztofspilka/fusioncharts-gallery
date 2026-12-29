---
title: Bullet graph
line: One value against its target
search: Bullet graphs: a value against its target
description: Compare one value with its target in a slim bar, lying or upright, on ranges that say how good the value is.
---

A bullet graph compares one value with one target. A bar shows the value and a line across the bar shows the target. Colored ranges behind them say how good the value is.

This page shows you how to build a bullet graph and send it new numbers from your code.

```js example title="Protected land and its goal" height=200 try="Square instead of a bar = plotAsDot: 0|1" try="Thickness = plotFillPercent: 30|55|80"
{
  type: "hbullet",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Protected land",
      subCaption: "Goal for 2030: 30%",
      lowerLimit: 0,
      upperLimit: 40,
      numberSuffix: "%",
      showValue: 1,
      plotFillColor: "#8A6EFF",
      plotFillPercent: 55,
      targetColor: "#C99A1E",
      targetThickness: 5,
      majorTMNumber: 5,
      minorTMNumber: 0,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 17, code: "#F0722A", alpha: 35 },
        { minValue: 17, maxValue: 30, code: "#12C0DE", alpha: 35 },
        { minValue: 30, maxValue: 40, code: "#1FBD87", alpha: 35 },
      ],
    },
    value: 18.7,
    target: 30,
  },
}
```
The bar ends at 18.7%, the share of land that is protected today. The line stands at 30%, the goal for 2030. The distance between them is the work that is left.

## When to use a bullet graph

Use a bullet graph when a value has a target and space is limited. It needs about 100 pixels of height without a title, so many of them fit on one dashboard.

| Your data | Use instead |
| --- | --- |
| A value without a target | A [linear gauge](/docs/gauges/linear) |
| Many values on one shared scale | [Columns](/docs/charts/column-and-bar) with a trend line at the target |
| Progress in percent, with several items in one figure | A [radial bar](/docs/gauges/radial-bar) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). Bullet graphs are in the module `fusioncharts/widgets`, which you load after the main one.

## Build a bullet graph

1. **Set the type.** Use `hbullet` for a bar from left to right.
2. **Set the scale.** `lowerLimit` and `upperLimit` in `chart` are its two ends.
3. **Add two or three ranges** to `colorRange`. Each range runs from `minValue` to `maxValue` and takes its color from `code`.
4. **Add `value` and `target`.** Both sit next to `chart`, not inside it.
5. **Show the number** with `showValue: 1`.

```js program title="A first bullet graph"
{
  type: "hbullet",
  height: 180,
  dataSource: {
    chart: {
      caption: "Protected land",
      subCaption: "Goal for 2030: 30%",
      lowerLimit: 0,
      upperLimit: 40,
      numberSuffix: "%",
      showValue: 1,
      theme: "nova-light",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 17, code: "#F0722A", alpha: 35 },
        { minValue: 17, maxValue: 30, code: "#12C0DE", alpha: 35 },
        { minValue: 30, maxValue: 40, code: "#1FBD87", alpha: 35 },
      ],
    },
    value: 18.7,
    target: 30,
  },
}
```

You see a solid bar that ends at 18.7 and a line at 30, on pale ranges. If the ranges appear without a bar, `value` is in the wrong place. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of a bullet graph

```js parts title="The parts of a bullet graph" height=200
{
  type: "hbullet",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Protected land",
      subCaption: "Goal for 2030: 30%",
      lowerLimit: 0,
      upperLimit: 40,
      numberSuffix: "%",
      showValue: 1,
      plotFillColor: "#8A6EFF",
      targetColor: "#C99A1E",
      targetThickness: 5,
      majorTMNumber: 5,
      minorTMNumber: 0,
      chartBottomMargin: 40,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 17, code: "#F0722A", alpha: 35 },
        { minValue: 17, maxValue: 30, code: "#12C0DE", alpha: 35 },
        { minValue: 30, maxValue: 40, code: "#1FBD87", alpha: 35 },
      ],
    },
    value: 18.7,
    target: 30,
  },
}
---
- 92,82 [Title](/docs/customization/titles) Stands to the left of the bar.
- 250,80 [Value bar](#the-look-of-the-bar-and-the-target) Ends at the value.
- 562,42 [Target](#the-look-of-the-bar-and-the-target) The number to reach.
- 640,105 [Range](#the-data-of-a-bullet-graph) Says how good the value is.
- 716,48 [Value](#the-look-of-the-bar-and-the-target) The exact number.
- 324,150 [Tick mark](#the-scale) A line with a number.
```

## Chart types

| Type | Draws |
| --- | --- |
| `hbullet` | A bar from left to right |
| `vbullet` | A bar from bottom to top |

## The data of a bullet graph

The value and the target sit next to `chart`, not inside it.

```js
{
  chart: { lowerLimit: 0, upperLimit: 40 },
  colorRange: { color: [{ minValue: 0, maxValue: 17, code: "#F0722A" }] },
  value: 18.7,
  target: 30,
}
```

| Field | Accepts | Effect |
| --- | --- | --- |
| `value` | A number | The length of the bar |
| `target` | A number | The place of the target line |
| `colorRange.color` | A list of ranges | The background, from the first range to the last |

The ranges are the background of the graph. Give them a low `alpha`, such as 35, so that the bar stands out. Start each range where the last one ends.

A value above `upperLimit` makes the scale longer. With a limit of 40 and a value of 55, the scale ends at 60.

## The look of the bar and the target

```settings hbullet
plotFillColor
plotFillPercent
plotAsDot
targetColor
targetThickness
targetFillPercent
showValue
```

`plotFillPercent` and `targetFillPercent` measure the bar and the line against the height of the ranges. Give `targetColor` a color that shows on every range.

The bar and the ranges can have borders. See `showPlotBorder` and `showColorRangeBorder` in the [bullet graph settings](/docs/api/settings/hbullet).

## The scale

```settings hbullet
lowerLimit
upperLimit
majorTMNumber
minorTMNumber
tickValueStep
ticksBelowGraph
```

`majorTMNumber` counts both ends of the scale. For a number at every 10 on a scale from 0 to 40, set it to 5. The graph moves to the nearest count that gives round steps, unless `adjustTM` is `0`.

## Change the value and the target from code

Call `feedData` with both numbers in one text. Press the buttons to compare the ocean with its goal of 2020 and its goal of 2030.

```js example title="Protected ocean, upright" height=440 try="Target line = targetThickness: 2|5|10" try="Length of the target line = targetFillPercent: 40|60|90"
{
  type: "vbullet",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Ocean protected worldwide",
      lowerLimit: 0,
      upperLimit: 40,
      numberSuffix: "%",
      showValue: 1,
      plotFillColor: "#3E92F0",
      plotFillPercent: 45,
      targetColor: "#F0507A",
      targetThickness: 5,
      targetFillPercent: 60,
      majorTMNumber: 5,
      minorTMNumber: 0,
      refreshInterval: 1,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 10, code: "#F0722A", alpha: 35 },
        { minValue: 10, maxValue: 30, code: "#12C0DE", alpha: 35 },
        { minValue: 30, maxValue: 40, code: "#1FBD87", alpha: 35 },
      ],
    },
    value: 10,
    target: 30,
  },
  actions: {
    "Goal of 2020": (chart) => chart.feedData("value=10&target=10"),
    "Goal of 2030": (chart) => chart.feedData("value=10&target=30"),
  },
}
```
The graph applies new numbers every two seconds. If several arrive in that time, only the last one counts. `refreshInterval: 1` shortens the time to one second.

`chart.getData()` returns the current value. To fetch numbers from a server, see [live data](/docs/interactivity/live-data).

## Show several goals below each other

1. Draw one `hbullet` for each number, all with the same height.
2. Give all of them the same `lowerLimit` and `upperLimit`, or say in the text that the scales differ.
3. Leave out `caption`, and write the names next to the graphs in your page.

Step 3 keeps the bars in line. The title of a bullet graph stands to the left of the bar and pushes it to the right, so titles of different lengths give bars with different starts.

## Text of the tooltip

Set `plotToolText` to write your own text. These placeholders are filled in:

| Placeholder | Prints |
| --- | --- |
| `$dataValue` | The value |
| `$targetDataValue` | The target |

```js
plotToolText: "<b>$dataValue</b> of $targetDataValue",
```

## Common problems

| What you see | What to do |
| --- | --- |
| Ranges without a bar or a target | `value` and `target` are inside `chart`. Move them next to it |
| A bar that is hard to see | The ranges are too strong. Set their `alpha` to about 35 |
| Bars that don't start in one line | Their titles have different lengths. Leave out `caption` |
| The scale ends later than `upperLimit` | The value is above the limit. Raise `upperLimit` |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [Bullet graph demo](/demos/charts/bullet-graph) The graph with its code in every framework.
- [Vertical bullet demo](/demos/charts/vertical-bullet) The same, upright.
- [Bullet graph settings](/docs/api/settings/hbullet) Every setting, by the part of the graph it changes.
- [Dashboards](/docs/dashboards/overview) Many charts on one page.
```
