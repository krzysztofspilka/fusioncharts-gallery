---
title: Spline and step line charts
line: Join points with curves or steps
search: Spline and step line charts in JavaScript
description: Join your points with a smooth curve or with steps. Includes when each one is right, and when it misleads readers.
---

A spline and a step line are line charts that don't join their points with straight lines. A **spline** draws a smooth curve through your points. A **step line** stays flat until the value changes, and then jumps.

- Use a spline for things that change gradually, such as daylight or a tide.
- Use a step line for numbers that hold until somebody changes them, such as a price or a record.
- For everything else, use a [straight line](/docs/charts/line-and-area). It claims the least about what happened between two points.

The chart below shows how many hours the sun is up in two cities. Switch between the curve and the straight lines.

```js example title="Hours of daylight" try="Chart = type: msspline|mssplinearea|msline"
{
  type: "msspline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hours of daylight on the 21st of each month",
      numberSuffix: " h",
    },
    categories: [
      {
        category: [
          { label: "Jan" }, { label: "Feb" }, { label: "Mar" }, { label: "Apr" },
          { label: "May" }, { label: "Jun" }, { label: "Jul" }, { label: "Aug" },
          { label: "Sep" }, { label: "Oct" }, { label: "Nov" }, { label: "Dec" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Singapore",
        data: [
          { value: 12.1 }, { value: 12.1 }, { value: 12.1 }, { value: 12.2 },
          { value: 12.2 }, { value: 12.2 }, { value: 12.2 }, { value: 12.2 },
          { value: 12.1 }, { value: 12.1 }, { value: 12.1 }, { value: 12.1 },
        ],
      },
      {
        seriesName: "Edinburgh",
        data: [
          { value: 8 }, { value: 10.1 }, { value: 12.3 }, { value: 14.7 },
          { value: 16.7 }, { value: 17.6 }, { value: 16.7 }, { value: 14.7 },
          { value: 12.3 }, { value: 10 }, { value: 7.9 }, { value: 7 },
        ],
      },
    ],
  },
}
```

The numbers and the points are the same in all three types. Only `type` changes the way between them. The curve suits this data, because the days grow longer little by little.

## When to use a spline or a step line

| Your data | Use |
| --- | --- |
| Something that changes gradually, such as temperature | A spline |
| The same, where the amount matters too | A spline area |
| Something that holds between changes, such as an interest rate | A step line |
| Anything else over time | A [straight line](/docs/charts/line-and-area) |
| Points that don't follow each other, such as countries | [Columns](/docs/charts/column-and-bar) |

The curve between two points of a spline is a drawing, not data. With monthly values, nobody measured the middle of the month. If readers could take the curve for measurements, set `anchorAlpha` to `100` to show where the real values are.

## Build a spline or step line chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). The four spline types are in the `fusioncharts/charts` file, which that page loads. The step line is in `fusioncharts/powercharts`, so load that file too when you use `msstepline`.

1. Set `type` to `spline` for one curve, or to another [spline or step type](#spline-and-step-line-chart-types).
2. Add the data. `spline` and `splinearea` take one list called `data`. The other types take `categories` and `dataset`.
3. In `dataSource.chart`, set a `caption` that says what the chart shows. Set `yAxisName` to what the values measure.
4. Set `theme` to `nova-light`. The theme sets the look of the whole chart.

This program follows the four steps:

```js program title="A first spline chart"
{
  type: "spline",
  dataSource: {
    chart: {
      caption: "Hours of daylight in Edinburgh",
      yAxisName: "Hours",
      theme: "nova-light",
    },
    data: [
      { label: "Mar", value: 12.3 },
      { label: "Apr", value: 14.7 },
      { label: "May", value: 16.7 },
      { label: "Jun", value: 17.6 },
      { label: "Jul", value: 16.7 },
      { label: "Aug", value: 14.7 },
    ],
  },
}
```

You should see one curve with its top in June. If you see a message in place of the curve, look it up under [common problems](#common-problems).

## The parts of a step line chart

A spline has the parts of [any line chart](/docs/charts/line-and-area#the-parts-of-a-line-chart). A step line adds two of its own, the flat and the upright pieces.

```js parts title="The parts of a step line chart"
{
  type: "msstepline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Men's pole vault records",
      subCaption: "At the end of each year",
      numberSuffix: " m",
      yAxisMinValue: 5.9,
      yAxisMaxValue: 6.4,
      drawAnchors: 1,
      anchorAlpha: 100,
      anchorRadius: 5,
    },
    categories: [
      {
        category: [
          { label: "2014" }, { label: "2016" }, { label: "2018" }, { label: "2020" },
          { label: "2022" }, { label: "2024" }, { label: "2026" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "World record",
        data: [
          { value: 6.16 }, { value: 6.16 }, { value: 6.16 }, { value: 6.18 },
          { value: 6.21 }, { value: 6.26 }, { value: 6.31 },
        ],
      },
      {
        seriesName: "Olympic record",
        data: [
          { value: 5.97 }, { value: 6.03 }, { value: 6.03 }, { value: 6.03 },
          { value: 6.03 }, { value: 6.25 }, { value: 6.25 },
        ],
      },
    ],
  },
}
---
- 519,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 488,57 [Subcaption](/docs/customization/titles) A second line for the unit, the period or the source.
- 38,58 [Y-axis values](/docs/customization/numbers) The numbers beside the grid lines. This axis starts at 5.9 m.
- 289,129 [Grid lines](/docs/customization/grid-lines) They lead the eye from a step to its number.
- 509,157 [Point](/docs/customization/columns-lines-and-markers) One value of your data. It sits where the step begins.
- 454,247 **Flat piece** The value holds here, up to the next label.
- 635,208 [Upright piece](#choose-which-way-the-steps-go) The jump to the next value. You can leave these out.
- 651,345 [Label](/docs/customization/labels) The name of a point, here the year.
- 543,388 [Legend](/docs/customization/legend) The name and the color of each line. A click hides or shows it.
```

## Spline and step line chart types

| Type | Draws | Data |
| --- | --- | --- |
| `spline` | One smooth line | `data` |
| `splinearea` | One smooth area | `data` |
| `msspline` | Several smooth lines | `categories` and `dataset` |
| `mssplinearea` | Several smooth areas | `categories` and `dataset` |
| `msstepline` | One or more step lines | `categories` and `dataset` |

There is no step type for a single series. Use `msstepline` with one `dataset` entry. To mix a curve with columns, set `renderAs: "spline"` in a [combination chart](/docs/charts/combination).

## Data for a spline or step line chart

`spline` and `splinearea` take the plain list of a [line chart](/docs/charts/line-and-area):

```js
data: [
  { label: "Jan", value: 147.1 },
  { label: "Feb", value: 147.4 },
]
```

`msspline`, `mssplinearea` and `msstepline` take the data of a [multi-series chart](/docs/charts/multi-series), even for one line:

```js
categories: [{ category: [{ label: "2024" }, { label: "2026" }] }],
dataset: [{ seriesName: "World record", data: [{ value: 6.26 }, { value: 6.31 }] }],
```

To turn a line chart into a curve, change `type` from `line` to `spline`, or from `msline` to `msspline`. The settings for [lines and points](/docs/customization/columns-lines-and-markers) work the same way in both.

An entry without a `value` breaks a curve or a step line. Set `connectNullData` to `1` to join it:

- A spline then curves across the gap.
- A step line holds the last value until the next one.

[Missing values](/docs/data/missing-values) explains when a joined gap is fair.

## Know what a spline draws between points

A spline goes through every one of your points. Between two points, the curve doesn't rise above the higher one or fall below the lower one, so it never shows a peak that isn't in your data. FusionCharts sets how round the curve is, and there is no setting for it.

A `splinearea` fills the space under the curve. Start its axis at zero, as for any [area chart](/docs/charts/line-and-area#where-the-axis-of-a-line-chart-starts).

## Choose which way the steps go

`useForwardSteps` says which end of a step the value belongs to:

| `useForwardSteps` | A value holds | Use it when the label is |
| --- | --- | --- |
| `1`, the default | From its label to the next one | The moment of the change |
| `0` | From the label before up to its own | The end of a period, such as a meter you read at the end of the month |

In the chart below, the world record of 2020 stays in place until 2022, where the line jumps to the next record. Turn off "Value holds until the next label", and the jump comes at 2020.

```js example title="Pole vault records" try="Upright pieces = drawVerticalJoins: 0|1" try="Value holds until the next label = useForwardSteps: 0|1"
{
  type: "msstepline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Men's pole vault records at the end of each year",
      numberSuffix: " m",
      yAxisMinValue: 5.9,
      yAxisMaxValue: 6.4,
      drawVerticalJoins: 1,
      useForwardSteps: 1,
    },
    categories: [
      {
        category: [
          { label: "2014" }, { label: "2016" }, { label: "2018" }, { label: "2020" },
          { label: "2022" }, { label: "2024" }, { label: "2026" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "World record",
        data: [
          { value: 6.16 }, { value: 6.16 }, { value: 6.16 }, { value: 6.18 },
          { value: 6.21 }, { value: 6.26 }, { value: 6.31 },
        ],
      },
      {
        seriesName: "Olympic record",
        data: [
          { value: 5.97 }, { value: 6.03 }, { value: 6.03 }, { value: 6.03 },
          { value: 6.03 }, { value: 6.25 }, { value: 6.25 },
        ],
      },
    ],
  },
}
```

`drawVerticalJoins: 0` leaves out the upright pieces. The flat pieces then stand alone, which shows that there were no values in between. It also helps when several step lines cross.

```settings msstepline
drawVerticalJoins
useForwardSteps
lineThickness
drawAnchors
anchorAlpha
```

## Show small changes in a spline

When all values are positive, the axis of a spline chart starts at zero. That turns a small change in a large number into a flat line. Set `setAdaptiveYMin` to `1` to start the axis near the lowest value. Turn the setting off below to see the difference.

```js example title="Distance from Earth to the Sun" height=360 try="Axis starts near the lowest value = setAdaptiveYMin: 0|1"
{
  type: "spline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Distance from Earth to the Sun in 2026",
      yAxisName: "Million km",
      setAdaptiveYMin: 1,
      paletteColors: "#F0722A",
    },
    data: [
      { label: "Jan", value: 147.1 },
      { label: "Feb", value: 147.4 },
      { label: "Mar", value: 148.2 },
      { label: "Apr", value: 149.5 },
      { label: "May", value: 150.7 },
      { label: "Jun", value: 151.7 },
      { label: "Jul", value: 152.1 },
      { label: "Aug", value: 151.8 },
      { label: "Sep", value: 151 },
      { label: "Oct", value: 149.8 },
      { label: "Nov", value: 148.5 },
      { label: "Dec", value: 147.5 },
    ],
  },
}
```

With the setting on, readers see that Earth is closest to the Sun in January and farthest away in July. When you cut the axis like this, say so in the caption or in the name of the axis.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" on a step line | Use `categories` and `dataset`, even for one line |
| "Chart type not supported" | For `msstepline`, load `fusioncharts/powercharts` as well |
| A line that jumps one label too early | Set `useForwardSteps` to `1` |
| A nearly flat curve | Set `setAdaptiveYMin` to `1` |
| An axis that starts a little below zero | Keep it. When a curve touches zero between two higher values, the chart leaves room under it |
| Readers who take the curve for measurements | Set `anchorAlpha` to `100` to show the points, or use a straight line |

## Related

```tiles
- [Spline demo](/demos/charts/spline) One smooth line with its code in every framework.
- [Step line demo](/demos/charts/stepped-line) World and Olympic records, step by step.
- [All spline settings](/docs/api/settings/spline) Every setting, by the part of the chart it changes.
- [All step line settings](/docs/api/settings/msstepline) The same list for steps.
```
