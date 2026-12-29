---
title: Export options
line: Fit the export menu to your readers
search: Chart export options and file names
description: Choose what the export menu of a chart offers and how its files are named, and run your own code before and after a save.
---

This page shows how to change the export menu of a chart and the file it saves. You can choose the entries and their texts, and run your own code around an export. The [table at the end](#every-export-setting) lists every setting.

The chart needs `exportEnabled: 1` first. [Export in the browser](/docs/export/in-the-browser) shows how to turn export on.

Open the menu of this chart. It has two entries with names of their own, and the events log what happens.

```js example title="Two formats, in your own words" height=360 try="Menu = exportShowMenuItem: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How many adult teeth",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
      exportEnabled: 1,
      exportShowMenuItem: 1,
      exportFileName: "teeth",
      exportFormats: "PNG=Save as a picture|PDF=Save as a PDF",
    },
    data: [
      { label: "Human", value: 32 },
      { label: "Dog", value: 42 },
      { label: "Cat", value: 30 },
      { label: "Pig", value: 44 },
    ],
  },
  events: {
    beforeExport: (event, args) => console.log("about to save", args.exportformat),
    exported: (event, args) => console.log("saved", args.fileName),
  },
}
```

`exportFormats` makes the two entries. When you pick one, `beforeExport` runs first. `exported` follows once the file is made. The "Menu" button hides the menu.

## Choose what the menu offers

`exportFormats` lists the formats, split by `|`. Write a text after `=` to change what the entry says. The entries come in your order, and formats you leave out don't show.

```js
chart: { exportFormats: "PNG=Save as a picture|CSV=Save the numbers" }
```

Say what readers get, not only the format:

| Format | A text that explains it |
| --- | --- |
| `PNG` | Save as a picture |
| `JPG` | Save as a photo file |
| `SVG` | Save for a design program |
| `PDF` | Save as a PDF |
| `CSV` | Save the numbers |
| `XLSX` | Save for Excel |

`XLSX` needs [a file of its own](/docs/export/in-the-browser#add-excel-export).

## Translate the menu

To translate the whole menu, set `lang` on the chart. With `lang: "german"`, the first entry reads "Exportieren als PNG". `lang` knows these languages:

- `english`
- `french`
- `german`
- `italian`
- `spanish`
- `portuguese`
- `catalan`

For any other language, write the texts yourself in `exportFormats`.

## Name the file

`exportFileName` takes a name without the ending. Without it, every file is called "FusionCharts". To put a date or a filter in the name, pass the name to `exportChart`:

```js
chart.exportChart({
  exportFormat: "png",
  exportFileName: `teeth-${new Date().toISOString().slice(0, 10)}`,
});
```

What you pass to `exportChart` wins over the settings of the chart, for that one export. The menu uses the name from the chart, so change that name when a filter changes:

```js
chart.setChartAttribute("exportFileName", `teeth-${animal}`);
```

Leave out signs that file systems don't allow, such as `/` and `:`. The browser replaces them with `_`.

## Run code before and after

| Event | When it fires | Use it to | Useful field |
| --- | --- | --- | --- |
| `beforeExport` | Someone picked a format | Stop the export with `event.preventDefault()` | `args.exportformat`, the format |
| `exported` | The file is made | Show a message, or count the download | `args.fileName`, the full name, such as `teeth.png` |
| `exportCancelled` | You stopped the export | Say why | `args.exportformat` |

```js
events: {
  beforeExport: (event) => {
    if (!signedIn) event.preventDefault();
  },
}
```

> [!WARNING]
> Stopping an export doesn't protect the data. The numbers are already in the browser.

### Count the downloads

To learn which charts people save, send a short note to your server each time. One listener on `FusionCharts` hears every chart on the page:

```js
FusionCharts.addEventListener("exported", (event, args) => {
  const note = JSON.stringify({ chart: event.sender?.id, file: args.fileName });
  navigator.sendBeacon("/api/exports", note);
});
```

Give your charts an `id`, or the notes hold made-up names such as `chartobject-1`. A file with [several charts](/docs/export/many-charts) has no chart as its sender, so the note holds only the file name.

## Change how the menu looks

The export menu is part of the chart's toolbar. [Toolbar](/docs/customization/toolbar) covers its place and its colors.

## Every export setting

All of these go into the `chart` part of your `dataSource`.

| Setting | What it does | Values | Default |
| --- | --- | --- | --- |
| `exportEnabled` | Turns export on | `0` or `1` | `0` |
| `exportShowMenuItem` | Shows the export menu. `exportChart` works without it | `0` or `1` | `1` |
| `exportFormats` | Sets the entries in the menu | Formats split by `\|`, with an optional text after `=` | Every format |
| `exportFileName` | Names the file | A name without the ending | `FusionCharts` |
| `lang` | Sets the language of the menu | [A language](#translate-the-menu) | `english` |
| `exportMode` | Says where the file is made | `auto`, `client` or `server` | `auto` |
| `exportAction` | Says where the file goes | `download`, `save` or `download-save` | `download` |
| `exportHandler` | Names the address that receives charts | An address on your server | FusionCharts' export server |
| `exportCallback` | Names a global function that gets the server's answer | The name as a text | None |

- **`exportMode`:** `client` makes the file in the browser. `auto` does the same in almost every case. [Keep it in the browser](/docs/export/in-the-browser#keep-it-in-the-browser) explains the exception.
- **`exportAction`:** `save` sends the chart to a server, and `download-save` also gives the reader the file. Both send it even with `exportMode: "client"`. Set your own `exportHandler`, or the chart goes to FusionCharts' export server. [Export on your server](/docs/export/on-your-server) explains the settings for your server.
- **Private numbers:** set `exportMode` to `client`, and leave `exportAction` out.

## Common problems

| What you see | What to do |
| --- | --- |
| The menu is missing | Set `exportEnabled` to `1`, and check that `exportShowMenuItem` isn't `0` |
| No Excel entry | Load the [file for Excel](/docs/export/in-the-browser#add-excel-export) |
| Every file is called "FusionCharts" | Set `exportFileName` |
| `exportFormats` has no effect | Split the formats with `\|`, not with a comma |

## Related

```tiles
- [Export in the browser](/docs/export/in-the-browser) The formats, and a button of your own.
- [Export the data](/docs/export/chart-data) What CSV and Excel files hold.
- [Toolbar](/docs/customization/toolbar) Move the menu or change its colors.
- [Localization](/docs/customization/localization) Charts in other languages.
```
