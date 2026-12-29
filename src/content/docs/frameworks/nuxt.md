---
title: Nuxt
line: FusionCharts in a Nuxt app
search: Nuxt charts from your own server route
description: Add FusionCharts to a Nuxt app with one client-only component, and draw charts with data from your own server route.
---

In a Nuxt app, the server fetches the data and the browser draws the chart. One component file makes that work. Nuxt runs a file whose name ends in `.client.vue` only in the browser, and finds it by its name. Every page can then use a `<Chart>` component of your own.

The component inside is the one for Vue. This guide covers what differs in Nuxt, and the [Vue guide](/docs/frameworks/vue) covers the rest, such as the list of props. If your Vue app has no server rendering, you need only the Vue guide.

In this example, the buttons change the `type` prop:

```js example title="Solar electricity in Japan" height=360 try="Chart = type: column2d|line|area2d"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity in Japan",
      numberSuffix: " TWh",
      showValues: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "2014", value: 23.5 },
      { label: "2015", value: 34.5 },
      { label: "2016", value: 43.3 },
      { label: "2017", value: 53.5 },
      { label: "2018", value: 61.2 },
      { label: "2019", value: 67.4 },
      { label: "2020", value: 75.7 },
      { label: "2021", value: 84.2 },
      { label: "2022", value: 91.1 },
      { label: "2023", value: 96.4 },
      { label: "2024", value: 96.8 },
    ],
  },
}
```

## Before you start

- Install Node.js.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](#set-your-license-key).

## Draw your first chart

### 1. Make an app

Skip this step if you have a Nuxt app. Run `npm create nuxt@latest my-app` and open the new folder.

### 2. Install the packages

`fusioncharts` holds the charts, and `vue-fusioncharts` holds the Vue component.

```bash tab="npm"
npm install fusioncharts vue-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts vue-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts vue-fusioncharts
```

### 3. Connect the component to FusionCharts

Hand the library to `createComponent`, followed by each part your app uses. This file adds the common charts and one theme:

```vue title="app/components/Chart.client.vue"
<script>
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import createComponent from "vue-fusioncharts/component";

const FusionChart = createComponent(FusionCharts, Charts, NovaLightTheme);

export default { components: { FusionChart } };
</script>

<template>
  <FusionChart width="100%" height="400" data-format="json" />
</template>
```

- What you write on `<Chart>` goes through to the chart, and wins over the size set here.
- Keep the outer component, and don't export the result of `createComponent` itself. Nuxt holds back what a `.client.vue` file exports until the browser is ready. The chart needs its place on the page before that.

Only pages with a chart load FusionCharts.

### 4. Get the rows from your server

Put the query in a server route. Its keys and passwords then stay on the server:

```js title="server/api/solar.get.js"
export default defineEventHandler(() => {
  // Ask your database here.
  return [
    { country: "China", twh: 839 },
    { country: "United States", twh: 303.8 },
    { country: "Japan", twh: 96.8 },
  ];
});
```

The file's name sets the address. This route answers at `/api/solar`.

### 5. Draw the chart

```vue title="app/pages/index.vue"
<script setup>
const { data: rows } = await useFetch("/api/solar");
const picked = ref("");

const dataSource = computed(() => ({
  chart: { theme: "nova-light", numberSuffix: " TWh" },
  data: rows.value.map(({ country, twh }) => ({ label: country, value: twh })),
}));

const events = {
  dataPlotClick: (event, args) => (picked.value = args.categoryLabel),
};
</script>

<template>
  <h1>Solar electricity by country</h1>
  <div style="min-height: 400px">
    <Chart type="column2d" :data-source="dataSource" :events="events" />
  </div>
  <p v-if="picked">You picked {{ picked }}.</p>
</template>
```

- `useFetch` gets the rows while the server makes the page, so they arrive with it.
- The `computed` turns the rows into the data source of the chart. When `rows` changes, the chart moves to the new values.
- `min-height` keeps the chart's place until its code has loaded.

A new Nuxt app shows a welcome page from `app/app.vue`. Replace `<NuxtWelcome />` in that file with `<NuxtPage />`, so that Nuxt shows your page.

### 6. Run the app

Run `npm run dev` and open the address it prints. You should see the heading first, and then a chart with three columns. If you don't, look at the [common problems](#common-problems).

## Change the data

Read a value from the address, such as a year, and pass it to `useFetch` as a `computed`. A click on a link then fetches the new rows, and the chart moves to them:

```vue title="app/pages/sales.vue"
<script setup>
const route = useRoute();
const year = computed(() => route.query.year ?? "2025");
const { data: rows } = await useFetch("/api/sales", { query: { year } });

const dataSource = computed(() => ({
  chart: { theme: "nova-light", caption: `Sales in ${year.value}` },
  data: rows.value.map(({ month, amount }) => ({ label: month, value: amount })),
}));
</script>

<template>
  <NuxtLink to="?year=2024">2024</NuxtLink>
  <NuxtLink to="?year=2025">2025</NuxtLink>
  <Chart type="column2d" :data-source="dataSource" />
</template>
```

In the route, `getQuery(event).year` gives you the same year.

To fetch the same address again, call the `refresh` function that `useFetch` returns, for example from a timer. For changes every second, see [live data](/docs/interactivity/live-data).

## Follow the site's dark mode

If your site uses the `@nuxtjs/color-mode` module, add the dark theme in `Chart.client.vue`:

```js
import NovaDarkTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-dark";

const FusionChart = createComponent(FusionCharts, Charts, NovaLightTheme, NovaDarkTheme);
```

Then pick the chart's theme on the page:

```js
const colorMode = useColorMode();

const dataSource = computed(() => ({
  chart: { theme: colorMode.value === "dark" ? "nova-dark" : "nova-light" },
  data: rows.value.map(({ country, twh }) => ({ label: country, value: twh })),
}));
```

## Handle events

Pass an object of functions in `:events`, as the page in [step 5](#5-draw-the-chart) does. Each function gets the event and an object with the details. [Events](/docs/interactivity/events) lists every name.

## Reach the chart object

Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. A `ref` on `<Chart>` gives you your own outer component, so take the object from an event:

```vue
<script setup>
let chart;
const events = {
  renderComplete: (event) => (chart = event.sender),
};
</script>

<template>
  <button @click="chart?.exportChart({ exportFormat: 'png' })">Save as PNG</button>
  <Chart type="column2d" :data-source="dataSource" :events="events" />
</template>
```

`exportChart` works only with `exportEnabled: 1` in the chart's settings. [Methods](/docs/interactivity/methods) shows what else the object can do.

## Draw a time series

A FusionStock chart reads its rows from a data table, and a server can't pass that table to the browser. Pass the rows, and make the table in a second `.client.vue` file:

```vue title="app/components/Daylight.client.vue"
<script>
import FusionCharts from "fusioncharts/core";
import TimeSeries from "fusioncharts/timeseries";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import createComponent from "vue-fusioncharts/component";

const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

export default {
  components: { FusionChart: createComponent(FusionCharts, TimeSeries, NovaLightTheme) },
  props: { rows: { type: Array, required: true } },
  computed: {
    dataSource() {
      return {
        data: new FusionCharts.DataStore().createDataTable(this.rows, schema),
        chart: { theme: "nova-light" },
        caption: { text: "Daylight in Tromsø" },
        yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
      };
    },
  },
};
</script>

<template>
  <FusionChart type="timeseries" width="100%" height="440" data-format="json" :data-source="dataSource" />
</template>
```

Then write `<Daylight :rows="rows" />` on a page. Each row is an array, such as `["2026-03-20", 12.3]`, with the oldest row first. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Register the plugin for the whole app

You can also use the plugin from the Vue guide. It runs on every page, so pages without a chart load FusionCharts too. Put the plugin in a file that ends in `.client.js`:

```js title="app/plugins/fusioncharts.client.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import VueFusionCharts from "vue-fusioncharts";

export default defineNuxtPlugin(({ vueApp }) => {
  vueApp.use(VueFusionCharts, FusionCharts, Charts, NovaLightTheme);
});
```

Then wrap each chart in `<ClientOnly>`:

```vue
<ClientOnly>
  <fusioncharts type="column2d" width="100%" height="400" :data-source="dataSource" />
  <template #fallback>
    <div style="height: 400px" />
  </template>
</ClientOnly>
```

## Set your license key

Set the key once, in `Chart.client.vue`, before `createComponent`:

```js
FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY", // or import.meta.env.VITE_FUSIONCHARTS_KEY
  creditLabel: false,
});
```

Keep `VITE_` in the name of the variable, or the browser won't get it.

## A finished app to start from

A Pinia store holds the country you pick in this app, and both charts read it. Take every file from the Code tab.

```integration nuxt
```

## Common problems

| What you see | What to do |
| --- | --- |
| "window is not defined" or "document is not defined" | The file with FusionCharts runs on the server. Its name must end in `.client.vue` |
| "Unable to find the container DOM element" | You export the result of `createComponent` itself. Put it inside a component, as in [step 3](#3-connect-the-component-to-fusioncharts) |
| "Failed to resolve component: fusioncharts" | The plugin is missing, or a chart is outside `<ClientOnly>` |
| "Chart type not supported." | Pass [the part with your chart](/docs/getting-started/quick-start#which-part-has-my-chart) to `createComponent` |
| The page jumps when the chart appears | Put the chart in an element with a `min-height` |

## Related

```tiles
- [Vue](/docs/frameworks/vue) Props, events and reaching the chart object.
- [Component props](/docs/api/components) Everything the Vue component accepts.
- [Server rendering](/docs/advanced/server-rendering) Why charts wait for the browser.
```
