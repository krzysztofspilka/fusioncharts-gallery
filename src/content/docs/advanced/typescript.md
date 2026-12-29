---
title: TypeScript
line: Types for your charts and your data
search: TypeScript types for charts and their data
description: Get types for charts, data, events and components, and add the ones the FusionCharts package leaves out.
---

This page shows how to use FusionCharts in a TypeScript project. First you add one short file, so that the project compiles. Then you add types of your own for the parts the `fusioncharts` package doesn't describe, so that the compiler finds a wrong name in your data.

You need a project with FusionCharts [installed](/docs/getting-started/quick-start) and `esModuleInterop: true` in its `tsconfig.json`.

| Part of your code | What the types of the package know |
| --- | --- |
| `new FusionCharts()` and the chart's methods | Typed, with some [gaps](#fill-the-gaps) |
| `fusioncharts/core`, the other modules and the ES themes | Nothing. You [declare them](#add-the-missing-types) |
| `dataSource` | Any object is fine. You [describe your data](#type-your-data) |
| What an event passes | An empty object. You [describe the fields](#type-events) you read |

## Add the missing types

When you import `fusioncharts/core`, the compiler stops with "Could not find a declaration file for module". To fix it, save this file in a folder that your `tsconfig.json` includes, such as `src`:

```ts title="fusioncharts.d.ts"
declare module "fusioncharts/core" {
  import FusionCharts from "fusioncharts";
  export default FusionCharts;
}

declare module "fusioncharts/*";
```

The first part gives `fusioncharts/core` the types of the full package. The last line covers every other module and theme. They get the type `any`, which is enough for `addDep`. The error is gone when you run the compiler again.

With script tags or `import FusionCharts from "fusioncharts"` you don't need this file. The files whose names start with `fusioncharts.` bring their own types.

## Type the options

The type `ChartObject` describes the options of `new FusionCharts()`:

```ts title="chart.ts"
import FusionCharts from "fusioncharts/core";
import Column2D from "fusioncharts/viz/column2d";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import type { ChartObject } from "fusioncharts";

FusionCharts.addDep(Column2D);
FusionCharts.addDep(NovaLightTheme);

const options: ChartObject = {
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Visits" },
    data: [{ label: "May", value: 12 }],
  },
};

const chart = new FusionCharts(options);
chart.render();
```

Always give the options a variable of that type. When you write the object straight into `new FusionCharts({ … })`, the compiler doesn't look for wrong names in it, and a mistake such as `heigth: 400` compiles.

## Type your data

The types of the package accept any object as `dataSource`. A wrong name in it compiles, and the chart stays empty or a setting does nothing. These types of your own find such names:

```ts title="chart-data.ts"
type Settings = Record<string, string | number>;

export interface Point {
  label: string;
  value: number | null;
  color?: string;
  link?: string;
}

export interface SingleSeries {
  chart: Settings;
  data: Point[];
}

export interface MultiSeries {
  chart: Settings;
  categories: [{ category: { label: string }[] }];
  dataset: { seriesName: string; data: { value: number | null }[] }[];
}
```

`Settings` takes only texts and numbers. A setting such as `showValues` wants `0` or `1`, so the type reports the common mistake `showValues: false`.

For data you write by hand, check the object with `satisfies`:

```ts
import type { SingleSeries } from "./chart-data";

const dataSource = {
  chart: { theme: "nova-light", caption: "Visits" },
  data: [{ label: "May", value: 12 }],
} satisfies SingleSeries;
```

For data from a server, describe the row, and write one function that turns rows into points:

```ts
import type { Point } from "./chart-data";

interface Row {
  month: string;
  visits: number | null;
}

export const toPoints = (rows: Row[]): Point[] => rows.map(({ month, visits }) => ({ label: month, value: visits }));
```

TypeScript checks your code, not the answer of the server. If the server sends `"12"` instead of `12`, nothing is reported, so [check the values](/docs/data/from-rows#check-the-values) where they arrive.

## Type events

The second argument of a listener has the type of an empty object, because its fields depend on the event and the chart. [Events](/docs/interactivity/events) lists the fields. You can also let a chart write the interface: click a column below, and read it in the box under the chart.

```js example title="Write the type of an event" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nepal's wild tigers, by national survey",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "2009", value: 121 },
      { label: "2013", value: 198 },
      { label: "2018", value: 235 },
      { label: "2022", value: 355 },
      { label: "2026", value: 429 },
    ],
  },
  events: {
    dataPlotClick(event, args) {
      console.log("interface PlotEvent {");
      for (const [name, value] of Object.entries(args)) console.log(`  ${name}: ${typeof value};`);
      console.log("}");
    },
  },
}
```

Copy the fields you use, and tell the compiler what the argument is:

```ts
interface PlotEvent {
  categoryLabel: string;
  value: number;
  dataIndex: number;
}

chart.addEventListener("dataPlotClick", (_event, args) => {
  const { categoryLabel, value } = args as PlotEvent;
  console.log(categoryLabel, value);
});
```

## Keep a chart in a variable

For a variable that holds a chart, use the type of what `new FusionCharts()` returns:

```ts
let chart: InstanceType<typeof FusionCharts> | null = null;
```

## Type a FusionStock table

[FusionStock](/docs/fusionstock/data-engine) takes a table that you create from rows and a schema. The package has a type for the table, `DataTable`. It accepts `any` for the rows and the schema, so describe those yourself:

```ts title="table.ts"
import FusionCharts from "fusioncharts/core";
import TimeSeries from "fusioncharts/timeseries";
import type { DataTable } from "fusioncharts";

FusionCharts.addDep(TimeSeries);

interface Column {
  name: string;
  type: "date" | "number" | "string";
  format?: string;
}

const schema: Column[] = [
  { name: "Day", type: "date", format: "%Y-%m-%d" },
  { name: "Visits", type: "number" },
];

export const toTable = (rows: [day: string, visits: number][]): DataTable =>
  new FusionCharts.DataStore().createDataTable(rows, schema);
```

## Fill the gaps

Some calls work in the browser but don't compile, because the types of the package are narrower than the library:

| Call | What the types expect |
| --- | --- |
| `setChartAttribute("showValues", 0)` | The value as text |
| `setChartAttribute({ caption: "Visits" })` | The options of a whole chart |
| `feedData([["May", 12]])` on a FusionStock chart | A text |
| `Operators.equals("Source", "Coal")` | A number |
| `chart.disposed` | Not in the types |

Add what is missing in a second file. TypeScript joins it with the types of the package:

```ts title="fusioncharts-more.d.ts"
import "fusioncharts";

declare module "fusioncharts" {
  interface FusionCharts {
    readonly disposed?: boolean;
    setChartAttribute(name: string, value: string | number): void;
    setChartAttribute(settings: Record<string, string | number>): void;
    feedData(rows: unknown[][]): void;
  }
  interface Operators {
    equals(column: string, value: string | number): unknown;
  }
}
```

The import in the first line makes the file add to the types instead of replacing them. Don't put this code into `fusioncharts.d.ts`, which must not have an import at the top.

Two calls need a cast where you use them. `getJSONData()` has the type of an empty object, so say what it holds:

```ts
const { data } = chart.getJSONData() as unknown as SingleSeries;
```

The call that sets your license key needs one too:

```ts
type Licensed = { license(options: { key: string; creditLabel: boolean }): void };

(FusionCharts.options as unknown as Licensed).license({
  key: "YOUR_LICENSE_KEY",
  creditLabel: false,
});
```

## In a framework

The package of each framework has its own types:

| Package | Its types |
| --- | --- |
| `react-fusioncharts` | They don't fit the way you use the component. Declare the package yourself |
| `angular-fusioncharts` | Every input is typed. `dataSource` is `any`, and events arrive as `eventObj` and `dataObj` |
| `svelte-fusioncharts` | The props are typed. What an event passes is `unknown` |
| `vue-fusioncharts` | None. Declare the package yourself |

In all four, build `dataSource` in a variable or function with the type `SingleSeries` or `MultiSeries` from [Type your data](#type-your-data), and pass the result to the component.

::: react
In React, add one line to `fusioncharts.d.ts`. The component then takes any prop.

```ts
declare module "react-fusioncharts";
```

Then write a small component of your own around it, with strict props:

```tsx title="ColumnChart.tsx"
import { useRef } from "react";
import type FusionCharts from "fusioncharts";
import ReactFC from "./FusionChart";
import type { SingleSeries } from "./chart-data";

interface Props {
  dataSource: SingleSeries;
  height?: number;
}

export default function ColumnChart({ dataSource, height = 400 }: Props) {
  const chart = useRef<InstanceType<typeof FusionCharts> | null>(null);

  return (
    <ReactFC type="column2d" width="100%" height={height} dataFormat="json" dataSource={dataSource}
      onRender={(instance: InstanceType<typeof FusionCharts>) => { chart.current = instance; }} />
  );
}
```

`FusionChart.js` is the file that connects React and the library. [React](/docs/frameworks/react) has it.
:::

::: angular
In Angular, an event carries the arguments in `dataObj`. Tell the compiler what is in it:

```ts
onClick(event: { dataObj: object }) {
  const { categoryLabel, value } = event.dataObj as { categoryLabel: string; value: number };
  console.log(categoryLabel, value);
}
```
:::

::: vue
In Vue, add one line to `fusioncharts.d.ts`:

```ts
declare module "vue-fusioncharts";
```
:::

## Common problems

| What the compiler says | What to do |
| --- | --- |
| "Could not find a declaration file for module 'fusioncharts/core'" | Add `fusioncharts.d.ts`, and check that `tsconfig.json` includes it |
| "Module 'fusioncharts' can only be default-imported using the 'esModuleInterop' flag" | Set `esModuleInterop: true` in `tsconfig.json` |
| "Argument of type 'number' is not assignable to parameter of type 'string'" | The types are narrower than the library. Add `fusioncharts-more.d.ts`, or pass the value as text |
| "'ReactFC' cannot be used as a JSX component" | Add `declare module "react-fusioncharts";` to `fusioncharts.d.ts` |
| "'args' is possibly 'undefined'" | Write `args as PlotEvent`, with an interface of your own |
| It compiles and the chart stays empty | `dataSource` accepts anything. Give it the type `SingleSeries` or `MultiSeries`, and compile again |

## Related

```tiles
- [Installation](/docs/getting-started/quick-start) The imports, and what each one holds.
- [Events](/docs/interactivity/events) The fields behind each event.
- [Data format](/docs/data/format) The shape of the data for each chart.
- [Testing](/docs/advanced/testing) Find mistakes that types can't find.
```
