---
title: Export dashboards
line: A whole dashboard in one file
search: Export a whole dashboard as one PDF
description: Put several charts on an HTML page and save it as one PDF or picture, with your logo, your fonts and your own text.
---

In FusionExport, a dashboard is an HTML page with several charts, saved as one PDF or one picture. You need two things for it:

- **An HTML page** with an empty place for each chart. You set the layout with CSS.
- **A list of charts**, each with the name of its place.

The page is a file made for the export alone, not your live page. It can leave out the menu and the buttons, and you can lay it out for paper. If you only need the charts below each other, [skip the page](#skip-the-page).

This page builds a dashboard with two charts, then adds to it. It also shows how to export [charts of other libraries](#export-charts-of-another-library) and [the charts as a reader sees them](#save-what-a-reader-sees).

This is the first of the two charts:

```js example title="One chart of the dashboard" height=380
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Total and annular eclipses of the Sun",
      showValues: 1,
    },
    categories: [
      {
        category: [
          { label: "1851 to 1900" },
          { label: "1901 to 1950" },
          { label: "1951 to 2000" },
          { label: "2001 to 2050" },
        ],
      },
    ],
    dataset: [
      { seriesName: "Total", data: [{ value: 32 }, { value: 36 }, { value: 35 }, { value: 32 }] },
      { seriesName: "Annular", data: [{ value: 40 }, { value: 37 }, { value: 36 }, { value: 37 }] },
    ],
  },
}
```

## Export a first dashboard

You need a [running server](/docs/fusionexport/installation) and the [client for Node.js](/docs/fusionexport/languages). You will make four files in one folder:

- `dashboard.html`, the page
- `dashboard.css`, its stylesheet
- `charts.json`, the list of charts
- `export-dashboard.mjs`, the program

### Make the page

Each place is a `div` with an `id` and a size. An empty `div` has no height of its own, and a chart in it would have none either.

```html title="dashboard.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="dashboard.css" />
  </head>
  <body>
    <h1>Eclipses</h1>
    <div class="chart" id="by-type"></div>
    <div class="chart" id="this-century"></div>
  </body>
</html>
```

```css title="dashboard.css"
body { width: 1000px; margin: 0; padding: 32px; font-family: sans-serif; }
.chart { height: 400px; margin-bottom: 24px; }
```

The width of 1000 pixels keeps the layout the same wherever the page is drawn. For more than one column, use a grid or flexbox.

### List the charts

The list is JSON. Each entry is a chart as you would write it for a page, with its place in `renderAt`. If `renderAt` doesn't match the `id` letter for letter, the place stays empty.

```json title="charts.json"
[
  {
    "type": "stackedcolumn2d",
    "renderAt": "by-type",
    "width": "100%",
    "height": "100%",
    "dataSource": {
      "chart": { "theme": "fusion", "caption": "Total and annular eclipses of the Sun" },
      "categories": [
        {
          "category": [
            { "label": "1851 to 1900" },
            { "label": "1901 to 1950" },
            { "label": "1951 to 2000" },
            { "label": "2001 to 2050" }
          ]
        }
      ],
      "dataset": [
        {
          "seriesName": "Total",
          "data": [{ "value": 32 }, { "value": 36 }, { "value": 35 }, { "value": 32 }]
        },
        {
          "seriesName": "Annular",
          "data": [{ "value": 40 }, { "value": 37 }, { "value": 36 }, { "value": 37 }]
        }
      ]
    }
  },
  {
    "type": "doughnut2d",
    "renderAt": "this-century",
    "width": "100%",
    "height": "100%",
    "dataSource": {
      "chart": { "theme": "fusion", "caption": "Solar eclipses of this century" },
      "data": [
        { "label": "Partial", "value": 77 },
        { "label": "Annular or hybrid", "value": 79 },
        { "label": "Total", "value": 68 }
      ]
    }
  }
]
```

A size of `"100%"` works here, because each chart has a place to fill.

### Export it

The program names the page and the list. The client finds [the other files the page needs](#files-the-page-needs), such as the stylesheet.

```js title="export-dashboard.mjs"
import { ExportConfig, ExportManager } from "fusionexport-node-client";

const config = new ExportConfig();
config.set("templateFilePath", "dashboard.html");
config.set("chartConfig", "charts.json");
config.set("type", "pdf");

const server = new ExportManager({ host: "127.0.0.1", port: 1337 });
const files = await server.export(config, "exports");
console.log(files);
```

Run it with `node export-dashboard.mjs`. The folder `exports` now holds one PDF with the title and both charts. If a place is empty or the styles are missing, see [Common problems](#common-problems).

In the rest of this page, `config` and `server` are the two from this program. The [languages page](/docs/fusionexport/languages) has the same calls for the other languages.

- **To work on the layout,** open `dashboard.html` in your browser. You see everything but the charts, and don't have to export after each change.
- **To export from a terminal,** run `fe --template dashboard.html --chart-config charts.json --type pdf`.
- **To print the page,** choose [a paper size](/docs/fusionexport/output#print-on-paper).
- **To change the width of the page,** set `templateWidth`.

You can also save a dashboard as a picture or as HTML. `svg` and the formats that hold numbers, such as `xlsx`, are for single charts only.

> [!NOTE]
> In C# on Linux, keep capital letters out of the path of the page. The client looks for it in small letters.

## Add a logo and a title

Three options put a logo and two lines of text above the dashboard. Use them when the same page serves several customers, because the page itself stays as it is.

```js
config.set("dashboardLogo", "logo.png");
config.set("dashboardHeading", "Eclipses");
config.set("dashboardSubheading", "1851 to 2050");
```

## Files the page needs

The server never sees your folder. The client reads your page and sends these local files with it:

- Stylesheets
- Scripts
- Pictures in an `img`
- Fonts in an `@font-face` that names its `format`

The client doesn't send files with a web address, such as a font from a CDN. The server loads them itself, and needs access to the web for that.

The client doesn't find a picture that only your stylesheet mentions. Name it in the page too:

```html
<link rel="preload" as="image" href="paper.png" />
```

In every language but Node.js, you can also list such files in a JSON file, and pass its path as `resourceFilePath`:

```json title="resources.json"
{
  "include": ["images/*.png"],
  "exclude": ["images/draft-*.png"]
}
```

## Run a script before the picture

`callbackFilePath` adds a script at the end of the page. It can change the page or the charts for the export alone, for example to hide a part or to write today's date.

```js title="for-print.js"
document.querySelector("h1").style.color = "#1f2a44";
document.querySelectorAll(".hide-in-pdf").forEach((element) => element.remove());
```

```js
config.set("callbackFilePath", "for-print.js");
```

## Wait for slow parts

The server takes the picture as soon as the charts are drawn. If your script loads something from elsewhere, tell the server to wait:

1. Turn on `asyncCapture`.
2. Call `FusionExport.emit("CAPTURE_EXIT")` in your script when all is ready. The server adds `FusionExport` to the page, so you import nothing.

```js title="add-notes.js"
fetch("https://example.com/notes.json")
  .then((response) => response.json())
  .then((notes) => {
    document.querySelector("#notes").textContent = notes.text;
    FusionExport.emit("CAPTURE_EXIT");
  });
```

```js
config.set("callbackFilePath", "add-notes.js");
config.set("asyncCapture", true);
config.set("maxWaitForCaptureExit", 20000);
```

The server waits 6 seconds unless you set a longer time. The longest is 60 seconds. Call `emit` also when loading fails, or each export takes the whole time.

## Export charts of another library

FusionExport saves everything on the page, so the page can draw its charts with another library, such as D3 or Chart.js. Leave out `chartConfig`, and let the page say when it is ready:

```js
config.set("templateFilePath", "my-d3-page.html");
config.set("type", "png");
config.set("asyncCapture", true);
```

```html title="my-d3-page.html"
<script>
  drawMyCharts().then(() => FusionExport.emit("CAPTURE_EXIT"));
</script>
```

`drawMyCharts` is your own function. If the library animates its charts, turn that off, or wait for the end of the animation. Otherwise the picture may show bars that are still growing.

## Save what a reader sees

For a "Download as PDF" button, send the charts from the browser as they are now, and let your server make the file. The PDF then shows what the reader filtered or zoomed.

```js title="In the browser"
const onThePage = { "by-type": typeChart, "this-century": centuryChart };

const charts = Object.entries(onThePage).map(([renderAt, chart]) => ({
  type: chart.chartType(),
  renderAt,
  width: "100%",
  height: "100%",
  dataSource: chart.getJSONData(),
}));

const answer = await fetch("/api/dashboard", { method: "POST", body: JSON.stringify(charts) });
```

- `getJSONData()` returns the chart with all changes made since it was drawn.
- The keys in `onThePage` are the places on the page of the export, not on the live page.

On your server, check first who is signed in. Then pass the list as `chartConfig` with the page above, and answer with [the bytes of the file](/docs/fusionexport/languages#send-the-file-to-a-browser).

The browser saves the answer:

```js title="In the browser"
const link = document.createElement("a");
link.href = URL.createObjectURL(await answer.blob());
link.download = "dashboard.pdf";
link.click();
URL.revokeObjectURL(link.href);
```

## Skip the page

If you only need the charts below each other, you don't have to write a page. With `false` as the fourth argument of `export`, all charts go in one file, on a page that comes with the server.

```js
config.set("chartConfig", "charts.json");
config.set("header", "Eclipses");
config.set("subheader", "1851 to 2050");
config.set("templateFormat", "A4");

await server.export(config, "exports", true, false);
```

The third argument unpacks the answer into files. The C# client doesn't know `header` and `subheader`, so use a page of your own there.

## Common problems

| What you see | What to do |
| --- | --- |
| A place is empty | `renderAt` and the `id` differ, or the `div` has no height |
| The page has no styles | The path in `href` is wrong. It starts at the folder of the page |
| A background picture is missing | Only the stylesheet names it. Add the line with `preload` from above |
| The layout is narrower or wider than in your browser | Give the `body` a width in pixels, or set `templateWidth` |
| A chart is cut in two between pages | Add `break-inside: avoid` to its box in the stylesheet |
| Every export takes 6 seconds | `asyncCapture` is on, and `CAPTURE_EXIT` never comes |
| `width is not allowed` | Set the size of a chart in the chart, and the size of the page with `templateWidth` |

## Related

```tiles
- [Files, sizes and quality](/docs/fusionexport/output) Paper sizes, margins and page numbers.
- [Export charts](/docs/fusionexport/charts) One chart, or a FusionStock chart.
- [Languages](/docs/fusionexport/languages) The same calls in five languages.
- [Options](/docs/fusionexport/options) Everything you can set.
```
