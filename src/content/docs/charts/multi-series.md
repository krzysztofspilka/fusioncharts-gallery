---
title: Multi-series charts
line: Compare several sets of numbers
search: Multi-series charts for several data sets
description: Compare two or more sets of numbers over the same labels, as columns or as lines. Includes how to shape the data for several series.
---

A multi-series chart draws several sets of numbers over the same labels, such as women and men over seven years. Each set is a series, with its own color and its own entry in the legend. Readers see how each series moves, and which series is ahead.

Use a multi-series chart when all numbers share the same unit and the same labels. For series with different units, use a [combination chart](/docs/charts/combination).

The chart below has two series over seven years. Switch the type to see the same data in four forms.

```js example title="Reading and writing in India" height=420 try="Chart = type: msline|mscolumn2d|msbar2d|msarea" try="Values = showValues: 0|1"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "People in India who can read and write",
      numberSuffix: "%",
      yAxisMaxValue: 100,
      showValues: 0,
    },
    categories: [
      {
        category: [
          { label: "1951" }, { label: "1961" }, { label: "1971" }, { label: "1981" },
          { label: "1991" }, { label: "2001" }, { label: "2011" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Women",
        data: [
          { value: 8.9 }, { value: 15.4 }, { value: 22 }, { value: 29.8 },
          { value: 39.3 }, { value: 53.7 }, { value: 64.6 },
        ],
      },
      {
        seriesName: "Men",
        data: [
          { value: 27.2 }, { value: 40.4 }, { value: 46 }, { value: 56.4 },
          { value: 64.1 }, { value: 75.3 }, { value: 80.9 },
        ],
      },
    ],
  },
}
```

The labels sit in `categories`, and each series is one entry in `dataset`. Every type on this page reads that shape, so only `type` changes between them. Point at the chart, and one tooltip shows both numbers for that year.

## When to use a multi-series chart

The type depends on the labels and on the number of series:

| Your data | Use |
| --- | --- |
| Values over time | `msline` |
| Two or three series over a few names | `mscolumn2d` |
| Two or three series over long names | `msbar2d` |
| Two series over time, where the amounts matter | `msarea` |
| Parts that add up to a total | A [stacked chart](/docs/charts/stacked) |
| Series with different units | A [combination chart](/docs/charts/combination) with two axes |
| An actual value against its target | An [overlapped chart](/docs/charts/overlapped) |
| More labels than fit on the screen | A [scroll chart](/docs/charts/scroll) |

Groups of columns are hard to read with four or more series. Lines can take a few more if you [highlight one series](#highlight-one-series-among-many).

## Build a multi-series chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). All multi-series types but `msstepline` are in the `fusioncharts/charts` file, which that page loads. `msstepline` is in `fusioncharts/powercharts`.

1. Set `type` to `mscolumn2d`, or to another [multi-series type](#multi-series-chart-types).
2. Write the labels once, in `categories`. It holds one object with a list called `category`.
3. Add the first series to `dataset`, as an object with a `seriesName` and its values in `data`.
4. Add each other series as another object in `dataset`. Keep its values in the order of the labels.
5. In `dataSource.chart`, set `caption` and `yAxisName`, and a unit such as `numberSuffix`. They apply to every series.
6. Set `theme` to `nova-light`. The theme gives each series its own color.

This program follows the six steps:

```js program title="A first multi-series chart"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      caption: "How deep the Great Lakes are",
      yAxisName: "Depth",
      numberSuffix: " m",
      theme: "nova-light",
    },
    categories: [{ category: [{ label: "Superior" }, { label: "Michigan" }, { label: "Erie" }] }],
    dataset: [
      { seriesName: "Deepest point", data: [{ value: 406 }, { value: 282 }, { value: 64 }] },
      { seriesName: "Average depth", data: [{ value: 147 }, { value: 85 }, { value: 19 }] },
    ],
  },
}
```

You should see three groups of two columns, with a legend under them. If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of a multi-series chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a multi-series chart"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How deep the Great Lakes are",
      yAxisName: "Depth",
      numberSuffix: " m",
      showValues: 1,
    },
    categories: [
      {
        category: [
          { label: "Superior" }, { label: "Michigan" }, { label: "Ontario" }, { label: "Huron" }, { label: "Erie" },
        ],
      },
    ],
    dataset: [
      { seriesName: "Deepest point", data: [{ value: 406 }, { value: 282 }, { value: 244 }, { value: 229 }, { value: 64 }] },
      { seriesName: "Average depth", data: [{ value: 147 }, { value: 85 }, { value: 86 }, { value: 59 }, { value: 19 }] },
    ],
  },
}
---
- 562,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 32,162 [Y-axis name](/docs/customization/axes) What the values measure, for all series together.
- 32,62 [Y-axis values](/docs/customization/numbers) The numbers beside the grid lines. The chart picks round ones.
- 610,115 [Grid lines](/docs/customization/grid-lines) They lead the eye from a column to its number.
- 133,215 **First series** All the columns in this color are one entry in the dataset list.
- 183,285 **Second series** The next entry. It takes the same place in every group.
- 312,226 **Group** The columns that share one label.
- 427,186 [Value](/docs/customization/values) The exact number, over its column.
- 200,345 [Label](/docs/customization/labels) The name of a group. The labels sit in the categories, not in the series.
- 567,388 [Legend](/docs/customization/legend) The name and the color of each series. A click hides or shows it.
```

## Multi-series chart types

| Type | Draws |
| --- | --- |
| `mscolumn2d` | Columns side by side |
| `mscolumn3d` | Columns side by side, with depth |
| `msbar2d` | Bars side by side |
| `msbar3d` | Bars side by side, with depth |
| `msline` | Lines |
| `msarea` | See-through areas, one in front of the other |
| `msspline` | [Smooth lines](/docs/charts/spline-and-step) |
| `mssplinearea` | [Smooth areas](/docs/charts/spline-and-step) |
| `msstepline` | [Lines that move in steps](/docs/charts/spline-and-step) |

All nine types take the same data. The depth of the 3D types carries no information, and it makes exact values harder to read.

`msarea` draws later series in front of earlier ones. Put the series with the largest values first, so that it stands at the back.

## Data for a multi-series chart

The labels go in `categories`, once. Each series goes in `dataset`, with its values in the same order as the labels.

```js
categories: [{ category: [{ label: "2024" }, { label: "2025" }] }],
dataset: [
  { seriesName: "Women", data: [{ value: 4 }, { value: 6 }] },
  { seriesName: "Men", data: [{ value: 5 }, { value: 5 }] },
]
```

> [!WARNING]
> FusionCharts matches values to labels by position alone. If you leave out a value in the middle, all later values move one place to the left. Send `{}` where a value is missing.

- A series with fewer values than labels leaves the last places empty.
- A series with more values than labels doesn't draw the extra ones.
- A `label` inside `data` has no effect. The labels come from `categories`.

To build both lists from the rows of a database, use code like this:

```js
const years = [...new Set(rows.map((row) => row.year))];
const groups = [...new Set(rows.map((row) => row.group))];

const dataSource = {
  chart: { theme: "nova-light" },
  categories: [{ category: years.map((year) => ({ label: String(year) })) }],
  dataset: groups.map((group) => ({
    seriesName: group,
    data: years.map((year) => rows.find((row) => row.year === year && row.group === group) ?? {}),
  })),
};
```

Each row needs its number in a field called `value`. The `?? {}` at the end keeps later values in place when a row is missing.

## Choose what becomes a series

Any table with rows and columns can become two different charts. Readers compare the columns that stand next to each other, so put the things to compare into `dataset`.

The chart below puts two Paralympic Games side by side for each country. It answers "did they do better in Paris?". Press "Swap" to put the countries side by side instead. Then the chart answers "who won more?".

```js example title="Gold medals at two Paralympics" height=420
{
  type: "mscolumn2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "Gold medals at the last two Paralympics", showValues: 1 },
    categories: [{ category: [{ label: "China" }, { label: "Great Britain" }, { label: "United States" }] }],
    dataset: [
      { seriesName: "Tokyo 2020", data: [{ value: 96 }, { value: 41 }, { value: 37 }] },
      { seriesName: "Paris 2024", data: [{ value: 94 }, { value: 49 }, { value: 36 }] },
    ],
  },
  actions: {
    Swap(chart) {
      const { chart: settings, categories, dataset } = chart.getJSONData();
      chart.setJSONData({
        chart: settings,
        categories: [{ category: dataset.map((series) => ({ label: series.seriesName })) }],
        dataset: categories[0].category.map(({ label }, i) => ({
          seriesName: label,
          data: dataset.map((series) => series.data[i]),
        })),
      });
    },
  },
}
```

"Swap" turns the table on its side. The names of the series become the labels, and each label becomes a series. Press the button again to go back.

## Hide and show a series

A click on a name in the legend hides that series, and a second click brings it back. These settings change what happens:

| Setting | Goes in | What it does |
| --- | --- | --- |
| `transposeAxis: 1` | `chart` | Fits the axis to the series that are left. By default, the axis stays as it was |
| `interactiveLegend: 0` | `chart` | Keeps the legend but ignores clicks |
| `plotHighlightEffect: "fadeout"` | `chart` | Fades the other series when a reader points at a name |
| `visible: 0` | A `dataset` entry | Hides that series from the start |

In the chart below, hide Wind with the axis setting off, and then with it on.

```js example title="Wind and solar power" height=420 try="Axis follows the visible series = transposeAxis: 0|1" try="Wind = dataSource.dataset.0.visible: 0|1"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Electricity from wind and sun in Germany in 2025",
      numberSuffix: " TWh",
      transposeAxis: 0,
      plotHighlightEffect: "fadeout",
    },
    categories: [
      {
        category: [
          { label: "Jan" }, { label: "Feb" }, { label: "Mar" }, { label: "Apr" },
          { label: "May" }, { label: "Jun" }, { label: "Jul" }, { label: "Aug" },
          { label: "Sep" }, { label: "Oct" }, { label: "Nov" }, { label: "Dec" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Wind",
        visible: 1,
        color: "#3E92F0",
        data: [
          { value: 15.7 }, { value: 9.5 }, { value: 8.4 }, { value: 6.9 },
          { value: 9.7 }, { value: 10.5 }, { value: 7.7 }, { value: 7.2 },
          { value: 12.1 }, { value: 16.6 }, { value: 12.7 }, { value: 15.9 },
        ],
      },
      {
        seriesName: "Solar",
        color: "#F0722A",
        data: [
          { value: 1.6 }, { value: 3 }, { value: 6.9 }, { value: 9 },
          { value: 10.2 }, { value: 10.5 }, { value: 9.1 }, { value: 9.7 },
          { value: 6.4 }, { value: 3.6 }, { value: 2.2 }, { value: 1.5 },
        ],
      },
    ],
  },
}
```

These settings belong to the whole chart:

```settings msline
transposeAxis
plotHighlightEffect
interactiveLegend
```

These settings belong to one series, so they go inside its `dataset` entry:

```settings msline dataset
seriesName
color
visible
includeInLegend
lineThickness
dashed
showValues
```

To move or style the legend, see the [legend page](/docs/customization/legend).

## Highlight one series among many

With five lines in five colors, readers look back and forth between the chart and the legend. If one series matters most, give it a strong color and a thicker line. Draw the others in gray.

```js example title="Grand Slam titles" height=420 try="Djokovic's color = dataSource.dataset.3.color: #6D4BFF|#F0722A|#1FBD87" try="His line = dataSource.dataset.3.lineThickness: 2|4|6"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Djokovic started last and finished first",
      subCaption: "Grand Slam singles titles at the end of each year",
      drawAnchors: 0,
    },
    categories: [
      {
        category: [
          { label: "2003" }, { label: "2007" }, { label: "2011" },
          { label: "2015" }, { label: "2019" }, { label: "2023" },
        ],
      },
    ],
    dataset: [
      { seriesName: "Federer", color: "#A9A3C9", data: [{ value: 1 }, { value: 12 }, { value: 16 }, { value: 17 }, { value: 20 }, { value: 20 }] },
      { seriesName: "Nadal", color: "#A9A3C9", data: [{ value: 0 }, { value: 3 }, { value: 10 }, { value: 14 }, { value: 19 }, { value: 22 }] },
      { seriesName: "Serena Williams", color: "#A9A3C9", data: [{ value: 6 }, { value: 8 }, { value: 13 }, { value: 21 }, { value: 23 }, { value: 23 }] },
      { seriesName: "Djokovic", color: "#6D4BFF", lineThickness: 4, data: [{ value: 0 }, { value: 0 }, { value: 4 }, { value: 10 }, { value: 16 }, { value: 24 }] },
    ],
  },
}
```

`color` and `lineThickness` on a `dataset` entry win over the settings of the whole chart. Later lines are drawn on top of earlier ones, so Djokovic comes last in the list. The tooltip still names the gray lines.

If all lines matter equally, draw a small chart for each one, such as a [sparkline](/docs/charts/sparklines). Give the charts the same `yAxisMaxValue`.

## Set the space between the columns

A multi-series chart with columns or bars has two kinds of gaps:

- `plotSpacePercent` sets the space between the groups.
- `plotPaddingPercent` sets the space between the columns inside one group. Keep it smaller than the first one, so that each group reads as one.

`maxColWidth` limits the width of a column to a number of pixels, and the default limit is 50. In a bar chart, use `maxBarHeight`. Neither limit has an effect when `plotSpacePercent` is set.

```settings mscolumn2d
plotSpacePercent
plotPaddingPercent
maxColWidth
```

## Change the tooltip of a multi-series chart

With the Nova themes, one tooltip lists every series for the label under the pointer. A `plotToolText` of your own is used once for each series, so keep it to one short line:

```js
plotToolText: "$seriesName: <b>$dataValue</b>"
```

To show only the column or the point under the pointer, set `drawCrossLine` to `0`. The [tooltips page](/docs/customization/tooltips) lists every placeholder.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The data has the shape for one series. Put the labels in `categories` and the values in `dataset` |
| "Chart type not supported" | Check the spelling of `type`. For `msstepline`, load `fusioncharts/powercharts` |
| Values under the wrong label | A value is missing in the middle. Send `{}` in its place |
| One series hides another in `msarea` | Put the larger series first, or lower `plotFillAlpha` |
| An axis that keeps its range after a series is hidden | Set `transposeAxis` to `1` |
| Numbers on the columns that run into each other | Set `showValues` to `0`, or turn it on for one series only |

## Related

```tiles
- [Multi-series line demo](/demos/charts/multi-series-line) Several lines with their code in every framework.
- [Multi-series column demo](/demos/charts/multi-series-column) Columns side by side.
- [All line settings](/docs/api/settings/msline) Every setting, by the part of the chart it changes.
- [Legend](/docs/customization/legend) Where it sits, what it shows and how it looks.
```
