---
title: Files, sizes and quality
line: Choose the format and size of your files
search: File formats, sizes and quality of exports
description: Choose the format and the size of the files that FusionExport makes, print on paper, and name the files.
---

These options set what kind of file FusionExport makes, and how large and sharp it is. Without them you get a PNG called `export--1.png`.

Two options are enough for most exports. `type` sets the format, and `quality` sets how sharp a picture is:

```js
config.set("type", "pdf");
config.set("quality", "best");
```

The code on this page is for Node.js. `config` is the `ExportConfig` of your [export](/docs/fusionexport/languages), and the other languages use the same names.

None of these options change the chart itself. For that, see [Make a chart fit for paper](/docs/fusionexport/charts#make-a-chart-fit-for-paper).

## Choose a format

| `type` | Made from | Good for |
| --- | --- | --- |
| `png` | Everything FusionExport can read | Slides and web pages |
| `jpg` | The same as `png` | A page with many photos |
| `pdf` | The same as `png` | Reports and print, also as an attachment |
| `html` | The same as `png` | A page to open in a browser |
| `svg` | Charts and SVG files | Editing in a drawing program |
| `csv` | Charts | The numbers, as text |
| `xls` `xlsx` | Charts | The numbers, in Excel |

If you aren't sure, use `png` for the screen and `pdf` for paper. A chart has thin lines and flat colors, which look cleaner as `png` than as `jpg`.

## Choose the quality

`quality` gives a picture more pixels, so it stays sharp on a slide or in print. The layout of the chart stays the same, because the text and the lines grow with the picture.

| `quality` | Size of the picture |
| --- | --- |
| `good` | As large as the chart |
| `better` | Twice as wide and high. This is the start value |
| `best` | Three times as wide and high |

A chart 700 pixels wide gives a picture 1400 pixels wide with `better`. Use `best` for print, and `good` when files have to be small.

## Set the size

The size decides how much room the chart has, and so how large its text looks. For a small picture, make the chart small and the quality high. If you make a large chart and shrink it later, nobody can read its text.

For one chart, set `width` and `height` in the chart itself:

```js
config.set("chartConfig", { type: "column2d", width: 1200, height: 600, dataSource });
```

For a dashboard, set the size of the window it is drawn in:

```js
config.set("templateWidth", 1200);
config.set("templateHeight", 1800);
```

Charts with a width of `"100%"` then fill their places in that window.

## Print on paper

`templateFormat` gives a PDF the size of a sheet of paper. Without it, a printer may shrink the page or cut it off. `templateFormat` wins over `templateWidth` and `templateHeight`.

```js
config.set("type", "pdf");
config.set("templateFormat", "A4");
config.set("orientation", "landscape");
config.set("pageMargin", { top: "15mm", right: "10mm", bottom: "15mm", left: "10mm" });
```

| Format | Inches |
| --- | --- |
| `Letter` | 8.5 × 11 |
| `Legal` | 8.5 × 14 |
| `Tabloid` | 11 × 17 |
| `Ledger` | 17 × 11 |
| `A3` | 11.7 × 16.5 |
| `A4` | 8.27 × 11.7 |
| `A5` | 5.83 × 8.27 |

- **Paper sizes** go up to `A0`. Office printers hold `Letter` in the USA and Canada, and `A4` in most of the world.
- **Margins** take the units of CSS, such as `mm` and `in`. For the same margin on all sides, pass one text, such as `config.set("pageMargin", "15mm")`.
- **Pictures** have no paper size. FusionExport ignores `templateFormat` for them, with a note in the console.
- **`orientation`** works in the Node.js and PHP clients only. In the others, set a wide `templateWidth` and leave out the format.

## Add page numbers

A PDF can have a line at the top and at the bottom of each page:

```js
config.set("headerEnabled", true);
config.set("footerEnabled", true);
```

| Line | On the left | On the right |
| --- | --- | --- |
| Header | The title of the page | Its address |
| Footer | The page number | The date |

To choose the parts yourself, list them. Each part takes a `position`, which is `left` or `right`, and a `style` with CSS. This footer has the title on the left and the page number on the right:

```js
config.set("footerComponents", {
  title: { position: "left", style: "color: #555555;" },
  pageNumber: { position: "right", style: "color: #555555;" },
});
```

| Part | What it shows |
| --- | --- |
| `title` | The title of the page |
| `url` | Its address |
| `date` | The date |
| `pageNumber` | The number of the page |
| `logo` | A picture. Give its full web address in `src` |

- In Java and C#, pass the list as JSON text.
- The lines need room. Set a `pageMargin` at the top and the bottom, so that they don't cover your charts.

## Name the files

`outputFile` sets the name of the files. It can have places that FusionExport fills in. Leave out the ending, because `type` adds it.

```js
config.set("outputFile", "eclipses-<%= number(1) %>");
```

| In the name | Becomes |
| --- | --- |
| `<%= number(1) %>` | 1, 2, 3 for the first chart, the second and the third |
| `<%= number(10, 100, 10) %>` | 10, 20, 30, up to 100 |
| `<%= timestamp() %>` | The time of the export, in milliseconds |

A plain name without places works for a single file. For several, keep a place in it, or each file overwrites the one before.

### Take the names from your data

For names such as the title of a chart, write a small script and name its parts in `outputFile`:

```js title="names.js"
module.exports = {
  title: (chart, index) => `${index}-${chart.dataSource.chart.caption}`,
  city: ["rome", "cairo", "tromso"],
};
```

```js
config.set("outputFileDefinition", "names.js");
config.set("outputFile", "daylight-<%= city %>");
```

- **A list** gives one entry to each chart, in order. This example names the files `daylight-rome`, `daylight-cairo` and `daylight-tromso`.
- **A function** gets the chart, its number in the list and the whole list, and returns a text. Write it with brackets, as in `<%= title() %>`.

## Get one zip file

With `false` as its third argument, `export` saves all files in a single zip file, for example to attach to an email.

```js
const [zip] = await server.export(config, "exports", false);
```

`zip` is the path of the file. Its name is always the same, so copy it to a name of your own if you make one every day.

## Common problems

| What you see | What to do |
| --- | --- |
| The picture looks soft on a slide | Set `quality` to `best`, or give the chart a larger `width` |
| The text is tiny | The chart is too large for its place. Make `width` and `height` smaller, and the quality higher |
| A printer cuts the page off | Set `templateFormat` to the paper it holds |
| `orientation is not allowed` | Your client doesn't know it. Set a wide `templateWidth` and leave out the format |
| No line with page numbers | `headerEnabled` and `footerEnabled` work for a PDF only |
| Only one file of many is there | They all got the same name. Put `<%= number(1) %>` in `outputFile` |
| `gif is not in supported set` | The message lists the formats that work |

## Related

```tiles
- [Export in bulk](/docs/fusionexport/bulk) Many charts in one go.
- [Save to cloud storage](/docs/fusionexport/storage) Send the files to Amazon S3 or FTP.
- [Export dashboards](/docs/fusionexport/dashboards) Several charts on one page.
- [Options](/docs/fusionexport/options) Everything you can set.
```
