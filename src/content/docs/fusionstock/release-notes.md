---
title: FusionStock release notes
line: What changed in each version
search: FusionStock release notes, by version
description: What changed in each version of FusionStock, newest first, with the date and the FusionCharts version it came with.
---

FusionStock comes inside the `fusioncharts` package, so an update of FusionCharts updates it too. The newest version is 2.9.12, in FusionCharts 4.3.0.

## 2.9.12

*December 22, 2026, with FusionCharts 4.3.0*

More parts of the chart take a style of their own, such as the dates outside the window and the column under the mouse.

```js example title="New styles in 2.9.12" height=440
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Source", type: "string" },
    { name: "TWh", type: "number" },
  ],
  data: "germany-power.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#F0722A", borderRadius: 12, legendItemGap: 32 },
    caption: { text: "Germany's wind and solar power" },
    series: "Source",
    yAxis: [{ plot: { value: "TWh", type: "column" }, title: "Terawatt hours" }],
    xAxis: { initialInterval: { from: "2025-03", to: "2025-09" } },
    crossline: { style: { "vertical-band": { fill: "#8A6EFF", "fill-opacity": 0.18 } } },
    navigator: {
      window: { style: { "mask-outside": { fill: "#8A6EFF", "fill-opacity": 0.12 } } },
      scrollbar: { height: 6 },
    },
  },
}
```

**New**

- The themes `nova-light` and `nova-dark`.
- `chart.borderRadius` rounds the corners of the chart, and `chart.legendItemGap` spreads the legend.
- `xAxis.style.line` styles the line of the time axis.
- `yAxis.titleMaxLines` lets a long axis title wrap.
- In the navigator: `plotConfig`, `xAxis.style`, `scrollbar.height` and the window style `mask-outside`.
- In the tooltip: the styles `label`, `value`, `series`, `total-label`, `total-value` and `dimmed`.
- The crossline style `vertical-band` lights up the whole column under the mouse.
- The range buttons have a style `button-underline` for the line under the active one.
- Candles have `bull-wick` and `bear-wick`, and one color for all volume bars.

**Better**

- `filter: "brightness(110%)"` works in every browser, in any style.
- `tooltip.style.header` now applies. The themes `fusion`, `candy`, `umber` and `gammel` use it, so their tooltips look a little different.
- A border in `chart.style.background` is drawn in full, instead of being cut in half at the edge.

**Fixed**

- Themes can set the background of the date picker.
- A theme with a style for data markers no longer stops charts that have none.
- An error in the console while the date picker was open.

## 2.9.11

*September 30, 2026, with FusionCharts 4.2.3*

No changes in FusionStock.

## 2.9.10

*April 1, 2026, with FusionCharts 4.2.2*

No changes in FusionStock.

## 2.9.9

*January 27, 2026, with FusionCharts 4.2.1*

- `strictPadding`, `minPadding` and `maxPadding` set the room above and below the values on a [y-axis](/docs/fusionstock/axes).

## 2.9.8

*September 5, 2025, with FusionCharts 4.2.0*

- `chart.lang` also translates the axis, the tooltip and the navigator. Before, it reached only the range buttons and the date picker.
- Catalan joins the languages.

## 2.9.6

*November 20, 2024, with FusionCharts 4.1.2*

- Fixed: legend items without a full `legendTextStyle` lost their text style.

## 2.9.5

*November 13, 2024, with FusionCharts 4.1.1*

No changes in FusionStock.

## 2.9.4

*November 11, 2024, with FusionCharts 4.1.0*

- `legendTextStyle` and `legendSymbolStyle` style single items of the legend.
- `customAggregatorData` adds [your own way to group](/docs/fusionstock/grouping).
- `alwaysVisible` keeps the value of a reference line on screen.
- Fixed: a data marker could sit at the wrong point.
- Works under a stricter [security policy](/docs/security/content-security-policy): no inline styles in tooltips, plots and markers, and support for trusted types.

## 2.9.1 to 2.9.3

*June 27 to July 2, 2024, with FusionCharts 4.0.0 to 4.0.2*

No changes in FusionStock.

## 2.9.0

*March 26, 2024*

- The range buttons and the date picker speak six languages.
- `%W` in the date format of a schema reads week numbers.

## 2.8.0

*March 24, 2023*

- Fixed: the navigator's window couldn't be dragged when it was very narrow.
- Fixed: the first point moved after a change of time zone.
- Fixed: the total of a stack stayed the same after a click in the legend.

## 2.7.0

*August 2, 2022*

- `paletteColor` gives one series its own color.
- Fixed: data markers showed the values of a neighbor in the tooltip.
- Fixed: tooltips with a series color in their text came out empty.

## 2.5.0

*April 29, 2021*

- The content of the tooltip can be changed.
- Zoom works in and around the plot in every browser.
- Gaps in the data are skipped in all time zones.
- Fixed: an error when a chart with missing values changed its size.

## 2.4.0

*November 14, 2020*

- [Export](/docs/fusionstock/export) to Excel and CSV.
- `autoClipNullData` skips days without data.
- `legend.position` and `legend.alignment` put the legend in twelve places.
- `getYAxis()` and `setYAxis()` change an axis on the page.
- The navigator's tooltip takes a date format.
- Fixed: a hyphen in the name of a series left the chart empty.
- Faster zoom in Firefox.

## 2.3.0

*September 14, 2020*

- [License keys](/docs/getting-started/license).

## 2.2.0

*July 14, 2020*

- `showTimeSpanMarkerTooltipAt` moves the tooltip of a time marker.
- The date picker shows hours when points are shorter than a day.
- Every line in the navigator has a label.
- Fixed: areas with negative values, and lone points between two gaps.
- Fixed: some data markers sat at the wrong point.

## 2.1.0

*February 26, 2020*

- Ranges as [areas and columns](/docs/fusionstock/plot-types).
- `xAxis.clip` cuts stretches out of the time axis.
- The caption goes left, center or right.
- The y-axis fits the points on screen after a zoom.
- Fixed: no tooltip on the first column, captions of more than one line cut, and dates on phones that couldn't be typed.

## 2.0.0

*December 5, 2019*

- [Live data](/docs/fusionstock/live-data) with `feedData`.
- Canvases of different heights, and a height for the navigator.
- `initiallyHidden` starts a series switched off in the legend.
- The date picker fits on phones.

## 1.3.0

*September 27, 2019*

- [Events and methods](/docs/fusionstock/events-and-methods).
- Grid bands behind the plot, and data markers shaped like a pin.
- `format.round`, and numbers written in full.
- Markers and reference lines on candlestick charts.
- Fixed: markers of different dates no longer merge into one.

## 1.2.0

*July 26, 2019*

- [Predictions](/docs/fusionstock/predictions) with a style of their own.
- Reference zones.
- `binning` sets how long a point lasts.
- `initialInterval` chooses the dates to start with.
- A date format for the axis and the tooltip.
- Range buttons for 2, 3, 5 and 10 years.

## 1.1.0

*May 31, 2019*

- Columns side by side for several series.
- A `style` for every part of the chart.
- `navigator.enabled` and `tooltip.enabled` replace `enableNavigator` and `showTooltip`.

## 1.0.0

*February 27, 2019*

The first release.

## Related

```tiles
- [Your first time series](/docs/fusionstock/first-chart) From install to a chart on the page.
- [FusionCharts changelog](/docs/changelog/version-4) What changed in the other charts.
- [Upgrade](/docs/changelog/upgrade) What to check before you move to a new version.
```
