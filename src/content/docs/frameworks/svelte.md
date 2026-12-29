---
title: Svelte
line: FusionCharts in a Svelte or SvelteKit app
search: Svelte and SvelteKit charts, step by step
description: Add FusionCharts to a Svelte or SvelteKit app with the svelte-fusioncharts component, and keep each chart in step with your state.
---

`svelte-fusioncharts` is a Svelte component that draws every kind of FusionCharts chart. You pass it the chart's type and data as props. When your state changes, the chart on the page changes too.

Props cover what a chart shows. For everything else, such as clicks, you bind the chart object to a variable and call its methods.

The code on this page uses runes, so it needs Svelte 5. The component itself also works with Svelte 4. If your page has no Svelte, call the library yourself, as in [JavaScript](/docs/frameworks/javascript).

In this example, the buttons change the `type` prop:

```js example title="Wind and solar power in Germany, 2025" height=400 try="Chart = type: msarea|mscolumn2d|stackedcolumn2d"
{
  type: "msarea",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wind and solar power in Germany, 2025",
      yAxisName: "Terawatt hours",
      paletteColors: "#3E92F0,#C99A1E",
      drawCrossLine: 1,
    },
    categories: [
      {
        category: [
          { label: "Jan" }, { label: "Feb" }, { label: "Mar" }, { label: "Apr" }, { label: "May" }, { label: "Jun" },
          { label: "Jul" }, { label: "Aug" }, { label: "Sep" }, { label: "Oct" }, { label: "Nov" }, { label: "Dec" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Wind",
        data: [
          { value: 15.7 }, { value: 9.5 }, { value: 8.4 }, { value: 6.9 }, { value: 9.7 }, { value: 10.5 },
          { value: 7.7 }, { value: 7.2 }, { value: 12.1 }, { value: 16.6 }, { value: 12.7 }, { value: 15.9 },
        ],
      },
      {
        seriesName: "Solar",
        data: [
          { value: 1.6 }, { value: 3 }, { value: 6.9 }, { value: 9 }, { value: 10.2 }, { value: 10.5 },
          { value: 9.1 }, { value: 9.7 }, { value: 6.4 }, { value: 3.6 }, { value: 2.2 }, { value: 1.5 },
        ],
      },
    ],
  },
}
```

All three types read the same `categories` and `dataset`, so nothing else changes. Under **Code**, the Svelte tab shows the whole component.

## Before you start

- Install Node.js.
- For SvelteKit, read [Render on a server](#render-on-a-server) too. Its pages are also made on a server, and a chart can't draw there.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make an app

Skip this step if you have a Svelte app. Run `npm create vite my-charts -- --template svelte`, or `npx sv create my-charts` for SvelteKit. Then open the new folder.

### 2. Install the packages

`fusioncharts` holds the charts, and `svelte-fusioncharts` holds the component.

```bash tab="npm"
npm install fusioncharts svelte-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts svelte-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts svelte-fusioncharts
```

### 3. Set up Vite

Add the `optimizeDeps` line to the settings of Vite:

```js title="vite.config.js"
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [svelte()],
  optimizeDeps: { exclude: ["svelte-fusioncharts"], include: ["fusioncharts"] },
});
```

Vite prepares packages in advance, and it can't read `.svelte` files at that point. `exclude` leaves the component to Svelte. `include` makes Vite prepare FusionCharts itself.

### 4. Connect the component to FusionCharts

Hand the library to `fcRoot`, followed by each part your app uses. This file adds the common charts and one theme:

```js title="src/fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import SvelteFC, { fcRoot } from "svelte-fusioncharts";

fcRoot(FusionCharts, Charts, NovaLightTheme);

export default SvelteFC;
```

Import the component from this file everywhere, so that `fcRoot` runs first.

### 5. Draw the chart

```svelte title="src/App.svelte"
<script>
  import SvelteFC from "./fusioncharts.js";

  const dataSource = {
    chart: { theme: "nova-light", caption: "Wind power in Germany, 2025", numberSuffix: " TWh" },
    data: [
      { label: "Jan", value: 15.7 },
      { label: "Apr", value: 6.9 },
      { label: "Jul", value: 7.7 },
      { label: "Oct", value: 16.6 },
    ],
  };
</script>

<SvelteFC type="column2d" width="100%" height="400" {dataSource} />
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has one entry for each column.

### 6. Run the app

Run `npm run dev` and open the address it prints. You should see four columns under the title "Wind power in Germany, 2025". If you don't, look at the [common problems](#common-problems).

## Props

| Prop | What it takes |
| --- | --- |
| `type` | The kind of chart, such as `"column2d"` |
| `width`, `height` | A number of pixels, or a text such as `"100%"` |
| `dataSource` | The settings and the data |
| `dataFormat` | `"json"` unless you say otherwise. `"jsonurl"` for an address |
| `bind:chart` | Gives you the chart object |
| `id`, `className`, `inlineStyle` | For the element around the chart |

The chart follows the first three rows of the table, and reads the others once. The component has no `events` prop and no `link` prop. Set both on the [chart object](#reach-the-chart-object).

## Change the data

Build the data source with `$derived`. When a value it reads changes, the chart moves to the new values. This component draws wind or solar power, and writes the name of the column you click:

```svelte title="Power.svelte"
<script>
  import SvelteFC from "./fusioncharts.js";

  const MONTHS = ["Jan", "Apr", "Jul", "Oct"];
  const POWER = { Wind: [15.7, 6.9, 7.7, 16.6], Solar: [1.6, 9, 9.1, 3.6] };

  let source = $state("Wind");
  let picked = $state("");
  let chart = $state.raw();

  const dataSource = $derived({
    chart: { theme: "nova-light", caption: `${source} power in Germany, 2025`, numberSuffix: " TWh" },
    data: MONTHS.map((label, i) => ({ label, value: POWER[source][i] })),
  });

  $effect(() => {
    const onClick = (event, args) => (picked = args.categoryLabel);
    chart?.addEventListener("dataPlotClick", onClick);
    return () => chart?.removeEventListener("dataPlotClick", onClick);
  });
</script>

{#each Object.keys(POWER) as name}
  <button onclick={() => (source = name)}>{name}</button>
{/each}
<SvelteFC bind:chart type="column2d" width="100%" height="400" {dataSource} />
<p>{picked}</p>
```

- The buttons change `source`, which builds `dataSource` again.
- The `$effect` waits for the chart object, and adds a click listener to it.
- `chart` is a `$state.raw`, because Svelte has to know when the object arrives, and not what is in it.

Changes inside `$state` reach the chart too, such as `rows.push(...)` or `rows[0].value = 12`.

## Change the type or the theme

Types and themes are values, as your data is. Keep them in state, and use the state where the chart reads it:

```svelte
<script>
  let dark = $state(false);
  let type = $state("column2d");

  const dataSource = $derived({
    chart: { theme: dark ? "nova-dark" : "nova-light", caption: "Wind power" },
    data: rows,
  });
</script>

<button onclick={() => (dark = !dark)}>Switch the theme</button>
<button onclick={() => (type = type === "column2d" ? "bar2d" : "column2d")}>Switch the type</button>
<SvelteFC {type} width="100%" height="400" {dataSource} />
```

- **A theme** has to be in `fcRoot` before you name it. This example also needs `nova-dark` there.
- **A type** can change freely when both types read the same shape of data. If the shape differs, change both in the same function.

## Load data from your server

Draw the chart in an `{#await}` block, once the rows are there:

```svelte title="Visitors.svelte"
<script>
  import SvelteFC from "./fusioncharts.js";

  let { year } = $props();

  const load = async (year) => {
    const response = await fetch(`/api/visitors?year=${year}`);
    const rows = await response.json();
    return {
      chart: { theme: "nova-light", caption: `Visitors in ${year}` },
      data: rows.map(({ month, count }) => ({ label: month, value: count })),
    };
  };
</script>

{#await load(year)}
  <div style="height: 400px">Loading</div>
{:then dataSource}
  <SvelteFC type="column2d" width="100%" height="400" {dataSource} />
{:catch}
  <p>The numbers didn't arrive. Try again later.</p>
{/await}
```

The placeholder has the height of the chart, so the page doesn't jump when the chart takes its place. When `year` changes, the block starts again.

If your server returns a finished data source, set `dataFormat="jsonurl"` and pass its address. Keep that prop the same. When it gets a new address, the chart shows "Invalid data." instead of loading it. To load another address, call `chart.setJSONUrl(address)`.

## Handle events

Bind the chart object, and add a listener to it in an `$effect`. The function you return removes the listener again:

```js
$effect(() => {
  const onOver = (event, args) => (hovered = `${args.categoryLabel}: ${args.displayValue}`);
  const onOut = () => (hovered = "");
  chart?.addEventListener("dataPlotRollOver", onOver);
  chart?.addEventListener("dataPlotRollOut", onOut);
  return () => {
    chart?.removeEventListener("dataPlotRollOver", onOver);
    chart?.removeEventListener("dataPlotRollOut", onOut);
  };
});
```

`args` tells you what the reader touched. For a column, `categoryLabel` is its name and `displayValue` its value as text. `event.sender` is the chart itself. [Events](/docs/interactivity/events) lists every name.

The effect also runs when a value it reads changes. To listen only at some times, start the effect with a condition, such as `if (!watching) return;`.

> [!WARNING]
> Don't use `on:dataplotClick`, which you may find in older code. It hears the clicks of every chart on the page. Use `addEventListener` on the chart.

## Reach the chart object

Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. `bind:chart` puts the object in your variable:

```svelte
<button onclick={() => chart.exportChart({ exportFormat: "png" })}>Save as PNG</button>
<SvelteFC bind:chart type="column2d" width="100%" height="400" {dataSource} />
```

`exportChart` works only with `exportEnabled: 1` in the chart's settings.

Set up a [drill-down](/docs/interactivity/drill-down) on the chart object too, because the component has no prop for it:

```js
$effect(() => {
  chart?.configureLink({ type: "bar2d", overlayButton: { message: "Back" } });
});
```

Svelte removes the chart together with the component. The variable still holds the old object after that, so don't call it any more.

## Draw other kinds of charts

`Charts` holds the common charts, such as columns and pies. Other charts live in parts of their own. Import the part and add it to `fcRoot`:

```js title="src/fusioncharts.js"
import TimeSeries from "fusioncharts/timeseries";
import Widgets from "fusioncharts/widgets";

fcRoot(FusionCharts, Charts, TimeSeries, Widgets, NovaLightTheme);
```

Each kind of chart reads its own shape of data. A gauge, for example, takes a range and a needle:

```svelte
<SvelteFC
  type="angulargauge"
  width="100%"
  height="260"
  dataSource={{
    chart: { theme: "nova-light", caption: "Load", lowerLimit: 0, upperLimit: 100 },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 70, code: "#1FBD87" },
        { minValue: 70, maxValue: 100, code: "#F0507A" },
      ],
    },
    dials: { dial: [{ value: load }] },
  }}
/>
```

When `load` changes, the needle moves. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart), and [data format](/docs/data/format) for the shape of data it reads. A map needs two more parts in `fcRoot`, which [your first map](/docs/fusionmaps/overview) names.

## Draw a time series

A FusionStock chart reads its rows from a data table, which you make from your rows and a schema:

```svelte title="Daylight.svelte"
<script>
  import FusionCharts from "fusioncharts/core";
  import SvelteFC from "./fusioncharts.js";

  let { rows } = $props();

  const schema = [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Daylight", type: "number" },
  ];

  const dataSource = $derived({
    data: new FusionCharts.DataStore().createDataTable(rows, schema),
    chart: { theme: "nova-light" },
    caption: { text: "Daylight in Tromsø" },
    yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
  });
</script>

{#key rows}
  <SvelteFC type="timeseries" width="100%" height="440" {dataSource} />
{/key}
```

Each row is an array, such as `["2026-03-20", 12.3]`, with the oldest row first.

Keep the `{#key rows}` block. The component compares text and numbers, and can't see that one data table differs from another. The block makes a new chart when `rows` is a new list. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Render on a server

A chart needs a browser. In SvelteKit, turn server rendering off for the pages with charts:

```js title="src/routes/sales/+page.js"
export const ssr = false;
```

Put the same line in a `+layout.js` to cover a whole section of your site.

To keep the rest of the page in the HTML, load only the chart in the browser. `onMount` never runs on the server, so an import inside it doesn't run there either:

```svelte title="src/routes/sales/+page.svelte"
<script>
  import { onMount } from "svelte";

  let Chart = $state.raw();

  onMount(async () => {
    Chart = (await import("$lib/PowerChart.svelte")).default;
  });
</script>

<h1>Power</h1>
{#if Chart}
  <Chart />
{:else}
  <div style="height: 400px"></div>
{/if}
```

`PowerChart.svelte` is your own component with the chart in it. Don't import it anywhere in the usual way. The [SvelteKit example](/docs/integrations/sveltekit) shows another way, which draws the chart from an attachment without the component.

## A finished app to start from

Two buttons in this app switch the chart between totals and shares. Take every file from the Code tab.

```integration svelte
```

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported." | Add the part with your chart to `fcRoot`. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) |
| "window is not defined" or "document is not defined" | The page rendered on the server. See [Render on a server](#render-on-a-server) |
| "Invalid FusionCharts constructor" in the console | `fcRoot` hasn't run. Import the component from the file in [step 4](#4-connect-the-component-to-fusioncharts), not from the package |
| An `events` or `link` prop does nothing | The component has neither. Use the chart object |
| New rows don't show in a time series | Put the component in a `{#key rows}` block |
| A chart without height | `height="100%"` needs a parent with a height. A number always works |
| The chart disappears when `type` and `height` change at the same moment | Put the component in a `{#key type}` block, so that a new type makes a new chart |

## Related

```tiles
- [Update data](/docs/data/update) What happens when the data changes.
- [Events](/docs/interactivity/events) Every event and what it tells you.
- [Drill down](/docs/interactivity/drill-down) Open a second chart from a click.
```
