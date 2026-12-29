---
title: Ember
line: FusionCharts in an Ember app
search: Ember charts that follow tracked fields
description: Add FusionCharts to an Ember app with one short modifier that keeps each chart in step with your tracked fields.
---

To draw FusionCharts in Ember, you write one modifier of about twenty lines. It draws a chart in a `div` of your template. When your tracked data changes, the chart on the page changes too.

If your app already uses the `ember-fusioncharts` addon, go to [Use the older addon](#use-the-older-addon).

In this example, the buttons change the `type` that the modifier gets:

```js example title="The kākāpō comes back" height=380 try="Chart = type: column2d|bar2d|area2d"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The kākāpō comes back",
      subCaption: "Birds after the breeding season",
      showValues: 1,
      paletteColors: "#1FBD87,#8A6EFF,#F0722A,#3E92F0",
    },
    data: [
      { label: "1995", value: 51 },
      { label: "2019", value: 213 },
      { label: "2022", value: 252 },
      { label: "2026", value: 325 },
    ],
  },
}
```

## Before you start

- Install Node.js.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make an app

Skip this step if you have an Ember app. Run `npx ember-cli@latest new my-app` and open the new folder.

### 2. Install the packages

`fusioncharts` holds the charts, and `ember-modifier` holds the base class of the modifier.

```bash tab="npm"
npm install fusioncharts ember-modifier
```

```bash tab="pnpm"
pnpm add fusioncharts ember-modifier
```

```bash tab="yarn"
yarn add fusioncharts ember-modifier
```

### 3. Write the modifier

`modify` runs once at the start, and again each time an argument changes:

```js title="app/modifiers/fusion-chart.js"
import { registerDestructor } from "@ember/destroyable";
import Modifier from "ember-modifier";
import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import NovaLightTheme from "fusioncharts/themes/fusioncharts.theme.nova-light";

Charts(FusionCharts);
NovaLightTheme(FusionCharts);

export default class FusionChart extends Modifier {
  modify(element, _, { type, dataSource, events }) {
    if (this.chart) {
      if (this.chart.chartType() !== type) this.chart.chartType(type);
      this.chart.setChartData(dataSource, "json");
      return;
    }
    this.chart = new FusionCharts({ type, renderAt: element, width: "100%", height: "100%", dataFormat: "json", dataSource, events });
    this.chart.render();
    registerDestructor(this, () => this.chart.dispose());
  }
}
```

- On the first run, there is no chart yet. The code makes one, and `registerDestructor` removes it when the element leaves the page.
- On later runs, `this.chart` is there, and the code hands it the new type and data.

Start the imports with `fusioncharts/fusioncharts.`, which is the form that Ember's build tool reads. The shorter form on other pages, such as `fusioncharts/widgets`, doesn't work with it.

### 4. Draw the chart

Build the data source in a getter from your tracked fields:

```gjs title="app/components/kakapo.gjs"
import { on } from "@ember/modifier";
import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import fusionChart from "../modifiers/fusion-chart";

const COUNTS = [
  { year: 1995, birds: 51 },
  { year: 2019, birds: 213 },
  { year: 2022, birds: 252 },
  { year: 2026, birds: 325 },
];

export default class Kakapo extends Component {
  @tracked since = 1995;
  @tracked picked = "";

  events = {
    dataPlotClick: (event, args) => (this.picked = args.categoryLabel),
  };

  get dataSource() {
    return {
      chart: { theme: "nova-light", caption: "The kākāpō comes back" },
      data: COUNTS.filter(({ year }) => year >= this.since).map(({ year, birds }) => ({ label: String(year), value: birds })),
    };
  }

  recent = () => (this.since = 2019);

  <template>
    <button type="button" {{on "click" this.recent}}>Since 2019</button>
    <div style="height: 380px" {{fusionChart type="column2d" dataSource=this.dataSource events=this.events}}></div>
    <p>{{this.picked}}</p>
  </template>
}
```

Give the `div` a height, because the chart fills it. If your app keeps templates in files of their own, use the modifier by its file name: `{{fusion-chart type="column2d" dataSource=this.dataSource}}`.

### 5. Run the app

Put the component on a page, and run `npm start`. You should see four columns under the title "The kākāpō comes back". If you don't, look at the [common problems](#common-problems).

## Arguments

These are the arguments of the modifier you wrote:

| Argument | What it takes |
| --- | --- |
| `type` | The kind of chart, such as `"column2d"` |
| `dataSource` | The settings in `chart`, and the data |
| `events` | Functions to run when something happens. Read once, when the chart is made |

The size comes from the element. When you change its height, the chart follows.

## Change the data

Change a tracked field that the getter reads. In the component from [step 4](#4-draw-the-chart), the button sets `since`, and the chart moves to the new values. For a tracked list, assign a new list, because Ember doesn't see a change inside the old one.

## Change the type or the theme

Types and themes are values, as your data is. Keep them in tracked fields:

```gjs
@tracked dark = false;
@tracked type = "column2d";

get dataSource() {
  return {
    chart: { theme: this.dark ? "nova-dark" : "nova-light", caption: "The kākāpō comes back" },
    data: this.rows,
  };
}

<template>
  <div style="height: 380px" {{fusionChart type=this.type dataSource=this.dataSource}}></div>
</template>
```

- **A theme** has to be in the modifier before you name it. Import `nova-dark` there and call it with `FusionCharts`, as the file does with the light one.
- **A type** can change freely when both types read the same shape of data. If the shape differs, change both in the same action.

## Load data from your server

Load the rows in the route's `model`. Ember waits for them before it draws the page:

```js title="app/routes/birds.js"
import Route from "@ember/routing/route";

export default class BirdsRoute extends Route {
  async model() {
    const response = await fetch("/api/birds");
    return response.json(); // [{ year: 1995, birds: 51 }, ...]
  }
}
```

Pass the rows to your component, and build the data source from `this.args.rows`:

```js
// In the component, @rows comes from the route's template.
get dataSource() {
  return {
    chart: { theme: "nova-light", caption: "The kākāpō comes back" },
    data: this.args.rows.map(({ year, birds }) => ({ label: String(year), value: birds })),
  };
}
```

If your server returns a finished data source, pass the answer to the modifier as it is.

## Handle events

Pass an object of functions in `events`. Each function gets the event and an object with the details:

```js
events = {
  dataPlotRollOver: (event, args) => (this.hovered = `${args.categoryLabel}: ${args.displayValue}`),
  dataPlotRollOut: () => (this.hovered = ""),
};
```

`args` tells you what the reader touched. For a column, `categoryLabel` is its name and `displayValue` its value as text. [Events](/docs/interactivity/events) lists every name.

Write `events` as a field and not as a getter, because the modifier reads it once. Arrow functions keep `this`, so a handler can set your tracked fields. To start or stop listening later, call `addEventListener` and `removeEventListener` on the chart object.

## Reach the chart object

Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. Every event carries the object in `event.sender`, so keep it when the chart is drawn:

```js
events = {
  renderComplete: (event) => (this.chart = event.sender),
};

save = () => this.chart.exportChart({ exportFormat: "png" });
```

`exportChart` works only with `exportEnabled: 1` in the chart's settings. Don't mark `chart` with `@tracked`, because nothing in the template depends on it.

## Draw other kinds of charts

`Charts` holds the common charts, such as columns and pies. Other charts live in parts of their own. Import the part in the modifier and call it with `FusionCharts`:

```js title="app/modifiers/fusion-chart.js"
import TimeSeries from "fusioncharts/fusioncharts.timeseries";
import Widgets from "fusioncharts/fusioncharts.widgets";

TimeSeries(FusionCharts);
Widgets(FusionCharts);
```

See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart), and [data format](/docs/data/format) for the shape of data it reads.

## Draw a time series

A FusionStock chart reads its rows from a data table, which you make from your rows and a schema. Make the table in the getter, and add `@cached`, so a new one is made only when the rows change:

```js
import { cached } from "@glimmer/tracking";
import FusionCharts from "fusioncharts";

@cached
get dataSource() {
  return {
    data: new FusionCharts.DataStore().createDataTable(this.args.rows, SCHEMA),
    chart: { theme: "nova-light" },
    caption: { text: "Daylight in Tromsø" },
    yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
  };
}
```

`SCHEMA` names the columns of your rows. [Your first time series](/docs/fusionstock/first-chart) explains it.

## Render on a server

A chart needs a browser. If your app renders on a server, for example with FastBoot, load FusionCharts [in the browser only](/docs/advanced/server-rendering#without-a-framework-helper).

## Use the older addon

`ember-fusioncharts` is a component for classic Ember apps, on Ember 3 and older. It reaches its element through `this.$()`, which Ember 4 removed. On a later release, and in a new app, use the modifier. The modifier follows your tracked data by itself.

The addon reads FusionCharts from the page, so load the files in `ember-cli-build.js`:

```js title="ember-cli-build.js"
app.import("node_modules/fusioncharts/fusioncharts.js");
app.import("node_modules/fusioncharts/fusioncharts.charts.js");
app.import("node_modules/fusioncharts/themes/fusioncharts.theme.nova-light.js");
```

Then use the component in a template, and pass each option by its name:

```hbs
{{fusioncharts-xt type=type width="100%" height=400 dataFormat="json" dataSource=dataSource events=events}}
```

The addon follows new values of these options, and removes the chart with the component. It needs jQuery in your app, with Ember's jQuery integration turned on:

```bash
ember install @ember/jquery
ember install @ember/optional-features
ember feature:enable jquery-integration
```

## A finished app to start from

Pick a year in this app to see which country grew the most. Take every file from the Code tab.

```integration ember
```

## Common problems

| What you see | What to do |
| --- | --- |
| The chart is invisible | The element has no height |
| A change doesn't reach the chart | The field isn't `@tracked`, or you changed something inside an array. Assign a new array |
| "Chart type not supported." | The part with your chart isn't added in the modifier. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) |
| A click handler uses old values | You made `events` again after the chart was drawn. Keep one object, and read tracked fields inside the function |
| "document is not defined" | The app renders on a server. See [Render on a server](#render-on-a-server) |

## Related

```tiles
- [Update data](/docs/data/update) What happens when the data changes.
- [Events](/docs/interactivity/events) Every event and what it tells you.
- [Install FusionCharts](/docs/getting-started/quick-start) Which parts to load for which chart.
```
