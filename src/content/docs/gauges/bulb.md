---
title: Bulb
line: A state as one colored light
search: Bulb gauges: a state as one colored light
description: Show a state as one colored light, such as green for running, with a name for each range, and change it from your own code.
---

A bulb is one light that takes the color of the range its value is in. It answers a single question, such as whether a machine is running well.

This page shows you how to build a bulb and change its state from your code.

```js example title="Will there be northern lights tonight?" height=360 try="Name instead of the number = useColorNameAsValue: 0|1" try="Shaded = is3D: 0|1"
{
  type: "bulb",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Unrest in the magnetic field of the Earth",
      subCaption: "Kp index, from 0 to 9",
      lowerLimit: 0,
      upperLimit: 9,
      useColorNameAsValue: 1,
      placeValuesInside: 1,
      is3D: 0,
      refreshInterval: 1,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 4, code: "#3E92F0", label: "Quiet" },
        { minValue: 4, maxValue: 5, code: "#C99A1E", label: "Active" },
        { minValue: 5, maxValue: 9, code: "#1FBD87", label: "Storm" },
      ],
    },
    value: 2,
  },
  actions: {
    "Kp 2": (chart) => chart.feedData("value=2"),
    "Kp 4": (chart) => chart.feedData("value=4"),
    "Kp 7": (chart) => chart.feedData("value=7"),
  },
}
```
The number behind the light is the Kp index, which measures unrest in the magnetic field of the Earth. From 5 on it is a storm, and the northern lights reach farther from the poles. Press the buttons to see the light change.

## When to use a bulb

Use a bulb for a value with two or three states, when the state matters more than the number. People can read it from the other side of a room.

A bulb doesn't show how close the value is to the next state.

| Your data | Use instead |
| --- | --- |
| A value that is watched as it nears a limit | A [linear gauge](/docs/gauges/linear) with the same ranges |
| A level that changes often | An [LED gauge](/docs/gauges/led) |
| A state for each day or each place | A [heat map](/docs/charts/heat-map) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The bulb is in the module `fusioncharts/widgets`, which you load after the main one.

## Build a bulb

1. **Set the type** to `bulb`.
2. **Set `lowerLimit` and `upperLimit`** in `chart`. They hold every value you expect.
3. **Add one range for each state** to `colorRange`. Give it a color in `code` and a name in `label`.
4. **Add `value`** next to `chart`, not inside it.
5. **Print the name of the state** with `useColorNameAsValue: 1`.

```js program title="A first bulb"
{
  type: "bulb",
  height: 320,
  dataSource: {
    chart: {
      caption: "Unrest in the magnetic field of the Earth",
      subCaption: "Kp index, from 0 to 9",
      lowerLimit: 0,
      upperLimit: 9,
      useColorNameAsValue: 1,
      placeValuesInside: 1,
      theme: "nova-light",
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 4, code: "#3E92F0", label: "Quiet" },
        { minValue: 4, maxValue: 5, code: "#C99A1E", label: "Active" },
        { minValue: 5, maxValue: 9, code: "#1FBD87", label: "Storm" },
      ],
    },
    value: 2,
  },
}
```

You see a blue light with the word "Quiet" in it. A gray circle means that `colorRange` is missing. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of a bulb

```js parts title="The parts of a bulb" height=320
{
  type: "bulb",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Unrest in the magnetic field of the Earth",
      subCaption: "Kp index, from 0 to 9",
      lowerLimit: 0,
      upperLimit: 9,
      useColorNameAsValue: 1,
      placeValuesInside: 1,
      showGaugeBorder: 1,
      gaugeBorderColor: "#1B0F33",
      gaugeBorderThickness: 3,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 5, code: "#3E92F0", label: "Quiet" },
        { minValue: 5, maxValue: 9, code: "#1FBD87", label: "Storm" },
      ],
    },
    value: 7,
  },
}
---
- 380,130 [Light](#the-data-of-a-bulb) Has the color of the range the value is in.
- 420,190 [Name](#the-look-of-a-bulb) The label of that range, or the number.
- 280,190 [Border](#the-look-of-a-bulb) Off by default.
```

## Chart types

| Type | Draws |
| --- | --- |
| `bulb` | One light in the color of its range |

## The data of a bulb

Each range in `colorRange` is one state, with a color and a `label`. The value picks one of them.

```js
{
  chart: { lowerLimit: 0, upperLimit: 9 },
  colorRange: {
    color: [
      { minValue: 0, maxValue: 4, code: "#3E92F0", label: "Quiet" },
      { minValue: 4, maxValue: 9, code: "#1FBD87", label: "Storm" },
    ],
  },
  value: 2,
}
```

| The value is | The bulb shows |
| --- | --- |
| Inside a range | That range |
| On the border of two ranges | The upper one. In the code above, 4 is a storm |
| In a gap between two ranges | The lower one |
| Below the first range | The first one |
| Above the last range | The last one |

Start each range where the last one ends, so that no value falls into a gap.

## The look of a bulb

```settings bulb
useColorNameAsValue
placeValuesInside
showValue
is3D
gaugeRadius
showGaugeBorder
gaugeBorderColor
gaugeBorderThickness
```

- With `useColorNameAsValue: 1` the bulb prints the `label` of its range. Without it, the bulb prints the number.
- The bulb grows with the chart. `gaugeRadius` sets a fixed size in pixels.
- `gaugeBorderColor` takes one color for all states. `"{dark-30}"` takes the color of the current state and makes it 30% darker.

The next bulb answers a question for visitors of the geyser Old Faithful: is it time to walk there? The value is the number of minutes since the last eruption.

```js example title="Time to walk to the geyser" height=360 try="Radius = gaugeRadius: 40|80|110" try="Number or name = useColorNameAsValue: 0|1"
{
  type: "bulb",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Will Old Faithful erupt soon?",
      subCaption: "By the minutes since the last time",
      lowerLimit: 0,
      upperLimit: 140,
      useColorNameAsValue: 1,
      placeValuesInside: 1,
      gaugeRadius: 80,
      refreshInterval: 1,
      chartBottomMargin: 30,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 50, code: "#F0507A", label: "Too soon" },
        { minValue: 50, maxValue: 84, code: "#F0722A", label: "Possible" },
        { minValue: 84, maxValue: 140, code: "#1FBD87", label: "Go now" },
      ],
    },
    value: 94,
  },
  actions: {
    "20 minutes": (chart) => chart.feedData("value=20"),
    "62 minutes": (chart) => chart.feedData("value=62"),
    "94 minutes": (chart) => chart.feedData("value=94"),
  },
}
```
Turn off the name, and the bulb shows 94. That number means nothing to a reader who doesn't know the usual wait. "Go now" does.

## Change the state of a bulb from code

Call `feedData` with the new value as text, as the buttons in both examples do:

```js
chart.feedData("value=94");
```

The bulb applies new values every two seconds. If several arrive in that time, only the last one counts. `refreshInterval: 1` shortens the time to one second.

`chart.getData()` returns the current value. To fetch values from a server, see [live data](/docs/interactivity/live-data).

## Text of the tooltip

Set `plotToolText` to write your own text. A bulb fills in `$dataValue`, the number with its unit, and `$value`, the plain number. That is useful when the bulb itself shows a name. A bulb has no name for `$label`, so leave it out, or the tooltip shows the word `$label`. See [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| A gray circle | Add `colorRange` with at least one range |
| Readers can't tell red from green | Set `useColorNameAsValue: 1`, so the state is also a word |
| Readers forget what the colors mean | Use two or three states |
| The wrong state for a value between two ranges | There is a gap. Start each range where the last one ends |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [Bulb demo](/demos/charts/realtime-bulb) A light that changes with live values.
- [Bulb settings](/docs/api/settings/bulb) Every setting, by the part of the gauge it changes.
- [Linear gauge](/docs/gauges/linear) The same ranges with a pointer.
- [Live data](/docs/interactivity/live-data) Send new values from code or fetch them.
```
