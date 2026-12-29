---
title: Messages
line: Your own words for a chart with nothing to show
search: Change the "No data to display" message
description: Write your own text for a chart without data, a failed request or a wait, and style it to match your page.
---

Replace the standard messages of a chart with your own words. A chart shows a message in place of the columns when it has no data, or while it waits for data.

Write your own messages on pages for customers. "No data to display" doesn't say what to do next. "No orders in March. Pick another month" does.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The messages go next to `type`, and not inside `chart`.

## Write your own text for an empty chart

`dataEmptyMessage` replaces "No data to display", the text of a chart without data:

```js example title="Moons of the planets" height=380
{
  type: "column2d",
  dataEmptyMessage: "Venus has no moons{br}Pick another planet",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Large moons and their diameter",
      numberSuffix: " km",
      formatNumberScale: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
      dataEmptyMessageFontSize: 18,
      dataEmptyMessageColor: "#8A6EFF",
    },
    data: [],
  },
  actions: {
    "Venus": (chart) => chart.setJSONData({ ...chart.getJSONData(), data: [] }),
    "Jupiter": (chart) => chart.setJSONData({
      ...chart.getJSONData(),
      data: [
        { label: "Io", value: 3643 },
        { label: "Europa", value: 3122 },
        { label: "Ganymede", value: 5262 },
        { label: "Callisto", value: 4821 },
      ],
    }),
  },
}
```

Press "Jupiter" to see the moons, and "Venus" to see the message again. `{br}` starts a new line. If you still see the standard text, `dataEmptyMessage` is inside `chart`. Move it next to `type`.

## Choose the message for each case

A chart has a message for each of these cases:

| Setting | The reader sees it when |
| --- | --- |
| `dataEmptyMessage` | The list of data is empty, or has another shape than this chart type needs |
| `dataLoadStartMessage` | The chart is waiting for data from an address |
| `dataLoadErrorMessage` | The server answered with an error, such as 404 or 500 |
| `dataInvalidMessage` | The answer isn't JSON, for example a sign-in page |
| `typeNotSupportedMessage` | The chart type is misspelled or not loaded |

This chart loads its data from an address and has two messages of its own:

```js
new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  dataFormat: "jsonurl",
  dataSource: "/api/sales",
  dataLoadStartMessage: "Getting the numbers…",
  dataLoadErrorMessage: "The server has a problem. Try again in a minute.",
}).render();
```

When the browser has no connection to the server, the chart shows `dataEmptyMessage`, not `dataLoadErrorMessage`. It treats a missing answer as an empty list. Write the empty message so that it fits both cases, or [fetch the data yourself](/docs/data/from-a-url) and show your own error.

A chart where only some values are missing shows no message. It draws the axes and leaves a gap. See [Missing values](/docs/data/missing-values).

If you don't know why a chart shows a message, see [Troubleshooting](/docs/help/troubleshooting).

## Style the messages

The message of an empty chart takes its style from `chart`:

- `dataEmptyMessageFont`
- `dataEmptyMessageFontSize`
- `dataEmptyMessageColor`
- `dataEmptyMessageFontBold`

The other messages appear before the chart has read its settings. Style them next to `type`, with settings that start with `baseChartMessage`:

```js
new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  dataFormat: "jsonurl",
  dataSource: "/api/sales",
  baseChartMessageFont: "Inter, sans-serif",
  baseChartMessageFontSize: 16,
  baseChartMessageColor: "#666B80",
}).render();
```

To style one message, take its name and add an ending such as `Color`, as in `dataLoadErrorMessageColor`. The endings `Font` and `FontSize` work too.

## Show a picture instead

To show a picture instead of a text, start the message with `i-` and add the address:

```js
dataEmptyMessage: "i-/images/empty.svg"
```

A screen reader can't read the picture. Write the same message in words next to the chart.

## Show a message at any time

`showChartMessage` shows a text on a chart that is already on the page. The text replaces the chart. With `true` as the second value, the chart stays visible but dimmed. Use this while you load new data:

```js
chart.showChartMessage("Loading the new year", true);
const rows = await fetch("/api/sales?year=2026").then((response) => response.json());
chart.setJSONData({ ...source, data: rows });
```

The message disappears when the chart gets new data. To remove it yourself, call `chart.hideChartMessage()`.

## Know when a chart is empty

The `noDataToDisplay` event fires when a chart has no data. Use it to hide the chart, or to show something else in its place:

```js
chart.addEventListener("noDataToDisplay", () => {
  document.getElementById("chart").hidden = true;
});
```

## Common problems

| What you see | What to do |
| --- | --- |
| Your text doesn't appear | Move it out of `chart`, next to `type` |
| "No data to display", but there is data | The data has another shape than this chart needs. See [Data format](/docs/data/format) |
| The text is one long line | Add `{br}` where a new line should start |
| The font size has no effect on an empty chart | Set `dataEmptyMessageFontSize` inside `chart` |
| The message stays after a request | Give the chart its data, or call `hideChartMessage()` |

## Related

```tiles
- [Troubleshooting](/docs/help/troubleshooting) Find out why a chart shows a message.
- [Load data from a URL](/docs/data/from-a-url) Let the chart fetch its own data.
- [Update a chart](/docs/data/update) Give it new data after it is drawn.
```
