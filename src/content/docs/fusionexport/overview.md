---
title: How FusionExport works
line: Charts as files, with no browser open
search: How FusionExport turns charts into files
description: FusionExport draws your charts and dashboards on a server and saves them as files, with no browser open.
---

FusionExport is a server that turns charts into files. You send it the options of a chart, and it sends back a file such as a PNG or a PDF. Nobody has to open a page.

Use it when no reader is in front of the chart, for example for a report that goes out by email on Monday at six. If a reader clicks a button to save one chart, [the browser can do that](/docs/export/in-the-browser) without a server.

You install FusionExport on a machine of your own. Your code talks to it from Node.js or another language, or you call it from a terminal. You send the same object that you pass to `new FusionCharts()`.

To try it, go to [Export your first chart](#export-your-first-chart). FusionExport can read the options of this chart as they are:

```js example title="A chart to export" height=400
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The tallest known tree of five species",
      numberSuffix: " m",
      paletteColors: "#1FBD87,#8A6EFF,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Coast redwood", value: 116.1 },
      { label: "Himalayan cypress", value: 102.3 },
      { label: "Yellow meranti", value: 100.8 },
      { label: "Sitka spruce", value: 100.2 },
      { label: "Giant sequoia", value: 94.9 },
    ],
  },
}
```

With `type: "png"` you get the chart as a picture. With `type: "pdf"` you get a page to print.

## When to use it

| You want to | Use |
| --- | --- |
| Let a reader save the chart in front of them | [The export menu](/docs/export/in-the-browser) |
| Email a report every Monday | FusionExport. [Email a report on a schedule](/docs/fusionexport/languages#email-a-report-on-a-schedule) has the code |
| Put a "Download as PDF" button on a whole dashboard | FusionExport. [Save what a reader sees](/docs/fusionexport/dashboards#save-what-a-reader-sees) has the code |
| Put a chart in a Word file or on a slide, by program | FusionExport |
| Make a thousand charts at once | FusionExport. [Export in bulk](/docs/fusionexport/bulk) shows how |

The export menu needs one setting and no server. Both can be used on the same page.

## The parts

| Part | What it does |
| --- | --- |
| [The server](/docs/fusionexport/installation) | Draws the charts, on a machine of yours |
| [A client for your language](/docs/fusionexport/languages) | Sends charts from your code, and saves the files |
| [The command line](/docs/fusionexport/command-line) | Does the same from a terminal, without code |

You always need the server. Add a client if you write code, or the command line if you don't. Both talk to the server over HTTP, on port 1337.

This is what happens in one export:

1. Your code puts the chart and the format into an `ExportConfig`.
2. The client sends it to the server.
3. The server draws the chart in a browser engine without a window.
4. The server takes a picture or prints the page, and sends the file back.
5. The client saves the file in your folder, or returns its bytes.

The server is yours, so your data doesn't go to an outside service.

## Export your first chart

You need Node.js for this program. The [languages page](/docs/fusionexport/languages) has a program for each of the other languages.

1. [Start the server](/docs/fusionexport/installation#start-it). It waits on `127.0.0.1:1337`.

2. Install the client.

```bash tab="npm"
npm install fusionexport-node-client
```

```bash tab="pnpm"
pnpm add fusionexport-node-client
```

```bash tab="yarn"
yarn add fusionexport-node-client
```

3. Save this as `export.mjs`.

```js
import { ExportConfig, ExportManager } from "fusionexport-node-client";

const chart = {
  type: "bar2d",
  width: 700,
  height: 400,
  dataSource: {
    chart: { theme: "fusion", caption: "The tallest known trees", numberSuffix: " m" },
    data: [
      { label: "Coast redwood", value: 116.1 },
      { label: "Himalayan cypress", value: 102.3 },
      { label: "Yellow meranti", value: 100.8 },
    ],
  },
};

const config = new ExportConfig().set("chartConfig", chart).set("type", "png");
const server = new ExportManager({ host: "127.0.0.1", port: 1337 });

const files = await server.export(config, "exports");
console.log(files);
```

4. Run it with `node export.mjs`. The picture is in the folder `exports`, as `export--1.png`.

> [!TIP]
> `Unable to connect to FusionExport server` means that the server isn't running, or that it listens on another port.

To get a PDF, change `"png"` to `"pdf"` and run the program again.

To export your own chart, copy the object you pass to `new FusionCharts()` into `chart`:

- Leave out `renderAt` and `events`.
- Set `width` and `height`. On a page a chart can fill its box, but a file has no box.

The server draws with its own copy of FusionCharts. To get the same themes and chart types as on your pages, [give it your copy](/docs/fusionexport/charts#draw-with-your-own-copy-of-fusioncharts).

## What it can read

- [Charts, also from FusionStock](/docs/fusionexport/charts), as JSON.
- [Whole dashboards](/docs/fusionexport/dashboards), as an HTML page with places for the charts.
- [Charts of other libraries](/docs/fusionexport/dashboards#export-charts-of-another-library), as an HTML page.
- [SVG files](/docs/fusionexport/charts#convert-an-svg-file), to turn into a PNG or a PDF.

## What it can write

| You need | Ask for |
| --- | --- |
| A picture | `png` or `jpg` |
| A drawing to edit | `svg` |
| A page to print or attach | `pdf` |
| The numbers behind the chart | `xlsx` or `csv` |

[Files, sizes and quality](/docs/fusionexport/output) compares the formats, and sets the paper and the names.

## Common questions

**Does it work without an internet connection?** Yes. The server brings what it needs. Only a chart or a page that loads something from the web needs a connection.

**Do I need a license to try it?** No. Without a key, FusionExport has all its features and puts a trial mark on the files. [License key](/docs/fusionexport/license) shows how to remove the mark.

## Related

```tiles
- [Install the server](/docs/fusionexport/installation) Start it on Linux, Windows, Mac or Docker.
- [Export dashboards](/docs/fusionexport/dashboards) Put several charts on one page.
- [Files, sizes and quality](/docs/fusionexport/output) Choose the format and the paper.
- [License key](/docs/fusionexport/license) Remove the trial mark from your files.
```
