---
title: Methods
line: Read and change a chart from your own code
search: Chart methods: read and change it from code
description: Get the chart object in React, Angular or plain JavaScript, then read or change the chart from your own code.
---

A method is a function of the chart that your code calls, for example when someone presses a button on your page. Some methods read from the chart, such as its data. Others change the chart or make it do something, such as save itself as a picture.

This page shows how to get the chart object and lists the methods you need most. For code that runs when a reader does something in the chart, see [events](/docs/interactivity/events). In a framework, change the component's props where you can, and use methods for the rest.

Press the buttons under this chart. The first two read from the chart, and what they return appears below the buttons. The other two change the chart.

```js example title="Five great long-distance trails" height=360
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Five great long-distance trails",
      numberSuffix: " km",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
      manageLabelOverflow: 1,
    },
    data: [
      { label: "Continental Divide Trail", value: 4989 },
      { label: "Pacific Crest Trail", value: 4265 },
      { label: "Appalachian Trail", value: 3538 },
      { label: "Te Araroa", value: 3000 },
      { label: "Bibbulmun Track", value: 1003 },
    ],
  },
  actions: {
    "Read the title": (chart) => console.log(chart.getChartAttribute("caption")),
    "Read the data": (chart) => console.log(chart.getDataAsCSV()),
    "Turn the values on": (chart) => chart.setChartAttribute("showValues", 1),
    "Make it a pie": (chart) => chart.chartType("pie2d"),
  },
}
```

| Button | Method | What it does |
| --- | --- | --- |
| Read the title | `getChartAttribute` | Returns one setting |
| Read the data | `getDataAsCSV` | Returns the data as text |
| Turn the values on | `setChartAttribute` | Changes a setting |
| Make it a pie | `chartType` | Draws the same data as another chart |

## Get the chart

::: javascript
`new FusionCharts()` returns the chart, so keep it in a variable. This page connects a button to a chart:

```html title="index.html"
<div id="chart"></div>
<button id="pie">Make it a pie</button>
<script type="module" src="./trails.js"></script>
```

```js title="trails.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

const chart = new FusionCharts({
  id: "trails",
  type: "bar2d",
  renderAt: "chart",
  width: "100%",
  height: 360,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Three long-distance trails", numberSuffix: " km" },
    data: [
      { label: "Continental Divide Trail", value: 4989 },
      { label: "Pacific Crest Trail", value: 4265 },
      { label: "Appalachian Trail", value: 3538 },
    ],
  },
});
chart.render();

document.getElementById("pie").addEventListener("click", () => chart.chartType("pie2d"));
```
:::

::: react
The component gives you the chart in `onRender`. Keep it in a ref.

```jsx
const chart = useRef(null);

<ReactFC type="bar2d" dataFormat="json" dataSource={dataSource} onRender={(instance) => (chart.current = instance)} />
<button onClick={() => chart.current?.chartType("pie2d")}>Make it a pie</button>
```
:::

::: angular
The component gives you the chart in `initialized`.

```html
<fusioncharts type="bar2d" dataFormat="json" [dataSource]="dataSource" (initialized)="chart = $event.chart"></fusioncharts>
<button (click)="chart.chartType('pie2d')">Make it a pie</button>
```
:::

::: vue
The component keeps the chart in `chartObj`. Reach it through a template ref.

```html
<FusionCharts ref="chart" type="bar2d" dataFormat="json" :dataSource="dataSource" />
<button @click="chart.chartObj.chartType('pie2d')">Make it a pie</button>
```
:::

::: svelte
Bind the chart to a variable.

```html
<SvelteFC type="bar2d" dataFormat="json" {dataSource} bind:chart />
<button onclick={() => chart.chartType("pie2d")}>Make it a pie</button>
```
:::

Press your button. The bars should turn into a pie.

### Find a chart by its id

If the code that needs the chart is far from the code that made it, give the chart an `id`. Then find the chart by that name in `FusionCharts.items`:

```js
const chart = FusionCharts.items.trails;
chart?.chartType("pie2d");
```

If no chart has the `id`, you get `undefined`, and the `?.` keeps that from being an error. Older code uses `FusionCharts("trails")`, without `new`. That call works with script tags and with `import FusionCharts from "fusioncharts"`. With `fusioncharts/core`, as on this page, use `FusionCharts.items`.

Use each `id` for one chart at a time. A second chart with the same `id` gets a made-up name, and the browser's console shows a warning.

`FusionCharts.items` holds every chart on the page, so you can also change all of them at once:

```js
Object.values(FusionCharts.items).forEach((chart) => chart.setChartAttribute("theme", "nova-dark"));
```

## The most used methods

Methods that read from the chart:

| To read | Call |
| --- | --- |
| A setting | `getChartAttribute("caption")` |
| All settings | `getChartAttribute()` |
| The whole `dataSource` | `getJSONData()` |
| The data as text | `getDataAsCSV()` |
| The type | `chartType()` |
| The drawing as SVG | `getSVGString()` |

Methods that change the chart. [Change a chart in code](/docs/interactivity/change-a-chart) explains them:

| To change | Call |
| --- | --- |
| The data | `setChartData(dataSource, "json")` |
| A setting | `setChartAttribute("caption", "New title")` |
| The type | `chartType("line")` |
| The size | `resizeTo(600, 400)` |

Methods that make the chart do something:

| To do this | Call |
| --- | --- |
| Draw the chart | `render()` |
| Save a file | `exportChart({ exportFormat: "png" })` |
| Print the chart alone | `print()` |
| Show a message over the chart | `showChartMessage("Loading", true)` |
| Take the message away | `hideChartMessage()` |
| Copy the chart | `clone()` |
| Remove the chart | `dispose()` |

[Export in the browser](/docs/export/in-the-browser) explains how to save a file. The [methods reference](/docs/api/methods) has the full list, with what each method takes and returns.

## Methods of single chart types

Some methods belong to one kind of chart. For example, a pie can move its slices. Try the buttons:

```js example title="The salt in the sea" height=380
{
  type: "pie2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The salt in the sea",
      subCaption: "In one kilogram of seawater",
      numberSuffix: " g",
      enableMultiSlicing: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Chloride", value: 19.4 },
      { label: "Sodium", value: 10.8 },
      { label: "Sulfate", value: 2.7 },
      { label: "Others", value: 2.1 },
    ],
  },
  actions: {
    "Chloride": (chart) => chart.slicePlotItem(0, true),
    "Sodium": (chart) => chart.slicePlotItem(1, true),
    "All back in": (chart) => [0, 1, 2, 3].forEach((index) => chart.slicePlotItem(index, false)),
  },
}
```

`slicePlotItem` takes the position of the slice, from 0, and a second argument:

| Second argument | What the slice does |
| --- | --- |
| `true` | Moves out |
| `false` | Moves in |
| None | Changes from one to the other |

Only one slice is out at a time here, because `enableMultiSlicing` is `0`.

| Chart | Methods |
| --- | --- |
| [Pie and doughnut](/docs/charts/pie-and-doughnut) | `slicePlotItem` `isPlotItemSliced` `startingAngle`, and `centerLabel` on doughnuts |
| [Zoom line](/docs/charts/zoom-line) | `zoomTo` `zoomOut` `resetChart` `setZoomMode` |
| [Scroll](/docs/charts/scroll) | `scrollTo` |
| [Real-time charts](/docs/charts/real-time) | `feedData` `stopUpdate` `restartUpdate` `clearChart` |
| [Gauges](/docs/gauges/angular) | `feedData` `setDataForId` `getDataForId` |

A chart of another type doesn't have the function at all. Calling `slicePlotItem` on a column chart is an error, so check the type first if it can change.

## Wait until the chart is drawn

You can call most methods as soon as the chart object exists. What you change before `render()` counts for the first drawing.

These methods need a finished drawing:

- `getSVGString`
- `slicePlotItem`
- `exportChart`

Call them in the `renderComplete` event:

```js
chart.addEventListener("renderComplete", () => {
  const svg = chart.getSVGString();
});
```

Don't use `chart.hasRendered()` for this. It returns true as soon as you call `render()`, before anything is drawn.

## Format a number like the chart does

`formatNumber` writes a number with the chart's own unit and decimals. Use it for text next to the chart, such as a total.

```js
chart.formatNumber(17795); // "17.8K km" in the trails chart on this page
```

Without a chart, pass the settings yourself:

```js
FusionCharts.formatNumber(1234.5, { numberPrefix: "$", formatNumberScale: 0, decimals: 2 }); // "$1,234.5"
```

[Number formatting](/docs/customization/numbers) explains these settings.

## Copy a chart

`clone` makes a second chart with the same data and settings. Pass the options that should differ, and draw the copy. This one shows the same data as a pie, in another element:

```js
const copy = chart.clone({ type: "pie2d", renderAt: "second-chart" });
copy.render();
```

The two charts are separate from then on. A change to one doesn't reach the other.

## Remove a chart

Call `dispose()` before you take the chart's element off the page. It empties the element and frees the memory and the `id`.

```js
chart.dispose();
```

If you only remove the element, the chart stays in `FusionCharts.items`, and its memory isn't freed. The components for frameworks call `dispose()` for you when they go away.

> [!WARNING]
> Most calls on a chart fail after `dispose()`. Set your variable to `null` at the same time.

## Common problems

| What you see | What to do |
| --- | --- |
| "Cannot read properties of undefined" | The chart isn't drawn yet, or it was removed. Wait for `renderComplete`, and stop your timers before you call `dispose()` |
| "is not a function" | This type of chart doesn't have the method. The [methods reference](/docs/api/methods) names the types |
| `FusionCharts.items.trails` is `undefined` | The chart has no `id`, or it was made after this line ran |
| `exportChart` does nothing | Set `exportEnabled` to `1` in the `chart` object |
| A value you read is the old one | Methods return before the new drawing is finished. Read the value in `renderComplete` |

## Related

```tiles
- [Change a chart in code](/docs/interactivity/change-a-chart) New data, another type or a different title.
- [Events](/docs/interactivity/events) Let the chart call your code.
- [All methods](/docs/api/methods) What each one takes and returns.
- [Export in the browser](/docs/export/in-the-browser) Save a chart from a button.
```
