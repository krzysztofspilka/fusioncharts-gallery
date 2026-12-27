---
title: Quick start
description: Draw your first FusionCharts chart in plain JavaScript or in your framework, in about five minutes.
---

In this tutorial you put a FusionCharts chart on a page of your own. You start with an empty project, and end with a chart that shows your rows and reacts to a click.

It is for developers who use FusionCharts for the first time. The first chart takes about five minutes.

## Before you start

- **Install Node.js.** You also need a code editor.
- **Pick your framework** in the tabs over the first step. The other steps follow it.
- **No build step?** If your site is made of plain HTML or PHP pages, go to [the version with script tags](#without-a-build-step).

You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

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
FusionCharts is one package, with every chart type and theme inside.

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

The first lines load three files, once for the whole project:

- The core of FusionCharts
- The part with the common charts, called `charts`
- The theme `nova-light`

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

## Without a build step

On a page with no bundler, load FusionCharts from the CDN with two script tags. Save this as `index.html` and open the file in a browser:

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>My first chart</title>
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
          chart: { theme: "nova-light", caption: "The highest peak on three continents", numberSuffix: " m" },
          data: [
            { label: "Asia", value: 8849 },
            { label: "South America", value: 6961 },
            { label: "North America", value: 6190 },
          ],
        },
      }).render();
    </script>
  </body>
</html>
```

You should see three columns. This version differs from the one with npm in three ways:

- The scripts make `FusionCharts` a global name, so you import nothing.
- The core fetches the part with your chart by itself.
- `renderAt` says where the chart goes. It holds the `id` of an element on the page.

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported." | Look for a typing error in `type`. The name is one word in lowercase, such as `column2d` |
| "No data to display." | Move `data` into `dataSource`, beside `chart` and not inside it |
| An empty page | Open the console of your browser. The first red line says what is missing |
| A chart without the theme's colors and font | Load the theme, and check that `theme` has the same name as its file |
| "document is not defined" | Your framework ran the code on its server. See [server rendering](/docs/advanced/server-rendering) |
| A small mark in the corner | This is the trial mark, not an error. [Add a license key](/docs/getting-started/license) to remove it |

For anything else, see [troubleshooting](/docs/help/troubleshooting).

## Next steps

```tiles
- [Key concepts](/docs/getting-started/key-concepts) The few ideas behind every chart.
- [Choose a chart](/docs/getting-started/choose-a-chart) Find the type that suits your data.
- [Data format](/docs/data/format) What the numbers look like for each kind of chart.
- [Use a theme](/docs/themes/overview) One look for all your charts, in light and dark.
```
