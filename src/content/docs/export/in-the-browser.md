---
title: Export in the browser
line: Save a chart as a file, with no server
search: Export a chart to PNG or PDF in the browser
description: Let people save a chart as a picture or a PDF, from its own menu or from a button you add, with no server involved.
---

Every FusionCharts chart can save itself as a file. One setting, `exportEnabled`, adds a menu to the corner of the chart, and the reader picks a format there. The browser makes the file, so you don't need a server.

Use this page when readers export one chart at a time. For other cases, see:

- [Several charts at once](/docs/export/many-charts), to put all charts of a page into one file
- [FusionExport](/docs/fusionexport/overview), to make files on a server with no browser open

Open the menu in the corner of this chart, or press one of the buttons. A file lands in your downloads.

```js example title="What gemstones are made of" height=380
{
  type: "stackedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What three gemstones are made of, by weight",
      numberSuffix: "%",
      exportEnabled: 1,
      exportFileName: "gemstones",
    },
    categories: [{ category: [{ label: "Emerald and aquamarine" }, { label: "Amethyst and citrine" }, { label: "Ruby and sapphire" }] }],
    dataset: [
      { seriesName: "Oxygen", data: [{ value: 53.58 }, { value: 53.26 }, { value: 47.07 }] },
      { seriesName: "Silicon", data: [{ value: 31.35 }, { value: 46.74 }, {}] },
      { seriesName: "Aluminum", data: [{ value: 10.04 }, {}, { value: 52.93 }] },
      { seriesName: "Beryllium", data: [{ value: 5.03 }, {}, {}] },
    ],
  },
  actions: {
    "Save a PNG": (chart) => chart.exportChart({ exportFormat: "png" }),
    "Save a PDF": (chart) => chart.exportChart({ exportFormat: "pdf" }),
  },
}
```

`exportEnabled: 1` adds the menu, and `exportFileName` names the file. The buttons call the method `exportChart`, which does the same as an entry in the menu.

## Turn export on

1. **Set `exportEnabled` to `1`** in the `chart` part of your `dataSource`.
2. **Name the file** with `exportFileName`, without an ending. Otherwise every file is called "FusionCharts".
3. **Open the menu** in the top right corner of the chart, and pick a format.

```js program title="A chart with an export menu"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How many adult teeth",
      exportEnabled: 1,
      exportFileName: "teeth",
    },
    data: [
      { label: "Human", value: 32 },
      { label: "Dog", value: 42 },
      { label: "Cat", value: 30 },
    ],
  },
}
```

You should find the file in your downloads. It shows the chart as it is at that moment. A series the reader has hidden stays hidden, and the menu itself isn't in the picture.

## Choose a format

| Format | What you get | Good for |
| --- | --- | --- |
| `png` | A picture | Slides, documents and chat |
| `jpg` | A picture | Places that accept only JPG |
| `svg` | A drawing that stays sharp at every size | Print and design tools |
| `pdf` | One page with the chart on it, as a picture | Sending and printing |
| `csv` | The numbers as text | Any spreadsheet or program |
| `xlsx` | The numbers as an Excel file | Excel. It needs [a file of its own](#add-excel-export) |

If you don't know which ones to offer, take `png` for the picture and `csv` for the numbers. Most programs open them. [Export options](/docs/export/options) shows how to offer only some formats and how to rename them in the menu.

## Use your own button

Call `exportChart` to save a chart from a button of your own. To make your button the only way, hide the menu with `exportShowMenuItem: 0`.

```js
document.getElementById("save").addEventListener("click", () => {
  chart.exportChart({ exportFormat: "png", exportFileName: "gemstones" });
});
```

The button needs the chart object. [Methods](/docs/interactivity/methods#get-the-chart) shows how to get it in each framework. `exportChart` exists once the chart is on the page, so don't call it before `render()`.

> [!WARNING]
> Keep `exportEnabled: 1`, even with your own button. Without it `exportChart` does nothing and gives no message.

To know when the file is ready, listen to the `exported` event. [Run code before and after](/docs/export/options#run-code-before-and-after) has an example.

## Add Excel export

The menu offers Excel only when the file for it is loaded.

- **With script tags**, you have nothing to do. The chart loads the file from the folder that holds `fusioncharts.js`.
- **In a project with a bundler**, import the file yourself:

```js
import FusionCharts from "fusioncharts/core";
import ExcelExport from "fusioncharts/features/excelexport";

FusionCharts.addDep(ExcelExport);
```

The menu then has an entry for XLSX. [Export the data](/docs/export/chart-data) shows what the Excel file holds.

## Save a larger picture

A PNG has the size the chart has on the page, which can be too small for a slide. There are two ways to get a larger one.

| You want | Do this |
| --- | --- |
| More room around the letters, for more labels | [Draw a larger copy](#draw-a-larger-copy) |
| The same picture with more pixels | [Scale the drawing](#scale-the-drawing) |
| No pixels at all, for print | Export as `svg` |

### Draw a larger copy

Draw a copy out of sight, at the size you want, and export that. The letters keep their size, and the chart around them grows.

```js
function saveLarge(chart) {
  const box = document.createElement("div");
  box.style.cssText = "position: absolute; left: -9999px";
  document.body.append(box);

  const copy = chart.clone({
    width: 1800,
    height: 1000,
    events: {
      renderComplete: (event) => event.sender.exportChart({ exportFormat: "png" }),
      // The download starts after this event, so wait before you remove the copy.
      exported: (event) =>
        setTimeout(() => {
          event.sender.dispose();
          box.remove();
        }, 1000),
    },
  });
  copy.render(box);
}
```

### Scale the drawing

Take the drawing as SVG, and paint it on a canvas at twice the size. The result looks the same as on the page, with four times the pixels.

```js
async function saveSharp(chart, name, scale = 2) {
  const drawing = new Blob([chart.getSVGString()], { type: "image/svg+xml" });
  const picture = new Image();
  picture.src = URL.createObjectURL(drawing);
  await picture.decode();

  const canvas = document.createElement("canvas");
  canvas.width = picture.naturalWidth * scale;
  canvas.height = picture.naturalHeight * scale;
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${name}.png`;
  link.click();
  URL.revokeObjectURL(picture.src);
}
```

This way needs no `exportEnabled`. If your chart uses a web font, the letters change to a standard font, because a picture can't load fonts.

## Save all of a scroll chart

A [scroll chart](/docs/charts/scroll) saves only the part that is on the screen. To get all of it, draw a wide copy that shows every column at once:

```js
const source = chart.getJSONData();
const count = source.categories[0].category.length;

const copy = chart.clone({
  width: count * 45,
  height: 400,
  dataSource: { ...source, chart: { ...source.chart, numVisiblePlot: count } },
});
```

Draw and export the copy as [`saveLarge`](#draw-a-larger-copy) does. This works well up to about fifty columns. With more, the picture gets too wide to read, so offer a CSV file with the numbers instead.

## Get the picture in your code

`getSVGString` returns the drawing as text. Use it to show a preview, or to put the chart into a document you build.

```js
const svg = chart.getSVGString();
const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));

document.getElementById("preview").src = url;
```

Wait for the `renderComplete` event before you call `getSVGString`. An unfinished chart gives you an unfinished drawing.

## Print a chart

`chart.print()` opens the print window of the browser, with only this chart on the paper. Most browsers can also save a print as a PDF. To print the whole page, use `window.print()`.

## Keep it in the browser

With the default settings, charts export in the browser, with one exception. If the browser can't read a picture inside the chart, such as a logo that is missing, the chart is sent to FusionCharts' export server and drawn there.

For charts with private numbers, use these two settings:

- **Set `exportMode` to `client`.** The browser then always makes the file, without the picture it couldn't read.
- **Leave `exportAction` out,** or set it to `download`. With `save` or `download-save`, the chart is sent to your [`exportHandler`](/docs/export/on-your-server), or to FusionCharts' export server if you set none.

## Common problems

| What you see | What to do |
| --- | --- |
| The file is cut off | A scroll chart saves what is on the screen. [Save all of it](#save-all-of-a-scroll-chart), or offer CSV |
| The logo is missing | The picture comes from another domain. Serve it from your own |
| `exportChart` does nothing | Set `exportEnabled` to `1` |
| "exportChart is not a function" | The chart isn't drawn yet. Call the method after `render()` |
| An error with `xlsx` | The [file for Excel](#add-excel-export) isn't loaded |
| Your security policy blocks the export | Pictures need `img-src data:`. [Content security policy](/docs/security/content-security-policy) has a policy that works |

## Related

```tiles
- [Export options](/docs/export/options) File names, menu texts and what happens after.
- [Export the data](/docs/export/chart-data) CSV and Excel, and what goes into them.
- [Several charts at once](/docs/export/many-charts) One file for the whole page.
- [FusionExport](/docs/fusionexport/overview) Make files on a server, with no browser open.
```
