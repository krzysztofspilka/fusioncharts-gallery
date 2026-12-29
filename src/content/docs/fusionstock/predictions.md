---
title: Predictions
line: Set forecasts apart from measured values
search: Show a forecast as a dashed line in a chart
description: Draw the forecast part of a FusionStock chart in dashes, so that readers can tell expected values from measured ones.
---

When your rows hold both measured and expected values, a FusionStock chart can draw the expected part in dashes. Areas and columns get a lighter fill there. Use this for a budget or a forecast, so that readers don't take an expected value for a measured one.

FusionStock doesn't calculate a forecast. You supply the expected values, for example from a model on your server.

You need a chart that draws, as in [Your first time series](/docs/fusionstock/first-chart), and the date of the first expected value.

This chart shows how much of the seafloor has been mapped, and the pace needed for a complete map in 2030. Click the buttons to draw it as an area and as columns.

```js example title="Mapping the seafloor" height=440 try="Type = dataSource.yAxis.0.plot.type: line|area|column"
{
  type: "timeseries",
  schema: [
    { name: "Year", type: "date", format: "%Y" },
    { name: "Mapped", type: "number" },
  ],
  data: [
    ["2019", 15],
    ["2020", 19],
    ["2021", 20.6],
    ["2022", 23.4],
    ["2023", 24.9],
    ["2024", 26.1],
    ["2025", 27.3],
    ["2026", 28.7],
    // Even steps to a complete map in 2030
    ["2027", 46.5],
    ["2028", 64.4],
    ["2029", 82.2],
    ["2030", 100],
  ],
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#12C0DE", showLegend: 0 },
    caption: { text: "How much of the seafloor is mapped" },
    subcaption: { text: "Dashed: the pace a 2030 finish needs" },
    yAxis: [{ plot: { value: "Mapped", type: "line" }, title: "Mapped", format: { suffix: "%" }, max: 100 }],
    extensions: {
      prediction: { date: "2027" },
    },
  },
}
```

`extensions.prediction.date` names 2027 as the first expected year. The rows need no change. The subcaption tells readers what the dashes mean.

## Add a forecast to your chart

1. Add the expected rows after the measured ones, in the same columns.
2. Set `extensions.prediction.date` to the first expected date.
3. Say what the dashes mean in the subcaption or the text.

```js
extensions: {
  prediction: { date: "2027" },
}
```

The line, and its copy in the navigator, now has dashes from the last measured point on. If the dashes start at another place, compare the date with the `format` of your date column.

## Set the first expected date

Write `date` in the `format` of your date column. With `format: "%Y-%m-%d"` in the schema, that is `"2027-01-01"`. The dashes start at the point before this date, so the line has no gap.

One date counts for the whole chart. With [several series](/docs/fusionstock/several-series), all lines have dashes from that date on.

To split the line at today, leave the date out and keep the object.

```js
extensions: {
  prediction: {},
}
```

The split is then always at the day a reader opens the page. Use this for data that is up to date each day, such as a weather forecast. When your last measured value is older than today, set the date. Otherwise the chart draws old expected values as measured ones.

## Style the forecast

By default, the forecast has thin dashes in the color of the line. To make it stand out, give `prediction` a `style`. The keys depend on the plot type.

| Key in `style` | What it changes |
| --- | --- |
| `line` | The line, and the upper edge of an area |
| `area` | The fill of an area |
| `column` | Columns |
| `plot` | Every plot type |

This chart has an orange forecast.

```js example title="A forecast in its own color" height=420
{
  type: "timeseries",
  schema: [
    { name: "Year", type: "date", format: "%Y" },
    { name: "Mapped", type: "number" },
  ],
  data: [
    ["2023", 24.9],
    ["2024", 26.1],
    ["2025", 27.3],
    ["2026", 28.7],
    ["2027", 46.5],
    ["2028", 64.4],
    ["2029", 82.2],
    ["2030", 100],
  ],
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "The same path in two colors" },
    yAxis: [{ plot: { value: "Mapped", type: "area" }, title: "Mapped", format: { suffix: "%" }, max: 100 }],
    extensions: {
      prediction: {
        date: "2027",
        style: {
          line: { stroke: "#F0722A", "stroke-width": 3, "stroke-dasharray": "2 6" },
          area: { fill: "#F0722A", "fill-opacity": 0.25 },
        },
      },
    },
  },
}
```

The style of a prediction can set a color, which the style of a normal line can't. The names are those of SVG, and [Styles](/docs/fusionstock/styles#the-names-inside-a-style) explains them.

The tooltip doesn't mark expected values. If that matters, say it in the subcaption.

## Draw a range around the forecast

If your model gives a lowest and a highest value too, draw them as a band behind the line.

1. Add two columns to the schema and the rows, here `Low` and `High`.
2. Set both to `null` in the rows with measured values.
3. In the last measured row, set both to the measured value, so that the band starts at the end of the line.
4. Add a plot of the type `area-range` before the line.

```js
const schema = [
  { name: "Year", type: "date", format: "%Y" },
  { name: "Expected", type: "number" },
  { name: "Low", type: "number" },
  { name: "High", type: "number" },
];

const yAxis = [
  {
    plot: [
      { type: "area-range", name: "Likely range", value: { low: "Low", high: "High" } },
      { type: "line", value: "Expected" },
    ],
  },
];
```

The chart draws the entries of `plot` in order, so the line is on top of the band. [Plot types](/docs/fusionstock/plot-types#ranges) has more about ranges.

## Common problems

| What you see | What to do |
| --- | --- |
| The dashes start at today, not at your date | Write the date in the `format` of the date column |
| The chart has no dashes | Check that some rows have a date after `prediction.date` |
| There is a gap before the forecast | A row is missing between the last measured and the first expected date |
| There are two lines, and one ends where the other starts | Measured and expected values are in two columns. Put them into one |

## Related

```tiles
- [Markers and zones](/docs/fusionstock/markers-and-zones) Shade a period or draw a goal.
- [Styles](/docs/fusionstock/styles) Colors, lines and text for every part.
- [Plot types](/docs/fusionstock/plot-types) Lines, columns, candles and ranges.
```
