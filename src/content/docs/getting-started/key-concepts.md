---
title: Key concepts
line: The six ideas behind every chart
search: Six ideas behind every JavaScript chart
description: The six ideas behind every FusionCharts chart, from the chart type to the chart object, and the names of the parts that settings use.
---

This page explains the six ideas behind every FusionCharts chart. Read it once, and you can use any chart type, because all of them work the same way. You need a little JavaScript. If you haven't drawn a chart yet, start with the [quick start](/docs/getting-started/quick-start).

| Idea | In short |
| --- | --- |
| [Chart type](#the-chart-type-says-which-chart-to-draw) | One word, such as `column2d`, picks the chart |
| [Data source](#the-data-source-holds-the-settings-and-the-data) | One object holds the settings and the data |
| [Names of the parts](#settings-are-named-after-the-parts-of-a-chart) | A setting is named after the part it changes |
| [Settings](#how-settings-work) | Each one has a name and a value |
| [Theme](#the-theme-sets-what-you-leave-out) | A named set of settings fills in what you leave out |
| [Chart object](#the-chart-object-changes-a-chart-you-have-drawn) | Your code keeps it to change the chart later |

This chart uses all six. The buttons change its type and one of its settings. Click a point to see what the chart reports to the page.

```js example title="Olympic 100 m freestyle, winning times" height=400 try="Chart = type: msline|mscolumn2d|msbar2d" try="Lines = dataSource.chart.lineThickness: 2|5"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Olympic 100 m freestyle, winning times",
      numberSuffix: " s",
      yAxisMinValue: 44,
      yAxisMaxValue: 56,
      setAdaptiveYMin: 1,
      lineThickness: 2,
    },
    categories: [
      { category: [{ label: "2008" }, { label: "2012" }, { label: "2016" }, { label: "2020" }, { label: "2024" }] },
    ],
    dataset: [
      { seriesName: "Women", data: [{ value: 53.12 }, { value: 53 }, { value: 52.7 }, { value: 51.96 }, { value: 52.16 }] },
      { seriesName: "Men", data: [{ value: 47.21 }, { value: 47.52 }, { value: 47.58 }, { value: 47.02 }, { value: 46.4 }] },
    ],
  },
  events: {
    dataPlotClick(event, args) {
      console.log(args.datasetName, args.categoryLabel, args.displayValue);
    },
  },
  actions: {
    "Change the title": (chart) => chart.setChartAttribute("caption", "Faster at every Games?"),
  },
}
```

In the code, `type` is the chart type and `dataSource` is the data source. `events` holds a function that runs on a click. "Change the title" calls a method of the chart object.

## The chart type says which chart to draw

`type` is one word, such as `column2d` or `msline`. A line chart and a column chart can read the same data, so the buttons above change `type` and nothing else.

The names of types follow a pattern:

| In the name | Means | Example |
| --- | --- | --- |
| `2d` or `3d` | Flat, or with depth | `pie2d`, `pie3d` |
| `ms` | Multi-series: several values for each label | `msbar2d` |
| `stacked` | The series sit on top of each other | `stackedcolumn2d` |
| `scroll` | A scroll bar for long lists | `scrollcolumn2d` |
| `dy` | Dual y: a second y-axis on the right | `mscombidy2d` |

[Choose a chart](/docs/getting-started/choose-a-chart) helps you pick a type by the question it answers. The [list of settings](/docs/api/settings) has the name of every type.

## The data source holds the settings and the data

`dataSource` is an object with two kinds of content:

- `dataSource.chart` holds the settings, such as the title and the colors.
- Everything beside `chart` is your data. One series goes in `data`, and several series go in `categories` and `dataset`.

```js
dataSource: {
  chart: { theme: "nova-light", caption: "Tallest peaks" }, // how it looks
  data: [{ label: "Asia", value: 8849 }],                   // what it shows
}
```

Everything inside `dataSource` describes the drawing, and it can come from your server as JSON. Everything outside it, such as `type` and `width`, tells FusionCharts how to put the drawing on your page. If a setting does nothing, check that it is inside `dataSource.chart`.

[Data format](/docs/data/format) shows every shape of data with an example.

## Settings are named after the parts of a chart

A setting starts with the name of the part it changes. The middle of a chart is called the canvas, so `canvasBgColor` sets the background color of the canvas. The next three pictures name the parts you will meet most.

### The parts of a chart with axes

Every chart with an x-axis and a y-axis has these parts.

```js parts title="The parts of a chart with axes" height=460
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "UK electricity from gas, nuclear, wind and solar",
      subCaption: "Once every five years",
      xAxisName: "Year",
      yAxisName: "Terawatt hours",
      exportEnabled: 1,
      canvasBgColor: "#8A6EFF",
      canvasBgAlpha: 8,
      showValues: 0,
    },
    categories: [{ category: [{ label: "2010" }, { label: "2015" }, { label: "2020" }, { label: "2025" }] }],
    dataset: [
      { seriesName: "Gas", data: [{ value: 175.7 }, { value: 99.9 }, { value: 111.9 }, { value: 93.2 }] },
      { seriesName: "Nuclear", data: [{ value: 62.1 }, { value: 70.3 }, { value: 50.2 }, { value: 35.9 }] },
      { seriesName: "Wind and solar", data: [{ value: 10.3 }, { value: 47.8 }, { value: 88.2 }, { value: 106.6 }] },
    ],
  },
}
---
- 627,36 [Caption](/docs/customization/titles) The title of the chart.
- 494,58 [Subcaption](/docs/customization/titles) A second line under the title.
- 706,18 [Export menu](/docs/export/in-the-browser) Saves the chart as a file. The setting exportEnabled adds it.
- 34,264 [Y-axis](/docs/customization/axes) The scale of the numbers, with its name.
- 330,90 [Canvas](/docs/customization/background-and-borders) The area where the data is drawn. Here it has a light tint.
- 744,139 [Grid line](/docs/customization/grid-lines) A line across the canvas, at a round number.
- 115,220 [Column](/docs/customization/columns-lines-and-markers) One value. The names of settings call it a plot, in every type of chart.
- 436,363 [X-axis](/docs/customization/axes) The labels, with the name they share.
- 572,404 [Legend](/docs/customization/legend) The names of the series, with their colors.
```

Two more parts show up only while a reader points at the chart:

- The [tooltip](/docs/customization/tooltips) is the small box with the exact number.
- The [crosshair](/docs/customization/crosshair) is a line down the canvas, with the values of all series at that place. You turn it on with `drawCrossLine`.

### The parts of a pie or a doughnut

A pie has no axes and no grid. Its labels sit around it, and lines lead to the slices they name.

```js parts title="The parts of a doughnut" height=400
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What Earth's crust is made of",
      numberSuffix: "%",
      defaultCenterLabel: "By mass",
      showLegend: 1,
    },
    data: [
      { label: "Oxygen", value: 46.6 },
      { label: "Silicon", value: 27.7 },
      { label: "Aluminum", value: 8.1 },
      { label: "Iron", value: 5 },
      { label: "All others", value: 12.6 },
    ],
  },
}
---
- 320,140 [Slice](/docs/charts/pie-and-doughnut) One entry of your data. Its share of the whole is its size.
- 505,84 [Label](/docs/customization/labels) The name of a slice, with its share.
- 370,82 **Smart line** Joins a label to its slice.
- 347,176 [Center label](/docs/charts/pie-and-doughnut) A text in the hole. Only a doughnut has one.
- 724,345 [Legend](/docs/customization/legend) The names of the slices. A click pulls a slice out.
```

### The parts of a gauge

A gauge shows one number. It has a scale where other charts have a y-axis, and colored ranges where they have a canvas.

```js parts title="The parts of a gauge" height=380
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The fastest object ever built",
      subCaption: "Kilometers a second",
      lowerLimit: 0,
      upperLimit: 200,
      showValue: 1,
      valueBelowPivot: 1,
      gaugeInnerRadius: "62%",
      majorTMNumber: 5,
      minorTMNumber: 4,
      pivotRadius: 8,
    },
    colorRange: {
      color: [
        { minValue: 0, maxValue: 68.6, code: "#3E92F0" },
        { minValue: 68.6, maxValue: 192.2, code: "#F0722A" },
        { minValue: 192.2, maxValue: 200, code: "#B9B4CC" },
      ],
    },
    dials: { dial: [{ value: 192.2 }] },
  },
}
---
- 224,258 [Color range](/docs/gauges/angular) Values that belong together share a color.
- 196,161 [Tick value](/docs/gauges/angular) A number on the scale.
- 503,190 [Tick mark](/docs/gauges/angular) A small line on the scale. Major ones carry a number.
- 452,288 [Dial](/docs/gauges/angular) The needle. A gauge can have several.
- 352,314 [Pivot](/docs/gauges/angular) The knob the dial turns on.
- 414,334 [Value](/docs/gauges/angular) The number the dial points at.
```

Maps have other parts, such as regions and markers. [Your first map](/docs/fusionmaps/overview) introduces them. The [glossary](/docs/help/glossary) explains every word the settings use.

## How settings work

A setting has a name and a value, such as `showValues: 1` or `numberSuffix: " s"`. There are hundreds of settings, and a chart needs only a few. These rules hold for all of them:

- **On and off.** Use `1` and `0`. `true` and `false` work too, but not in quotes.
- **Capital letters don't matter.** `showValues` and `showvalues` are the same setting.
- **Unknown names are ignored without a message.** If a setting does nothing, check its spelling.
- **The closest setting wins.** A setting on a column beats the same one on its series, and the one on the series beats the chart's.

The last rule lets you make an exception. In this code no column shows its value, except the one for Asia:

```js
chart: { showValues: 0 },
data: [
  { label: "Asia", value: 8849, showValue: 1 },
  { label: "Africa", value: 5895 },
]
```

Each chart type has a page with all its settings, such as [the column chart](/docs/api/settings/column2d).

## The theme sets what you leave out

A theme is a set of settings with a name. It sets the look of a chart, such as its fonts and colors. FusionCharts looks for each setting in this order:

1. The settings in your `dataSource`
2. The settings of the theme
3. The default of the chart type

Your own settings always win. You can start from `nova-light` and change only what you want to look different. To give every chart in an app the same look, put your changes into [a theme of your own](/docs/themes/create-your-own) instead of repeating them. [Themes](/docs/themes/overview) shows the ones that come with FusionCharts.

## The chart object changes a chart you have drawn

In plain JavaScript, `new FusionCharts()` makes the chart object, and `render()` draws the chart. The options around `dataSource` say where the chart goes and how big it is.

```js
const chart = new FusionCharts({
  id: "swimming",
  type: "msline",
  renderAt: "chart", // the id of an element, or the element itself
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource,
});
chart.render();
```

| Option | What it is | If you leave it out |
| --- | --- | --- |
| `type` | The chart to draw | The chart says "Chart type not supported" |
| `renderAt` | The element of your page that holds the chart | You pass the element to `render()` instead |
| `width`, `height` | A number of pixels, or a share such as `"100%"` | 400 by 300 pixels |
| `dataFormat` | What `dataSource` is: `json`, `xml`, `jsonurl` or `xmlurl` | `json` |
| `dataSource` | The settings and the data | The chart says "No data to display" |
| `id` | A name for the chart itself, not for the element | FusionCharts makes one up |
| `events` | Functions to run when something happens | Nothing is called |

Keep the object that `new FusionCharts()` returns. Its methods change the chart after it is drawn:

| You want to | Use |
| --- | --- |
| Give the chart new data | `chart.setChartData(dataSource, "json")` |
| Read the data it shows | `chart.getJSONData()` |
| Change a setting | `chart.setChartAttribute("caption", "New title")` |
| Change several settings at once | `chart.setChartAttribute({ showValues: 1, lineThickness: 4 })` |
| Change its size | `chart.resizeTo(600, 300)` |
| Listen to clicks | `chart.addEventListener("dataPlotClick", (event, args) => { ... })` |
| Remove the chart | `chart.dispose()` |

If you no longer have the object, ask for the chart by its `id`. `FusionCharts("swimming")` returns the same object from anywhere on the page, and `FusionCharts.items` holds every chart. Use each `id` once. A second chart with the same `id` gets another name, and the console says so. If you import `fusioncharts/core`, ask with `FusionCharts.items["swimming"]` instead.

The components for frameworks make and remove the chart for you. Each [framework guide](/docs/frameworks/react) shows how to reach the chart object when you need it.

### When a chart is finished

`render()` returns before the chart is on the page. Code that needs the finished drawing, such as an export, waits for the `renderComplete` event:

```js
chart.addEventListener("renderComplete", () => {
  console.log("The chart is there");
});
chart.render();
```

When you draw two charts, FusionCharts reads the data of both first, and then draws one after the other. [Events](/docs/interactivity/events) lists what else a chart reports, and [methods](/docs/interactivity/methods) lists what you can ask it to do.

## Common problems

| What you see | What to do |
| --- | --- |
| A setting does nothing | Check that it is inside `dataSource.chart`, and look up its spelling |
| "No data to display" | The data has the shape of another type. One series uses `data`, several use `dataset` |
| `"false"` still turns a setting on | Write `0`, or `false` without quotes |
| A picture taken right after `render()` is empty | Wait for `renderComplete` |
| The console says an `id` already exists | Call `dispose()` on the old chart, or give the new one its own `id` |

[Troubleshooting](/docs/help/troubleshooting) has the rest, sorted by what you see on the page.

## Related

```tiles
- [Choose a chart](/docs/getting-started/choose-a-chart) Find the type that answers your question.
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [Events](/docs/interactivity/events) React to clicks, hovers and drawing.
- [Methods](/docs/interactivity/methods) Everything the chart object can do.
```
