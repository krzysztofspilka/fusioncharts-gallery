---
title: Live data
line: Add rows while the chart is on screen
search: Real-time time series: add rows as they come
description: Add new rows to a FusionStock chart with feedData while it is on screen, and choose how much time the chart keeps.
---

`chart.feedData()` adds new rows to a FusionStock chart that is already on screen. The chart draws them at the right end and removes the oldest ones at the left. Readers can zoom and move the chart as before.

Use live data in FusionStock when readers also need the history, for example the prices of the last month. For the last few readings only, a [real-time chart](/docs/interactivity/live-data) is simpler.

You need a chart that draws, as in [Your first time series](/docs/fusionstock/first-chart), and a source of new rows, such as an address on your server.

This chart adds a row every second. It counts how many times your browser draws the page in that second. Scroll the page to see whether the number changes.

```js example title="Your browser, second by second" height=420
{
  type: "timeseries",
  schema: [
    { name: "Second", type: "date", format: "%s" },
    { name: "Frames", type: "number" },
  ],
  data: [],
  dataSource: {
    chart: {
      theme: "nova-light",
      paletteColors: "#8A6EFF",
      showLegend: 0,
      timeSpread: { unit: "second", multiplier: 30 },
    },
    caption: { text: "Frames your browser draws" },
    subcaption: { text: "Counted here, once a second" },
    yAxis: [{ plot: { value: "Frames", type: "column" }, title: "Frames a second", format: { round: 0 } }],
  },
  events: {
    rendered: ({ sender: chart }) => {
      let frames = 0;
      const count = () => {
        frames += 1;
        if (!chart.disposed) requestAnimationFrame(count);
      };
      count();
      const timer = setInterval(() => {
        if (chart.disposed) return clearInterval(timer);
        chart.feedData([[Math.floor(Date.now() / 1000), frames]]);
        frames = 0;
      }, 1000);
    },
  },
}
```

The data starts as an empty list. The `rendered` event starts the timer when the chart is on the page, and `timeSpread` keeps the last 30 seconds. The check of `chart.disposed` stops the timer when the chart is removed.

## Add your first rows

1. Draw the chart with the rows you have.
2. Start in the `rendered` event, as `feedData()` doesn't exist before the chart is drawn.
3. Get the new rows from your server, with a timer or a socket.
4. Pass the new rows to `feedData()`.

This program loads new rows every ten seconds:

```js
const chart = new FusionCharts({
  type: "timeseries",
  renderAt: "chart",
  width: "100%",
  height: 420,
  dataSource: {
    data: table,
    yAxis: [{ plot: "Price", title: "Price" }],
  },
  events: {
    rendered: () => {
      const timer = setInterval(async () => {
        if (chart.disposed) return clearInterval(timer);
        const response = await fetch("/api/prices/latest");
        chart.feedData(await response.json());
      }, 10000);
    },
  },
});

chart.render();
```

After ten seconds, the line grows at its right end. If it doesn't, look at [Common problems](#common-problems). Send only the new rows from the server, and not the whole list again.

Add a row to this chart by hand, or turn on the switch that adds them for you:

```source live-time-series
```

## Format of the new rows

`feedData()` takes a list of rows. Each row has the same columns in the same order as the first rows, with dates in the same format.

```js
chart.feedData([
  ["2026-12-17", 161.64],
  ["2026-12-18", 161.67],
]);
```

A single row needs both pairs of brackets too. `feedData(["2026-12-18", 161.67])` has no effect and shows no error.

Send the oldest row first. The chart adds every new row at its right end, so a late row counts in the newest point and not at its own date. If your source sends rows out of order, sort each batch first.

A second row for the same date doesn't replace the first one. The point shows the average of both, or the [`aggregation`](/docs/fusionstock/grouping) you set. To correct old values, create a new data table and call `setJSONData()`.

## Choose how much time stays

A live chart keeps a fixed length of time and removes older points. By default, it keeps the length it started with, so a chart of two months stays at two months. To set another length, use `chart.timeSpread`.

```js
chart: {
  timeSpread: { unit: "hour", multiplier: 2 },
}
```

The units are the same as in [grouping](/docs/fusionstock/grouping#choose-the-length-of-a-point), such as `"second"` or `"day"`. Choose a length with more than four points, so that the chart has a line to draw.

The zoom of the reader decides what new rows do to the view.

| On screen | What new rows do |
| --- | --- |
| All the data | They appear on the right, and the view moves with them |
| A part of the data, such as one hour | The view stays. The new rows show in the navigator |

To see the latest values again, readers click "All".

## Start with an empty chart

When you have no rows yet, pass an empty list to `createDataTable`. The first rows from `feedData()` then start the line. Set a `format` for the date column in the schema. Without it, a chart that starts empty uses steps of one minute.

## Use a WebSocket

When a new value has to show at once, let the server send it. Pass each message to `feedData()` when it arrives:

```js
const socket = new WebSocket("wss://example.com/prices");

socket.addEventListener("message", (event) => {
  const { time, price } = JSON.parse(event.data);
  chart.feedData([[time, price]]);
});
```

Close the socket before you call `chart.dispose()`, as a removed chart can't take new rows. When messages arrive many times a second, collect them and pass several rows at once.

## Limits of live data

> [!WARNING]
> Don't use `clip` or `autoClipNullData` in a live chart. With either of them, new points show in the navigator and not in the plot.

An [export](/docs/fusionstock/export) to CSV has only the rows the chart started with. To let readers save the new rows too, keep a list of your own.

## Common problems

| What you see | What to do |
| --- | --- |
| "feedData is not a function" | The chart isn't drawn yet. Start in the `rendered` event |
| `feedData()` has no effect and shows no error | Put the row in a second pair of brackets |
| The newest point changes after it is drawn | Late rows count in it. Sort the rows by date before you pass them on |
| Old points disappear too soon | Set a longer `timeSpread` |
| An error appears after the chart is removed | Stop the timer or close the socket before `dispose()` |

## Related

```tiles
- [Grouping by time](/docs/fusionstock/grouping) Sums, averages and the length of a point.
- [Events and methods](/docs/fusionstock/events-and-methods) Follow the zoom from your page.
- [Live data in other charts](/docs/interactivity/live-data) Real-time lines, columns and gauges.
- [Data and dates](/docs/fusionstock/data-and-dates) Formats for dates and times.
```
