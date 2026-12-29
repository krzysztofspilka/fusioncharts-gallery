---
title: Data format
line: The shape FusionCharts wants your numbers in
search: The JSON data format of a chart, by type
description: The shape FusionCharts wants your numbers in, for every kind of chart, with a live example of each and code to get there from your rows.
---

Every FusionCharts chart reads its numbers from an object called `dataSource`. This page shows the shape of that object for each kind of chart. It also shows how to turn rows from an API or a database into that shape, and which values FusionCharts can read.

Nearly all charts use one of five shapes. Find yours in the table, and go to its section.

## Find the shape for your chart

| Your data | Lists in `dataSource` | Charts |
| --- | --- | --- |
| [One number for each name](#one-series) | `data` | Column, bar, line, area, pie, doughnut |
| [Several numbers for each name](#several-series) | `categories` and `dataset` | Multi-series, stacked and combination |
| [Pairs of numbers](#x-and-y-values) | `dataset` with `x` and `y` | Scatter and bubble |
| [Amounts that move from one place to another](#flows) | `nodes` and `links` | Sankey and chord |
| [One number on a scale](#one-value-on-a-scale) | `colorRange`, and `dials`, `pointers` or `value` | Gauges |

[Other shapes](#other-shapes) lists the charts with a shape of their own.

The name of a type often tells the shape. Names that start with `ms`, such as `msline`, mean "multi-series" and take `categories` and `dataset`. So do stacked charts, and charts with a scroll bar or a zoom.

## What goes in a data source

A `dataSource` always has two halves:

- `chart` holds the settings, such as the title and the unit of the numbers.
- Everything beside `chart` is your data.

Keep the two apart in your code as well. You write the settings once, and the data changes with every request.

Some features take a list of their own next to the data. For example, a [trend line](/docs/customization/trend-lines) goes in `trendLines`, and a [note on the chart](/docs/customization/annotations) goes in `annotations`.

## One series

A series is a set of numbers that belong together. For one series, use `data`, with one entry for each column or slice. `label` is the name and `value` is the number.

```js example title="The 36 plays of Shakespeare's First Folio" height=360 try="Chart = type: doughnut2d|pie2d|column2d|bar2d"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The 36 plays of Shakespeare's First Folio",
      showPercentValues: 0,
      showLegend: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
    },
    data: [
      { label: "Comedies", value: 14 },
      { label: "Histories", value: 10 },
      { label: "Tragedies", value: 12 },
    ],
  },
}
```

The buttons change the chart's `type`, and nothing else. All four charts take the same shape.

The chart draws the entries in the order you list them and doesn't sort them for you.

## Several series

For several series, the names and the numbers go in separate lists:

- `categories` holds the names along the axis, once.
- `dataset` holds one entry for each series. The `data` of a series holds one value for each name.

This chart has two series, men and women, and seven names, the years of the census.

```js example title="India's literacy rate at each census" height=400 try="Chart = type: msline|mscolumn2d|msarea|msbar2d"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "India's literacy rate at each census",
      numberSuffix: "%",
      yAxisMaxValue: 100,
    },
    categories: [
      {
        category: [
          { label: "1951" },
          { label: "1961" },
          { label: "1971" },
          { label: "1981" },
          { label: "1991" },
          { label: "2001" },
          { label: "2011" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Men",
        data: [{ value: 27.2 }, { value: 40.4 }, { value: 46 }, { value: 56.4 }, { value: 64.1 }, { value: 75.3 }, { value: 80.9 }],
      },
      {
        seriesName: "Women",
        data: [{ value: 8.9 }, { value: 15.4 }, { value: 22 }, { value: 29.8 }, { value: 39.3 }, { value: 53.7 }, { value: 64.6 }],
      },
    ],
  },
}
```

The values have no labels. FusionCharts matches the values to the names by position, so the third value of each series belongs to 1971.

- **Keep every place filled.** If a series has no value for one name, put an empty object there, `{}`. If you leave the entry out, every later value moves one place to the left.
- **Name every category.** The chart leaves out values beyond the last name, without a message.

This picture shows where each part of the data ends up:

```js parts title="Where the data ends up" height=420
{
  type: "mscolumn2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "India's literacy rate at each census", numberSuffix: "%", yAxisMaxValue: 100, showValues: 1 },
    categories: [{ category: [{ label: "1951" }, { label: "1981" }, { label: "2011" }] }],
    dataset: [
      { seriesName: "Men", data: [{ value: 27.2 }, { value: 56.4 }, { value: 80.9 }] },
      { seriesName: "Women", data: [{ value: 8.9 }, { value: 29.8 }, { value: 64.6 }] },
    ],
  },
}
---
- 560,37 **caption** A setting, so it goes in the chart part of the data source.
- 80,87 **numberSuffix** The unit is a setting too. The values themselves hold plain numbers.
- 112,227 **value** One entry in the data of a series.
- 212,323 **category** One entry in the list of categories. Its label names a place on the axis.
- 306,366 **seriesName** The name of one dataset. The legend and the tooltips show it.
```

A stacked chart has the same shape. A combination chart adds `renderAs` to each series, which says whether to draw it as columns or as a line. [Combination charts](/docs/charts/combination) covers it.

## X and y values

Scatter and bubble charts have numbers on both axes. Each point has an `x` and a `y`, and doesn't need `categories`. A bubble chart adds `z`, the size of the bubble.

```js example title="How big and how deep the Great Lakes are" height=420 try="Chart = type: bubble|scatter"
{
  type: "bubble",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How big and how deep the Great Lakes are",
      xAxisName: "Surface area (km²)",
      yAxisName: "Deepest point (m)",
      xAxisMinValue: 0,
      xAxisMaxValue: 100000,
      yAxisMaxValue: 500,
      plotToolText: "<b>$seriesName</b>{br}$xDataValue km², $yDataValue m deep",
    },
    dataset: [
      { seriesName: "Superior", data: [{ x: 82100, y: 406, z: 12100 }] },
      { seriesName: "Michigan", data: [{ x: 57800, y: 282, z: 4920 }] },
      { seriesName: "Huron", data: [{ x: 59600, y: 229, z: 3540 }] },
      { seriesName: "Ontario", data: [{ x: 18960, y: 244, z: 1640 }] },
      { seriesName: "Erie", data: [{ x: 25700, y: 64, z: 484 }] },
    ],
  },
}
```

Every lake is a series of its own here, so each one gets a color and a place in the legend. If your points form groups, put all the points of a group in the `data` of one series. [Scatter and bubble charts](/docs/charts/scatter-and-bubble) shows that.

## Flows

A flow chart, such as a sankey, shows how an amount moves and splits. `nodes` lists the places. Each entry in `links` says how much goes from one place to another, and names both by their label.

```js example title="How all 28 men of the Endurance got home" height=420
{
  type: "sankey",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How all 28 men of the Endurance got home",
      numberSuffix: " men",
    },
    nodes: [
      { label: "Endurance crew" },
      { label: "Elephant Island" },
      { label: "James Caird" },
      { label: "Safe" },
    ],
    links: [
      { from: "Endurance crew", to: "Elephant Island", value: 22 },
      { from: "Endurance crew", to: "James Caird", value: 6 },
      { from: "Elephant Island", to: "Safe", value: 22 },
      { from: "James Caird", to: "Safe", value: 6 },
    ],
  },
}
```

The nodes have no numbers. The chart adds up the links of each node, and draws the node as tall as the total. Spell every name the same way in both lists, because the chart doesn't draw a link to an unknown name.

## One value on a scale

A gauge shows one number on a scale. `colorRange` colors parts of the scale, and `dials` holds the number. `dials` is a list, because a gauge can have more than one needle.

```js example title="The fastest object ever built" height=340 try="Kilometers a second = dataSource.dials.dial.0.value: 68.6|192.2"
{
  type: "angulargauge",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The fastest object ever built",
      subCaption: "Kilometers a second. Blue ends at the record of 1976",
      lowerLimit: 0,
      upperLimit: 200,
      showValue: 1,
      valueBelowPivot: 1,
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
```

The scale runs from `lowerLimit` to `upperLimit`, and both are settings in `chart`. The buttons move the needle between two records.

Other gauges keep the number in another place. A [linear gauge](/docs/gauges/linear) has `pointers`, and a [thermometer](/docs/gauges/thermometer) has a plain `value`.

## Other shapes

These charts have a shape of their own. Each page explains it with an example.

| Chart | Its data |
| --- | --- |
| [Treemap](/docs/charts/treemap) | `data` with more `data` inside, level by level |
| [Sunburst](/docs/charts/sunburst) | Rows with an `id` and the `parent` they belong to |
| [Heat map](/docs/charts/heat-map) | `rows`, `columns` and one value for each cell |
| [Gantt](/docs/charts/gantt) | `tasks` with a `start` and an `end` |
| [Time series](/docs/fusionstock/data-and-dates) | Rows plus a `schema` that names and types the columns |
| [Map](/docs/fusionmaps/data) | `data` with the `id` of each region |

## Change one entry

An entry can hold more than its name and number. What you add there applies to that entry alone, and wins over the settings of the chart. In this list, the second slice has a color and a tooltip of its own:

```js
data: [
  { label: "Comedies", value: 14 },
  { label: "Histories", value: 10, color: "#F0507A", toolText: "Ten plays about English kings" },
]
```

These are the most used additions:

```settings column2d data
color
displayValue
toolText
link
showValue
showLabel
```

They work in the `data` of a series too. There you can also set `color` on the whole series, next to its `seriesName`.

## Turn database rows into a chart

An API or a database returns a flat list of rows, where each row holds a few fields. Turn the rows into a `dataSource` in four steps:

1. **Pick the fields.** Decide which field gives the names and which one gives the numbers.
2. **Count the series.** With one number for each name, you need `data`. If a third field splits the rows, such as a region, you need `categories` and `dataset`.
3. **Sort the rows**, for example by size or by date.
4. **Turn each row into an entry.** For one series, `map` is enough:

```js
const data = rows.map((row) => ({ label: String(row.year), value: row.total }));
```

For several series, collect the names first, then look up one value for each pair. A pair with no row becomes `{}`, so the positions stay right.

```js
// rows: [{ month: "Jan", region: "North", total: 12 }, ...]
const months = [...new Set(rows.map((row) => row.month))];
const regions = [...new Set(rows.map((row) => row.region))];
const totals = new Map(rows.map((row) => [`${row.region} ${row.month}`, row.total]));

const dataSource = {
  chart: { theme: "nova-light" },
  categories: [{ category: months.map((label) => ({ label })) }],
  dataset: regions.map((region) => ({
    seriesName: region,
    data: months.map((month) => {
      const value = totals.get(`${region} ${month}`);
      return value === undefined ? {} : { value };
    }),
  })),
};
```

[Turn rows into series](/docs/data/from-rows) also covers totals and rows that hold several numbers each. For a spreadsheet or an exported file, start with [CSV and spreadsheets](/docs/data/csv).

The result is a plain object, whatever your rows look like. This is one with two series, as a whole program for your framework:

```js program title="A chart with two series"
{
  type: "mscolumn2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "India's literacy rate", numberSuffix: "%" },
    categories: [{ category: [{ label: "1951" }, { label: "1981" }, { label: "2011" }] }],
    dataset: [
      { seriesName: "Men", data: [{ value: 27.2 }, { value: 56.4 }, { value: 80.9 }] },
      { seriesName: "Women", data: [{ value: 8.9 }, { value: 29.8 }, { value: 64.6 }] },
    ],
  },
}
```

## Values FusionCharts can read

Pass numbers as numbers. A text works too, if it starts with the number and has no commas in it.

| You pass | You get |
| --- | --- |
| `1200` or `"1200"` | 1,200 |
| `"1,200"` | 1, because reading stops at the comma |
| `"12%"` | 12, because reading stops at the sign |
| `"$1200"` | A gap, because the text starts with a sign |
| `"2024-01-05"` | 2,024, because reading stops at the first hyphen |
| `null`, `""` or no `value` | A gap |
| `0` | A real zero |

- **Commas and units** belong in the chart's settings. See [format numbers](/docs/customization/numbers).
- **A gap and a zero** mean different things. [Missing values](/docs/data/missing-values) explains when to use which.
- **Names must be text.** Write `label: "2026"`, not `label: 2026`. A number leaves the label empty, and a number as `seriesName` stops the whole chart. Wrap such values in `String()`.
- **Dates are names on these charts.** Write them the way readers should see them, such as `"5 Jan"`. The chart spaces its labels evenly, whatever the time between two dates. For a real time axis, use [FusionStock](/docs/fusionstock/overview).

## JSON, XML or an address

`dataFormat`, next to `dataSource`, says what you pass. The default is `"json"`.

| `dataFormat` | `dataSource` holds |
| --- | --- |
| `"json"` | An object like the ones on this page, or the same as JSON text |
| `"jsonurl"` | The address of a file or an endpoint that returns such JSON |
| `"xml"` | The same data as XML text |
| `"xmlurl"` | The address of such XML |

Edit the JSON in this example to see how a chart follows its object. Change `type`, and the same data becomes another chart.

```source json
```

Use JSON for anything new, because your code can read and change it without a parser. XML is there for systems that already produce it. Each entry of `data` becomes a `<set>` tag, and the settings go on the `<chart>` tag:

```xml
<chart caption="The highest peaks" theme="nova-light">
  <set label="Asia" value="8849" />
  <set label="Europe" value="5642" />
</chart>
```

Here is the same kind of chart, drawn from XML you can edit:

```source xml
```

To move old data to JSON, let the library convert it:

```js
const dataSource = FusionCharts.transcodeData(xmlText, "xml", "json");
```

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | Check the chart type against [the table of shapes](#find-the-shape-for-your-chart). The usual cause is `data` in a multi-series chart, or `categories` and `dataset` in a chart with one series |
| "Invalid data" | You passed text that isn't valid JSON, or XML without setting `dataFormat` to `"xml"` |
| The last values are missing | Add a name to `categories` for every value |
| Values sit under the wrong name | A series has fewer entries than there are names. Fill the empty places with `{}` |
| Labels are empty | The labels are numbers. Wrap them in `String()` |
| "toLowerCase is not a function" in the console | A `seriesName` isn't text. Wrap it in `String()` |
| A value is far too small | The value is text with a comma in it, such as `"1,200"`. Take the comma out |

## Related

```tiles
- [Load data from a URL](/docs/data/from-a-url) Fetch the numbers, then draw them.
- [Turn rows into series](/docs/data/from-rows) From flat rows to several lines or stacks.
- [Update the data](/docs/data/update) Change a chart that is already on the page.
- [Choose a chart](/docs/getting-started/choose-a-chart) Start from your question.
```
