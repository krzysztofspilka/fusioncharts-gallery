---
title: jQuery
line: FusionCharts on a site with jQuery
search: jQuery charts with one plugin and a method
description: Add FusionCharts to a site with jQuery. The plugin draws and changes charts with methods on your jQuery selections.
---

The `jquery-fusioncharts` plugin adds chart methods to every jQuery selection. `$("#races").insertFusionCharts(options)` draws a chart in an element, and other methods change it. One call can work on many charts together.

Use the plugin when your site already has jQuery. On a page without jQuery, use [plain JavaScript](/docs/frameworks/javascript). The options and the chart objects are the same in both, so you can also mix them.

In this example, the buttons change the type:

```js example title="How far each triathlon goes" height=380 try="Chart = type: stackedbar2d|stackedcolumn2d|msbar2d"
{
  type: "stackedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How far each triathlon goes",
      numberSuffix: " km",
      showSum: 1,
      paletteColors: "#3E92F0,#1FBD87,#F0722A",
    },
    categories: [{ category: [{ label: "Sprint" }, { label: "Olympic" }, { label: "Middle" }, { label: "Long" }] }],
    dataset: [
      { seriesName: "Swim", data: [{ value: 0.75 }, { value: 1.5 }, { value: 1.9 }, { value: 4 }] },
      { seriesName: "Bike", data: [{ value: 20 }, { value: 40 }, { value: 90 }, { value: 120 }] },
      { seriesName: "Run", data: [{ value: 5 }, { value: 10 }, { value: 20 }, { value: 30 }] },
    ],
  },
}
```

## Before you start

You need no build step. This guide loads everything with script tags, and [Install from npm](#install-from-npm) shows the other way. You don't need a license key either. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

1. Save this page as `index.html`.
2. Open it in a browser. You should see four bars under the title "Bike distance in a triathlon".
3. Press **Run**. The bars move to the other distances.

```html title="index.html"
<!doctype html>
<html lang="en">
  <body>
    <button type="button" data-leg="Bike">Bike</button>
    <button type="button" data-leg="Run">Run</button>
    <div id="races"></div>

    <script src="https://cdn.jsdelivr.net/npm/jquery/dist/jquery.min.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
    <script src="https://cdn.fusioncharts.com/jquery-fusioncharts/latest/jquery.fusioncharts.min.js"></script>
    <script>
      const RACES = ["Sprint", "Olympic", "Middle", "Long"];
      const KM = { Bike: [20, 40, 90, 120], Run: [5, 10, 20, 30] };

      const dataSource = (leg) => ({
        chart: { theme: "nova-light", caption: `${leg} distance in a triathlon`, numberSuffix: " km" },
        data: RACES.map((label, i) => ({ label, value: KM[leg][i] })),
      });

      $("#races").insertFusionCharts({
        type: "bar2d",
        width: "100%",
        height: 380,
        dataFormat: "json",
        dataSource: dataSource("Bike"),
      });

      $("[data-leg]").on("click", function () {
        $("#races").updateFusionCharts({ dataSource: dataSource($(this).data("leg")) });
      });
    </script>
  </body>
</html>
```

If you don't see the chart, look at the [common problems](#common-problems).

- **The scripts have an order.** jQuery comes first. The plugin comes last, after FusionCharts and its theme.
- **`insertFusionCharts` draws the chart.** The element needs no height of its own, because the chart takes the 380 pixels from its options.
- **`updateFusionCharts` changes the chart.** `dataSource` is a function here, so the first chart and every change get their settings from one place.

### Install from npm

With a build tool, install the plugin next to the library:

```bash tab="npm"
npm install jquery fusioncharts jquery-fusioncharts
```

```bash tab="pnpm"
pnpm add jquery fusioncharts jquery-fusioncharts
```

```bash tab="yarn"
yarn add jquery fusioncharts jquery-fusioncharts
```

```js title="main.js"
import $ from "jquery";
import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import NovaLightTheme from "fusioncharts/themes/fusioncharts.theme.nova-light";
import addFusionCharts from "jquery-fusioncharts";

Charts(FusionCharts);
NovaLightTheme(FusionCharts);
addFusionCharts(FusionCharts);
```

The last line adds the methods to every jQuery selection. A gauge or a map needs its own part, added like `Charts`. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart).

## Methods

Each of these works on the elements you select:

| Method | What it does |
| --- | --- |
| `insertFusionCharts(options)` | Draws a chart in place of what is there |
| `appendFusionCharts(options)`, `prependFusionCharts(options)` | Adds a chart after or before what is there |
| `updateFusionCharts(options)` | Changes the data, type or size |
| `attrFusionCharts(name, value)` | Changes one setting, such as the title |
| `attrFusionCharts(name)` | Returns a list with the setting's value in each chart |
| `getFusionCharts()` | Returns a list of the chart objects inside |
| `convertToFusionCharts(options, tableOptions)` | Makes a chart from an [HTML table](/docs/data/html-tables#with-the-jquery-plugin) |
| `streamFusionChartsData(data)` | Adds a point to a [real-time chart](/docs/charts/real-time) |
| `cloneFusionCharts(callback, options)` | Gives you the options of the charts, ready for a copy |
| `disposeFusionCharts()` | Removes the charts and frees their memory |

Most of them return the selection, so you can go on with other jQuery calls.

## Change the data

Pass a new `dataSource` to `updateFusionCharts`. It replaces the settings and the data together, and leaves the other options as they are. A new type or height works in the same way:

```js
$("#races").updateFusionCharts({ dataSource: dataSource("Run") });
$("#races").updateFusionCharts({ type: "column2d" });
$("#races").updateFusionCharts({ height: 260 });
```

Change a type and a size in two calls, with the type first.

## Change one setting or the theme

`attrFusionCharts` changes a setting, or reads it. It works like jQuery's own `attr`:

```js
$("#races").attrFusionCharts("caption", "How far they ride");
$("#races").attrFusionCharts({ theme: "nova-dark", showValues: 1 });
const [title] = $("#races").attrFusionCharts("caption");
```

Load the file of a theme before you name it.

## Load data from your server

Get the rows with `$.getJSON`, and draw the chart when they arrive:

```js
$.getJSON("/api/races", (rows) => {
  $("#races").insertFusionCharts({
    type: "bar2d",
    width: "100%",
    height: 380,
    dataFormat: "json",
    dataSource: {
      chart: { theme: "nova-light", caption: "Distance", numberSuffix: " km" },
      data: rows.map(({ race, km }) => ({ label: race, value: km })),
    },
  });
});
```

If your server returns a finished data source, use `dataFormat: "jsonurl"` and give the address as `dataSource`. See [data from a URL](/docs/data/from-a-url).

## Handle events

Listen with `on()` on the element that holds the chart. Put `fusioncharts` in front of the event's name, all in small letters:

```js
$("#races").on("fusionchartsdataplotclick", (event, args) => {
  $("#picked").text(args.categoryLabel);
});
```

`args` tells you what the reader touched. For a bar, `categoryLabel` is its name and `dataValue` its number. `event.sender` is the chart itself. [Events](/docs/interactivity/events) lists every name.

- `off()` stops listening.
- The listener stays on the element. You can add it before the chart is there, and it hears every chart you draw there later.
- You can also pass `events` with the options, as in plain JavaScript. There, write the names as in the list, such as `dataPlotClick`.

## Reach the chart object

For a method that the plugin doesn't have, such as [`exportChart`](/docs/export/in-the-browser), take the chart object from the list:

```js
$("#save").on("click", () => {
  const [chart] = $("#races").getFusionCharts();
  chart.exportChart({ exportFormat: "png" });
});
```

`exportChart` works only with `exportEnabled: 1` in the chart's settings. [Methods](/docs/interactivity/methods) shows the others. You set up a [drill-down](/docs/interactivity/drill-down) on this object too, with `configureLink`.

## Draw several charts

A selection with several elements draws the same chart in each one. For different charts, go through the elements:

```js
$(".sales").each(function () {
  $(this).insertFusionCharts({ type: "line", width: "100%", height: 200, dataFormat: "json", dataSource: salesOf(this.id) });
});
```

`:FusionCharts` selects charts and not elements, and works with any other selector. This line gives every chart in one part of the page the dark theme:

```js
$("#dashboard :FusionCharts").attrFusionCharts("theme", "nova-dark");
```

To put the same chart in a second place, ask for its options and change what you like. The callback gets one set of options for each chart:

```js
$("#races").cloneFusionCharts(([options]) => {
  $("#copy").insertFusionCharts(options);
}, { type: "column2d" });
```

## Remove a chart

Call `disposeFusionCharts()` before you clear a part of the page that has charts in it:

```js
$("#dashboard").disposeFusionCharts().empty();
```

jQuery's `empty()` and `remove()` take only the drawing away. The chart stays in memory until you dispose it.

## A finished app to start from

Pick two countries on this page to compare their years. The official plugin adds the chart in one line. Take every file from the Code tab.

```integration jquery
```

## Common problems

| What you see | What to do |
| --- | --- |
| "insertFusionCharts is not a function" | The plugin didn't load, or it loaded before jQuery. Check the order of the scripts |
| The same message, though the plugin is there | jQuery is on the page twice, and the plugin joined the other one. Remove one of them |
| "Chart type not supported." | Check the spelling of the type. With npm, add [the part with your chart](#install-from-npm). With script tags, the core fetches it from its own folder |
| The event never fires | The name has a capital letter in it, or the `fusioncharts` part is missing |
| The chart disappears after a new type and a new size | Make two calls, with the type first |
| Nothing changes after `updateFusionCharts` | The selection has no chart in it. Check its length with `getFusionCharts().length` |

## Related

```tiles
- [HTML tables](/docs/data/html-tables) Turn a table on your page into a chart.
- [JavaScript](/docs/frameworks/javascript) The same without jQuery.
- [Update data](/docs/data/update) Which method fits which change.
```
