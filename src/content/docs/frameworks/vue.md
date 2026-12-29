---
title: Vue
line: FusionCharts in a Vue app
search: Vue charts with a ready-made component
description: Add FusionCharts to a Vue app with the vue-fusioncharts component, and keep each chart in step with your refs.
---

`vue-fusioncharts` is a Vue plugin that adds one component, `<fusioncharts>`, for every kind of chart. You bind the chart's type and data to it. When a bound value changes, the chart on the page changes too.

This guide is for Vue 3 apps that draw in the browser. Another page fits better in these cases:

- **Your app uses Nuxt.** Its pages are also made on a server, and a chart can't draw there. See [Nuxt](/docs/frameworks/nuxt).
- **Your page has no Vue.** Call the library yourself, as in [JavaScript](/docs/frameworks/javascript).

In this example, the buttons change the `type` prop:

```js example title="The largest moons in the Solar System" height=400 try="Chart = type: column2d|bar2d|doughnut2d"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest moons in the Solar System",
      yAxisName: "Kilometers across",
      formatNumberScale: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Ganymede", value: 5262 },
      { label: "Titan", value: 5150 },
      { label: "Callisto", value: 4821 },
      { label: "Io", value: 3643 },
      { label: "Moon", value: 3475 },
      { label: "Europa", value: 3122 },
      { label: "Triton", value: 2705 },
    ],
  },
}
```

All three types read the same `data`, so nothing else changes. Under **Code**, the Vue tab shows the whole program.

## Before you start

- Install Node.js.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make an app

Skip this step if you have a Vue app. Run `npm create vue my-charts`. Then run `npm install` in the new folder.

### 2. Install the packages

`fusioncharts` holds the charts, and `vue-fusioncharts` holds the component.

```bash tab="npm"
npm install fusioncharts vue-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts vue-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts vue-fusioncharts
```

### 3. Register the plugin

Call `use()` where you create your app. Hand it the plugin and the library, followed by each part you need. This file adds the common charts and one theme:

```js title="main.js"
import { createApp } from "vue";
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import VueFusionCharts from "vue-fusioncharts";
import App from "./App.vue";

createApp(App).use(VueFusionCharts, FusionCharts, Charts, NovaLightTheme).mount("#app");
```

Every component of the app can then use the `<fusioncharts>` tag.

### 4. Draw the chart

```vue title="App.vue"
<script setup>
const dataSource = {
  chart: { theme: "nova-light", caption: "Large moons", yAxisName: "Kilometers across", formatNumberScale: 0 },
  data: [
    { label: "Ganymede", value: 5262 },
    { label: "Titan", value: 5150 },
    { label: "Callisto", value: 4821 },
  ],
};
</script>

<template>
  <fusioncharts type="column2d" width="100%" height="400" data-format="json" :data-source="dataSource" />
</template>
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has one entry for each column. Keep the colon in `:data-source`, which tells Vue to pass the object and not the word.

### 5. Run the app

Run `npm run dev` and open the address it prints. You should see three columns under the title "Large moons". If you don't, look at the [common problems](#common-problems).

### Import the component instead

You can also make a component to import, for example in a library of your own. This file takes the place of step 3:

```js title="FusionChart.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import createComponent from "vue-fusioncharts/component";

export default createComponent(FusionCharts, Charts, NovaLightTheme);
```

## Props

| Prop | What it takes |
| --- | --- |
| `type` | The kind of chart, such as `"column2d"` |
| `width`, `height` | A number of pixels, or a text such as `"100%"` |
| `data-format` | `"json"` for an object, `"jsonurl"` for an address |
| `:data-source` | The settings and the data |
| `:events` | Functions to run when something happens |
| `:link` | How a [drill-down](/docs/interactivity/drill-down) chart looks |
| `:options` | All of these in one object |

The chart reads `events` and `link` once, when it is first drawn. It follows the other props. [Component props](/docs/api/components) has the full list.

## Change the data

Build the data source in a `computed`. When a ref it reads changes, the chart moves to the new values. This component draws the moons of the planets you check, and writes the name of the column you click:

```vue title="Moons.vue"
<script setup>
import { computed, ref } from "vue";

const MOONS = [
  { name: "Ganymede", planet: "Jupiter", size: 5262 },
  { name: "Titan", planet: "Saturn", size: 5150 },
  { name: "Callisto", planet: "Jupiter", size: 4821 },
  { name: "Io", planet: "Jupiter", size: 3643 },
  { name: "Rhea", planet: "Saturn", size: 1527 },
];

const planets = ref(["Jupiter", "Saturn"]);
const picked = ref("");

const dataSource = computed(() => ({
  chart: { theme: "nova-light", caption: "Large moons", yAxisName: "Kilometers across", formatNumberScale: 0 },
  data: MOONS.filter(({ planet }) => planets.value.includes(planet)).map(({ name, size }) => ({ label: name, value: size })),
}));

const events = {
  dataPlotClick(event, args) {
    picked.value = args.categoryLabel;
  },
};
</script>

<template>
  <label v-for="planet in ['Jupiter', 'Saturn']" :key="planet">
    <input v-model="planets" type="checkbox" :value="planet" /> {{ planet }}
  </label>
  <fusioncharts type="column2d" width="100%" height="400" data-format="json" :data-source="dataSource" :events="events" />
  <p>{{ picked }}</p>
</template>
```

Changes in place reach the chart too, such as `rows.value.push(...)` or `rows.value[0].value = 12`. A prop or a Pinia store works like a ref here.

## Change the type or the theme

Types and themes are values, as your data is. Keep them in refs, and use the refs where the chart reads them:

```vue
<script setup>
import { computed, ref } from "vue";

const dark = ref(false);
const type = ref("column2d");
const dataSource = computed(() => ({
  chart: { theme: dark.value ? "nova-dark" : "nova-light", caption: "Large moons" },
  data: rows.value,
}));
</script>

<template>
  <button @click="dark = !dark">Switch the theme</button>
  <button @click="type = type === 'column2d' ? 'bar2d' : 'column2d'">Switch the type</button>
  <fusioncharts :type="type" width="100%" height="400" data-format="json" :data-source="dataSource" />
</template>
```

- **A theme** has to be in `use()` before you name it. This example also needs `nova-dark` there.
- **A type** can change freely when both types read the same shape of data. If the shape differs, change both in the same function. The chart then draws once.

## Load data from your server

Keep the rows in a ref, and draw the chart once they are there:

```vue title="Visitors.vue"
<script setup>
import { computed, ref } from "vue";

const rows = ref(null);

fetch("/api/visitors")
  .then((response) => response.json())
  .then((data) => (rows.value = data));

const dataSource = computed(() => ({
  chart: { theme: "nova-light", caption: "Visitors" },
  data: rows.value?.map(({ month, count }) => ({ label: month, value: count })),
}));
</script>

<template>
  <fusioncharts v-if="rows" type="column2d" width="100%" height="400" data-format="json" :data-source="dataSource" />
  <div v-else style="height: 400px">Loading</div>
</template>
```

- Keep the `v-if`. A chart without a data source says "No data to display". It can also stop with an error when the page updates before the rows arrive.
- The `div` has the height of the chart, so the page doesn't jump when the chart takes its place.

If your server returns a finished data source, set `data-format="jsonurl"` and pass the address in `data-source`. See [data from a URL](/docs/data/from-a-url).

## Handle events

Pass an object of functions in `:events`. Each function gets the event and an object with the details:

```vue
<script setup>
const events = {
  dataPlotClick: (event, args) => (picked.value = args.categoryLabel),
  dataPlotRollOver: (event, args) => (hovered.value = args.displayValue),
};
</script>

<template>
  <fusioncharts type="column2d" :data-source="dataSource" :events="events" />
</template>
```

`args` tells you what the reader touched. For a column, `categoryLabel` is its name and `dataValue` its number. [Events](/docs/interactivity/events) lists every name.

A function sees the latest values of your refs each time it runs. You can also listen in the template. The handler then gets one object, with the details in `event.data`:

```vue
<fusioncharts v-bind="options" @data-plot-click="(event) => (picked = event.data.categoryLabel)" />
```

In both cases `event.sender` is the chart itself. To start or stop listening while the chart is on the page, call `addEventListener` and `removeEventListener` on the chart object.

## Reach the chart object

Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. Put a `ref` on the component and read `chartObj` from it:

```vue
<script setup>
import { ref } from "vue";

const chart = ref(null);
const save = () => chart.value.chartObj.exportChart({ exportFormat: "png" });
</script>

<template>
  <button @click="save">Save as PNG</button>
  <fusioncharts ref="chart" type="column2d" width="100%" height="400" :data-source="dataSource" />
</template>
```

- `exportChart` works only with `exportEnabled: 1` in the chart's settings, which also adds a menu to the chart.
- `chartObj` is there once the component is mounted. Use it in a handler or in `onMounted`.
- For a method that needs the finished drawing, wait for the `renderComplete` event.

Vue removes the chart together with the component.

## Draw several charts

Use the tag as many times as you like. In a list, give each chart a `key`:

```vue
<fusioncharts
  v-for="region in regions"
  :key="region.id"
  type="line"
  width="100%"
  height="200"
  data-format="json"
  :data-source="{ chart: { theme: 'nova-light', caption: region.name }, data: region.rows }"
/>
```

To let one chart steer another, set a ref when a reader clicks the first chart. Read that ref in the `computed` of the second. [Dashboards](/docs/dashboards/overview) shows an example.

## Draw other kinds of charts

`Charts` holds the common charts, such as columns and pies. Other charts live in parts of their own. Import the part and add it to `use()`:

```js title="main.js"
import TimeSeries from "fusioncharts/timeseries";
import Widgets from "fusioncharts/widgets";

createApp(App).use(VueFusionCharts, FusionCharts, Charts, TimeSeries, Widgets, NovaLightTheme).mount("#app");
```

See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart), and [data format](/docs/data/format) for the shape of data it reads.

## Draw a time series

A FusionStock chart reads its rows from a data table, which you make from your rows and a schema. Make the table inside a `computed`, so a new one is made only when the rows change:

```vue title="Daylight.vue"
<script setup>
import { computed } from "vue";
import FusionCharts from "fusioncharts/core";

const props = defineProps({ rows: { type: Array, required: true } });

const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

const dataSource = computed(() => ({
  data: new FusionCharts.DataStore().createDataTable(props.rows, schema),
  chart: { theme: "nova-light" },
  caption: { text: "Daylight in Tromsø" },
  yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
}));
</script>

<template>
  <fusioncharts type="timeseries" width="100%" height="440" data-format="json" :data-source="dataSource" />
</template>
```

Each row is an array, such as `["2026-03-20", 12.3]`, with the oldest row first. The chart compares a data table as a whole, so pass a new list to show new rows. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Use TypeScript

The packages have no types for these imports, so declare them once:

```ts title="src/fusioncharts.d.ts"
declare module "vue-fusioncharts";
declare module "fusioncharts/*";
```

[TypeScript](/docs/advanced/typescript) shows how to give your options and events types of your own.

## Render on a server

A chart needs a browser, so load the component on the client only. [Nuxt](/docs/frameworks/nuxt) has the setup for that, and [server rendering](/docs/advanced/server-rendering) covers other tools.

## A finished app to start from

Tick a country in this app, and its line joins the chart. Take every file from the Code tab.

```integration vue
```

## Common problems

| What you see | What to do |
| --- | --- |
| "Failed to resolve component: fusioncharts" | The plugin isn't registered on this app. Check `main.js` |
| "Chart type not supported." | Add the part with your chart to `use()`. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) |
| "Cannot read properties of undefined (reading 'dataSource')" | The chart has no data source yet. Wait for it with `v-if` |
| "self is not defined" | The component ran on the server. Load it in the browser only |
| A chart without height | `height="100%"` needs a parent with a height. A number always works |
| An empty place after coming back to a page inside `<KeepAlive>` | Vue removed the chart when the page went out of sight. [Give it a new key on every visit](/docs/api/components#reach-the-chart-object) |

## Related

```tiles
- [Update data](/docs/data/update) What happens when the data changes.
- [Nuxt](/docs/frameworks/nuxt) Charts in an app that renders on the server.
- [Events](/docs/interactivity/events) Every event and what it tells you.
```
