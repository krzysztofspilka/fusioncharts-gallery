---
title: JavaScript
line: FusionCharts with no framework at all
search: Add charts to a page in plain JavaScript
description: Add FusionCharts to a page with plain JavaScript, from npm or with script tags, then change the chart from your own code.
---

FusionCharts is a plain JavaScript library and needs no framework. You make a chart with `new FusionCharts()` and draw it with `render()`. To change the chart later, you call methods on the same object.

Use the library this way in these cases:

- Your page is mostly HTML.
- A server writes your pages.
- You build components of your own.

If your app uses a framework, such as React, start with [the page about that framework](/docs/frameworks). Its package makes the same calls for you.

In this example, press "Show in miles". The button reads the data out of the chart, and hands it back with new values:

```js example title="Five great long-distance trails" height=380 try="Chart = type: bar2d|column2d"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Five great long-distance trails",
      numberSuffix: " km",
      formatNumberScale: 0,
      showValues: 1,
      yAxisMaxValue: 6000,
      showYAxisValues: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Continental Divide", value: 4989 },
      { label: "Pacific Crest", value: 4265 },
      { label: "Appalachian", value: 3538 },
      { label: "Te Araroa", value: 3000 },
      { label: "Bibbulmun", value: 1003 },
    ],
  },
  actions: {
    "Show in miles": (chart) => {
      const source = chart.getJSONData();
      source.chart.numberSuffix = " miles";
      source.chart.yAxisMaxValue = 4000;
      source.data = [3100, 2650, 2198, 1864, 623].map((value, i) => ({ ...source.data[i], value }));
      chart.setChartData(source, "json");
    },
  },
}
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, such as the title, and `data` has the values. `setChartData` takes a new object of the same shape, and the bars move to their new lengths.

## Before you start

Choose how to load the library. The charts are the same in both:

| | From npm | With script tags |
| --- | --- | --- |
| Good for | An app with a build step | A page without one, or a page your server writes |
| You load | Only the parts your charts use | The core and a theme. Other parts arrive when a chart needs them |
| Needs | Node.js and a bundler, such as Vite | Nothing |

You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

These steps use npm. For a page without a build step, go to [Use script tags](#use-script-tags).

### 1. Make a project

Skip this step if you have a project. Open a terminal in an empty folder and run `npm init -y`.

### 2. Install the package

```bash
npm install fusioncharts
npm install --save-dev vite
```

Leave out `vite` if your project has a bundler already.

### 3. Add a page with an empty element

The chart is drawn inside the `div`:

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Trails</title>
  </head>
  <body>
    <div id="trails"></div>
    <script type="module" src="main.js"></script>
  </body>
</html>
```

### 4. Draw the chart

```js title="main.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

const chart = new FusionCharts({
  type: "bar2d",
  renderAt: "trails",
  width: "100%",
  height: 380,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Long-distance trails", numberSuffix: " km", formatNumberScale: 0 },
    data: [
      { label: "Continental Divide", value: 4989 },
      { label: "Pacific Crest", value: 4265 },
      { label: "Appalachian", value: 3538 },
    ],
  },
});
chart.render();
```

- `addDep` adds a part to the core. Call it once for each part, and not once for each chart. In a larger app, put those lines in [one file](/docs/getting-started/quick-start) and import FusionCharts from there.
- `renderAt` is the `id` of the element from step 3.
- `theme` names the look. Import the theme too, because one app can hold several.

### 5. Look at the page

Run `npx vite` and open the address it prints. You should see three bars under the title "Long-distance trails". If you don't, look at the [common problems](#common-problems).

## Use script tags

Load the core and a theme from the CDN. `FusionCharts` is then a global name, and you need no `addDep`:

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <div id="trails"></div>
    <script>
      new FusionCharts({
        type: "bar2d",
        renderAt: "trails",
        width: "100%",
        height: 380,
        dataFormat: "json",
        dataSource: {
          chart: { theme: "nova-light", caption: "Long-distance trails", numberSuffix: " km" },
          data: [
            { label: "Continental Divide", value: 4989 },
            { label: "Pacific Crest", value: 4265 },
          ],
        },
      }).render();
    </script>
  </body>
</html>
```

You should see two bars. Keep your script after the element it draws in. If the script has to be in the `<head>`, wait until the browser has read the page:

```js
document.addEventListener("DOMContentLoaded", () => {
  // new FusionCharts({ … }).render();
});
```

A script tag with `defer` or `type="module"` waits by itself. Don't use `FusionCharts.ready()` for this. It runs as soon as the library is ready, and the element may not be on the page yet.

To host the files yourself, see [from your own server](/docs/getting-started/quick-start#from-your-own-server).

## Options

`new FusionCharts()` takes one object. These are the options you will use most:

| Option | What it takes |
| --- | --- |
| `type` | The kind of chart, such as `"bar2d"` |
| `renderAt` | The `id` of an element, or the element itself. `chart.render("trails")` can take its place |
| `width`, `height` | A number of pixels, or a text such as `"100%"`. Without them, a chart is 400 wide and 300 high |
| `dataFormat` | `"json"` for an object, `"jsonurl"` for an address |
| `dataSource` | The settings and the data |
| `events` | Functions to run when something happens |
| `id` | A name to find the chart by later. Without one, the chart gets a name of its own |

A `height` of `"100%"` works only when the element around the chart has a height. [Component props](/docs/api/components) lists every option, with the messages a chart can show.

## Change the data

Write one function that builds the whole `dataSource` from your variables, and pass the result to `setChartData` after every change. The chart then always matches your variables. In this app, the buttons change `unit`:

```html title="index.html"
<button data-unit="km">Kilometers</button>
<button data-unit="miles">Miles</button>
<div id="trails"></div>
<script type="module" src="main.js"></script>
```

```js title="main.js"
// The imports and addDep lines stay as they are above.
const trails = [
  { name: "Continental Divide", km: 4989 },
  { name: "Pacific Crest", km: 4265 },
  { name: "Appalachian", km: 3538 },
];
let unit = "km";

const dataSource = () => ({
  chart: { theme: "nova-light", caption: "Long-distance trails", numberSuffix: ` ${unit}`, formatNumberScale: 0 },
  data: trails.map(({ name, km }) => ({ label: name, value: unit === "km" ? km : Math.round(km / 1.609) })),
});

const chart = new FusionCharts({
  type: "bar2d",
  renderAt: "trails",
  width: "100%",
  height: 380,
  dataFormat: "json",
  dataSource: dataSource(),
});
chart.render();

for (const button of document.querySelectorAll("[data-unit]")) {
  button.addEventListener("click", () => {
    unit = button.dataset.unit;
    chart.setChartData(dataSource(), "json");
  });
}
```

`setChartData` replaces the settings as well as the values, so `dataSource()` returns both.

## Change the type or the theme

For one change, call the method that makes it:

| To change | Call |
| --- | --- |
| The data, or everything together | `chart.setChartData(dataSource, "json")` |
| One setting | `chart.setChartAttribute("caption", "New title")` |
| The theme | `chart.setChartAttribute("theme", "nova-dark")` |
| The type | `chart.chartType("column2d")` |
| The size | `chart.resizeTo(600, 300)` |

- **A theme** has to be loaded before you name it.
- **A type** can change freely when both types read the same shape of data.

[Change a chart in code](/docs/interactivity/change-a-chart) has a live example of each method.

## Load data from your server

Set `dataFormat: "jsonurl"` and pass an address as `dataSource`. The chart then fetches the file by itself. The file holds the whole `dataSource`, and has to come from a web server, because a browser doesn't read it from your disk.

If your server returns only rows, fetch them yourself and pass them on with `setChartData`. [Data from a URL](/docs/data/from-a-url) shows both ways.

## Handle events

Pass an object of functions in `events`. Each function gets the event and an object with the details. In this chart, point at a column, and the function writes its share of the total:

```js example title="Share of the total under the mouse" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Paralympic gold medals, Paris 2024",
      showValues: 1,
      yAxisMaxValue: 120,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "China", value: 94 },
      { label: "Great Britain", value: 49 },
      { label: "United States", value: 36 },
      { label: "Netherlands", value: 27 },
    ],
  },
  events: {
    dataPlotRollOver(event, args) {
      const { data } = event.sender.getJSONData();
      const total = data.reduce((sum, entry) => sum + Number(entry.value), 0);
      console.log(`${args.categoryLabel}: ${Math.round((args.dataValue / total) * 100)}% of the gold of these four`);
    },
  },
}
```

`args` tells you what the reader touched. For a column, `categoryLabel` is its name and `dataValue` its number. `event.sender` is the chart itself, so the function can read all the data from it.

These are the events most apps use:

| Event | It runs when |
| --- | --- |
| `dataPlotClick` | A reader clicks a column, a slice or a point |
| `dataPlotRollOver`, `dataPlotRollOut` | The mouse enters or leaves one |
| `legendItemClicked` | A reader hides or shows a series |
| `renderComplete` | A drawing is finished, the first one and each one after it |
| `rendered` | The first drawing is finished. It runs once |
| `disposed` | The chart is gone |

[Events](/docs/interactivity/events) lists every name.

You can also start and stop listening while the chart is on the page. Keep the function in a variable, because `removeEventListener` needs the same one:

```js
const onClick = (event, args) => showDetails(args.categoryLabel);

chart.addEventListener("dataPlotClick", onClick);
chart.removeEventListener("dataPlotClick", onClick);
```

`FusionCharts.addEventListener` takes the same arguments, and hears every chart on the page.

## Call methods on the chart object

`new FusionCharts()` returns the chart object. Some of its methods belong to one kind of chart. A pie, for example, can move a slice out:

```js example title="Move a slice from a button" height=380
{
  type: "pie2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "What Earth's crust is made of, by weight", numberSuffix: "%", exportEnabled: 1 },
    data: [
      { label: "Oxygen", value: 46.6 },
      { label: "Silicon", value: 27.7 },
      { label: "Aluminum", value: 8.1 },
      { label: "Iron", value: 5 },
      { label: "All others", value: 12.6 },
    ],
  },
  actions: {
    "Oxygen": (chart) => chart.slicePlotItem(0),
    "Silicon": (chart) => chart.slicePlotItem(1),
    "Save as PNG": (chart) => chart.exportChart({ exportFormat: "png" }),
  },
}
```

- `slicePlotItem` takes the position of the slice, counted from 0. Call it again, and the slice moves back.
- `exportChart` saves the picture as a file. It works only with `exportEnabled: 1` in the settings, and does nothing without it. The same setting adds a menu to the chart. See [export in the browser](/docs/export/in-the-browser).
- For a method that needs the finished drawing, wait for the `renderComplete` event.

## Draw several charts

Make one chart for each element. When the charts share their settings, use a loop:

```js
const charts = regions.map(({ element, name, rows }) =>
  new FusionCharts({
    type: "line",
    renderAt: element,
    width: "100%",
    height: 200,
    dataFormat: "json",
    dataSource: { chart: { theme: "nova-light", caption: name }, data: rows },
  }).render(),
);
```

`render()` returns the chart, so `charts` holds all of them. `FusionCharts.items` also holds every chart on the page by its `id`. `FusionCharts.items.sales`, for example, is the chart you made with `id: "sales"`.

## Draw other kinds of charts

Set another `type`. Many types read another shape of data, and some live in a part of their own that you import:

| Chart | Its data | Also import |
| --- | --- | --- |
| Column, bar, line, pie | `data` | Nothing |
| [Multi-series](/docs/charts/multi-series), [stacked](/docs/charts/stacked) and [combination](/docs/charts/combination) | `categories` and `dataset` | Nothing |
| [Gauges](/docs/gauges/angular) | `colorRange` with `dials` or a `value` | `fusioncharts/widgets` |
| [Real-time charts](/docs/charts/real-time) | `categories` and `dataset`, then one point at a time | `fusioncharts/widgets` |
| [Heat map](/docs/charts/heat-map) | `dataset` and `colorRange` | `fusioncharts/powercharts` |
| [Gantt](/docs/charts/gantt) | `categories`, `processes` and `tasks` | `fusioncharts/gantt` |
| [Maps](/docs/fusionmaps/overview) | `data` with the id of each region | `fusioncharts/maps` and a map file |
| [Time series](/docs/fusionstock/overview) | A table with a date in each row | `fusioncharts/timeseries` |

Add a part the way you added `Charts`. For a gauge:

```js
import FusionCharts from "fusioncharts/core";
import Widgets from "fusioncharts/widgets";

FusionCharts.addDep(Widgets);
```

With script tags you add nothing, because the core fetches the part by itself. [Data format](/docs/data/format) shows every shape with an example.

## Draw a time series

A FusionStock chart reads its rows from a data table, which you make from your rows and a schema. The schema gives each column a name and a type:

```js title="daylight.js"
import FusionCharts from "fusioncharts/core";
import TimeSeries from "fusioncharts/timeseries";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(TimeSeries);
FusionCharts.addDep(NovaLightTheme);

const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

const rows = [
  ["2026-03-20", 12.3],
  ["2026-03-23", 12.72],
  ["2026-03-26", 13.15],
];

const table = new FusionCharts.DataStore().createDataTable(rows, schema);

new FusionCharts({
  type: "timeseries",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource: {
    data: table,
    chart: { theme: "nova-light" },
    caption: { text: "Daylight in Tromsø" },
    yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
  },
}).render();
```

Each row is an array, with the oldest row first. The title is in `caption`, beside `chart` and not inside it. [Your first time series](/docs/fusionstock/first-chart) goes through this step by step.

## Remove a chart

Call `dispose()` before you take its element off the page. It frees the memory and stops the chart from listening to the window.

```js
chart.dispose();
```

A chart you removed can't be used again, so make a new one. If a timer or a request may still call the old chart, stop it at the same moment.

## A finished app to start from

This page runs with three script tags and no build step. Its slider hands the chart a new year. Take every file from the Code tab.

```integration javascript
```

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing, and the console says "Unable to find the container DOM element" | The script ran before the element was there. Use `type="module"`, or put the script at the end of the page |
| "Chart type not supported." | Add the part with your chart. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) |
| "No data to display." after a change of type | The new type reads another shape of data. Pass data in that shape with the type |
| The chart disappears after a new type and a new size | The new size has to come last. Call `chartType` first, and `resizeTo` after it |
| The chart has none of your theme's colors | Import the theme and hand it to `addDep`, or check its name in `chart.theme` |
| You changed the data, and the chart didn't move | Your own object isn't the chart's. Pass it to `setChartData` |
| The title is gone after `setChartData` | It replaces everything. Build the whole data source each time, as in [Change the data](#change-the-data) |
| A warning that the id already exists | Two charts have the same `id`, and the second one got another name. Leave `id` out unless you need it |

## Related

```tiles
- [Change a chart](/docs/interactivity/change-a-chart) New data, settings, type or size.
- [Update data](/docs/data/update) Which method fits which change.
- [Drill-down](/docs/interactivity/drill-down) Open a more detailed chart with a click.
```
