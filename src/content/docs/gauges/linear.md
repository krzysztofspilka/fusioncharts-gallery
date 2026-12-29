---
title: Linear gauge
line: A value on a straight scale
search: Linear gauge with ranges and pointers
description: Show a value on a straight scale with colored ranges and one or more pointers that you can move from code.
---

A linear gauge shows one value on a straight scale. A pointer stands above a bar of colored ranges, and each range can carry a name.

This page shows you how to build a linear gauge and move its pointer from your code.

```js example title="The longest flight without a stop" height=220 try="Names on the ranges = showGaugeLabels: 0|1" try="Round ends = gaugeRoundRadius: 0|8"
{
  type: "hlineargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The longest flight of a bird",
      lowerLimit: 0,
      upperLimit: 15000,
      numberSuffix: " km",
      formatNumberScale: 0,
      showValue: 1,
      showGaugeLabels: 0,
      gaugeRoundRadius: 8,
      majorTMNumber: 4,
      minorTMNumber: 0,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 11680, code: "#F0507A", label: "Record of 2007" },
        { minValue: 11680, maxValue: 13560, code: "#8A6EFF", label: "2022" },
        { minValue: 13560, maxValue: 15000, code: "#B9B4CC", label: "Not yet" },
      ],
    },
    pointers: { pointer: [{ value: 13560 }] },
  },
}
```

The pointer stands on 13,560 kilometers, the flight of a young godwit from Alaska to Tasmania in 2022. The range to its left ends at the record of 2007. Turn on the names of the ranges to see what each color means.

## When to use a linear gauge

Use a linear gauge for one value on a scale with named ranges. It needs about 200 pixels of height, so several of them fit below each other.

| Your data | Use instead |
| --- | --- |
| A value with a target | A [bullet graph](/docs/gauges/bullet) |
| Several values with the same unit | [Bars](/docs/charts/column-and-bar) |
| A value that people read from a distance | An [angular gauge](/docs/gauges/angular) |
| A temperature | A [thermometer](/docs/gauges/thermometer) |
| An upright scale with ranges | A vertical [LED gauge](/docs/gauges/led) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The linear gauge is in the module `fusioncharts/widgets`, which you load after the main one.

## Build a linear gauge

1. **Set the type** to `hlineargauge` and the height to about 200 pixels.
2. **Set the scale.** `lowerLimit` and `upperLimit` in `chart` are its two ends.
3. **Add the ranges** to `colorRange`. Each range runs from `minValue` to `maxValue`. It takes its color from `code` and its name from `label`.
4. **Add the pointer.** Put one entry with a `value` into `pointers`.
5. **Show the number** with `showValue: 1`.

```js program title="A first linear gauge"
{
  type: "hlineargauge",
  height: 200,
  dataSource: {
    chart: {
      caption: "Minutes since Old Faithful last erupted",
      lowerLimit: 0,
      upperLimit: 140,
      showValue: 1,
      theme: "nova-light",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 50, code: "#3E92F0", label: "Too soon" },
        { minValue: 50, maxValue: 84, code: "#C99A1E", label: "Possible" },
        { minValue: 84, maxValue: 104, code: "#1FBD87", label: "Likely" },
        { minValue: 104, maxValue: 140, code: "#F0722A", label: "Any minute" },
      ],
    },
    pointers: { pointer: [{ value: 62 }] },
  },
}
```

You see a bar in four colors with a name on each, and a small triangle above it at 62. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of a linear gauge

```js parts title="The parts of a linear gauge" height=230
{
  type: "hlineargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Minutes since Old Faithful last erupted",
      lowerLimit: 0,
      upperLimit: 140,
      showValue: 1,
      showGaugeLabels: 1,
      majorTMNumber: 8,
      minorTMNumber: 3,
      chartBottomMargin: 30,
      chartLeftMargin: 40,
      chartRightMargin: 40,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 50, code: "#3E92F0", label: "Too soon" },
        { minValue: 50, maxValue: 84, code: "#C99A1E", label: "Possible" },
        { minValue: 84, maxValue: 104, code: "#1FBD87", label: "Likely" },
        { minValue: 104, maxValue: 140, code: "#F0722A", label: "Any minute" },
      ],
    },
    pointers: { pointer: [{ value: 62 }] },
    trendPoints: { point: [{ startValue: 94, displayValue: "Average", color: "#8A6EFF", thickness: 3 }] },
  },
}
---
- 100,120 [Color range](#the-data-of-a-linear-gauge) A stretch of the scale with a meaning.
- 206,128 [Range name](#name-the-ranges) Printed on the range.
- 318,88 [Pointer](#the-pointer) Points at the value.
- 366,65 [Value](#the-pointer) The exact number.
- 536,71 [Trend point](#mark-a-fixed-value) A fixed value to compare with.
- 694,190 [Tick mark](#limits-and-tick-marks) A short line with a number at the large ones.
```

## Chart types

| Type | Draws |
| --- | --- |
| `hlineargauge` | A horizontal scale with one or more pointers |

FusionCharts has no upright linear gauge.

## The data of a linear gauge

The scale has colored ranges, and each value is one entry in `pointers`.

```js
chart: { lowerLimit: 0, upperLimit: 15000 },
colorRange: { color: [{ minValue: 0, maxValue: 11680, code: "#F0507A", label: "Record of 2007" }] },
pointers: { pointer: [{ value: 13560 }] },
```

These are the settings of one range:

```settings hlineargauge colorRange.color
minValue
maxValue
code
label
```

Start each range where the last one ends. A gap gets the color of the range after it.

## Name the ranges

The gauge prints the `label` of a range on it. A name helps readers who don't know the scale, and those who can't tell the colors apart.

Keep a name short, because it has to fit the width of its range. For a narrow range, leave `label` out. `showGaugeLabels: 0` hides all the names.

## The pointer

The pointer is a small triangle above the bar, with its number above it. `pointerSides` sets its shape: `3` is a triangle and `4` a diamond.

```settings hlineargauge
pointerOnTop
valueAbovePointer
pointerRadius
pointerSides
pointerBgColor
valuePadding
```

- `pointerOnTop: 0` puts the pointer below the bar. Set `ticksBelowGauge: 0` with it, or the pointer covers the numbers of the scale.
- To change one of several pointers, write `color` or `sides` into its entry in `pointers`.
- `link` on a pointer opens a page when a reader clicks it.

## Limits and tick marks

The scale of a linear gauge prints a number at every large tick mark.

```settings hlineargauge
lowerLimit
upperLimit
majorTMNumber
minorTMNumber
adjustTM
tickValueStep
ticksBelowGauge
placeTicksInside
placeValuesInside
reverseScale
```

- `majorTMNumber` is how many numbers the scale shows, both ends included. The gauge moves to the nearest count that gives round steps, unless `adjustTM` is `0`.
- `placeValuesInside: 1` prints the numbers on the bar. They are harder to read on strong colors.
- `reverseScale: 1` runs the scale from right to left, for example for a countdown.

## Move the pointer from code

Call `feedData` with the new value as text. Press the buttons to move the pointer.

```js example title="Waiting for a geyser" height=240 try="Drag the pointer = editMode: 0|1" try="Range names = showGaugeLabels: 0|1"
{
  type: "hlineargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Minutes since Old Faithful last erupted",
      lowerLimit: 0,
      upperLimit: 140,
      showValue: 1,
      showGaugeLabels: 1,
      editMode: 0,
      majorTMNumber: 8,
      minorTMNumber: 0,
      refreshInterval: 1,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 50, code: "#3E92F0", label: "Too soon" },
        { minValue: 50, maxValue: 84, code: "#C99A1E", label: "Possible" },
        { minValue: 84, maxValue: 104, code: "#1FBD87", label: "Likely" },
        { minValue: 104, maxValue: 140, code: "#F0722A", label: "Any minute" },
      ],
    },
    pointers: { pointer: [{ id: "now", value: 62 }] },
  },
  actions: {
    "After 20 minutes": (chart) => chart.feedData("value=20"),
    "After 94 minutes": (chart) => chart.feedData("value=94"),
    "After 127 minutes": (chart) => chart.feedData("value=127"),
  },
}
```

The gauge applies new values every two seconds. If several arrive in that time, only the last one counts. `refreshInterval: 1` shortens the time to one second.

With several pointers, send one value for each in their order, or name one by its `id`:

```js
chart.feedData("value=20|90"); // two pointers, in their order
chart.feedData("now=20"); // the pointer with the id "now"
```

`chart.getData(1)` returns the value of the first pointer. For values from a server, see [live data](/docs/interactivity/live-data).

### Let readers drag the pointer

Set `editMode: 1` to let readers drag the pointer. The [event](/docs/interactivity/events) `realTimeUpdateComplete` gives you the new value.

## Mark a fixed value

A trend point marks a fixed value on the scale, such as an average. Add it to `trendPoints`, which sits next to `pointers`. With a `startValue` alone it is a line. With an `endValue` it is a zone.

```js example title="A usual range on the scale" height=220 try="Until = dataSource.trendPoints.point.0.endValue: 94|104|124" try="Reverse the scale = reverseScale: 0|1"
{
  type: "hlineargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Minutes since Old Faithful last erupted",
      lowerLimit: 0,
      upperLimit: 140,
      showValue: 1,
      showGaugeLabels: 0,
      majorTMNumber: 8,
      minorTMNumber: 0,
      chartBottomMargin: 30,
      reverseScale: 0,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 50, code: "#3E92F0", label: "Too soon" },
        { minValue: 50, maxValue: 140, code: "#12C0DE", label: "Possible" },
      ],
    },
    pointers: { pointer: [{ value: 62 }] },
    trendPoints: {
      point: [
        { startValue: 84, endValue: 104, displayValue: "Most likely", color: "#8A6EFF", alpha: 60 },
      ],
    },
  },
}
```

In the purple zone, the next eruption is most likely. The pointer at 62 minutes is still before it. The zone lies on top of the colors, so give it an `alpha` below 100.

For a line, `dashed: 1` makes it broken. `useMarker: 1` adds a small triangle at its end, with its own tooltip in `markerToolText`.

## Text of the tooltip

Set `toolText` on a pointer to write its own text. A linear gauge fills in `$dataValue`, the number with its unit, and `$value`, the plain number. See [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| A bar that is too thick | The bar grows with the chart. Set a height between 150 and 250 pixels |
| Two pointers that look alike | Set `color` or `sides` on each |
| A range that is wider than you planned | There is a gap before it. Start each range where the last one ends |
| Another number of tick marks than you set | Set `adjustTM: 0` |
| The pointer covers the numbers of the scale | Set `ticksBelowGauge: 0` together with `pointerOnTop: 0` |
| Numbers of the scale on top of the trial mark | Set `chartBottomMargin: 30`. With a license the mark is gone |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [Linear gauge demo](/demos/charts/linear-gauge) The gauge with its code in every framework.
- [Live gauge demo](/demos/charts/realtime-linear-gauge) A pointer that moves every second.
- [Linear gauge settings](/docs/api/settings/hlineargauge) Every setting, by the part of the gauge it changes.
- [Bullet graph](/docs/gauges/bullet) A value, its target and its ranges.
```
