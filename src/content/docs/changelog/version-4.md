---
title: Version 4
line: Every release of FusionCharts 4, newest first
search: Version 4 release notes, newest first
description: Every release of FusionCharts 4, newest first, with what was added, what changed and what was fixed.
---

The newest release is 4.3.0. To see which one you have, run this in the browser's console:

```js
FusionCharts.getVersion("fcs"); // "4.3.0"
```

Coming from version 3? [Upgrade](/docs/changelog/upgrade) lists what to check first. For a short overview, see [Releases](/enterprise/releases).

## 4.3.0, December 2026

This release adds two themes and many settings. Your charts look the same until you use those, apart from [what changed](#changed).

Point at a bar in this chart. The buttons set how much brighter the bar gets:

```js example title="Nova, with a brighter bar under the mouse" height=380 try="Hover brightness = plotHoverBrightness: 100|115|130"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      plotHoverBrightness: 115,
      caption: "How many meteors an hour",
      subcaption: "At the peak of each shower, under a perfect sky",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE",
      showValues: 1,
    },
    data: [
      { label: "Quadrantids, January", value: 80 },
      { label: "Lyrids, April", value: 18 },
      { label: "Eta Aquariids, May", value: 50 },
      { label: "Perseids, August", value: 100 },
      { label: "Orionids, October", value: 20 },
      { label: "Geminids, December", value: 150 },
    ],
  },
}
```

### New themes

- `nova-light` and `nova-dark` work on charts, maps and FusionStock.
- With the theme `nova`, the setting `colorScheme` picks light or dark. `setChartAttribute("colorScheme", "dark")` switches a chart on the page. Load both theme files for this.

### New settings

| Part | Settings |
| --- | --- |
| Hover | `plotHoverBrightness`, on charts and maps |
| Tooltip | Padding, shadow, and the font of the title, label and value |
| Legend | `legendItemGap`, `legendItemFlow`, `legendIconTextGap`, `legendRowAlignment` |
| Fonts | Weights from 100 to 900, such as `captionFontWeight` |
| Crosshair | `crossLineIn3D` and `crossLineInRealtime` |
| No-data message | `dataEmptyMessageFontBold`, `dataEmptyMessageShowBackground`, `dataEmptyMessageOnEmptySeries` |
| Doughnut | A border on the hole, `showCenterLabel3D` and placeholders such as `$leadPercent` |
| Gauges | `useFlatGaugeFill`, and colors for unlit LEDs |
| Treemap and sunburst | `usePaletteForChildren` |
| Waterfall | `sumColor` and `sumHoverColor` |
| Candlestick | Colors for the volume and the wicks |
| Marimekko | `showPlotBorder: 2`, for borders between columns only |
| Toolbar and scroll bar | Colors for every state |

FusionStock has its own list in the [FusionStock release notes](/docs/fusionstock/release-notes).

### Changed

- `borderRadius` is measured at the outer edge of the chart, and cuts the background too. Charts with a thick border get a slightly tighter curve.
- `valuePadding` on a Marimekko chart also lifts the percentages on the x-axis. Set it to `0` to keep them where they were.
- `dataEmptyMessageFont`, `dataEmptyMessageFontSize` and `dataEmptyMessageColor` now work. They were ignored before.

### Fixed

- The library that cleans tooltips, DOMPurify, was updated to 3.5.0 for security.
- Stacked, Marimekko, multi-axis and drag node charts no longer fail on an empty `dataset`.
- A value from a theme function no longer loses to an earlier theme.
- Maps take a theme's color stops when they have none of their own.

## 4.2.3, September 2026

- DOMPurify was updated to 3.4.16 for security.
- Pointing at a legend entry highlights the whole series in stacked groups, not only its first part.
- Dragging the last task in a Gantt row no longer stops with an error.

## 4.2.2, April 2026

- The jQuery plugin is on the FusionCharts CDN.
- Scroll charts go back to the start when their type changes.
- Zoom line charts keep their zoom while people scroll.
- Borders in stacked columns below zero no longer show thin lines inside.

## 4.2.1, January 2026

- The value axis of FusionStock can start and end at exactly the values you set.
- The legend can scroll sideways without moving up or down.
- jsPDF, which writes PDF files, was updated to 4.0.0 for security.

## 4.2.0, September 2025

**New**

- `reverseXAxis` and `reverseYAxis` turn around the axes of scatter and bubble charts.
- `ignoreDepthForLinePlots` draws the line in a 3D combination chart flat.
- React 19 and Angular 20 are supported.
- The server wrappers for .NET, Java and Python are at version 2.

**Fixed**

- `&` shows correctly in `displayValue`.
- Charts work inside a shadow DOM and in React's strict mode.
- Resizing a chart with the accessibility extension keeps the focus where it was.
- The color range of maps, and hovering over several markers, work again.
- A long legend caption stays inside the legend.
- Error line charts show their tooltips.

## 4.1.0, November 2024

**New**

- Waterfall charts scroll sideways when there are many columns.
- The legend's scroll bar has colors of its own, with `legendScrollTrackColor` and `legendScrollAnchorColor`.

**Fixed**

- Charts work on pages with a strict content security policy, including trusted types.
- Multi-level pies resize without being drawn again.
- Tooltips stay correct on scroll bar charts with the crosshair on.

## 4.0.0, June 2024

**New**

- In Gantt charts, people can drag a task's ends to change its length. Connectors and parent tasks follow.
- `allowTaskbarOverlap` lets a dragged task cross its neighbors.
- `autoUpdateStartEndDateColumn` updates the dates in the table while a task moves.
- Milestones have margins to place them.

**Changed**

- The React, Angular, Vue and Svelte components were updated.
- The .NET wrapper supports .NET 6 to 8.
- Bars that are too thin for their value show it anyway.
- Negative values in a radial bar chart stay at zero.

**Fixed**

- `setChartData` keeps the scroll position.
- `resizeTo` works on charts that use XML.
- Export works in Safari on the iPad.
- Hiding a series no longer resets the settings of the others when `plotHighlightEffect` is on.

## Related

```tiles
- [Upgrade](/docs/changelog/upgrade) What to check when you move to version 4.
- [Version 3](/docs/changelog/version-3) The releases before June 2024.
- [Maps](/docs/changelog/fusionmaps) New and changed maps.
- [Themes](/docs/themes/overview) Nova and all the others.
```
