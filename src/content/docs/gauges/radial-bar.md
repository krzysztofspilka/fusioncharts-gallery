---
title: Radial bar
line: A few percentages as rings
search: Radial bar charts: percentages as rings
description: Show a few percentages as rings around one center, like the rings on a watch, and draw them again when the values change.
---

A radial bar shows a few percentages as rings around one center. Each ring has a pale track, and the colored bar on the track is the value. A bar that reaches the end of its track means 100%. By default, the track covers three quarters of a circle.

This page shows you how to build a radial bar and change its values from your code.

```js example title="Daylight on the longest day" height=460 try="Hole in the middle = innerRadius: 15%|30%|55%" try="Bar inside its track = trackPadding: 0|2|4"
{
  type: "radialbar",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How much of 21 June 2026 is light",
      innerRadius: "30%",
      outerRadius: "92%",
      trackPadding: 0,
      showLabels: 0,
      showLegend: 1,
      plotToolText: "$label: <b>$dataValue</b> of 24 hours",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
      chartBottomMargin: 30,
    },
    data: [
      { label: "Singapore", value: 50.8 },
      { label: "London", value: 69.3 },
      { label: "Reykjavík", value: 88.1 },
      { label: "Tromsø", value: 100 },
    ],
  },
}
```
Tromsø's bar reaches the end of its track, because the Sun stays up for 24 hours there. In Singapore, near the equator, the bar stops about halfway.

## When to use a radial bar

Use a radial bar for two to five percentages that don't add up to a whole. It suits a small figure where the rough size of a value is enough.

An outer ring is longer than an inner one with the same value, so rings are hard to compare exactly.

| Your data | Use instead |
| --- | --- |
| Values that people must compare | [Bars](/docs/charts/column-and-bar) |
| Shares that add up to 100% | A [doughnut](/docs/charts/pie-and-doughnut) |
| One value with a target | A [bullet graph](/docs/gauges/bullet) |
| One value with good and bad ranges | An [angular gauge](/docs/gauges/angular) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The radial bar is in the module `fusioncharts/widgets`, which you load after the main one.

Turn your numbers into percentages first. The chart doesn't do it for you.

## Build a radial bar

1. **Set the type** to `radialbar`.
2. **Add `data`** with a `label` and a `value` from 0 to 100 for each ring.
3. **Set the size.** `innerRadius: "30%"` and `outerRadius: "92%"` fill the space. Without them the rings are small and thin.
4. **Name the rings** with `showLegend: 1`.
5. **Write the tooltip.** By default it holds only the name. Add the value with `plotToolText`.

```js program title="A first radial bar"
{
  type: "radialbar",
  dataSource: {
    chart: {
      caption: "How much of 21 June 2026 is light",
      innerRadius: "30%",
      outerRadius: "92%",
      showLegend: 1,
      plotToolText: "$label: <b>$dataValue</b> of 24 hours",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
      theme: "nova-light",
    },
    data: [
      { label: "Singapore", value: 50.8 },
      { label: "London", value: 69.3 },
      { label: "Reykjavík", value: 88.1 },
    ],
  },
}
```

You see three rings that start at the top, with Singapore in the middle and Reykjavík outside. If every bar reaches the end of its track, your values are counts and not percentages. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of a radial bar

```js parts title="The parts of a radial bar" height=420
{
  type: "radialbar",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How much of 21 June 2026 is light",
      innerRadius: "30%",
      outerRadius: "92%",
      trackPadding: 0,
      showLabels: 1,
      showLegend: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
      chartBottomMargin: 20,
    },
    data: [
      { label: "Singapore", value: 50.8 },
      { label: "London", value: 69.3 },
      { label: "Reykjavík", value: 88.1 },
    ],
  },
}
---
- 440,150 [Bar](#the-data-of-a-radial-bar) Its length is the value.
- 300,250 [Track](#the-size-of-the-rings) The whole path behind the bar, which stands for 100%.
- 380,200 [Hole](#the-size-of-the-rings) The space inside the rings.
- 306,96 [Label](#name-the-rings) The name of the ring and its value.
- 532,122 [Tick value](#the-size-of-the-rings) The scale around the outer ring.
- 236,383 [Legend](/docs/customization/legend) A click on a name empties its ring.
```

## Chart types

| Type | Draws |
| --- | --- |
| `radialbar` | One ring for each value |

## The data of a radial bar

Each entry in `data` is one ring. The first entry is the ring in the middle, and the last one is the ring outside.

```js
data: [
  { label: "Singapore", value: 50.8 },
  { label: "London", value: 69.3, color: "#F0722A" },
]
```

| `value` | What the chart draws |
| --- | --- |
| From 0 to 100 | A bar of that length |
| Above 100 | A bar to the end of the track, the same as 100 |
| Below 0, or missing | An empty track |

> [!WARNING]
> A radial bar gives no message for a value above 100. If you pass counts, such as 1,200 and 4,000, both bars reach the end and the chart is wrong. Turn counts into a share of 100 first.

## The size of the rings

| Setting | Effect |
| --- | --- |
| `innerRadius` | The size of the hole, such as `"30%"` |
| `outerRadius` | The size of the outer ring, such as `"92%"` |
| `trackPadding` | How much thinner than its track a bar is, in pixels |
| `startAngle` | Where the rings start: `180` gives a full circle, `90` three quarters, `0` a half |
| `showTickMarks` and `showTickValues` | `0` hides the scale around the outer ring |
| `numTicks` | The number of steps on the scale, 10 by default. With `5` it shows every 20% |

The rings run clockwise. The example below uses `startAngle: 90`, so they start at the top and leave a quarter of the circle open.

```js example title="A new car market turning electric" height=460 try="Arc = startAngle: 0|90|180" try="Scale = showTickValues: 0|1"
{
  type: "radialbar",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Electric share of new cars in Norway",
      innerRadius: "30%",
      outerRadius: "92%",
      trackPadding: 0,
      startAngle: 90,
      showTickValues: 0,
      showTickMarks: 0,
      showLabels: 0,
      showLegend: 1,
      plotToolText: "$label: <b>$dataValue</b>",
      paletteColors: "#F0507A,#C99A1E,#12C0DE,#8A6EFF",
      chartBottomMargin: 30,
    },
    data: [
      { label: "2020", value: 54.3 },
      { label: "2022", value: 79.3 },
      { label: "2024", value: 88.9 },
      { label: "2025", value: 95.9 },
    ],
  },
}
```
The four rings are four years. In 2020 about half of the new cars in Norway were electric, and in 2025 nearly all of them were.

## Name the rings

A radial bar has three ways to show names:

| Setting | What it shows | Best for |
| --- | --- | --- |
| `showLegend: 1` | The names below the chart | Four rings or more |
| `showLabels: 1` | The name and the value where each ring starts | Up to three rings |
| `showContextLabel: 1` with `contextLabelText` | Your text in the hole, while the reader points at a ring | A large hole |

The text of the labels shrinks with the ring, and the values lose their decimals.

The text in the hole takes `$label` and `$dataValue`, as in `contextLabelText: "$label<br>$dataValue"`. Here `$dataValue` includes the percent sign. The chart shows no text in the hole if you set only one of the two.

## Change the values of a radial bar from code

The radial bar has no `feedData`, unlike the other gauges. Call [`setJSONData`](/docs/data/update) with the new data, and the rings grow or shrink to the new values.

```js
chart.setJSONData({
  chart: chart.getJSONData().chart,
  data: [
    { label: "Land", value: 21 },
    { label: "Ocean", value: 12 },
  ],
});
```

Keep the number of rings the same. If you remove a ring, its name stays in the legend.

## Text of the tooltip

Set `plotToolText` to write your own text. These placeholders are filled in:

| Placeholder | Prints |
| --- | --- |
| `$label` | The name of the ring |
| `$dataValue` | Its value, rounded to a whole number, with the percent sign |

## Common problems

| What you see | What to do |
| --- | --- |
| Every bar reaches the end of its track | The values are above 100. Turn them into percentages |
| Small, thin rings | Set `innerRadius` and `outerRadius` |
| A tooltip without a number | Add `$dataValue` to `plotToolText` |
| Inner rings too short to read | Use five rings or fewer, or a [bar chart](/docs/charts/column-and-bar) |
| A name in the legend without a ring | A ring was removed with `setJSONData`. Draw the chart again |

## Related

```tiles
- [Radial bar demo](/demos/charts/radial-bar) The chart with its code in every framework.
- [Radial bar settings](/docs/api/settings/radialbar) The general settings of this chart.
- [Pie and doughnut charts](/docs/charts/pie-and-doughnut) Parts that add up to a whole.
- [Bullet graph](/docs/gauges/bullet) A value against its goal.
```
