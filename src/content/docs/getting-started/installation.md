---
title: Install FusionCharts
description: Add FusionCharts to your project with npm or with script tags, and load only the parts your charts need.
---

This page shows how to add FusionCharts to a web project and how to load the files a chart needs. It is for developers who set up a project. To see a chart first and read about files later, start with the [quick start](/docs/getting-started/quick-start).

FusionCharts is a set of JavaScript files. A chart needs three of them:

- **The core**, which every chart uses.
- **The part with its chart type.** A part is a file with a group of chart types. Some pages call it a pack.
- **A theme**, which sets the look.

You need no account and no license key to install FusionCharts. Charts carry a small trial mark until you [add a key](/docs/getting-started/license).

## Choose a way to install

All three ways install the same library.

| Your project | Use | Why |
| --- | --- | --- |
| Has a `package.json`, or was made with a tool such as Vite or Next.js | [npm](#with-npm) | Your bundler takes only the parts you import, and the lock file records the version |
| Is an HTML page, or pages made on a server, for example by PHP | [The CDN](#from-the-cdn) | Two script tags, with no tools to set up |
| Runs on a closed network, or may load files only from its own address | [Your own server](#from-your-own-server) | Works without an internet connection |

## With npm

You need Node.js and a bundler, which is a tool that turns modules into files for the browser. Every common framework brings one. Without a framework, `npm create vite@latest` makes a small project with Vite.

### 1. Install the package

::: javascript
```bash tab="npm"
npm install fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts
```
:::

::: react
The second package is the React component.

```bash tab="npm"
npm install fusioncharts react-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts react-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts react-fusioncharts
```
:::

::: angular
The second package is the Angular component.

```bash tab="npm"
npm install fusioncharts angular-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts angular-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts angular-fusioncharts
```
:::

::: vue
The second package is the Vue component.

```bash tab="npm"
npm install fusioncharts vue-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts vue-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts vue-fusioncharts
```
:::

::: svelte
The second package is the Svelte component.

```bash tab="npm"
npm install fusioncharts svelte-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts svelte-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts svelte-fusioncharts
```
:::

### 2. Load the parts you need

Load the files your charts need once, in one file of your project that every chart shares.

::: javascript
```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

export default FusionCharts;
```
:::

::: react
```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import ReactFusionCharts from "react-fusioncharts";

const ReactFC = ReactFusionCharts.default || ReactFusionCharts;
ReactFC.fcRoot(FusionCharts, Charts, NovaLightTheme);

export default ReactFC;
```
:::

::: angular
```ts title="fusioncharts.ts"
import { FusionChartsModule } from "angular-fusioncharts";
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionChartsModule.fcRoot(FusionCharts, Charts, NovaLightTheme);
```
:::

::: vue
```js title="main.js"
import { createApp } from "vue";
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import VueFusionCharts from "vue-fusioncharts";
import App from "./App.vue";

createApp(App).use(VueFusionCharts, FusionCharts, Charts, NovaLightTheme).mount("#app");
```
:::

::: svelte
```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import SvelteFC, { fcRoot } from "svelte-fusioncharts";

fcRoot(FusionCharts, Charts, NovaLightTheme);

export default SvelteFC;
```
:::

An import only brings a file in. The core doesn't know about a part until you register it, as the last lines of the code do. If you leave that out, the chart says "Chart type not supported."

### 3. Draw a chart to see that it works

Put this chart on a page. It is a whole program for the framework you picked, with the loading included.

```js program title="Two peaks"
{
  type: "column2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "The highest peak on two continents", numberSuffix: " m" },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
    ],
  },
}
```

You should see two columns with a small trial mark in the corner. If you don't, look at [common problems](#common-problems).

For the next chart you write another object. You load another part only if its type [lives in one](#which-part-has-my-chart).

### In a project that uses require

Older projects load modules with `require()`. They use the full package, whose files start with `fusioncharts.`, and call each part as a function with the library:

```js
const FusionCharts = require("fusioncharts");
const Charts = require("fusioncharts/fusioncharts.charts");
const NovaLightTheme = require("fusioncharts/themes/fusioncharts.theme.nova-light");

Charts(FusionCharts);
NovaLightTheme(FusionCharts);
```

> [!WARNING]
> Use one form in the whole project. The parts for `fusioncharts/core` go into `addDep`, and the parts of the full package are called as functions. A chart that gets the wrong kind of part doesn't draw.

## From the CDN

The CDN is a public server of ours that hands out the FusionCharts files. An HTML page needs two script tags from it: the core and a theme.

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <div id="chart"></div>
    <script>
      new FusionCharts({
        type: "column2d",
        renderAt: "chart",
        width: "100%",
        height: 400,
        dataFormat: "json",
        dataSource: {
          chart: { theme: "nova-light", caption: "The highest peak on two continents", numberSuffix: " m" },
          data: [
            { label: "Asia", value: 8849 },
            { label: "South America", value: 6961 },
          ],
        },
      }).render();
    </script>
  </body>
</html>
```

Save the code as `index.html` and open it in a browser. You should see two columns.

You don't have to load the part with your chart. The core fetches it by itself, from the same folder, the first time a chart needs it. To save that extra request, load the part yourself, right after the core. Its file name is `fusioncharts.` and the name from [the table of parts](#which-part-has-my-chart), such as `fusioncharts.widgets.js`.

The script that draws the chart comes after the element it draws in. If your scripts are in the `<head>`, wait for the page first:

```js
document.addEventListener("DOMContentLoaded", () => {
  chart.render();
});
```

### Stay on one version

`latest` in the address always gives you the newest release, so your charts can change when we release a new version. On a site your customers use, put a version number in its place. Write the whole number, with all three parts, and use the same one in every script tag.

With npm, commit the lock file of your project, such as `package-lock.json`. Every build then gets the version you tested.

## From your own server

Copy the files from the `fusioncharts` npm package to your server, and point the script tags at them. Keep the folders as they are, because the core looks for the other parts next to itself:

```text
fusioncharts/
  fusioncharts.js
  fusioncharts.charts.js
  fusioncharts.widgets.js
  themes/
    fusioncharts.theme.nova-light.js
  maps/
    fusioncharts.world.js
```

Then write the same page as for the CDN, with your own addresses:

```html
<script src="/fusioncharts/fusioncharts.js"></script>
<script src="/fusioncharts/themes/fusioncharts.theme.nova-light.js"></script>
```

Charts loaded this way work without an internet connection. FusionCharts checks the license key in the browser, so that needs no connection either.

## Which part has my chart

Most charts are in `charts`. Import another part when you use one of its types. The code under every example in these docs already imports the right parts.

| Import from | Name it | Has |
| --- | --- | --- |
| `fusioncharts/charts` | `Charts` | Column, bar, line, area, pie and most others |
| `fusioncharts/powercharts` | `PowerCharts` | Heat map, radar, sankey, sunburst, waterfall, candlestick and draggable charts |
| `fusioncharts/widgets` | `Widgets` | Gauges, funnels, sparklines and real-time charts |
| `fusioncharts/timeseries` | `TimeSeries` | FusionStock |
| `fusioncharts/maps` | `Maps` | Maps, together with one file for each map |
| `fusioncharts/gantt` | `Gantt` | Gantt |
| `fusioncharts/treemap` | `TreeMap` | Treemap |
| `fusioncharts/zoomline` | `ZoomLine` | Zoom line |
| `fusioncharts/zoomscatter` | `ZoomScatter` | Zoom scatter |
| `fusioncharts/overlappedcolumn2d` | `OverlappedColumn2D` | Overlapped columns |
| `fusioncharts/overlappedbar2d` | `OverlappedBar2D` | Overlapped bars |
| `fusioncharts/msstackedcolumn2dsplinedy` | `MSStackedColumn2DSplineDy` | Stacked columns with a curved line on a second axis |

A page with columns and a gauge loads two parts, and registers each one:

```js
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import Widgets from "fusioncharts/widgets";

FusionCharts.addDep(Charts);
FusionCharts.addDep(Widgets);
```

To make your files smaller, import one chart type instead of a whole part. Each type has a file of its own in `fusioncharts/viz`, such as `fusioncharts/viz/column2d`. [Bundle size](/docs/advanced/bundle-size) says what that saves.

### Maps

A map needs `fusioncharts/maps` and a file for the map itself. The world and the USA come with FusionCharts, for example at `fusioncharts/maps/es/fusioncharts.world`. Every other map is in the `fusionmaps` package. See [your first map](/docs/fusionmaps/overview).

## Load a theme

A theme sets the look of every chart. It takes three steps:

1. Import the theme's file, or load it with a script tag.
2. Register it with `addDep`, as in the [code above](#2-load-the-parts-you-need). With script tags you skip this step.
3. Name the theme in the chart, with `theme: "nova-light"`.

Without the third step, a chart has the plain look the library starts with. [Themes](/docs/themes/overview) shows every theme, and how to follow the reader's light or dark mode.

## Use TypeScript

FusionCharts has its own types for the core. For the files inside the package, a strict project needs one more line:

```ts title="fusioncharts.d.ts"
declare module "fusioncharts/*";
```

[TypeScript](/docs/advanced/typescript) shows how to get types for the parts too.

## Move to a newer version

With npm, install the package again:

```bash
npm install fusioncharts@latest
```

With script tags, change the version in all the addresses at once, or replace all the files on your server. Don't mix files from two versions on one page.

Then compare your charts with the ones before. [Upgrade](/docs/changelog/upgrade) lists what to look at, and the [changelog](/docs/changelog/version-4) says what is new.

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported." | Load the part with your chart, or look for a typing error in `type` |
| "Loading chart" that never ends | You import the full package, and its part is missing. Call the part as a function, or use `fusioncharts/core` with `addDep` |
| A plain chart without your theme | The theme is missing one of its [three steps](#load-a-theme) |
| "Unable to find the container DOM element" in the console | Run the script after the element, or wait for the page with `DOMContentLoaded` |
| "FusionCharts is not defined" | The script tag has a wrong path, or something blocks the file. The Network tab of your browser shows which |
| "document is not defined" | The code ran on a server. See [server rendering](/docs/advanced/server-rendering) |

[Troubleshooting](/docs/help/troubleshooting) covers what can go wrong once the chart is there.

## Related

```tiles
- [Quick start](/docs/getting-started/quick-start) Your first chart, start to finish.
- [License](/docs/getting-started/license) Add your key and remove the trial mark.
- [Bundle size](/docs/advanced/bundle-size) Load charts only on the pages that show them.
- [Content security policy](/docs/security/content-security-policy) What your policy needs to allow.
```
