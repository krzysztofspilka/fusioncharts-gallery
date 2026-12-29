---
title: Data engine
line: Filter and group rows in C#
search: Filter and group the data of a chart in C#
description: Turn the rows of a DataModel into the rows you want to draw, with a few lines of C#, before FusionCharts.NET draws them.
---

The data engine turns the rows you have into the rows you want to draw. A table may hold every country and every year, where the chart shows three regions in one year. With a few lines of C#, you change the rows of a [`DataModel`](/docs/dotnet/data-sources) in the memory of your server.

Every method returns a new model and leaves the first one as it was. So you can chain the methods, and make several charts from one source without reading it twice.

When the rows are in a database, do as much as you can there:

| Do it in | When |
| --- | --- |
| The database | The table is long, and you need a small part of it |
| The data engine | The rows come from a file, or several charts share them |

## Which methods there are

| You want to | Use |
| --- | --- |
| Keep the rows that meet a condition | [`Where`](#keep-some-of-the-rows) |
| Get one row for each group, with a total | [`GroupingWithAggregation`](#group-and-add-up) |
| Get one row for the whole table | [`Aggregate`](#one-number-for-the-whole-table) |
| Change the order | [`OrderBy`](#sort) |
| Keep the first rows | [`TopRecords`](#take-the-first-rows) |
| Turn rows into series | [`Pivot`](#turn-rows-into-series) |
| Work out a new column | [`AddNewCalculatedColumns`](#add-a-column) |
| Leave columns out | [`SelectColumns`](#keep-some-of-the-columns) |

## From a file to a chart

The examples in this guide use one file with the solar electricity of eight countries. It has a row for each country and year, from 2022 to 2024, in terawatt hours:

```text title="Data/solar.csv"
country,region,year,twh
Japan,Asia,2022,91.1
Japan,Asia,2023,96.4
Japan,Asia,2024,96.8
Germany,Europe,2022,60.3
```

This code keeps one year, adds up each region and puts the largest first:

```csharp
using FusionCharts.DataEngine;

var model = new DataModel();
model.DataSources.Add(new CsvFileSource(file)); // country, region, year, twh

var regions = new GroupColumn { "region" };
var total = new Aggregation { { "twh", Aggregation.Function.SUM } };
var largestFirst = new SortColumn { { "twh", SortColumn.Order.DESC } };

var result = model
    .Where("year = 2024")
    .GroupingWithAggregation(regions, total)
    .OrderBy(largestFirst);

column.Data.Source = result;
```

1. `Where` leaves 8 of the 24 rows.
2. `GroupingWithAggregation` makes 3 rows of them, one for each region.
3. `OrderBy` puts the 3 rows in order.

The chart then gets a small table with two columns:

```js example title="The chart of the result" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity of eight countries, by region",
      numberSuffix: " TWh",
      formatNumberScale: 0,
      showValues: 1,
      yAxisMaxValue: 1200,
      paletteColors: "#F0722A,#8A6EFF,#1FBD87",
    },
    data: [
      { label: "Asia", value: 935.8 },
      { label: "Americas", value: 374.5 },
      { label: "Europe", value: 193.5 },
    ],
  },
}
```

## Keep some of the rows

`Where` takes a condition as text. Start with the name of the column, and put no quotes around the value:

```csharp
var europe = model.Where("region = Europe and twh > 50");
```

Four of the 24 rows are left:

| country | region | year | twh |
| --- | --- | --- | --- |
| Germany | Europe | 2022 | 60.3 |
| Germany | Europe | 2023 | 63.9 |
| Germany | Europe | 2024 | 74.1 |
| Spain | Europe | 2024 | 58.3 |

These are the tests you can use:

| Test | Example | For |
| --- | --- | --- |
| `=` | `country = Spain` | Anything |
| `!=` | `country != Spain` | Anything |
| `is null` | `twh is null` | Anything |
| `is not null` | `twh is not null` | Anything |
| `begins with` | `country begins with S` | Text |
| `ends with` | `country ends with y` | Text |
| `contains` | `country contains an` | Text |
| `>` `>=` | `twh >= 50` | Numbers and dates |
| `<` `<=` | `twh < 50` | Numbers and dates |
| `is between` | `year is between 2020 to 2022` | Numbers and dates |

A name with a space needs no brackets here, as in `Order Date is between 1/22/2024 to 1/24/2024`. In dates, the month comes first.

Join conditions with `and` or `or`. When you need both, filter twice, so that the order is clear:

```csharp
var result = model
    .Where("region = Europe or region = Asia")
    .Where("year = 2024");
```

## Group and add up

`GroupingWithAggregation` makes one row for each group. Name the columns to group by, and what to do with each number:

```csharp
var perYear = model.GroupingWithAggregation(
    new GroupColumn { "region", "year" },
    new Aggregation { { "twh", Aggregation.Function.SUM } });
```

| Function | What it gives |
| --- | --- |
| `SUM` | The total |
| `AVERAGE` | The mean |
| `COUNT` | The number of rows |
| `MAX` | The largest |
| `MIN` | The smallest |

The result has only the columns you group by and the totals. All other columns are gone, because one row now stands for many. So group by every column that you want to keep.

You can add up more than one column. Give each its own function:

```csharp
var summary = model.GroupingWithAggregation(
    new GroupColumn { "country" },
    new Aggregation
    {
        { "twh", Aggregation.Function.MAX },
        { "year", Aggregation.Function.COUNT },
    });
```

`model.GroupBy(regions)` lists the groups with no numbers, for example to fill a menu.

### One number for the whole table

`Aggregate` sums up all rows in one. Use it for a number in the title or next to the chart:

```csharp
var all = model.Where("year = 2024").Aggregate(total);
var sum = Convert.ToDouble(all.Data.Rows[0]["twh"]);

column.SubCaption.Text = $"{sum:N0} TWh in all";
```

For the eight countries, that writes "1,504 TWh in all" under the title.

### Group dates

A date column needs the span to group by:

```csharp
var quarters = new GroupColumn { { "OrderDate", GroupColumn.DateGrouping.QUARTER } };
```

These are the steps you can group by:

| Long | Short |
| --- | --- |
| `YEAR` | `HOUR` |
| `HALFYEAR` | `MINUTE` |
| `QUARTER` | `SECOND` |
| `MONTH` | `MILLISECOND` |
| `DATE`, for whole days | `NONE`, for the exact time |

For a chart over many dates, you may not need this. A [time series](/docs/dotnet/time-series#group-the-rows-by-time) groups its rows by itself while the reader zooms.

## Sort

```csharp
var sorted = model.OrderBy(new SortColumn { { "twh", SortColumn.Order.DESC } });
```

`ASC` puts the smallest first. You also get that order without the second value. With more than one column, the second decides between rows that are equal in the first.

Sort columns and bars by their size, so that readers see the order without comparing. Sort by time when the labels are years or months.

## Take the first rows

Sort first, and then take as many rows as you want:

```csharp
var topFive = sorted.TopRecords(5);
```

If the table has fewer rows, you get them all. Say in the title that the chart shows the top five, so readers know that there are more.

For a long table, work in pages. This takes pages 2 and 3:

```csharp
model.PageSize = 15;
var middle = model.GetItemsFromPages(2, 3);
```

## Turn rows into series

A chart needs one column for each series. In the example file, the years are in rows, so a chart can't tell them apart. `Pivot` turns them into columns:

```csharp
var pivot = model.Pivot(
    new GroupColumn { "region" },
    new GroupColumn { "year" },
    new Aggregation { { "twh", Aggregation.Function.SUM } });

column.Data.Source = pivot;
```

| Argument | What it says |
| --- | --- |
| First | What the rows are |
| Second | What becomes a column |
| Third | How to add up the numbers that land in one cell |

The result has a text column and three number columns:

| region | 2022 | 2023 | 2024 |
| --- | --- | --- | --- |
| Asia | 518.4 | 680.6 | 935.8 |
| Americas | 235.2 | 289.5 | 374.5 |
| Europe | 143.4 | 165.8 | 193.5 |

The chart draws a series for each number column:

```js example title="The table after the pivot" height=400 try="Chart = type: mscolumn2d|msbar2d"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity of eight countries, by region",
      numberSuffix: " TWh",
      formatNumberScale: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
    },
    categories: [{ category: [{ label: "Asia" }, { label: "Americas" }, { label: "Europe" }] }],
    dataset: [
      { seriesName: "2022", data: [{ value: 518.4 }, { value: 235.2 }, { value: 143.4 }] },
      { seriesName: "2023", data: [{ value: 680.6 }, { value: 289.5 }, { value: 165.8 }] },
      { seriesName: "2024", data: [{ value: 935.8 }, { value: 374.5 }, { value: 193.5 }] },
    ],
  },
}
```

Swap the first two arguments, and the years become the labels, with a series for each region. For a column with dates, add the step, as in `new GroupColumn { { "OrderDate", GroupColumn.DateGrouping.YEAR } }`.

## Add a column

Write the sum, and then the name of the new column:

```csharp
var withGwh = model.AddNewCalculatedColumns(
    new CalculatedColumns { { "twh * 1000", "gwh" } });
```

A name with a space goes in square brackets, as in `[Unit Price] * Quantity`. You can use brackets and more than one column, such as `(Profit * 100) / Revenue` for a share in percent.

## Keep some of the columns

```csharp
var small = model.SelectColumns("country", "twh");
```

You can also leave the model as it is and [choose the columns on the chart](/docs/dotnet/charts#choose-the-columns-to-draw).

## Common problems

| What you see | What to do |
| --- | --- |
| No rows are left | The text in the condition differs from the data. Compare capitals and spaces, and leave out quotes |
| The chart still shows all rows | It draws the old model. Give it the new one that the method returned |
| One series in place of three | The years are in rows. [Turn them into columns](#turn-rows-into-series) |
| Each day is a group of its own | The date column has no step. Add a `DateGrouping` |
| The columns are in a strange order | Sort as the last step, after you group |
| A page with several charts is slow | Read the file once. Keep the first model, and make each chart from it |

## Related

```tiles
- [Data sources](/docs/dotnet/data-sources) Lists, SQL Server and files.
- [Charts](/docs/dotnet/charts) Draw the result.
- [Parts of a chart](/docs/dotnet/parts#mark-values-that-meet-a-condition) Color values with the same conditions.
- [Classes and properties](/docs/dotnet/classes#data-engine) Every class of the engine.
```
