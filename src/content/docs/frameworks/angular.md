---
title: Angular
line: FusionCharts in an Angular app
search: Angular charts that follow your signals
description: Add FusionCharts to an Angular app with the angular-fusioncharts component, and keep each chart in step with your signals.
---

`angular-fusioncharts` is an Angular component, `<fusioncharts>`, that draws every kind of chart. You bind the chart's type and data to it. When a binding changes, the component updates the chart that is already on the page.

Another page fits better in these cases:

- **Your app uses `$scope` and `ng-controller`.** That is the first Angular. See [AngularJS](/docs/frameworks/angularjs).
- **Your page has no Angular.** Call the library yourself, as in [JavaScript](/docs/frameworks/javascript).

In this example, the buttons change the `type` binding:

```js example title="The largest optical telescopes" height=400 try="Chart = type: bar2d|column2d"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest optical telescopes",
      subCaption: "Width of the main mirror",
      numberSuffix: " m",
      showValues: 1,
      yAxisMaxValue: 12,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE",
    },
    data: [
      { label: "SALT", value: 11 },
      { label: "Hobby-Eberly", value: 11 },
      { label: "Canarias", value: 10.4 },
      { label: "Keck", value: 10 },
      { label: "Subaru", value: 8.2 },
      { label: "Gemini", value: 8.1 },
    ],
  },
}
```

Both types read the same `data`, so nothing else changes. Under **Code**, the Angular tab shows the whole component.

## Before you start

- Install Node.js.
- Check your Angular version. `npm info angular-fusioncharts peerDependencies` prints the versions that the latest package takes.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make an app

Skip this step if you have an Angular app. Run `npx @angular/cli new my-charts` and open the new folder.

### 2. Install the packages

`fusioncharts` holds the charts, and `angular-fusioncharts` holds the component.

```bash tab="npm"
npm install fusioncharts angular-fusioncharts
```

```bash tab="pnpm"
pnpm add fusioncharts angular-fusioncharts
```

```bash tab="yarn"
yarn add fusioncharts angular-fusioncharts
```

### 3. Declare the types

The separate files of FusionCharts have no types, and a new Angular project asks for them. Add this file:

```ts title="src/fusioncharts.d.ts"
declare module "fusioncharts/*";
```

### 4. Connect the component to FusionCharts

Hand the library to `fcRoot`, followed by each part your app uses. This file adds the common charts and one theme:

```ts title="src/app/charts.ts"
import { FusionChartsModule } from "angular-fusioncharts";
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionChartsModule.fcRoot(FusionCharts, Charts, NovaLightTheme);

export { FusionCharts, FusionChartsModule };
```

`fcRoot` runs once, when the file is first imported. Import `FusionChartsModule` from this file everywhere.

### 5. Draw the chart

```ts title="src/app/app.ts"
import { Component } from "@angular/core";
import { FusionChartsModule } from "./charts";

@Component({
  selector: "app-root",
  imports: [FusionChartsModule],
  template: `
    <fusioncharts type="bar2d" width="100%" height="400" dataFormat="json" [dataSource]="dataSource"></fusioncharts>
  `,
})
export class App {
  dataSource = {
    chart: { theme: "nova-light", caption: "The largest optical telescopes", numberSuffix: " m" },
    data: [
      { label: "SALT", value: 11 },
      { label: "Canarias", value: 10.4 },
      { label: "Keck", value: 10 },
      { label: "Subaru", value: 8.2 },
    ],
  };
}
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has one entry for each bar. Keep the square brackets around `[dataSource]`. Without them, Angular passes the word and not your object.

### 6. Run the app

Run `npm start` and open `http://localhost:4200`. You should see four bars under the title "The largest optical telescopes". If you don't, look at the [common problems](#common-problems).

### In an app with modules

If your app has an `app.module.ts`, add `FusionChartsModule` to the `imports` of the module, and not of the component:

```ts title="src/app/app.module.ts"
import { NgModule } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { App } from "./app";
import { FusionChartsModule } from "./charts";

@NgModule({
  declarations: [App],
  imports: [BrowserModule, FusionChartsModule],
  bootstrap: [App],
})
export class AppModule {}
```

A component you declare in a module has `standalone: false` in its `@Component`, and no `imports` of its own.

## Inputs

| Input | What it takes |
| --- | --- |
| `type` | The kind of chart, such as `"bar2d"` |
| `width`, `height` | A text, such as `"100%"` or `"400"` |
| `[dataSource]` | The settings and the data |
| `dataFormat` | `"json"` for an object, `"jsonurl"` for an address |
| `[events]` | Functions to run when something happens |
| `[link]` | How a [drill-down](/docs/interactivity/drill-down) chart looks |
| `[chartConfig]` | All of these in one object |

The chart follows the first three rows of the table. It reads all other inputs once, when it is first drawn, so a later change to `events` or `link` has no effect. [Component props](/docs/api/components) has the full list.

The types of the component call `events` and `link` texts. A new Angular project checks its templates, so give each field the type `any`, as in `events: any = { ... }`. Without it, the build stops.

`type` has to be there from the start. If it is empty when the component appears, no chart is made, now or later. Wrap the element in `@if` when the type arrives late.

## Change the data

Keep your data in signals, and build the data source from them with `computed`. When a signal changes, the chart moves to the new values. This component draws the telescopes above a size, and writes the name of the bar you click:

```ts title="telescopes.ts"
import { Component, computed, signal } from "@angular/core";
import { FusionChartsModule } from "./charts";

const TELESCOPES = [
  { name: "SALT", mirror: 11 },
  { name: "Canarias", mirror: 10.4 },
  { name: "Keck", mirror: 10 },
  { name: "Subaru", mirror: 8.2 },
];

@Component({
  selector: "app-telescopes",
  imports: [FusionChartsModule],
  template: `
    <button type="button" (click)="atLeast.set(0)">All</button>
    <button type="button" (click)="atLeast.set(10)">10 m and more</button>
    <fusioncharts
      type="bar2d"
      width="100%"
      height="400"
      dataFormat="json"
      [dataSource]="dataSource()"
      (dataplotClick)="pick($event)"
    ></fusioncharts>
    <p>{{ picked() }}</p>
  `,
})
export class Telescopes {
  atLeast = signal(0);
  picked = signal("");

  dataSource = computed(() => ({
    chart: { theme: "nova-light", caption: "The largest optical telescopes", numberSuffix: " m" },
    data: TELESCOPES.filter(({ mirror }) => mirror >= this.atLeast()).map(({ name, mirror }) => ({ label: name, value: mirror })),
  }));

  pick(event: any) {
    this.picked.set(event.dataObj.categoryLabel);
  }
}
```

Keep the brackets in `dataSource()`, because the template reads a signal.

Don't build the data source in a method or a getter that the template calls. That hands over a new object, and redraws the chart, each time Angular checks the page. `computed` returns the same object until a value in it changes.

## Change the type or the theme

Types and themes are values, as your data is. Keep them in signals, and bind them:

```html
<fusioncharts [type]="type()" width="100%" height="400" dataFormat="json" [dataSource]="dataSource()"></fusioncharts>
```

- **A theme** has to be in `fcRoot` before you name it.
- **A type** can change freely when both types read the same shape of data. If the shape differs, change both signals in the same handler.

## Load data from your server

Get the rows with `HttpClient`, and draw the chart once they are there:

```ts title="visitors.ts"
import { HttpClient } from "@angular/common/http";
import { Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FusionChartsModule } from "./charts";

interface Row {
  month: string;
  count: number;
}

@Component({
  selector: "app-visitors",
  imports: [FusionChartsModule],
  template: `
    @if (rows()) {
      <fusioncharts type="column2d" width="100%" height="400" dataFormat="json" [dataSource]="dataSource()"></fusioncharts>
    } @else {
      <div style="height: 400px">Loading</div>
    }
  `,
})
export class Visitors {
  rows = toSignal(inject(HttpClient).get<Row[]>("/api/visitors"));

  dataSource = computed(() => ({
    chart: { theme: "nova-light", caption: "Visitors" },
    data: (this.rows() ?? []).map(({ month, count }) => ({ label: month, value: count })),
  }));
}
```

- `rows()` is `undefined` until the rows arrive. The placeholder has the height of the chart, so the page doesn't jump when the chart takes its place.
- `HttpClient` needs `provideHttpClient()` among the providers of your app.

If your server returns a finished data source, bind its address with `dataFormat="jsonurl"`. See [data from a URL](/docs/data/from-a-url).

## Handle events

Every chart event is an output of the component. The names are those of the [events page](/docs/interactivity/events), with one difference: write `dataplot` with a small p, as in `(dataplotClick)`.

```html
<fusioncharts
  type="bar2d"
  [dataSource]="dataSource()"
  (dataplotClick)="pick($event)"
  (dataplotRollOver)="hovered.set($event.dataObj.displayValue)"
  (dataplotRollOut)="hovered.set('')"
></fusioncharts>
```

The handler gets one object. Its `eventObj` is the event, and `dataObj` holds the details. For a bar, `categoryLabel` is its name and `dataValue` its number.

Set a signal in the handler, and not a plain field. FusionCharts works outside Angular's zone, so a mouse move over a chart doesn't make Angular check your whole page. A signal tells Angular about a change, and a plain field doesn't.

FusionStock has events that are not among the outputs. Pass functions for those in `[events]`. They work as in plain JavaScript.

## Reach the chart object

Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. Keep the object when the `initialized` output hands it to you:

```ts
@Component({
  selector: "app-export",
  imports: [FusionChartsModule],
  template: `
    <button type="button" (click)="chart.exportChart({ exportFormat: 'png' })">Save as PNG</button>
    <fusioncharts type="bar2d" width="100%" height="400" dataFormat="json" [dataSource]="dataSource" (initialized)="chart = $event.chart"></fusioncharts>
  `,
})
export class ExportButton {
  chart: any;
  dataSource = {
    chart: { theme: "nova-light", caption: "Visitors", exportEnabled: 1 },
    data: rows,
  };
}
```

- `exportChart` works only with `exportEnabled: 1` in the chart's settings, which also adds a menu to the chart.
- `initialized` runs before the chart is drawn. For a method that needs the finished drawing, wait for `(renderComplete)`.
- To start listening while the chart is on the page, call `chart.addEventListener()`.

Angular removes the chart together with the component.

## Draw several charts

Use the element as many times as you like. To let one chart steer another, set a signal when a reader clicks the first, and read it in the `computed` of the second. See [dashboards](/docs/dashboards/overview).

## Draw other kinds of charts

`Charts` holds the common charts, such as columns and pies. Other charts live in parts of their own. Import the part and add it to `fcRoot`:

```ts title="src/app/charts.ts"
import TimeSeries from "fusioncharts/timeseries";
import Widgets from "fusioncharts/widgets";

FusionChartsModule.fcRoot(FusionCharts, Charts, TimeSeries, Widgets, NovaLightTheme);
```

See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart), and [data format](/docs/data/format) for the shape of data it reads.

## Draw a time series

A FusionStock chart reads its rows from a data table, which you make from your rows and a schema. Make the table inside `computed`, so a new one is made only when the rows change:

```ts title="daylight.ts"
import { Component, computed, input } from "@angular/core";
import { FusionCharts, FusionChartsModule } from "./charts";

const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

@Component({
  selector: "app-daylight",
  imports: [FusionChartsModule],
  template: `
    <fusioncharts type="timeseries" width="100%" height="440" dataFormat="json" [dataSource]="dataSource()"></fusioncharts>
  `,
})
export class Daylight {
  rows = input.required<[string, number][]>();

  dataSource = computed(() => ({
    data: new FusionCharts.DataStore().createDataTable(this.rows(), schema),
    chart: { theme: "nova-light" },
    caption: { text: "Daylight in Tromsø" },
    yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
  }));
}
```

Each row is an array, such as `["2026-03-20", 12.3]`, with the oldest row first. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Render on a server

A chart needs a browser. If your app renders on the server, put the component with the chart in a `@defer` block. Angular leaves the block out on the server and loads it in the browser.

```html
@defer {
  <app-telescopes />
} @placeholder {
  <div style="height: 400px"></div>
}
```

The block also moves FusionCharts into a file of its own, which the browser loads after the page. For that, use the component only inside `@defer` blocks, and don't import `charts.ts` in `main.ts`.

## A finished app to start from

One Angular signal holds the year in this app. The chart and the text beside it both follow that signal. Take every file from the Code tab.

```integration angular
```

## Common problems

| What you see | What to do |
| --- | --- |
| "Could not find a declaration file for module" | Add the `fusioncharts.d.ts` file from [step 3](#3-declare-the-types) |
| "'fusioncharts' is not a known element" | Add `FusionChartsModule` to the component's `imports`, or to the module that declares it |
| "Chart type not supported." | Add the part with your chart to `fcRoot`. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) |
| A type error on `height` | It takes a text. Write `height="400"`, or `[height]="'400'"` |
| The chart disappears when its type and its size change at the same moment | Write `[type]` before `[width]` and `[height]` in the template. The component works through them in that order |
| You pushed a row into a signal's list, and the chart didn't move | A signal reports only a new value. Write `rows.update((rows) => [...rows, row])` |
| The chart redraws when nothing has changed | The template calls a method that builds the data source. Use `computed` |
| Text next to the chart is late after a click | The handler sets a plain field. Use a signal |
| npm stops with "unable to resolve dependency tree" | The latest package needs a newer Angular. Update Angular, or install an older release of `angular-fusioncharts` |

## Related

```tiles
- [Update data](/docs/data/update) What happens when the data changes.
- [Drill down](/docs/interactivity/drill-down) Open a second chart from a click.
- [AngularJS](/docs/frameworks/angularjs) For apps on the first Angular.
```
