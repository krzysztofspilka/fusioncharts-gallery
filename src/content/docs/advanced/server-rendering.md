---
title: Server rendering
line: Charts in apps that render on a server
search: Charts with server-side rendering (SSR)
description: Use charts in Next.js, Nuxt, SvelteKit, Angular and Astro, where a server makes the page first, and get pictures for email and PDF.
---

This page shows how to use FusionCharts in a project that makes its pages on a server, such as one with Next.js or Nuxt. Use it when your build or your server stops with "document is not defined".

FusionCharts draws in the browser only. To place a title or an axis, the library measures letters, and a server has no page to measure on. So `import FusionCharts from "fusioncharts"` fails on a server, and also while a static site is built. The solution is the same in every framework: import FusionCharts in the browser, after the HTML has arrived.

If no browser is involved at all, as in an email, make [a picture of the chart](#a-chart-in-an-email-or-a-pdf) instead.

## Keep the chart off the server

You need a chart component that works in the browser. The guide for [your framework](/docs/frameworks) shows how to write one.

1. **Put FusionCharts and the chart into one file,** such as `Chart.jsx`.
2. **Load that file in the browser only.** The code below does it in each framework.
3. **Give its place the height of the chart,** so the page doesn't move when the chart arrives.

```tsx tab="Next.js"
"use client";
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("./Chart"), {
  ssr: false,
  loading: () => <div style={{ height: 400 }} />,
});

export default function ChartInBrowser(props) {
  return <Chart {...props} />;
}
```

```html tab="Nuxt"
<!-- The chart itself is in components/Chart.client.vue -->
<template>
  <div style="min-height: 400px">
    <Chart />
  </div>
</template>
```

```html tab="SvelteKit"
<script>
  import { onMount } from "svelte";

  let Chart = $state();
  onMount(async () => {
    Chart = (await import("./Chart.svelte")).default;
  });
</script>

<div style="min-height: 400px">
  {#if Chart}<Chart />{/if}
</div>
```

```html tab="Angular"
<div style="min-height: 400px">
  @defer {
    <app-chart />
  } @placeholder {
    <div style="height: 400px"></div>
  }
</div>
```

```html tab="Astro"
---
import Chart from "../components/Chart.jsx";
---
<div style="min-height: 400px">
  <Chart client:only="react" />
</div>
```

The page now builds without an error. In the browser you see an empty place first, and then the chart in it. If the error stays, check the detail for your framework:

| Framework | Remember |
| --- | --- |
| Next.js | `ssr: false` works only in a file that starts with `"use client"`. See the [Next.js docs](https://nextjs.org/docs/app/guides/lazy-loading#skipping-ssr) |
| Nuxt | The name of the file has to end in `.client.vue` |
| SvelteKit | `onMount` never runs on the server. A plain `import` at the top of the file does |
| Angular | On the server, a `@defer` block shows its [placeholder](https://angular.dev/guide/templates/defer), unless you change that |
| Astro | `client:load` still runs the component on the server. Use [`client:only`](https://docs.astro.build/en/reference/directives-reference/#clientonly) |

## Without a framework helper

In a framework that isn't listed above, import FusionCharts inside code that runs only in the browser, not at the top of the file. In React, an effect runs only in the browser:

```js
useEffect(() => {
  let chart;
  let gone = false;
  import("./draw-chart.js").then(({ drawChart }) => {
    if (!gone) chart = drawChart(box.current, dataSource);
  });
  return () => {
    gone = true;
    chart?.dispose();
  };
}, []);
```

The variable `gone` stops the drawing when a reader leaves the page before the library has arrived.

In plain JavaScript, ask whether there is a page before you import:

```js
if (typeof document !== "undefined") {
  const { drawChart } = await import("./draw-chart.js");
  drawChart("chart", dataSource);
}
```

`draw-chart.js` is a file of your own that imports FusionCharts and draws. [Bundle size](/docs/advanced/bundle-size#load-it-after-the-page) has one to copy.

## Get the data on the server

Only the drawing has to happen in the browser. Load the numbers on the server and pass them to the chart component, so that the chart doesn't wait for a second request. The password of your database also stays on the server.

```tsx title="app/page.tsx"
import ChartInBrowser from "./ChartInBrowser";

export default async function Page() {
  const rows = await getRows();
  return <ChartInBrowser rows={rows} />;
}
```

The server sends the props as JSON, which sets two limits:

- **No functions.** Keep the events of a chart, such as `dataPlotClick`, in the chart component.
- **No finished FusionStock table.** Send the rows and the schema, and create the table in the browser.

## Leave room for the chart

Give the element around the chart a height, as every example above does. Without it, the text below jumps down when the chart arrives. Google counts such jumps as [layout shift](https://web.dev/articles/cls), one of its measures for a good page.

You can fill the place with a picture of the chart. Put the picture into the chart's own element, and FusionCharts replaces it when it draws:

```html
<div id="chart" style="height: 360px">
  <img src="/tigers.png" width="600" height="360" alt="Nepal's wild tigers grew from 121 in 2009 to 429 in 2026" />
</div>
```

Readers see the picture while the scripts load, and also when scripts are blocked.

## For search engines and readers without scripts

A page from the server holds no chart until its scripts run. Put the main message in the text, or add the numbers as a [table](/docs/accessibility/text-and-tables). Both help people who use a [screen reader](/docs/accessibility/screen-readers) too.

## A chart in an email or a PDF

Emails and documents can't run scripts, so they need a picture of the chart. Nobody can hover over a picture. Print the values on it with `showValues: 1`, and turn off the menu and the animation.

This chart has those settings. Press the button to see its picture as SVG text:

```js example title="A chart made to be a picture" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nepal's wild tigers, by national survey",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
      showValues: 1,
      showToolTip: 0,
      exportEnabled: 0,
      animation: 0,
    },
    data: [
      { label: "2009", value: 121 },
      { label: "2013", value: 198 },
      { label: "2018", value: 235 },
      { label: "2022", value: 355 },
      { label: "2026", value: 429 },
    ],
  },
  actions: {
    "Get the picture as text": (chart) => {
      const svg = chart.getSVGString();
      console.log(`${Math.round(svg.length / 1000)} kB of SVG`);
      console.log(svg.slice(0, 120));
    },
  },
}
```

On a server, [FusionExport](/docs/fusionexport/overview) turns the same options into a file. It is a server of its own that you call from your code, for example every Monday at six.

| You need | Ask FusionExport for |
| --- | --- |
| A picture in an email | `png`, 600 pixels wide |
| A report to print | `pdf` |
| A picture that stays sharp at any size | `svg` |

[Email a report on a schedule](/docs/fusionexport/languages#email-a-report-on-a-schedule) is a whole program.

### Take the picture with Playwright

If your project already has [Playwright](https://playwright.dev) for its tests, a short script can make the picture. It opens a browser without a window, draws the chart and saves it. Use it for a few pictures, such as placeholders you make while the site is built:

```js title="picture.mjs"
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";

const file = createRequire(import.meta.url).resolve;
const options = {
  type: "column2d",
  width: 600,
  height: 360,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Nepal's wild tigers", showValues: 1, animation: 0 },
    data: [
      { label: "2022", value: 355 },
      { label: "2026", value: 429 },
    ],
  },
};

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.setContent('<div id="chart" style="width: 600px"></div>');
await page.addScriptTag({ path: file("fusioncharts") });
await page.addScriptTag({ path: file("fusioncharts/fusioncharts.charts") });
await page.addScriptTag({ path: file("fusioncharts/themes/fusioncharts.theme.nova-light") });
await page.evaluate(
  (options) =>
    new Promise((done) => {
      const chart = new FusionCharts({ ...options, renderAt: "chart" });
      chart.addEventListener("renderComplete", () => done());
      chart.render();
    }),
  options,
);
await page.locator("#chart").screenshot({ path: "tigers.png" });
await browser.close();
```

Run it with `node picture.mjs`, and `tigers.png` appears in the folder. `deviceScaleFactor: 2` makes the picture 1,200 pixels wide, so it stays sharp on phones when you show it at 600. The script waits for `renderComplete`, because a picture taken earlier could be empty.

## Common problems

| What you see | What it means |
| --- | --- |
| "document is not defined" | A file that runs on the server imports `fusioncharts` |
| "window is not defined" | The same, for `fusioncharts/core`, its parts, or `fusiongrid` |
| "self is not defined" | Code on the server calls a pack such as `fusioncharts.charts` |
| `ERR_UNSUPPORTED_DIR_IMPORT` | Node.js tried to load `fusioncharts/core` without a bundler |
| Hydration mismatch | The server drew an element that the browser draws differently |
| "Chart type not supported." | The library arrived, but the [module](/docs/advanced/modules) for this type is missing |

For the first four, find the import of FusionCharts that is still at the top of a shared file. The usual places are a layout, or an `index.js` that exports everything. Map shapes and `react-fusioncharts` can be imported on a server without an error. Some themes in `fusioncharts/themes/es/` can't, such as `fusion` and `candy`, and they give "document is not defined". Import your theme in the same file as `fusioncharts/core`, so that it runs only in the browser.

## Related

```tiles
- [Next.js](/docs/frameworks/nextjs) A complete page, from data to chart.
- [Nuxt](/docs/frameworks/nuxt) The same in Vue.
- [FusionExport](/docs/fusionexport/overview) Charts as files, made on a server.
- [Bundle size](/docs/advanced/bundle-size) Keep the library out of the first load.
```
