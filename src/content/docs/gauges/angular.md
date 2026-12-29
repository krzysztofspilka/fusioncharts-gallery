---
title: Angular gauge
line: One value on a dial
search: Angular gauge: a value on a dial, in code
description: Show one value on a dial with a needle and colored ranges, like a speedometer, and move the needle from your own code.
---

An angular gauge shows one value on a dial, like the speedometer of a car. A needle points at the value. The colored ranges behind the needle say what the value means, such as good or too high.

This page shows you how to build an angular gauge and move its needle from your code.

```js example title="The fastest object ever built" height=360 try="Hole in the middle = gaugeInnerRadius: 30%|62%|85%" try="Value = showValue: 0|1"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The fastest object ever built",
      subCaption: "Kilometers a second. Blue ends at the record of 1976",
      lowerLimit: 0,
      upperLimit: 200,
      showValue: 1,
      valueBelowPivot: 1,
      gaugeInnerRadius: "62%",
      majorTMNumber: 5,
      minorTMNumber: 0,
      pivotRadius: 8,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 68.6, code: "#3E92F0" },
        { minValue: 68.6, maxValue: 192.2, code: "#F0722A" },
        { minValue: 192.2, maxValue: 200, code: "#B9B4CC" },
      ],
    },
    dials: { dial: [{ value: 192.2 }] },
  },
}
```

The needle stands on 192.2 kilometers a second, the speed of the Parker Solar Probe on its closest pass by the Sun. The blue range ends at the record of 1976, so you see both the new record and its distance from the old one.

## When to use an angular gauge

Use an angular gauge for one value on a scale that people know, when the range matters more than the exact number. It is easy to read from a distance, for example on a screen in a control room.

| Your data | Use instead |
| --- | --- |
| One value in little space | A [linear gauge](/docs/gauges/linear) |
| One value with a target | A [bullet graph](/docs/gauges/bullet) |
| Several percentages | A [radial bar](/docs/gauges/radial-bar) |
| A value over time | A [line chart](/docs/charts/line-and-area) |
| Many values to compare | A [bar chart](/docs/charts/column-and-bar) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The angular gauge is in the module `fusioncharts/widgets`, which you load after the main one.

## Build an angular gauge

1. **Set the type** to `angulargauge`.
2. **Set the scale.** `lowerLimit` and `upperLimit` in `chart` are the two ends of the arc.
3. **Add the ranges** to `colorRange`. Each range runs from `minValue` to `maxValue` and takes its color from `code`.
4. **Add the needle.** Put one entry with a `value` into `dials`.
5. **Show the number** with `showValue: 1`. Add `valueBelowPivot: 1` to move it out of the way of the needle.

```js program title="A first angular gauge"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      caption: "Usain Bolt's top speed in 2009",
      subCaption: "Kilometers an hour",
      lowerLimit: 0,
      upperLimit: 50,
      showValue: 1,
      valueBelowPivot: 1,
      theme: "nova-light",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 25, code: "#3E92F0" },
        { minValue: 25, maxValue: 40, code: "#1FBD87" },
        { minValue: 40, maxValue: 50, code: "#8A6EFF" },
      ],
    },
    dials: { dial: [{ value: 44.4 }] },
  },
}
```

You see a half circle in three colors, with a needle in the last one and the number 44.4 below it. If you see a needle without an arc, `colorRange` is missing. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of an angular gauge

```js parts title="The parts of an angular gauge" height=400
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Usain Bolt's top speed in 2009",
      subCaption: "Kilometers an hour",
      lowerLimit: 0,
      upperLimit: 50,
      showValue: 1,
      valueBelowPivot: 1,
      majorTMNumber: 6,
      minorTMNumber: 4,
      majorTMHeight: 10,
      minorTMHeight: 5,
      pivotRadius: 9,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 25, code: "#3E92F0" },
        { minValue: 25, maxValue: 40, code: "#1FBD87" },
        { minValue: 40, maxValue: 50, code: "#8A6EFF" },
      ],
    },
    dials: { dial: [{ value: 44.4 }] },
    trendPoints: { point: [{ startValue: 37.6, displayValue: "Average", color: "#F0507A", thickness: 3 }] },
  },
}
---
- 217,239 [Color range](#the-data-of-an-angular-gauge) A stretch of the scale with a meaning.
- 470,304 [Needle](#use-several-needles) Points at the value. There can be more than one.
- 350,333 [Pivot](#style-the-needle) The point the needle turns around.
- 410,357 [Value](#style-the-needle) The exact number.
- 118,335 [Limit](#limits-and-tick-marks) Where the scale starts, and where it ends.
- 155,195 [Tick mark](#limits-and-tick-marks) A short line with a number at the large ones.
- 614,164 [Trend point](#mark-a-value) A fixed value to compare with.
```

## Chart types

| Type | Draws |
| --- | --- |
| `angulargauge` | A dial with one or more needles |

## The data of an angular gauge

An angular gauge has no `data` list. It has a scale with colored ranges, and one entry in `dials` for each needle.

```js
chart: { lowerLimit: 0, upperLimit: 200 },
colorRange: { color: [{ minValue: 0, maxValue: 68.6, code: "#3E92F0" }] },
dials: { dial: [{ value: 192.2 }] },
```

These are the settings of one range:

```settings angulargauge colorRange.color
minValue
maxValue
code
```

Start each range where the last one ends. A gap gets the color of the range after it. Use three to five ranges, because readers forget what more colors mean.

Some readers can't tell red from green. Show the number as well, or name the ranges in the subtitle.

> [!NOTE]
> A value above `upperLimit` makes the scale longer. With a limit of 100 and a value of 130, the scale ends at 140. The ranges keep their numbers.

## The shape of the dial

Two angles set the arc. They count in degrees from the right, against the clock.

| Shape | `gaugeStartAngle` | `gaugeEndAngle` |
| --- | --- | --- |
| Half circle, the default | `180` | `0` |
| Three quarters | `225` | `-45` |
| Quarter | `180` | `90` |

The gauge fits the dial to the space it has. These settings change that:

| Setting | Effect |
| --- | --- |
| `gaugeInnerRadius` | The thickness of the ring, in pixels or as a share of the outer radius, such as `"70%"` |
| `gaugeOuterRadius` | A fixed size for the dial, in pixels |
| `gaugeOriginX` and `gaugeOriginY` | A fixed place for the center, in pixels |

An arc that opens to the side, such as the right half of a circle, can end up small and at the edge of the chart. Set its center and its outer radius yourself.

## Limits and tick marks

The large tick marks of the scale carry numbers, and the small ones divide the space between them. The gauge picks a number of both, unless you set them.

```settings angulargauge
majorTMNumber
minorTMNumber
adjustTM
tickValueStep
placeTicksInside
placeValuesInside
tickValueDecimals
lowerLimitDisplay
upperLimitDisplay
```

- `majorTMNumber` counts both ends of the scale. For a number at every 10 on a scale from 0 to 50, set it to 6. If the gauge draws another number of marks, set `adjustTM: 0`.
- `placeTicksInside` and `placeValuesInside` move the marks and the numbers to the inner side of the ring. The dial then has room to grow.
- `lowerLimitDisplay` and `upperLimitDisplay` print a word in place of the first and the last number, such as "Low" and "High".

## Mark a value

A trend point marks a fixed value on the dial, such as a limit or an average. Add it to `trendPoints`, which sits next to `dials`.

```js example title="Top speed and average speed" height=360 try="Triangle = dataSource.trendPoints.point.0.useMarker: 0|1" try="Ticks inside = placeTicksInside: 0|1"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Usain Bolt's top speed in 2009",
      subCaption: "Kilometers an hour, with the average of the whole race",
      lowerLimit: 0,
      upperLimit: 50,
      showValue: 1,
      valueBelowPivot: 1,
      majorTMNumber: 6,
      minorTMNumber: 4,
      placeTicksInside: 0,
      gaugeInnerRadius: "70%",
      trendValueDistance: 22,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 25, code: "#3E92F0" },
        { minValue: 25, maxValue: 40, code: "#1FBD87" },
        { minValue: 40, maxValue: 50, code: "#8A6EFF" },
      ],
    },
    dials: { dial: [{ value: 44.4 }] },
    trendPoints: {
      point: [
        { startValue: 37.6, displayValue: "Average", color: "#F0507A", thickness: 3, useMarker: 0, markerColor: "#F0507A" },
      ],
    },
  },
}
```

The mark at 37.6 is Bolt's average speed over the whole race, which includes the start. His top speed was almost seven kilometers an hour higher.

To mark a range instead of one value, add an `endValue`. The trend point becomes an arc, and `innerRadius` and `radius` set its size in pixels from the pivot.

## Move the needle from code

Call `feedData` with the new value as text. Press the buttons to move the needle through the race.

```js example title="A 100 m world record on a speedometer" height=360 try="Arc starts at = gaugeStartAngle: 180|225" try="Arc ends at = gaugeEndAngle: 0|-45"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The 100 m world record of 2009",
      subCaption: "Average speed over each 10 m, in km/h",
      lowerLimit: 0,
      upperLimit: 50,
      showValue: 1,
      valueBelowPivot: 1,
      gaugeStartAngle: 180,
      gaugeEndAngle: 0,
      gaugeInnerRadius: "70%",
      majorTMNumber: 6,
      minorTMNumber: 0,
      refreshInterval: 1,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 25, code: "#3E92F0" },
        { minValue: 25, maxValue: 40, code: "#1FBD87" },
        { minValue: 40, maxValue: 50, code: "#8A6EFF" },
      ],
    },
    dials: { dial: [{ value: 19 }] },
  },
  actions: {
    "First 10 m": (chart) => chart.feedData("value=19"),
    "At 30 m": (chart) => chart.feedData("value=40"),
    "Top speed": (chart) => chart.feedData("value=44.4"),
  },
}
```

The gauge applies new values every two seconds. If several arrive in that time, only the last one counts. `refreshInterval: 1` shortens the time to one second.

`chart.getData(1)` returns the value of the first needle. To fetch values from a server, see [live data](/docs/interactivity/live-data).

To react when a value becomes critical, list the critical ranges in `alerts`. The event `alertComplete` runs when a new value falls into one of them:

```js
alerts: { alert: [{ minValue: 80, maxValue: 100 }] },
```

## Use several needles

Each entry in `dials` is one needle. Give each one an `id`, so that you can move it alone, and a color or a width of its own.

```js example title="Two land speed records on one dial" height=360 try="Drag the needles = editMode: 0|1" try="First needle = dataSource.dials.dial.0.baseWidth: 6|14|26"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Land speed records of 1983 and 1997",
      subCaption: "Thick needle 1997, thin needle 1983, in km/h",
      lowerLimit: 0,
      upperLimit: 1400,
      formatNumberScale: 0,
      showValue: 1,
      valueBelowPivot: 1,
      gaugeInnerRadius: "65%",
      majorTMNumber: 3,
      minorTMNumber: 0,
      editMode: 0,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 1019.47, code: "#12C0DE" },
        { minValue: 1019.47, maxValue: 1227.99, code: "#F0507A" },
        { minValue: 1227.99, maxValue: 1400, code: "#B9B4CC" },
      ],
    },
    dials: {
      dial: [
        { id: "new", value: 1227.99, baseWidth: 14, bgColor: "#F0507A", borderColor: "#F0507A" },
        { id: "old", value: 1019.47, baseWidth: 5, bgColor: "#8A90A6", borderColor: "#8A90A6" },
      ],
    },
  },
}
```

Send new values for all needles in their order, or for one needle by its `id`:

```js
chart.feedData("value=1200|900"); // both, in their order
chart.feedData("old=900"); // one, by its id
```

Two needles suit a comparison, such as today and a year ago. For more, use a [bar chart](/docs/charts/column-and-bar).

### Let readers drag a needle

Set `editMode: 1` in `chart` to let readers drag every needle, or on one entry of `dials` to free only that one. The [event](/docs/interactivity/events) `realTimeUpdateComplete` gives you the new value.

## Style the needle

A needle is a long triangle that turns around the pivot, the round cap in the middle. These settings belong to one entry of `dials`:

```settings angulargauge dials.dial
baseWidth
topWidth
radius
rearExtension
bgColor
valueX
valueY
```

`pivotRadius` and `pivotFillColor` in `chart` change the pivot. With several needles, place each number with `valueX` and `valueY`, because the gauge prints them in the same place.

## Text of the tooltip

Set `toolText` on a needle to write its own text. An angular gauge fills in `$dataValue`, the number with its unit, and `$value`, the plain number. See [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| A scale that starts and ends at odd numbers | Set `lowerLimit` and `upperLimit`. Without them, the scale comes from the value |
| A needle without a ring | Add `colorRange` with at least one range |
| Another number of tick marks than you set | Set `adjustTM: 0` |
| The needle moves two seconds late | Set `refreshInterval: 1` |
| Two numbers on top of each other | Give each needle its own `valueX` and `valueY` |
| A small dial in a wide box | Make the box higher. A half circle needs a height of about half the width |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [Angular gauge demo](/demos/charts/angular-gauge) The gauge with its code in every framework.
- [Live gauge demo](/demos/charts/realtime-angular-gauge) A needle that moves every second.
- [Angular gauge settings](/docs/api/settings/angulargauge) Every setting, by the part of the gauge it changes.
- [Live data](/docs/interactivity/live-data) Send new values from code or fetch them.
```
