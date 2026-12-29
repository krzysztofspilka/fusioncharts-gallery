---
title: Export in bulk
line: Many charts with one call
search: Export hundreds of charts with one call
description: Export many charts with one call. Pass a list, name each file after its chart, and use more workers for large jobs.
---

FusionExport can export many charts with one call, for example one for each store or each city. Pass a list of charts in `chartConfig`, and you get one file for each. That is faster than one call per chart.

The charts can have different types and sizes, and can include [FusionStock charts](/docs/fusionexport/charts#export-a-fusionstock-chart). The format and the quality are the same for all charts of a call.

You need a [running server](/docs/fusionexport/installation) and a [client](/docs/fusionexport/languages). If your charts are files already, you can [export a folder](#export-a-folder-of-chart-files) without a program.

## Export a list of charts

1. **Get the numbers** for all the charts, for example with one query to your database.
2. **Turn each row into a chart** with the same function, so that they all look alike.
3. **Send the list** in one call.

This program does it for three cities. The numbers are the hours of daylight on the shortest and the longest day of the year.

```js
import { ExportConfig, ExportManager } from "fusionexport-node-client";

const daylight = { Tromso: [0, 24], London: [7.8, 16.6], Cairo: [10.2, 14.1] };

const charts = Object.entries(daylight).map(([city, [shortest, longest]]) => ({
  type: "bar2d",
  width: 600,
  height: 300,
  dataSource: {
    chart: {
      theme: "fusion",
      caption: `Daylight in ${city}`,
      numberSuffix: " h",
      yAxisMaxValue: 24,
    },
    data: [
      { label: "Shortest day", value: shortest },
      { label: "Longest day", value: longest },
    ],
  },
}));

const config = new ExportConfig().set("chartConfig", charts).set("type", "png");
const server = new ExportManager({ host: "127.0.0.1", port: 1337 });

console.log(await server.export(config, "exports"));
```

The program prints a list of three paths. The files are numbered in the order of the list, from `export--1.png` to `export--3.png`. This is the second one:

```js example title="The second file" height=300
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Daylight in London",
      numberSuffix: " h",
      yAxisMaxValue: 24,
      paletteColors: "#8A6EFF,#F0722A",
    },
    data: [
      { label: "Shortest day", value: 7.8 },
      { label: "Longest day", value: 16.6 },
    ],
  },
}
```

`yAxisMaxValue: 24` gives all three charts the same scale. Without it, each chart picks its own scale, and a city with short days looks like one with long days. Set the same limits on all charts that people will compare.

## Name each file after its chart

A small script can turn the title of each chart into a file name:

```js title="names.js"
module.exports = {
  slug: (chart) => chart.dataSource.chart.caption.toLowerCase().replace(/ /g, "-"),
};
```

```js
config.set("outputFileDefinition", "names.js");
config.set("outputFile", "<%= slug() %>");
```

The files are now called `daylight-in-tromso.png`, `daylight-in-london.png` and `daylight-in-cairo.png`.

Two charts with the same name overwrite each other. Add `<%= number(1) %>` when titles repeat. [Name the files](/docs/fusionexport/output#name-the-files) has the other ways.

## Put them all in one file

With `false` as the fourth argument of `export`, all charts go on one page:

```js
config.set("type", "pdf");
await server.export(config, "exports", true, false);
```

To arrange the charts yourself, export a [dashboard](/docs/fusionexport/dashboards). To keep a file for each chart and still send only one, ask for [a zip file](/docs/fusionexport/output#get-one-zip-file).

## Export a folder of chart files

The [command line](/docs/fusionexport/command-line) takes several files or a pattern. Two stars stand for all the folders inside.

```bash
fe --chart-config 'charts/**/*.json' --width 800 --height 400
```

`fe` saves the pictures in the folder `fusioncharts_export`, in the same folders as the chart files. A chart file with several charts gets a folder of its own.

```text
fusioncharts_export
├── export--1.png
├── export--2.png
└── europe
    ├── export--3.png
    └── export--4.png
```

`--width` and `--height` apply to every chart.

## Finish large jobs sooner

A few dozen charts need no changes. For thousands, do three things:

- **Use more workers.** Start the server with `./fusionexport --worker-count 6`, for example. Workers draw the charts, and more of them use more memory.
- **Make smaller calls.** Send a few hundred charts per call. One call gives one answer, so a mistake in one chart can cost you the whole batch.
- **Make smaller pictures.** Use `quality: "good"` when the pictures are small on the page.

This code splits a long list into calls of 200, and goes on when one of them fails:

```js title="in-parts.js"
const size = 200;
const failed = [];

for (let start = 0; start < charts.length; start += size) {
  const part = charts.slice(start, start + size);
  const config = new ExportConfig()
    .set("chartConfig", part)
    .set("type", "png")
    .set("outputFile", `chart-<%= number(${start + 1}) %>`);

  try {
    await server.export(config, "exports");
  } catch (error) {
    failed.push({ start, reason: error.message ?? error });
  }
}

console.log(failed.length ? failed : "All charts are saved");
```

`number(201)` starts counting at 201, so the parts don't overwrite each other's files. At the end, the console shows the parts that failed, or "All charts are saved".

## Common problems

| What you see | What to do |
| --- | --- |
| Fewer files than charts | Some have the same name. Add `<%= number(1) %>` to `outputFile` |
| `JSON structure is invalid` | One chart in the list has no `type` or no `dataSource`. Check rows without data |
| The batch runs out of time | Send fewer charts per call, or raise the server's [`timeout`](/docs/fusionexport/options#server-options) |
| The machine runs out of memory | Lower `--worker-count` or `quality` |
| The charts can't be compared | Give them all the same `yAxisMinValue` and `yAxisMaxValue` |

## Related

```tiles
- [Files, sizes and quality](/docs/fusionexport/output) Formats, names and zip files.
- [Save to cloud storage](/docs/fusionexport/storage) Send the files to Amazon S3 or FTP.
- [Command line](/docs/fusionexport/command-line) Export without writing code.
- [Install the server](/docs/fusionexport/installation) Add workers and keep it running.
```
