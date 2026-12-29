---
title: Column and bar charts
line: Compare one number across several things
search: Column and bar charts in JavaScript
description: Compare one number across several things with columns, or with bars when the names are long. Includes a step-by-step first chart.
---

A column chart draws one column for each thing you measure. The height of a column is its value, so readers see which value is larger and by how much. A bar chart is the same chart on its side. The labels run down the left edge, and each bar grows to the right.

Use either one to compare a single number across up to about twelve things. For a long series of dates, use a [line chart](/docs/charts/line-and-area) instead.

The chart below compares seven peaks. Switch the type to draw the same data as bars.

```js example title="Tallest peak on every continent" try="Chart = type: column2d|bar2d|column3d|bar3d" try="Values = showValues: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on every continent",
      yAxisName: "Height above sea level",
      numberSuffix: " m",
      showValues: 0,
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

Columns and bars read the same `data` list, so only `type` changes between them. `numberSuffix` adds the unit wherever the chart prints a number. `paletteColors` gives each column its own color.

## When to use a column or bar chart

| Your data | Use |
| --- | --- |
| One number for each thing | A column chart |
| The same, with names longer than two words | A bar chart |
| Two or more numbers for each thing | A [multi-series chart](/docs/charts/multi-series) |
| Parts that add up to a total | A [stacked chart](/docs/charts/stacked) |
| Many points in time | A [line chart](/docs/charts/line-and-area) |
| More columns than fit on the screen | A [scroll chart](/docs/charts/scroll) |

## Build a column chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). Column and bar charts are in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `column2d` for columns, or to `bar2d` for bars.
2. Add a list called `data` to `dataSource`. Give each entry a `label` and a `value`.
3. In `dataSource.chart`, set a `caption` that says what the chart shows. Set `yAxisName` to what the values measure.
4. Add the unit of the numbers with `numberPrefix` or `numberSuffix`.
5. Set `theme` to `nova-light`. The theme sets the look of the whole chart.

This program follows the five steps:

```js program title="A first column chart"
{
  type: "column2d",
  dataSource: {
    chart: {
      caption: "The highest peak on every continent",
      yAxisName: "Height above sea level",
      numberSuffix: " m",
      theme: "nova-light",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
    ],
  },
}
```

You should see three columns, with Asia as the tallest, and a tooltip when you point at one. If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of a column chart

The settings and the other pages use these names. Each link opens the page about that part.

```js parts title="The parts of a column chart"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on every continent",
      subCaption: "Height above sea level",
      xAxisName: "Continent",
      yAxisName: "Height",
      numberSuffix: " m",
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
    ],
    trendLines: [{ line: [{ startValue: 4000, displayValue: "4,000 m", color: "#F0507A" }] }],
  },
}
---
- 616,37 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 532,58 [Subcaption](/docs/customization/titles) A second line for the unit, the period or the source.
- 34,176 [Y-axis name](/docs/customization/axes) What the values measure.
- 92,80 [Y-axis values](/docs/customization/numbers) The numbers beside the grid lines. The chart picks round ones.
- 744,81 [Grid lines](/docs/customization/grid-lines) They lead the eye from a column to its number.
- 210,232 [Column](/docs/customization/columns-lines-and-markers) One entry of your data. Its height is the value.
- 368,149 [Value](/docs/customization/values) The exact number, over its column.
- 617,242 [Trend line](/docs/customization/trend-lines) A line you add at a value that matters, such as a target.
- 722,366 [Label](/docs/customization/labels) The name of a column.
- 488,393 [X-axis name](/docs/customization/axes) What the labels have in common.
```

## Column and bar chart types

| Type | Draws |
| --- | --- |
| `column2d` | Columns |
| `bar2d` | Bars |
| `column3d` | Columns with depth |
| `bar3d` | Bars with depth |

All four types take the same data. The depth of the 3D types carries no information, and it makes exact values harder to read. Use the flat types when readers compare numbers closely.

## Data for a column or bar chart

Each entry in `data` is one column, and the chart keeps the order of the list. An entry needs a `label` and a `value`. The other settings are optional and change that column alone.

```js
data: [
  { label: "Asia", value: 8849 },
  { label: "Europe", value: 5642, color: "#F0507A", link: "https://example.com/elbrus" },
]
```

In this list, the column for Asia takes its color from the theme. The column for Europe has a color of its own, and opens a page when a reader clicks it.

```settings column2d data
label
value
color
displayValue
toolText
link
showLabel
showValue
```

- A negative `value` draws a column that hangs below the zero line.
- An entry without a `value` leaves an empty place. See [missing values](/docs/data/missing-values).
- To load the numbers from a server, see [data from a URL](/docs/data/from-a-url).
- To change a chart that is already on the page, see [update the data](/docs/data/update).

## Sort the columns

A column chart doesn't sort your data. Readers see a ranking faster when it runs from high to low, so sort the list before you give it to the chart:

```js
const data = rows
  .map((row) => ({ label: row.name, value: row.total }))
  .sort((a, b) => b.value - a.value);
```

Don't sort labels that have an order of their own, such as months or age groups.

## Use bars for long names

Labels under columns share the width of the chart. When the labels don't fit, the chart breaks them into lines, and then turns them on their side. In a bar chart, each label has a line of its own.

The chart below has eight animal names. Press `column2d` to see its labels break into lines.

```js example title="Hours of sleep" height=420 try="Chart = type: bar2d|column2d" try="Space between bars = plotSpacePercent: 10|30|60"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How many hours a day mammals sleep",
      numberSuffix: " h",
      showValues: 1,
      plotSpacePercent: 30,
      paletteColors: "#1FBD87,#8A6EFF,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E,#D6469E",
    },
    data: [
      { label: "Little brown bat", value: 19.9 },
      { label: "Giant armadillo", value: 18.1 },
      { label: "Owl monkey", value: 17 },
      { label: "Human", value: 8 },
      { label: "Asian elephant", value: 3.9 },
      { label: "African elephant", value: 3.3 },
      { label: "Donkey", value: 3.1 },
      { label: "Horse", value: 2.9 },
    ],
  },
}
```

In a bar chart, the two axes trade places but keep their setting names:

- `yAxisName` names the axis with the values, which now runs along the bottom.
- `xAxisName` names the axis with the labels, which now runs down the left side.

If you prefer columns, [labels](/docs/customization/labels) shows how to make long names fit.

## Set the width of the columns

By default, a column chart leaves 20% of its width empty, and no column is wider than 50 pixels. Two settings change that. Use one of them, because `maxColWidth` has no effect when `plotSpacePercent` is set.

- `plotSpacePercent` sets the empty share. A lower number makes wider columns, without a limit in pixels.
- `maxColWidth` moves the limit of 50 pixels. In a bar chart, use `maxBarHeight`.

```settings column2d
plotSpacePercent
maxColWidth
```

## Color the columns

The Nova themes draw all columns of one series in the same color. That suits a chart where color has no meaning. To change the color of a column chart:

| To color | Use |
| --- | --- |
| Each column differently | `paletteColors` in `chart`, with a list of colors |
| One column | `color` on its entry in `data` |
| Every chart in your app | [A theme of your own](/docs/themes/create-your-own) |

Color works best when it points at something. The chart below leaves all columns but one gray.

```js example title="One column in color" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Everest stands almost 2,000 m above the rest",
      numberSuffix: " m",
      showValues: 1,
      paletteColors: "#A9A3C9",
    },
    data: [
      { label: "Asia", value: 8849, color: "#6D4BFF" },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
    ],
  },
}
```

`paletteColors` holds a single gray, so all columns share it. The entry for Asia sets its own `color`. The caption says in words what the color shows, for readers who can't tell the two colors apart.

## Where the axis of a column chart starts

When all values are positive, the axis of a column chart starts at zero. It starts elsewhere only if you set `yAxisMinValue` or turn on `setAdaptiveYMin`.

Keep the zero, because the length of a column stands for its value. On an axis that starts at 4,000 m, Everest (8,849 m) would look about three times as high as Elbrus (5,642 m). When small differences matter more than size, use a [line chart](/docs/charts/line-and-area).

`yAxisMaxValue` sets the top of the axis. Give two charts the same number when readers compare them side by side. The [axes page](/docs/customization/axes) covers all of these settings.

## React to a click on a column

The `dataPlotClick` event runs when a reader clicks a column. Use it to filter a table or to draw a second chart. Click a column below, and the box under the chart shows what the event logs.

```js example title="Click a column" height=340
{
  type: "column2d",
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
      console.log(`${args.categoryLabel}: ${args.displayValue}`);
    },
  },
}
```

The second argument describes the column. `args.categoryLabel` is its label. `args.displayValue` is the text of its value, such as `8.85K m`, and `args.dataValue` is the plain number, such as `8849`.

You don't need an event to open a page. Give the entry a `link` instead. To open a more detailed chart in the same place, see [drill down](/docs/interactivity/drill-down).

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | Move `data` into `dataSource`, beside `chart` and not inside it |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| Labels that are turned or cut off | Use `bar2d`, or shorten the names |
| "8.85K" where you want "8,849" | Set `formatNumberScale` to `0`. See [numbers](/docs/customization/numbers) |
| One very tall column that flattens the others | Use a [logarithmic axis](/docs/charts/logarithmic) |
| `maxColWidth` changes nothing | Remove `plotSpacePercent`. In a bar chart, use `maxBarHeight` |

## Related

```tiles
- [Column chart demo](/demos/charts/column-chart) The same chart with its code in every framework.
- [All column settings](/docs/api/settings/column2d) Every setting, by the part of the chart it changes.
- [Bar settings](/docs/api/settings/bar2d) The same list for bars.
- [Values](/docs/customization/values) Numbers on the columns, and where they sit.
```
