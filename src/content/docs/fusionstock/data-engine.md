---
title: Data engine
line: Filter and group rows in the browser
search: Filter and group time series in the browser
description: Filter and group time series rows in the browser, with the data table that every FusionStock chart reads from.
---

Every FusionStock chart reads from a data table. You can also run queries on that table, for example to keep some of its rows or to add up the rows of a month. The queries run in the browser, on the rows you have loaded.

Use the data engine to draw a part of your rows, or to work out numbers that you show beside a chart, such as a ranking. You don't need it to draw a chart, or to show monthly totals on one. A chart [groups its own points](/docs/fusionstock/grouping).

You need a schema and rows, as in [Data and dates](/docs/fusionstock/data-and-dates).

The buttons of this example run three queries on the rows of the chart. Each button draws the table that comes back, and logs how many rows are in it.

```js example title="Filter the rows behind a chart" height=440
{
  type: "timeseries",
  schema: [
    { name: "Year", type: "date", format: "%Y" },
    { name: "Source", type: "string" },
    { name: "Power", type: "number" },
  ],
  data: "uk-power.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0507A,#F0722A,#8A6EFF,#1FBD87" },
    caption: { text: "Four sources of electricity in the UK" },
    series: "Source",
    yAxis: [{ plot: { value: "Power", type: "column" }, title: "Generation in a year", format: { suffix: " TWh" } }],
  },
  actions: {
    "Coal only": (chart) => {
      const { equals } = FusionCharts.DataStore.Operators;
      const source = chart.getJSONData();
      const all = source.data.getDataStore().getDataTable();
      const coal = all.query(equals("Source", "Coal"));
      console.log(`${coal.count()} of ${all.count()} rows`);
      chart.setJSONData({ ...source, data: coal });
    },
    "Big years only": (chart) => {
      const { filter } = FusionCharts.DataStore.Operators;
      const source = chart.getJSONData();
      const all = source.data.getDataStore().getDataTable();
      const big = all.query(filter((row, columns) => row[columns.Power] > 100));
      console.log(`${big.count()} of ${all.count()} rows`);
      chart.setJSONData({ ...source, data: big });
    },
    "Everything": (chart) => {
      const source = chart.getJSONData();
      chart.setJSONData({ ...source, data: source.data.getDataStore().getDataTable() });
    },
  },
}
```

"Coal only" keeps the rows with one name, and "Big years only" keeps the rows above 100 TWh. A query never changes the table it reads. `setJSONData` gives the chart the new table, and "Everything" gives it the first one again.

## Run your first query

1. **Create a table** from your rows and your schema with `createDataTable()`.
2. **Take an operation** from `FusionCharts.DataStore.Operators`, here `equals`.
3. **Pass it to `query()`.** You get a new table, and the first one stays as it was.

```js
const { equals } = FusionCharts.DataStore.Operators;

const table = new FusionCharts.DataStore().createDataTable(data, schema);
const coal = table.query(equals("Source", "Coal"));
```

`coal` is a data table with 16 rows. Pass it to a chart as `dataSource.data`, or [read numbers from it](#read-a-table).

## Read a table

A data table has methods that return its rows and facts about its columns. These are the results for the 16 rows of coal.

```js
coal.count(); // 16
coal.max("Power"); // 142.8
coal.getData(0, 1).data; // [[1262300400000, "Coal", 107.6, "0"]]
```

`getData()` returns rows as arrays, here one row from the start. Dates come back in milliseconds since 1970. The text at the end is an ID that the table adds.

| Method | What it returns |
| --- | --- |
| `count()` | The number of rows |
| `min(column)`, `max(column)` | The lowest and the highest value |
| `extents(column)` | Both at once, as `{ min, max }` |
| `unique(column)` | Every different value once, such as the names for a filter menu |
| `getData(start, count)` | Rows as arrays in `data`, and their columns in `schema`. Without numbers, you get all rows |
| `getSchema()` | The columns |

Use `unique()` to fill a menu in which readers choose a source:

```js
table.unique("Source"); // ["Coal", "Gas", "Nuclear", "Wind and solar"]
```

## Filter

Seven operations filter a data table. All except `filter()` take the name of a column.

| Operation | Keeps the rows where |
| --- | --- |
| `filter((row, columns) => …)` | Your function returns `true` |
| `equals(column, value)` | The column holds that value. Capitals don't matter in text |
| `between(column, from, to)` | The value is between the two, or equal to one of them |
| `greater(column, value)` | The value is higher |
| `greaterEquals(column, value)` | The value is higher or the same |
| `less(column, value)` | The value is lower |
| `lessEquals(column, value)` | The value is lower or the same |

The function in `filter()` gets each row as an array. `columns` gives the position of each column by name.

```js
const { filter } = FusionCharts.DataStore.Operators;
const big = table.query(filter((row, columns) => row[columns.Power] > 100));
```

Use the named operations for a single condition, as they are shorter. Use `filter()` when a condition depends on two columns, or when a row can meet one of several conditions:

```js
const picked = table.query(
  filter((row, columns) => row[columns.Source] === "Gas" || row[columns.Power] > 100),
);
```

### Filter by date

A data table stores dates as milliseconds since 1970, so compare with milliseconds. A filter with text such as `"2024"` finds nothing.

```js
const { greaterEquals } = FusionCharts.DataStore.Operators;
const recent = table.query(greaterEquals("Year", new Date(2020, 0, 1).getTime()));
```

To filter by a period that ends today, use `FusionCharts.Utils`. This query keeps the last three months:

```js
const { DatetimeUnits, duration, before } = FusionCharts.Utils;
const lastMonths = table.query(greaterEquals("Date", before(duration(DatetimeUnits.Month, 3))));
```

To count from another day, give `before()` that day in milliseconds as a second argument. `after()` counts forward.

## Group and sum

`groupBy()` puts rows into groups and calculates a number for each group, such as the total of each source. The first list says what to group by, and the second list says what to calculate.

Click a button to run an operation on the data of this chart. The results show under the chart, and the code of each button is in the options.

```js example title="Group, sort and pivot" height=400
{
  type: "timeseries",
  schema: [
    { name: "Year", type: "date", format: "%Y" },
    { name: "Source", type: "string" },
    { name: "Power", type: "number" },
  ],
  data: "uk-power.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0507A,#F0722A,#8A6EFF,#1FBD87" },
    caption: { text: "Four sources of electricity in the UK" },
    series: "Source",
    yAxis: [{ plot: { value: "Power", type: "line" }, title: "Generation in a year", format: { suffix: " TWh" } }],
  },
  actions: {
    "Rank the sources": (chart) => {
      const { groupBy, sort, pipe } = FusionCharts.DataStore.Operators;
      const table = chart.getJSONData().data;
      const ranking = table.query(
        pipe(
          groupBy([{ column: "Source" }], [{ column: "Power", operation: "sum", outputAs: "Total" }]),
          sort({ column: "Total", order: "desc" }),
        ),
      );
      ranking.getData().data.forEach(([source, total]) => console.log(source, Math.round(total)));
    },
    "Sum five years": (chart) => {
      const { groupBy } = FusionCharts.DataStore.Operators;
      const { DatetimeUnits, formatDate } = FusionCharts.Utils;
      const groups = chart.getJSONData().data.query(
        groupBy(
          [{ column: "Year", timeUnit: DatetimeUnits.Year, binSize: 5 }],
          [{ column: "Power", operation: "sum", outputAs: "Total" }],
        ),
      );
      groups.getData().data.forEach(([years, total]) => console.log("From", formatDate(years.start, "%Y"), Math.round(total)));
    },
    "Pivot": (chart) => {
      const { pivot } = FusionCharts.DataStore.Operators;
      const { DatetimeUnits } = FusionCharts.Utils;
      const wide = chart.getJSONData().data.query(
        pivot(
          [{ column: "Year", timeUnit: DatetimeUnits.Year, binSize: 1 }],
          "Source",
          [{ column: "Power", operation: "sum", outputAs: "TWh" }],
        ),
      );
      const { data, schema } = wide.getData(0, 1);
      schema.slice(1).forEach((column, i) => console.log(column.name.split(" --")[0], data[0][i + 1]));
    },
  },
}
```

"Rank the sources" adds up all the years of each source, and sorts the four totals. "Sum five years" adds up all four sources for every five years. The section on [pivot](#pivot) explains the third button.

To group by a text column, name the column. To group by time, add a unit and the number of units in a group.

```js
const { groupBy } = FusionCharts.DataStore.Operators;
const { DatetimeUnits } = FusionCharts.Utils;

const byFiveYears = table.query(
  groupBy(
    [{ column: "Year", timeUnit: DatetimeUnits.Year, binSize: 5 }],
    [{ column: "Power", operation: "sum", outputAs: "Total" }],
  ),
);
```

Each group of time comes back as an object with its `start` and its `end`. Here the first group runs from 2010 to 2014, with a total of 1,658 TWh.

These keys go in the first list, for each column you group by.

| Key | What it does |
| --- | --- |
| `column` | The column to group by |
| `timeUnit` | For dates: the unit, from `DatetimeUnits`. A date column needs one |
| `binSize` | The number of units in a group. The default is 1 |
| `startValue` | The date the first group starts at, in milliseconds. Earlier rows are left out |
| `weekStartFrom` | For weeks: the first day, such as `FusionCharts.Utils.Weekdays.Monday`. The default is Sunday |
| `outputAs` | A new name for the column |

`DatetimeUnits` has every unit from `Millisecond` to `Year`, including `Week` and `Quarter`.

To group by a business year that starts in April, group by twelve months and start on 1 April:

```js
{
  column: "Date",
  timeUnit: DatetimeUnits.Month,
  binSize: 12,
  startValue: new Date(2023, 3, 1).getTime(),
}
```

Both lists of `groupBy()` can hold several entries. Two columns in the first list give a group for each pair, such as every source in every year. Two entries in the second list give two numbers for each group:

```js
const summary = table.query(
  groupBy(
    [{ column: "Source" }],
    [
      { column: "Power", operation: "sum", outputAs: "Total" },
      { column: "Power", operation: "max", outputAs: "Best year" },
    ],
  ),
);
```

Always set `outputAs` for the numbers. Without `outputAs`, the new column gets a long name, such as `Power --fcsep-- sum`.

These values work for `operation`:

| Operation | What it calculates |
| --- | --- |
| `sum` | The total |
| `avg` | The average. This is the default |
| `count` | The number of rows |
| `min` | The lowest value |
| `max` | The highest value |
| `first` | The first value |
| `last` | The last value |
| `variance` | An object with the average as `avg` and the `variance` |
| `stddev` | An object with the average as `avg` and the standard deviation as `stddev` |

> [!TIP]
> To draw monthly totals, use [grouping by time](/docs/fusionstock/grouping) on the chart instead of `groupBy()`. A grouped table can't be drawn without a step in between.

### Draw a grouped table

A chart needs a date column, and a group of time has a start and an end instead of one date. A chart with a grouped table says "No data to display." To draw the groups, make rows from the start of each group, and create a new table.

```js
const groups = byFiveYears.getData().data;
const rows = groups.map(([years, total]) => [years.start, total]);

const table = new FusionCharts.DataStore().createDataTable(rows, [
  { name: "Years", type: "date", format: "%Q" }, // milliseconds
  { name: "Total", type: "number" },
]);
```

## Sort

`sort()` takes a column and an order, `asc` or `desc`. The default is `asc`, which puts the lowest value first. To sort equal values by a second column, give it a list.

```js
const { sort } = FusionCharts.DataStore.Operators;

table.query(sort({ column: "Power", order: "desc" }));
table.query(sort([{ column: "Source", order: "asc" }, { column: "Power", order: "desc" }]));
```

Together with `groupBy()`, `sort()` makes the ranking of the button "Rank the sources".

| Source | 2010 to 2025, in TWh |
| --- | --- |
| Gas | 1,907 |
| Wind and solar | 979 |
| Nuclear | 930 |
| Coal | 766 |

To sort by a calculation, pass a function. It gets two rows as arrays, as in the `sort()` method of JavaScript.

```js
// By power, highest first. The column is third in each row, so its position is 2.
table.query(sort((a, b) => b[2] - a[2]));
```

A chart needs its rows from the oldest date to the newest. Use any other order for lists only.

## Pivot

`pivot()` turns the values of a text column into columns. Use it when a table on your page or a file needs one row for each date.

Before the pivot, there is a row for each year and source:

| Year | Source | Power |
| --- | --- | --- |
| 2010 | Coal | 107.6 |
| 2010 | Gas | 175.7 |
| 2010 | Nuclear | 62.1 |
| 2010 | Wind and solar | 10.3 |

After the pivot, the four rows of 2010 are one row with four numbers:

| Year | Coal | Gas | Nuclear | Wind and solar |
| --- | --- | --- | --- | --- |
| 2010 | 107.6 | 175.7 | 62.1 | 10.3 |

`pivot()` takes three arguments:

1. The column that keeps its rows, written as in `groupBy()`.
2. The text column whose values become columns.
3. The numbers to fill in, written as in `groupBy()`.

```js
const { pivot } = FusionCharts.DataStore.Operators;
const { DatetimeUnits } = FusionCharts.Utils;

const wide = table.query(
  pivot(
    [{ column: "Year", timeUnit: DatetimeUnits.Year, binSize: 1 }],
    "Source",
    [{ column: "Power", operation: "sum", outputAs: "TWh" }],
  ),
);
```

Each new column is named after the value, followed by ` --fcsep-- ` and your `outputAs`, such as `Coal --fcsep-- TWh`. Cut the name at ` --fcsep-- ` before you show it to readers, as the "Pivot" button above does.

You don't need a pivot to draw several lines. Name the text column in [`series`](/docs/fusionstock/several-series), and the chart splits it.

## Choose columns

`select()` keeps the columns you name, in your order. With `exclude: true`, it keeps all the others. Use it before you print a table or pass it to other code.

```js
const { select } = FusionCharts.DataStore.Operators;

table.query(select(["Year", "Power"]));
table.query(select(["Source"], { exclude: true }));
```

## Calculate a column

`addColumns()` adds a column that is calculated from the others, such as a profit from a price and a cost. Unlike a query, `addColumns()` changes the table itself and returns nothing.

The data of this chart holds the times of sunrise and sunset. Click the button to calculate the length of each day.

```js example title="Add a column" height=430
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Sunrise", type: "number" },
    { name: "Sunset", type: "number" },
  ],
  data: "ushuaia-sun.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0722A,#8A6EFF" },
    caption: { text: "Sunrise and sunset in Ushuaia" },
    yAxis: [{ plot: ["Sunrise", "Sunset"], title: "Hours after midnight" }],
  },
  actions: {
    "Work out the daylight": (chart) => {
      const source = chart.getJSONData();
      const table = source.data;
      table.addColumns({
        name: "Daylight",
        type: "number",
        calcFn: (row, columns) => row[columns.Sunset] - row[columns.Sunrise],
      });
      console.log("Longest day", table.max("Daylight").toFixed(1), "hours");
      console.log("Shortest day", table.min("Daylight").toFixed(1), "hours");
      chart.setJSONData({ ...source, yaxis: [{ plot: ["Daylight"], title: "Hours of daylight" }] });
    },
  },
}
```

`calcFn` runs once for each row and returns the new value. It gets the row as an array and the positions of the columns by name, as in `filter()`. You can then use the new column like any other, for example to draw it or to sort by it.

## Run several operations at once

`pipe()` runs several operations one after the other. It makes one new table at the end, instead of one for each step.

```js
const { pipe, equals, sort } = FusionCharts.DataStore.Operators;

const bestYears = table.query(
  pipe(equals("Source", "Wind and solar"), sort({ column: "Power", order: "desc" })),
);
```

The position of a filter matters when you use `groupBy()`. A filter before `groupBy()` chooses which rows count. A filter after `groupBy()` chooses which totals to keep, and uses the name from `outputAs`:

```js
const { pipe, groupBy, greater } = FusionCharts.DataStore.Operators;

const bigSources = table.query(
  pipe(
    groupBy([{ column: "Source" }], [{ column: "Power", operation: "sum", outputAs: "Total" }]),
    greater("Total", 900),
  ),
);
```

## Add rows later

A data table belongs to a data store, and `appendRows()` adds rows to that store. Every table made from the first one gets the new rows too, filtered and grouped like the others.

```js
table.getDataStore().appendRows([["2026", "Gas", 12]]);
```

A chart on the page doesn't draw these rows. To add rows to a drawn chart, call [`feedData()`](/docs/fusionstock/live-data) on the chart.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display." after a query | The new table has no rows, or no date column. Check `count()` and `getSchema()` |
| A filter on dates finds nothing | Compare with milliseconds, not with text |
| "Column 'Power' is not found in the schema." | A filter behind `groupBy()` needs the name you gave in `outputAs` |
| "Invalid Unit provided" | Grouping by a date column needs a `timeUnit` |
| A sorted table draws no line | A chart needs the oldest row first. Sort by the date before you draw |

## Related

```tiles
- [Grouping by time](/docs/fusionstock/grouping) Show sums or averages on the chart.
- [Several series](/docs/fusionstock/several-series) Split one table into many lines.
- [Live data](/docs/fusionstock/live-data) Add rows while the chart is on screen.
- [Data and dates](/docs/fusionstock/data-and-dates) Schemas, date formats and time zones.
```
