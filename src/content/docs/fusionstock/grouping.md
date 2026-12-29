---
title: Grouping by time
line: Choose how much time goes into one point
search: Group a time series by day, week or month
description: Set how many days or months go into one point of a FusionStock chart, and whether the point shows their sum or their average.
---

When your rows don't all fit on the screen, a FusionStock chart puts neighboring rows into one point. Four years of daily prices become about 145 points of ten days each. When a reader zooms into a few months, each day has a point of its own.

By default, the chart chooses the length of a point and shows the average of its rows. That suits prices and temperatures. Change it when a point has to mean something exact, such as the orders in March:

- `aggregation` sets what a point shows, such as the sum.
- `binning` sets how long a point can be, such as one month.

This chart holds 3,613 days. Each button sets the length of a point.

```js example title="The same days in weeks, months and years" height=440
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Extra", type: "number" },
  ],
  data: "day-length.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#12C0DE", showLegend: 0 },
    caption: { text: "How much longer than 24 hours a day is" },
    subcaption: { text: "In thousandths of a second" },
    yAxis: [{ plot: { value: "Extra", type: "line" }, title: "Extra time", format: { suffix: " ms" } }],
  },
  actions: {
    "Weeks": (chart) => {
      chart.setBinning({ year: [], month: [], week: [1], day: [], hour: [], minute: [], second: [] });
    },
    "Months": (chart) => {
      chart.setBinning({ year: [], month: [1], week: [], day: [], hour: [], minute: [], second: [] });
    },
    "Years": (chart) => {
      chart.setBinning({ year: [1], month: [], week: [], day: [], hour: [], minute: [], second: [] });
    },
  },
}
```

Points of one week show how the length of the day changes with the seasons. Points of one year hide the seasons and show the change over ten years.

The tooltip names the period that a point covers, such as "June 10 - 19, 2024". When a value isn't the one you expect, check that period first.

## Choose what a point shows

Set `aggregation` in the plot.

- Use `sum` for amounts that add up, such as rain or orders.
- Use `avg` for levels, such as temperatures or prices. This is the default.

Each column of this chart covers twelve months of sunshine. Click the buttons to change what the columns show.

```js example title="Oxford's sunshine, year by year" height=440 try="Each year shows = dataSource.yAxis.0.plot.aggregation: sum|avg|max|min|first|last|count"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Sunshine", type: "number" },
  ],
  data: "oxford-sun.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#C99A1E", showLegend: 0 },
    caption: { text: "Sunshine in Oxford" },
    subcaption: { text: "Twelve months to a column" },
    yAxis: [
      {
        plot: { value: "Sunshine", type: "column", aggregation: "sum" },
        title: "Hours of sunshine",
      },
    ],
    xAxis: {
      binning: { year: [1], month: [], day: [], hour: [], minute: [], second: [] },
    },
    tooltip: { outputTimeFormat: { year: "%Y" } },
  },
}
```

The sum shows the sunshine of a whole year, from 1,205 hours in 1981 to 1,650 in 1970. The average shows one month of that year. "Max" shows the sunniest month, and "count" shows 12, as every year has 12 rows. Use "count" to check for missing rows.

| Aggregation | The point shows |
| --- | --- |
| `avg` | The average of the rows. This is the default |
| `sum` | The total |
| `min` | The lowest value |
| `max` | The highest value |
| `first` | The earliest value |
| `last` | The latest value |
| `count` | The number of values |

Candles and ranges set the values of a point themselves:

- A candle takes the first open and the last close. In between, it takes the highest and the lowest price.
- A range takes the highest value of `high` and the lowest value of `low`.

> [!WARNING]
> A sum grows with the length of its point. Set one length with `binning`, or the values change every time a reader zooms.

### Show the average and the extremes

An average hides the highest and the lowest days. To show them, add a range plot and name the same column as `high` and as `low`. The band then runs from the lowest to the highest day of each point.

```js example title="Every month's highs, lows and average" height=460
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Yen", type: "number" },
  ],
  data: "dollar-yen.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#B9A8FF,#5A34E0" },
    caption: { text: "One dollar in yen, month by month" },
    subcaption: { text: "The band runs from the lowest to the highest day" },
    yAxis: [
      {
        plot: [
          { value: { high: "Yen", low: "Yen" }, type: "area-range", name: "Lowest to highest" },
          { value: "Yen", type: "line" },
        ],
        title: "Yen for one dollar",
        format: { prefix: "¥" },
        min: 120,
      },
    ],
    xAxis: {
      binning: { year: [], month: [1], day: [], hour: [], minute: [], second: [] },
    },
  },
}
```

A wide band shows a month with large changes. In July 2024, the price moved between ¥150.38 and ¥161.73. The line shows the average of the same days.

## Choose the length of a point

By default, the chart chooses a length that suits the zoom, from years to milliseconds. `xAxis.binning` limits that choice. Give each unit a list of the steps you allow, and an empty list for the units you don't want.

```js
xAxis: {
  // Months when zoomed out, weeks and days when zoomed in
  binning: { year: [], month: [1], week: [1], day: [1], hour: [], minute: [], second: [] },
}
```

The chart still changes the length with the zoom, but takes only lengths from your lists. With a single entry, such as `month: [1]`, every point is one month at any zoom.

| Your data | Lists to fill. All others stay empty |
| --- | --- |
| Sums that people report by month | `month: [1]` |
| Weekly prices | `month: [1]` and `week: [1]` |
| Business figures by quarter | `month: [3]` |
| Every row on its own | The unit of your rows, such as `day: [1]` |

Name every unit in `binning`. A unit you leave out keeps its default steps, so `binning: { day: [1] }` still allows months.

| Unit | Default steps |
| --- | --- |
| `year` | 1, 2, 3, 5 |
| `month` | 1, 2, 3, 4, 6 |
| `day` | 1, 2, 3, 5, 6, 10, 15 |
| `hour` | 1, 2, 3, 4, 6, 8, 12 |
| `minute`, `second` | 1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30 |

A point is never shorter than the step between your rows, so monthly data can't show days.

## Group by week

A chart uses weeks only when you allow them in `binning`. Weeks start on Monday. To start them on Sunday, set `chart.startOfWeek` to `0`.

```js
dataSource: {
  chart: { startOfWeek: 0 },
  xAxis: { binning: { year: [], month: [], week: [1], day: [], hour: [], minute: [], second: [] } },
}
```

## Write your own aggregation

When none of the seven values of `aggregation` fits, write a function, for example to count the days above a limit.

1. Give the function a name in `customAggregatorData`.
2. Use that name as the `aggregation` of the plot.

FusionStock calls the function once for each row of a point, with the result so far and the next value. For the first row, the result so far is `null`.

This function counts the months with more than 180 hours of sunshine:

```js
const chart = new FusionCharts({
  type: "timeseries",
  renderAt: "chart",
  width: "100%",
  height: 420,
  customAggregatorData: [
    {
      aggregatorFunctionName: "brightMonths",
      aggregatorFunction: (soFar, value) => (soFar || 0) + (value > 180 ? 1 : 0),
    },
  ],
  dataSource: {
    data: table,
    yAxis: [{ plot: { value: "Sunshine", type: "column", aggregation: "brightMonths" } }],
  },
});
```

The components for React and other frameworks don't pass `customAggregatorData` on. With a component, register the function once, before the first chart:

```js
FusionCharts.DataStore.Aggregators.aggregatorStore.register(
  "brightMonths",
  (soFar, value) => (soFar || 0) + (value > 180 ? 1 : 0),
);
```

## Read or change the length from your page

| Method | What it does |
| --- | --- |
| `chart.getCurrentBin()` | Returns the length on screen, such as `{ unit: "month", multiplier: 1 }` |
| `chart.setBinning({ … })` | Sets new lists. It takes the same object as `binning` |
| `chart.setCurrentBin({ unit: "day", multiplier: 1 })` | Zooms in until each point has that length |

## Common problems

| What you see | What to do |
| --- | --- |
| The values don't match your rows | The point covers several rows. Read its dates in the tooltip, and set `binning` |
| Sums change with the zoom | Allow only one length in `binning` |
| The first or last column is low with `sum` | It covers only a part of its month or year. Start and end your data at a full one |
| `binning` seems to have no effect | Name every unit, with `[]` for those you don't want |
| The chart shows an average, although you set another `aggregation` | The name in `aggregation` has a typo. Compare it with the table |

## Related

```tiles
- [Data engine](/docs/fusionstock/data-engine) Totals and averages for the rest of your page.
- [Axes](/docs/fusionstock/axes) Dates, units, limits and skipped days.
- [Time navigator](/docs/fusionstock/time-navigator) Choose what the chart shows first.
- [Events and methods](/docs/fusionstock/events-and-methods) Follow the zoom from your page.
```
