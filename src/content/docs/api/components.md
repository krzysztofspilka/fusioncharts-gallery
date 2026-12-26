---
title: Component props
description: Every prop, input and event of the React, Angular, Vue and Svelte components, with defaults and what happens on a change.
---

::: react angular vue svelte
Look up what each prop of the FusionCharts component takes, and what the chart does when its value changes. The page shows the framework that you choose above the list of pages.
:::

::: javascript
Look up what each option of `new FusionCharts()` takes, and how to change it later. Plain JavaScript has no component. To see the props of a component, choose its framework above the list of pages.
:::

To set up an app for the first time, follow the [guide for your framework](/docs/frameworks) instead. For the settings inside `dataSource`, see the [settings of each chart type](/docs/api/settings).

## Set up the component

This is the shortest code that draws a chart. `dataSource` holds the chart's settings and data. The code leaves out the imports of the library, which are in [Installation](/docs/getting-started/installation).

::: javascript
```js
const chart = new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource,
});
chart.render();
```
:::

::: react
```jsx
import ReactFusionCharts from "react-fusioncharts";

const ReactFC = ReactFusionCharts.default || ReactFusionCharts;
ReactFC.fcRoot(FusionCharts, Charts, NovaLightTheme);

<ReactFC type="column2d" width="100%" height={400} dataFormat="json" dataSource={dataSource} />;
```

`fcRoot` takes the library first, and then the parts and themes you use. Call `fcRoot` once, before the first chart.
:::

::: angular
```ts
import { FusionChartsModule } from "angular-fusioncharts";

FusionChartsModule.fcRoot(FusionCharts, Charts, NovaLightTheme);

// imports: [FusionChartsModule]
// <fusioncharts type="column2d" width="100%" height="400" [dataSource]="dataSource"></fusioncharts>
```

`fcRoot` takes the library first, and then the parts and themes you use. Call `fcRoot` once, before the first chart.
:::

::: vue
```js
import VueFusionCharts from "vue-fusioncharts";

app.use(VueFusionCharts, FusionCharts, Charts, NovaLightTheme);

// <fusioncharts type="column2d" width="100%" height="400" :data-source="dataSource" />
```

`app.use` takes the plugin and the library first. The parts and themes you use come after them. To make a component without the plugin, call the function that `vue-fusioncharts/component` exports:

```js
import createComponent from "vue-fusioncharts/component";

const FusionChart = createComponent(FusionCharts, Charts, NovaLightTheme);
```
:::

::: svelte
```svelte
<script>
  import SvelteFC, { fcRoot } from "svelte-fusioncharts";

  fcRoot(FusionCharts, Charts, NovaLightTheme);
</script>

<SvelteFC type="column2d" width="100%" height="400" {dataSource} />
```

`fcRoot` takes the library first, and then the parts and themes you use. Call `fcRoot` once, before the first chart.
:::

## Props

::: javascript
| Option | Takes | Default | What it does |
| --- | --- | --- | --- |
| `type` | Text | Required | The kind of chart, such as `"column2d"` |
| `renderAt` | Text or element | Required | The element to draw in, or its `id` |
| `width` | Number or text | `400` | Pixels, or a share of the container such as `"100%"`. A Gantt chart needs text, as in `"600"` |
| `height` | Number or text | `300` | Pixels, or a text such as `"100%"` |
| `dataFormat` | Text | `"json"` | `"json"` and `"xml"` are for data you pass. `"jsonurl"` and `"xmlurl"` are for an address |
| `dataSource` | Object or text | None | The settings and the data, or the address of a file |
| `events` | Object | None | A function for each event, such as `dataPlotClick`. See [events](#listen-to-events) |
| `link` | Object | None | The look of the chart that a [drill-down](/docs/interactivity/drill-down) opens |
| `id` | Text | A name such as `chartobject-1` | The name of the chart in `FusionCharts.items`. Two charts on a page need different names |
:::

::: react
| Prop | Takes | Default | What it does |
| --- | --- | --- | --- |
| `type` | Text | Required | The kind of chart, such as `"column2d"` |
| `width` | Number or text | `400` | Pixels, or a share of the container such as `"100%"`. A Gantt chart needs text, as in `"600"` |
| `height` | Number or text | `300` | Pixels, or a text such as `"100%"` |
| `dataFormat` | Text | `"json"` | `"json"` and `"xml"` are for data you pass. `"jsonurl"` and `"xmlurl"` are for an address |
| `dataSource` | Object or text | None | The settings and the data, or the address of a file |
| `events` | Object | None | A function for each event, such as `dataPlotClick`. See [events](#listen-to-events) |
| `link` | Object | None | The look of the chart that a [drill-down](/docs/interactivity/drill-down) opens |
| `id` | Text | A name such as `chartobject-1` | The name of the chart in `FusionCharts.items`. Two charts on a page need different names |
| `onRender` | Function | None | Gets the chart object once, right after `render()` is called |
| `className` | Text | None | A class for the element around the chart |
| `chartConfig` | Object | None | Holds the chart's options in one object, and wins over single props |
| `fcLibrary` | FusionCharts | The one in `fcRoot` | The library to use for this chart |
| `renderInShadowDom` | `true` or `false` | `false` | Set it to `true` when the component is inside a shadow DOM |
| `fcEvent-<name>` | Function | None | An older way to listen, such as `fcEvent-dataPlotClick`. Use `events` instead |
:::

::: angular
| Input | Takes | Default | What it does |
| --- | --- | --- | --- |
| `type` | Text | Required | The kind of chart, such as `"column2d"` |
| `width` | Text | `400` | `"100%"`, or pixels as in `"600"` |
| `height` | Text | `300` | `"100%"`, or pixels as in `"400"` |
| `dataFormat` | Text | `"json"` | `"json"` and `"xml"` are for data you pass. `"jsonurl"` and `"xmlurl"` are for an address |
| `[dataSource]` | Object or text | None | The settings and the data, or the address of a file |
| `[events]` | Object | None | A function for each event. It replaces an output of the same name. See [events](#listen-to-events) |
| `[link]` | Object | None | The look of the chart that a [drill-down](/docs/interactivity/drill-down) opens |
| `id` | Text | A name such as `chartobject-1` | The name of the chart in `FusionCharts.items`. Two charts on a page need different names |
| `[chartConfig]` | Object | None | Holds the chart's options in one object. Single inputs win over it |
| `placeholder` | Text | `FusionCharts will render here` | The text in the element until the chart is drawn |

The package types `events` and `link` as text. Declare your object as `any`, or a strict template reports an error.
:::

::: vue
| Prop | Takes | Default | What it does |
| --- | --- | --- | --- |
| `type` | Text | Required | The kind of chart, such as `"column2d"` |
| `width` | Number or text | `400` | Pixels, or a share of the container such as `"100%"`. A Gantt chart needs text, as in `"600"` |
| `height` | Number or text | `300` | Pixels, or a text such as `"100%"` |
| `data-format` | Text | `"json"` | `"json"` and `"xml"` are for data you pass. `"jsonurl"` and `"xmlurl"` are for an address |
| `:data-source` | Object or text | None | The settings and the data, or the address of a file |
| `:events` | Object | None | A function for each event, such as `dataPlotClick`. See [events](#listen-to-events) |
| `:link` | Object | None | The look of the chart that a [drill-down](/docs/interactivity/drill-down) opens |
| `id` | Text | A name such as `chartobject-1` | The name of the chart in `FusionCharts.items`. Two charts on a page need different names |
| `:options` | Object | None | Holds the chart's options in one object. Single props win over it |

A `class` on the component goes to the element around the chart.
:::

::: svelte
| Prop | Takes | Default | What it does |
| --- | --- | --- | --- |
| `type` | Text | Required | The kind of chart, such as `"column2d"` |
| `width` | Number or text | `400` | Pixels, or a share of the container such as `"100%"`. A Gantt chart needs text, as in `"600"` |
| `height` | Number or text | `300` | Pixels, or a text such as `"100%"` |
| `dataFormat` | Text | `"json"` | `"json"` and `"xml"` are for data you pass. `"jsonurl"` and `"xmlurl"` are for an address |
| `dataSource` | Object or text | None | The settings and the data, or the address of a file |
| `id` | Text | A name such as `chartobject-1` | The name of the chart in `FusionCharts.items`. Two charts on a page need different names |
| `bind:chart` | A variable | None | Receives the chart object |
| `className` | Text | None | A class for the element around the chart |
| `inlineStyle` | Text | None | The CSS of that element |

The Svelte component has no `events` or `link` prop. Set both on [the chart object](#reach-the-chart-object).
:::

::: javascript react angular vue
## Messages

A chart shows a message in place of the data when it can't draw. Set its text beside `type`, not in `dataSource`:

| Name | Default text | When the chart shows it |
| --- | --- | --- |
| `loadMessage` | `Loading chart. Please wait.` | The chart is loading |
| `dataLoadStartMessage` | `Retrieving data. Please wait.` | The data is loading from an address |
| `dataLoadErrorMessage` | `Error in loading data.` | The server answers with an error, such as 404 or 500 |
| `dataEmptyMessage` | `No data to display.` | There is nothing to draw, or no connection to the server |
| `dataInvalidMessage` | `Invalid data.` | The chart can't read the data |
| `typeNotSupportedMessage` | `Chart type not supported.` | The type is misspelled, or [the part with that chart](/docs/getting-started/installation#which-part-has-my-chart) isn't loaded |
| `renderErrorMessage` | `Unable to render chart.` | Drawing fails |

No connection to the server is not a load error. The chart treats a missing answer as an empty list, so it shows `dataEmptyMessage`, and the `dataLoadError` event doesn't fire. Write `dataEmptyMessage` so that it fits both cases.

These settings change how all the messages look:

| Name | What it sets |
| --- | --- |
| `baseChartMessageFont` | The font |
| `baseChartMessageFontSize` | The size in pixels |
| `baseChartMessageColor` | The color |

[Messages](/docs/customization/messages) shows examples, and how to style the message of an empty chart.

## Container

FusionCharts makes an element for the chart. These settings change that element:

| Name | What it sets |
| --- | --- |
| `containerBackgroundColor` | The color behind the chart |
| `containerBackgroundOpacity` | How solid that color is |
| `containerClassName` | A class for the element |
:::

## What happens when a value changes

::: javascript
The chart reads its options once. To change a chart on the page, call its methods:

| To change | Call |
| --- | --- |
| The type | `chart.chartType("line")` |
| The data or the settings | `chart.setChartData(dataSource, "json")` |
| One setting | `chart.setChartAttribute("caption", "New title")` |
| The size | `chart.resizeTo(600, 300)` |
| The events | `chart.addEventListener()` and `chart.removeEventListener()` |

> [!WARNING]
> Call `resizeTo()` last. If `chartType()` follows at once, the library throws an error and the chart disappears. The error comes a moment later, so `try` and `catch` don't see it. New data or settings right after `resizeTo()` don't appear on the chart.

To change the size first, wait for the `resized` event before the next call.
:::

::: react
| Prop | What the chart does |
| --- | --- |
| `dataSource` | Redraws when something in it is different. The same content in a new object does nothing |
| `type`, `width`, `height` | Follows the new value |
| `events` | Uses the new functions without a redraw |
| Other options | Draws again from the start |
| `onRender`, `fcEvent-<name>` | Keeps the first function |

> [!WARNING]
> Don't change the size in the same update as the type or the data. With a new `type`, the chart disappears. With new data, the chart keeps showing the old data.

If your app changes them together, give the component a `key` made of its type and its size. React then makes a new chart:

```jsx
<ReactFC
  key={`${type}-${height}`}
  type={type}
  height={height}
  dataSource={dataSource}
/>
```

The component can't compare functions. If only a function inside `dataSource` changed, the chart stays as it was.
:::

::: angular
| Input | What the chart does |
| --- | --- |
| `dataSource` | Redraws when something in it is different, also after a change inside the object |
| `type`, `width`, `height` | Follows the new value |
| Everything else | Keeps the first value |

> [!WARNING]
> Write `[type]` before `[width]` and `[height]` in the template. The component applies inputs in that order, and the chart disappears when a new size comes right before a new type.

Change the size and the data in separate steps, because data that arrives right after a new size doesn't appear on the chart. To change `events` or `link` later, use [the chart object](#reach-the-chart-object).
:::

::: vue
| Prop | What the chart does |
| --- | --- |
| `data-source` | Redraws, also after a change deep inside the object |
| `type`, `width`, `height` | Follows the new value |
| `options` | Follows the size, the type or the data inside it |
| Everything else, such as `events` | Keeps the first value |

> [!WARNING]
> With `options`, change the size in a step of its own. If the type or the data changes in the same update, the chart gets the new size and keeps the rest as it was. Single props can change together.
:::

::: svelte
| Prop | What the chart does |
| --- | --- |
| `dataSource` | Redraws when something in it is different |
| `type`, `width`, `height` | Follows the new value |
| Everything else | Keeps the first value |

> [!WARNING]
> Don't change the size in the same update as the type or the data. With a new `type`, the chart disappears. With new data, the chart keeps showing the old data.

If your app changes them together, put the component in a `{#key}` block with its type and its size. Svelte then makes a new chart:

```svelte
{#key `${type}-${height}`}
  <SvelteFC {type} {height} {dataSource} />
{/key}
```
:::

::: react angular vue svelte
The component compares a FusionTime data table as a whole. To show new rows, make a new table.
:::

## Listen to events

[Events](/docs/api/events) lists the name of every event and the details it passes.

::: javascript
```js
chart.addEventListener("dataPlotClick", (event, args) => {
  console.log(args.categoryLabel);
});
```

`event.sender` is the chart, and `args` has the details of the event.
:::

::: react
```jsx
<ReactFC {...options} events={{ dataPlotClick: (event, args) => setPicked(args.categoryLabel) }} />
```

`event.sender` is the chart, and `args` has the details of the event. A function that you write inside `events` always sees your latest state.
:::

::: angular
```html
<fusioncharts type="column2d" [dataSource]="dataSource" (dataplotClick)="pick($event)"></fusioncharts>
```

Your method gets one object. `$event.eventObj` is the event, and `$event.dataObj` has its details.

An output has the name of its event. These four are spelled differently:

| Event | Output |
| --- | --- |
| `dataPlotClick` | `(dataplotClick)` |
| `dataPlotRollOver` | `(dataplotRollOver)` |
| `dataPlotRollOut` | `(dataplotRollOut)` |
| `legendItemRollOver` | `(legendItemRollover)` |

Three more facts about events in Angular:

- The `(initialized)` output passes the chart object before the chart is drawn.
- FusionTime events have no outputs. Use `[events]`, with the names and arguments of JavaScript.
- Handlers run outside Angular's zone. Keep the values they change in a signal, or wrap the change in `NgZone.run()`.
:::

::: vue
```vue
<fusioncharts v-bind="options" :events="{ dataPlotClick: (event, args) => (picked = args.categoryLabel) }" />
<fusioncharts v-bind="options" @data-plot-click="(event) => (picked = event.data.categoryLabel)" />
```

With `events`, your function gets the event and its details. With `@`, your function gets only the event, and the details are in `event.data`.
:::

::: svelte
```svelte
<script>
  let chart = $state.raw();

  $effect(() => {
    const onClick = (event, args) => (picked = args.categoryLabel);
    chart?.addEventListener("dataPlotClick", onClick);
    return () => chart?.removeEventListener("dataPlotClick", onClick);
  });
</script>

<SvelteFC bind:chart type="column2d" {dataSource} />
```

The component also sends Svelte events, such as `on:dataplotClick`. Each Svelte event fires for every chart on the page, so check that `event.detail.sender` is your chart. The details are in `event.detail.data`.
:::

## Reach the chart object

The chart object has [the methods](/docs/api/methods), such as `exportChart`. Use it for what the options can't do.

::: javascript
`new FusionCharts()` returns the chart object. To find a chart later, use its `id`: `FusionCharts.items["sales"]`.

Call `chart.dispose()` before you take a chart off the page.
:::

::: react
```jsx
const chart = useRef(null);

<ReactFC {...options} onRender={(instance) => { chart.current = instance; }} />;
```

A ref on the component works too. The chart object is then in `ref.current.chartObj`.

React removes the chart together with the component. Chart types with "map" in their name are the exception, and [your code has to remove those](/docs/frameworks/react#maps-heat-maps-and-treemaps).
:::

::: angular
```html
<fusioncharts type="column2d" [dataSource]="dataSource" (initialized)="chart = $event.chart"></fusioncharts>
```

Angular removes the chart together with the component.
:::

::: vue
```vue
<script setup>
const chart = ref(null); // chart.value.chartObj
</script>

<template>
  <fusioncharts ref="chart" type="column2d" :data-source="dataSource" />
</template>
```

Vue removes the chart together with the component. Inside `<KeepAlive>`, Vue also removes the chart when the reader leaves the page, and the chart is missing when they come back. Give the component a new `key` on every visit:

```vue
<script setup>
const visit = ref(0);
onActivated(() => visit.value++);
</script>

<template>
  <fusioncharts :key="visit" v-bind="options" />
</template>
```
:::

::: svelte
`bind:chart` receives the chart object before the chart is drawn. A listener that you add then also gets the first `renderComplete`.

Svelte removes the chart together with the component. The variable still holds the old object after that, so don't call its methods any more.
:::

## Related

```tiles
- [Methods](/docs/api/methods) What the chart object can do.
- [Events](/docs/api/events) Every event and its details.
- [Messages](/docs/customization/messages) What a chart says without data.
- [Data format](/docs/data/format) What goes into the data source.
```
