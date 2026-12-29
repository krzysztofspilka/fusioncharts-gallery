---
title: Values
line: Write the numbers on the chart
search: Show data values on a chart, and place them
description: Write the numbers on a chart's columns, lines or slices, choose their place, and replace one with your own text.
---

Write the numbers on a chart, choose their place, or replace one with your own text. The setting that turns them on is `showValues`.

Show values where the exact number matters, or where readers can't use a mouse, such as in a printed report. Leave them off when the chart has many points. The tooltip shows each number too.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`, unless the text names a series or an entry.

## Show the values

`showValues: 1` writes each number on the chart. With the Nova themes, most charts have it off, and pie and doughnut charts have it on. Other themes can differ, so set `showValues` when it matters.

```js example title="How long each season lasts" height=400 try="Values = showValues: 0|1" try="Inside = placeValuesInside: 0|1"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How long each season lasts",
      subCaption: "Northern half of the Earth, 2026 to 2027",
      numberSuffix: " days",
      decimals: 1,
      showValues: 1,
      placeValuesInside: 0,
      yAxisMaxValue: 150,
      showYAxisValues: 0,
      paletteColors: "#1FBD87,#C99A1E,#F0722A,#3E92F0",
    },
    data: [
      { label: "Spring", value: 92.73 },
      { label: "Summer", value: 93.65 },
      { label: "Autumn", value: 89.86 },
      { label: "Winter", value: 88.98 },
    ],
  },
}
```

In this example, `showYAxisValues: 0` hides the numbers of the axis, because every bar shows its own. Do this only on a chart with few bars.

The values follow the [number settings](/docs/customization/numbers). Here `numberSuffix` adds the word "days", and `decimals` keeps one digit after the point.

### When to use values

| Your chart | Values or not |
| --- | --- |
| Up to about ten columns | Yes, and you can hide the axis |
| One line with many points | Only on the first and the last point, or on the highest |
| Several lines | No, use the [cross line](/docs/customization/crosshair) |
| Stacked columns | Yes, if the parts are tall enough. Else only the total |
| Pie and doughnut | Yes, because slices are hard to compare without them |

## Choose where the values go

The setting for the place depends on the type of the chart:

| Chart | Setting | What it does |
| --- | --- | --- |
| Columns and bars | `placeValuesInside: 1` | Puts the values at the inner end of the column |
| Columns | `rotateValues: 1` | Turns them, for narrow columns |
| Lines and areas | `valuePosition: "above"` | Sits over the point. `below` and `auto` work as well |
| Pie and doughnut | `valuePosition: "inside"` | Moves them into the slices |

A value above the tallest column needs free space. Without it, the chart moves the value into the column. To keep all values on top, raise `yAxisMaxValue`.

A value inside a column is written on the color of the column. If it is hard to read, set `valueFontColor` to white. `textOutline: 1` also draws a thin edge around each digit. Use it when the columns have different colors.

The chart doesn't leave out values that touch each other. When the columns get narrow, turn the numbers with `rotateValues: 1`, or shorten them with the [number settings](/docs/customization/numbers).

## Show values for one series or one point

`showValues` also works on a series, and `showValue` works on a single entry. Use them to show only the first and the last value of a line:

```js example title="Wind and solar power worldwide" height=400
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wind and solar in the world's electricity",
      numberSuffix: "%",
      yAxisMaxValue: 20,
      lineThickness: 4,
      valueFontSize: 15,
      paletteColors: "#1FBD87",
    },
    data: [
      { label: "2016", value: 5.2, showValue: 1 },
      { label: "2018", value: 7 },
      { label: "2020", value: 9.2 },
      { label: "2022", value: 11.9 },
      { label: "2024", value: 15.1, showValue: 1, valueFontColor: "#F0722A" },
    ],
  },
}
```

This line shows two numbers, one at each end. The last value has its own color, because `valueFontColor` also works on a single entry.

To leave out one number instead, set `showValues: 1` on the chart and `showValue: 0` on that entry.

## Totals and percentages on stacked charts

In a stacked chart, each part of a column has a value, and the whole column has a total. Two settings change what readers see:

- `showSum: 1` writes the total above each column.
- `stack100Percent: 1` makes all columns equally high, and the values become percentages.

```js example title="Teeth of four animals" height=420 try="Total = showSum: 0|1" try="Percentages = stack100Percent: 0|1"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Which teeth they have",
      showValues: 1,
      showSum: 1,
      stack100Percent: 0,
      decimals: 0,
      minPlotHeightForValue: 18,
    },
    categories: [
      { category: [{ label: "Human" }, { label: "Dog" }, { label: "Cat" }, { label: "Pig" }] },
    ],
    dataset: [
      { seriesName: "Incisors", data: [{ value: 8 }, { value: 12 }, { value: 12 }, { value: 12 }] },
      { seriesName: "Canines", data: [{ value: 4 }, { value: 4 }, { value: 4 }, { value: 4 }] },
      { seriesName: "Premolars", data: [{ value: 8 }, { value: 16 }, { value: 10 }, { value: 16 }] },
      { seriesName: "Molars", data: [{ value: 12 }, { value: 10 }, { value: 4 }, { value: 12 }] },
    ],
  },
}
```

`minPlotHeightForValue` leaves out values that don't fit in their part of the column. Set it a little higher than the text. The tooltip still shows those values. A bubble chart has the same setting under the name `minRadiusForValue`.

The total counts only the series on the chart. When a reader hides a series with a click on the legend, the numbers above the columns change too.

`showPercentValues` chooses between numbers and percentages, whatever the height of the columns:

- `showPercentValues: 1` writes percentages on columns with their real height.
- `showPercentValues: 0` writes the real numbers on columns stretched to 100%.

## Values on a pie or doughnut chart

With the Nova themes, a pie chart writes the name and the percentage beside each slice. To show the numbers from your data instead, set `showPercentValues` to `0`. The number and the name are one label, so the [label settings](/docs/customization/labels) set its font.

`valuePosition: "inside"` moves the percentages into the slices. `showLabels: 0` removes the names beside the slices, so the pie gets larger. The legend still has the names.

```js example title="Percentages in the slices" height=400 try="Values = valuePosition: inside|outside" try="Smallest slice with a value = minAngleForValue: 0|20"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the universe is made of",
      paletteColors: "#8A6EFF,#F0722A,#1FBD87",
      valuePosition: "inside",
      minAngleForValue: 0,
      showLabels: 0,
      decimals: 1,
      labelFontSize: 15,
      labelFontColor: "#1E1B3A",
    },
    data: [
      { label: "Dark energy", value: 68.3 },
      { label: "Dark matter", value: 26.8 },
      { label: "Ordinary matter", value: 4.9 },
    ],
  },
}
```

A thin slice has no room for a number. `minAngleForValue` leaves out the value of every slice that is narrower than that many degrees. A full circle has 360 degrees, so `20` drops slices below about 5.6%. The legend still shows the number.

## Write your own text

`displayValue` replaces one number with your own text. Use it for a note, or for a number that you formatted yourself.

```js
data: [
  { label: "Monday", value: 412 },
  { label: "Tuesday", value: 655, displayValue: "Record day" },
]
```

Three rules apply to `displayValue`:

- The text appears only where the value would. If the values are off, add `showValue: 1` to the same entry.
- `<br>` starts a new line.
- Placeholders such as `$label` don't work here. They work in [tooltips](/docs/customization/tooltips).

On a pie chart, `displayValue` replaces the name as well as the number. To keep both, write both into the text.

To change the unit or the decimals of every value, use the [number settings](/docs/customization/numbers) instead.

## Style the values

The settings for the look of the values start with `value`:

```js
chart: {
  showValues: 1,
  valueFontSize: 14,
  valueFontColor: "#FFFFFF",
  valueBgColor: "#8A6EFF",
  valueBorderRadius: 4,
}
```

This code writes white numbers on purple boxes with round corners. Use a box where a value is on a line or on a picture. On plain columns, leave it out.

`valueFontColor` and `valueBgColor` also work on a single entry of the data. Use them to highlight one number.

## Common problems

| What you see | What to do |
| --- | --- |
| No values at all | Set `showValues` to `1` |
| `displayValue` has no effect | Values are off. Add `showValue: 1` to that entry |
| Values touch each other | Set `rotateValues` to `1`, or show fewer of them |
| The tallest column has its value inside | Raise `yAxisMaxValue` to make room above it |
| Some values are missing in a stacked chart | `minPlotHeightForValue` hides them. Set a lower number |
| `5210` is written as 5.21K | Set `formatNumberScale` to `0` |

## All value settings

```settings column2d
showValues
placeValuesInside
rotateValues
minPlotHeightForValue
valuePadding
valueFont
valueFontSize
valueFontColor
valueFontBold
valueBgColor
valueBorderColor
valueBorderRadius
textOutline
```

On single entries in the data:

```settings column2d data
showValue
displayValue
valueFontColor
valueBgColor
```

## Related

```tiles
- [Number formats](/docs/customization/numbers) Units, decimals, and K and M for large numbers.
- [Labels](/docs/customization/labels) The names under the columns and around the pie.
- [Tooltips](/docs/customization/tooltips) Show the value when someone points at it.
```
