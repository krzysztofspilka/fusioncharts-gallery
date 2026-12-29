---
title: React
line: FusionCharts in a React app
search: React charts with a ready-made component
description: Add FusionCharts to a React app with the react-fusioncharts component, and keep each chart in step with your props and state.
---

`react-fusioncharts` is a React component that draws every kind of FusionCharts chart. You describe the chart in props. When a prop changes, the component updates the chart that is already on the page.

This guide is for React apps that draw in the browser. Another page fits better in these cases:

- **Your app uses Next.js.** Its pages are also made on a server, and a chart can't draw there. See [Next.js](/docs/frameworks/nextjs).
- **Your app is a phone app.** React Native has [a package of its own](/docs/frameworks/react-native).
- **Your page has no React.** Call the library yourself, as in [JavaScript](/docs/frameworks/javascript).

In this example, the buttons change the `type` prop:

```js example title="Paralympic medals, Paris 2024" height=400 try="Chart = type: stackedcolumn2d|stackedbar2d|mscolumn2d"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Paralympic medals, Paris 2024",
      showSum: 1,
      labelFontSize: 11,
      paletteColors: "#C99A1E,#3E92F0,#F0722A",
    },
    categories: [
      { category: [{ label: "China" }, { label: "Great Britain" }, { label: "United States" }, { label: "Netherlands" }] },
    ],
    dataset: [
      { seriesName: "Gold", data: [{ value: 94 }, { value: 49 }, { value: 36 }, { value: 27 }] },
      { seriesName: "Silver", data: [{ value: 76 }, { value: 44 }, { value: 42 }, { value: 17 }] },
      { seriesName: "Bronze", data: [{ value: 51 }, { value: 31 }, { value: 27 }, { value: 12 }] },
    ],
  },
}
```

All three types read the same `categories` and `dataset`, so nothing else changes. Under **Code**, the React tab shows the whole program.

## Before you start

- Install Node.js.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make an app

Skip this step if you have a React app. These commands make one with Vite:

```bash
npm create vite my-charts -- --template react
cd my-charts
```

### 2. Install the packages

`fusioncharts` holds the charts, and `react-fusioncharts` holds the component.

```bash tab="npm"
npm install fusioncharts react-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts react-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts react-fusioncharts
```

### 3. Connect the component to FusionCharts

Hand the library to `fcRoot`, followed by each part your app uses. This file adds the common charts and one theme:

```js title="FusionChart.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import ReactFusionCharts from "react-fusioncharts";

const ReactFC = ReactFusionCharts.default || ReactFusionCharts;
ReactFC.fcRoot(FusionCharts, Charts, NovaLightTheme);

export default ReactFC;
```

Call `fcRoot` once for the whole app, and import the component from this file everywhere. The line with `.default` is there because some bundlers, such as Vite, hand over the package one level deeper.

### 4. Draw the chart

```jsx title="App.jsx"
import ReactFC from "./FusionChart";

const dataSource = {
  chart: { theme: "nova-light", caption: "Paralympic gold medals, Paris 2024" },
  data: [
    { label: "China", value: 94 },
    { label: "Great Britain", value: 49 },
    { label: "United States", value: 36 },
    { label: "Netherlands", value: 27 },
  ],
};

export default function App() {
  return <ReactFC type="column2d" width="100%" height="400" dataFormat="json" dataSource={dataSource} />;
}
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has one entry for each column. The object stands outside the component because nothing in it changes.

### 5. Run the app

Run `npm run dev` and open the address it prints. You should see four columns under the title "Paralympic gold medals, Paris 2024". If you don't, look at the [common problems](#common-problems).

## Props

| Prop | What it takes |
| --- | --- |
| `type` | The kind of chart, such as `"column2d"` |
| `width`, `height` | A number of pixels, or a text such as `"100%"` |
| `dataFormat` | `"json"` for an object, `"jsonurl"` for an address |
| `dataSource` | The settings and the data |
| `events` | Functions to run when something happens |
| `link` | How a [drill-down](/docs/interactivity/drill-down) chart looks |
| `onRender` | A function that gets the chart object, once |
| `className` | A class for the element around the chart |

Other options of `new FusionCharts()`, such as `id`, work as props too. [Component props](/docs/api/components) lists all of them, and says what happens when each one changes.

If your options are already in one object, spread them: `<ReactFC {...options} />`.

## Change the data

Build the data source from props and state while you render. When a value in it changes, the chart moves to the new values. This component draws the Games you pick, and writes the name of the column you click:

```jsx title="Medals.jsx"
import { useState } from "react";
import ReactFC from "./FusionChart";

const NATIONS = ["China", "Great Britain", "United States", "Netherlands"];
const GOLD = {
  "Tokyo 2020": [96, 41, 37, 25],
  "Paris 2024": [94, 49, 36, 27],
};

export default function Medals() {
  const [games, setGames] = useState("Paris 2024");
  const [picked, setPicked] = useState(null);

  const dataSource = {
    chart: { theme: "nova-light", caption: `Paralympic gold medals, ${games}` },
    data: NATIONS.map((label, i) => ({ label, value: GOLD[games][i] })),
  };

  return (
    <>
      {Object.keys(GOLD).map((name) => (
        <button key={name} onClick={() => setGames(name)}>
          {name}
        </button>
      ))}
      <ReactFC
        type="column2d"
        width="100%"
        height="400"
        dataFormat="json"
        dataSource={dataSource}
        events={{ dataPlotClick: (event, args) => setPicked(args.categoryLabel) }}
      />
      {picked && <p>You picked {picked}.</p>}
    </>
  );
}
```

A click on a button changes `games`. React renders the component again, and the new `dataSource` has other numbers.

The component compares the content of the data source, not the object. You can build a new object on every render, and you don't need `useMemo`. The chart redraws only when a value in it is different.

Your state can live anywhere, such as in Redux or a context. The chart sees only the props you pass.

## Change the type or the theme

Types and themes are values, as your data is. Keep them in state, and change the state:

```jsx
const [dark, setDark] = useState(false);
const [type, setType] = useState("column2d");

return (
  <>
    <button onClick={() => setDark(!dark)}>Switch the theme</button>
    <button onClick={() => setType(type === "column2d" ? "bar2d" : "column2d")}>Switch the type</button>
    <ReactFC
      type={type}
      width="100%"
      height="400"
      dataFormat="json"
      dataSource={{ chart: { theme: dark ? "nova-dark" : "nova-light", caption: "Gold medals" }, data: rows }}
    />
  </>
);
```

- **A theme** has to be in `fcRoot` before you name it. This example also needs `nova-dark` there.
- **A type** can change freely when both types read the same shape of data. If the new type needs another shape, change `type` and `dataSource` in the same update.

## Load data from your server

Fetch the rows in an effect, and draw the chart once they are there:

```jsx title="Visitors.jsx"
import { useEffect, useState } from "react";
import ReactFC from "./FusionChart";

export default function Visitors({ year }) {
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    fetch(`/api/visitors?year=${year}`, { signal: request.signal })
      .then((response) => response.json())
      .then((rows) => setLoaded({ year, rows }))
      .catch((error) => {
        if (error.name !== "AbortError") throw error;
      });
    return () => request.abort();
  }, [year]);

  if (!loaded) return <div style={{ height: 400 }}>Loading</div>;

  const dataSource = {
    chart: { theme: "nova-light", caption: `Visitors in ${loaded.year}` },
    data: loaded.rows.map(({ month, count }) => ({ label: month, value: count })),
  };
  return <ReactFC type="column2d" width="100%" height="400" dataFormat="json" dataSource={dataSource} />;
}
```

- The `div` has the height of the chart, so the page doesn't jump when the chart takes its place. Without that line, the chart says "No data to display" until the rows arrive.
- When `year` changes, the effect stops the old request. The chart keeps the old year until the new rows are there, which is why the year is stored together with its rows.

If your server returns a finished data source, set `dataFormat="jsonurl"` and pass the address as `dataSource`. See [data from a URL](/docs/data/from-a-url).

## Handle events

Pass an object of functions in `events`. Each function gets the event and an object with the details:

```jsx
<ReactFC
  {...options}
  events={{
    dataPlotClick: (event, args) => setPicked(args.categoryLabel),
    dataPlotRollOver: (event, args) => setHovered(args.displayValue),
    dataPlotRollOut: () => setHovered(null),
  }}
/>
```

`args` tells you what the reader touched. For a column, `categoryLabel` is its name and `dataValue` its number. `event.sender` is the chart itself. [Events](/docs/interactivity/events) lists every name.

Handlers in `events` always see your latest state, because the component swaps them on every render. You can also add one or leave one out from render to render.

Older code may use props such as `fcEvent-dataPlotClick={...}`. Use one way or the other, because `events` replaces them.

## Reach the chart object

Props cover what a chart shows. Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. Keep the object in a ref when `onRender` hands it to you:

```jsx
const chart = useRef(null);

return (
  <>
    <button onClick={() => chart.current.exportChart({ exportFormat: "png" })}>Save as PNG</button>
    <button onClick={() => chart.current.slicePlotItem(0)}>Move the first slice</button>
    <ReactFC {...options} type="pie2d" onRender={(instance) => { chart.current = instance; }} />
  </>
);
```

- `exportChart` works only with `exportEnabled: 1` in the chart's settings.
- `onRender` runs right after the chart starts to draw. To call a method that needs the finished drawing, wait for the `renderComplete` event.
- Don't use the object to change data or settings that also come from props. The next change of the props brings the old ones back.

## Draw several charts

Use the component as many times as you like. In a list, give each chart a `key`:

```jsx
{regions.map(({ id, name, rows }) => (
  <ReactFC key={id} type="line" width="100%" height="200" dataFormat="json"
    dataSource={{ chart: { theme: "nova-light", caption: name }, data: rows }} />
))}
```

To let one chart steer another, keep what the reader picked in the state of their parent. The first chart sets it in `events`, and the second chart builds its data from it. [Dashboards](/docs/dashboards/overview) shows an example.

## Draw other kinds of charts

`Charts` holds the common charts, such as columns and pies. Other charts live in parts of their own. Import the part and add it to `fcRoot`:

```js title="FusionChart.js"
import Widgets from "fusioncharts/widgets";
import TimeSeries from "fusioncharts/timeseries";

ReactFC.fcRoot(FusionCharts, Charts, Widgets, TimeSeries, NovaLightTheme);
```

Each kind of chart reads its own shape of data. A gauge, for example, takes a range and a needle:

```jsx
<ReactFC
  type="angulargauge"
  width="100%"
  height="260"
  dataFormat="json"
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

When `load` changes, the needle moves. To find what your chart needs, see [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) and [data format](/docs/data/format).

## Draw a time series

A FusionStock chart reads its rows from a data table, which you make from your rows and a schema. Make the table with `useMemo`. Two tables are never equal, even with the same rows in them. Without `useMemo`, every render would draw the chart again.

```jsx title="Daylight.jsx"
import { useMemo } from "react";
import FusionCharts from "fusioncharts/core";
import ReactFC from "./FusionChart";

const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

export default function Daylight({ rows }) {
  const table = useMemo(() => new FusionCharts.DataStore().createDataTable(rows, schema), [rows]);

  return (
    <ReactFC
      type="timeseries"
      width="100%"
      height="440"
      dataFormat="json"
      dataSource={{
        data: table,
        chart: { theme: "nova-light" },
        caption: { text: "Daylight in Tromsø" },
        yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
      }}
    />
  );
}
```

Each row is an array, such as `["2026-03-20", 12.3]`, with the oldest row first. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Maps, heat maps and treemaps

Remove these three kinds yourself, or they keep running after React takes them off the page. All other charts are removed with the component.

```jsx title="WorldMap.jsx"
import { useEffect, useRef } from "react";
import ReactFC from "./FusionChart";

export default function WorldMap({ dataSource }) {
  const chart = useRef(null);
  useEffect(() => () => chart.current?.dispose(), []);

  return (
    <ReactFC type="maps/world" width="100%" height="400" dataFormat="json" dataSource={dataSource}
      onRender={(instance) => { chart.current = instance; }} />
  );
}
```

The cleanup function of the effect calls `dispose()` when React removes the component.

A map also needs `Maps` and its map file in `fcRoot`. See [your first map](/docs/fusionmaps/overview).

## Use TypeScript

The files inside `fusioncharts` have no types, and the types of the component don't match how you use it. In a strict project, declare both once:

```ts title="fusioncharts.d.ts"
declare module "react-fusioncharts";
declare module "fusioncharts/*";
```

Your options are then of type `any`. [TypeScript](/docs/advanced/typescript) shows how to give your options and events types of your own.

## Render on a server

A chart needs a browser, so load the component on the client only. [Next.js](/docs/frameworks/nextjs) has the two files for that, and [server rendering](/docs/advanced/server-rendering) covers other tools.

## A finished app to start from

The four buttons of this app change one prop, the type of the chart. Take every file from the Code tab.

```integration react
```

## Common problems

| What you see | What to do |
| --- | --- |
| "ReactFC.fcRoot is not a function" | Add the `.default` line from [step 3](#3-connect-the-component-to-fusioncharts). If it is there, start Vite once with `npm run dev -- --force`, which clears its cache |
| "Chart type not supported." | Add the part with your chart to `fcRoot`. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) |
| "No data to display." | The rows haven't arrived yet, or their shape belongs to another type. Wait for the rows before you draw |
| "window is not defined" or "document is not defined" | The component ran on the server. Load it in the browser only |
| A chart without height | `height="100%"` needs a parent with a height. A number always works |
| The chart disappears when `type` and `height` change at the same moment | Add `key={type}` to the component, so that a new type makes a new chart |
| A changed function in `dataSource` has no effect | The component compares text and numbers, and can't see inside functions. Change a value too, or give the component a new `key` |

## Related

```tiles
- [Update data](/docs/data/update) What happens when the data changes.
- [Next.js](/docs/frameworks/nextjs) Charts in an app that renders on the server.
- [TypeScript](/docs/advanced/typescript) Types for options and events.
```
