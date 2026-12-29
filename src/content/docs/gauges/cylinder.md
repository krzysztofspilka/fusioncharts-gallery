---
title: Cylinder
line: Show how full something is
search: Cylinder gauges that show how full it is
description: Show how full something is as the liquid in a cylinder, with a scale beside it, and change the level from code.
---

A cylinder shows one value as the level of a liquid, with a scale beside it. It works for anything that fills and empties, such as a tank or a store of goods.

This page shows you how to build a cylinder and change its level from your code.

```js example title="The highest tides in the world" height=440 try="Radius = cylRadius: 40|70|100" try="Scale on the right = ticksOnRight: 0|1"
{
  type: "cylinder",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Water at Burntcoat Head, Canada",
      subCaption: "Height above low water at an average spring tide",
      lowerLimit: 0,
      upperLimit: 16,
      numberSuffix: " m",
      showValue: 1,
      cylFillColor: "#3E92F0",
      cylRadius: 70,
      ticksOnRight: 1,
      majorTMNumber: 5,
      minorTMNumber: 0,
      refreshInterval: 1,
    },
    value: 14.5,
  },
  actions: {
    "Low water": (chart) => chart.feedData("value=0"),
    "Half way": (chart) => chart.feedData("value=7.25"),
    "High water": (chart) => chart.feedData("value=14.5"),
  },
}
```
Burntcoat Head in Canada has the highest tides in the world. Press the buttons to see the water rise 14.5 meters from low water to high water.

## When to use a cylinder

Use a cylinder for one current level with a known top, such as the size of a tank. It has no colored ranges, so it doesn't say whether the level is good.

| Your data | Use instead |
| --- | --- |
| Several tanks to compare | [Columns](/docs/charts/column-and-bar) |
| A level with good and bad ranges | A [linear gauge](/docs/gauges/linear) |
| A temperature | A [thermometer](/docs/gauges/thermometer) |
| How a level changed over time | A [line or area chart](/docs/charts/line-and-area) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The cylinder is in the module `fusioncharts/widgets`, which you load after the main one.

## Build a cylinder

1. **Set the type** to `cylinder`.
2. **Set the scale.** `lowerLimit` is the empty cylinder and `upperLimit` the full one.
3. **Set the unit** with `numberSuffix`, such as `" m"`.
4. **Add `value`** next to `chart`, not inside it.
5. **Show the number** with `showValue: 1`.

```js program title="A first cylinder"
{
  type: "cylinder",
  height: 400,
  dataSource: {
    chart: {
      caption: "Water at Burntcoat Head, Canada",
      subCaption: "Height above low water",
      lowerLimit: 0,
      upperLimit: 16,
      numberSuffix: " m",
      showValue: 1,
      cylFillColor: "#3E92F0",
      theme: "nova-light",
    },
    value: 14.5,
  },
}
```

You see a blue cylinder that is almost full, with a small arrow at 14.5 on the scale. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of a cylinder

```js parts title="The parts of a cylinder" height=420
{
  type: "cylinder",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Water at Burntcoat Head, Canada",
      lowerLimit: 0,
      upperLimit: 16,
      numberSuffix: " m",
      showValue: 1,
      cylFillColor: "#3E92F0",
      majorTMNumber: 5,
      minorTMNumber: 3,
    },
    value: 7.25,
  },
}
---
- 330,260 [Liquid](#the-look-of-a-cylinder) Rises to the value.
- 330,130 [Glass](#the-look-of-a-cylinder) The empty part.
- 388,364 [Value](#the-data-of-a-cylinder) The exact number.
- 506,99 [Tick mark](#the-scale) A line with a number at the large ones.
- 432,204 [Arrow](#the-scale) Points at the value on the scale.
```

## Chart types

| Type | Draws |
| --- | --- |
| `cylinder` | One value as the level in a cylinder |

## The data of a cylinder

The value sits next to `chart`, and the limits sit inside it. There is no `colorRange`: the liquid has one color.

```js
{
  chart: { lowerLimit: 0, upperLimit: 16, numberSuffix: " m" },
  value: 14.5,
}
```

Always set `upperLimit` to the size of the tank. Without it, the scale comes from the value. A value of 4 then gets a scale that ends at 5, and the cylinder looks almost full.

A value above `upperLimit` makes the scale longer: with a limit of 100 and a value of 130, the scale ends at 140.

## The look of a cylinder

```settings cylinder
cylFillColor
cylGlassColor
cylRadius
cylHeight
cylYScale
showValue
```

`cylRadius` and `cylHeight` are fixed sizes in pixels, which don't shrink on a small screen. Leave them out on pages that people open on a phone.

`cylYScale` tips the cylinder toward the reader. At 0 you see it from the side, as a flat shape. Try the three settings below.

```js example title="Green power in the UK as a level" height=440 try="Seen from above = cylYScale: 0|15|40" try="Color = cylFillColor: #1FBD87|#8A6EFF|#F0722A"
{
  type: "cylinder",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Renewable share of UK power",
      lowerLimit: 0,
      upperLimit: 100,
      numberSuffix: "%",
      showValue: 1,
      cylFillColor: "#1FBD87",
      cylYScale: 15,
      majorTMNumber: 5,
      minorTMNumber: 0,
      refreshInterval: 1,
    },
    value: 52.1,
  },
  actions: {
    "2010": (chart) => chart.feedData("value=6.9"),
    "2019": (chart) => chart.feedData("value=36.6"),
    "2025": (chart) => chart.feedData("value=52.1"),
  },
}
```
The level is the share of power in the UK that came from renewable sources. Press the years to see it rise from 6.9% to 52.1%.

## The scale

```settings cylinder
lowerLimit
upperLimit
majorTMNumber
minorTMNumber
tickValueStep
ticksOnRight
lowerLimitDisplay
upperLimitDisplay
```

`majorTMNumber` is how many numbers the scale shows, both ends included. The cylinder moves to the nearest count that gives round steps, unless `adjustTM` is `0`.

The two `Display` settings print a word in place of the first and the last number. "Empty" and "Full" suit a tank.

## Change the level of a cylinder from code

Call `feedData` with the new value as text, as the buttons in both examples do:

```js
chart.feedData("value=7.25");
```

The cylinder applies new values every two seconds. If several arrive in that time, only the last one counts. `refreshInterval: 1` shortens the time to one second.

`chart.getData()` returns the current value. To fetch values from a server, see [live data](/docs/interactivity/live-data).

## Text of the tooltip

Set `plotToolText` to write your own text. A cylinder fills in `$dataValue`, the number with its unit, and `$value`, the plain number. See [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| A nearly empty tank looks full | Set `upperLimit` to the size of the tank |
| Readers can't tell liters from percent | Set `numberSuffix`, and name the unit in the title |
| The cylinder is cut off on a phone | Leave out `cylRadius` and `cylHeight` |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [Cylinder demo](/demos/charts/realtime-cylinder) A level that rises and falls, with its code.
- [Cylinder settings](/docs/api/settings/cylinder) Every setting, by the part of the gauge it changes.
- [Thermometer](/docs/gauges/thermometer) The same idea for a temperature.
- [Live data](/docs/interactivity/live-data) Send new values from code or fetch them.
```
