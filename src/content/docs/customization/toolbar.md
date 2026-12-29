---
title: Toolbar
line: The menu button of a chart
search: Show, move or hide the chart menu button
description: Show a chart's menu button, move it to another corner, add Print, color it, or hide it and use your own button.
---

Show, move or hide the buttons in the corner of a chart. This row of buttons is the toolbar. Its most common button opens a menu that saves the chart as a file.

Turn the menu on when readers need the chart in a report or a presentation. Leave it off when your page has buttons of its own for this. Most charts show no toolbar until you turn something on.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. All settings here go into `chart`, inside `dataSource`.

## Show the menu button

`exportEnabled: 1` adds the menu button to the toolbar:

```js example title="Melting points" height=400 try="Corner = toolbarPosition: TR|TL|BR|BL" try="Size = toolbarButtonScale: 1|1.5|2"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "When do metals melt?",
      numberSuffix: " °C",
      formatNumberScale: 0,
      showValues: 1,
      yAxisMaxValue: 2000,
      exportEnabled: 1,
      toolbarPosition: "TR",
      toolbarButtonScale: 1.5,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Iron", value: 1538 },
      { label: "Silver", value: 962 },
      { label: "Zinc", value: 420 },
      { label: "Lead", value: 327 },
      { label: "Tin", value: 232 },
    ],
  },
}
```

Click the button with the three lines. The menu opens with several file formats, such as PNG and PDF. The browser creates the file. If you see no button, check that `exportEnabled` is inside `chart`.

### Choose the corner and the size

`toolbarPosition` takes two letters. The first one means top or bottom, and the second one left or right:

| Value | Corner |
| --- | --- |
| `TR` | Top right, the default |
| `TL` | Top left |
| `BR` | Bottom right |
| `BL` | Bottom left |

For another place, set `toolbarX` and `toolbarY`. They are in pixels from the top left corner.

The button is about 17 pixels wide, which is hard to hit on a phone. Set `toolbarButtonScale` to `1.5` or `2` there.

## Use your own export button

To hide the menu but still save charts from your own button, set both of these:

```js
chart: { exportEnabled: 1, exportShowMenuItem: 0 }
```

The toolbar disappears, and the chart can still be exported from code. [Export in the browser](/docs/export/in-the-browser) shows how your button starts the export.

## Add Print to the menu

`showPrintMenuItem: 1` adds the entry "Print" to the menu. The setting works without `exportEnabled` too, and then "Print" is the only entry:

```js
chart: { showPrintMenuItem: 1 }
```

[Export options](/docs/export/options) covers the other entries of the menu and their language.

## Charts with buttons of their own

Some chart types have buttons without any setting. The settings on this page move and color those buttons too:

- [Zoom line](/docs/charts/zoom-line) and [zoom scatter](/docs/charts/zoom-scatter) charts have buttons to zoom out and to start again.
- [Draggable charts](/docs/charts/draggable) have a menu to send or restore the changed values.
- [Real-time charts](/docs/charts/real-time) can have a menu to stop and restart the updates.

You can't add your own button to the toolbar. Place an HTML button above the chart instead.

## Color the buttons

Four settings color the parts of a button:

| Part | Setting |
| --- | --- |
| Fill of the button | `toolbarButtonColor` |
| Edge of the button | `toolbarButtonBorderColor` |
| Lines of the symbol | `toolbarSymbolBorderColor` |
| Inside of the symbol | `toolbarSymbolColor` |

The symbol of the menu has only lines, so `toolbarSymbolBorderColor` sets its color:

```js
chart: { exportEnabled: 1, toolbarButtonColor: "#8A6EFF", toolbarSymbolBorderColor: "#FFFFFF" }
```

The Nova themes have buttons for light and for dark pages. If you set a color, check it on both.

## Common problems

| What you see | What to do |
| --- | --- |
| No button in the corner | Set `exportEnabled` to `1` in `chart` |
| The button covers the title | Move it with `toolbarPosition`, or raise `chartTopMargin` |
| The symbol keeps its color | Set `toolbarSymbolBorderColor`, not `toolbarSymbolColor` |
| The menu shows entries you don't want | Choose them with `exportFormats`, in [Export options](/docs/export/options) |
| The button is hard to hit on a phone | Set `toolbarButtonScale` to `2` |

## All toolbar settings

```settings column2d
exportEnabled
exportShowMenuItem
showPrintMenuItem
toolbarPosition
toolbarHAlign
toolbarVAlign
toolbarX
toolbarY
toolbarButtonScale
toolbarButtonColor
showToolBarButtonToolText
```

## Related

```tiles
- [Export in the browser](/docs/export/in-the-browser) Save a chart as a picture, a PDF or a spreadsheet.
- [Export options](/docs/export/options) Choose the entries in the menu and the name of the file.
- [Logo](/docs/customization/logo) Put your logo in another corner.
```
