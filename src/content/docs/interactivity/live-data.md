---
title: Live data
line: Add new points as they arrive
search: Live charts: add new points as they arrive
description: Add new points to a chart as they arrive, from your own code or from a server address the chart checks by itself.
---

A real-time chart takes new points while people watch it. Each point comes in on the right, and when the chart is full, the oldest point leaves on the left. You send a point with the method `feedData`, or let the chart fetch points from your server.

Use a real-time chart when points arrive every few seconds. For other data, another chart fits better:

| Your data | Use |
| --- | --- |
| New points every few seconds | A real-time chart, as on this page |
| Only the latest value matters | A [gauge](#move-a-gauge) |
| A new list every minute or so | Any chart, [updated on a timer](/docs/data/update#update-on-a-timer) |
| New points after months of history | [FusionStock](/docs/fusionstock/live-data) |

Press "Launch" to send nine points to this chart, one a second.

```js example title="Apollo 11's climb to orbit" height=360
{
  type: "realtimeline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Apollo 11's climb to orbit",
      subcaption: "Altitude in kilometers, one point a second",
      numberSuffix: " km",
      numDisplaySets: 9,
      refreshInterval: 0,
      showRealTimeValue: 0,
      yAxisMaxValue: 200,
      drawAnchors: 1,
      paletteColors: "#8A6EFF",
    },
    categories: [{ category: [] }],
    dataset: [{ seriesName: "Altitude", data: [] }],
  },
  actions: {
    "Launch": (chart) => {
      const climb = [["Liftoff", 0.1], ["Mach 1", 7.8], ["Max Q", 13.6], ["Center engine off", 44], ["Stage 1 off", 66.1], ["Stage 2 center off", 180.2], ["Stage 2 off", 187.3], ["Stage 3 off", 191.1], ["In orbit", 191.1]];
      chart.clearChart();
      climb.forEach(([label, km], i) => setTimeout(() => chart.feedData(`label=${label}&value=${km}`), i * 1000));
    },
  },
}
```

The chart starts empty, with one series and no points. The button first calls `clearChart`, so that you can launch again, and then `feedData` for each stage of the flight. `numDisplaySets: 9` keeps nine points on the chart.

## Send your first points

You need a chart that works on your page, and a source of new points, such as a WebSocket.

1. **Pick a real-time type** from [the table of types](#pick-a-real-time-type).
2. **Prepare the chart.** Give it `categories`, and a `dataset` with one entry for each series. Both can start with an empty list, or with the points you already have.
3. **Set `numDisplaySets`** to the number of points that stay on the chart.
4. **Draw the chart**, and wait for its `rendered` event.
5. **Call `feedData`** for each new point.
6. **Stop sending** when the chart goes away.

::: javascript
```js title="altitude.js"
import FusionCharts from "fusioncharts/core";
import Widgets from "fusioncharts/widgets";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Widgets);
FusionCharts.addDep(NovaLightTheme);

const chart = new FusionCharts({
  type: "realtimeline",
  renderAt: "chart",
  width: "100%",
  height: 360,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Altitude", numberSuffix: " km", numDisplaySets: 20, refreshInterval: 0 },
    categories: [{ category: [] }],
    dataset: [{ seriesName: "Altitude", data: [] }],
  },
});

let socket;

chart.addEventListener("rendered", () => {
  socket = new WebSocket("wss://example.com/altitude");
  socket.addEventListener("message", (event) => {
    const { time, altitude } = JSON.parse(event.data);
    chart.feedData(`label=${time}&value=${altitude}`);
  });
});

chart.render();

export function close() {
  socket?.close();
  chart.dispose();
}
```
:::

::: react
`FusionChart.js` is the [file that connects the library](/docs/frameworks/react). Real-time charts need the [widgets part](/docs/frameworks/react#draw-other-kinds-of-charts), so add it there.

```jsx title="Altitude.jsx"
import { useEffect, useRef } from "react";
import ReactFC from "./FusionChart";

const dataSource = {
  chart: { theme: "nova-light", caption: "Altitude", numberSuffix: " km", numDisplaySets: 20, refreshInterval: 0 },
  categories: [{ category: [] }],
  dataset: [{ seriesName: "Altitude", data: [] }],
};

export default function Altitude() {
  const chart = useRef(null);

  useEffect(() => {
    const socket = new WebSocket("wss://example.com/altitude");
    socket.addEventListener("message", (event) => {
      const { time, altitude } = JSON.parse(event.data);
      chart.current?.feedData(`label=${time}&value=${altitude}`);
    });
    return () => socket.close();
  }, []);

  return (
    <ReactFC
      type="realtimeline"
      width="100%"
      height="360"
      dataFormat="json"
      dataSource={dataSource}
      onRender={(instance) => (chart.current = instance)}
    />
  );
}
```
:::

::: angular vue svelte
[Get the chart](/docs/interactivity/methods#get-the-chart) from the component, and call `feedData` on it. Don't change the `dataSource` while points arrive, because a new one draws the chart from its first data again:

```js
const socket = new WebSocket("wss://example.com/altitude");

socket.addEventListener("message", (event) => {
  const { time, altitude } = JSON.parse(event.data);
  chart?.feedData(`label=${time}&value=${altitude}`);
});

// When the component goes away
socket.close();
```
:::

`refreshInterval: 0` draws each point the moment it arrives. Without it, the chart collects points and draws them every two seconds.

You should see a new point for each message. If you don't, see [common problems](#common-problems).

Send a few points to this chart yourself. Set a value and press the button:

```source push
```

## Pick a real-time type

These types take `feedData`. Update any other chart with [`setChartData`](/docs/data/update).

| Chart | Types |
| --- | --- |
| Lines | `realtimeline` `realtimelinedy` |
| Areas | `realtimearea` `realtimestackedarea` |
| Columns | `realtimecolumn` `realtimestackedcolumn` |
| Gauges | `angulargauge` `hlineargauge` `thermometer` `cylinder` `hled` `vled` `bulb` |

With a bundler, import the part `fusioncharts/widgets`. Without it the chart says "Chart type not supported".

## Write a point

`feedData` takes one text, written like the end of a web address. `label` is the name on the axis. `value` holds one number for each series, split by `|`.

| You send | What happens |
| --- | --- |
| `label=10:42&value=66.1` | One point in a chart with one series |
| `label=10:43&value=66.1\|2.39` | One point in each of two series |
| `label=10:44&value=\|2.41` | The first series gets a gap |
| `label=10:45,10:46&value=70,75` | Two points at once |
| `label=10:47&value=80&color=F0507A` | A point in a color of its own |

- **Don't put `&` in a label.** It starts the next field.
- **Don't put a comma in a number.** It starts the next point, so send 1,250 as `1250`.

## Send points from a WebSocket

With a WebSocket, your server sends a message the moment something happens. The program in [send your first points](#send-your-first-points) uses one: the page passes each message on to `feedData`.

If the page only receives and never sends, use server-sent events. The browser connects to an address and keeps listening:

```js
const events = new EventSource("/api/altitude/events");

events.addEventListener("message", (event) => {
  const { time, altitude } = JSON.parse(event.data);
  chart.feedData(`label=${time}&value=${altitude}`);
});
```

Close the connection before you call `chart.dispose()`. Otherwise the next message reaches a chart that is gone.

> [!TIP]
> Readers can't follow twenty points a second. Collect the points, and send an average once a second.

## Let the chart ask your server

The chart can fetch new points by itself, without any code in the page. Set the address in `dataStreamURL` and the time between two requests, in seconds, in `updateInterval`:

```js
chart: {
  dataStreamURL: "/api/altitude",
  updateInterval: 5,
}
```

Your server answers with the same text that `feedData` takes, not with JSON:

```js title="server.js"
import express from "express";

const app = express();

app.get("/api/altitude", (request, response) => {
  const { time, altitude } = readSensor();
  response.type("text/plain").send(`label=${time}&value=${altitude}`);
});

app.listen(3000);
```

- **More than one point.** If points come in faster than the chart asks, send several in one answer, such as `label=10:45,10:46&value=70,75`.
- **The last point.** Add `&stopUpdate=1` to end the updates, for example when a match is over.
- **Another domain.** The address has to allow your page, as with any [data from a URL](/docs/data/from-a-url).

This chart asks an address of this site for a reading, with no other code on the page:

```source polling
```

Two events report how the requests go:

| Event | When it fires |
| --- | --- |
| `realTimeUpdateComplete` | A new point has arrived |
| `realTimeUpdateError` | A request failed. The chart keeps asking after an error |

## Color the points that matter

Your code sees every point before the chart does, so it can choose the color of a point. Press "Run" to see the men's 100 m world record from 2009 again. Stretches at 43 km/h or more turn orange.

```js example title="The fastest stretches of the 100 meters" height=380
{
  type: "realtimecolumn",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Speed in the 100 m world record",
      subCaption: "Orange from 43 km/h",
      numberSuffix: " km/h",
      yAxisMaxValue: 50,
      numDisplaySets: 10,
      refreshInterval: 0,
      showRealTimeValue: 0,
      showLegend: 0,
    },
    categories: [{ category: [] }],
    dataset: [{ seriesName: "Speed", data: [] }],
  },
  actions: {
    "Run": (chart) => {
      const speeds = [19, 36.4, 40, 41.9, 43.4, 43.9, 44.4, 43.9, 43.4, 43.4];
      chart.clearChart();
      clearInterval(chart.timer);
      chart.timer = setInterval(() => {
        const speed = speeds.shift();
        if (!speed || chart.disposed) return clearInterval(chart.timer);
        chart.feedData(`label=${100 - speeds.length * 10} m&value=${speed}&color=${speed >= 43 ? "F0722A" : "8A6EFF"}`);
      }, 700);
    },
    "Stop": (chart) => clearInterval(chart.timer),
  },
}
```

The `color` field has no `#` in front. The timer checks `chart.disposed` first, so it ends by itself when the chart is gone.

## Show a warning for a high value

If your code sends the points, check each value yourself. This function shows a note on the chart while the temperature is too high, and hides it again:

```js
function receive({ time, temperature }) {
  chart.feedData(`label=${time}&value=${temperature}`);

  if (temperature >= 80) chart.annotations.show("too-hot");
  else chart.annotations.hide("too-hot");
}
```

The note is an [annotation](/docs/customization/annotations) in the `dataSource`. `visible: "0"` hides it at the start:

```js
annotations: {
  groups: [
    {
      id: "too-hot",
      visible: "0",
      items: [{ type: "text", text: "Too hot", x: "$chartCenterX", y: 50, fontSize: 16, color: "#F0507A" }],
    },
  ],
},
```

If the chart fetches its points by itself, let the chart watch the range. Put `alerts` next to `dataset`:

```js
alerts: {
  alert: [{ minValue: 80, maxValue: 200 }],
},
```

Then listen to `alertComplete`, which fires for every value inside the range:

```js
chart.addEventListener("alertComplete", (event, args) => {
  warning.textContent = `It is ${args.alertValue} degrees`;
});
```

## Pause and start again

Give readers a button to stop a moving chart, so that they can read it. How to pause depends on who fetches the points:

- **The chart asks by itself.** `chart.stopUpdate()` pauses it, and `chart.restartUpdate()` starts it again. `chart.isUpdateActive()` says whether it is running.
- **Your code sends the points.** `stopUpdate` has no effect on `feedData`. Remember the pause in a variable, and don't send points while it is on.

`chart.clearChart()` empties the chart, and new points start again from the left.

## Move a gauge

A gauge has one value and no label, so `feedData` takes `value` alone. For a gauge with several needles, split the values with `|`. You can also give each needle an `id` and move one of them with `setDataForId`.

```js
chart.feedData("value=72");
chart.feedData("value=21.5|-4");
chart.setDataForId("inside", 21.5);
```

Gauges also wait up to two seconds unless `refreshInterval` is `0`. The [angular gauge](/docs/gauges/angular) page has a live example.

## Settings for live data

| Setting | What it does | Values | Default |
| --- | --- | --- | --- |
| `numDisplaySets` | How many points stay on the chart | A number | `15` |
| `refreshInterval` | How often new points are drawn | Seconds. `0` draws each point at once | `2` |
| `updateInterval` | How often the chart asks `dataStreamURL` | Seconds | `2` |
| `showRealTimeValue` | Shows the last value under the chart | `0` or `1` | `1` |
| `clearChartInterval` | Empties the chart again and again | Seconds | Never empties |

## Common problems

| What you see | What to do |
| --- | --- |
| Points come in groups of two or more | The chart draws every two seconds unless you say otherwise. Set `refreshInterval` to `0` to draw each point at once |
| The points are gone after a change | `setChartAttribute` draws the chart again from its first data. Set everything up before the first point |
| `stopUpdate` doesn't stop it | It only stops the chart's own requests. Stop your timer or socket yourself |
| "feedData is not a function" | The chart was removed, or its type isn't a real-time one |
| The chart asks, but no points appear | The address answers with JSON. It has to be text, such as `label=10:42&value=66.1` |
| The axis jumps with every high value | Set `yAxisMaxValue`, and the axis stays still |

## Related

```tiles
- [Real-time charts](/docs/charts/real-time) Every real-time type, with its data.
- [Live data in FusionStock](/docs/fusionstock/live-data) Add rows to a time series with years of history.
- [Update the data](/docs/data/update) Swap all the data at once, on a timer or on demand.
- [Angular gauge](/docs/gauges/angular) A needle you can move from your code.
```
