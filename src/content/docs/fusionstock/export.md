---
title: Export
line: Save a chart as a picture or a data file
search: Export a time series as a picture or data
description: Let readers save a FusionStock chart as a picture or a data file, from its menu or from a button on your page.
---

Set `chart.exportEnabled` to `1`, and readers can save a FusionStock chart from a menu at its top right. They get the chart as a picture, or its rows as a data file. The export runs in the browser, so you need no server for it.

This page covers what is different in a FusionStock chart: which dates and which rows are in the file. For everything else, see [Export in the browser](/docs/export/in-the-browser), which counts for all charts.

Zoom to a few weeks first, then click a button. Your browser saves a file.

```js example title="Save this chart" height=440
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Sunrise", type: "number" },
    { name: "Sunset", type: "number" },
  ],
  data: "ushuaia-sun.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0722A,#8A6EFF", exportEnabled: 1, exportFileName: "ushuaia", multiCanvas: 0 },
    caption: { text: "The sun in Ushuaia, Argentina, in 2026" },
    yAxis: [{ plot: [{ value: "Sunrise", type: "line" }, { value: "Sunset", type: "line" }], title: "Hour of the day" }],
  },
  actions: {
    "Save as PNG": (chart) => chart.exportChart({ exportFormat: "png" }),
    "Save as PDF": (chart) => chart.exportChart({ exportFormat: "pdf" }),
    "Save as Excel": (chart) => chart.exportChart({ exportFormat: "xlsx" }),
    "Save the data": (chart) => chart.exportChart({ exportFormat: "csv" }),
  },
}
```

`exportFileName` names the file. The buttons call `exportChart` with a format. They need `exportEnabled: 1` too, even when the menu is hidden.

## Choose a format

| Format | What you get | Good for |
| --- | --- | --- |
| `png`, `jpg` | A picture | Slides and documents |
| `svg` | A drawing that stays sharp at every size | Print |
| `pdf` | One page with the chart | Reports |
| `csv` | The rows | Any spreadsheet |
| `xlsx` | The rows | Excel |

The menu has all formats by default. To shorten it, list the formats you want in `exportFormats`, each with its text. This menu has one picture format and one for the numbers:

```js
chart: {
  exportEnabled: 1,
  exportFormats: "PNG=Save the picture|CSV=Save the numbers",
}
```

`exportShowMenuItem: 0` hides the menu. Your own buttons still work. For Excel in a project with a bundler, [add its module](/docs/export/in-the-browser#add-excel-export).

## What the picture shows

A picture or a PDF shows the chart as the reader sees it, with the dates on screen. A series that is hidden in the legend is missing from the picture too.

The navigator and the range buttons are also in the picture.

### Save a picture without the controls

To leave out the navigator and the range buttons, draw a copy of the chart outside the visible page. Give the copy the same dates, [hide its controls](/docs/fusionstock/time-navigator#show-less) and save the copy.

```js
function saveClean(chart) {
  const { start, end } = chart.getTimeSelection();
  // The format of the date column in your schema
  const day = (time) => FusionCharts.Utils.formatDate(time, "%Y-%m-%d");

  // The names in it are all lowercase
  const source = chart.getJSONData();
  source.navigator = { enabled: 0 };
  source.extensions = {
    standardrangeselector: { enabled: "0" },
    customrangeselector: { enabled: "0" },
  };
  source.xaxis = { ...source.xaxis, initialinterval: { from: day(start), to: day(end) } };

  const box = document.createElement("div");
  box.style.cssText = "position: absolute; left: -9999px";
  document.body.append(box);

  const copy = chart.clone({
    width: 1000,
    height: 500,
    dataSource: source,
    events: {
      renderComplete: ({ sender }) => sender.exportChart({ exportFormat: "png" }),
      exported: ({ sender }) =>
        setTimeout(() => {
          sender.dispose();
          box.remove();
        }, 1000),
    },
  });
  copy.render(box);
}
```

To save a larger picture, change `width` and `height` of the copy.

## What the data file holds

A CSV or Excel file holds the whole table behind the chart.

- It has every row, including the days that aren't on screen.
- It has every column, including those the chart doesn't draw.
- Dates are written as in your data, in a column named "Date Time".
- Numbers have no unit, such as `$` or `%`.
- Rows you added with [`feedData()`](/docs/fusionstock/live-data) are missing.

### Save the grouped numbers

The points on screen are [grouped by time](/docs/fusionstock/grouping), and the rows in the file aren't. To save groups, such as twelve months in place of 365 days, group the table with the [data engine](/docs/fusionstock/data-engine) and write the file yourself:

```js
const { groupBy } = FusionCharts.DataStore.Operators;
const { DatetimeUnits, formatDate } = FusionCharts.Utils;

const months = table.query(
  groupBy(
    [{ column: "Date", timeUnit: DatetimeUnits.Month }],
    [{ column: "Sunrise", operation: "avg", outputAs: "Average" }],
  ),
);

const lines = months
  .getData()
  .data.map(([month, average]) => `${formatDate(month.start, "%Y-%m")},${average}`);

const file = new Blob([["Month,Average sunrise", ...lines].join("\n")], { type: "text/csv" });
const link = document.createElement("a");
link.href = URL.createObjectURL(file);
link.download = "sunrise-by-month.csv";
link.click();
```

## Get the text instead of a file

To use the content in your own code, for example to copy it, call one of these methods.

| Method | What it returns |
| --- | --- |
| `chart.getDataAsCSV()` | The data as CSV text |
| `chart.getSVGString()` | The drawing as SVG text |

This line copies the data to the clipboard:

```js
await navigator.clipboard.writeText(chart.getDataAsCSV());
```

[Export options](/docs/export/options) lists every export setting, such as file names and the texts of the menu.

## Common problems

| What you see | What to do |
| --- | --- |
| `exportChart()` has no effect | Set `chart.exportEnabled` to `1` |
| Excel is missing from the menu | Load its [module](/docs/export/in-the-browser#add-excel-export) |
| The file holds more rows than the chart shows | A data file always has the whole table. Filter the table with the [data engine](/docs/fusionstock/data-engine) and write your own |
| New rows are missing from the file | Rows from `feedData()` aren't part of it. Keep a list of your own |

## Related

```tiles
- [Export in the browser](/docs/export/in-the-browser) Formats, Excel and larger pictures.
- [Export options](/docs/export/options) File names, menu texts and what happens after.
- [Several charts at once](/docs/export/many-charts) One file for the whole page.
- [Data engine](/docs/fusionstock/data-engine) Group the rows before you save them.
```
