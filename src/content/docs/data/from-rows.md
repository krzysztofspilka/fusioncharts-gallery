---
title: Turn rows into series
line: Group and sum rows in plain JavaScript
search: Turn database rows into chart series
description: Group, sum, sort and fill the rows of a database or an API in plain JavaScript, and hand the result to a chart.
---

A database or an API gives you a flat list of rows. A chart needs one value for each name, or a list of names and a list of series. This page shows the plain JavaScript that takes you from one to the other.

Use it when the rows arrive in the browser as they are. If you write the query yourself and the table is large, [let the database add things up](/docs/data/from-a-database#1-let-the-database-add-things-up) instead, so that fewer rows travel to the page.

| You want | Go to |
| --- | --- |
| One total for each name | [Add up the rows](#add-up-the-rows) |
| One series for each group | [Make several series](#make-several-series) |
| The largest first | [Sort the entries](#sort-the-entries) |
| A place for months without rows | [Fill the gaps](#fill-the-gaps) |
| The largest few, and one entry for the others | [Keep the top entries and add up the rest](#keep-the-top-entries-and-add-up-the-rest) |
| Shares instead of amounts | [Show percent of the total](#show-percent-of-the-total) |
| Months instead of days | [Turn dates into labels](#turn-dates-into-labels) |

The chart below starts with two years. The button loads [a file with 64 rows](/docs/data/uk-power.json), one for each year and source, and makes four series of them.

```js example title="From 64 rows to four series" height=420 try="Percent = stack100Percent: 0|1"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "UK electricity from four sources",
      numberSuffix: " TWh",
      stack100Percent: 0,
    },
    categories: [{ category: [{ label: "2010" }, { label: "2025" }] }],
    dataset: [
      { seriesName: "Coal", data: [{ value: 107.6 }, { value: 0 }] },
      { seriesName: "Gas", data: [{ value: 175.7 }, { value: 93.2 }] },
      { seriesName: "Nuclear", data: [{ value: 62.1 }, { value: 35.9 }] },
      { seriesName: "Wind and solar", data: [{ value: 10.3 }, { value: 106.6 }] },
    ],
  },
  actions: {
    "Load the 64 rows": async (chart) => {
      const rows = await (await fetch("/docs/data/uk-power.json")).json();
      console.log(`The first of ${rows.length} rows: ${JSON.stringify(rows[0])}`);

      const years = [...new Set(rows.map(([year]) => year))];
      const sources = [...new Set(rows.map(([, source]) => source))];
      const amounts = new Map(rows.map(([year, source, amount]) => [`${source} ${year}`, amount]));

      chart.setJSONData({
        chart: chart.getJSONData().chart,
        categories: [{ category: years.map((label) => ({ label })) }],
        dataset: sources.map((seriesName) => ({
          seriesName,
          data: years.map((year) => ({ value: amounts.get(`${seriesName} ${year}`) })),
        })),
      });
    },
  },
}
```

A `Set` keeps each year once and each source once. The `Map` holds the amount for each pair of source and year. Then every source becomes a series, with one value for each year.

## Draw a chart from your rows

You need rows with at least two fields: one that names things and one with a number. In this section a row looks like `{ year: "2025", source: "Gas", twh: 93.2 }`.

1. Save the functions below as `rows.js`.
2. Decide which field goes along the axis. Here it is `year`.
3. Decide whether a second field splits the rows into series. Here it is `source`.
4. Call `toSeries` with the names of your fields. With no second field, call `sumBy`.
5. Pass the result to the chart as its `dataSource`.

```js title="rows.js"
const hasNumber = (value) => value !== null && value !== undefined && value !== "" && !Number.isNaN(Number(value));

// One entry for each name, with the sum of its rows.
export function sumBy(rows, name, number) {
  const totals = new Map();
  for (const row of rows) {
    if (!hasNumber(row[number])) continue;
    const label = String(row[name]);
    totals.set(label, (totals.get(label) ?? 0) + Number(row[number]));
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}

// The categories and the dataset of a chart with several series.
export function toSeries(rows, { label, series, value, labels = [...new Set(rows.map((row) => String(row[label])))] }) {
  const names = [...new Set(rows.map((row) => String(row[series])))];
  return {
    categories: [{ category: labels.map((text) => ({ label: text })) }],
    dataset: names.map((seriesName) => {
      const totals = new Map(sumBy(rows.filter((row) => String(row[series]) === seriesName), label, value).map((entry) => [entry.label, entry.value]));
      return { seriesName, data: labels.map((text) => (totals.has(text) ? { value: totals.get(text) } : {})) };
    }),
  };
}
```

```js title="chart.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";
import { toSeries } from "./rows.js";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

const rows = [
  { year: "2010", source: "Gas", twh: 175.7 },
  { year: "2010", source: "Wind and solar", twh: 10.3 },
  { year: "2025", source: "Gas", twh: 93.2 },
  { year: "2025", source: "Wind and solar", twh: 106.6 },
];

new FusionCharts({
  type: "mscolumn2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "UK electricity", numberSuffix: " TWh" },
    ...toSeries(rows, { label: "year", series: "source", value: "twh" }),
  },
}).render();
```

You see two groups of columns, 2010 and 2025, and a legend with Gas and Wind and solar. If the chart has no columns, compare the names of the fields with `console.log(rows[0])`.

## Add up the rows

`sumBy` makes the `data` of a chart with one series. Several rows with the same name become one entry:

```js
const data = sumBy(rows, "source", "twh");
// [{ label: "Gas", value: 268.9 }, { label: "Wind and solar", value: 116.89999999999999 }]
```

JavaScript adds decimals with tiny errors, as in the last value. The chart rounds what it shows, so readers see 116.9.

To count rows instead of adding up a field, give each row the number 1:

```js
const data = sumBy(rows.map((row) => ({ ...row, count: 1 })), "source", "count");
```

For an average, divide the sum by the count. Never take the average of averages, because groups of different sizes would then weigh the same.

## Make several series

`toSeries` returns `categories` and `dataset`. The function does three things that are common sources of mistakes:

- **It turns names into text.** A `label` or a `seriesName` that is a number doesn't work in FusionCharts.
- **It keeps every place filled.** The chart matches values to names by their position. A pair without a row becomes `{}`, so later values don't move.
- **It adds up repeated pairs.** Two rows for the same year and source become one value.

[Data format](/docs/data/format#several-series) explains the two lists.

### Rows that hold several numbers

Some rows have a field for each series, such as `{ year: "2025", gas: 93.2, wind: 106.6 }`. They need no grouping. Name the fields, and make one series for each:

```js
const fields = { gas: "Gas", wind: "Wind and solar" };

const dataSource = {
  chart: { theme: "nova-light" },
  categories: [{ category: rows.map((row) => ({ label: String(row.year) })) }],
  dataset: Object.entries(fields).map(([field, seriesName]) => ({
    seriesName,
    data: rows.map((row) => ({ value: row[field] })),
  })),
};
```

## Sort the entries

FusionCharts draws the entries in the order of the list. For one series, sort the list by value:

```js
const sorted = [...data].sort((a, b) => b.value - a.value);
```

The largest entry comes first. `[...data]` makes a copy, because `sort` changes the list it works on.

For several series, sort the rows before you call `toSeries`. It keeps the order in which the names first appear:

```js
const byYear = [...rows].sort((a, b) => a.year.localeCompare(b.year));
```

Sort dates while they are still written as `2025-03`. Month names such as "Mar" sort by the alphabet, and April comes first.

## Fill the gaps

A month in which nothing happened has no row, so it is missing from the axis. Pass `toSeries` the full list of names as `labels`:

```js
const months = Array.from({ length: 12 }, (_, i) => `2025-${String(i + 1).padStart(2, "0")}`);
const series = toSeries(rows, { label: "month", series: "source", value: "twh", labels: months });
```

Each month now has its place, and a month without a row stays empty. When no row means zero, such as a month without orders, write the zero:

```js
for (const { data } of series.dataset) for (const point of data) point.value ??= 0;
```

[Missing values](/docs/data/missing-values) shows how a gap and a zero look on a chart.

## Keep the top entries and add up the rest

A chart with 40 columns is hard to read. Keep the largest entries, and add up all others in one:

```js title="rows.js"
export function topAndRest(data, count, restName = "All others") {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const rest = sorted.slice(count);
  if (rest.length < 2) return sorted;
  return [...sorted.slice(0, count), { label: restName, value: rest.reduce((sum, { value }) => sum + value, 0) }];
}
```

The button in this example keeps the three largest of six entries:

```js example title="The top three and the rest" height=400
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where the UK's electricity came from in 2010",
      numberSuffix: " TWh",
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE",
    },
    data: [
      { label: "Coal", value: 107.6 },
      { label: "Gas", value: 175.7 },
      { label: "Nuclear", value: 62.1 },
      { label: "Wind and solar", value: 10.3 },
      { label: "Bioenergy and hydro", value: 15.9 },
      { label: "Oil and other", value: 10.5 },
    ],
  },
  actions: {
    "Keep the top three": (chart) => {
      const { chart: settings, data } = chart.getJSONData();
      const sorted = [...data].sort((a, b) => b.value - a.value);
      const rest = sorted.slice(3).reduce((sum, { value }) => sum + Number(value), 0);
      chart.setJSONData({ chart: settings, data: [...sorted.slice(0, 3), { label: "All others", value: rest }] });
    },
  },
}
```

The entry "All others" holds 36.7 TWh, the sum of three sources. Keep it at the end even when it is large, because it is a group and not a single source. Say in the caption or a note what the group holds.

## Show percent of the total

Two chart types work out shares without any code:

| Chart | What to do |
| --- | --- |
| Pie and doughnut | Set `showPercentValues: 1`. The Nova themes show percent without it |
| Stacked columns, bars and areas | Set `stack100Percent: 1`. Try it in the first example on this page |

For a bar or a column chart, work out the shares yourself, and set the unit:

```js
const total = data.reduce((sum, { value }) => sum + value, 0);
const shares = data.map(({ label, value }) => ({ label, value: (value / total) * 100 }));

const settings = { theme: "nova-light", numberSuffix: "%", decimals: 1 };
```

Work out the total from all rows, before you drop any. Rounded shares can add up to 99.9 or 100.1, so round with `decimals` and keep the exact numbers in the data.

## Turn dates into labels

Rows often have a date for each day, and the chart needs months. Cut the date first, then group by the result:

```js
const byMonth = sumBy(rows.map((row) => ({ ...row, month: row.date.slice(0, 7) })), "month", "amount");
```

`"2025-03-14".slice(0, 7)` is `"2025-03"`. Change it into a readable label at the very end, after grouping and sorting:

```js
const format = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const data = byMonth.map(({ label, value }) => ({ label: format.format(new Date(label)), value }));
```

This example does so with [24 rows](/docs/data/germany-power.json), whose dates look like `2025-01`:

```js example title="From dates to months" height=400
{
  type: "msline",
  dataSource: {
    chart: { theme: "nova-light", caption: "Germany's wind and solar power in 2025", yAxisName: "Terawatt hours" },
    categories: [{ category: [{ label: "2025-01" }, { label: "2025-02" }, { label: "2025-03" }] }],
    dataset: [
      { seriesName: "Wind", data: [{ value: 15.7 }, { value: 9.5 }, { value: 8.4 }] },
      { seriesName: "Solar", data: [{ value: 1.6 }, { value: 3 }, { value: 6.9 }] },
    ],
  },
  actions: {
    "Load the year": async (chart) => {
      const rows = await (await fetch("/docs/data/germany-power.json")).json();
      const months = [...new Set(rows.map(([month]) => month))].sort();
      const short = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

      chart.setJSONData({
        chart: chart.getJSONData().chart,
        categories: [{ category: months.map((month) => ({ label: short.format(new Date(month)) })) }],
        dataset: ["Wind", "Solar"].map((seriesName) => ({
          seriesName,
          data: months.map((month) => ({ value: rows.find((row) => row[0] === month && row[1] === seriesName)?.[2] })),
        })),
      });
    },
  },
}
```

`timeZone: "UTC"` matters. Without it, a reader west of London sees December for January, because `2025-01` means midnight in UTC.

For thousands of dates, use [FusionStock](/docs/fusionstock/grouping). It takes the rows as they are and groups them itself.

## Check the values

JavaScript joins text instead of adding it, so `"12" + "5"` is `"125"`. Many databases send decimals as text to keep them exact. `sumBy` turns them into numbers with `Number`, and skips a field that is empty or not a number.

A skipped row can hide a mistake in your data. While you develop, look for such rows:

```js
const broken = rows.filter((row) => Number.isNaN(Number(row.twh)));
if (broken.length) console.warn(`${broken.length} rows without a number`, broken[0]);
```

`Number("1,200")` isn't a number. Remove the commas first, as the [CSV page](/docs/data/csv#handle-separators-quotes-and-empty-cells) shows.

## Common problems

| What you see | What to do |
| --- | --- |
| Values stand above the wrong names | A series has fewer entries than there are names. Put `{}` in the empty places, as `toSeries` does |
| The chart stays empty | A field name is wrong. Compare it with `console.log(rows[0])` |
| A sum such as `012.55` | The numbers are text. Turn each into a number with `Number` before you add |
| Labels are missing | `label` is a number. Use `String(row.year)` |
| April comes before January | The months were sorted as names. Sort the dates, then format them |
| Labels are one month off | Add `timeZone: "UTC"` to the date format |

## Related

```tiles
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [From a database](/docs/data/from-a-database) From an SQL query to a chart.
- [CSV and spreadsheets](/docs/data/csv) Read a file into rows.
- [Missing values](/docs/data/missing-values) Gaps, zeros and lines that break.
```
