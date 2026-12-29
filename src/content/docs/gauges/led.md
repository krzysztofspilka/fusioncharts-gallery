---
title: LED gauge
line: A level as a row of lights
search: LED gauges: a level as a row of lights
description: Show a level as a row of lights, like the meter on a sound system, lying or upright, and change it from code.
---

An LED gauge shows one value as a row of small lights. The lights are on up to the value, and pale after it. The level meter of a sound system works the same way.

This page shows you how to build an LED gauge and send it new values from your code.

```js example title="A rocket on its way to orbit" height=220 try="Width of a light = ledSize: 3|8|16" try="Gap = ledGap: 1|4|8"
{
  type: "hled",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Speed of Apollo 11 after launch",
      subCaption: "One color for each stage of the rocket",
      captionPadding: 14,
      lowerLimit: 0,
      upperLimit: 8,
      numberSuffix: " km/s",
      showValue: 1,
      ledSize: 8,
      ledGap: 4,
      useSameFillColor: 0,
      majorTMNumber: 5,
      minorTMNumber: 0,
      refreshInterval: 1,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 2.39, code: "#3E92F0" },
        { minValue: 2.39, maxValue: 6.51, code: "#C99A1E" },
        { minValue: 6.51, maxValue: 8, code: "#F0507A" },
      ],
    },
    value: 7.39,
  },
  actions: {
    "After 66 seconds": (chart) => chart.feedData("value=0.32"),
    "After 7 min 41 s": (chart) => chart.feedData("value=5.3"),
    "In orbit": (chart) => chart.feedData("value=7.39"),
  },
}
```
Each color is one stage of the rocket. Press the buttons to see how fast Apollo 11 was at three moments after launch.

## When to use an LED gauge

Use an LED gauge for a level that changes often and that people read from a distance. The value is rounded to the next light, so it isn't the right gauge for an exact reading.

| Your data | Use instead |
| --- | --- |
| A value that must be read exactly | A [linear gauge](/docs/gauges/linear), whose pointer can stand anywhere |
| A value with a target | A [bullet graph](/docs/gauges/bullet) |
| A state, such as on or off | A [bulb](/docs/gauges/bulb) |
| The course of a value over time | A [real-time chart](/docs/charts/real-time) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). LED gauges are in the module `fusioncharts/widgets`, which you load after the main one.

## Build an LED gauge

1. **Set the type.** Use `hled` for a row from left to right, or `vled` for an upright one.
2. **Set the scale.** `lowerLimit` and `upperLimit` in `chart` are its two ends.
3. **Add the ranges** to `colorRange`. They give the lights their colors.
4. **Add `value`** next to `chart`, not inside it.
5. **Set the size of the lights** with `ledSize` and `ledGap`, in pixels.

```js program title="A first LED gauge"
{
  type: "hled",
  height: 220,
  dataSource: {
    chart: {
      caption: "Speed of Apollo 11 after launch",
      lowerLimit: 0,
      upperLimit: 8,
      numberSuffix: " km/s",
      showValue: 1,
      ledSize: 8,
      ledGap: 4,
      theme: "nova-light",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 2.39, code: "#3E92F0" },
        { minValue: 2.39, maxValue: 6.51, code: "#C99A1E" },
        { minValue: 6.51, maxValue: 8, code: "#F0507A" },
      ],
    },
    value: 7.39,
  },
}
```

You see a row of lights in three colors, pale at the right end, with "7.39 km/s" below it. If you see a scale without lights, `colorRange` is missing. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of an LED gauge

```js parts title="The parts of an LED gauge" height=230
{
  type: "hled",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Speed of Apollo 11 after launch",
      captionPadding: 14,
      lowerLimit: 0,
      upperLimit: 8,
      numberSuffix: " km/s",
      showValue: 1,
      ledSize: 8,
      ledGap: 4,
      majorTMNumber: 5,
      minorTMNumber: 0,
      chartLeftMargin: 40,
      chartRightMargin: 40,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 2.39, code: "#3E92F0" },
        { minValue: 2.39, maxValue: 6.51, code: "#C99A1E" },
        { minValue: 6.51, maxValue: 8, code: "#F0507A" },
      ],
    },
    value: 5.3,
  },
}
---
- 150,110 [Lit light](#the-size-and-color-of-the-lights) Stands for a step up to the value.
- 600,110 [Unlit light](#the-size-and-color-of-the-lights) A pale one, for the rest of the scale.
- 400,110 [Color range](#the-data-of-an-led-gauge) Sets the color of the lights in it.
- 420,190 [Value](#the-data-of-an-led-gauge) The exact number.
- 244,174 [Tick mark](#the-scale) A line with a number.
```

## Chart types

| Type | Draws |
| --- | --- |
| `hled` | Lights from left to right |
| `vled` | Lights from bottom to top |

## The data of an LED gauge

The value sits next to `chart`. The color ranges say which color the lights have.

```js
{
  chart: { lowerLimit: 0, upperLimit: 8 },
  colorRange: { color: [{ minValue: 0, maxValue: 2.39, code: "#3E92F0" }] },
  value: 7.39,
}
```

| Field | Accepts | Effect |
| --- | --- | --- |
| `value` | A number | How far the lights are on |
| `colorRange.color` | A list of ranges, each with its color in `code` | The color of the lights in each range |

Start each range where the last one ends. A value above `upperLimit` makes the scale longer: with a limit of 100 and a value of 130, the scale ends at 140.

## The size and color of the lights

```settings hled
ledSize
ledGap
useSameFillColor
useSameFillBgColor
gaugeFillColor
showValue
```

- `ledSize` also decides how fine the reading is. With 10 lights on a scale to 100, each light stands for 10. Make the lights smaller when small changes matter.
- `useSameFillColor: 1` gives all lit lights the color of the range the value is in. The whole row changes color when the value enters the next range.
- `useSameFillBgColor: 1` does the same for the lights that are off.

Try both in the upright gauge below. It shows the least water that must flow over Niagara Falls in summer, by day and at night.

```js example title="Water over a waterfall, by day and at night" height=440 try="One color for all lights = useSameFillColor: 0|1" try="Same for the rest = useSameFillBgColor: 0|1"
{
  type: "vled",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Water over Niagara Falls in summer",
      subCaption: "The least that must flow, in m³/s",
      lowerLimit: 0,
      upperLimit: 3500,
      formatNumberScale: 0,
      showValue: 1,
      ledSize: 8,
      ledGap: 4,
      useSameFillColor: 0,
      useSameFillBgColor: 0,
      majorTMNumber: 8,
      minorTMNumber: 0,
      refreshInterval: 1,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 1500, code: "#8A6EFF" },
        { minValue: 1500, maxValue: 3500, code: "#12C0DE" },
      ],
    },
    value: 2832,
  },
  actions: {
    "By day": (chart) => chart.feedData("value=2832"),
    "At night": (chart) => chart.feedData("value=1416"),
  },
}
```
At night the flow is half as large, and the value drops into the lower range. With one color for all lights, the lit part changes color with it.

## The scale

```settings hled
majorTMNumber
minorTMNumber
tickValueStep
ticksBelowGauge
lowerLimitDisplay
upperLimitDisplay
```

`majorTMNumber` counts both ends of the scale. The gauge moves to the nearest count that gives round steps, unless `adjustTM` is `0`. The two `Display` settings print a word in place of the first and the last number, such as "Low" and "High".

On the upright gauge, `ticksOnRight: 0` moves the scale to the left.

## Change the value of an LED gauge from code

Call `feedData` with the new value as text, as the buttons in both examples do:

```js
chart.feedData("value=5.3");
```

The gauge applies new values every two seconds. If several arrive in that time, only the last one counts. `refreshInterval: 1` shortens the time to one second.

`chart.getData()` returns the current value. To fetch values from a server, see [live data](/docs/interactivity/live-data).

## Text of the tooltip

Set `plotToolText` to write your own text. An LED gauge fills in `$dataValue`, the number with its unit, and `$value`, the plain number. See [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| A scale without lights | Add `colorRange` with at least one range |
| The lights stay the same when the value changes a little | Make them smaller with `ledSize` |
| Readers can't tell the colors apart | Set `showValue: 1`, so the number is there as well |
| Numbers of the scale on top of the trial mark | Set `chartBottomMargin: 30`. With a license the mark is gone |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [LED gauge demo](/demos/charts/horizontal-led) The gauge with its code in every framework.
- [Vertical LED demo](/demos/charts/vertical-led) The same, upright.
- [LED gauge settings](/docs/api/settings/hled) Every setting, by the part of the gauge it changes.
- [Live data](/docs/interactivity/live-data) Send new values from code or fetch them.
```
