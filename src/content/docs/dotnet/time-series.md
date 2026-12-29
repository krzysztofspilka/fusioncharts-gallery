---
title: Time series
line: Draw a FusionStock chart from C#
search: Time series charts in C# and ASP.NET
description: Draw a FusionStock chart from C#. Return the rows at an address of their own, and choose what readers see first.
---

The class `Charts.TimeSeriesChart` draws a FusionStock chart from C#. Use it for months or years of values, or for many thousands of rows. Readers zoom from ten years to one week, and the chart groups the rows to fit.

For a few points in time, a [line chart](/docs/dotnet/charts) is enough.

A time series gets its rows in another way than the other charts. They aren't in the page, because there can be so many. Your server returns them at an address of its own, and the chart asks for them. So you build two things, the address and the chart.

This is the chart you will draw. Drag over a few months, or pull the handles of the strip under the chart:

```js example title="Wind and solar power in Germany" height=440 try="Draw as = dataSource.yAxis.0.plot.type: area|line|column"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Source", type: "string" },
    { name: "TWh", type: "number" },
  ],
  data: "germany-power.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#F0722A" },
    caption: { text: "Wind and solar power in Germany, 2025" },
    series: "Source",
    yAxis: [{ plot: { value: "TWh", type: "area" }, title: "Terawatt hours" }],
  },
}
```

You need a project with the package `FusionCharts.Visualization`, as in [your first chart](/docs/dotnet/overview).

## 1. Hand out the rows

The rows are in a CSV file, with one line for each month and source:

```text title="Data/power.csv"
Month,Source,TWh
2025-01,Wind,15.7
2025-01,Solar,1.6
2025-02,Wind,9.5
2025-02,Solar,3
```

This action reads the file and answers with JSON. The chart sends the two arguments itself:

```csharp title="Controllers/PowerController.cs"
using FusionCharts.DataEngine;
using FusionCharts.Visualization;
using Microsoft.AspNetCore.Mvc;

namespace Energy.Controllers;

public class PowerController(IWebHostEnvironment environment) : Controller
{
    public IActionResult Rows(string id = "", string suppressexception = "0")
    {
        var file = Path.Combine(environment.ContentRootPath, "Data", "power.csv");
        var model = new DataModel();
        model.DataSources.Add(new CsvFileSource(file));

        var json = TimeSeriesData.RenderCompatibleDataInJson(model, suppressexception == "1", id);
        return Content(json, "application/json");
    }
}
```

`RenderCompatibleDataInJson` writes the names and types of the columns, and then the rows. It takes these arguments:

| Argument | What it is |
| --- | --- |
| `model` | Any `DataModel`, so you can [filter the rows](/docs/dotnet/data-engine#keep-some-of-the-rows) first |
| `suppressexception` | [How to treat errors](/docs/dotnet/events-and-export#show-errors-your-way) |
| `id` | The id of the chart that asks |

Start the project, and open `/Power/Rows` in the browser. You should see JSON with your rows.

In a Razor Pages app, you add controllers in `Program.cs`, and pages keep working next to them:

- `builder.Services.AddControllersWithViews()`
- `app.MapDefaultControllerRoute()`

### In Web Forms

A handler with the ending `.ashx` does the work of the action:

```csharp title="PowerRows.ashx.cs"
public class PowerRows : IHttpHandler
{
    public void ProcessRequest(HttpContext context)
    {
        var id = context.Request["id"];
        var suppress = context.Request["suppressexception"] == "1";

        var model = new DataModel();
        model.DataSources.Add(new CsvFileSource(context.Server.MapPath("~/App_Data/power.csv")));

        context.Response.ContentType = "application/json";
        context.Response.Write(TimeSeriesData.RenderCompatibleDataInJson(model, suppress, id));
    }

    public bool IsReusable => false;
}
```

Its address is then `PowerRows.ashx`.

## 2. Draw the chart

`SourcePathHandler` is the address from step 1:

```csharp
var timeSeries = new Charts.TimeSeriesChart("power");
timeSeries.Data.SourcePathHandler = "/Power/Rows";
timeSeries.Width.Pixel(800);
timeSeries.Height.Pixel(500);
timeSeries.Caption.Text = "Wind and solar power in Germany, 2025";
timeSeries.SeriesName = "Source";
timeSeries.YAxes.Plot.Add("TWh");
timeSeries.YAxes.PlotType = TimeSeriesYAxisObject.SeriesPlotType.AREA;
timeSeries.YAxes.Title = "Terawatt hours";

ViewData["Chart"] = timeSeries.Render();
```

The page loads the same two scripts as [every other chart](/docs/dotnet/overview#2-load-fusioncharts-on-the-page), and prints the text of `Render()` with `@Html.Raw`. Open the page. You should see two areas, one for wind and one for sun. If you don't, look at the [common problems](#common-problems).

Three properties connect the chart to the columns of your file:

| Property | What it names |
| --- | --- |
| `TimeAxis.PlotName` | The column with the dates. You need it only when the file has more than one such column |
| `YAxes.Plot.Add` | The column with the numbers |
| `SeriesName` | The column that splits the rows into series. Leave it out for one series |

## Choose how it is drawn

`PlotType` is one of these:

- `LINE`
- `SPLINE`
- `STEPLINE`
- `AREA`
- `COLUMN`
- `OHLC`
- `CANDLESTICK`

The other settings of the axis are next to it:

```csharp
timeSeries.YAxes.Min = 0;
timeSeries.YAxes.Max = 20;
timeSeries.YAxes.Format.Suffix = " TWh";
timeSeries.YAxes.Aggregation = TimeSeriesAggregation.Function.SUM;
```

`Aggregation` is what happens when many rows share one point, such as 31 days in a month. Pick it by what the numbers mean:

| Function | Good for |
| --- | --- |
| `SUM` | Amounts that add up, such as energy or sales |
| `AVERAGE` | States, such as a temperature |
| `MAX` `MIN` | The peaks, such as the load of a server |
| `FIRST` `LAST` | Prices and balances |
| `COUNT` | How many rows there are |
| `VARIANCE` `STDDEV` | How much the values differ |

You can also give it together with the column, as in `Plot.Add("TWh", TimeSeriesAggregation.Function.SUM)`.

When the largest values are a hundred times the smallest, set `YAxes.AxisType` to `TimeSeriesYAxisObject.YAxisType.LOG`. Each step of the axis then stands for ten times more. A logarithmic axis has no zero, so leave out `Min`.

## Show several series or measures

| You have | Your file has | Set |
| --- | --- | --- |
| Several series of one measure, such as the energy from wind and sun | One number column, and a column with the names | `SeriesName` |
| Several measures, such as a temperature and rain | A number column for each | An axis for each |

When a file has more than one number column, each gets its own chart, stacked over one time axis. To set them up yourself, add an axis for each:

```csharp
timeSeries.YAxes.Plot.Add("Wind");
timeSeries.YAxes.Title = "Wind";
timeSeries.YAxes.AddNew();
timeSeries.YAxes.Plot.Add("Solar");
timeSeries.YAxes.Title = "Solar";
```

One line puts them all in the same chart:

```csharp
timeSeries.MultiCanvas.Enable = false;
```

Do this only when the measures share a unit. With a temperature and a rainfall in one chart, one of them lies flat at the bottom.

## Mark a date or a level

```csharp title="A time span"
timeSeries.TimeAxis.TimeMarker.AddMarker("Summer")
    .StartDate(new DateTime(2025, 6, 1))
    .EndDate(new DateTime(2025, 8, 31))
    .TimeFormat("%b-%Y");
```

Leave out `EndDate` to mark one date.

```csharp title="A level, and a range of levels"
timeSeries.ReferenceLine.Add("Goal", 15);

timeSeries.YAxes.ReferenceZone.Min = 10;
timeSeries.YAxes.ReferenceZone.Max = 15;
timeSeries.YAxes.ReferenceZone.Label = "Usual range";
```

`timeSeries.YAxes.ReferenceZone.AddNew()` starts another zone.

In this example, point at the green mark at the bottom, and at the dot where the line ends:

```js example title="A summer and a level" height=440
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Source", type: "string" },
    { name: "TWh", type: "number" },
  ],
  data: "germany-power.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0,#F0722A" },
    caption: { text: "Wind and solar power in Germany, 2025" },
    series: "Source",
    yAxis: [
      {
        plot: { value: "TWh", type: "line" },
        title: "Terawatt hours",
        referenceLine: [{ label: "10 TWh in a month", value: 10, style: { marker: { fill: "#8A6EFF", stroke: "#8A6EFF" } } }],
      },
    ],
    xAxis: {
      timeMarker: [
        { start: "2025-06", end: "2025-08", timeFormat: "%Y-%m", label: "Summer", style: { marker: { fill: "#1FBD87" } } },
      ],
    },
  },
}
```

You can also mark one point of a series:

```csharp title="One point of a series"
timeSeries.DataMarker.AddMarker("Solar")
    .Identifier('S')
    .Time("Jun-2025")
    .TimeFormat("%b-%Y")
    .ToolText("The sunniest month");
```

- Write `Time` in the way `TimeFormat` says. [Date formats](/docs/fusionstock/data-and-dates#date-formats) has the codes.
- `Type` draws the mark as a flag or a pin, with `TimeSeries.DataMarker.MarkerType.FLAG` or `PIN`.

## Choose what the reader sees first

```csharp
timeSeries.TimeAxis.InitialInterval.From = new DateTime(2025, 4, 1);
timeSeries.TimeAxis.InitialInterval.To = new DateTime(2025, 9, 30);
```

Three controls let readers choose the span themselves, and all three are on from the start:

| Control | What the reader does |
| --- | --- |
| `TimeNavigator` | Drags the handles of the strip under the chart, or moves the part between them |
| `StandardRangeSelector` | Clicks a button for a month or a year, or for all of the data |
| `CustomRangeSelector` | Types the first and the last date |

Turn off the ones you don't need:

```csharp
timeSeries.TimeNavigator.Enable = false;
timeSeries.StandardRangeSelector.Enable = false;
timeSeries.CustomRangeSelector.Enable = false;
```

On a small chart, leave out the date fields first. The strip takes the most height.

## Group the rows by time

FusionStock joins rows into longer spans when they get too close together. `Binning` limits it to the steps you name:

```csharp
timeSeries.TimeAxis.Binning.Month(1, 3);
timeSeries.TimeAxis.Binning.Year(1);
```

There is a method for each unit, from `Year` down to `MilliSecond`.

The steps you name replace the ones for that unit, and the chart still picks the steps for all other units. `Hour(3, 6)`, for example, takes away the step of one hour, and days and months work as before.

## Style the line under the mouse

A thin line follows the mouse and shows the date under it. `CrossLine` changes its look:

```csharp
timeSeries.CrossLine.Style.LineStyle.StrokeColor = "#8A6EFF";
timeSeries.CrossLine.Style.LineStyle.StrokeWidth = 2;
```

`PlotConfig` does the same for the lines and areas of the data. The [list of styles](/docs/dotnet/classes#styles) has every part. To hide the tooltip, set `timeSeries.ToolTip.Enable = false`.

## Show a forecast

Put the predicted rows in the same file. From the date you set, the chart draws them in another style:

```csharp
timeSeries.PredictiveData.PredictionDate = new DateTime(2025, 10, 1);
```

The chart doesn't work out the forecast. It shows the rows you give it, and the change in style tells readers which of them already happened.

## Common problems

| What you see | What to do |
| --- | --- |
| The chart stays empty | Open the address from `SourcePathHandler` in the browser. You should see JSON with a schema and the rows |
| The chart stays empty, and the JSON is right | Check that `Plot.Add` and `SeriesName` match the columns of the file, capitals included |
| The dates are wrong | Say how they are written. See [dates](/docs/dotnet/data-sources#dates-and-countries) |
| "Chart type not supported." | The browser can't reach the file for time series. It comes from the same folder as `fusioncharts.js`, so [keep the files together](/docs/getting-started/quick-start#from-your-own-server) |

## Related

```tiles
- [FusionStock](/docs/fusionstock/overview) What time series charts can do.
- [Data sources](/docs/dotnet/data-sources) SQL Server, CSV and JSON.
- [Markers and zones](/docs/fusionstock/markers-and-zones) How each marker looks.
- [Classes and properties](/docs/dotnet/classes#time-series) Every property of a time series.
```
