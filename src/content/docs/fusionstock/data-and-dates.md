---
title: Data and dates
line: Tell the chart how to read your rows
search: Dates and time zones in a time series chart
description: Describe your columns and date formats in a schema, and handle time zones and missing values in a FusionStock chart.
---

A FusionStock chart needs a schema with your rows. The schema is a list that names each column and gives its type. It also says how your dates are written. Always give a date column its format. Without one, `5/3/2026` is read month first, as May 3, even when your rows mean March 5.

Use this page when you connect your own data to a FusionStock chart. If you haven't drawn one yet, start with [Your first time series](/docs/fusionstock/first-chart).

The first sections cover the schema and the rows. The later ones cover date formats, then time zones, then missing values.

This chart has a year and a month in each date, written as `1967-01`.

```js example title="Sunshine in Oxford, month by month" height=430 try="Draw as = dataSource.yAxis.0.plot.type: column|area|line"
{
  type: "timeseries",
  schema: [
    // "1967-01" is a year and a month.
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Sunshine", type: "number" },
  ],
  data: "oxford-sun.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#C99A1E", showLegend: 0 },
    caption: { text: "Hours of sunshine in Oxford" },
    subcaption: { text: "Every month from 1967 to 1984" },
    yAxis: [
      {
        plot: { value: "Sunshine", type: "column" },
        title: "Sunshine in the month",
        format: { suffix: " h" },
      },
    ],
  },
}
```

Each row of this chart looks like `["1967-01", 64.2]`. The first entry of the schema says that the text is a date in the format `%Y-%m`. The second entry says that a number follows. The names `Month` and `Sunshine` are your choice. `plot.value` says which column to draw.

## The schema

Give the schema one entry for each column of a row, in the same order.

| Key | What it holds |
| --- | --- |
| `name` | The name of the column. `yAxis` and the other settings refer to the column by this name |
| `type` | `"date"`, `"number"` or `"string"` |
| `format` | For a date column: how the date is written, in the codes below |
| `paletteColor` | For a number column: the color of its line, such as `"#F0507A"` |

The type decides what the chart does with a column.

| Type | What the chart does with it |
| --- | --- |
| `date` | Places the rows on the time axis. A chart needs one |
| `number` | Draws it as a line or another plot. A chart needs at least one |
| `string` | Splits the rows into [several series](/docs/fusionstock/several-series), one for each name |

With two date columns, such as an order date and a delivery date, the chart uses the first one. To use the other one, name it in `xAxis.plot`.

## The rows

Write each row as an array, and put the oldest row first. When the newest row comes first, the chart draws its axes without a line.

```js
const data = [
  ["1967-01", 64.2],
  ["1967-02", 88.2],
  ["1967-03", 174.6],
];
```

If your rows come in another order, sort the table before you draw it.

Edit the last rows of this table, or pick another one, and the chart draws the new rows:

```source time-series-table
```

```js
const { sort } = FusionCharts.DataStore.Operators;
const table = new FusionCharts.DataStore().createDataTable(data, schema);

const dataSource = {
  data: table.query(sort({ column: "Month", order: "asc" })),
};
```

Two rows can have the same date. The chart puts them into one point, which shows their average, or their sum if you [set it](/docs/fusionstock/grouping).

Many servers send objects instead of arrays. Turn them into arrays before you build the table:

```js
const data = rows.map((row) => [row.month, row.hours]);
```

The table also accepts objects, such as `{ Month: "1967-01", Sunshine: 64.2 }`, with the names from the schema as keys.

> [!WARNING]
> In rows written as objects, a value of `0` is read as missing. Use arrays when your numbers can be zero.

## Numbers

Use numbers for the values. Text works too when it is written like a number, such as `"64.2"`. Remove thousands separators first, because `"1,234"` is read as 1. Text that isn't a number counts as a missing value, and so does empty text.

Keep units out of the data. Write `64.2`, not `"64.2 h"`, and add the unit with [`format`](/docs/fusionstock/axes#write-the-values) on the axis.

## Date formats

A date format is a pattern that looks like your date, with a code in place of each part. A code is a percent sign and a letter. To write a format:

1. Take one date, such as `5 Mar 2026`.
2. Replace each part with its code: `5` becomes `%d`, `Mar` becomes `%b` and `2026` becomes `%Y`.
3. Keep the characters in between, such as spaces and commas. The result is `%d %b %Y`.

These are common formats.

| Your dates look like | Format |
| --- | --- |
| `2026-03-05` | `%Y-%m-%d` |
| `5/3/2026`, day first | `%d/%m/%Y` |
| `3/5/2026`, month first | `%m/%d/%Y` |
| `Mar 2026` | `%b %Y` |
| `March 5, 2026` | `%B %d, %Y` |
| `5 Mar 2026 4:07 PM` | `%d %b %Y %I:%M %p` |
| `2026-03-05T16:07:09Z` | `%Y-%m-%dT%H:%M:%S%Z` |
| `2026-03-05T16:07:09.123Z` | `%Y-%m-%dT%H:%M:%S.%L%Z` |
| `1772723229000`, milliseconds since 1970 | `%Q` |
| `1772723229`, seconds since 1970 | `%s` |

A leading zero is optional when FusionStock reads a date: `%d` reads both `5` and `05`. All other characters have to match. If the format and the text don't match, the date becomes 1 January 1970, with no error. Check these three cases:

- `%b` reads the short name in three letters. `Sep` works and `Sept` doesn't.
- A JavaScript `Date` object isn't text. Pass `date.getTime()` with the format `%Q` instead.
- `%q` reads a quarter together with its letter. `Q3 2026` takes the format `%q %Y`, with no `Q` of your own in it.

The same codes write dates on the [time axis](/docs/fusionstock/axes#dates-on-the-time-axis) and in tooltips. The table lists every code, with the result for 5 March 2026 at 16:07:09.

| Code | Stands for | Writes |
| --- | --- | --- |
| `%Y` | Year | 2026 |
| `%y` | Year in two digits | 26 |
| `%q` | Quarter, with its letter | Q1 |
| `%m` | Month in two digits | 03 |
| `%b` | Short name of the month | Mar |
| `%B` | Name of the month | March |
| `%W` | Week of the year, from Monday | 09 |
| `%d` | Day of the month in two digits | 05 |
| `%j` | Day of the year | 064 |
| `%a` | Short name of the weekday | Thu |
| `%A` | Name of the weekday | Thursday |
| `%H` | Hour, 00 to 23 | 16 |
| `%I` | Hour, 01 to 12 | 04 |
| `%p` | AM or PM | PM |
| `%M` | Minute | 07 |
| `%S` | Second | 09 |
| `%L` | Millisecond | 045 |
| `%Z` | Time zone | +0100 |

To write a number without its leading zero, put a hyphen after the percent sign. `%-d` writes 5, and `%-I` writes 4.

## Time zones

Dates without hours need no time zone. Every reader sees the same day on the chart, wherever they are.

Data with hours needs a zone, because 4 PM in Oslo and 4 PM in Tokyo are different moments. Write the zone after each time, as in `2026-06-15T16:00:00Z` for UTC or `2026-06-15T18:00:00+02:00` for a zone two hours ahead. End the format with `%Z`, and choose which time the chart shows.

| The chart shows | Setting | A reader in New York sees 16:00 UTC as |
| --- | --- | --- |
| Each reader's own time | None | 12 PM |
| UTC for everyone | `chart.enableUTC: 1` | 4 PM |

Each reader's own time suits events in many places, such as visits to a website. UTC suits a shared record, such as the log of a server.

```js
const schema = [
  { name: "Time", type: "date", format: "%Y-%m-%dT%H:%M:%S%Z" },
  { name: "Requests", type: "number" },
];

const data = [
  ["2026-06-15T16:00:00Z", 12],
  ["2026-06-15T17:00:00Z", 15],
];

// UTC for everyone. Leave the setting out for each reader's own time.
const dataSource = {
  chart: { theme: "nova-light", enableUTC: 1 },
};
```

To show every reader the hours as you wrote them, add a `Z` to each time and set `enableUTC: 1`. The opening hours of a shop are an example. The hour on the chart is then the hour in your data.

> [!WARNING]
> Hours without a zone appear one hour late in summer, in places where the clocks change. Write a zone after each time to avoid it.

## Missing values

Use `null` for a missing value. The line breaks there, so readers see that a value is missing. Set `connectNullData: 1` in the plot to join the points on either side with a dashed line instead.

This chart has values for seven of thirteen years. Turn "Join the gaps" off and on to compare.

```js example title="Beijing's air, with the years that weren't checked" height=420 try="Join the gaps = dataSource.yAxis.0.plot.connectNullData: 0|1"
{
  type: "timeseries",
  schema: [
    { name: "Year", type: "date", format: "%Y" },
    { name: "PM2.5", type: "number" },
  ],
  data: [
    ["2013", 89.5],
    ["2014", null],
    ["2015", null],
    ["2016", null],
    ["2017", 58],
    ["2018", null],
    ["2019", null],
    ["2020", 38],
    ["2021", 33],
    ["2022", 30],
    ["2023", 32],
    ["2024", null],
    ["2025", 27],
  ],
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#12C0DE", showLegend: 0 },
    caption: { text: "Fine dust in Beijing's air" },
    subcaption: { text: "Mean of the year" },
    yAxis: [
      {
        plot: { value: "PM2.5", type: "line", connectNullData: 1 },
        title: "PM2.5",
        format: { suffix: " µg/m³" },
        min: 0,
      },
    ],
  },
}
```

Without `connectNullData`, the years 2013 and 2017 don't show, because a single point between two gaps has no line. For data with single points, join the gaps or draw columns.

To change the look of the dashed line, style `line.null`:

```js
plot: {
  value: "PM2.5",
  connectNullData: 1,
  style: { "line.null": { "stroke-dasharray": "2 6", "stroke-width": 1 } },
}
```

In an area, `area.null` styles the fill, for example with a lower `"fill-opacity"`.

Dates without a row leave a gap too. FusionStock takes the shortest step between two rows, and expects a value at every such step. For days that never have a value, such as weekends, [skip them on the axis](/docs/fusionstock/axes#skip-weekends).

## Load the rows

The rows are plain JSON, so any server can send them. Build the table when they arrive.

```js
const response = await fetch("/api/sunshine");
const data = await response.json();
const table = new FusionCharts.DataStore().createDataTable(data, schema);
```

[Your first time series](/docs/fusionstock/first-chart#load-the-rows-from-your-server) shows the rest of the program. To add rows later, see [live data](/docs/fusionstock/live-data).

## Common problems

| What you see | What to do |
| --- | --- |
| The year 1970 | The `format` doesn't match your dates. Compare them character by character |
| Days and months swapped | Use `%d/%m/%Y` when the day comes first, and `%m/%d/%Y` when the month does |
| Axes with no line | Sort the rows from the oldest to the newest |
| Zeros turn into gaps | Pass the rows as arrays, not as objects |
| Hours one too late in summer | Write the zone behind each time, and end the format with `%Z`. See [time zones](#time-zones) |
| Dates one day early for some readers | Give every date column a `format`. Without one, dates are read as UTC |
| A line broken into short pieces | Many values are missing. Set `connectNullData`, or draw columns |

## Related

```tiles
- [Data engine](/docs/fusionstock/data-engine) Filter, sort and sum the rows in the browser.
- [Several series](/docs/fusionstock/several-series) Split one table into many lines.
- [Axes](/docs/fusionstock/axes) Dates, units, limits and skipped days.
- [Live data](/docs/fusionstock/live-data) Add rows while the chart is on screen.
```
