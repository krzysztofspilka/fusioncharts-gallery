---
title: Several series
line: Compare several series over time
search: Compare several time series in one chart
description: Compare several series on one FusionStock chart. Draw them on one axis, stack them, or give each number its own panel.
---

A FusionStock chart can draw several series, such as the prices of five currencies. All series share one time axis and zoom together. Each one gets its own color and an entry in the legend.

This page shows how to draw several series from your rows. The settings depend on the shape of the rows, and on whether the numbers share a unit. For one series, see [Your first time series](/docs/fusionstock/first-chart).

The chart below compares five currencies. Click a name in the legend to hide its line, and point at the chart to read all five values of a day.

```js example title="Currencies against the dollar" height=540 try="Type = dataSource.yAxis.0.plot.type: line|smooth-line|step-line"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Currency", type: "string" },
    { name: "Change", type: "number" },
  ],
  // Each row: ["2026-01-05", "Euro", -0.89]
  data: "currencies-2026.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#8A6EFF,#F0507A,#1FBD87,#F0722A" },
    caption: { text: "Five currencies against the dollar in 2026" },
    subcaption: { text: "Change since 2 January, week by week" },
    series: "Currency",
    yAxis: [
      {
        plot: { value: "Change", type: "line" },
        title: "Change",
        format: { suffix: "%" },
      },
    ],
  },
}
```

`series: "Currency"` tells the chart to draw a line for each different name in that column. The numbers are changes in percent since 2 January, so all lines share one scale. With the prices themselves, the yen would be far away from the others.

## Choose how to combine them


| Your numbers | What to do |
| --- | --- |
| Same unit, one long column with a name beside each number | [Name that column in `series`](#split-one-column-by-another) |
| Same unit, one column for each line | [List the columns in `plot`](#one-column-for-each-line) |
| Parts of a total | [Stack them](#stack-series) as areas or columns |
| Different units | [A panel for each](#one-panel-for-each-number) |
| Two units that readers compare directly | [Two axes on one panel](#two-units-on-one-panel) |

Draw about five lines on one axis at most, so that readers can tell the colors apart. If you have more, [hide some of them](#the-legend) at the start, or draw a panel for each group.

## Split one column by another

Use `series` when your rows are long: one row for each date and name, as a database returns them. `series` takes the name of the text column, and the chart draws a line for each different text in it.

| Date | Currency | Change |
| --- | --- | --- |
| 2025-12-29 | Euro | 0 |
| 2026-01-05 | Euro | -0.89 |
| 2026-01-05 | Pound | -0.5 |

The colors come from `paletteColors`, in the order in which the names first appear in the rows. To keep the color of a name the same, always send the names in the same order.

A series doesn't need a row for every date. Where a row is missing, the line has a gap, and the tooltip leaves the series out.

## One column for each line

Use a list in `plot` when your rows are wide: one row for each date, with a column for each line. A spreadsheet often looks like this. Leave out `series`.

| Month | Wind | Solar |
| --- | --- | --- |
| 2025-01 | 15.7 | 1.6 |
| 2025-02 | 9.5 | 3 |

```js example title="Wind and solar in Germany" height=460 try="Type = dataSource.yAxis.0.plot.1.type: line|column|area"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Wind", type: "number" },
    { name: "Solar", type: "number" },
  ],
  data: [
    ["2025-01", 15.7, 1.6], ["2025-02", 9.5, 3], ["2025-03", 8.4, 6.9],
    ["2025-04", 6.9, 9], ["2025-05", 9.7, 10.2], ["2025-06", 10.5, 10.5],
    ["2025-07", 7.7, 9.1], ["2025-08", 7.2, 9.7], ["2025-09", 12.1, 6.4],
    ["2025-10", 16.6, 3.6], ["2025-11", 12.7, 2.2], ["2025-12", 15.9, 1.5],
  ],
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#F0B429" },
    caption: { text: "Wind and sun take turns in Germany" },
    subcaption: { text: "Electricity fed into the grid, 2025" },
    yAxis: [
      {
        plot: [
          { value: "Wind", type: "line" },
          { value: "Solar", type: "line" },
        ],
        title: "Generation",
        format: { suffix: " TWh" },
      },
    ],
  },
}
```

The legend shows the column names from the schema, so write them as readers should see them. In a list, each line can have a type of its own, which `series` can't do. The buttons change the type of "Solar" only. [Plot types](/docs/fusionstock/plot-types#mix-types-on-one-chart) has more about mixed charts.

## Stack series

Columns and areas with a `series` stack by default, so their height is the total. Lines never stack.

Stack only the parts of one whole, such as the sources of a country's electricity. The top edge shows the total, and the thickness of each layer shows one part.

```js example title="Power in the UK, stacked" height=540 try="Type = dataSource.yAxis.0.plot.type: area|column|line"
{
  type: "timeseries",
  schema: [
    { name: "Year", type: "date", format: "%Y" },
    { name: "Source", type: "string" },
    { name: "Power", type: "number" },
  ],
  data: "uk-power.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0507A,#F0722A,#8A6EFF,#1FBD87" },
    caption: { text: "Four sources of electricity in the UK" },
    series: "Source",
    yAxis: [
      {
        plot: { value: "Power", type: "area" },
        title: "Generation in a year",
        format: { suffix: " TWh" },
      },
    ],
  },
}
```

The tooltip of a stack starts with the total. Click "Gas" in the legend to take it out of the total. To compare the sources with each other, switch to lines. In a stack, only the lowest layer has a flat base, so the others are hard to compare.

To put columns side by side instead, name the text column in `group` and leave out `series`.

```js
yAxis: [{ plot: { value: "Power", type: "column", group: "Source" } }],
```

Columns side by side need more width than a stack. Use them for a few names and a few dates.

## One panel for each number

Numbers in different units need different axes. Give each number its own entry in `yAxis`, and the chart draws a panel for each one, one above the other. All panels share the time axis and zoom together.

This chart shows how far away the Moon is, how much of its disk is lit and how high it stands in the sky.

```js example title="Three things about the Moon" height=600
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Distance", type: "number" },
    { name: "Lit", type: "number" },
    { name: "Height", type: "number" },
  ],
  data: "moon.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#C99A1E,#F0507A" },
    caption: { text: "The Moon from October 2024 to April 2025" },
    yAxis: [
      { plot: { value: "Distance", type: "line" }, title: "Distance", format: { suffix: " km" } },
      { plot: { value: "Lit", type: "area" }, title: "Disk lit", format: { suffix: "%" } },
      { plot: { value: "Height", type: "line" }, title: "Declination", format: { suffix: "°" } },
    ],
  },
}
```

Readers can follow one day from top to bottom. At full moon, the area in the middle reaches 100%, and the line above it shows the distance on that day. The chart has one navigator for all panels.

`series` works with panels too. Each panel then shows all the names, and a click in the legend hides a name in every panel.

These settings of the `chart` object arrange the panels.

| Setting | What it does |
| --- | --- |
| `canvasHeightProportion` | The heights of the panels, from top to bottom. `"2:1:1"` makes the first as tall as the other two together |
| `interCanvasSpace` | The space between two panels, in pixels |
| `multiCanvasTooltip` | `0` shows only the values of the panel under the pointer. By default the tooltip has the values of every panel |

Add about 120 to 150 pixels to the height of the chart for each panel.

## Two units on one panel

To compare how two numbers in different units move, put them on one panel. Set `chart.multiCanvas` to `0`, and all the axes share one panel. The first axis is on the left and the second one on the right.

The buttons show the same data on one panel and on two.

```js example title="Euro and yen, one panel or two" height=480 try="Panels = multiCanvas: 0|1"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Euro", type: "number" },
    { name: "Yen", type: "number" },
  ],
  data: "euro-yen.json",
  dataSource: {
    chart: { theme: "nova-light", multiCanvas: 0, paletteColors: "#8A6EFF,#F0722A" },
    caption: { text: "Euro and yen against the dollar" },
    yAxis: [
      { plot: "Euro", title: "US dollars for one euro", format: { prefix: "$" } },
      { plot: "Yen", title: "Yen for one dollar", format: { prefix: "¥" } },
    ],
  },
}
```

> [!WARNING]
> The point where two lines cross means nothing when they are on two axes, as it depends on the scales. Say in the caption or the text what readers should compare.

Write the unit in the title of each axis, as this chart does, so that readers can match a line to its axis. For three or more units, use a panel for each number.

## The legend

The legend is under the chart by default. A click on an entry hides its line, and another click brings it back. The axis and the navigator adjust each time.

This legend stands on the right, and starts with one series hidden:

```js
legend: {
  position: "right",
  alignment: "middle",
  item: [{ value: "Nuclear", initiallyHidden: true }],
}
```

| Setting | Values |
| --- | --- |
| `position` | `"bottom"`, `"top"`, `"left"` or `"right"` |
| `alignment` | `"start"`, `"middle"` or `"end"` of that side |
| `item` | Settings for one entry, found by its name in `value` |

On the right or the left, the legend takes width from the plot. Use these sides for long lists on wide screens, and `"bottom"` on a phone.

Candles and price bars have no entry in the legend. To hide the legend of a chart with one line, set `chart.showLegend: 0`. To run your own code on a click in the legend, see [Events and methods](/docs/fusionstock/events-and-methods).

## Common problems

| What you see | What to do |
| --- | --- |
| One line where there should be several | The chart shows the average of all names. Name the text column in `series` |
| A panel for each line instead of one | Put the columns into one `plot` list. Each entry of `yAxis` is a panel |
| Two flat lines | Their sizes are far apart. Give each its own panel, or draw the change in percent |
| A dip in a stack | One series has no row for that date. Add the row, with `0` if there was nothing |
| The total of a stack leaves out values below zero | A stack adds up only the values above zero. Use columns side by side for gains and losses |
| The same name twice in the legend | The names differ in the rows, such as `Gas` and `gas` |

## Related

```tiles
- [Plot types](/docs/fusionstock/plot-types) Lines, columns, candles and ranges.
- [Axes](/docs/fusionstock/axes) Dates, units, limits and skipped days.
- [Data engine](/docs/fusionstock/data-engine) Turn rows into columns with a pivot.
- [Events and methods](/docs/fusionstock/events-and-methods) Run your code on a click in the legend.
```
