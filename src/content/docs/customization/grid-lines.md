---
title: Grid lines
line: Choose the lines behind the data
search: Style or remove the grid lines of a chart
description: Choose how many lines cross a chart, style or remove them, color the bands between them, and mark the zero line.
---

Choose how many lines cross a chart, and how they look. Grid lines are the thin lines behind the data. They help readers find the value of a column that is far from the axis.

Change the grid lines when a small chart has too many, or when readers need to read numbers from a tall one. If every column shows its value, you can remove them. To mark one value, such as a goal, use a [trend line](/docs/customization/trend-lines) instead.

You need a chart with axes on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`, unless the text names an entry of the data.

## Choose how many lines

`numDivLines` sets how many lines cross the chart, and `0` removes them. The settings for their look start with `divLine`.

```js example title="A year in Qiqihar, China" height=420 try="Grid lines = numDivLines: 0|3|8" try="Dashed = divLineDashed: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "A year in Qiqihar, China",
      subCaption: "Average temperature",
      numberSuffix: " °C",
      numDivLines: 3,
      divLineColor: "#8A6EFF",
      divLineAlpha: 40,
      divLineThickness: 1,
      divLineDashed: 1,
      zeroPlaneColor: "#8A6EFF",
      zeroPlaneThickness: 2,
      paletteColors: "#3E92F0,#1FBD87,#F0722A,#F0507A,#C99A1E,#12C0DE",
    },
    data: [
      { label: "Jan", value: -17.9 },
      { label: "Mar", value: -3.2 },
      { label: "May", value: 15.6 },
      { label: "Jul", value: 23.8 },
      { label: "Sep", value: 15.3 },
      { label: "Nov", value: -6 },
    ],
  },
}
```

The chart may draw a few more or fewer lines than you ask for, because it prefers round steps such as 10 and 20.

To get the exact number, set `adjustDiv` to `0` and set both ends of the axis. Without the ends, the steps can be odd numbers, such as 8 and 16:

```js
chart: {
  yAxisMinValue: 0,
  yAxisMaxValue: 60,
  numDivLines: 5,
  adjustDiv: 0,
}
```

Five lines divide 60 into six parts, so each step is 10. The number of steps is always one more than the number of lines.

### How many lines to use

| Your chart | Grid lines |
| --- | --- |
| Values are written on the columns | None, with `numDivLines: 0` |
| A small chart in a dashboard | Two or three |
| A normal chart | Leave it to the chart |
| A tall chart that people read numbers from | Six to nine |

With `numDivLines: 0`, one line stays at the top of the scale and one at the bottom, with their numbers. `showYAxisValues: 0` hides the numbers. [Axes](/docs/customization/axes) covers them.

## Mark the zero line

When values go below zero, the chart draws a line at zero, as in [A year in Qiqihar](#choose-how-many-lines). It separates the values above zero from those below. Make it a little stronger than the other lines:

| Setting | What it does |
| --- | --- |
| `zeroPlaneColor` | The color of the line |
| `zeroPlaneThickness` | Its width in pixels |
| `zeroPlaneAlpha` | How solid it is, from 0 to 100 |
| `showZeroPlane: 0` | Removes the line |
| `showZeroPlaneValue: 0` | Removes the `0` beside it |

When all values are above zero, the chart has no zero line, and these settings do nothing.

## Color the bands between lines

Bands fill every other space between two grid lines. Use them on a wide chart, where readers follow a value over a long distance. `showAlternateHGridColor: 1` turns them on. A low `alternateHGridAlpha` makes the color work on light and dark pages:

```js example title="Sunshine in Abisko, Arctic Sweden" height=400 try="Bands = showAlternateHGridColor: 0|1" try="Upright lines = numVDivLines: 0|4|10"
{
  type: "area2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hours of sunshine a month in Abisko, Sweden",
      showAlternateHGridColor: 1,
      alternateHGridColor: "#8A6EFF",
      alternateHGridAlpha: 10,
      numVDivLines: 0,
      paletteColors: "#F0722A",
      plotFillAlpha: 50,
    },
    data: [
      { label: "Jan", value: 0 },
      { label: "Feb", value: 38 },
      { label: "Mar", value: 124 },
      { label: "Apr", value: 173 },
      { label: "May", value: 226 },
      { label: "Jun", value: 232 },
      { label: "Jul", value: 217 },
      { label: "Aug", value: 161 },
      { label: "Sep", value: 102 },
      { label: "Oct", value: 64 },
      { label: "Nov", value: 3 },
      { label: "Dec", value: 0 },
    ],
  },
}
```

The number of bands depends on the grid lines. More lines give thinner bands, and `numDivLines: 0` gives none.

## Add upright lines

Upright lines connect a point with its label. Use them on line and area charts with many points. `numVDivLines` sets how many there are, spread evenly from left to right. The example with the bands has buttons for them.

To put a line at every point, set `numVDivLines` to the number of points minus two. For 12 points that is `10`, because the two ends need no line.

The settings for the look of upright lines start with `vDivLine`, such as `vDivLineColor`. `showAlternateVGridColor: 1` adds upright bands.

Scatter and bubble charts have numbers on the x-axis too, so their upright lines follow the steps of that axis. They also have an upright zero line, with settings such as `vZeroPlaneColor`.

## Separate groups with a line

A separator is an upright line between two columns. Use it when the columns form groups, such as this year and last year. Put an entry with `vLine` between two others in your data. `label` adds a text:

```js example title="Moons of two planets" height=400 try="Dashed = dataSource.data.4.dashed: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest moons of Jupiter and Saturn",
      subCaption: "Diameter in kilometers",
      formatNumberScale: 0,
      labelDisplay: "rotate",
      paletteColors: "#8A6EFF,#F0722A,#C99A1E,#3E92F0,#1FBD87,#F0507A,#12C0DE",
    },
    data: [
      { label: "Ganymede", value: 5262 },
      { label: "Callisto", value: 4821 },
      { label: "Io", value: 3643 },
      { label: "Europa", value: 3122 },
      { vLine: 1, label: "Saturn's moons", labelPosition: 0, labelHAlign: "left", color: "#8A6EFF", dashed: 1 },
      { label: "Titan", value: 5150 },
      { label: "Rhea", value: 1527 },
      { label: "Iapetus", value: 1469 },
    ],
  },
}
```

The first four columns belong to Jupiter, and the last three to Saturn. The line separates the two groups without a legend. These settings go on the `vLine` entry:

| Setting | What it does |
| --- | --- |
| `label` | The text on the line |
| `labelPosition` | Its height on the line, from `0` at the top to `1` at the bottom |
| `labelHAlign` | The side of the line the text starts at, such as `left` |
| `linePosition` | Moves the line between its two neighbors, where `0` is the left one |
| `color`, `thickness`, `dashed` | The look of the line |
| `showOnTop: 1` | Draws the line over the columns |

In a chart with several series, put the entry into the `category` list, between two labels. On a bar chart, the separator goes from left to right between two bars.

A separator marks a place between two columns. To mark a value, such as a goal of 5,000, use a [trend line](/docs/customization/trend-lines).

## Common problems

| What you see | What to do |
| --- | --- |
| More or fewer lines than you asked for | Set `adjustDiv` to `0` for the exact number |
| Odd steps such as 8 and 16 beside the lines | Set the ends of the axis yourself, or remove `adjustDiv: 0` |
| Lines are left with `numDivLines: 0` | They mark the ends of the scale. Hide them with `divLineAlpha: 0` |
| Upright lines miss the points | Set `numVDivLines` to the number of points minus two |
| No line at zero | All values are above zero. Use a [trend line](/docs/customization/trend-lines) at `0` |
| The separator is missing | Put the `vLine` entry between two others, not in the `chart` object |

## All grid line settings

```settings column2d
numDivLines
adjustDiv
divLineColor
divLineThickness
divLineAlpha
divLineDashed
divLineDashLen
divLineDashGap
showAlternateHGridColor
alternateHGridColor
alternateHGridAlpha
zeroPlaneColor
zeroPlaneThickness
zeroPlaneAlpha
```

The settings for upright lines work on line, area and scatter charts:

```settings line
numVDivLines
vDivLineColor
vDivLineThickness
vDivLineAlpha
vDivLineDashed
showAlternateVGridColor
alternateVGridColor
alternateVGridAlpha
```

## Related

```tiles
- [Axes](/docs/customization/axes) Set where the axis starts and ends, and name it.
- [Trend lines and zones](/docs/customization/trend-lines) Draw a line at a value that matters.
- [Columns, lines and markers](/docs/customization/columns-lines-and-markers) Style what is drawn on top of the grid.
```
