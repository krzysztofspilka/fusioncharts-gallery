---
title: Load data from a URL
line: Fetch your numbers from an API or a file
search: Load chart data from an API or a file
description: Fetch your numbers from an API or a file, and tell readers when they are loading or when a request fails.
---

This page shows how to draw a chart from numbers that come over the network, from an API or a file. Use it when the numbers change after you publish the page. It covers the time while readers wait and the request that fails, as well as the chart.

There are two ways:

- **You fetch the data** and give the chart a finished `dataSource`. Choose this in most cases, because APIs return rows and not charts.
- **The chart fetches the data** from an address you give it. Choose this when a server or a nightly job writes files made for the chart.

| | You fetch the data | The chart fetches it |
| --- | --- | --- |
| The server returns | Rows in any shape | A finished `dataSource`, with the settings in it |
| Request headers, such as a login token | Yes | No |
| The message while it loads | Your own HTML | A text inside the chart |
| Several charts from one request | Yes | One request for each chart |

The button under this chart fetches [a small JSON file](/docs/data/uk-power.json) from this site and draws another year from it.

```js example title="Four sources of UK electricity" height=400
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "UK electricity from four sources in 2010",
      yAxisName: "Terawatt hours",
      yAxisMaxValue: 200,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Coal", value: 107.6 },
      { label: "Gas", value: 175.7 },
      { label: "Nuclear", value: 62.1 },
      { label: "Wind and solar", value: 10.3 },
    ],
  },
  actions: {
    "Load 2025": async (chart) => {
      const response = await fetch("/docs/data/uk-power.json");
      const rows = await response.json();
      chart.setChartData({
        chart: { ...chart.getJSONData().chart, caption: "UK electricity from four sources in 2025" },
        data: rows.filter(([year]) => year === "2025").map(([, label, value]) => ({ label, value })),
      }, "json");
    },
  },
}
```

The function behind the button works in three steps:

1. It fetches the file and keeps the rows of one year.
2. It copies the settings the chart already has, with `...chart.getJSONData().chart`.
3. It gives the chart a new `dataSource` with `setChartData`.

## Fetch, then draw

You need an address that answers with JSON. In these examples, `/api/sales` answers with rows such as `{ "month": "Jan", "total": 12 }`. If you don't have such an address, [make one for your database](/docs/data/from-a-database).

1. **Show that something is coming.** Put a short text in the place of the chart before you send the request.
2. **Fetch the rows** and check `response.ok`. `fetch` doesn't fail by itself when the server returns an error.
3. **Turn the rows into a data source.** `map` gives you the `label` and the `value` of each entry. [Data format](/docs/data/format#turn-database-rows-into-a-chart) shows the code for several series.
4. **Draw the chart** with it.
5. **Catch errors**, and tell the reader what to do next.

::: javascript
```js title="sales.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

const box = document.getElementById("chart");
box.textContent = "Loading the sales";

try {
  const response = await fetch("/api/sales");
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  const rows = await response.json();

  box.textContent = "";
  new FusionCharts({
    type: "column2d",
    renderAt: box,
    width: "100%",
    height: 400,
    dataFormat: "json",
    dataSource: {
      chart: { theme: "nova-light", caption: "Sales by month" },
      data: rows.map((row) => ({ label: row.month, value: row.total })),
    },
  }).render();
} catch {
  box.textContent = "The sales didn't load. Try again in a minute.";
}
```
:::

::: react
```jsx title="SalesChart.jsx"
import { useEffect, useState } from "react";
import ReactFC from "./FusionChart"; // the file from the React page

export function SalesChart() {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    fetch("/api/sales", { signal: request.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then(setRows)
      .catch(() => request.signal.aborted || setFailed(true));
    return () => request.abort();
  }, []);

  if (failed) return <p>The sales didn't load. Try again in a minute.</p>;
  if (!rows) return <p>Loading the sales</p>;

  const dataSource = {
    chart: { theme: "nova-light", caption: "Sales by month" },
    data: rows.map((row) => ({ label: row.month, value: row.total })),
  };
  return <ReactFC type="column2d" width="100%" height="400" dataFormat="json" dataSource={dataSource} />;
}
```
:::

::: angular
```ts title="sales.ts"
import { Component, computed, signal } from "@angular/core";
import { FusionChartsModule } from "angular-fusioncharts";

interface Row { month: string; total: number }

@Component({
  selector: "app-sales",
  imports: [FusionChartsModule],
  template: `
    @if (failed()) {
      <p>The sales didn't load. Try again in a minute.</p>
    } @else if (dataSource(); as source) {
      <fusioncharts type="column2d" width="100%" height="400" dataFormat="json" [dataSource]="source"></fusioncharts>
    } @else {
      <p>Loading the sales</p>
    }
  `,
})
export class Sales {
  protected readonly failed = signal(false);
  private readonly rows = signal<Row[] | null>(null);

  protected readonly dataSource = computed(() => {
    const rows = this.rows();
    return rows && {
      chart: { theme: "nova-light", caption: "Sales by month" },
      data: rows.map((row) => ({ label: row.month, value: row.total })),
    };
  });

  constructor() {
    fetch("/api/sales")
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((rows: Row[]) => this.rows.set(rows))
      .catch(() => this.failed.set(true));
  }
}
```
:::

::: vue
```vue title="SalesChart.vue"
<script setup>
import { computed, onMounted, ref } from "vue";

const rows = ref(null);
const failed = ref(false);

onMounted(async () => {
  try {
    const response = await fetch("/api/sales");
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    rows.value = await response.json();
  } catch {
    failed.value = true;
  }
});

const dataSource = computed(() => ({
  chart: { theme: "nova-light", caption: "Sales by month" },
  data: rows.value.map((row) => ({ label: row.month, value: row.total })),
}));
</script>

<template>
  <p v-if="failed">The sales didn't load. Try again in a minute.</p>
  <p v-else-if="!rows">Loading the sales</p>
  <fusioncharts v-else type="column2d" width="100%" height="400" data-format="json" :data-source="dataSource" />
</template>
```
:::

::: svelte
```svelte title="SalesChart.svelte"
<script>
  import SvelteFC from "./fusioncharts.js"; // the file from the Svelte page

  async function load() {
    const response = await fetch("/api/sales");
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    const rows = await response.json();
    return {
      chart: { theme: "nova-light", caption: "Sales by month" },
      data: rows.map((row) => ({ label: row.month, value: row.total })),
    };
  }
</script>

{#await load()}
  <p>Loading the sales</p>
{:then dataSource}
  <SvelteFC type="column2d" width="100%" height="400" {dataSource} />
{:catch}
  <p>The sales didn't load. Try again in a minute.</p>
{/await}
```
:::

You should see the waiting text first, and then the chart. If you don't, see [common problems](#common-problems).

- **Make the chart only when the rows are there.** An empty chart would say "No data to display" to everyone with a slow connection.
- **Give the waiting text the height of the chart**, for example with `min-height: 400px` on its box. The page then doesn't jump when the chart arrives.

## Let readers choose what to load

When a reader picks a year or a country, put the choice into the address and fetch again. Then update the chart that is on the page:

```js
const picker = document.getElementById("year");
let latest;

picker.addEventListener("change", async () => {
  latest?.abort();
  latest = new AbortController();
  const query = new URLSearchParams({ year: picker.value });
  try {
    const response = await fetch(`/api/sales?${query}`, { signal: latest.signal });
    const rows = await response.json();
    chart.setChartData({ chart: settings, data: rows.map((row) => ({ label: row.month, value: row.total })) }, "json");
  } catch (error) {
    if (error.name !== "AbortError") chart.showChartMessage("The sales didn't load. Try again in a minute.");
  }
});
```

The `AbortController` cancels the old request when a new one starts. Someone who picks three years sends three requests, and the answers can come back in any order. Without the `AbortController`, the chart may show the year that answered last, not the year that is selected.

[Update the data](/docs/data/update) has more on changing a chart that is on the page. For numbers that change every few seconds, see [live data](/docs/interactivity/live-data).

### Let readers pick the fields

An API uses names of its own, such as `region` and `revenue`. You map one field to `label` and another to `value`, so you can let readers choose which. Edit the records in this example, or pick another field for the chart.

```source json-in-another-structure
```

### Ask an OData service

OData is a standard for asking a service for data through its address. You name the fields and the filter in the address, and the service sends back only those rows, as JSON. Pick a query to see its rows as a chart.

```source odata
```

### Read an older JSONP service

Some old services answer with a script instead of JSON, because browsers once blocked data from another domain. The script calls a function on your page and hands it the object. Load one of the sample files to see it work.

```source jsonp
```

> [!WARNING]
> A JSONP answer is code that runs on your page. Use it only with a service you trust, and use `fetch` everywhere else.

## Let the chart fetch a finished file

If the server returns a whole `dataSource`, settings included, the chart can load it by itself. Such a file looks like this:

```json title="sales.json"
{
  "chart": { "caption": "Sales by month", "theme": "nova-light" },
  "data": [
    { "label": "Jan", "value": 12 },
    { "label": "Feb", "value": 14 }
  ]
}
```

Set `dataFormat` to `"jsonurl"`, and `dataSource` to the address of the file. The framework components take the same two options.

```js
const chart = new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "jsonurl",
  dataSource: "/charts/sales.json",
  dataLoadStartMessage: "Loading the sales",
  dataLoadErrorMessage: "The sales didn't load. Try again in a minute.",
  events: {
    dataLoadError: (event, args) => console.log("The server answered", args.httpStatus),
  },
});
chart.render();
```

While the chart waits, it shows `Retrieving data. Please wait.` The two message options in this code replace that text and the text for a failed request. They go next to `type`, not inside `chart`, because the chart needs them before any data has arrived.

What the chart says after a failed request depends on the reason:

| What happened | The chart says | Change the text with |
| --- | --- | --- |
| The server answered with an error, such as 404 or 500 | "Error in loading data." | `dataLoadErrorMessage` |
| There is no connection, or the browser blocks the request | "No data to display." | `dataEmptyMessage` |
| The answer isn't JSON | "Invalid data." | `dataInvalidMessage` |

[Messages](/docs/customization/messages) shows how to style these texts.

Pick a file in this example, and the chart fetches it by itself:

```source json-by-url
```

If your server writes XML, set `dataFormat` to `"xmlurl"`. The files behind this chart hold XML:

```source xml-by-url
```

### Load the file again

Call `setChartData` with an address to load the same file again, or another one. The chart asks for a fresh copy every time, so it doesn't draw an old file from the browser's cache.

```js
chart.setChartData("/charts/sales.json", "jsonurl");
```

### Follow the request

These events tell your code how far the request has come. [Events](/docs/interactivity/events) shows how to listen to them.

| Event | It runs when |
| --- | --- |
| `dataLoadRequested` | The chart sends the request |
| `dataLoadRequestCompleted` | The answer has arrived |
| `dataLoaded` | The chart has read the data |
| `dataLoadError` | The server answered with an error. `args.httpStatus` holds the status, such as 404 |
| `dataInvalid` | The answer isn't valid JSON. `args.error` says where reading stopped |

With no connection, `dataLoadError` doesn't fire. The chart treats the missing answer as an empty list, so `dataLoaded` and then `noDataToDisplay` fire.

### What the chart sends

The chart sends a plain `GET` request with a few headers of its own, such as `X-Requested-With`. This has two effects:

- **You can't add headers.** If an API wants a token in a header, fetch the data yourself.
- **Another domain has to allow more.** Because of these headers, the browser asks the other server for permission first. That server has to allow your domain and the names of the headers. For your own `fetch` without extra headers, it only has to allow your domain.

## Thousands of dated values

For a long series with dates, use FusionStock. Its charts take plain rows and a `schema` that describes them, so you don't have to map anything. See [your first FusionStock chart](/docs/fusionstock/first-chart).

## Common problems

Open the Network tab of your browser's developer tools first. It shows the address you asked and the exact answer.

| What you see | What to do |
| --- | --- |
| "Error in loading data." | The server answered with an error, such as 404 for a wrong address. Open the address in a tab of its own |
| "Invalid data." | The server sent something that isn't JSON, often a sign-in page. Look at the answer |
| "No data to display." and an error in the console | The request got no answer. There is no connection, or the browser blocks an address on another domain |
| "No data to display." and no error | The JSON has another shape. `jsonurl` expects a finished [data source](/docs/data/format). For an API that returns rows, [fetch the data yourself](#fetch-then-draw) |
| `Retrieving data. Please wait.` and nothing else | The server hasn't answered yet, or `dataFormat` is `"jsonurl"` while `dataSource` holds an object |
| A CORS error in the console | The API is on another domain and doesn't allow yours. Allow it there, or call the API from your own server |
| A failed request on a `file://` page | Browsers don't fetch files from a page opened off your disk. Serve the folder with a local web server |
| `Ã©` in place of `é` | The file isn't saved as UTF-8. See [special characters](/docs/data/special-characters#when-characters-come-out-wrong) |

## Related

```tiles
- [Update the data](/docs/data/update) Change a chart that is already on the page.
- [Load data from a database](/docs/data/from-a-database) Write the endpoint your chart reads.
- [Live data](/docs/interactivity/live-data) New values every few seconds.
- [Messages](/docs/customization/messages) Word the chart's own messages yourself.
```
