---
title: Plot types
line: Choose how your data is drawn
search: Lines, candles and other time series plots
description: Choose how a FusionStock chart draws your data, for example as lines or candles, and mix two types on one chart.
---

The plot type sets how a FusionStock chart draws a column of your data, for example as a line or as candles. Set it with `type` in the `plot` of a y axis. There are eleven types, and `line` is the default.

This page helps you choose a type for a chart you already have. If you don't have one yet, start with [Your first time series](/docs/fusionstock/first-chart). Candles and ranges need more than one column of data, so they have sections of their own.

Click the buttons to see the seven types that need one column. The chart shows the price of oil.

```js example title="Three years of oil prices" height=440 try="Type = dataSource.yAxis.0.plot.type: line|smooth-line|step-line|area|smooth-area|step-area|column"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Price", type: "number" },
  ],
  data: "brent.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#1FBD87", showLegend: 0 },
    caption: { text: "Price of a barrel of Brent oil" },
    subcaption: { text: "Average of each month" },
    yAxis: [
      {
        plot: { value: "Price", type: "area" },
        title: "US dollars a barrel",
        format: { prefix: "$" },
      },
    ],
    xAxis: { initialInterval: { from: "2024-01", to: "2026-11" } },
  },
}
```

`plot.value` names the column of the data, and `plot.type` sets how to draw it. The buttons change only the type. The step types hold the price of each month until the next one starts, while a line suggests a price for every day in between.

## Choose a type

Start with the question your chart answers.

| Question | Use |
| --- | --- |
| How did it change? | `line` |
| How much was there in each month or year? | `column` with a [sum](/docs/fusionstock/grouping) |
| How much is it, and how did it change? | `area`, with the axis starting at zero |
| What makes up the total? | `area` or `column` with a [series](/docs/fusionstock/several-series#stack-series) |
| When was it set to a new level? | `step-line` |
| How did the price move within each day? | `candlestick` or `ohlc` |
| How far apart are the lowest and the highest? | `area-range` or `column-range` |

Use lines for several series, because areas cover each other. Columns and areas start at zero by default. A line can start at any value.

## Every type

| Type | Draws | Good for |
| --- | --- | --- |
| `line` | Straight lines between the points | Anything that rises and falls |
| `smooth-line` | Curves between the points | Slow changes, such as temperature |
| `step-line` | Level lines that jump | A value that holds until it changes, such as an interest rate |
| `area` | A line with its area filled | One series, or several stacked |
| `smooth-area` | A curve with its area filled | The same, for slow changes |
| `step-area` | A stepped line with its area filled | The same, for values that hold |
| `column` | One column for each stretch of time | Totals, such as rain in a month |
| `candlestick` | A candle from four numbers | Prices |
| `ohlc` | A bar from four numbers | Prices |
| `area-range` | A band from the lowest to the highest | Ranges over many days |
| `column-range` | A column from the lowest to the highest | Ranges over a few periods |

The curves of the smooth types pass through values that aren't in your data. Use them for values that change slowly, and draw straight lines for prices.

Every type can show values below zero. Columns go down from the zero line, and an area fills the space between the zero line and the curve.

## Candles and price bars

The types `candlestick` and `ohlc` show four numbers for each period:

- the **open**, the first price
- the **high**, the highest price
- the **low**, the lowest price
- the **close**, the last price

The thick body of a candle runs from the open to the close, and the thin lines reach the high and the low. A green candle closed above its open, and a red one below. The `ohlc` type draws a bar with the open on the left and the close on the right.

Your data needs a column for each of the four numbers. Name the columns in `value`.

```js example title="Dollar in yen, week by week" height=460 try="Type = dataSource.yAxis.0.plot.type: candlestick|ohlc"
{
  type: "timeseries",
  schema: [
    { name: "Week", type: "date", format: "%Y-%m-%d" },
    { name: "Open", type: "number" },
    { name: "High", type: "number" },
    { name: "Low", type: "number" },
    { name: "Close", type: "number" },
  ],
  data: "dollar-yen-weeks.json",
  dataSource: {
    chart: { theme: "nova-light", showLegend: 0 },
    caption: { text: "One dollar in yen" },
    subcaption: { text: "Weeks, from the noon rate in New York" },
    yAxis: [
      {
        plot: {
          type: "candlestick",
          value: { open: "Open", high: "High", low: "Low", close: "Close" },
        },
        title: "Yen for one dollar",
        format: { prefix: "¥" },
      },
    ],
    xAxis: {
      initialInterval: { from: "2026-01-05", to: "2026-12-14" },
      binning: { year: [], month: [1], week: [1], day: [], hour: [], minute: [], second: [] },
    },
  },
}
```

`binning` limits the length of a candle to a week or a month. Without `binning`, the chart chooses a length such as ten days, which doesn't fit weekly rows. When a candle covers several weeks, it takes the first opening price and the last closing price, with the highest and the lowest in between.

The theme sets the colors. To change them, style `bull` for the rising candles and `bear` for the falling ones:

```js
plotConfig: {
  candlestick: {
    style: {
      bull: { fill: "#1FBD87", stroke: "#1FBD87" },
      bear: { fill: "#F0507A", stroke: "#F0507A" },
    },
  },
}
```

Trading volume has another unit, so put it on a second y axis as columns. The chart draws the volume in a panel under the candles. `canvasHeightProportion` sets the heights of the panels, here three to one.

```js
dataSource: {
  chart: { theme: "nova-light", canvasHeightProportion: "3:1" },
  yAxis: [
    { plot: { type: "candlestick", value: { open: "Open", high: "High", low: "Low", close: "Close" } } },
    { plot: { type: "column", value: "Volume" }, title: "Volume" },
  ],
}
```

For a few candles without zoom, there is a simpler [candlestick chart](/docs/charts/candlestick).

## Ranges

The types `area-range` and `column-range` fill the space between two columns of your data. Use them for pairs of values, such as the lowest and the highest temperature of a day. Name the columns as `high` and `low` in `value`.

This chart shows the time the sun is up. The band starts at sunrise and ends at sunset, so its height is the length of the day.

```js example title="Sunrise to sunset in Ushuaia" height=440 try="Type = dataSource.yAxis.0.plot.type: area-range|column-range"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Sunrise", type: "number" },
    { name: "Sunset", type: "number" },
  ],
  data: "ushuaia-sun.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0722A", showLegend: 0 },
    caption: { text: "Sunrise to sunset in Ushuaia, Argentina" },
    subcaption: { text: "Every day of 2026" },
    yAxis: [
      {
        plot: {
          type: "area-range",
          name: "Daylight",
          value: { high: "Sunset", low: "Sunrise" },
        },
        title: "Hour of the day",
        min: 0,
        max: 24,
      },
    ],
  },
}
```

`name` sets the name of the band in the legend. The navigator under the chart draws the middle of the range as a line. Use `area-range` for hundreds of days, and `column-range` for a few periods that readers compare.

## Mix types on one chart

To draw two columns of your data on one axis, give `plot` a list. Each entry has its own type and color. Both use the same axis, so they need the same unit.

```js example title="Wind in winter, sun in summer" height=440 try="First = dataSource.yAxis.0.plot.0.type: column|area|line" try="Second = dataSource.yAxis.0.plot.1.type: line|step-line|column"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Wind", type: "number" },
    { name: "Solar", type: "number" },
  ],
  data: [
    ["2025-01", 15.7, 1.6],
    ["2025-02", 9.5, 3],
    ["2025-03", 8.4, 6.9],
    ["2025-04", 6.9, 9],
    ["2025-05", 9.7, 10.2],
    ["2025-06", 10.5, 10.5],
    ["2025-07", 7.7, 9.1],
    ["2025-08", 7.2, 9.7],
    ["2025-09", 12.1, 6.4],
    ["2025-10", 16.6, 3.6],
    ["2025-11", 12.7, 2.2],
    ["2025-12", 15.9, 1.5],
  ],
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#C99A1E" },
    caption: { text: "Wind and solar power in Germany" },
    yAxis: [
      {
        plot: [
          { value: "Wind", type: "column" },
          { value: "Solar", type: "line" },
        ],
        title: "Fed into the grid",
        format: { suffix: " TWh" },
      },
    ],
  },
}
```

The chart draws the entries in the order of the list. Put the columns first and the line after them, or the columns cover the line.

When the units differ, give each column of data its own y axis. [Several series](/docs/fusionstock/several-series#one-panel-for-each-number) shows how.

## The type in the navigator

The navigator, the strip under the chart, draws all your data at a small size. Columns become thin lines there, so an area is often easier to read. Set `typeInNavigator` in the plot:

```js
plot: { value: "Sunshine", type: "column", typeInNavigator: "area" }
```

`typeInNavigator` takes `line` or `area`. A plot of the type `column` also takes `column`, which is how it looks without the setting. The price types, `candlestick` and `ohlc`, take `line` or `area`.

## Thickness, points and fill

`plotConfig` styles every plot of one type. The styles use the property names of SVG, such as `stroke` for a line and `fill` for an area.

```js
dataSource: {
  plotConfig: {
    line: { style: { plot: { "stroke-width": 3 } } },
    area: { style: { area: { "fill-opacity": 0.3 } } },
  },
}
```

To style a single plot, put a `style` with the same keys into that plot. Set the color of a plot with `paletteColors`, as a color in its style has no effect. [Styles](/docs/fusionstock/styles) covers the other parts of the chart.

## Common problems

| What you see | What to do |
| --- | --- |
| Four lines in four panels where candles should be | A name in `value` doesn't match its column. Names are case-sensitive |
| Fewer candles than rows | The chart puts several into one. Zoom in, or limit the lengths with [`binning`](/docs/fusionstock/grouping#choose-the-length-of-a-point) |
| Columns change their height with the zoom | A sum grows with the length of its period. Set one length with `binning` |
| Columns cover the line | Put the line after the columns in the `plot` list |
| The color in a style is ignored | Set `chart.paletteColors`, or `paletteColor` in the schema |

## Related

```tiles
- [Several series](/docs/fusionstock/several-series) Compare lines, or stack them.
- [Grouping by time](/docs/fusionstock/grouping) Sums, averages and the length of a point.
- [Axes](/docs/fusionstock/axes) Dates, units, limits and skipped days.
- [Candlestick charts](/docs/charts/candlestick) Prices for a few days or weeks.
```
