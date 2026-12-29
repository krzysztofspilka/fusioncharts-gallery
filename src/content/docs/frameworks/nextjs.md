---
title: Next.js
line: FusionCharts in a Next.js app
search: Next.js charts with data from the server
description: Add FusionCharts to a Next.js app with two small files, and draw charts with data from the server in either router.
---

In a Next.js app, the server fetches the data and the browser draws the chart. Two small files make that work. One loads FusionCharts, and the other keeps it off the server. Every page can then use a `<Chart>` component of your own.

The component inside is the one for React. This guide covers what differs in Next.js, and the [React guide](/docs/frameworks/react) covers the rest, such as the list of props. If your React app has no server rendering, you need only the React guide.

The example shows the chart you will draw:

```js example title="Solar electricity by country, 2024" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity by country, 2024",
      numberSuffix: " TWh",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "China", value: 839 },
      { label: "United States", value: 303.8 },
      { label: "Japan", value: 96.8 },
      { label: "Germany", value: 74.1 },
      { label: "Brazil", value: 70.7 },
    ],
  },
}
```

## Before you start

- Install Node.js.
- Find out which router your app uses. Pages in the `app` folder use the App Router. For pages in the `pages` folder, follow steps 1 to 3. Then go on with [Use the Pages Router](#use-the-pages-router).
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](#set-your-license-key).

## Draw your first chart

### 1. Make an app

Skip this step if you have a Next.js app. Run `npx create-next-app@latest my-app` and open the new folder.

### 2. Install the packages

`fusioncharts` holds the charts, and `react-fusioncharts` holds the React component.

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

Hand the library to `fcRoot`, followed by each part your app uses. This file adds the common charts and one theme, and it runs only in the browser:

```jsx title="components/ChartInBrowser.jsx"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import ReactFusionCharts from "react-fusioncharts";

const ReactFC = ReactFusionCharts.default || ReactFusionCharts;
ReactFC.fcRoot(FusionCharts, Charts, NovaLightTheme);

export default function ChartInBrowser(props) {
  return <ReactFC width="100%" height={400} dataFormat="json" {...props} />;
}
```

The file also sets the usual size. A chart can still set its own, because `{...props}` comes last.

### 4. Keep FusionCharts off the server

FusionCharts looks for the browser's `document` as soon as it is imported, so the import has to wait. `next/dynamic` with `ssr: false` does that:

```jsx title="components/Chart.jsx"
"use client";

import dynamic from "next/dynamic";

const Chart = dynamic(() => import("./ChartInBrowser"), {
  ssr: false,
  loading: () => <div style={{ height: 400 }} />,
});

export default Chart;
```

- Import this file in your pages, and never the one from step 3.
- Keep `"use client"`, because `ssr: false` works only in a client component.
- `loading` holds the chart's place, so the page doesn't jump when the chart appears.

Next.js puts FusionCharts in a file of its own, and only pages with a chart load it.

### 5. Draw the chart with data from the server

In the App Router, a page is a server component. Fetch your data there and pass it on. The keys and passwords in that code never reach the browser.

```jsx title="app/page.jsx"
import Chart from "@/components/Chart";

export default async function Page() {
  const response = await fetch("https://your-api.example/solar");
  const rows = await response.json(); // [{ country: "China", twh: 839 }, ...]

  return (
    <main>
      <h1>Solar electricity by country</h1>
      <Chart
        type="column2d"
        dataSource={{
          chart: { theme: "nova-light", numberSuffix: " TWh" },
          data: rows.map(({ country, twh }) => ({ label: country, value: twh })),
        }}
      />
    </main>
  );
}
```

You can also read a database right in the page, in place of `fetch`. To try the page before you have an API, set `rows` to a list such as `[{ country: "China", twh: 839 }]`.

### 6. Run the app

Run `npm run dev` and open the address it prints. You should see the heading first, and then a chart with one column for each row. If you don't, look at the [common problems](#common-problems).

## Change the data

When the page gets new rows from the server, the chart stays on the page and moves to the new values.

### Let the address choose the data

On the server, read a value from the address, such as a year. Then fetch the rows that belong to it:

```jsx title="app/sales/page.jsx"
import Link from "next/link";
import Chart from "@/components/Chart";

export default async function Page({ searchParams }) {
  const { year = "2025" } = await searchParams;
  const response = await fetch(`https://your-api.example/sales?year=${encodeURIComponent(year)}`);
  const rows = await response.json();

  return (
    <>
      <Link href="?year=2024">2024</Link> <Link href="?year=2025">2025</Link>
      <Chart
        type="column2d"
        dataSource={{
          chart: { theme: "nova-light", caption: `Sales in ${year}` },
          data: rows.map(({ month, amount }) => ({ label: month, value: amount })),
        }}
      />
    </>
  );
}
```

### Fetch the same data again

`router.refresh()` asks the server for the page again, and leaves the rest of the page as it is. Call it from a small client component:

```jsx title="components/Refresh.jsx"
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Refresh({ seconds }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);

  return null;
}
```

Put `<Refresh seconds={60} />` next to the chart. When the rows are the same as before, the chart doesn't redraw. For changes every second, send the rows from the browser, as on [live data](/docs/interactivity/live-data).

## Follow the site's dark mode

If your site switches themes with `next-themes`, add the dark theme to the file from [step 3](#3-connect-the-component-to-fusioncharts):

```jsx title="components/ChartInBrowser.jsx"
import NovaDarkTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-dark";

ReactFC.fcRoot(FusionCharts, Charts, NovaLightTheme, NovaDarkTheme);
```

Then pick the chart's theme in a client component:

```jsx
import { useTheme } from "next-themes";

const { resolvedTheme } = useTheme();
const theme = resolvedTheme === "dark" ? "nova-dark" : "nova-light";

// dataSource={{ chart: { theme }, data }}
```

The chart redraws when the theme changes.

## Handle events

A server component can pass data to the chart, but no functions. So put a chart with events in a client component:

```jsx title="components/SolarChart.jsx"
"use client";

import { useState } from "react";
import Chart from "./Chart";

export default function SolarChart({ rows }) {
  const [picked, setPicked] = useState(null);

  return (
    <>
      <Chart
        type="column2d"
        dataSource={{
          chart: { theme: "nova-light", numberSuffix: " TWh" },
          data: rows.map(({ country, twh }) => ({ label: country, value: twh })),
        }}
        events={{ dataPlotClick: (event, args) => setPicked(args.categoryLabel) }}
      />
      {picked && <p>You picked {picked}.</p>}
    </>
  );
}
```

Your page still fetches the rows, and renders `<SolarChart rows={rows} />`. [Events](/docs/interactivity/events) lists every name.

## Reach the chart object

Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. In a client component, pass a function as `onRender`. It gets [the chart object](/docs/frameworks/react#reach-the-chart-object) once, when the chart starts to draw. Keep the object in a ref.

## Draw a time series

A FusionStock chart reads its rows from a data table, and a server can't pass that table to the browser. Pass the rows, and make the table in the browser:

```jsx title="components/DaylightInBrowser.jsx"
import { useMemo } from "react";
import FusionCharts from "fusioncharts/core";
import TimeSeries from "fusioncharts/timeseries";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import ReactFusionCharts from "react-fusioncharts";

const ReactFC = ReactFusionCharts.default || ReactFusionCharts;
ReactFC.fcRoot(FusionCharts, TimeSeries, NovaLightTheme);

const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

export default function DaylightInBrowser({ rows }) {
  const dataSource = useMemo(
    () => ({
      data: new FusionCharts.DataStore().createDataTable(rows, schema),
      chart: { theme: "nova-light" },
      caption: { text: "Daylight in Tromsø" },
      yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
    }),
    [rows],
  );

  return <ReactFC type="timeseries" width="100%" height={440} dataFormat="json" dataSource={dataSource} />;
}
```

Load this file through a second small file with `next/dynamic`, as in [step 4](#4-keep-fusioncharts-off-the-server). Pages without a time series then never load FusionStock.

Write the dates as text in the form that `format` names, such as `"2026-03-20"`. A database often returns `Date` objects, so turn them into text on the server. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Use the Pages Router

Keep `ChartInBrowser.jsx` from [step 3](#3-connect-the-component-to-fusioncharts), and leave out `Chart.jsx`. Load the chart in the page itself, and get the data in `getServerSideProps` or `getStaticProps`:

```jsx title="pages/index.jsx"
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("../components/ChartInBrowser"), { ssr: false });

export async function getServerSideProps() {
  const response = await fetch("https://your-api.example/solar");
  return { props: { rows: await response.json() } };
}

export default function Page({ rows }) {
  return (
    <Chart
      type="column2d"
      dataSource={{
        chart: { theme: "nova-light", numberSuffix: " TWh" },
        data: rows.map(({ country, twh }) => ({ label: country, value: twh })),
      }}
    />
  );
}
```

| Function | When Next.js runs it |
| --- | --- |
| `getServerSideProps` | On every visit |
| `getStaticProps` | When you build the site, which suits numbers that rarely change |

In this router, a page can hold state and events itself. A chart with events needs no extra component.

## Set your license key

Set the key once, in `ChartInBrowser.jsx`, before `fcRoot`:

```js
FusionCharts.options.license({
  key: "YOUR_LICENSE_KEY", // or process.env.NEXT_PUBLIC_FUSIONCHARTS_KEY
  creditLabel: false,
});
```

Keep `NEXT_PUBLIC_` in the name of the variable, or the browser won't get it. Next.js writes the value into the code when it builds, so build again after you change it.

## Use TypeScript

The packages have no types for these imports. Declare them once, in any `.d.ts` file of your project:

```ts title="fusioncharts.d.ts"
declare module "react-fusioncharts";
declare module "fusioncharts/*";
```

[TypeScript](/docs/advanced/typescript) shows how to give your options and events types of your own.

## A finished app to start from

The server sends the text and the figures of this page first. The chart then loads in the browser. Take every file from the Code tab.

```integration nextjs
```

## Common problems

| What you see | What to do |
| --- | --- |
| "window is not defined" or "document is not defined" | A page imports `ChartInBrowser.jsx` directly. Import `Chart.jsx` |
| "`ssr: false` is not allowed with `next/dynamic` in Server Components" | Put `"use client"` at the top of `Chart.jsx` |
| "Functions cannot be passed directly to Client Components" | A server component passes `events`. Move the chart into a client component |
| "Only plain objects can be passed to Client Components" | A server component passes a data table. Pass the rows, and make the table in the browser |
| "Chart type not supported." | Add [the part with your chart](/docs/getting-started/quick-start#which-part-has-my-chart) to `fcRoot` in `ChartInBrowser.jsx` |
| The page jumps when the chart appears | Give `loading` the height of the chart |
| The numbers never change on the finished site | Next.js made the page when you built it. Fetch the data on each visit, or [build the page again from time to time](https://nextjs.org/docs/app/guides/incremental-static-regeneration) |

## Related

```tiles
- [React](/docs/frameworks/react) Updates, events and reaching the chart object.
- [Component props](/docs/api/components) Everything the React component accepts.
- [Server rendering](/docs/advanced/server-rendering) Why charts wait for the browser.
```
