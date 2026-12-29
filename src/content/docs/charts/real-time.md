---
title: Real-time charts
line: Show measurements as they arrive
search: Real-time charts for data that keeps coming
description: Show measurements as they arrive on a line, an area or columns, and choose how many of them stay on screen.
---

A real-time chart takes new points while it is on the page. Each new point comes in on the right. When the chart is full, the oldest point leaves on the left. Use it to show the latest value of a measurement together with the minutes before it.

You send points with one method, `feedData`. This page shows you how to build the chart and what a point can hold. [Live data](/docs/interactivity/live-data) shows where the points can come from, such as a WebSocket.

```js example title="The fastest 100 meters" height=420 try="Chart = type: realtimeline|realtimearea|realtimecolumn" try="Points on screen = numDisplaySets: 10|5"
{
  type: "realtimeline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Speed in the 100 m world record",
      numberSuffix: " km/h",
      yAxisMaxValue: 50,
      numDisplaySets: 10,
      refreshInterval: 0,
      showRealTimeValue: 1,
      showLegend: 0,
      paletteColors: "#8A6EFF",
    },
    categories: [
      {
        category: [
          { label: "10 m" }, { label: "20 m" }, { label: "30 m" }, { label: "40 m" }, { label: "50 m" },
          { label: "60 m" }, { label: "70 m" }, { label: "80 m" }, { label: "90 m" }, { label: "100 m" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Speed",
        data: [
          { value: 19 }, { value: 36.4 }, { value: 40 }, { value: 41.9 }, { value: 43.4 },
          { value: 43.9 }, { value: 44.4 }, { value: 43.9 }, { value: 43.4 }, { value: 43.4 },
        ],
      },
    ],
  },
  actions: {
    "Run it again": (chart) => {
      const speeds = [19, 36.4, 40, 41.9, 43.4, 43.9, 44.4, 43.9, 43.4, 43.4];
      let meters = 0;
      clearInterval(chart.timer);
      chart.clearChart();
      chart.timer = setInterval(() => {
        if (chart.disposed || meters === 100) return clearInterval(chart.timer);
        meters += 10;
        chart.feedData(`label=${meters} m&value=${speeds[meters / 10 - 1]}`);
      }, 800);
    },
  },
}
```

Press the button to send the men's 100 m world record of 2009 to the chart, ten meters at a time. The large number is the latest value. Usain Bolt is fastest between 60 and 70 meters.

## When to use a real-time chart

Use a real-time chart when new points arrive every few seconds and readers need the recent past to understand the latest value.

| Your data | Use instead |
| --- | --- |
| Only the latest value matters | A [gauge](/docs/gauges/angular) |
| Live points after months of history | [FusionStock](/docs/fusionstock/live-data) |
| A long series that is complete | A [zoom line chart](/docs/charts/zoom-line) |
| New numbers once a minute or less | Any chart, with [new data](/docs/data/update) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). Real-time charts are in the module `fusioncharts/widgets`, which you load after the main one.

## Build a real-time chart

1. **Set the type** to `realtimeline`.
2. **Prepare the series.** Each entry in `dataset` is a series. Its `data` is empty, or holds the points you already have.
3. **Set how many points stay** with `numDisplaySets`.
4. **Draw each point when it arrives** with `refreshInterval: 0`.
5. **Send points.** Call `feedData` with a label and a value for each one.

```js program title="A first real-time chart"
{
  type: "realtimeline",
  dataSource: {
    chart: {
      caption: "Speed in the 100 m world record",
      numberSuffix: " km/h",
      yAxisMaxValue: 50,
      numDisplaySets: 10,
      refreshInterval: 0,
      theme: "nova-light",
    },
    categories: [{ category: [{ label: "10 m" }] }],
    dataset: [{ seriesName: "Speed", data: [{ value: 19 }] }],
  },
  events: {
    rendered(event) {
      const speeds = [36.4, 40, 41.9, 43.4, 43.9, 44.4, 43.9, 43.4, 43.4];
      speeds.forEach((speed, i) => {
        setTimeout(() => event.sender.feedData(`label=${20 + i * 10} m&value=${speed}`), 1000 * (i + 1));
      });
    },
  },
}
```

You see a line that grows from left to right and then moves to the left. The program sends the points of a list with a timer. In your page, a message from your server takes the place of the timer. If the box says "Chart type not supported", load `fusioncharts/widgets`.

## The parts of a real-time chart

```js parts title="The parts of a real-time chart" height=450
{
  type: "realtimeline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Speed in the 100 m world record",
      numberSuffix: " km/h",
      yAxisMaxValue: 50,
      numDisplaySets: 10,
      refreshInterval: 0,
      drawAnchors: 1,
      anchorRadius: 5,
      anchorBgColor: "#8A6EFF",
      anchorBorderColor: "#8A6EFF",
    },
    categories: [
      {
        category: [
          { label: "10 m" }, { label: "20 m" }, { label: "30 m" }, { label: "40 m" }, { label: "50 m" },
          { label: "60 m" }, { label: "70 m" }, { label: "80 m" }, { label: "90 m" }, { label: "100 m" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Speed",
        color: "#8A6EFF",
        data: [
          { value: 19 }, { value: 36.4 }, { value: 40 }, { value: 41.9 }, { value: 43.4 },
          { value: 43.9 }, { value: 44.4 }, { value: 43.9 }, { value: 43.4 }, { value: 43.4 },
        ],
      },
    ],
  },
}
---
- 726,120 [Newest point](#what-a-point-can-carry) New points come in here.
- 102,238 [Oldest point](#how-many-points-stay) The next one to leave.
- 330,334 [Label](#the-data-of-a-real-time-chart) Moves with its point.
- 58,88 [Axis](#keep-the-axis-still) Stays still if you give it an end.
- 355,397 [Legend](/docs/customization/legend) A click on a name hides its line.
```

## Chart types

| Type | Draws |
| --- | --- |
| `realtimeline` | Lines |
| `realtimearea` | Lines with the area below filled |
| `realtimecolumn` | Columns |
| `realtimestackedarea` | Areas on top of each other |
| `realtimestackedcolumn` | Columns on top of each other |
| `realtimelinedy` | Lines on two value axes |

Use lines for a value that always exists, such as a temperature. Use columns for counts, such as the orders in each minute.

## The data of a real-time chart

A real-time chart can start empty, but it needs its series:

```js
categories: [{ category: [] }],
dataset: [{ seriesName: "Speed", data: [] }],
```

If your server knows the last ten minutes, send them as the first data. Readers then don't have to wait for the chart to fill.

Send each new point with `feedData`:

```js
chart.feedData("label=20 m&value=36.4");
```

## What a point can carry

The text for `feedData` has one field for each thing you set, joined by `&`. Most charts need only `label` and `value`:

| Field | Effect |
| --- | --- |
| `label` | The name on the axis |
| `value` | One number for each series, separated by `\|` |
| `color` | Colors this point only, as in `color=F0722A` |
| `tooltext` | Replaces its tooltip |
| `showLabel=0` | Hides its name on the axis |
| `link` | Opens an address when the reader clicks the point |
| `vline=1` | Draws an upright line in front of the point |
| `clear=1` | Empties the chart |

- To send several points at once, separate them with commas: `label=20 m,30 m&value=36.4,40`.
- To leave a gap in one series, leave out its value: `value=|42`.
- To warn readers about a high value, check the number in your code and send another `color` with it. If the chart fetches its points by itself, it can check the range for you. See [color the points that matter](/docs/interactivity/live-data#color-the-points-that-matter).

## Two or more series

Send one number for each series in `value`, separated by `|`, in the order of the series. With `realtimelinedy`, a series with `parentYAxis: "S"` uses the axis on the right.

```js example title="Speed and time on two axes" height=420
{
  type: "realtimelinedy",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Speed and time in the 100 m world record",
      PYAxisName: "Speed in km/h",
      SYAxisName: "Seconds since the start",
      PYAxisMaxValue: 50,
      SYAxisMaxValue: 10,
      numDisplaySets: 10,
      refreshInterval: 0,
      showRealTimeValue: 1,
      realTimeValueSep: " and ",
    },
    categories: [{ category: [{ label: "10 m" }, { label: "20 m" }, { label: "30 m" }] }],
    dataset: [
      { seriesName: "Speed", color: "#F0722A", data: [{ value: 19 }, { value: 36.4 }, { value: 40 }] },
      { seriesName: "Time", color: "#3E92F0", parentYAxis: "S", data: [{ value: 1.89 }, { value: 2.88 }, { value: 3.78 }] },
    ],
  },
  actions: {
    "Next 10 meters": (chart) => {
      const rest = ["41.9|4.64", "43.4|5.47", "43.9|6.29", "44.4|7.1", "43.9|7.92", "43.4|8.75", "43.4|9.58"];
      const step = chart.step ?? 0;
      if (step === rest.length) return console.log("That was the finish");
      chart.feedData(`label=${step * 10 + 40} m&value=${rest[step]}`);
      chart.step = step + 1;
    },
  },
}
```

Speed and time have different units, so each has its own axis. `realTimeValueSep` is the text between the two latest values.

When the series are parts of a whole, use a stacked type. The next chart shows where the water of the Niagara goes. A treaty sets how much must go over the falls by day, and lets the power stations take more at night.

```js example title="Morning at Niagara Falls" height=440 try="Chart = type: realtimestackedarea|realtimestackedcolumn" try="Hours on screen = numDisplaySets: 8|5"
{
  type: "realtimestackedarea",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where the Niagara River goes on a summer morning",
      subCaption: "Cubic meters a second",
      yAxisMaxValue: 7000,
      numDisplaySets: 8,
      refreshInterval: 0,
      showRealTimeValue: 0,
      formatNumberScale: 0,
      paletteColors: "#3E92F0,#F0722A,#8A6EFF",
    },
    categories: [{ category: [{ label: "5:00" }, { label: "6:00" }, { label: "7:00" }] }],
    dataset: [
      { seriesName: "Over the falls", data: [{ value: 1416 }, { value: 1416 }, { value: 1416 }] },
      { seriesName: "Canada's power stations", data: [{ value: 2298 }, { value: 2298 }, { value: 2298 }] },
      { seriesName: "US power stations", data: [{ value: 2298 }, { value: 2298 }, { value: 2298 }] },
    ],
  },
  actions: {
    "Next hour": (chart) => {
      const hour = (chart.hour ?? 7) + 1;
      if (hour > 21) return console.log("Night begins at 22:00");
      const line = hour === 8 ? "&vline=1&vLineLabel=Day begins&vLineColor=F0507A&vLineThickness=2" : "";
      chart.feedData(`label=${hour}:00&value=2832|1590|1590${line}`);
      chart.hour = hour;
    },
  },
}
```

The upper edge stays level, because the river brings the same amount all day. The three hours at the start are first data, and the button sends the rest.

The upright line at 8:00 marks the change. It came with the field `vline=1`. The line belongs to its point, so it moves to the left with it. Use such a line for a moment that readers must know, such as a restart.

## How many points stay

```settings realtimeline
numDisplaySets
refreshInterval
showRealTimeValue
realTimeValueSep
clearChartInterval
```

- Set `numDisplaySets` between 10 and 60 for a chart of normal width. More points show more of the past in smaller steps.
- With `refreshInterval: 0` the chart draws each point when it arrives. Without it, the chart collects points and draws them every two seconds.

## Keep the axis still

Set `yAxisMaxValue`, or the axis can change with each new high. The whole line then moves, although only one value is new.

To show the usual range, add a [trend line](/docs/customization/trend-lines) at the limit. It stays in place while the points move.

## Show messages with the data

A real-time chart can show messages that arrive together with the points. Turn this on with `useMessageLog: 1`, and send the message in the same text as the point:

```js
chart.feedData("label=10:42&value=72&msgTitle=Wind: &msgText=Gusts above the limit&msgType=ERROR");
```

`msgType` is `INFO` by default. `ERROR` prints the message in red. The messages appear in a window on top of the chart, which readers can close.

```settings realtimeline
useMessageLog
messageLogTitle
messageLogWPercent
messageLogHPercent
messageGoesToLog
```

The window covers the chart, so use it for rare messages. For many messages, use a list next to the chart.

## Read what is on screen

`chart.getData()` returns the points that are on the chart now, without the ones that left:

```js
chart.getData();
// [["80 m", 43.9], ["90 m", 43.4], ["100 m", 43.4]]
```

If you need the older points, keep them in your own list.

## Common problems

| What you see | What to do |
| --- | --- |
| "feedData is not a function" | The timer still runs after the chart was removed. Check `chart.disposed` first, as the first example does, or stop the timer |
| The points vanish after a change | `setJSONData` and `setChartAttribute` draw the chart again from its first data. Set everything before the first point |
| Several points arrive at once | Set `refreshInterval: 0` |
| The line changes too fast to read | Send an average for each second instead of every value |
| The second series doesn't move | `value` has only one number. Send one for each series, with `\|` between them |
| "Chart type not supported" | Load `fusioncharts/widgets` |

## Related

```tiles
- [Real-time line demo](/demos/charts/realtime-line) Solar wind reaching Earth, with the code in every framework.
- [Real-time stacked area demo](/demos/charts/realtime-stacked-area) Where the water of the Niagara goes.
- [Live data](/docs/interactivity/live-data) Timers, WebSockets and addresses to ask.
- [All real-time line settings](/docs/api/settings/realtimeline) Every setting, by the part of the chart it changes.
```
