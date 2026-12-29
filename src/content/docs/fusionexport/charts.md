---
title: Export charts
line: Save a chart as a picture or a PDF
search: Export a chart to PNG, SVG or PDF on a server
description: Send a chart, a FusionStock chart or an SVG file to FusionExport, and choose the copy of FusionCharts that draws it.
---

`chartConfig` tells FusionExport which chart to draw. It takes the object that you pass to `new FusionCharts()` on your page. The server draws the chart as a browser would, and saves it as a file.

This page shows how to export one chart, and what to change so that it works without a page around it. For several charts on one page, see [Export dashboards](/docs/fusionexport/dashboards).

You need a [running server](/docs/fusionexport/installation) and a [client](/docs/fusionexport/languages). The code on this page is for Node.js. The languages page has `server`, and the same calls in the other languages.

This program exports two peaks as a chart 800 pixels wide:

```js
const config = new ExportConfig();

config.set("chartConfig", {
  type: "msbar2d",
  width: 800,
  height: 450,
  dataSource: {
    chart: { caption: "Two peaks", theme: "fusion", numberSuffix: " m" },
    categories: [{ category: [{ label: "Everest" }, { label: "K2" }] }],
    dataset: [
      { seriesName: "Height", data: [{ value: 8849 }, { value: 8611 }] },
      { seriesName: "Rise above the land around", data: [{ value: 8849 }, { value: 4020 }] },
    ],
  },
});

const files = await server.export(config, "exports");
```

With all five peaks, the file shows this:

```js example title="The chart in the file" height=420
{
  type: "msbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "K2 is high, but it doesn't stand out as much",
      numberSuffix: " m",
      formatNumberScale: 0,
      showValues: 0,
    },
    categories: [
      {
        category: [
          { label: "Everest" },
          { label: "K2" },
          { label: "Aconcagua" },
          { label: "Denali" },
          { label: "Kilimanjaro" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Height",
        data: [{ value: 8849 }, { value: 8611 }, { value: 6961 }, { value: 6190 }, { value: 5895 }],
      },
      {
        seriesName: "Rise above the land around",
        data: [{ value: 8849 }, { value: 4020 }, { value: 6961 }, { value: 6140 }, { value: 5885 }],
      },
    ],
  },
}
```

Three things differ from a chart on a page:

- **Size.** Set `width` and `height` in pixels, because a file has no page to take a size from.
- **Place.** Leave out `renderAt`. Only [dashboards](/docs/fusionexport/dashboards) need it.
- **Functions.** The client sends the chart as JSON, which holds no functions, so `events` get lost. Use a [script](/docs/fusionexport/dashboards#run-a-script-before-the-picture) instead.

## Make a chart fit for paper

In a file, readers can't point at a bar to see its value. These changes help:

| On a page | In a file |
| --- | --- |
| The tooltip shows the value | `showValues: 1` writes it on the chart |
| The page explains where the numbers come from | A `subCaption` with the source and the date |
| A dark background fits a dark page | A light theme saves ink |
| A scroll chart shows a part at a time | The same chart without scrolling, such as `mscolumn2d` for `scrollcolumn2d` |

> [!WARNING]
> The file of a scroll chart shows only the part you see before you scroll. The rest is missing.

Change the settings in your code, and keep one chart for both. Here `chart` is the object your page uses:

```js
const forPaper = {
  ...chart,
  width: 800,
  height: 450,
  dataSource: {
    ...chart.dataSource,
    chart: { ...chart.dataSource.chart, theme: "fusion", showValues: 1 },
  },
};

config.set("chartConfig", forPaper);
```

## Use a chart file

`chartConfig` also takes the path of a `.json` file. Use one for a chart that doesn't change, or that people edit who don't write code.

```js
config.set("chartConfig", "charts/peaks.json");
```

A list of charts in that file gives you [one file per chart](/docs/fusionexport/bulk).

## Load the data from an address

With `dataFormat: "jsonurl"`, the chart fetches its data itself:

```js
config.set("chartConfig", {
  type: "column2d",
  width: 800,
  height: 450,
  dataFormat: "jsonurl",
  dataSource: "https://example.com/data/peaks.json",
});
```

The server has to be able to reach the address. The request carries no cookies or keys of your readers.

## Export a FusionStock chart

On a page, you build a data table and pass it as `data`. That table is a live object, which JSON can't hold. For an export, pass the rows and the schema side by side. The server then builds the table:

```js
config.set("chartConfig", {
  type: "timeseries",
  width: 900,
  height: 500,
  dataSource: {
    data: {
      data: [["2026-01-05", 61.1], ["2026-01-12", 62.4]],
      schema: [
        { name: "Date", type: "date", format: "%Y-%m-%d" },
        { name: "Dollars", type: "number" },
      ],
    },
    caption: { text: "A barrel of Brent oil" },
    yAxis: [{ plot: "Dollars", format: { prefix: "$" } }],
  },
});
```

`dataSource.data` holds another `data` with the rows, and the `schema` beside it. Both can be web addresses instead. For the rest of the chart, see [FusionStock](/docs/fusionstock/overview).

## Convert an SVG file

`inputSVG` turns an SVG file into a picture or a PDF, for example a logo for a mail program that can't show SVG. The result keeps the size of the drawing.

```js
const config = new ExportConfig();
config.set("inputSVG", "logo.svg");
config.set("type", "png");

await server.export(config, "exports");
```

Use either `inputSVG` or `chartConfig` in one export, and not both.

## Draw with your own copy of FusionCharts

The server comes with a copy of FusionCharts, and can only draw with the themes and maps in it. Give it your own copy in these cases:

- A chart looks different in the file than on your page.
- The server doesn't know a chart type that your page uses.
- You use a theme of your own, or maps.

1. Copy the `js` folder of your FusionCharts download, with the folders `maps` and `themes` in it. Name it `fusioncharts`, and put it beside the server.

2. Start the server with it:

```bash
./fusionexport --library-directory-path ./fusioncharts
```

3. Export the chart again. It should now look as on your page.

Copy the folder again each time you update FusionCharts in your project.

## Export the numbers instead

A `type` of `csv` or `xlsx` saves the data of the chart as a table. That works for charts, and not for dashboards or SVG files. In the browser, [the export menu](/docs/export/chart-data) does the same.

## Common problems

| What you see | What to do |
| --- | --- |
| The chart is a different size than on your page | Set `width` and `height` in the chart, in pixels |
| The theme is missing | The server's copy doesn't have it. [Give it yours](#draw-with-your-own-copy-of-fusioncharts) |
| Half of the columns are missing | It is a scroll chart. Use the type without scrolling for the file |
| "No data to display" | The server can't reach the address of the data, or the data has another form than the type needs |
| `JSON structure is invalid` | The chart has no `type` or no `dataSource` |
| A FusionStock chart stays empty | Put the rows and the `schema` inside `dataSource.data`, as above |

If you can't see why a file is wrong, draw the same object on a page first. What fails there fails in the export too.

## Related

```tiles
- [Export dashboards](/docs/fusionexport/dashboards) Several charts on one page.
- [Files, sizes and quality](/docs/fusionexport/output) PNG, PDF, Excel and more.
- [Export in bulk](/docs/fusionexport/bulk) Many charts in one go.
- [Options](/docs/fusionexport/options) Everything you can set.
```
