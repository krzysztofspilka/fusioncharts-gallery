---
title: Bundle size
line: Load only the chart types you use
search: Reduce the bundle size of your charts
description: See what each part of FusionCharts weighs, load only the chart types you use, and keep the library out of the first page load.
---

This page shows how to make the FusionCharts code on your page as small as it can be, and how to load it after the text of the page. It is for projects with a bundler, such as Vite or webpack. If you use script tags, go to [The files for script tags](#the-files-for-script-tags).

FusionCharts comes in parts: a core that every chart shares, and modules that draw the chart types. What a reader downloads depends on which parts you import, and when. Make three changes, in this order:

1. **Import from `fusioncharts/core`**, not from `fusioncharts`. `fusioncharts` is the full package, for script tags and older projects.
2. **Add only the chart types you draw.** One type of chart weighs about 460 kB, compressed. The full package with the common charts weighs 770 kB.
3. **Load it when the first chart is needed.** The text of the page then doesn't wait for the library.

This file does the first two. It imports the core, two chart types and a theme:

```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Column2D from "fusioncharts/viz/column2d";
import Line from "fusioncharts/viz/line";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Column2D);
FusionCharts.addDep(Line);
FusionCharts.addDep(NovaLightTheme);

export default FusionCharts;
```

To see the result, build your app and compare the size of the files with [the table below](#what-each-part-weighs).

The files in `fusioncharts/viz` have the name of the chart type, in lowercase. [Packages and modules](/docs/advanced/modules) lists every type with the module that draws it.

## What each part weighs

We built a page for each row with Vite and added up the files a browser downloads for the first chart. Every row includes the core and one theme. 1 kB is 1,000 bytes.

| You import | gzip | Brotli |
| --- | --- | --- |
| `fusioncharts/viz/column2d` | 463 kB | 376 kB |
| `column2d`, `line` and `pie2d` from `viz` | 511 kB | 413 kB |
| `fusioncharts/viz/angulargauge` | 454 kB | 369 kB |
| `fusioncharts/charts`, all common charts | 582 kB | 457 kB |
| `fusioncharts/widgets`, all gauges | 624 kB | 492 kB |
| `fusioncharts/powercharts` | 689 kB | 533 kB |
| `fusioncharts/charts` and `fusioncharts/widgets` | 688 kB | 532 kB |
| `fusioncharts/timeseries` | 587 kB | 470 kB |
| `fusioncharts/gantt` | 523 kB | 420 kB |
| `fusioncharts/treemap` | 458 kB | 372 kB |
| `fusioncharts/maps` with the world map | 557 kB | 435 kB |
| `fusioncharts`, the full package with the common charts | 769 kB | 595 kB |

The core with a theme makes up 385 kB of each row, so a second and a third chart type add little. Ten common types together weigh 537 kB, still less than the pack `fusioncharts/charts`. Choose the pack when you don't know which charts people will pick, as in an app where they build their own.

gzip and Brotli are the two ways a server compresses files. Without either of them the core alone is 1,252 kB. To check yours, open the Network tab of the browser's developer tools, click the file and look for the header `content-encoding`.

## Load it after the page

Put the code that draws a chart into one file, and load that file with `import()` when the chart is needed. Your bundler then keeps FusionCharts in a file of its own, and the rest of the page doesn't wait for it.

```js title="draw-chart.js"
import FusionCharts from "./fusioncharts.js";

export const drawChart = (renderAt, dataSource) =>
  new FusionCharts({ type: "column2d", renderAt, width: "100%", height: 400, dataFormat: "json", dataSource }).render();
```

```js title="main.js"
const { drawChart } = await import("./draw-chart.js");
drawChart("chart", dataSource);
```

Give the chart's element its height in CSS, so the page doesn't jump when the chart arrives. To check, open the page with the Network tab of the browser's developer tools. The library should arrive after the text is on the screen.

When a click opens the chart, start the download as soon as the pointer is over the button. A second `import()` of the same file doesn't load it again.

```js
button.addEventListener("pointerenter", () => import("./draw-chart.js"), { once: true });
button.addEventListener("click", async () => {
  const { drawChart } = await import("./draw-chart.js");
  drawChart("chart", dataSource);
});
```

::: react
In React, `lazy` does the same for a component. Give the placeholder the height of the chart.

```jsx
const Chart = lazy(() => import("./Chart"));

<Suspense fallback={<div style={{ height: 400 }} />}>
  <Chart />
</Suspense>
```
:::

::: vue
In Vue, `defineAsyncComponent` does the same for a component.

```js
const Chart = defineAsyncComponent(() => import("./Chart.vue"));
```
:::

::: angular
In Angular, `@defer` does the same for a component. Give the placeholder the height of the chart.

```html
@defer (on viewport) {
  <app-chart />
} @placeholder {
  <div style="height: 400px"></div>
}
```
:::

> [!WARNING]
> Load your own file with `import()`, not the parts of the library one by one. With `Promise.all([import("fusioncharts/core"), import("fusioncharts/charts")])` a bundler can split the library into files that run in the wrong order, and the page stops with "Cannot read properties of undefined". Inside your own file, plain `import` lines keep the order right.

An app with several pages can have several such files, for example one with columns and one with gauges. They share the core, and a reader downloads it once.

## What a bundler can and can't drop

A bundler leaves out the modules of FusionCharts that you don't import. It can't leave out part of a module.

| You write | What ends up in the bundle |
| --- | --- |
| `import Column2D from "fusioncharts/viz/column2d"` | The core and that chart |
| `import { Column2D } from "fusioncharts/charts"` | The core and the whole pack, although you named one chart |
| `import FusionCharts from "fusioncharts"` | The full package, even when `fusioncharts/core` is there as well |

The core can't be made smaller. It holds what all charts share, such as the tooltips and the export to pictures and PDF.

Your bundler also writes a few extra files, for example for very old browsers. A page downloads them only when it needs them, and most pages never do.

## The files for script tags

With script tags you load `fusioncharts.js` and a theme. `fusioncharts.js` is larger than `fusioncharts/core`, and it fetches the pack for your chart type by itself. These are the sizes of the installed files:

| File | As it is | gzip | Brotli |
| --- | --- | --- | --- |
| `fusioncharts.js` | 2,506 kB | 725 kB | 568 kB |
| `fusioncharts.charts.js` | 183 kB | 44 kB | 36 kB |
| `fusioncharts.powercharts.js` | 554 kB | 141 kB | 107 kB |
| `fusioncharts.widgets.js` | 407 kB | 106 kB | 83 kB |
| `fusioncharts.timeseries.js` | 453 kB | 122 kB | 99 kB |
| `fusioncharts.gantt.js` | 155 kB | 41 kB | 34 kB |
| `fusioncharts.treemap.js` | 55 kB | 17 kB | 15 kB |
| `fusioncharts.zoomline.js` | 31 kB | 10 kB | 9 kB |
| `fusioncharts.zoomscatter.js` | 25 kB | 8 kB | 7 kB |
| `fusioncharts.maps.js` | 72 kB | 20 kB | 18 kB |
| `maps/fusioncharts.world.js` | 153 kB | 56 kB | 29 kB |
| `fusioncharts.excelexport.js` | 106 kB | 31 kB | 28 kB |
| `fusioncharts.accessibility.js` | 27 kB | 7 kB | 6 kB |
| `themes/fusioncharts.theme.nova-light.js` | 45 kB | 12 kB | 11 kB |

The FusionCharts CDN sends its files with Brotli. [Installation](/docs/getting-started/quick-start) has the addresses. Add `defer` to the script tags, and the page shows its text while they load.

FusionGrid is a package of its own, `fusiongrid`. It weighs 232 kB with gzip and works without `fusioncharts`.

## Common problems

Build your app and look at the list of files, or open the page with the Network tab and sort by size. These are the usual reasons for a large bundle:

| What you find | What to do |
| --- | --- |
| More than 1,100 kB of FusionCharts | The core and the full package are both in it. Search your code for `from "fusioncharts"`, and use `fusioncharts/core` everywhere |
| A whole pack for one chart | Replace `fusioncharts/powercharts` with the one file from `fusioncharts/viz` |
| The library on pages without charts | A file imports the chart code with a plain `import`. Load it with `import()` |
| Files three times as large as in the table | The server doesn't compress them. Turn on gzip or Brotli |
| Chart types you never imported | A pack is in it. [Packages and modules](/docs/advanced/modules) says which types each pack holds |

Don't mix the core and the full package. Modules for `fusioncharts/core` go into `addDep`. Files whose name starts with `fusioncharts.` belong to the full package.

## Related

```tiles
- [Packages and modules](/docs/advanced/modules) Every module, and the chart types it draws.
- [Installation](/docs/getting-started/quick-start) Add FusionCharts to a project or a page.
- [Performance](/docs/advanced/performance) Make the charts themselves faster.
- [Server rendering](/docs/advanced/server-rendering) Load charts only in the browser.
```
