---
title: Ruby on Rails
line: FusionCharts in a Rails app
search: Rails charts from Active Record rows
description: Add FusionCharts to a Rails app with one Stimulus controller that draws your Active Record rows and works with Turbo.
---

In a Rails app, Active Record gets the rows, and FusionCharts draws them in the browser. The view writes the rows on an element, and one Stimulus controller draws a chart in it. You write that controller once and use it for every chart.

Stimulus fits because Turbo changes pages without loading them again. A script that runs once draws its chart only on the first page. A Stimulus controller runs each time its element comes onto the page, and cleans up when the element leaves.

If your app already uses the Ruby classes from the FusionCharts download, go to [Use the Ruby classes](#use-the-ruby-classes).

The example shows the chart you will draw. The buttons change its type, and the rows stay the same:

```js example title="Hours of sleep a day" height=400 try="Chart = type: bar2d|column2d"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hours of sleep a day",
      showValues: 1,
      yAxisMaxValue: 24,
      numDivLines: 3,
      paletteColors: "#8A6EFF,#3E92F0,#12C0DE,#1FBD87,#C99A1E,#F0722A,#F0507A",
    },
    data: [
      { label: "Little brown bat", value: 19.9 },
      { label: "Giant armadillo", value: 18.1 },
      { label: "Owl monkey", value: 17 },
      { label: "Human", value: 8 },
      { label: "Asian elephant", value: 3.9 },
      { label: "Donkey", value: 3.1 },
      { label: "Horse", value: 2.9 },
    ],
  },
}
```

## Before you start

- You need a Rails app with Stimulus and import maps, which a new Rails app has.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Make the model

```bash
bin/rails generate model Animal name:string sleep:decimal
bin/rails generate controller Animals index
bin/rails db:migrate
```

Add a few rows in `bin/rails console`:

```ruby
Animal.create!([
  { name: "Little brown bat", sleep: 19.9 },
  { name: "Human", sleep: 8 },
  { name: "Horse", sleep: 2.9 }
])
```

### 2. Load FusionCharts

Add the scripts to the layout, above the import map:

```html title="app/views/layouts/application.html.erb"
<%= javascript_include_tag "https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js", defer: true %>
<%= javascript_include_tag "https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js", defer: true %>
<%= javascript_importmap_tags %>
```

Keep this order. All of these tags wait for the page and then run from top to bottom, so FusionCharts is there before your controllers start.

### 3. Write the Stimulus controller

Make the file with `bin/rails generate stimulus chart`, and fill it:

```js title="app/javascript/controllers/chart_controller.js"
import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  static values = { type: String, caption: String, rows: Array };

  connect() {
    this.chart = new FusionCharts({
      type: this.typeValue,
      renderAt: this.element,
      width: "100%",
      height: 380,
      dataFormat: "json",
      dataSource: this.source,
    });
    this.chart.render();
  }

  rowsValueChanged() {
    this.chart?.setChartData(this.source, "json");
  }

  disconnect() {
    this.chart.dispose();
    this.chart = undefined;
  }

  get source() {
    return {
      chart: { theme: "nova-light", caption: this.captionValue },
      data: this.rowsValue,
    };
  }
}
```

| Part of the controller | What it does |
| --- | --- |
| `values` | Lists what the view may set. Stimulus turns each one into the right type, so `this.rowsValue` is an array |
| `connect` | Draws the chart when the element comes onto the page, also with the back button |
| `rowsValueChanged` | Gives the chart new rows whenever that value changes |
| `disconnect` | Removes the chart and frees its memory when the element leaves |

### 4. Get the rows

Turn the rows into a list in which each entry has a `label` and a `value`:

```ruby title="app/controllers/animals_controller.rb"
class AnimalsController < ApplicationController
  def index
    @rows = Animal.order(sleep: :desc).pluck(:name, :sleep).map { |name, hours| { label: name, value: hours } }
  end
end
```

`pluck` fetches only the two columns you need, and `map` names them.

### 5. Put the element into the view

```html title="app/views/animals/index.html.erb"
<%= tag.div data: { controller: "chart", chart_type_value: "bar2d", chart_caption_value: "Hours of sleep a day", chart_rows_value: @rows } %>
```

Rails turns the array into JSON and escapes it, so any text in your data is safe there. For a second chart, write a second `tag.div`.

### 6. Open the page

Start the app with `bin/dev` or `bin/rails server`, and open `/animals/index`. You should see three bars under the title "Hours of sleep a day". If you don't, look at the [common problems](#common-problems).

## Load totals from a database

Group in the query, and the database does the counting:

```ruby
@rows = Order.group(:status).count.map { |status, total| { label: status.to_s, value: total } }
```

A table with a million orders sends back one row for each status. To group by month, use the function of your database for it. [Load data from a database](/docs/data/from-a-database#group-dates-by-month) lists them.

## Draw several series

A chart with several series reads two lists. `categories` holds the names along the axis, and `dataset` holds one entry for each series. Group by two columns, and sort the pairs into the two lists:

```ruby
counts = Order.group(:country, :status).count
countries = counts.keys.map(&:first).uniq.sort
statuses = counts.keys.map(&:last).uniq

@source = {
  categories: [{ category: countries.map { |country| { label: country } } }],
  dataset: statuses.map do |status|
    { seriesName: status, data: countries.map { |country| { value: counts.fetch([country, status], 0) } } }
  end
}
```

`counts.fetch(…, 0)` puts a zero where a pair has no orders. Without it, the later values belong to the wrong country.

Add `source: Object` to the values of the Stimulus controller, and pass a whole source on to the chart:

```js
get source() {
  return {
    chart: { theme: "nova-light", caption: this.captionValue },
    ...(this.hasSourceValue ? this.sourceValue : { data: this.rowsValue }),
  };
}
```

In the view, write `chart_source_value: @source` with a type such as `stackedcolumn2d`. [Data format](/docs/data/format) has the shape for every other kind of chart.

## Load new rows without a new page

### With a Turbo Frame

This way needs no JavaScript. Put the chart into a Turbo Frame, and let a form reload that frame:

```html title="app/views/animals/index.html.erb"
<%= form_with url: animals_index_path, method: :get, data: { turbo_frame: "sleep" } do |form| %>
  <%= form.select :at_least, [0, 5, 15] %>
  <%= form.submit "Show" %>
<% end %>

<%= turbo_frame_tag "sleep" do %>
  <%= tag.div data: { controller: "chart", chart_type_value: "bar2d", chart_caption_value: "Hours of sleep a day", chart_rows_value: @rows } %>
<% end %>
```

In the Rails controller, use the choice with `Animal.where(sleep: params.fetch(:at_least, 0).to_f..)`. Turbo replaces the element, so Stimulus removes the old chart and draws a new one. A Turbo Stream works in the same way.

### With a new value on the element

To make the bars move to their new length, keep the element and change its value. `rowsValueChanged` then gives the rows to the chart that is already there:

```js
const response = await fetch("/animals/index.json");
element.dataset.chartRowsValue = JSON.stringify(await response.json());
```

The Rails controller has to answer with JSON for this, with `respond_to` and `format.json { render json: @rows }`. [Load data from a URL](/docs/data/from-a-url) adds a text for loading and one for errors. [Live data](/docs/interactivity/live-data) has the browser side of a channel from Action Cable.

## Handle events

Add a listener at the end of `connect`. For a column, `args.categoryLabel` is its name and `args.dataValue` its number:

```js
this.chart.addEventListener("dataPlotClick", (event, args) => {
  this.dispatch("pick", { detail: { label: args.categoryLabel } });
});
```

Another controller can listen for it with `data-action="chart:pick->animals#show"`, and read the label from `event.detail.label`. That controller can open a page with `Turbo.visit`, for example. [Events](/docs/interactivity/events) lists every name.

## Open the details behind a column

Give each row a `link`, and a click opens a second chart in place of the first. See [drill-down](/docs/interactivity/drill-down).

## Draw a time series

A [FusionStock chart](/docs/fusionstock/overview) reads its rows from a data table, which you make in the browser. Rails sends each row as a plain list, such as `["2026-03-20", 12.2]`, from the oldest day to the newest:

```ruby
@rows = Daylight.order(:day).pluck(:day, :hours)
```

Make a second Stimulus controller for time series. It is the same as the first, with the type `timeseries` and this source:

```js
const SCHEMA = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Daylight", type: "number" },
];

// in the controller
get source() {
  return {
    caption: { text: this.captionValue },
    yAxis: [{ plot: "Daylight", format: { suffix: " h" } }],
    data: new FusionCharts.DataStore().createDataTable(this.rowsValue, SCHEMA),
  };
}
```

The layout stays as it is, because FusionCharts loads the part for time series by itself. [Your first time series](/docs/fusionstock/first-chart) explains the columns and the formats of dates.

## Use the Ruby classes

The FusionCharts download has Ruby classes that write the script for you, in `integrations/rubyonrails/fusioncharts-wrapper`. Use them to keep older pages running. In an app with Turbo, choose the Stimulus controller, because the script of the classes runs with the page.

Copy everything in that folder into `lib`, and make a `Fusioncharts::Chart` in the Rails controller:

```ruby
require "fusioncharts-rails"

@chart = Fusioncharts::Chart.new(
  type: "bar2d",
  renderAt: "chart",
  id: "sleep",
  width: "100%",
  height: 380,
  dataFormat: "json",
  dataSource: { chart: { theme: "nova-light", caption: "Hours of sleep a day" }, data: @rows }
)
@chart.addEvent("dataPlotClick", "onAnimalClick")
```

In the view, put the element first and the script after it:

```html
<div id="chart"></div>
<%= @chart.render %>
```

- Load FusionCharts without `defer`, because the script runs at once.
- The options are those of the [JavaScript library](/docs/api/components). `dataSource` takes a hash or a JSON text. Any other option, such as `dataEmptyMessage`, passes through as it is.
- `addEvent` names a JavaScript function on your page.
- For a time series, pass `timeSeries:` with a `Fusioncharts::TimeSeries` in place of `dataSource`.

## A finished app to start from

One Rails partial in this app draws a small chart for every country. Its pages were saved from the project's own server. Take every file from the Code tab.

```integration rails
```

## Common problems

| What you see | What to do |
| --- | --- |
| The chart shows only after a reload | The code runs once, when the first page loads. Draw in `connect`, as in [step 3](#3-write-the-stimulus-controller) |
| "FusionCharts is not defined" | The script tags are below `javascript_importmap_tags`. Move them up |
| The labels are empty | They arrived as numbers. Write `year.to_s` |
| The chart has no size | The element is in a box with no width. Give the box one, and the chart follows |
| Nothing happens, and the console is silent | The names don't match. The file `chart_controller.js` belongs to `controller: "chart"` |
| "expected value of type "array"" | A value in the view isn't of the type in `static values`. Pass the array itself, and not a text you made from it |
| "Chart type not supported." | Check the spelling of the type. If you host the files yourself, [keep them next to each other](/docs/getting-started/quick-start#from-your-own-server), as the core loads its other parts from there. A map needs [files of its own](/docs/fusionmaps/overview) |

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) The query, the endpoint and the usual mistakes.
- [Update data](/docs/data/update) What happens when the data changes.
- [JavaScript](/docs/frameworks/javascript) Update the chart, and react to clicks.
```
