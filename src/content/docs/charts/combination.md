---
title: Combination charts
line: Columns and lines in one chart
search: Combination charts with one or two y-axes
description: Draw columns and lines in one chart, on one y-axis or on two, for numbers that belong together but differ in kind.
---

A combination chart is a [multi-series chart](/docs/charts/multi-series) in which each series has its own shape, such as columns with a line. Some types also have two y-axes, so one chart can show two units.

Use a combination chart when two sets of numbers explain each other, such as an amount and its rate. Don't use it for series of the same kind with the same unit. A multi-series chart is easier to read there.

The chart below shows how many electric cars were sold in Norway, and what share of all new cars that was. Change the shape of the share, or move the end of its axis.

```js example title="Electric cars in Norway" height=420 try="Share drawn as = dataSource.dataset.1.renderAs: line|spline|area|column" try="Share axis ends at = sYAxisMaxValue: 100|200"
{
  type: "mscombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "New electric cars in Norway",
      pYAxisName: "Cars",
      sYAxisName: "Share of new cars",
      numberSuffix: "K",
      sNumberSuffix: "%",
      sYAxisMaxValue: 100,
    },
    categories: [
      {
        category: [
          { label: "2020" }, { label: "2021" }, { label: "2022" },
          { label: "2023" }, { label: "2024" }, { label: "2025" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Cars",
        data: [{ value: 77 }, { value: 114 }, { value: 138 }, { value: 105 }, { value: 114 }, { value: 172 }],
      },
      {
        seriesName: "Share of new cars",
        renderAs: "line",
        parentYAxis: "S",
        data: [{ value: 54.3 }, { value: 64.5 }, { value: 79.3 }, { value: 82.4 }, { value: 88.9 }, { value: 95.9 }],
      },
    ],
  },
}
```

Two settings on the second series put it on the right axis. `renderAs` draws it as a line, and `parentYAxis: "S"` measures it on the right. When you change `sYAxisMaxValue`, only the line moves.

## When to use a combination chart

| Your data | Use |
| --- | --- |
| Two sets of numbers that explain each other | A combination chart |
| Series of the same kind and with the same unit | A [multi-series chart](/docs/charts/multi-series) |
| Three units or more | A [chart with several axes](/docs/charts/multi-axis) |
| A count for each cause, and the running total in percent | A [Pareto chart](/docs/charts/pareto), which works out the line for you |
| One fixed target for all columns | A column chart with a [trend line](/docs/customization/trend-lines) |
| Many points in time | [FusionStock](/docs/fusionstock/several-series), which can stack two plots above each other |

## Build a combination chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). All combination types are in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `mscombi2d` when all numbers have the same unit.
2. Write the labels once, in `categories`.
3. Add one `dataset` entry for each series. Give it a `seriesName` and its values in `data`, in the order of the labels.
4. Set `renderAs` on each entry to pick its shape. Without `renderAs`, a series is drawn as columns.
5. In `dataSource.chart`, name the axis with `yAxisName`, and set `theme` to `nova-light`.

This program follows the five steps. The columns count the chicks of the kākāpō, a rare parrot from New Zealand, and the line counts the whole population:

```js program title="A first combination chart"
{
  type: "mscombi2d",
  dataSource: {
    chart: {
      caption: "The kākāpō comeback",
      yAxisName: "Birds",
      theme: "nova-light",
    },
    categories: [{ category: [{ label: "2019" }, { label: "2022" }, { label: "2026" }] }],
    dataset: [
      { seriesName: "Chicks added", data: [{ value: 71 }, { value: 55 }, { value: 90 }] },
      { seriesName: "Population", renderAs: "line", data: [{ value: 213 }, { value: 252 }, { value: 325 }] },
    ],
  },
}
```

You should see three columns with a line above them, and both names in the legend. If you see a message in place of the chart, look it up under [common problems](#common-problems).

To give the second series an axis of its own, change `type` to `mscombidy2d` and add `parentYAxis: "S"` to its `dataset` entry.

## The parts of a combination chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a combination chart"
{
  type: "mscombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "New electric cars in Norway",
      pYAxisName: "Cars",
      sYAxisName: "Share of new cars",
      numberSuffix: "K",
      sNumberSuffix: "%",
      pYAxisMaxValue: 200,
      sYAxisMaxValue: 100,
      numDivLines: 3,
      drawAnchors: 1,
      anchorAlpha: 100,
    },
    categories: [
      { category: [{ label: "2022" }, { label: "2023" }, { label: "2024" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Cars", data: [{ value: 138 }, { value: 105 }, { value: 114 }, { value: 172 }] },
      {
        seriesName: "Share of new cars",
        renderAs: "line",
        parentYAxis: "S",
        data: [{ value: 79.3 }, { value: 82.4 }, { value: 88.9 }, { value: 95.9 }],
      },
    ],
  },
}
---
- 515,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 33,166 [Left axis name](/docs/customization/axes) What the first unit measures. The settings call this the primary axis.
- 33,62 [Left axis values](/docs/customization/numbers) They belong to the columns here.
- 727,128 [Right axis name](/docs/customization/axes) What the second unit measures. The settings call this the secondary axis.
- 724,62 [Right axis values](/docs/customization/numbers) They belong to the line here.
- 378,129 [Grid lines](/docs/customization/grid-lines) Both axes share them.
- 162,250 **Column** One value of the series on the left axis.
- 234,95 **Line** The series on the right axis.
- 618,74 [Point](/docs/customization/columns-lines-and-markers) One value of the line.
- 193,348 [Label](/docs/customization/labels) The name that a column and a point share.
- 512,389 [Legend](/docs/customization/legend) The name, the color and the shape of each series.
```

## Combination chart types

The name of a type says which shapes it draws. The letters `dy` in a name stand for two y-axes.

| Columns | One axis | Two axes |
| --- | --- | --- |
| Side by side | `mscombi2d` | `mscombidy2d` |
| Side by side, 3D | `mscombi3d`, `mscolumnline3d` | `mscombidy3d`, `mscolumn3dlinedy` |
| Stacked | `stackedcolumn2dline` | `stackedcolumn2dlinedy` |
| Stacked, 3D | `stackedcolumn3dline` | `stackedcolumn3dlinedy` |
| Stacked areas | | `stackedarea2dlinedy` |
| Groups of stacks | | `msstackedcolumn2dlinedy` |

Start with `mscombi2d` for one unit, and with `mscombidy2d` for two. In both, each series can have any shape. To scroll through many labels, use a [scroll chart](/docs/charts/scroll).

## Data for a combination chart

A combination chart takes `categories` and `dataset`, like every [multi-series chart](/docs/charts/multi-series). Two settings on each `dataset` entry are special to it:

| Setting | Values | What it does |
| --- | --- | --- |
| `renderAs` | `column`, `line`, `area`, `spline`, `splinearea` | Picks the shape. `spline` and `splinearea` are the smooth versions of a line and an area |
| `parentYAxis` | `"P"`, the default, or `"S"` | Picks the axis: `"P"` for the primary one on the left, `"S"` for the secondary one on the right |

```settings mscombidy2d dataset
seriesName
renderAs
parentYAxis
color
showValues
```

> [!WARNING]
> On a chart with two axes, a line without `parentYAxis: "S"` is measured on the left axis. The right axis is still drawn, with numbers that belong to no series.

## Mix three shapes on one axis

`mscombi2d` can draw all three shapes in one chart. The chart below shows the kākāpō from earlier seasons as an area and the new chicks as columns. The line is the sum of the two.

```js example title="The kākāpō comeback" height=420 try="Chart = type: mscombi2d|mscombi3d" try="Birds from earlier seasons = dataSource.dataset.0.renderAs: area|splinearea|column|line"
{
  type: "mscombi2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The kākāpō comeback, season by season",
      yAxisName: "Birds",
      areaOverColumns: 0,
      plotToolText: "$seriesName: <b>$dataValue</b>",
    },
    categories: [
      { category: [{ label: "2019" }, { label: "2022" }, { label: "2026" }] },
    ],
    dataset: [
      { seriesName: "Birds from earlier seasons", renderAs: "area", data: [{ value: 142 }, { value: 197 }, { value: 235 }] },
      { seriesName: "Chicks added", color: "#F0722A", data: [{ value: 71 }, { value: 55 }, { value: 90 }] },
      { seriesName: "Population after the season", renderAs: "line", color: "#8A6EFF", data: [{ value: 213 }, { value: 252 }, { value: 325 }] },
    ],
  },
}
```

The order of the `dataset` entries doesn't change which shape is in front. Lines are always on top, and areas are drawn over columns. Set `areaOverColumns` to `0` to draw the columns over the areas, as this chart does.

## Set up the right axis

In a type with two axes, most settings of the right axis start with `s`, for secondary. Settings of the left axis have the plain name, or start with `p`, for primary.

```settings mscombidy2d
pYAxisName
sYAxisName
pYAxisMaxValue
sYAxisMinValue
sYAxisMaxValue
sNumberPrefix
sNumberSuffix
setAdaptiveSYMin
syncAxisLimits
primaryAxisOnLeft
```

- `syncAxisLimits: 1` gives both axes the same range.
- `primaryAxisOnLeft: 0` swaps the sides of the two axes.

The two axes share their grid lines, and the left axis decides how many there are. That can leave odd steps on the right axis, such as 28.57%. For round steps on both sides, set the end of both axes, and the number of grid lines with `numDivLines`. With three grid lines, an axis to 200 has steps of 50, and an axis to 100% has steps of 25%.

A [trend line](/docs/customization/trend-lines) is measured on the left axis. Give it `parentYAxis: "S"` to measure it on the right. One chart can have a trend line for each side:

```js
trendLines: [
  {
    line: [
      { startValue: 100, displayValue: "100,000 cars" },
      { startValue: 50, displayValue: "Half of all cars", parentYAxis: "S" },
    ],
  },
],
```

## Keep two axes from misleading readers

Where two lines cross depends on how you set the axes, not on the data. On a chart with two axes:

- Name both axes, with their units.
- Start both axes at zero.
- End a percent axis at 100.

When readers only need the shape of each series, draw two charts under each other instead.

## Add a line to a stacked chart

The stacked types show what a total is made of, and a line can add a number that isn't part of it. Set `renderAs: "line"` on a series to take it out of the stack.

In the chart below, the two kinds of wins are stacked, and the line counts the draws. Turn on "Total wins" to see that the total leaves the draws out.

```js example title="Chess title matches" height=420 try="Chart = type: stackedcolumn2dline|stackedcolumn3dline" try="Total wins = showSum: 0|1"
{
  type: "stackedcolumn2dline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Games in the world chess championship",
      showSum: 0,
    },
    categories: [
      {
        category: [
          { label: "2012" }, { label: "2013" }, { label: "2014" }, { label: "2016" }, { label: "2018" },
          { label: "2021" }, { label: "2023" }, { label: "2024" }, { label: "2026" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "White wins",
        data: [
          { value: 2 }, { value: 1 }, { value: 4 }, { value: 1 }, { value: 0 },
          { value: 2 }, { value: 5 }, { value: 3 }, { value: 1 },
        ],
      },
      {
        seriesName: "Black wins",
        data: [
          { value: 0 }, { value: 2 }, { value: 0 }, { value: 1 }, { value: 0 },
          { value: 2 }, { value: 1 }, { value: 2 }, { value: 3 },
        ],
      },
      {
        seriesName: "Draws",
        renderAs: "line",
        data: [
          { value: 10 }, { value: 7 }, { value: 7 }, { value: 10 }, { value: 12 },
          { value: 7 }, { value: 8 }, { value: 9 }, { value: 9 },
        ],
      },
    ],
  },
}
```

A stacked type takes no other shape. A series with `spline` or `area` stays a column in the stack.

`msstackedcolumn2dlinedy` keeps its lines apart from the stacks. The [groups of stacks](/docs/charts/stacked#put-stacks-in-groups) go in `dataset`, and the lines go in `lineset`. The lines are measured on the right axis.

```js
dataset: [
  { dataset: [{ seriesName: "Gold", data: [{ value: 96 }] }, { seriesName: "Silver", data: [{ value: 60 }] }] },
],
lineset: [{ seriesName: "Share of all medals", data: [{ value: 13 }] }],
```

## Tooltip placeholders in a combination chart

One tooltip lists every series of a combination chart, and each number has the format of its own axis. In the stacked types, `$percentValue` and `$sum` work for the stacked series only. For a line, the tooltip prints those two words as plain text.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The data has the shape for one series. Put the labels in `categories` and the values in `dataset` |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| A line that lies flat at the bottom | The line is measured on the left axis. Add `parentYAxis: "S"` to its `dataset` entry |
| Every series drawn as columns | Move `renderAs` from `chart` into the `dataset` entry |
| Odd steps on the right axis, such as 28.57% | Set the end of both axes and `numDivLines`, as in [Set up the right axis](#set-up-the-right-axis) |
| An area that hides the columns | Set `areaOverColumns` to `0`, or make the fill lighter with `plotFillAlpha` |
| No chart after you set `plotFillAlpha` | Write its value as text, such as `"40"`. A plain number stops the chart from drawing |
| `$sum` as a word in the tooltip | It works for the stacked series only. Give the line a `plotToolText` of its own |

## Related

```tiles
- [Dual axis demo](/demos/charts/dual-axis) Columns and a line on two axes, with its code in every framework.
- [Combination demo](/demos/charts/combination-chart) Everything on one axis.
- [All combination settings](/docs/api/settings/mscombidy2d) Every setting, by the part of the chart it changes.
- [Axes](/docs/customization/axes) Limits, names and steps.
```
