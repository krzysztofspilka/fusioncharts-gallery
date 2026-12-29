---
title: Events
line: Run your code when a reader uses a chart
search: Chart events: run code on a click or hover
description: Run your own code when someone clicks a column or uses the legend, and know what each event tells you.
---

An event is a message from a chart to your code. A chart sends one when a reader does something, such as clicking a column. It also sends one at each step of its own work, such as the end of a drawing.

Use events to connect a chart to the rest of your page, for example to open a panel for the column someone clicked. You don't need an event for these:

- **A better text in the tooltip:** use [tooltip settings](/docs/customization/tooltips).
- **A click that opens a page or a more detailed chart:** use a [link](/docs/interactivity/drill-down).

Click a few bars in this chart. What the function logs appears under the chart.

```js example title="Hours of sleep a day" height=360
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How many hours a day mammals sleep",
      subcaption: "Click a bar",
      numberSuffix: " h",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Little brown bat", value: 19.9, id: "bat" },
      { label: "Owl monkey", value: 17, id: "owl-monkey" },
      { label: "Human", value: 8, id: "human" },
      { label: "Asian elephant", value: 3.9, id: "elephant" },
      { label: "Horse", value: 2.9, id: "horse" },
    ],
  },
  events: {
    dataPlotClick: (event, args) => {
      console.log(args.categoryLabel, args.value, args.displayValue, args.id);
    },
  },
}
```

The function sits in `events`, next to `type` and `dataSource`, under the name of the event. It gets two arguments:

- `event` is about the event itself: which one it is, and which chart sent it.
- `args` holds the facts, such as the label and the value of the bar.

## React to a click

1. **Pick the event.** For a click on a column or a slice, use `dataPlotClick`.
2. **Write a function** with the arguments `event` and `args`.
3. **Read what you need** from `args`. The [table of fields](#what-a-click-tells-you) lists them.
4. **Change your page.** Put the text into an element, or set your state.
5. **Tell readers that they can click.** The pointer stays an arrow over a column, so say it in the subcaption or next to the chart.

This is the whole program for your framework:

::: javascript
```js title="sleep.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

const answer = document.getElementById("answer");

new FusionCharts({
  type: "bar2d",
  renderAt: "chart",
  width: "100%",
  height: 360,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Hours of sleep a day", subCaption: "Click a bar", numberSuffix: " h" },
    data: [
      { label: "Little brown bat", value: 19.9 },
      { label: "Human", value: 8 },
      { label: "Horse", value: 2.9 },
    ],
  },
  events: {
    dataPlotClick(event, args) {
      answer.textContent = `${args.categoryLabel}: ${args.displayValue}`;
    },
  },
}).render();
```
:::

::: react
Pass an object of functions in `events`. The functions always see your latest state.

```jsx
const [picked, setPicked] = useState("");

return (
  <>
    <ReactFC
      type="bar2d"
      width="100%"
      height="360"
      dataFormat="json"
      dataSource={dataSource}
      events={{ dataPlotClick: (event, args) => setPicked(`${args.categoryLabel}: ${args.displayValue}`) }}
    />
    <p>{picked}</p>
  </>
);
```
:::

::: angular
Every event is an output of the element. For this one, write `dataplot` with a small p. The handler gets one object, and the facts are in its `dataObj`.

```html
<fusioncharts
  type="bar2d"
  width="100%"
  height="360"
  dataFormat="json"
  [dataSource]="dataSource"
  (dataplotClick)="picked.set($event.dataObj.categoryLabel + ': ' + $event.dataObj.displayValue)"
></fusioncharts>
<p>{{ picked() }}</p>
```
:::

::: vue
Pass an object of functions in `:events`.

```vue
<script setup>
import { ref } from "vue";

const picked = ref("");
const events = {
  dataPlotClick: (event, args) => (picked.value = `${args.categoryLabel}: ${args.displayValue}`),
};
</script>

<template>
  <fusioncharts type="bar2d" width="100%" height="360" data-format="json" :data-source="dataSource" :events="events" />
  <p>{{ picked }}</p>
</template>
```
:::

::: svelte
Bind the chart to a variable, and add the listener in an effect. The function you return removes the listener.

```svelte
<script>
  let chart = $state.raw();
  let picked = $state("");

  $effect(() => {
    const onClick = (event, args) => (picked = `${args.categoryLabel}: ${args.displayValue}`);
    chart?.addEventListener("dataPlotClick", onClick);
    return () => chart?.removeEventListener("dataPlotClick", onClick);
  });
</script>

<SvelteFC type="bar2d" width="100%" height="360" {dataSource} bind:chart />
<p>{picked}</p>
```
:::

Click a bar. Its name and value should appear in your page. If they don't, see [common problems](#common-problems).

## What a click tells you

`args` has these fields for `dataPlotClick`. The events `dataPlotRollOver` and `dataPlotRollOut` have the same ones.

| Field | What it holds |
| --- | --- |
| `categoryLabel` | The label on the axis or the slice |
| `value` | The number as it is in your data |
| `displayValue` | The number the way the chart writes it |
| `dataIndex` | The position of the entry, from 0 |
| `datasetIndex` | The position of its series, from 0 |
| `datasetName` | The name of its series, in charts with more than one |
| `id` | The `id` you put on the entry |
| `link` | The `link` of the entry |
| `chartX` `chartY` | Where on the chart, in pixels |
| `pageX` `pageY` | Where on the page, in pixels |

Use `displayValue` for text that people read, because it has the unit and the decimals. Use `value` for calculations.

`args` doesn't include fields of your own, except `id`. To get the rest of a row, look it up in your data by its position:

```js
dataPlotClick: (event, args) => showDetails(rows[args.dataIndex]),
```

The first argument, `event`, has two useful fields:

- `event.sender` is the chart that sent the event, with all its [methods](/docs/interactivity/methods).
- `event.eventType` is the name of the event in small letters.

## Work with all the data in an event

A function can read the whole chart, not only the bar under the mouse. Rest the mouse on a slice of this chart. The function adds up all the plays and works out the share of that slice.

```js example title="The 36 plays of Shakespeare's First Folio" height=360
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The 36 plays of Shakespeare's First Folio",
      subCaption: "Rest the mouse on a slice",
      showPercentValues: 0,
      showLegend: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
    },
    data: [
      { label: "Comedies", value: 14 },
      { label: "Histories", value: 10 },
      { label: "Tragedies", value: 12 },
    ],
  },
  events: {
    dataPlotRollOver(event, args) {
      const plays = event.sender.getJSONData().data;
      const total = plays.reduce((sum, { value }) => sum + value, 0);
      console.log(`${args.categoryLabel}: ${args.value} of ${total} plays, ${Math.round((args.value / total) * 100)}%`);
    },
  },
}
```

`event.sender.getJSONData()` returns the data of the chart, so the same function works for any chart with one series.

A phone has no mouse that can rest on a slice. Don't show anything important only in `dataPlotRollOver`.

## The most used events

| Event | When it fires | Useful fields |
| --- | --- | --- |
| `dataPlotClick` | A column or a slice is clicked | [The fields of a click](#what-a-click-tells-you) |
| `dataPlotRollOver` `dataPlotRollOut` | The mouse enters or leaves a column or a slice | [The fields of a click](#what-a-click-tells-you) |
| `chartClick` | Any part of the chart is clicked | `chartX` `chartY` |
| `legendItemClicked` | A series is hidden or shown | `datasetName` `visible` |
| `dataLabelClick` | A label on the axis is clicked | `text` `dataIndex` |
| `renderComplete` | A drawing is finished | `width` `height` |
| `beforeRender` | Drawing is about to start | |
| `resized` | The chart has a new size | `width` `prevWidth` |
| `linkedItemOpened` | A detail chart opens | `level` `item` |
| `exported` | A file has been saved | `fileName` |

A click on a column fires `dataPlotClick` first and `chartClick` after it. Capital letters in the names of events don't matter. The [events reference](/docs/api/events) has the full list.

This chart listens to two events. Click a name in the legend, then rest the mouse on a point.

```js example title="Watch the legend and the mouse" height=380
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "India's literacy rate at each census",
      subcaption: "Click a name in the legend, or rest on a point",
      numberSuffix: "%",
      drawAnchors: 1,
      anchorAlpha: 100,
      paletteColors: "#8A6EFF,#F0722A",
    },
    categories: [
      { category: [{ label: "1981" }, { label: "1991" }, { label: "2001" }, { label: "2011" }] },
    ],
    dataset: [
      { seriesName: "Women", data: [{ value: 29.8 }, { value: 39.3 }, { value: 53.7 }, { value: 64.6 }] },
      { seriesName: "Men", data: [{ value: 56.4 }, { value: 64.1 }, { value: 75.3 }, { value: 80.9 }] },
    ],
  },
  events: {
    legendItemClicked: (event, args) => console.log(args.datasetName, args.visible ? "shown" : "hidden"),
    dataPlotRollOver: (event, args) => console.log("over", args.datasetName, args.categoryLabel, args.displayValue),
  },
}
```

- `legendItemClicked` passes `args.visible`, which describes the series after the click. It is `false` when the reader has hidden the series.
- `drawAnchors` and `anchorAlpha` make the points visible, so readers see where to point.

## The order of events in the life of a chart

FusionCharts sends these events in this order:

| What happens | Events |
| --- | --- |
| You make and draw a chart | `beforeRender`, `loaded`, `dataLoaded`, `drawComplete`, `rendered`, `renderComplete` |
| It gets new data or a new setting | `beforeDataUpdate`, `dataUpdated`, `dataLoaded`, `drawComplete`, `renderComplete` |
| Its size changes | `beforeResize`, `resized`, `drawComplete`, `renderComplete` |
| It is removed | `beforeDispose`, `disposed` |

To know that everything is on the screen, use `renderComplete`. This is the moment to export the chart. The event fires after every later drawing too. For something that should happen once, use `rendered`.

A chart that loads its data from an address sends a few more. [Load from a URL](/docs/data/from-a-url#follow-the-request) lists them.

## Events of single chart types

| Chart | Events |
| --- | --- |
| Pie and doughnut | `slicingStart` `slicingEnd` `rotationStart` `rotationEnd` `centerLabelClick` |
| [Draggable](/docs/charts/draggable) | `dataPlotDragStart` `dataPlotDragEnd` `chartUpdated` |
| [Zoom line](/docs/charts/zoom-line) | `zoomed` `zoomedIn` `zoomedOut` `zoomReset` `pinned` |
| [Scroll](/docs/charts/scroll) | `scrollStart` `scrollEnd` |
| [Select scatter](/docs/charts/select-scatter) | `selectionStart` `selectionEnd` `selectionRemoved` |
| [Gantt](/docs/charts/gantt) | `processClick` `categoryClick` `milestoneClick` `connectorClick` |
| [Sankey](/docs/charts/sankey) and [chord](/docs/charts/chord) | `linkClick` `linkRollOver` `linkRollOut` |
| [Real-time charts](/docs/charts/real-time) and gauges | `realTimeUpdateComplete` `realTimeUpdateError` `alertComplete` |
| [Maps](/docs/fusionmaps/events) | `entityClick` `entityRollOver` `markerClick` |

## Add or remove a listener later

Call `addEventListener` when the chart already exists. It takes the name of an event and a function:

```js
const onClick = (event, args) => showDetails(args.categoryLabel);

chart.addEventListener("dataPlotClick", onClick);
chart.removeEventListener("dataPlotClick", onClick);
```

`removeEventListener` needs the same function you added, so keep the function in a variable. To listen only once, call `event.detachHandler()` inside the function.

One function can serve several events. Pass a list of names, and read `event.eventType` to tell them apart:

```js
chart.addEventListener(["dataPlotRollOver", "dataPlotRollOut"], (event, args) => {
  const inside = event.eventType === "dataplotrollover";
  highlightRow(args.dataIndex, inside);
});
```

## Listen to every chart on the page

`FusionCharts.addEventListener` hears all charts, also the ones you make later. Use it for work that is the same everywhere, such as counting clicks. `event.sender` is the chart that sent the event:

```js
FusionCharts.addEventListener("dataPlotClick", (event, args) => {
  track("chart click", { chart: event.sender.id, label: args.categoryLabel });
});
```

Give your charts an `id` for this. Without one, FusionCharts makes up names such as `chartobject-1`.

## Stop a step from happening

Some events whose names start with `before` can stop the step that follows. Call `event.preventDefault()` in one of these:

| Event | What you stop |
| --- | --- |
| `beforeRender` | The first drawing |
| `beforeExport` | A file being saved |
| `beforeResize` | A change of size |
| `beforeLinkedItemOpen` | A detail chart opening |
| `beforeLinkedItemClose` | A detail chart closing |
| `beforeDispose` | The chart being removed |

```js
events: {
  beforeExport: (event) => {
    if (!userMayDownload) event.preventDefault();
  },
}
```

`preventDefault()` doesn't stop every step. New data still arrives when you call it in `beforeDataUpdate`, and a legend entry still hides its series.

## Common problems

| What you see | What to do |
| --- | --- |
| Clicks on a line do nothing | On line and area charts the points react, not the line between them. Set `drawAnchors` to `1`, so readers see where to click |
| The code runs twice | A listener was added on every render. Remove it when the component goes away |
| The code never runs | Check the spelling of the event's name. FusionCharts ignores an unknown event without a message |
| `event` has no label or value | Read them from the second argument, `args` |
| A value read from the chart is old or empty | The chart wasn't finished. Read the value in `renderComplete` |
| `value` is a number without its unit | Use `displayValue` for text |

## Related

```tiles
- [All events](/docs/api/events) Every event, with every field it hands over.
- [Methods](/docs/interactivity/methods) Read a chart or change it from your code.
- [Drill-down](/docs/interactivity/drill-down) Open a detail chart from a click, without code.
- [Connect the charts](/docs/dashboards/connect-charts) Let a click in one chart change the others.
```
