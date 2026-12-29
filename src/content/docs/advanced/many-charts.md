---
title: Many charts on a page
line: Keep a page with dozens of charts fast
search: Many charts on one page, without the wait
description: Keep a page with dozens of charts fast. Draw each chart as it comes into view, and remove it when it goes.
---

This page shows how to keep a page with fifty or more charts fast. You draw each chart when its place comes near the screen, and remove it when the reader has scrolled past.

A page with ten charts doesn't need this. All ten are drawn in about a tenth of a second. With fifty or more, the browser needs time to draw them all at once, and they hold memory for as long as the page is open. Most of that work is for charts nobody sees yet, because a screen has room for four or five.

If one chart is slow because it holds many points, read [Performance](/docs/advanced/performance) instead.

The button in this example draws 100 copies of the chart outside the screen. The box under the chart tells how long your browser took, and how many charts are left after they are removed.

```js example title="Draw a hundred of these" height=300
{
  type: "column2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "UK electricity from four sources in 2025", numberSuffix: " TWh", paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0", animation: 0 },
    data: [
      { label: "Wind and solar", value: 106.6 },
      { label: "Gas", value: 93.2 },
      { label: "Nuclear", value: 35.9 },
      { label: "Coal", value: 0 },
    ],
  },
  actions: {
    "Draw 100 charts": async (chart) => {
      const page = document.createElement("div");
      page.style.cssText = "position: fixed; left: -5000px; width: 400px";
      document.body.append(page);
      const start = performance.now();
      const charts = Array.from({ length: 100 }, () => {
        const place = document.createElement("div");
        page.append(place);
        return new FusionCharts({ type: "column2d", renderAt: place, width: 400, height: 250, dataFormat: "json", dataSource: chart.getJSONData() });
      });
      await Promise.all(charts.map((one) => new Promise((done) => {
        one.addEventListener("renderComplete", done);
        one.render();
      })));
      console.log(`100 charts in ${Math.round(performance.now() - start)} ms`);
      console.log(`In FusionCharts.items: ${Object.keys(FusionCharts.items).length}`);
      charts.forEach((one) => one.dispose());
      page.remove();
      console.log(`After dispose(): ${Object.keys(FusionCharts.items).length}`);
    },
  },
}
```

`FusionCharts.items` holds every chart that exists on the page. The number after `dispose()` counts only the charts that are really there, such as this one.

## Draw charts as they come into view

You need a project with a bundler, such as Vite. The program below fills a page with charts, and only those near the screen exist. It uses `IntersectionObserver`, which is built into every browser and tells your code when an element comes near the screen.

1. **Load the library in one file.** Save `fusioncharts.js`, and add the chart types you use to it.
2. **Add the code that watches.** Save `charts-in-view.js` as it is.
3. **Give every chart a place with a height.** Put the height in your CSS, so the page keeps its length when a chart arrives.
4. **Hand over each chart.** Call `drawInView` with the element and the options of the chart.

```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Column2D from "fusioncharts/viz/column2d";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Column2D);
FusionCharts.addDep(NovaLightTheme);

export default FusionCharts;
```

```js title="charts-in-view.js"
const options = new WeakMap();
const near = new Set();
const charts = new Map();

const observer = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) show(target);
      else hide(target);
    }
  },
  { rootMargin: "300px" },
);

async function show(element) {
  near.add(element);
  const { default: FusionCharts } = await import("./fusioncharts.js");
  if (!near.has(element) || charts.has(element)) return;
  const chart = new FusionCharts({ ...options.get(element), renderAt: element });
  charts.set(element, chart);
  chart.render();
}

function hide(element) {
  near.delete(element);
  charts.get(element)?.dispose();
  charts.delete(element);
}

export function drawInView(element, chartOptions) {
  options.set(element, chartOptions);
  observer.observe(element);
}
```

```css title="page.css"
.chart {
  height: 300px;
}
```

In `main.js`, `reports` stands for your own list, with a name and rows for every chart:

```js title="main.js"
import { drawInView } from "./charts-in-view.js";

for (const { name, rows } of reports) {
  const element = document.createElement("div");
  element.className = "chart";
  document.body.append(element);
  drawInView(element, {
    type: "column2d",
    width: "100%",
    height: "100%",
    dataFormat: "json",
    dataSource: { chart: { theme: "nova-light", caption: name, animation: 0 }, data: rows },
  });
}
```

Scroll down the page. Each chart is there when its place comes into view. To check that charts are removed too, count them as shown under [Give memory back](#give-memory-back).

`charts-in-view.js` takes care of these cases:

- **Fast scrolling.** The library may still be loading when a place is out of sight again. The line with `near.has(element)` stops the drawing then.
- **Removed elements.** When your app takes an element off the page, the observer reports it, and the chart is disposed of.
- **The distance.** `rootMargin: "300px"` draws a chart when its place is 300 pixels away from the screen.

`animation: 0` matters here. Without it, a chart plays its opening animation each time it comes back into view.

To draw each chart once and keep it, leave out the call to `hide`. That suits a page with about twenty charts, where memory is no problem and scrolling back shows the charts at once.

## In React

Keep the place with its height on the page, and put the chart component into it only while it is near the screen:

```jsx title="ChartInView.jsx"
import { lazy, Suspense, useEffect, useRef, useState } from "react";

const Chart = lazy(() => import("./Chart"));

export default function ChartInView(props) {
  const place = useRef(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "300px" });
    observer.observe(place.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={place} style={{ height: 300 }}>
      {near && <Suspense><Chart {...props} /></Suspense>}
    </div>
  );
}
```

`Chart.jsx` holds the FusionCharts component, as on the page about [React](/docs/frameworks/react). When `near` turns false, React removes the component, and the component disposes of its chart. The idea is the same in every other framework.

## Load the library once

`charts-in-view.js` calls `import("./fusioncharts.js")` for every chart. The browser fetches the file the first time and returns the same library after that. Sixty charts cost one download, and it starts when the first of them comes near the screen.

Keep the parts of the library together in that one file. If you load `fusioncharts/core` and its parts with several `import()` calls side by side, a bundler may split them into files that run in the wrong order. The page then stops with an error such as "Cannot read properties of undefined".

[Bundle size](/docs/advanced/bundle-size) shows how large each part is.

## Give memory back

Call `dispose()` on a chart before you take it off the page. Without it, the chart stays in `FusionCharts.items` with its data and its listeners, even when its element is gone.

```js
chart.dispose();
element.remove();
```

In our test, 100 charts that were removed without `dispose()` left 22 megabytes behind. With it, nothing was left.

The framework components do it for you when they leave the page:

| Framework | What the component disposes of |
| --- | --- |
| Angular, Vue and Svelte | Every chart |
| React | Every chart but heat maps, treemaps and maps. [React](/docs/frameworks/react#maps-heat-maps-and-treemaps) shows the two lines for those |
| Plain JavaScript and the others | Nothing. Call `dispose()` yourself |

To check your app, open the page with charts, leave it, and run this in the browser's console:

```js
Object.keys(FusionCharts.items);
```

The list should hold no charts from the page you left. If your project uses `import`, the console doesn't know the name `FusionCharts`. Add `window.FusionCharts = FusionCharts` to your own file while you check.

## What many charts cost

We drew the same small chart many times, 400 pixels wide and 250 high, with the animation off. The time runs until the last one is painted. The laptop has an Apple M1 processor. In the last column the browser runs four times slower, like a cheap phone.

| Charts | Laptop | Four times slower |
| --- | --- | --- |
| 10 column charts | 0.09 s | 0.3 s |
| 50 column charts | 0.2 s | 1 s |
| 100 column charts | 0.3 s | 1.9 s |
| 100 line charts with two series of 30 points | 0.6 s | 2.9 s |
| 100 sparklines | 0.3 s | 1.3 s |

Each chart also holds 0.2 to 0.4 megabytes of memory and puts about 150 to 220 elements on the page. A hundred charts add 20 to 40 megabytes and at least 15,000 elements.

## Make each chart lighter

- **Turn off the opening animation** with `animation: 0`.
- **Drop the markers** of long lines with `drawAnchors: 0`.
- **Show one legend for all.** When every chart has the same series, set `showLegend: 0` and write the colors down once, above the charts.
- **Send only what fits.** A chart 300 pixels wide has no use for a thousand points.
- **Use a sparkline** to show the history of one number in a table. [Sparklines](/docs/charts/sparklines) shows how.

## Use fewer charts

One chart can often replace many:

| Instead of | Try |
| --- | --- |
| A line chart for each of 40 products | A [heat map](/docs/charts/heat-map) with a row for each product |
| One chart for each year | One chart with the years on the axis, or a menu that [changes the data](/docs/data/update) |
| The same line for several sensors over time | FusionStock with [several panels](/docs/fusionstock/overview) that share one time axis |
| A chart in every row of a long table | A table with pages, and sparklines for the rows people see |

## Common problems

| What you see | What to do |
| --- | --- |
| The page jumps while people scroll | The places have no height until the chart is there. Set it in CSS |
| Charts far down are drawn at once | Without a height, all places fit on the screen together. Set it in CSS |
| Empty places on paper | Charts that aren't drawn can't be printed. Draw them all, wait for `renderComplete`, and then call `window.print()` |
| The browser's search doesn't find a chart's title | The title is only there while the chart is. Write it as a heading above the place |
| A chart comes back without the reader's changes | A new chart starts from your options. Keep the changes in your own variables, or don't remove the chart |

## Related

```tiles
- [Performance](/docs/advanced/performance) How many points one chart takes well.
- [Dashboard layout](/docs/dashboards/layout) Arrange several charts on a page.
- [Save many charts](/docs/export/many-charts) One picture or PDF of the whole page.
- [Sparklines](/docs/charts/sparklines) Charts the size of a word.
```
