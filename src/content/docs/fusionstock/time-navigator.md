---
title: Time navigator
line: Choose the dates a chart opens with
search: Set the dates a time series opens with
description: Choose the dates a FusionStock chart opens with, move the view from your page, and show or hide the navigator.
---

The time navigator is the strip under the plot of a FusionStock chart. It shows all your data at a small size, and a window on it marks the part that the plot shows. Readers drag the window to move through time.

Every FusionStock chart has a navigator, together with range buttons and a calendar. You don't need to set anything. Use this page to:

- [choose the dates the chart opens with](#the-first-dates)
- [move the window from your page](#move-the-window-from-your-page)
- [hide these controls on a small chart](#show-less)

This chart opens with the latest solar cycle. Click the buttons to show the two cycles before it. The window in the navigator moves too.

```js example title="Three solar cycles" height=450
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Counted by", type: "string" },
    { name: "Sunspots", type: "number" },
  ],
  data: "sunspots.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0722A,#8A6EFF" },
    caption: { text: "Sunspots counted by two observatories" },
    subcaption: { text: "Average number a day, by month" },
    series: "Counted by",
    yAxis: [{ plot: { value: "Sunspots", type: "line" }, title: "Sunspot number" }],
    xAxis: { initialInterval: { from: "2019-12", to: "2026-11" } },
  },
  actions: {
    "Cycle 23": (chart) => {
      chart.setTimeSelection({ start: new Date(1997, 0), end: new Date(2008, 11) });
    },
    "Cycle 24": (chart) => {
      chart.setTimeSelection({ start: new Date(2008, 11), end: new Date(2019, 11) });
    },
    "Cycle 25": (chart) => {
      chart.setTimeSelection({ start: new Date(2019, 11), end: new Date(2026, 10) });
    },
  },
}
```

`xAxis.initialInterval` sets the dates the chart opens with. The buttons call `setTimeSelection()`, which moves the window later. Readers can still move and zoom as they like.

## The parts of the navigator

This chart shows two of almost ten years. The navigator and its controls are around the plot.

```js parts title="The time navigator and its helpers" height=460
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Extra", type: "number" },
  ],
  data: "day-length.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "How much longer than 24 hours a day is" },
    yAxis: [{ plot: "Extra", title: "Extra time", format: { suffix: " ms" } }],
    xAxis: { initialInterval: { from: "2020-01-01", to: "2021-12-31" } },
  },
}
---
- 190,60 [Range buttons](#the-range-buttons) Show a fixed period, such as three years.
- 545,61 [Dates and calendar](#the-calendar) The dates on screen. A click opens a calendar to choose others.
- 335,366 **Window** The part of the data that is on screen. Drag it to move through time.
- 258,386 **Handle** One at each end of the window. Drag it to show more or less.
- 520,407 **The rest** The data outside the window, in a paler color.
- 655,364 **Dates** The years or months, depending on the width.
- 600,419 [Scroll bar](#height-and-labels-of-the-navigator) Moves the window too.
```

A chart with several panels has one navigator for all of them.

## What readers can do

| To | Readers |
| --- | --- |
| Zoom | Drag a handle of the window, or turn the mouse wheel over the plot |
| Move through time | Drag the window, or drag the plot |
| See a fixed period, such as five years | Click a range button at the top left |
| Choose two exact dates | Click the dates at the top right |

When the window changes, the chart [groups the points again](/docs/fusionstock/grouping), so a smaller window shows more detail.

> [!NOTE]
> On this site the mouse wheel scrolls the page, so the charts here don't zoom with it.

### The range buttons

A range button shows a fixed period, such as one year. The period ends at the right end of the window, so `1Y` in the middle of the data shows the year before that date. "All" shows all your data.

The chart chooses the range buttons from the length of your data and the zoom. Ten years of days get a `5Y` button, and one day of minutes gets `12H`. You can't add your own button to this row. Put a button on your page instead, and call [`setTimeSelection()`](#move-the-window-from-your-page).

When the last row of your data is from today, four more buttons appear.

| Button | Shows |
| --- | --- |
| `YTD` | The year up to today |
| `QTD` | The quarter up to today |
| `MTD` | The month up to today |
| `WTD` | The week up to today |

### The calendar

The dates at the top right are the first and the last date on screen. A click on them opens two calendars, one for the start and one for the end. Readers choose a day or type a date, and click "Apply". For data with hours, the calendars have menus for the time too.

## The first dates

By default, a FusionStock chart opens with all its data. When readers need the latest part first, as with a price or a server log, set `xAxis.initialInterval`.

```js
xAxis: {
  initialInterval: { from: "2026-01-01", to: "2026-06-30" },
}
```

Write `from` and `to` in the `format` of your date column. With `format: "%Y-%m"` in the schema, June 2026 is `"2026-06"`. The chart ignores text in another format, and opens with all its data.

Without `from`, the chart opens at the first date. Without `to`, it opens up to the last one.

```js
xAxis: {
  // From 2020 to the newest date
  initialInterval: { from: "2020-01" },
}
```

## Move the window from your page

Call `setTimeSelection()` to move the window from a button or a menu on your page. This code shows the 30 days before 18 December 2026:

```js
const day = 24 * 60 * 60 * 1000;
const end = new Date(2026, 11, 18).getTime();

chart.setTimeSelection({ start: end - 30 * day, end });
```

`setTimeSelection()` takes `start` and `end` as JavaScript dates or as milliseconds. Text has no effect. `chart.getTimeSelection()` returns the dates on screen in milliseconds.

To update a table or another chart when the window moves, listen to the `selectionChange` event, as in [Follow the zoom](/docs/fusionstock/events-and-methods#follow-the-zoom).

## Show less

The navigator and the buttons take about a quarter of the chart's height. Hide them on a small chart, or when all points fit on the screen. Each control has a setting of its own.

This chart has none of them. Click "On" to show the navigator.

```js example title="A chart without its controls" height=360 try="Navigator = dataSource.navigator.enabled: 0|1"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Hours", type: "number" },
  ],
  data: "tromso-daylight.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#12C0DE", showLegend: 0 },
    caption: { text: "Hours of daylight in Tromsø in 2026" },
    yAxis: [{ plot: { value: "Hours", type: "area" }, title: "Daylight", format: { suffix: " h" } }],
    navigator: { enabled: 0 },
    extensions: {
      standardRangeSelector: { enabled: "0" },
      customRangeSelector: { enabled: "0" },
    },
  },
}
```

| Setting | What it hides at `"0"` |
| --- | --- |
| `navigator.enabled` | The strip under the plot |
| `extensions.standardRangeSelector.enabled` | The range buttons |
| `extensions.customRangeSelector.enabled` | The dates and the calendar |

Write the `"0"` of the two `extensions` as text, with quotes. With the Nova themes, the number `0` has no effect.

Readers can still zoom and move the chart with the mouse when all three are hidden.

## Height and labels of the navigator

`navigator.height` sets the height in pixels, from 44 to 84. The scroll bar below has a height of its own.

```js
navigator: {
  height: 80,
  scrollbar: { height: 6 },
}
```

When the pointer is over the window, a label at each end shows its date. `navigator.outputTimeFormat` sets how these dates are written. It takes one text, and not an object as on the time axis:

```js
navigator: { outputTimeFormat: "%d %B %Y" }, // 01 January 2020
```

The navigator draws your data with the type of the plot. For columns, you can [set another type](/docs/fusionstock/plot-types#the-type-in-the-navigator). [Styles](/docs/fusionstock/styles) covers the colors.

## Common problems

| What you see | What to do |
| --- | --- |
| The chart opens with all data in spite of `initialInterval` | Write `from` and `to` in the `format` of the date column |
| `setTimeSelection()` has no effect | Pass dates or milliseconds, not text |
| The range buttons stay with `enabled: 0` | Write the zero as text, `"0"` |
| The `YTD` button is missing | It needs a row for today |
| The page doesn't scroll over the chart | The mouse wheel zooms the chart there. Leave some page beside it on both sides |

## Related

```tiles
- [Grouping by time](/docs/fusionstock/grouping) Set what a point shows when readers zoom.
- [Axes](/docs/fusionstock/axes) Dates, units, limits and skipped days.
- [Events and methods](/docs/fusionstock/events-and-methods) Follow the zoom from your page.
- [Styles](/docs/fusionstock/styles) Color the window and the buttons.
```
