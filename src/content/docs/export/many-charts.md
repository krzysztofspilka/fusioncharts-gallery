---
title: Several charts at once
line: All the charts of a page in one file
search: Export several charts to a single PDF
description: Put all the charts of a page into one picture or one PDF, one under another or in a layout that you design yourself.
---

`FusionCharts.batchExport()` puts all the charts of a page into one picture or one PDF. Use it on a dashboard or a report that people want to send as one file. Without options it places the charts one under another. With options you choose the charts and where each one goes.

Only charts are saved. If the file needs the text around them too, see [save the whole page](#save-the-whole-page).

This page has two charts to try it with. The first one also has the button for both.

```js example title="Salt in a kilogram of seawater" height=340
{
  type: "doughnut2d",
  id: "salt",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The salt in a kilogram of seawater",
      numberSuffix: " g",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
      showPercentValues: 0,
      showLegend: 0,
    },
    data: [
      { label: "Chloride", value: 19.4 },
      { label: "Sodium", value: 10.8 },
      { label: "Sulfate", value: 2.7 },
      { label: "Magnesium", value: 1.3 },
      { label: "Others", value: 0.8 },
    ],
  },
  actions: {
    "Save both charts": () => FusionCharts.batchExport({ exportFileName: "seawater" }),
  },
}
```

This is the second chart:

```js example title="How deep the oceans are" height=300
{
  type: "bar2d",
  id: "depth",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Average depth of the oceans",
      numberSuffix: " m",
      paletteColors: "#3E92F0,#8A6EFF,#1FBD87,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Pacific", value: 3970 },
      { label: "Indian", value: 3741 },
      { label: "Atlantic", value: 3646 },
      { label: "Southern", value: 3270 },
      { label: "Arctic", value: 1205 },
    ],
  },
}
```

Press "Save both charts" under the first chart. You get one PNG with both charts, each at the size it has on the page. The button calls `batchExport` with only a file name.

## Save all charts of a page

1. **Draw the charts**, and wait until all of them are on the page.
2. **Add a button.** The menu of a chart has no entry for this.
3. **Call `FusionCharts.batchExport()`** when somebody presses the button.

```js
document.getElementById("save-all").addEventListener("click", () => {
  FusionCharts.batchExport({ exportFileName: "seawater", exportFormat: "pdf" });
});
```

A PDF with every chart should land in your downloads. The function belongs to `FusionCharts` and not to a chart, so it works the same in every framework. The charts don't need `exportEnabled` for it.

## Choose the charts and the layout

Name the charts by `id`, and say where each one goes. All numbers are pixels, counted from the top left corner of the picture.

```js
FusionCharts.batchExport({
  exportFileName: "seawater",
  exportFormat: "png",
  imageWidth: 1000,
  imageHeight: 400,
  background: { bgColor: "#FFFFFF" },
  charts: [
    { id: "salt", x: 0, y: 0, width: 500 },
    { id: "depth", x: 500, y: 0, width: 500 },
  ],
});
```

| Option | What it does | Default |
| --- | --- | --- |
| `charts` | The charts to include, with their place | All charts, one under another |
| `imageWidth` `imageHeight` | The size of the whole picture | As large as the charts need |
| `background` | `bgColor` colors the space between charts | White |
| `exportFormat` | `png`, `jpeg` or `pdf` | `png` |
| `exportFileName` | The name without the ending | `FusionCharts` |

- **Size of a chart.** Set only the `width`, and the height follows. If you set both, keep the proportions, or the letters look squeezed.
- **Order.** Without `x` and `y`, the charts follow each other in the order of your list:

```js
FusionCharts.batchExport({ charts: [{ id: "depth" }, { id: "salt" }] });
```

### Copy the layout of the page

On a dashboard, the charts already have a layout. This function measures the layout and passes it on, so the picture looks like the page:

```js
function saveDashboard(board) {
  const frame = board.getBoundingClientRect();
  const charts = Object.values(FusionCharts.items)
    .filter((chart) => board.contains(chart.ref))
    .map((chart) => {
      const place = chart.ref.getBoundingClientRect();
      return { id: chart.id, x: place.left - frame.left, y: place.top - frame.top, width: place.width, height: place.height };
    });

  FusionCharts.batchExport({
    exportFileName: "dashboard",
    imageWidth: frame.width,
    imageHeight: frame.height,
    charts,
  });
}

saveDashboard(document.getElementById("board"));
```

`chart.ref` is the element a chart is drawn in. The function measures the page each time, so it also works after the layout has changed on a small screen.

## Save the whole page

To keep the text and the tables around the charts, print the page. Every browser can save a print as a PDF.

```js
window.print();
```

A few lines of CSS improve the print. These hide the buttons and keep a chart from being cut in two:

```css
@media print {
  nav,
  button {
    display: none;
  }

  .chart {
    break-inside: avoid;
  }
}
```

## Save one file for each chart

`FusionCharts.items` holds every chart on the page. Export the charts one after another, and give each file its own name.

```js
for (const [id, chart] of Object.entries(FusionCharts.items)) {
  chart.exportChart({ exportFormat: "png", exportFileName: id });
}
```

Each chart needs `exportEnabled: 1` for this. The browser may ask readers whether your page can save several files.

## Send reports on a schedule

`batchExport` needs an open page. To make files on a schedule or for many customers, use [FusionExport](/docs/fusionexport/dashboards), which draws charts and whole dashboards on a server. It keeps the text and the tables too.

## Common problems

| What you see | What to do |
| --- | --- |
| A chart is missing | Its `id` in `charts` has a typing error, or the chart wasn't drawn yet |
| No file appears | None of the names in `charts` is the `id` of a chart on the page |
| The file has a chart you don't want | Name the charts you want in `charts` |
| The letters look squeezed | `width` and `height` don't fit the chart. Leave one of them out |
| Charts cover each other | A chart is larger than the space you left. Change `x` and `y`, or give the chart a smaller `width` |
| The titles of the page are missing | Only charts are saved. [Print the page](#save-the-whole-page), or use FusionExport |

## Related

```tiles
- [Export in the browser](/docs/export/in-the-browser) Save a single chart.
- [Dashboards](/docs/dashboards/overview) Charts that work together on a page.
- [Export dashboards](/docs/fusionexport/dashboards) A page with texts and charts, made on a server.
```
