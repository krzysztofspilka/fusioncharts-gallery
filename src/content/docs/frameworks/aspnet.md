---
title: ASP.NET
line: FusionCharts on ASP.NET pages
search: ASP.NET charts in C#, with working code
description: Add FusionCharts to ASP.NET pages. Build a chart in C# with the chart class, or return rows as JSON from an endpoint.
---

In an ASP.NET app, C# gets the numbers on the server, and FusionCharts draws them in the browser. The `FusionCharts.AspNetWrapper` package has a `Chart` class for this. You give it the settings and the data in C#, and it writes the script that draws the chart.

You can also return only the rows as JSON, and draw them with a short script of your own:

| | The `Chart` class | An endpoint |
| --- | --- | --- |
| Good for | Reports, admin pages, emails with a link | Dashboards, live numbers, single-page apps |
| You write | C# only | A few lines of C# and a short script |
| The rows travel | Inside the page | In a request of their own |
| A new filter | Loads the page again | Loads only the rows |

This guide starts with the class, for Razor Pages and MVC. For the other way, go to [Data from an endpoint](#data-from-an-endpoint). For Blazor, read [Blazor](/docs/frameworks/blazor).

> [!NOTE]
> FusionCharts.NET is another product. It takes your rows, for example from a `DataTable` or a file, and builds the JSON for you. See [FusionCharts.NET](/docs/dotnet/overview).

The class drew this chart, and [Draw several series](#draw-several-series) has its C# code. The buttons switch between a flat and a 3D look:

```js example title="New electric cars in Norway" height=400 try="Chart = type: mscombidy2d|mscolumn3dlinedy"
{
  type: "mscombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "New electric cars in Norway",
      pYAxisName: "Thousands of cars",
      sYAxisName: "Share of new cars",
      sNumberSuffix: "%",
      sYAxisMaxValue: 100,
      sYAxisMinValue: 0,
    },
    categories: [
      { category: [{ label: "2020" }, { label: "2021" }, { label: "2022" }, { label: "2023" }, { label: "2024" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Cars", data: [{ value: 77 }, { value: 114 }, { value: 138 }, { value: 105 }, { value: 114 }, { value: 172 }] },
      {
        seriesName: "Share",
        renderAs: "line",
        parentYAxis: "S",
        data: [{ value: 54.3 }, { value: 64.5 }, { value: 79.3 }, { value: 82.4 }, { value: 88.9 }, { value: 95.9 }],
      },
    ],
  },
}
```

## Before you start

- You need an app on .NET 8 or later. For an app on .NET Framework, go to [Web Forms](#web-forms).
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](/docs/getting-started/license).

## Draw your first chart

### 1. Add the package

```bash
dotnet add package FusionCharts.AspNetWrapper
```

The package has only the C# part. The page loads FusionCharts itself, in step 3.

### 2. Make the chart in C#

Build the settings and the data as anonymous objects, and turn them into JSON for the `Chart` class:

```csharp title="Pages/Index.cshtml.cs"
using System.Text.Json;
using FusionCharts.Charts;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Cars.Pages;

public class IndexModel : PageModel
{
    private static readonly (int Year, int Cars)[] Rows = [(2020, 77), (2021, 114), (2022, 138), (2023, 105)];

    public string Chart { get; private set; } = "";

    public void OnGet()
    {
        var source = new
        {
            chart = new { theme = "nova-light", caption = "New electric cars in Norway", numberSuffix = "K" },
            data = Rows.Select(row => new { label = $"{row.Year}", value = row.Cars }),
        };
        Chart = new Chart("column2d", "cars", "100%", "400", "json", JsonSerializer.Serialize(source)).Render();
    }
}
```

The class takes these values, all of them as text, in this order:

1. The type of the chart
2. Its id
3. Its width
4. Its height
5. The format of the data
6. The data

> [!WARNING]
> Always use `JsonSerializer`. It also writes `<` as a code, so no text in your data can end the script early.

### 3. Print the chart in the page

```html title="Pages/Index.cshtml"
@page
@model Cars.Pages.IndexModel
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Electric cars</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    @Html.Raw(Model.Chart)
  </body>
</html>
```

- `Render()` returns the element for the chart and the script together. `@Html.Raw` goes where you want the chart.
- The script runs at that place. Keep the two script tags in the head, without `defer`, so that FusionCharts is there first.

If your app has a layout, put the two script tags in its `<head>`, and keep only `@Html.Raw` in the page.

In an MVC app, write the same C# code in the controller. Put the text into your view model or into `ViewBag.Chart`, and print it in the view with `@Html.Raw`.

### 4. Run the app

Run `dotnet run`, and open the address it prints. You should see four columns under the title "New electric cars in Norway". If you don't, look at the [common problems](#common-problems).

## Draw several series

A chart with several series reads two lists. `categories` holds the names along the axis, and `dataset` holds one entry for each series. Both come from the same rows here, so they always line up:

```csharp
private static readonly (int Year, int Cars, double Share)[] Rows =
[
    (2020, 77, 54.3), (2021, 114, 64.5), (2022, 138, 79.3),
    (2023, 105, 82.4), (2024, 114, 88.9), (2025, 172, 95.9),
];

public void OnGet()
{
    var source = new
    {
        chart = new
        {
            theme = "nova-light",
            caption = "New electric cars in Norway",
            pYAxisName = "Thousands of cars",
            sYAxisName = "Share of new cars",
            sNumberSuffix = "%",
            sYAxisMaxValue = 100,
        },
        categories = new[] { new { category = Rows.Select(row => new { label = $"{row.Year}" }) } },
        dataset = new object[]
        {
            new { seriesName = "Cars", data = Rows.Select(row => new { value = row.Cars }) },
            new { seriesName = "Share", renderAs = "line", parentYAxis = "S", data = Rows.Select(row => new { value = row.Share }) },
        },
    };
    Chart = new Chart("mscombidy2d", "cars", "100%", "400", "json", JsonSerializer.Serialize(source)).Render();
}
```

- `renderAs` turns the second series into a line, and `parentYAxis = "S"` puts it on the axis at the right.
- You can use records in place of anonymous objects. FusionCharts reads a property called `Label` like `label`.

[Data format](/docs/data/format) has the shape for every other kind of chart.

## Settings of the class

You can also set the values one by one, for example when one of them depends on a condition:

```csharp
using ChartParameter = FusionCharts.Charts.Chart.ChartParameter;

var chart = new Chart();
chart.SetChartParameter(ChartParameter.chartType, wide ? "column2d" : "bar2d");
chart.SetChartParameter(ChartParameter.chartId, "cars");
chart.SetChartParameter(ChartParameter.chartWidth, "100%");
chart.SetChartParameter(ChartParameter.chartHeight, "400");
chart.SetChartParameter(ChartParameter.dataFormat, "json");
chart.SetChartParameter(ChartParameter.dataSource, json);
```

The first line belongs at the top of the file. It gives the list of parameters a short name, and keeps it apart from a property that you named `Chart`.

| Parameter | What it is |
| --- | --- |
| `chartType` | The kind of chart, such as `column2d` |
| `chartId` | The chart's own name on the page. Without one, the class makes up a long one |
| `chartWidth`, `chartHeight` | Pixels as `"400"`, or a share as `"100%"` |
| `dataFormat` | `json` for data in the page, or `jsonurl` for an address |
| `dataSource` | The JSON text, or that address |
| `renderAt` | The `id` of an element you made yourself. Without it, the class makes one |
| `bgColor`, `bgOpacity` | A color behind the chart, and how solid it is |

`chart.AddMessage("dataEmptyMessage", "No cars in this period")` changes a text that the chart shows while it has no data. [Messages](/docs/customization/messages) lists the others.

For a second chart on the page, make a second `Chart` with another id. Don't use the class's `Clone` method for it. The copy shares its settings with the first chart, so a change to one before you render the other changes both.

## Handle events

Name a JavaScript function on your page before you render the chart:

```csharp
var chart = new Chart("column2d", "cars", "100%", "400", "json", json);
chart.AddEvent("dataPlotClick", "onCarClick");
Chart = chart.Render();
```

```html title="Pages/Index.cshtml"
<script>
  function onCarClick(event, args) {
    location.href = `/Year/${args.categoryLabel}`;
  }
</script>
```

- Put the function above the chart, because the chart's script looks for it as it runs.
- `args` tells you what the reader touched. For a column, `categoryLabel` is its name. [Events](/docs/interactivity/events) lists every name.
- The class adds your function after it draws the chart, so `beforeRender` never reaches you. The other events do.

## Change the chart in the browser

On the page, the chart is a normal FusionCharts chart. Find it by the id you gave it, and call any [method](/docs/interactivity/methods):

```js
const chart = FusionCharts("cars");

chart.chartType("line");
chart.setChartAttribute("caption", "Electric cars in Norway");
chart.setJSONData(newSource);
```

Use this for a button that changes the type or the theme, because it needs no request to the server. [Change a chart](/docs/interactivity/change-a-chart) has an example of each. For a button that saves a picture, set `exportEnabled = 1` in the chart's settings, and see [export in the browser](/docs/export/in-the-browser).

## Data from an endpoint

When a chart changes while the page is open, let the browser fetch the rows. A minimal API needs one line:

```csharp title="Program.cs"
app.MapGet("/api/cars", (CarsContext db) =>
    db.Cars.GroupBy(car => car.Year).OrderBy(year => year.Key).Select(year => new { label = year.Key.ToString(), value = year.Count() }));
```

The database counts, and sends back only the totals. Write `label` as text, because a chart reads labels only as text. In a controller, `return Json(rows)` or `Ok(rows)` gives the same answer.

On the page, ask for the rows and draw them:

```html
<div id="chart"></div>
<script type="module">
  const response = await fetch("/api/cars");
  if (!response.ok) throw new Error(`The server answered ${response.status}`);

  new FusionCharts({
    type: "column2d",
    renderAt: "chart",
    width: "100%",
    height: 400,
    dataFormat: "json",
    dataSource: {
      chart: { theme: "nova-light", caption: "New electric cars in Norway" },
      data: await response.json(),
    },
  }).render();
</script>
```

[Load data from a URL](/docs/data/from-a-url) adds a text for loading and one for errors. To send rows to the page as they change, use SignalR and pass each message to the chart. [Live data](/docs/interactivity/live-data) has the browser side.

## Open the details behind a column

Give a row a `link`, and a click opens a second chart in place of the first. The chart asks your server for it only then:

```csharp
data = Rows.Select(row => new { label = $"{row.Year}", value = row.Cars, link = $"newchart-jsonurl-/api/cars/{row.Year}" }),
```

The endpoint returns a whole data source, with its own `chart` settings. The chart adds a **Back** button by itself. See [drill-down](/docs/interactivity/drill-down).

## Draw a time series

For a [FusionStock chart](/docs/fusionstock/overview), the class takes a `TimeSeries` in place of the JSON text. A `FusionTable` inside it holds the columns and the rows, and `AddAttribute` adds one part of the chart:

```csharp
var schema = """[{ "name": "Date", "type": "date", "format": "%Y-%m-%d" }, { "name": "Daylight", "type": "number" }]""";
var rows = JsonSerializer.Serialize(days.Select(day => new object[] { day.Date.ToString("yyyy-MM-dd"), day.Hours }));

var series = new TimeSeries(new FusionTable(schema, rows));
series.AddAttribute("caption", """{ text: "Daylight in Tromsø" }""");
series.AddAttribute("yAxis", """[{ plot: "Daylight", format: { suffix: " h" } }]""");

Chart = new Chart("timeseries", "daylight", "100%", "440", "json", series).Render();
```

FusionCharts loads the part for time series by itself. Send the rows from the oldest day to the newest. Filter and sort in your query, so that the page gets fewer rows and draws sooner.

## Web Forms

Web Forms runs on .NET Framework, which the NuGet package doesn't support. The FusionCharts download has the class for it, in `integrations/asp.net-cs`.

1. Add a reference to its `FusionCharts.dll`.
2. Put the script tags for FusionCharts and its theme in the `<head>`, without `defer`.
3. Put a `Literal` on the page, and fill it.

```csharp title="Default.aspx.cs"
protected void Page_Load(object sender, EventArgs e)
{
    Literal1.Text = new Chart("column2d", "cars", "100%", "400", "json", json).Render();
}
```

In Visual Basic:

```vb title="Default.aspx.vb"
Protected Sub Page_Load(sender As Object, e As EventArgs) Handles Me.Load
    Literal1.Text = New Chart("column2d", "cars", "100%", "400", "json", json).Render()
End Sub
```

## A finished app to start from

C# groups the rows in this app, and the official package draws them as a Marimekko chart. Its pages were saved from the project's own server. Take every file from the Code tab.

```integration aspnet
```

## Common problems

| What you see | What to do |
| --- | --- |
| The page shows the script as text | `@Html.Raw` is missing |
| "FusionCharts is not defined" | The script tag comes after the chart, or it has `defer`. The class writes a script that needs FusionCharts before it |
| The word "Chart..." and nothing else | Another chart on the page has the same id, or an error stopped the script. Give each chart its own id, and look into the browser's console |
| A script error with a hyphen in the chart's id | The class makes a variable name out of the id. Write `new_cars`, not `new-cars` |
| The labels are empty | They arrived as numbers. Write them as text, as in `$"{row.Year}"` |
| "onCarClick is not defined" | The function is below the chart, or in a module. Move it above, into a plain script tag |
| "Chart type not supported." | Check the spelling of the type. If you host the files yourself, [keep them next to each other](/docs/getting-started/quick-start#from-your-own-server), as the core loads its other parts from there. A map needs [files of its own](/docs/fusionmaps/overview) |

## Related

```tiles
- [FusionCharts.NET](/docs/dotnet/overview) Charts from tables, files and databases in C#.
- [Blazor](/docs/frameworks/blazor) A component for Blazor apps.
- [Load data from a URL](/docs/data/from-a-url) Loading and error messages in the browser.
```
