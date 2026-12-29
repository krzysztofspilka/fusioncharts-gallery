---
title: Installation and quick start
line: Install FusionCharts and draw your first chart
search: Install it and draw your first chart
description: Install FusionCharts with npm or with script tags, and draw your first chart in plain JavaScript or in your framework.
---

On this page you add FusionCharts to a project and draw a first chart. The chart shows your rows and reacts to a click. It takes about five minutes.

The page is for developers who use FusionCharts for the first time. The six steps use npm. For a page without a bundler, go to [the version with script tags](#from-the-cdn). For a closed network, go to [your own server](#from-your-own-server).

## Before you start

- **Install Node.js.** You also need a code editor.
- **Pick your framework** in the tabs over the first step. The other steps follow it.

You need no account and no license key. Without a key, each chart carries a small trial mark until you [add one](/docs/getting-started/license).

## 1. Make a project

Skip this step if you have a project. These commands make an empty one and open its folder.

::: javascript
```bash
mkdir my-charts
cd my-charts
npm init -y
npm install --save-dev vite
```

Vite is a tool that serves your page while you work on it and packs it for the web later. Any other bundler does as well.
:::

::: react
```bash
npm create vite@latest my-charts -- --template react
cd my-charts
npm install
```
:::

::: angular
```bash
npx @angular/cli new my-charts
cd my-charts
```
:::

::: vue
```bash
npm create vue@latest my-charts
cd my-charts
npm install
```
:::

::: svelte
```bash
npm create vite@latest my-charts -- --template svelte
cd my-charts
npm install
```
:::

## 2. Install FusionCharts

::: javascript
FusionCharts is one package, with every chart type and theme inside. Your bundler takes only the parts you import.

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
You need two packages: the library and its React component.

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
You need two packages: the library and its Angular component.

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
You need two packages: the library and its Vue component.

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
You need two packages: the library and its Svelte component.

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

## 3. Draw a chart

This program draws a column chart with the highest mountain on each continent.

```js program
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on every continent",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
      { label: "Antarctica", value: 4892 },
      { label: "Oceania", value: 4884 },
    ],
  },
}
```

Put the code in place and start the project:

::: javascript
1. Save the two files, `main.js` and `index.html`, in your project's folder.
2. Run `npx vite` and open the address it prints.
:::

::: react
1. Save the file as `src/Chart.jsx`.
2. In `src/App.jsx`, import it and use it: `import Chart from "./Chart";` at the top, and `<Chart />` where you want the chart.
3. Run `npm run dev` and open the address it prints.
:::

::: angular
1. Save the component as `src/app/chart.component.ts`, and the file with the types as `src/fusioncharts.d.ts`.
2. In `src/app/app.ts`, import `ChartComponent`, add it to `imports`, and put `<app-chart />` into the template.
3. Run `npm start` and open `http://localhost:4200`.
:::

::: vue
1. Replace the code of `src/App.vue` and `src/main.js` with these two files. In a project with TypeScript, the second one is `src/main.ts`.
2. Run `npm run dev` and open the address it prints.
:::

::: svelte
1. Save the file as `src/Chart.svelte`.
2. In `src/App.svelte`, import it and use it: `import Chart from "./Chart.svelte";` in the script, and `<Chart />` where you want the chart.
3. Add the line with `optimizeDeps` to `vite.config.js`. Vite then leaves the component to Svelte.
4. Run `npm run dev` and open the address it prints.

```js title="vite.config.js"
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [svelte()],
  optimizeDeps: { exclude: ["svelte-fusioncharts"], include: ["fusioncharts"] },
});
```
:::

**You should see** seven columns that grow into place. Point at a column, and a small box shows its value. If the page stays empty, see [common problems](#common-problems).

### What the code does

The first lines load three files. Do this once for the whole project:

- **The core**, which every chart uses.
- **The part with the chart type.** A part is a file with a group of chart types. This one is called `charts`. [Which part has my chart](#which-part-has-my-chart) lists the others.
- **A theme**, which sets the look. This one is `nova-light`.

An import only brings a file in. The core doesn't know about a part until you register it, as the code does right after the imports. Without that, the chart says "Chart type not supported."

The rest describes the chart. Every chart you make has these parts:

| Part | What it does |
| --- | --- |
| `type` | Names the chart. `column2d` is a column chart |
| `dataSource.chart` | Holds the settings, such as the title |
| `dataSource.data` | Holds the numbers, one entry for each column. `label` is the text under the column, and `value` is its height |

You don't describe the axis or the width of a column. FusionCharts works both out from the numbers and the space.

## 4. Change the chart

This is the same chart, live. Open **Code**, edit the options, and go back to **Preview** to see your chart. Try another `caption`, or add an entry of your own to `data`.

```js example title="The highest peak on every continent" try="Chart = type: column2d|bar2d|column3d|line" try="Values = showValues: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on every continent",
      numberSuffix: " m",
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
      { label: "Antarctica", value: 4892 },
      { label: "Oceania", value: 4884 },
    ],
  },
}
```

The **Chart** buttons change `type`, and the data stays the same. These settings do the visible work:

| Setting | What it does here |
| --- | --- |
| `caption` | Writes the title |
| `numberSuffix` | Adds the unit to every number |
| `showValues` | Writes the value on each column |
| `paletteColors` | Gives each column the next color in the list. Without it, all columns share one color of the theme |

## 5. Use your own data

The chart reads `label` and `value`. If the fields in your rows have other names, turn the rows into that shape before you draw the chart:

```js
const rows = [
  { mountain: "Everest", continent: "Asia", height: 8849 },
  { mountain: "Aconcagua", continent: "South America", height: 6961 },
];

const data = rows.map((row) => ({ label: row.continent, value: row.height }));
```

- **Send values as plain numbers**, without units or commas. FusionCharts reads the text `"8,849"` as 8.
- **Send labels as text.** A label that is a number, such as `2026`, isn't drawn.

The rows can come from a request to your server. [Load from a URL](/docs/data/from-a-url) shows that, and [data format](/docs/data/format) has the shape for a chart with several series.

## 6. React to a click

A chart can call a function of yours when a reader clicks it. Click a bar, and the box under the chart shows what the function receives:

```js example title="Click a peak" height=340
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Click a peak",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
    ],
  },
  events: {
    dataPlotClick(event, args) {
      console.log(`${args.categoryLabel} is ${args.displayValue} high`);
    },
  },
}
```

`events` holds your functions, by the name of the event. `dataPlotClick` runs when someone clicks a column or a slice, and `args` says which one. In a real page you would open a panel or filter a table here. [Events](/docs/interactivity/events) lists what else a chart reports.

## Set up FusionCharts once

With several charts, put the lines that load and register the parts into one file. Every chart then shares it.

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

The CDN is a public server of ours that hands out the FusionCharts files. An HTML page, or a page made on a server, needs two script tags from it: the core and a theme. There are no tools to set up.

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

The scripts make `FusionCharts` a global name, so you import nothing. `renderAt` holds the `id` of the element the chart goes into.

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
2. Register it with `addDep`, as in [the file you share](#set-up-fusioncharts-once). With script tags you skip this step.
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
| "Chart type not supported." | Look for a typing error in `type`. The name is one word in lowercase, such as `column2d`. If it is right, load [the part with your chart](#which-part-has-my-chart) |
| "Loading chart" that never ends | You import the full package, and its part is missing. Call the part as a function, or use `fusioncharts/core` with `addDep` |
| "No data to display." | Move `data` into `dataSource`, beside `chart` and not inside it |
| A chart without the theme's colors and font | The theme is missing one of its [three steps](#load-a-theme) |
| An empty page | Open the console of your browser. The first red line says what is missing |
| "Unable to find the container DOM element" in the console | Run the script after the element, or wait for the page with `DOMContentLoaded` |
| "FusionCharts is not defined" | The script tag has a wrong path, or something blocks the file. The Network tab of your browser shows which |
| "document is not defined" | Your framework ran the code on its server. See [server rendering](/docs/advanced/server-rendering) |
| A small mark in the corner | This is the trial mark, not an error. [Add a license key](/docs/getting-started/license) to remove it |

For anything else, see [troubleshooting](/docs/help/troubleshooting).

## Next steps

```tiles
- [Key concepts](/docs/getting-started/key-concepts) The few ideas behind every chart.
- [Choose a chart](/docs/getting-started/choose-a-chart) Find the type that suits your data.
- [Data format](/docs/data/format) What the numbers look like for each kind of chart.
- [License](/docs/getting-started/license) Add your key and remove the trial mark.
```
