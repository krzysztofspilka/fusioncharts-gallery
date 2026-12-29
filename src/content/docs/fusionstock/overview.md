---
title: How FusionStock works
line: Charts with a real time axis
search: How FusionStock draws time series data
description: FusionStock draws data with dates along a real time axis. Learn when to use it, and which settings a chart needs.
---

FusionStock is the part of FusionCharts for data with dates, such as prices or sensor readings. It has one chart type, `timeseries`, which draws your rows along a time axis, for example as lines or candles.

Use FusionStock when you have more points than fit on a screen, or when readers need to zoom from years to days. For a few named steps, such as twelve months, a [line chart](/docs/charts/line-and-area) is enough. [Another chart](#when-another-chart-is-better) may also suit your data better.

This page explains how a FusionStock chart works, for developers who are new to it. To build one now, go to [Your first time series](/docs/fusionstock/first-chart).

The chart below holds a value for almost every working day since January 2023. Drag either handle of the strip under the chart to zoom, and the line shows more detail.

```js example title="Yen for one dollar, day by day" height=440 try="Draw as = dataSource.yAxis.0.plot.type: area|line|column" try="Strip under the chart = dataSource.navigator.enabled: 0|1"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Yen", type: "number" },
  ],
  data: "dollar-yen.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "One dollar in yen" },
    subcaption: { text: "Noon rate in New York, 2023 to 2026" },
    yAxis: [
      {
        plot: { value: "Yen", type: "area" },
        title: "Yen for one dollar",
        format: { prefix: "¥" },
        min: 120,
      },
    ],
    navigator: { enabled: 1 },
  },
}
```

The `schema` says that the first column holds dates and the second one numbers. `yAxis` says which column to draw, and how. The chart adds the time axis and the strip under the chart without a setting.

## How the time axis differs

In a line chart, dates are names under the points, all the same distance apart. In a FusionStock chart, a date is a moment in time. A month without data takes up a month of space, and the axis changes from years to days as readers zoom.

A FusionStock chart can show a few milliseconds or several centuries.

## What is on the chart

The FusionStock pages use these names for the parts of a chart. Each name links to the page that covers it.

```js parts title="The parts of a time series" height=560
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Daylight", type: "number" },
  ],
  data: "tromso-daylight.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF" },
    caption: { text: "Daylight in Tromsø, Norway" },
    subcaption: { text: "Hours from sunrise to sunset, 2026" },
    yAxis: [
      {
        plot: { value: "Daylight", type: "line" },
        title: "Hours of daylight",
        format: { suffix: " h" },
        max: 30,
        referenceLine: [{ value: 12, label: "Half the day", style: { marker: { fill: "#1FBD87", stroke: "#1FBD87" } } }],
      },
    ],
    xAxis: {
      initialInterval: { from: "2026-02-01", to: "2026-11-15" },
      timeMarker: [
        {
          start: "2026-03-29",
          end: "2026-10-25",
          timeFormat: "%Y-%m-%d",
          label: "Summer time",
          type: "full",
          style: { marker: { fill: "#F0722A" } },
        },
      ],
    },
    dataMarker: [{ value: "Daylight", time: "2026-06-21", timeFormat: "%Y-%m-%d", identifier: "S", toolText: "Summer solstice" }],
  },
}
---
- 340,26 [Caption and subcaption](/docs/fusionstock/styles) What the chart shows, and for which period.
- 148,79 [Range buttons](/docs/fusionstock/time-navigator) A click shows the last months or years. The buttons depend on the length of your data.
- 540,79 [Calendar](/docs/fusionstock/time-navigator) The dates on screen. A click opens a calendar to choose the first and the last day.
- 30,163 [Value axis](/docs/fusionstock/axes#limits) Its title, its numbers and its grid lines.
- 330,176 [Plot](/docs/fusionstock/plot-types) Your data, here as a line.
- 432,135 [Data marker](/docs/fusionstock/markers-and-zones) An event at one point.
- 230,111 [Time marker](/docs/fusionstock/markers-and-zones) A period you shade.
- 740,254 [Reference line](/docs/fusionstock/markers-and-zones) A line at a fixed value, such as a goal.
- 215,379 [Time axis](/docs/fusionstock/axes#dates-on-the-time-axis) It switches between years, months, days and hours as readers zoom.
- 398,464 [Navigator](/docs/fusionstock/time-navigator) All your data in small. The window in it marks the part on screen.
- 682,452 [Handles](/docs/fusionstock/time-navigator) Drag one to zoom.
- 351,506 [Legend](/docs/fusionstock/several-series#the-legend) The color and the name of each series.
```

The two markers and the reference line need settings of their own. The other parts are on by default, and you can turn each one off.

## How your data reaches the chart

A FusionStock chart needs three things.

1. **The rows** are your data, as plain JSON. Each row holds a date and one or more numbers.
2. **The schema** names the columns, in the order of the rows, and says which one holds dates.
3. **The data source** says which columns to draw, and how.

The rows and the schema meet in a data table. You create the table in a data store, and hand it to the chart as `data`.

```js
const table = new FusionCharts.DataStore().createDataTable(data, schema);

const dataSource = {
  data: table,
  yAxis: [{ plot: "Yen" }],
};
```

A data table can also filter and group its rows. The result is a new table that you can draw, such as one country or the totals by month, and the first table stays as it was. [Data engine](/docs/fusionstock/data-engine) covers this. You don't need it for a first chart.

## One series, several, or several panels

The shape of your rows decides what kind of chart you get.

| Your rows hold | You write | The chart draws |
| --- | --- | --- |
| A date and a number | `plot: "Yen"` | One series |
| A date and a number, with a name | `series: "Currency"` beside `yAxis` | A series for each name |
| A date and several numbers | An entry in `yAxis` for each | A panel for each number, one above the other |

If you leave out `yAxis`, the chart draws every number column in a panel of its own. [Several series](/docs/fusionstock/several-series) has an example of each.

## Why the points change when you zoom

A FusionStock chart puts neighboring dates into one point when they don't all fit on the screen, and draws their average. The chart of the yen above holds 992 days. With all the dates on screen, one point stands for ten days. In a view of two months, each day has a point of its own.

So a point is often an average, and not a value from your data. For amounts that add up, such as rain or orders, set the sum instead. [Grouping by time](/docs/fusionstock/grouping) shows how to do that, and how to choose the length of each point.

The [chart with half a million points](/demos/charts/half-a-million-points) is a live example with a long history.

## What differs from the other charts

Most settings of the `chart` object don't work in a FusionStock chart. Each part of the chart has an object of its own in `dataSource` instead.

| | Other charts | FusionStock |
| --- | --- | --- |
| Rows | `data: [{ label, value }]` | A data table made from rows and a schema |
| Title | `chart.caption` | `caption.text` |
| Unit | `chart.numberPrefix` | `yAxis.format.prefix` |
| Axis titles | `chart.yAxisName` | `yAxis.title` |
| Axis limits | `chart.yAxisMinValue` | `yAxis.min` |
| Looks | Settings such as `bgColor` | [Styles](/docs/fusionstock/styles) with names from SVG, such as `fill` |

A few `chart` settings work in both, such as `theme` and `paletteColors`. [FusionStock settings](/docs/api/fusionstock-settings#chart) lists them all. You set the size and listen to events as in every other chart.

## When another chart is better

FusionStock suits long data that readers explore. For other data with an order in it, choose from this list.

| Your data | A better choice |
| --- | --- |
| A few named steps, such as twelve months | A [line chart](/docs/charts/line-and-area) |
| Numbers that arrive every second, with only the last minute on screen | A [real-time chart](/docs/charts/real-time) |
| Many points in order, but without dates | A [zoom line chart](/docs/charts/zoom-line) |
| A small line inside a table or a sentence | A [sparkline](/docs/charts/sparklines) |
| Tasks with a start and an end | A [Gantt chart](/docs/charts/gantt) |

## Common problems

| What you see | What to do |
| --- | --- |
| A line that is smoother than your data | The points are averages. See [grouping by time](/docs/fusionstock/grouping) |
| Settings such as `yAxisName` do nothing | Use the object of that part, such as `yAxis.title`. See [what differs](#what-differs-from-the-other-charts) |
| "No data to display." | The schema needs one date column and at least one number column |
| The year 1970 on the axis | The `format` in the schema doesn't match your dates. See [date formats](/docs/fusionstock/data-and-dates#date-formats) |

## Related

```tiles
- [Your first time series](/docs/fusionstock/first-chart) From rows to a chart in four steps.
- [Data and dates](/docs/fusionstock/data-and-dates) Schemas, date formats and time zones.
- [Plot types](/docs/fusionstock/plot-types) Lines, columns, candles and ranges.
- [FusionStock settings](/docs/api/fusionstock-settings) Every setting, part by part.
```
