---
title: Candlestick chart
line: Follow a price through every period
search: Candlestick charts with volume, in code
description: Show where a price opened and closed in every period, and how far it moved in between. A volume chart fits below.
---

A candlestick chart shows four prices for every period, such as a day or a week. Each period is one candle:

- The thick **body** runs from the opening price to the closing price.
- The thin lines, called **wicks**, reach the highest and the lowest price.
- The color says whether the price rose or fell.

This page shows you how to build a candlestick chart from weekly prices and add details to it, such as the volume of trade.

```js example title="The dollar in yen, week by week" height=460 try="Draw as = plotPriceAs: candlestick|bar|line"
{
  type: "candlestick",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What a US dollar cost in yen",
      subCaption: "Weekly, July to October 2026",
      plotPriceAs: "candlestick",
      numberPrefix: "¥",
      pYAxisMinValue: 152,
      pYAxisMaxValue: 166,
      bullFillColor: "#1FBD87",
      bullBorderColor: "#1FBD87",
      bearFillColor: "#F0507A",
      bearBorderColor: "#F0507A",
    },
    categories: [{ category: [{ x: 1, label: "Jul" }, { x: 5, label: "Aug" }, { x: 10, label: "Sep" }, { x: 14, label: "Oct" }] }],
    dataset: [
      {
        data: [
          { x: 1, open: 162.28, high: 162.67, low: 161.31, close: 161.31 },
          { x: 2, open: 162.32, high: 162.43, low: 162.13, close: 162.43 },
          { x: 3, open: 162.59, high: 163.8, low: 162.59, close: 163.71 },
          { x: 4, open: 163.71, high: 163.86, low: 159.16, close: 159.16 },
          { x: 5, open: 156.96, high: 158.45, low: 156.96, close: 157.54 },
          { x: 6, open: 158.9, high: 159.35, low: 158.9, close: 159.21 },
          { x: 7, open: 159.34, high: 159.58, low: 158.45, close: 158.91 },
          { x: 8, open: 159.17, high: 159.97, low: 159.17, close: 159.97 },
          { x: 9, open: 159.74, high: 160.03, low: 155.39, close: 156.11 },
          { x: 10, open: 154.24, high: 154.24, low: 153.5, close: 153.71 },
          { x: 11, open: 154.42, high: 156.87, low: 154.42, close: 156.87 },
          { x: 12, open: 157.46, high: 158.92, low: 157.18, close: 157.18 },
          { x: 13, open: 157.44, high: 157.81, low: 157.25, close: 157.81 },
          { x: 14, open: 157.97, high: 158.34, low: 157.97, close: 158.34 },
          { x: 15, open: 158.36, high: 158.84, low: 158, close: 158 },
          { x: 16, open: 158.49, high: 158.49, low: 156.87, close: 156.87 },
        ],
      },
    ],
  },
}
```

A green candle closed higher than it opened, and a red one closed lower. In the fourth week the dollar lost more than four yen, which gives the long red body.

## When to use a candlestick chart

Use a candlestick chart for prices that move all day, such as stocks and currencies, when readers want to know what happened within each period.

| Your data | Use instead |
| --- | --- |
| Only closing prices | A [line chart](/docs/charts/line-and-area) |
| Thousands of periods, with zoom and real dates | [Candles in FusionStock](/docs/fusionstock/plot-types) |
| Only the turns of a price | A [kagi chart](/docs/charts/kagi) |
| Several prices compared | [One line for each](/docs/charts/multi-series), as a change in percent |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The candlestick chart is in the module `fusioncharts/powercharts`, which you load after the main one.

Each period needs four prices and a number for its place. If your data has dates, [turn them into numbers](#from-dates-to-numbers) first.

## Build a candlestick chart

1. **Set the type** to `candlestick`.
2. **Number the periods.** Give every candle an `x`. Count from 1, in the order of time.
3. **Add the prices.** Each entry in `dataset[0].data` takes the four prices, as in the code below.
4. **Name some periods.** Add labels to `categories[0].category`, each with the `x` of its candle. One for the first candle of each month is enough.
5. **Set the price axis.** Set `pYAxisMinValue` and `pYAxisMaxValue` close to the lowest and the highest price.

```js program title="A first candlestick chart"
{
  type: "candlestick",
  dataSource: {
    chart: {
      caption: "What a US dollar cost in yen",
      numberPrefix: "¥",
      pYAxisMinValue: 156,
      pYAxisMaxValue: 165,
      theme: "nova-light",
    },
    categories: [{ category: [{ x: 1, label: "Jul" }, { x: 5, label: "Aug" }] }],
    dataset: [
      {
        data: [
          { x: 1, open: 162.28, high: 162.67, low: 161.31, close: 161.31 },
          { x: 2, open: 162.32, high: 162.43, low: 162.13, close: 162.43 },
          { x: 3, open: 162.59, high: 163.8, low: 162.59, close: 163.71 },
          { x: 4, open: 163.71, high: 163.86, low: 159.16, close: 159.16 },
          { x: 5, open: 156.96, high: 158.45, low: 156.96, close: 157.54 },
          { x: 6, open: 158.9, high: 159.35, low: 158.9, close: 159.21 },
        ],
      },
    ],
  },
}
```

You see one candle for each entry, green or red, with a price axis on the right. If all candles are in the same place, `x` holds a text or a date. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a candlestick chart

```js parts title="The parts of a candlestick chart" height=440
{
  type: "candlestick",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What a US dollar cost in yen",
      pYAxisName: "Yen for a dollar",
      numberPrefix: "¥",
      pYAxisMinValue: 156,
      pYAxisMaxValue: 165,
      bullFillColor: "#1FBD87",
      bullBorderColor: "#1FBD87",
      bearFillColor: "#F0507A",
      bearBorderColor: "#F0507A",
      showLegend: 0,
    },
    categories: [{ category: [{ x: 1, label: "Jul" }, { x: 5, label: "Aug" }] }],
    dataset: [
      {
        data: [
          { x: 1, open: 162.28, high: 162.67, low: 161.31, close: 161.31 },
          { x: 2, open: 162.32, high: 162.43, low: 162.13, close: 162.43 },
          { x: 3, open: 162.59, high: 163.8, low: 162.59, close: 163.71 },
          { x: 4, open: 163.71, high: 163.86, low: 159.16, close: 159.16 },
          { x: 5, open: 156.96, high: 158.45, low: 156.96, close: 157.54 },
          { x: 6, open: 158.9, high: 159.35, low: 158.9, close: 159.21 },
          { x: 7, open: 159.34, high: 159.58, low: 158.45, close: 158.91 },
          { x: 8, open: 159.17, high: 159.97, low: 159.17, close: 159.97 },
        ],
      },
    ],
    trendset: [
      {
        name: "Average of four weeks",
        color: "#8A6EFF",
        thickness: 2,
        set: [
          { x: 1, value: 161.31 }, { x: 2, value: 161.87 }, { x: 3, value: 162.48 }, { x: 4, value: 161.65 },
          { x: 5, value: 160.71 }, { x: 6, value: 159.91 }, { x: 7, value: 158.7 }, { x: 8, value: 158.91 },
        ],
      },
    ],
    trendlines: [{ line: [{ startValue: 160, displayValue: "¥160", color: "#C99A1E", thickness: 2 }] }],
  },
}
---
- 355,186 [Body](#the-data-of-a-candlestick-chart) From the opening to the closing price.
- 446,300 [Wick](#the-data-of-a-candlestick-chart) From the lowest to the highest price.
- 279,127 [Rising candle](#colors) It closed higher than it opened.
- 104,176 [Falling candle](#colors) It closed lower.
- 688,97 [Price axis](#the-price-axis) The scale of the prices. It doesn't start at zero.
- 470,227 [Average](#add-an-average) A line that you work out yourself.
- 66,218 [Trend line](#mark-a-price-or-a-week) Marks a price that matters.
- 156,393 [Label](#the-data-of-a-candlestick-chart) A name below a candle, where you want one.
```

## Chart types

| Type | Draws |
| --- | --- |
| `candlestick` | Candles, price bars or a line, chosen with `plotPriceAs` |

`plotPriceAs` changes the look without a change of the data:

| `plotPriceAs` | Draws |
| --- | --- |
| `candlestick` | Candles. This is the default |
| `bar` | A line from low to high, with a tick for the open and one for the close |
| `line` | One line through the closing prices, or through the opening prices with `plotClosingPrice: 0` |

## The data of a candlestick chart

Each entry in `data` is one candle. `x` is a number that says where the candle is.

```js
categories: [{ category: [{ x: 1, label: "Jul" }, { x: 5, label: "Aug" }] }],
dataset: [
  {
    data: [
      { x: 1, open: 162.28, high: 162.67, low: 161.31, close: 161.31 },
      { x: 2, open: 162.32, high: 162.43, low: 162.13, close: 162.43 },
    ],
  },
]
```

The names under the chart come from `categories`, through the same `x`. You don't need a name for every candle.

> [!WARNING]
> `x` must be a number. If it holds a date or another text, the chart draws all candles in the same place and gives no message.

```settings candlestick data
x
open
high
low
close
volume
color
toolText
```

### From dates to numbers

Sort the entries by date. Their place in the list is then their `x`:

```js
const data = prices.map((day, i) => ({
  x: i + 1,
  open: day.open,
  high: day.high,
  low: day.low,
  close: day.close,
  toolText: `${day.date}<br>Closed at ${day.close}`,
}));
```

This code also puts the date into the tooltip, so readers can still see it.

### Days without trading

A missing `x` leaves a gap. To avoid gaps at weekends, number only the days that have a price, as the code above does. To show that a market was closed, skip the number.

## The price axis

Prices move by a few percent. On an axis from zero, every candle would be a thin line at the top. Set both ends of the axis near the lowest and the highest price.

A candlestick chart has one axis for the prices and one for the volume. The names of their settings start with `pYAxis` and `vYAxis`.

```settings candlestick
pYAxisName
pYAxisMinValue
pYAxisMaxValue
vYAxisName
showVolumeChart
volumeHeightPercent
```

## Colors

A rising price is called "bull" and a falling one "bear". The settings use these names:

```settings candlestick
bullFillColor
bullBorderColor
bearFillColor
bearBorderColor
```

- Set the fill and the border together. Otherwise the wicks have another color than the body.
- Green means a rise in Europe and America. In China and Japan, red means a rise.
- Choose two colors of different brightness for readers who can't tell green from red.

## Volume

Volume is how much was traded in a period. Add a `volume` to the entries, and a second chart with columns appears below the prices.

```js
{ x: 1, open: 162.28, high: 162.67, low: 161.31, close: 161.31, volume: 48200 }
```

`volumeHeightPercent` sets the share of the height for the volume, from 20 to 80. `showVolumeChart: 0` hides the volume without a change of the data.

## Add an average

A moving average shows the direction of a price over the last few periods. `trendset` draws it as a line over the candles, from values that you work out. This function does it for closing prices:

```js
const average = (prices, count) =>
  prices.map((_, i) => {
    const last = prices.slice(Math.max(0, i - count + 1), i + 1);
    const sum = last.reduce((total, p) => total + p.close, 0);
    return { x: i + 1, value: sum / last.length };
  });
```

```js example title="Candles with an average" height=460 try="Dashed = dataSource.trendset.0.dashed: 0|1" try="Thickness = dataSource.trendset.0.thickness: 1|2|4"
{
  type: "candlestick",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The dollar in yen, with the average of four weeks",
      numberPrefix: "¥",
      pYAxisMinValue: 152,
      pYAxisMaxValue: 166,
      bullFillColor: "#12C0DE",
      bullBorderColor: "#12C0DE",
      bearFillColor: "#F0722A",
      bearBorderColor: "#F0722A",
    },
    categories: [{ category: [{ x: 1, label: "Jul" }, { x: 5, label: "Aug" }, { x: 10, label: "Sep" }, { x: 14, label: "Oct" }] }],
    dataset: [
      {
        data: [
          { x: 1, open: 162.28, high: 162.67, low: 161.31, close: 161.31 },
          { x: 2, open: 162.32, high: 162.43, low: 162.13, close: 162.43 },
          { x: 3, open: 162.59, high: 163.8, low: 162.59, close: 163.71 },
          { x: 4, open: 163.71, high: 163.86, low: 159.16, close: 159.16 },
          { x: 5, open: 156.96, high: 158.45, low: 156.96, close: 157.54 },
          { x: 6, open: 158.9, high: 159.35, low: 158.9, close: 159.21 },
          { x: 7, open: 159.34, high: 159.58, low: 158.45, close: 158.91 },
          { x: 8, open: 159.17, high: 159.97, low: 159.17, close: 159.97 },
          { x: 9, open: 159.74, high: 160.03, low: 155.39, close: 156.11 },
          { x: 10, open: 154.24, high: 154.24, low: 153.5, close: 153.71 },
          { x: 11, open: 154.42, high: 156.87, low: 154.42, close: 156.87 },
          { x: 12, open: 157.46, high: 158.92, low: 157.18, close: 157.18 },
          { x: 13, open: 157.44, high: 157.81, low: 157.25, close: 157.81 },
          { x: 14, open: 157.97, high: 158.34, low: 157.97, close: 158.34 },
          { x: 15, open: 158.36, high: 158.84, low: 158, close: 158 },
          { x: 16, open: 158.49, high: 158.49, low: 156.87, close: 156.87 },
        ],
      },
    ],
    trendset: [
      {
        name: "Average of four weeks",
        color: "#8A6EFF",
        thickness: 2,
        dashed: 0,
        set: [
          { x: 1, value: 161.31 }, { x: 2, value: 161.87 }, { x: 3, value: 162.48 }, { x: 4, value: 161.65 },
          { x: 5, value: 160.71 }, { x: 6, value: 159.91 }, { x: 7, value: 158.7 }, { x: 8, value: 158.91 },
          { x: 9, value: 158.55 }, { x: 10, value: 157.18 }, { x: 11, value: 156.67 }, { x: 12, value: 155.97 },
          { x: 13, value: 156.39 }, { x: 14, value: 157.55 }, { x: 15, value: 157.83 }, { x: 16, value: 157.75 },
        ],
      },
    ],
    trendlines: [{ line: [{ startValue: 160, displayValue: "¥160", color: "#C99A1E" }] }],
  },
}
```

The average turned down in the fourth week. When the candles moved above it again in September, the fall was over. `trendset` is a list, so one chart can hold several lines, such as a short and a long average.

## Mark a price or a week

Three things mark a part of the chart: a trend line at a price, a vertical zone over some periods, and a color on a single candle.

```js example title="One week stands out" height=460 try="Zone = dataSource.vtrendlines.0.line.0.isTrendZone: 0|1" try="Price line dashed = dataSource.trendlines.0.line.0.dashed: 0|1"
{
  type: "candlestick",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "In one week of July the dollar lost ¥4.55",
      numberPrefix: "¥",
      pYAxisMinValue: 152,
      pYAxisMaxValue: 166,
      bullFillColor: "#3E92F0",
      bullBorderColor: "#3E92F0",
      bearFillColor: "#F0722A",
      bearBorderColor: "#F0722A",
    },
    categories: [{ category: [{ x: 1, label: "Jul" }, { x: 5, label: "Aug" }, { x: 10, label: "Sep" }] }],
    dataset: [
      {
        data: [
          { x: 1, open: 162.28, high: 162.67, low: 161.31, close: 161.31 },
          { x: 2, open: 162.32, high: 162.43, low: 162.13, close: 162.43 },
          { x: 3, open: 162.59, high: 163.8, low: 162.59, close: 163.71 },
          { x: 4, open: 163.71, high: 163.86, low: 159.16, close: 159.16, color: "#8A6EFF", borderColor: "#8A6EFF", displayValue: "Down ¥4.55" },
          { x: 5, open: 156.96, high: 158.45, low: 156.96, close: 157.54 },
          { x: 6, open: 158.9, high: 159.35, low: 158.9, close: 159.21 },
          { x: 7, open: 159.34, high: 159.58, low: 158.45, close: 158.91 },
          { x: 8, open: 159.17, high: 159.97, low: 159.17, close: 159.97 },
          { x: 9, open: 159.74, high: 160.03, low: 155.39, close: 156.11 },
          { x: 10, open: 154.24, high: 154.24, low: 153.5, close: 153.71 },
          { x: 11, open: 154.42, high: 156.87, low: 154.42, close: 156.87 },
          { x: 12, open: 157.46, high: 158.92, low: 157.18, close: 157.18 },
        ],
      },
    ],
    trendlines: [{ line: [{ startValue: 160, displayValue: "¥160", color: "#C99A1E", thickness: 2, dashed: 1 }] }],
    vtrendlines: [{ line: [{ startValue: 3.5, endValue: 4.5, isTrendZone: 1, displayValue: " ", color: "#8A6EFF", alpha: 15 }] }],
  },
}
```

- `trendlines` marks a price. See [trend lines](/docs/customization/trend-lines) for all its settings.
- `vtrendlines` marks periods, by their `x`. A zone from 3.5 to 4.5 covers the fourth candle.
- A space in the `displayValue` of the zone hides its number.
- `displayValue` on a candle prints a text above it.

## Text of the tooltip

By default the tooltip lists the four prices, and the volume if there is one. To write your own text, set `plotToolText`:

| Placeholder | Prints |
| --- | --- |
| `$openDataValue` | The opening price |
| `$highDataValue` | The highest price |
| `$lowDataValue` | The lowest price |
| `$closeDataValue` | The closing price |
| `$volumeDataValue` | The volume |

Leave out `Data`, as in `$openValue`, for the number without its format. `$label` is empty on this chart, so write the date of a candle into its own `toolText`.

## React to a click

The event `dataPlotClick` runs when a reader clicks a candle. It passes the `x` and the four prices.

```js
events: {
  dataPlotClick(event, args) {
    console.log(args.x, args.open, args.high, args.low, args.close);
  },
}
```

## Common problems

| What you see | What to do |
| --- | --- |
| All candles in one place | `x` holds a date or a text. Use numbers |
| Flat candles at the top | Set `pYAxisMinValue` near the lowest price |
| Gaps every few candles | `x` counts weekends too. Number only the days with a price |
| No volume chart | The entries have no `volume`, or `showVolumeChart` is `0` |
| A candle with a strange shape | Check its prices. The chart draws them without a check, even if the high is below the low |
| Bodies and wicks in different colors | Set the fill color and the border color |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Candlestick demo](/demos/stock/candlestick) The chart with its code in every framework.
- [Candlestick settings](/docs/api/settings/candlestick) Every setting, by the part of the chart it changes.
- [Candles in FusionStock](/docs/fusionstock/plot-types) Years of prices with zoom and real dates.
- [Kagi chart](/docs/charts/kagi) Only the turns of a price, without the noise.
```
