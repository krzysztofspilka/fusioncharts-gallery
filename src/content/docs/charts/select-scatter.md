---
title: Select scatter charts
line: Let readers pick points with a box
search: Select points on a scatter chart with a box
description: Let readers draw a box around points on a scatter chart, and read which ones they picked from your own code.
---

A select scatter chart is a scatter chart in which readers can select points. They drag a box around some of the points, and your code reads which points are in it. Use the result for a table or for a request to your server.

The chart handles the boxes by itself. You give every point an `id` and read the list of ids. This page shows you how to do both.

```js example title="Meteor showers" height=460 try="Names = showValues: 0|1" try="Color of the box = selectFillColor: #8A6EFF|#1FBD87|#F0722A"
{
  type: "selectscatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Meteor showers",
      xAxisName: "Speed in km/s",
      yAxisName: "Meteors an hour at the peak",
      xAxisMinValue: 20,
      xAxisMaxValue: 80,
      yAxisMaxValue: 200,
      showValues: 0,
      selectFillColor: "#8A6EFF",
      selectFillAlpha: 20,
      selectBorderColor: "#8A6EFF",
    },
    dataset: [
      {
        id: "Comets",
        seriesName: "Dust from a comet",
        data: [
          { id: "Perseids", displayValue: "Perseids", x: 59, y: 110 },
          { id: "Eta Aquariids", displayValue: "Eta Aquariids", x: 66, y: 50 },
          { id: "Lyrids", displayValue: "Lyrids", x: 49, y: 18 },
          { id: "Leonids", displayValue: "Leonids", x: 71, y: 15 },
          { id: "Ursids", displayValue: "Ursids", x: 33, y: 10 },
        ],
      },
      {
        id: "Asteroids",
        seriesName: "Dust from an asteroid",
        data: [
          { id: "Geminids", displayValue: "Geminids", x: 35, y: 150 },
          { id: "Quadrantids", displayValue: "Quadrantids", x: 41, y: 120 },
        ],
      },
    ],
  },
  events: {
    selectionEnd(event) {
      setTimeout(() => console.log("Picked", event.sender.getData()), 0);
    },
    selectionRemoved() {
      console.log("Box closed");
    },
  },
  actions: {
    "Read the points": (chart) => {
      chart.getJSONData().dataset.forEach((group) => console.log(group.id, group.data));
    },
  },
}
```

Drag a box around the three showers with more than 100 meteors an hour. The console under the chart prints their ids. You can move or resize a box, and close it with its cross. You can also draw more than one.

## When to use a select scatter chart

Use a select scatter chart when readers choose items by their place on the chart and your code acts on the choice. An example is a check of measurements, in which people mark the outliers.

| Your readers want to | Use instead |
| --- | --- |
| See a pattern, without selecting | A [scatter chart](/docs/charts/scatter-and-bubble) |
| Look closer at many points | A [zoom scatter chart](/docs/charts/zoom-scatter) |
| Select one item | Any chart, with a [click](/docs/interactivity/events) |
| Select a range of dates | [FusionStock](/docs/fusionstock/overview), with its range selector |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The select scatter chart is in the module `fusioncharts/powercharts`, which you load after the main one.

Each item in your data needs its own id. Use the ids from your database, so that you can look up the items later.

## Build a select scatter chart

1. **Set the type** to `selectscatter`.
2. **Add the groups.** Give each entry in `dataset` an `id` for your code and a `seriesName` for the reader.
3. **Add the points.** Each point has an `x` and a `y` for its place, and an `id`.
4. **Tell readers what to do**, for example with the subtitle "Drag to select".
5. **Read the selection.** Call `getData()` from a button on your page, or in the event `selectionEnd`.

```js program title="A first select scatter chart"
{
  type: "selectscatter",
  dataSource: {
    chart: {
      caption: "Meteor showers",
      subCaption: "Drag to pick",
      xAxisName: "Speed in km/s",
      yAxisName: "Meteors an hour at the peak",
      theme: "nova-light",
    },
    dataset: [
      {
        id: "Comets",
        seriesName: "Dust from a comet",
        data: [
          { id: "Perseids", x: 59, y: 110 },
          { id: "Eta Aquariids", x: 66, y: 50 },
          { id: "Lyrids", x: 49, y: 18 },
        ],
      },
      {
        id: "Asteroids",
        seriesName: "Dust from an asteroid",
        data: [
          { id: "Geminids", x: 35, y: 150 },
          { id: "Quadrantids", x: 41, y: 120 },
        ],
      },
    ],
  },
  events: {
    selectionEnd(event) {
      setTimeout(() => console.log(event.sender.getData()), 0);
    },
  },
}
```

You see dots in the colors of their groups. Drag across some of them, and a box stays on the chart. If `getData()` returns `"null"` for the points, they have no `id`. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a select scatter chart

```js parts title="The parts of a select scatter chart" height=460
{
  type: "selectscatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Meteor showers",
      xAxisName: "Speed in km/s",
      yAxisName: "Meteors an hour at the peak",
      xAxisMinValue: 20,
      xAxisMaxValue: 80,
      yAxisMaxValue: 200,
      showValues: 1,
    },
    dataset: [
      {
        id: "Comets",
        seriesName: "Dust from a comet",
        anchorBgColor: "#8A6EFF",
        anchorBorderColor: "#8A6EFF",
        anchorRadius: 7,
        data: [
          { id: "Perseids", displayValue: "Perseids", x: 59, y: 110 },
          { id: "Eta Aquariids", displayValue: "Eta Aquariids", x: 66, y: 50 },
          { id: "Lyrids", displayValue: "Lyrids", x: 49, y: 18 },
          { id: "Leonids", displayValue: "Leonids", x: 71, y: 15 },
          { id: "Ursids", displayValue: "Ursids", x: 33, y: 10 },
        ],
      },
      {
        id: "Asteroids",
        seriesName: "Dust from an asteroid",
        anchorBgColor: "#F0722A",
        anchorBorderColor: "#F0722A",
        anchorRadius: 7,
        data: [
          { id: "Geminids", displayValue: "Geminids", x: 35, y: 150 },
          { id: "Quadrantids", displayValue: "Quadrantids", x: 41, y: 120 },
        ],
      },
    ],
  },
}
---
- 262,128 [Point](#the-data-of-a-select-scatter-chart) One item. Its id is what your code gets.
- 546,162 [Value](/docs/customization/values) The text from displayValue, here the name.
- 400,232 [Chart area](#read-the-selection) Drag here to draw a box.
- 734,42 [Menu](#send-it-to-your-server) Holds Restore, and Submit if you turn it on.
- 92,115 [Y-axis](/docs/customization/axes) The scale of the second number.
- 232,404 [Legend](/docs/customization/legend) A click on a name hides the group.
```

## Chart types

| Type | Draws |
| --- | --- |
| `selectscatter` | Dots in one or more groups, with boxes to select them |

## The data of a select scatter chart

The data is that of a scatter chart, plus an `id` on every group and every point.

```js
dataset: [
  { id: "Comets", seriesName: "Dust from a comet", data: [{ id: "Perseids", x: 59, y: 110 }] },
]
```

> [!WARNING]
> Without an `id`, `getData()` returns `"null"` for each point, and you can't tell the points apart.

Readers don't see the ids. To print a name next to a dot, give the point a `displayValue` and set `showValues: 1`.

To color a group, set `anchorBgColor` on its entry in `dataset`. `color` doesn't fill the dots.

## Read the selection

Two methods return the points in the boxes:

| Method | Returns | Use it when |
| --- | --- | --- |
| `getData()` | The ids, one list for each group. The first item in each list is the id of the group | You look up the rest in your own data |
| `getJSONData()` | The data of the chart with only the selected points | You also need the `x` and `y` of the points |

```js
chart.getData();
// [["Comets", "Perseids", "Lyrids"], ["Asteroids", "Quadrantids"]]
```

```js
const rows = chart.getJSONData().dataset.flatMap((group) => group.data);
// [{ id: "Perseids", x: 59, y: 110 }, …]
```

- `getData()` leaves out a group without selected points.
- When there is no box, both methods return all points. To tell "nothing selected" from "everything", listen to `selectionEnd` and `selectionRemoved`.

## Know when the selection changes

| Event | Runs when |
| --- | --- |
| `selectionStart` | The reader starts to draw a box |
| `selectionEnd` | The box is drawn |
| `selectionRemoved` | The reader closes a box with its cross |
| `dataRestored` | The reader chooses Restore in the menu, which removes all boxes |

- `selectionEnd` runs before the chart updates its selection. Inside this event, `getData()` still returns the previous selection. Call it in a `setTimeout` of `0`, as the first example does.
- No event runs when a reader moves or resizes a box. Add a button to your page that reads the selection.

`selectionEnd` also passes the edges of the box, in the numbers of your data:

| Value | Holds |
| --- | --- |
| `startXValue`, `endXValue` | The left and right edge |
| `startYValue`, `endYValue` | The top and bottom edge |

## Send it to your server

Send the ids from your own code. You then choose the format, and you see the errors.

```js
await fetch("/api/selection", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(chart.getData()),
});
```

The chart can also send the data by itself. Set `enableSubmit: 1` and an address in `formAction`. Submit then appears in the menu of the chart. It posts the data as XML, in a field called `strXML`.

```settings selectscatter
enableSubmit
submitText
formAction
formTarget
submitFormUsingAjax
submitDataAsXML
```

By default the page changes to the answer of the server, as with any form. `submitFormUsingAjax: 1` keeps the reader on the page.

## Style the box

The box lies on top of the dots. Keep `selectFillAlpha` low, so that the dots stay visible.

```settings selectscatter
selectFillColor
selectFillAlpha
selectBorderColor
selectBorderAlpha
enableRestore
restoreText
```

`enableRestore: 0` takes Restore out of the menu. Readers then close boxes one by one.

## Show a trend

`showRegressionLine: 1` draws the straight line that fits each group best. It helps readers find outliers, which are far away from the line. The settings are those of the [zoom scatter chart](/docs/charts/zoom-scatter#show-a-trend).

## Common problems

| What you see | What to do |
| --- | --- |
| `getData()` returns `"null"` for each point | Add an `id` to every point |
| The list is one box behind | Read it a moment later, with `setTimeout` |
| All points come back though nothing is selected | There is no box. Listen to `selectionEnd` and `selectionRemoved` to know whether there is one |
| The box hides the dots | Lower `selectFillAlpha` to about 20 |
| Submit isn't in the menu | Set both `enableSubmit: 1` and `formAction` |
| The dots ignore `color` | Set `anchorBgColor` on the group |
| Nothing happens after a box is moved | No event runs for that. Read the selection from a button |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Select scatter demo](/demos/charts/select-scatter) The same chart with its code in every framework.
- [All select scatter settings](/docs/api/settings/selectscatter) Every setting, by the part of the chart it changes.
- [Events](/docs/interactivity/events) How to listen to a chart in each framework.
- [Methods](/docs/interactivity/methods) What you can ask a drawn chart to do.
```
