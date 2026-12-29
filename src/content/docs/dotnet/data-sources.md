---
title: Data sources
line: Feed a chart from SQL Server or a file
search: Charts from SQL Server or CSV in C#
description: Feed a FusionCharts.NET chart from your own data, such as SQL Server or a CSV file, and make sure it reads your dates right.
---

A FusionCharts.NET chart reads its rows from a `DataModel`, and the model reads them from a data source. Each kind of source has a class of its own. You can start with a file and move to a database later, and the code for the chart stays the same.

The model also finds out which columns hold dates and which hold numbers. To filter or group the rows before the chart draws them, see the [data engine](/docs/dotnet/data-engine).

## Pick a source

| Your data is in | Use |
| --- | --- |
| A `DataTable` or a list | `StaticSource` |
| SQL Server | `MsSqlClass` |
| A CSV file | `CsvFileSource` |
| A JSON file | `JsonFileSource` |
| Another database, or a web service | Your own code to read it, and then `StaticSource` with a `DataTable` |

All of these classes are in `FusionCharts.DataEngine`. The next two lines are always the same:

```csharp
var model = new DataModel();
model.DataSources.Add(source);
```

Give the model to a chart with `column.Data.Source = model`. Several charts can share one model.

This chart comes from the [CSV file](#a-csv-file) in this guide. The file has a column with the names and one with the numbers, and the chart draws one column for each row:

```js example title="Three rows of a CSV file" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity in 2024",
      numberSuffix: " TWh",
      showValues: 1,
      paletteColors: "#F0722A,#8A6EFF,#1FBD87",
    },
    data: [
      { label: "Germany", value: 74.1 },
      { label: "Spain", value: 58.3 },
      { label: "Brazil", value: 70.7 },
    ],
  },
}
```

## A list

Copy the fields you need into a `DataTable`. This works for anything you can loop over, such as the result of an Entity Framework query:

```csharp
var table = new DataTable();
table.Columns.Add("Country", typeof(string));
table.Columns.Add("Solar", typeof(double));

foreach (var row in rows)
{
    table.Rows.Add(row.Country, row.Solar);
}

var source = new StaticSource(table);
```

The types of the columns decide what the chart can do with them:

| The column holds | Use | The chart takes it for |
| --- | --- | --- |
| Names | `typeof(string)` | The labels |
| Amounts | `typeof(double)` | A series |
| Days or times | `typeof(DateTime)` | The time axis of a time series |

A number stored as text can't be drawn. For a row without a number, add `DBNull.Value` in its place.

## SQL Server

Name the table or the view:

```csharp
var connection = configuration.GetConnectionString("Energy");
var source = new MsSqlClass(connection, DataBaseClass.SourceType.TABLE, "SolarByCountry");
```

`SourceType` says what the last argument is:

| Source type | The last argument |
| --- | --- |
| `TABLE` | The name of a table |
| `VIEW` | The name of a view |
| `QUERY` | A whole SQL query |

Keep the connection string in the settings of your app or in a secret store, and not in the code. It holds the password of your database.

`MsSqlClass` can also take the parts one by one. With Windows sign-in, name the server and the database. With a SQL Server account, put its name and password in front of them:

```csharp
var source = new MsSqlClass("server", "database", DataBaseClass.SourceType.VIEW, "SolarByCountry");
```

> [!WARNING]
> Never build the SQL for `QUERY` from something a reader typed. It runs as it is, so a reader could change your data.

### A query with a value from the reader

Fill a `DataTable`, and pass the value as a parameter:

```csharp
using System.Data;
using System.Data.SqlClient;
using FusionCharts.DataEngine;

var table = new DataTable();
using (var sql = new SqlConnection(connection))
using (var command = new SqlCommand("SELECT Country, Solar FROM SolarByCountry WHERE Region = @region", sql))
using (var adapter = new SqlDataAdapter(command))
{
    command.Parameters.AddWithValue("@region", region);
    adapter.Fill(table);
}

var source = new StaticSource(table);
```

This also works for every other database, such as PostgreSQL or MySQL. Only the names of the classes for the connection change.

Group and filter in the query, with `WHERE` and `GROUP BY`. It then sends a few rows over the network, where a whole table may send millions. [Data from a database](/docs/data/from-a-database) has queries to start from.

## A CSV file

```csharp
var source = new CsvFileSource(Path.Combine(environment.ContentRootPath, "Data", "solar.csv"));
```

The first line of the file holds the names of the columns, and each other line is one row:

```text title="Data/solar.csv"
country,region,year,twh
Germany,Europe,2024,74.1
Spain,Europe,2024,58.3
Brazil,Americas,2024,70.7
```

- Put commas between the values.
- Write numbers without a thousands separator, as in `1500` and not `1,500`.
- A web address works in place of the path.
- For a file on a network drive that asks for a sign-in, add two more arguments, the user name and the password.

The Code tab of this example holds the whole page in C#. The chart is drawn in your browser from the same file.

```source csv-file-on-the-server
```

## A JSON file

```csharp
var source = new JsonFileSource(Path.Combine(environment.ContentRootPath, "Data", "solar.json"));
```

The file is a list with one object for each row:

```json title="Data/solar.json"
[
  { "country": "Germany", "twh": 74.1 },
  { "country": "Spain", "twh": 58.3 }
]
```

Every object needs the same keys, because they become the columns of the table. A web address works in place of the path.

Here is the same chart, with the C# that reads a JSON file:

```source json-file-on-the-server
```

## Dates and countries

`3/4/2025` is a day in March or a day in April, depending on the country. Tell the model which one your file means, before you add the source:

```csharp
model.DataSourceDateformat = "dd/MM/yyyy";
```

You can also name the country, and the model reads dates the way people write them there:

```csharp
using System.Globalization;

model.Culture = new CultureInfo("en-GB");
```

For years with two digits, set the last year they can mean. With `2010`, the year `19` is read as 1919:

```csharp
model.Culture.Calendar.TwoDigitYearMax = 2010;
```

If the file has times too, write them into the format, as in `"MM/dd/yyyy hh:mm tt"`. The letters are those of [.NET](https://learn.microsoft.com/dotnet/standard/base-types/custom-date-and-time-format-strings), and not those of FusionStock.

## See what the model holds

When a chart looks wrong, look at the rows first. `Data` is a `DataTable`, so you can print it like any other:

```csharp
foreach (DataRow row in model.Data.Rows)
{
    Console.WriteLine(string.Join(", ", row.ItemArray));
}
```

Then look at the types of the columns. `model.ColumnSchema` has them too, as a list:

```csharp
foreach (DataColumn column in model.Data.Columns)
{
    Console.WriteLine($"{column.ColumnName}: {column.DataType.Name}");
}
```

Look for a column with the wrong type. Numbers become text when one row says "n/a", and dates become text when their format isn't set.

## Free the memory

A model keeps its rows as long as it lives. For large files, call `Dispose()` on the model and on the source after `Render()`:

```csharp
Chart = column.Render();
model.Dispose();
source.Dispose();
```

For a page that many people open, don't read the source again for each of them. Keep the result of `Render()` in the memory cache of ASP.NET for a few minutes.

## Common problems

| What you see | What to do |
| --- | --- |
| A file isn't found | The path starts at the folder the app runs in. Build it from `ContentRootPath`, as in the example for a [CSV file](#a-csv-file) |
| Days and months are swapped | Set `DataSourceDateformat` before you add the source |
| A column is missing on the chart | It holds text. [Look at the types](#see-what-the-model-holds) |
| The chart works on your computer and not on the server | The account of the web server may not read the file or the database |
| Old numbers after a change in the file | The result is still in your cache, or the browser kept the page |

## Related

```tiles
- [Data engine](/docs/dotnet/data-engine) Filter, group and sort the rows.
- [Charts](/docs/dotnet/charts) Choose which columns to draw.
- [Time series](/docs/dotnet/time-series) Rows for a chart over time.
- [ASP.NET](/docs/frameworks/aspnet) Charts from JSON you write yourself.
```
