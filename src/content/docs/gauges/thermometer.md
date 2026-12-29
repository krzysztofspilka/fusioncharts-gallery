---
title: Thermometer
line: A temperature, even below zero
search: Thermometer gauges, below zero as well
description: Show a temperature or another level as the liquid in a thermometer, below zero too, and change it from code.
---

A thermometer shows one value as the height of a liquid in a tube, with a scale beside it. It works for temperatures above and below zero, and for any amount that rises toward a goal.

This page shows you how to build a thermometer and send it new readings from your code.

```js example title="A day on Mars" height=440 try="Size of the bulb = thmBulbRadius: 15|25|40" try="Scale on the right = ticksOnRight: 0|1"
{
  type: "thermometer",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "A day on Mars at Gale crater",
      subCaption: "Usual air temperature",
      lowerLimit: -90,
      upperLimit: 10,
      numberSuffix: " °C",
      showValue: 1,
      thmFillColor: "#F0722A",
      thmBulbRadius: 25,
      ticksOnRight: 1,
      majorTMNumber: 6,
      minorTMNumber: 0,
      refreshInterval: 1,
    },
    value: 0,
  },
  actions: {
    "Before dawn": (chart) => chart.feedData("value=-70"),
    "Early afternoon": (chart) => chart.feedData("value=0"),
    "A warm day": (chart) => chart.feedData("value=6"),
  },
}
```
At Gale crater on Mars the air is near 0 °C in the early afternoon and near -70 °C before dawn. Press the buttons to see how far the liquid falls.

## When to use a thermometer

Use a thermometer for one current value that readers know as a temperature or as a level. It has no colored ranges, so it doesn't say whether a value is good.

| Your data | Use instead |
| --- | --- |
| How a temperature changed over time | A [line chart](/docs/charts/line-and-area) |
| The temperature in several places | [Columns](/docs/charts/column-and-bar) |
| A value with good and bad ranges | A [linear gauge](/docs/gauges/linear) |
| How full a tank is | A [cylinder](/docs/gauges/cylinder) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The thermometer is in the module `fusioncharts/widgets`, which you load after the main one.

## Build a thermometer

1. **Set the type** to `thermometer`.
2. **Set the scale.** `lowerLimit` and `upperLimit` in `chart` are its two ends. Both can be negative.
3. **Set the unit** with `numberSuffix`, such as `" °C"`.
4. **Add `value`** next to `chart`, not inside it.
5. **Show the number** with `showValue: 1`.

```js program title="A first thermometer"
{
  type: "thermometer",
  height: 400,
  dataSource: {
    chart: {
      caption: "A day on Mars at Gale crater",
      lowerLimit: -90,
      upperLimit: 10,
      numberSuffix: " °C",
      showValue: 1,
      thmFillColor: "#F0722A",
      theme: "nova-light",
    },
    value: -70,
  },
}
```

You see a thermometer that is nearly empty, with a small arrow at -70 on the scale. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of a thermometer

```js parts title="The parts of a thermometer" height=420
{
  type: "thermometer",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "A day on Mars at Gale crater",
      lowerLimit: -90,
      upperLimit: 10,
      numberSuffix: " °C",
      showValue: 1,
      thmFillColor: "#F0722A",
      majorTMNumber: 6,
      minorTMNumber: 3,
    },
    value: -20,
  },
}
---
- 320,220 [Liquid](#the-look-of-a-thermometer) Rises to the value.
- 320,120 [Glass](#the-look-of-a-thermometer) The empty part of the tube.
- 302,313 [Bulb](#the-look-of-a-thermometer) Always full, whatever the value.
- 384,366 [Value](#the-data-of-a-thermometer) The exact number.
- 448,213 [Tick mark](#the-scale) A line with a number at the large ones.
- 366,136 [Arrow](#the-scale) Points at the value on the scale.
```

## Chart types

| Type | Draws |
| --- | --- |
| `thermometer` | One value as an upright thermometer |

## The data of a thermometer

The value sits next to `chart`, and the limits sit inside it. There is no `colorRange`: the liquid has one color.

```js
{
  chart: { lowerLimit: -90, upperLimit: 10, numberSuffix: " °C" },
  value: -70,
}
```

The liquid rises from the lower limit, not from zero. With `lowerLimit: -90`, a value of 0 fills most of the tube.

A value outside the limits makes the scale longer. The new steps may then be odd numbers, so choose limits that hold every reading you expect.

## The scale

```settings thermometer
lowerLimit
upperLimit
majorTMNumber
minorTMNumber
tickValueStep
ticksOnRight
```

`majorTMNumber` is how many numbers the scale shows, both ends included. The thermometer moves to the nearest count that gives round steps, unless `adjustTM` is `0`. Change the count in the example below to see which ones it keeps.

```js example title="The hottest home of any known living thing" height=440 try="Color = thmFillColor: #F0507A|#8A6EFF|#12C0DE" try="Numbers on the scale = majorTMNumber: 4|6|16"
{
  type: "thermometer",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Life still grows at 122 °C",
      subCaption: "A microbe from the deep sea, under high pressure",
      lowerLimit: 0,
      upperLimit: 150,
      numberSuffix: " °C",
      showValue: 1,
      thmFillColor: "#F0507A",
      majorTMNumber: 6,
      minorTMNumber: 0,
    },
    value: 122,
  },
}
```
The microbe *Methanopyrus kandleri* still grows at 122 °C. The scale ends at 150, so a reader sees how far beyond boiling water that is.

## The look of a thermometer

```settings thermometer
thmFillColor
thmGlassColor
thmBulbRadius
thmHeight
showGaugeBorder
gaugeBorderColor
showValue
```

The tube is as tall as the chart allows. `thmHeight` and `thmBulbRadius` set fixed sizes in pixels, which don't shrink on a small screen.

## Change the value of a thermometer from code

Call `feedData` with the new value as text, as the buttons in the first example do:

```js
chart.feedData("value=-70");
```

The thermometer applies new values every two seconds. If several arrive in that time, only the last one counts. `refreshInterval: 1` shortens the time to one second.

`chart.getData()` returns the current value. For readings from a sensor, see [live data](/docs/interactivity/live-data).

## Text of the tooltip

Set `plotToolText` to write your own text. A thermometer fills in `$dataValue`, the number with its unit, and `$value`, the plain number. See [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| The liquid hardly moves | The scale is too long. Set both limits near the values you expect |
| Odd numbers on the scale, such as -4 and 22 | The value is outside the limits, and the scale has grown. Widen the limits |
| Readers don't know the unit | Set `numberSuffix` to `" °C"` or `" °F"` |
| The gauge is cut off on a phone | Leave out `thmHeight` and `thmBulbRadius` |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [Thermometer demo](/demos/charts/thermometer) The gauge with its code in every framework.
- [Live thermometer demo](/demos/charts/realtime-thermometer) A temperature that changes every second.
- [Thermometer settings](/docs/api/settings/thermometer) Every setting, by the part of the gauge it changes.
- [Cylinder](/docs/gauges/cylinder) The same idea for a tank.
```
