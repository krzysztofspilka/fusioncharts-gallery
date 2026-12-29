---
title: Events and methods
line: React to readers, and control a chart from code
search: Time series events and methods, in code
description: Run your code when a reader zooms or clicks a FusionStock chart, and change the chart from your page.
---

Use events and methods to connect a FusionStock chart to the rest of your page, for example to a table that shows the same days.

- An **event** runs your function when a reader does something, such as a zoom.
- A **method** changes the chart from your code, or reads something from it.

You need a chart that draws, as in [Your first time series](/docs/fusionstock/first-chart). Put your functions in `events`, next to `type` and `dataSource`. If events are new to you, start with [Events](/docs/interactivity/events) for every chart.

## Follow the zoom

`selectionChange` runs each time the dates on screen change. It doesn't matter whether a reader or your own code changed them.

Move the window under this chart, or click a button, and read the dates below the chart.

```js example title="Which dates are on screen" height=430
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
    subcaption: { text: "In thousandths of a second" },
    yAxis: [{ plot: { value: "Extra", type: "line" }, title: "Extra time", format: { suffix: " ms" } }],
  },
  events: {
    selectionChange: (event, { start, end }) => {
      const day = (time) => new Date(time).toLocaleDateString("en-US", { dateStyle: "medium" });
      console.log(`${day(start)} to ${day(end)}`);
    },
  },
  actions: {
    "Summer 2020": (chart) => chart.setTimeSelection({ start: new Date(2020, 5, 1), end: new Date(2020, 8, 1) }),
    "The last five years": (chart) => chart.setTimeSelection({ start: new Date(2021, 10, 22), end: new Date(2026, 10, 22) }),
    "Everything": (chart) => chart.setTimeSelection({ start: new Date(2017, 0, 1), end: new Date(2026, 10, 22) }),
  },
}
```

`start` and `end` are times in milliseconds. `selectionChange` runs many times during one drag, so wait for a pause before you load data or draw something large.

```js
let pause;

const events = {
  selectionChange: (event, { start, end }) => {
    clearTimeout(pause);
    pause = setTimeout(() => loadTable(start, end), 300);
  },
};
```

`selectionChange` runs before the chart groups its points again. To read the new length of a point, call `getCurrentBin()` after the pause too.

### Show a number for the dates on screen

To show the total or the highest value of the dates on screen, query the data table with the [data engine](/docs/fusionstock/data-engine). The table stores dates in milliseconds, as the event does.

```js
const { pipe, greaterEquals, lessEquals } = FusionCharts.DataStore.Operators;

const events = {
  selectionChange: (event, { start, end }) => {
    const onScreen = table.query(
      pipe(greaterEquals("Date", start), lessEquals("Date", end)),
    );
    document.getElementById("highest").textContent = onScreen.max("Extra");
  },
};
```

### Zoom two charts together

To zoom two charts together, let each one set its dates on the other. The check in the function stops the charts from calling each other without end.

```js
function follow(from, to) {
  from.addEventListener("selectionChange", (event, dates) => {
    const now = to.getTimeSelection();
    if (now.start !== dates.start || now.end !== dates.end) {
      to.setTimeSelection(dates);
    }
  });
}

follow(first, second);
follow(second, first);
```

[One chart with two panels](/docs/fusionstock/several-series#one-panel-for-each-number) needs no code for this, as its panels always zoom together.

## React to a click

`dataPlotClick` runs when a reader clicks a point, and gives you its value and its dates. Use it to open the orders of that day, for example. Click a column of this chart to see the date and the value.

```js example title="Click a column" height=420
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Source", type: "string" },
    { name: "Power", type: "number" },
  ],
  data: "germany-power.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#C99A1E" },
    caption: { text: "Wind and solar power in Germany in 2025" },
    series: "Source",
    yAxis: [{ plot: { value: "Power", type: "column" }, title: "Fed into the grid", format: { suffix: " TWh" } }],
  },
  events: {
    dataPlotClick: (event, point) => {
      console.log(point.startText, point.binValueFormatted);
    },
  },
}
```

| In `point` | What it holds |
| --- | --- |
| `start`, `end` | The first and last moment of the point, in milliseconds |
| `startText`, `endText` | The same, written like the dates in your data |
| `binValue` | The value |
| `binValueFormatted` | The value with its unit |
| `measure` | The name of the column in your data |

A point can cover several rows, so it has a `start` and an `end`. To show the rows of a point, load those between the two. With several series, `seriesValue` holds the name of the series, such as "Wind".

On a line, a click works only on a point, and not between two points. Use columns when readers should click the chart.

These events are also common.

| Event | Runs when |
| --- | --- |
| `dataPlotRollOver` | The pointer reaches a point |
| `legendItemClicked` | A reader clicks a name in the legend |
| `standardRangeSelect` | A reader clicks a range button |
| `customRangeSelect` | A reader chooses two dates in the calendar |
| `dataMarkerClick` | A reader clicks a data marker |
| `renderComplete` | The chart is drawn |

The [FusionStock events reference](/docs/api/fusionstock-events) lists every event with its arguments.

## Change the chart

To call a method, you need the chart. `new FusionCharts()` returns it, and `event.sender` holds it in every event. In React and other frameworks, [get the chart from the component](/docs/interactivity/methods#get-the-chart).

Call these methods after the chart is drawn, for example in `renderComplete`.

| Method | What it does |
| --- | --- |
| `getTimeSelection()` | Returns the dates on screen, as `{ start, end }` in milliseconds |
| `setTimeSelection({ start, end })` | Sets the dates on screen |
| `getCurrentBin()` | Returns the length of a point |
| `setBinning({ … })` | Sets the lengths a [point can have](/docs/fusionstock/grouping) |
| `setYAxis([ … ])` | Replaces the value axes and their plots |
| `feedData([ … ])` | [Adds rows](/docs/fusionstock/live-data) |

`setYAxis` takes the same list as `yAxis`. Use it to switch between columns of one data table, as the buttons of this chart do.

```js example title="Switch the column" height=420
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Distance", type: "number" },
    { name: "Lit", type: "number" },
    { name: "Height", type: "number" },
  ],
  data: "moon.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0722A", showLegend: 0 },
    caption: { text: "The Moon from October 2024 to April 2025" },
    yAxis: [{ plot: "Distance", title: "Distance", format: { suffix: " km" } }],
  },
  actions: {
    "Distance": (chart) => chart.setYAxis([{ plot: "Distance", title: "Distance", format: { suffix: " km" } }]),
    "Disk lit": (chart) => chart.setYAxis([{ plot: { value: "Lit", type: "area" }, title: "Disk lit", format: { suffix: "%" } }]),
  },
}
```

The chart keeps its data table, so your page loads nothing again.

## Choose the method for a change

| To change | Use |
| --- | --- |
| The dates on screen | `setTimeSelection()` |
| The column, its type or its unit | `setYAxis()` |
| The length of a point | `setBinning()` |
| The data, by adding rows | `feedData()` |
| A setting in `chart`, such as the theme | `setChartAttribute()` |
| Anything else | `setJSONData()` |

`setJSONData` takes a whole data source. Start with the current one, which includes the data table, and change a part of it.

```js
const source = chart.getJSONData();
source.caption = { text: "A new title" };
chart.setJSONData(source);
```

> [!WARNING]
> `getJSONData()` returns all names in lowercase, so `yAxis` comes back as `yaxis`. Change the lowercase one, or the chart gets both.

### Keep the dates on screen

Most methods that change the chart draw it again with its [first dates](/docs/fusionstock/time-navigator#the-first-dates), so the reader's zoom is lost. Only `feedData()` and `resizeTo()` keep it. To keep the zoom, read the dates before the change and set them after it:

```js
const dates = chart.getTimeSelection();
chart.setYAxis([{ plot: "Lit" }]);
chart.setTimeSelection(dates);
```

## Common problems

| What you see | What to do |
| --- | --- |
| The page is slow during a drag | `selectionChange` runs many times. [Wait for a pause](#follow-the-zoom) |
| `getTimeSelection()` fails right after `render()` | The chart isn't drawn yet. Call it in `renderComplete` |
| Clicks on a line have no effect | Only its points react. Use columns, or `chartClick` |
| The zoom is lost after a change | [Set the dates back](#keep-the-dates-on-screen) |
| A change after `getJSONData()` has no effect | The names in it are lowercase. Change `yaxis`, not `yAxis` |

## Related

```tiles
- [FusionStock methods](/docs/api/fusionstock-methods) Every method with its arguments.
- [FusionStock events](/docs/api/fusionstock-events) Every event with its arguments.
- [Live data](/docs/fusionstock/live-data) Add rows as they arrive.
- [Time navigator](/docs/fusionstock/time-navigator) Choose the first dates, hide the controls.
```
