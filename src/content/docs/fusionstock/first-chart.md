---
title: Your first time series
line: From a list of dates to a chart in four steps
search: Your first time series chart, in four steps
description: Go from a list of dates and numbers to an interactive time series chart in four steps, in any framework.
---

This tutorial takes you from a list of dates and numbers to a time series chart. It is for developers who draw their first FusionStock chart.

You need rows with a date and a number in each, and a page or project you can add a package to. FusionStock is part of the `fusioncharts` package, so there is no second package to install.

The example shows the hours of daylight in Tromsø, a town in the far north of Norway. The sun doesn't rise there in early January, and doesn't set in June. This is the chart you will have at the end:

```js example title="Daylight in Tromsø, Norway" height=440 try="Draw as = dataSource.yAxis.0.plot.type: line|area|column"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Daylight", type: "number" },
  ],
  data: "tromso-daylight.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0722A", showLegend: 0 },
    caption: { text: "Daylight in Tromsø through 2026" },
    subcaption: { text: "No sunset from 18 May to late July" },
    yAxis: [
      {
        plot: { value: "Daylight", type: "line" },
        title: "Hours of daylight",
        format: { suffix: " h" },
        max: 24,
      },
    ],
  },
}
```

Click the buttons to draw the same rows as an area or as columns. They change one setting, the `type` of the plot. You can also edit the options under **Code**, and the chart changes with them.

## 1. Install

```sh tab="npm"
npm install fusioncharts
```

```sh tab="pnpm"
pnpm add fusioncharts
```

```sh tab="yarn"
yarn add fusioncharts
```

If you use a framework, add its component too. [Installation](/docs/getting-started/quick-start) has the command for each one, and the script tags for a page without a build step.

FusionStock is a module inside the package, called `timeseries`. Your program imports it next to the core and adds it with `FusionCharts.addDep()`. The whole program in step 4 has these lines for your framework.

## 2. Describe the columns

The schema describes your columns. It has one entry for each column, in the order of your rows. Choose any `name`. You use it to refer to the column, and readers see it in the legend and the tooltip.

```js
const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];
```

A date column needs a `format` that says how its text is written. `%Y-%m-%d` matches `2026-06-21`. [Date formats](/docs/fusionstock/data-and-dates#date-formats) lists the codes for other ways to write a date.

## 3. Turn the rows into a data table

Each row is an array with its values in the order of the schema. Put the oldest row first.

```js
const data = [
  ["2026-03-20", 12.3],
  ["2026-03-23", 12.72],
  ["2026-03-26", 13.15],
];

const table = new FusionCharts.DataStore().createDataTable(data, schema);
```

`createDataTable` returns a data table, and the chart reads from that table. If you give the rows to the chart without a table, it says "No data to display."

The dates don't need to be evenly spaced. FusionStock puts each row at its date on the axis.

## 4. Draw the chart

Set the type to `timeseries`, put the table in `dataSource.data`, and name the column to draw in `yAxis`. Choose your framework at the top of the menu, and copy the whole program:

```js program title="A complete time series"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Daylight", type: "number" },
  ],
  data: [
    ["2026-01-16", 1.37],
    ["2026-02-15", 7.47],
    ["2026-03-14", 11.43],
    ["2026-04-16", 16.25],
    ["2026-05-16", 22.52],
    ["2026-06-15", 24],
  ],
  dataSource: {
    chart: { theme: "nova-light" },
    caption: { text: "Daylight in Tromsø" },
    yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
  },
}
```

Open the page. You see a line that rises to 24 hours in June, with range buttons above it and a small overview below. If you see a message or empty axes, look at [Common problems](#common-problems).

Set the height to 400 pixels or more. The parts around the plot take up about 270 pixels, so a chart of 300 pixels has almost no room for the line.

## 5. Change the chart

`caption` holds the title, and each entry of `yAxis` holds one axis with its plot. These are common changes to a first chart.

| To | Write |
| --- | --- |
| Add a second line under the title | `subcaption: { text: "…" }` |
| Draw columns instead of a line | `plot: { value: "Daylight", type: "column" }` |
| Add a unit | `format: { suffix: " h" }` in the axis |
| Set the top of the axis | `max: 24` in the axis |
| Open with one month on screen | `xAxis: { initialInterval: { from: "2026-06-01", to: "2026-06-30" } }` |
| Choose the color | `chart: { paletteColors: "#F0722A" }` |
| Hide the legend of a single line | `chart: { showLegend: 0 }` |

If you know other FusionCharts charts, note that `chart.caption` and `chart.yAxisName` do nothing in a FusionStock chart. [What differs from the other charts](/docs/fusionstock/overview#what-differs-from-the-other-charts) lists the settings to use instead.

## Load the rows from your server

When your rows come from a server or a file, load them first. Build the data table when they arrive, and draw the chart after that.

```js
const response = await fetch("/api/daylight");
const data = await response.json();

const table = new FusionCharts.DataStore().createDataTable(data, schema);

new FusionCharts({
  type: "timeseries",
  renderAt: "chart",
  width: "100%",
  height: 440,
  dataFormat: "json",
  dataSource: { data: table, yAxis: [{ plot: "Daylight" }] },
}).render();
```

Keep the schema in your code, as it doesn't change with the data. In a framework, keep the table in the state of your component, and draw the chart once the table is there.

## Common problems

| What you see | What to check |
| --- | --- |
| "Loading chart" stays on the page | The `timeseries` module isn't loaded. Import it and add it with `FusionCharts.addDep()`, or load its script |
| "No data to display." | `dataSource.data` holds plain rows instead of a table, or the schema has no date column or no number column |
| Axes with no line | The rows run from the newest to the oldest. Turn them around |
| The chart ignores your title and plot type | The name in `plot` isn't in the schema. Capitals count, so `daylight` isn't `Daylight` |
| The year 1970 | The `format` doesn't match the text of your dates |
| The year 2000 | The array of rows is empty |

## Related

```tiles
- [Data and dates](/docs/fusionstock/data-and-dates) Schemas, date formats and time zones.
- [Several series](/docs/fusionstock/several-series) Compare lines, or stack them.
- [Styles](/docs/fusionstock/styles) Themes, colors and fonts.
- [Set your license key](/docs/getting-started/license) Take the trial mark off the chart.
```
