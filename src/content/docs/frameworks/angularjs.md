---
title: AngularJS
line: FusionCharts in an app on the first Angular
search: AngularJS charts with a single directive
description: Add FusionCharts to an app on AngularJS, the first Angular, with one directive that follows your controller.
---

The `ng-fusioncharts` module adds a `fusioncharts` directive to AngularJS. You put the directive on a `div`, and bind it to the data in your controller. When the data changes, the chart on the page changes too.

This guide is for AngularJS 1, the version with `$scope` and `ng-controller`. If your components have a `@Component` decorator, read [Angular](/docs/frameworks/angular) instead.

In this example, the buttons change the `type` attribute:

```js example title="Solar eclipses in each half-century" height=400 try="Chart = type: mscolumn2d|stackedcolumn2d|msbar2d"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar eclipses in each half-century",
      paletteColors: "#8A6EFF,#F0722A,#1FBD87",
    },
    categories: [
      { category: [{ label: "1851-1900" }, { label: "1901-1950" }, { label: "1951-2000" }, { label: "2001-2050" }] },
    ],
    dataset: [
      { seriesName: "Total", data: [{ value: 32 }, { value: 36 }, { value: 35 }, { value: 32 }] },
      { seriesName: "Annular", data: [{ value: 40 }, { value: 37 }, { value: 36 }, { value: 37 }] },
      { seriesName: "Hybrid", data: [{ value: 5 }, { value: 4 }, { value: 2 }, { value: 6 }] },
    ],
  },
}
```

## Before you start

You need no build step, because the page loads everything with script tags. You don't need a license key either. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Write the page

Make an `index.html`, and bind `dataSource` with `{{ }}`:

```html title="index.html"
<!doctype html>
<html lang="en">
  <body ng-app="eclipses" ng-controller="Eclipses as vm">
    <select ng-model="vm.kind" ng-options="kind for kind in vm.kinds" ng-change="vm.show()"></select>

    <div
      fusioncharts
      type="column2d"
      width="100%"
      height="400"
      dataFormat="json"
      dataSource="{{ vm.dataSource }}"
      fcevent-dataplotclick="vm.pick(event, args)"
    ></div>
    <p>{{ vm.picked }}</p>

    <script src="https://cdn.jsdelivr.net/npm/angular/angular.min.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/angularjs-fusioncharts/dist/angular-fusioncharts.min.js"></script>
    <script src="app.js"></script>
  </body>
</html>
```

Keep the order of the scripts: AngularJS first, and the module after FusionCharts and its theme.

### 2. Write the controller

Add `ng-fusioncharts` to the list of your app's modules, and put the data source in the controller:

```js title="app.js"
const PERIODS = ["1851-1900", "1901-1950", "1951-2000", "2001-2050"];
const COUNTS = { Total: [32, 36, 35, 32], Annular: [40, 37, 36, 37], Hybrid: [5, 4, 2, 6] };

angular.module("eclipses", ["ng-fusioncharts"]).controller("Eclipses", [
  "$scope",
  function ($scope) {
    const vm = this;
    vm.kinds = Object.keys(COUNTS);
    vm.kind = "Total";

    vm.show = () => {
      vm.dataSource = {
        chart: { theme: "nova-light", caption: `${vm.kind} solar eclipses` },
        data: PERIODS.map((label, i) => ({ label, value: COUNTS[vm.kind][i] })),
      };
    };
    vm.show();

    vm.pick = (event, args) => {
      $scope.$apply(() => {
        vm.picked = args.categoryLabel;
      });
    };
  },
]);
```

`dataSource` holds everything the chart shows. Its `chart` part has the settings, and `data` has one entry for each column.

### 3. Open the page

Open `index.html` in a browser. You should see four columns under the title "Total solar eclipses". Pick another kind of eclipse, and the columns move. If you don't see the chart, look at the [common problems](#common-problems).

With a bundler, install `angularjs-fusioncharts` from npm next to `angular` and `fusioncharts`.

## Attributes

| Attribute | What it takes |
| --- | --- |
| `type` | The kind of chart, such as `"column2d"` |
| `width`, `height` | A number of pixels, or a text such as `"100%"` |
| `dataFormat` | `"json"` for an object, `"jsonurl"` for an address |
| `dataSource` | The settings and the data, inside `{{ }}` |
| `datasource-dt` | The same, as a name without `{{ }}` |
| `chart`, `data` | The two parts of the data source, each inside `{{ }}` |
| `fcevent-...` | A function to run when something happens |
| `initialized` | A function that gets the chart object |

### Bind the parts one by one

Give the parts of the data source attributes of their own when the settings stay the same and only the rows change:

```html
<div fusioncharts type="column2d" width="100%" height="400" dataFormat="json"
  chart="{{ vm.settings }}" data="{{ vm.rows }}"></div>
```

These parts work in the same way, with their names in small letters:

- `categories`
- `dataset`
- `trendlines`
- `colorrange`

### Bind a long list without braces

Braces turn your data into text and back on every change. For a long list, bind the object itself with `datasource-dt`:

```html
<div fusioncharts type="line" width="100%" height="400" dataFormat="json" datasource-dt="vm.dataSource"></div>
```

The chart follows changes inside the object too. FusionStock needs this form, because its data table can't become text.

## Change the data

Set `vm.dataSource` to a new object, as `vm.show` does in [step 2](#2-write-the-controller), and the chart moves to the new values. You can also change a value in place, such as `vm.dataSource.data[0].value = 40`.

## Change the type or the theme

Types and themes are values, as your data is. Keep them in the controller, and bind them with `{{ }}`:

```html
<button ng-click="vm.type = 'bar2d'">Bars</button>
<button ng-click="vm.dataSource.chart.theme = 'nova-dark'">Dark</button>

<div fusioncharts type="{{ vm.type }}" width="100%" height="400" dataFormat="json"
  dataSource="{{ vm.dataSource }}"></div>
```

- **A theme** needs its file on the page before you name it.
- **A type** can change freely when both types read the same shape of data. If the shape differs, set both in the same function.
- **A size** changes in the same way, with `{{ }}` in `width` or `height`.

## Load data from your server

Get the rows with `$http`:

```js
$http.get("/api/visitors").then(({ data: rows }) => {
  vm.dataSource = {
    chart: { theme: "nova-light", caption: "Visitors" },
    data: rows.map(({ month, count }) => ({ label: month, value: count })),
  };
});
```

Draw the chart once they are there, with `ng-if`:

```html
<div ng-if="vm.dataSource">
  <div fusioncharts type="column2d" width="100%" height="400" dataFormat="json" dataSource="{{ vm.dataSource }}"></div>
</div>
```

Keep the `ng-if`. The directive looks at `dataSource` when it starts, and follows it only when something is there. Without the `ng-if`, the chart says "No data to display" and stays that way.

If your server returns a finished data source, use `dataFormat="jsonurl"` and give the address as `dataSource`. See [data from a URL](/docs/data/from-a-url).

## Handle events

Write `fcevent-` and the event's name in small letters. Inside the attribute, `event` is the event and `args` holds the details:

```html
<div fusioncharts type="column2d" width="100%" height="400" dataFormat="json" dataSource="{{ vm.dataSource }}"
  fcevent-dataplotrollover="vm.show(args)" fcevent-dataplotrollout="vm.hide()"></div>
```

`args` tells you what the reader touched. For a column, `categoryLabel` is its name and `dataValue` its number. [Events](/docs/interactivity/events) lists every name.

Wrap your change in `$scope.$apply`, as `vm.pick` does in [step 2](#2-write-the-controller). A chart event happens outside AngularJS, so without `$apply` the page doesn't show the change until something else happens.

To start or stop listening later, call `addEventListener` and `removeEventListener` on the chart object.

## Reach the chart object

Methods, such as [`exportChart`](/docs/export/in-the-browser), belong to the chart object. Keep the object when the chart is ready:

```html
<div fusioncharts type="column2d" width="100%" height="400" dataFormat="json"
  dataSource="{{ vm.dataSource }}" initialized="vm.chart = chart"></div>
<button ng-click="vm.chart.exportChart({ exportFormat: 'png' })">Save as PNG</button>
```

`exportChart` works only with `exportEnabled: 1` in the chart's settings.

Don't show `vm.chart` in a template and don't watch it. It is a large object, and AngularJS would look through all of it.

AngularJS removes the chart together with its element.

## Draw several charts

Use the directive as many times as you like. `ng-repeat` can be on the same `div`:

```html
<div ng-repeat="region in vm.regions track by region.id"
  fusioncharts type="line" width="100%" height="200" dataFormat="json" dataSource="{{ region.dataSource }}"></div>
```

Build each `dataSource` in the controller and keep it with its region. To let one chart steer another, change the second one's data in the click handler of the first.

## Draw other kinds of charts

With script tags, `fusioncharts.js` loads the other parts by itself when a chart needs them. With a bundler, import each part and call it with `FusionCharts`. See [which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart), and [data format](/docs/data/format) for the shape of data it reads.

## Draw a time series

A FusionStock chart reads its rows from a data table, which you make from your rows and a schema. Make the table in the controller:

```js
const schema = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

vm.daylight = {
  data: new FusionCharts.DataStore().createDataTable(rows, schema),
  chart: { theme: "nova-light" },
  caption: { text: "Daylight in Tromsø" },
  yAxis: [{ plot: "Daylight", title: "Hours of daylight" }],
};
```

Bind the data source with `datasource-dt`:

```html
<div fusioncharts type="timeseries" width="100%" height="440" dataFormat="json" datasource-dt="vm.daylight"></div>
```

For new rows, make a new table and set it as `vm.daylight.data`. [Your first time series](/docs/fusionstock/first-chart) explains the schema.

## Common problems

| What you see | What to do |
| --- | --- |
| "Unknown provider" or "module is not available" | `ng-fusioncharts` isn't in your module's list, or its file loaded before AngularJS |
| Nothing at all | The `fusioncharts` attribute is missing from the `div`, or `dataSource` has no `{{ }}` |
| "No data to display." though the data arrived | The directive started before the data was there. Add `ng-if` |
| A click changes your value, but not the page | Use `$scope.$apply` |
| "Chart type not supported." | Check the spelling of the type. With a bundler, check that its part is imported too |
| The page gets slow with a long list | Bind the object with `datasource-dt` in place of `{{ }}` |

## Related

```tiles
- [Angular](/docs/frameworks/angular) The component for today's Angular.
- [Update data](/docs/data/update) What happens when the data changes.
- [Events](/docs/interactivity/events) Every event and what it tells you.
- [Data format](/docs/data/format) The shape each kind of chart needs.
```
