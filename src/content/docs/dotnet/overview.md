---
title: Your first chart in C#
line: From a DataTable to a chart on a Razor page
search: Your first chart in C#, on a Razor page
description: Turn a DataTable into a chart on a Razor page with FusionCharts.NET, and write only C#. Web Forms works too.
---

FusionCharts.NET makes a chart from a `DataTable`. You set up the chart with C# classes, and they write the JSON and the script for your page. You write no JavaScript, and Visual Studio completes the name of every setting.

This tutorial goes from an empty project to one chart on a Razor page. The same classes work [in MVC](/docs/dotnet/razor) and [in Web Forms](#use-web-forms), with C# or Visual Basic. In the browser, the result is a normal FusionCharts chart:

```js example title="The chart you make on this page" height=380
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Women who won a Nobel Prize in science",
      yAxisName: "Laureates",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "1990s", value: 1 },
      { label: "2000s", value: 5 },
      { label: "2010s", value: 4 },
      { label: "2020 to 2026", value: 7 },
    ],
  },
}
```

## Before you start

**Choose the package.** There are two for .NET, and one project can use both:

| You want to | Use |
| --- | --- |
| Draw from a `DataTable`, SQL Server or a file, with C# classes | `FusionCharts.Visualization`, as in this tutorial |
| Write the settings yourself, for any chart type | `FusionCharts.AspNetWrapper`, on the [ASP.NET page](/docs/frameworks/aspnet) |

FusionCharts.NET turns your rows into the shape each chart needs, so it is the shorter way from a database to a chart. The ASP.NET package leaves that shape to you. In return, it draws every chart in the library, gauges and maps included.

**Have a project ready.** The package works with .NET, and with .NET Framework 4.5 and later. The code here is for a Razor Pages project, which `dotnet new webapp -n Prizes` makes.

You don't need a license key. Without one, each chart carries a small trial mark.

## Draw your first chart

### 1. Install the package

```bash tab=".NET CLI"
dotnet add package FusionCharts.Visualization
```

```powershell tab="Package Manager"
Install-Package FusionCharts.Visualization
```

In Visual Studio, you can also right-click the project, choose **Manage NuGet Packages** and look for `FusionCharts.Visualization`.

If your project can't reach NuGet, get the FusionCharts.NET download. Add a reference to both of its files, `FusionCharts.DataEngine.dll` and `FusionCharts.Visualization.dll`.

The package asks for older releases of two libraries. Add the current ones to your project yourself:

```bash tab=".NET CLI"
dotnet add package Newtonsoft.Json
dotnet add package System.Data.SqlClient
```

```powershell tab="Package Manager"
Install-Package Newtonsoft.Json
Install-Package System.Data.SqlClient
```

A project on .NET Framework needs only `Newtonsoft.Json`.

### 2. Load FusionCharts on the page

The C# classes write a script, and that script needs the JavaScript library. Put two script tags in the `<head>`, before the chart. The second one is the theme:

```html title="Pages/Index.cshtml"
@page
@model Prizes.Pages.IndexModel
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Nobel Prizes</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.fusion.js"></script>
  </head>
  <body>
    @Html.Raw(Model.Chart)
  </body>
</html>
```

`Render()` returns HTML, and the chart appears at the place of `@Html.Raw`. Without `@Html.Raw`, Razor prints that HTML as plain text.

If your app has a layout, put the two script tags [in its `<head>`](/docs/dotnet/razor#load-the-scripts-once), and keep only `@Html.Raw` in the page.

To take the trial mark off your charts, set your [license key](/docs/getting-started/license) in a script right after these two.

### 3. Make the chart

```csharp title="Pages/Index.cshtml.cs"
using System.Data;
using FusionCharts.DataEngine;
using FusionCharts.Visualization;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Prizes.Pages;

public class IndexModel : PageModel
{
    public string Chart { get; private set; } = "";

    public void OnGet()
    {
        var table = new DataTable();
        table.Columns.Add("Decade", typeof(string));
        table.Columns.Add("Women", typeof(double));
        table.Rows.Add("1990s", 1);
        table.Rows.Add("2000s", 5);
        table.Rows.Add("2010s", 4);
        table.Rows.Add("2020 to 2026", 7);

        var model = new DataModel();
        model.DataSources.Add(new StaticSource(table));

        var column = new Charts.ColumnChart("prizes");
        column.Data.Source = model;
        column.Width.Pixel(700);
        column.Height.Pixel(400);
        column.Caption.Text = "Women who won a Nobel Prize in science";
        column.YAxis.Text = "Laureates";
        column.Legend.Show = false;
        column.ThemeName = FusionChartsTheme.ThemeName.FUSION;

        Chart = column.Render();
    }
}
```

The code does four things, as for every chart:

1. It puts the rows in a `DataTable`. The first column holds the labels, and each number column becomes a series.
2. It adds the table to a `DataModel`, because a chart takes its rows only from a model.
3. It makes a chart and gives it the model. The id, here `prizes`, has to be different for each chart on the page.
4. It calls `Render()`, which returns the HTML and the script as text.

Give the columns their types, as in `typeof(double)`. A number stored as text can't be drawn.

### 4. Run the project

You should see four columns under the title "Women who won a Nobel Prize in science". Their colors differ from the chart at the top. The examples in these guides use the theme Nova Light, and the code names Fusion, one of the six themes that the classes know.

If you don't see the chart, look at the [common problems](#common-problems).

## Change the look

Each part of the chart is an object with properties. Set them before `Render()`:

| To | Write |
| --- | --- |
| Add a second line under the title | `column.SubCaption.Text = "Physics, chemistry and medicine";` |
| Show the number on each column | `column.Values.Show = true;` |
| Name the axis at the bottom | `column.XAxis.Text = "Decade";` |
| Fill the width of the page | `column.Width.Percentage(100);` |
| Choose the colors | `column.PaletteColors("#8A6EFF", "#1FBD87");` |
| Draw bars | `new Charts.BarChart("prizes")` in place of `ColumnChart` |
| Use another theme | `FusionChartsTheme.ThemeName.CANDY`, and its file on the page |

[Parts of a chart](/docs/dotnet/parts) explains each part, and [Charts](/docs/dotnet/charts) has the class for each type.

## How the classes fit together

FusionCharts.NET has two namespaces. `FusionCharts.DataEngine` holds and changes the rows, and `FusionCharts.Visualization` draws them. Your data goes through them in this order:

1. **The source** reads your rows, for example from [a database or a file](/docs/dotnet/data-sources).
2. **The model** holds the rows. It can also [filter or group](/docs/dotnet/data-engine) them.
3. **The chart** takes the model and your settings.
4. **`Render()`** returns the HTML and the script as text, and your page prints it.

## Use Web Forms

Put a `Literal` where you want the chart, and load the two scripts above it:

```html title="Default.aspx"
<head runat="server">
  <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
  <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.fusion.js"></script>
</head>
<body>
  <form id="form1" runat="server">
    <asp:Literal ID="Literal1" runat="server"></asp:Literal>
  </form>
</body>
```

`Page_Load` makes the chart and gives its text to the `Literal`:

```csharp tab="C#"
protected void Page_Load(object sender, EventArgs e)
{
    var table = new DataTable();
    table.Columns.Add("Decade", typeof(string));
    table.Columns.Add("Women", typeof(double));
    table.Rows.Add("1990s", 1);
    table.Rows.Add("2000s", 5);
    table.Rows.Add("2010s", 4);
    table.Rows.Add("2020 to 2026", 7);

    var model = new DataModel();
    model.DataSources.Add(new StaticSource(table));

    var column = new Charts.ColumnChart("prizes");
    column.Data.Source = model;
    column.Width.Pixel(700);
    column.Height.Pixel(400);
    column.Caption.Text = "Women who won a Nobel Prize in science";
    column.ThemeName = FusionChartsTheme.ThemeName.FUSION;

    Literal1.Text = column.Render();
}
```

```vb tab="Visual Basic"
Protected Sub Page_Load(sender As Object, e As EventArgs) Handles Me.Load
    Dim table As New DataTable()
    table.Columns.Add("Decade", GetType(String))
    table.Columns.Add("Women", GetType(Double))
    table.Rows.Add("1990s", 1)
    table.Rows.Add("2000s", 5)
    table.Rows.Add("2010s", 4)
    table.Rows.Add("2020 to 2026", 7)

    Dim model As New DataModel()
    model.DataSources.Add(New StaticSource(table))

    Dim column As New Charts.ColumnChart("prizes")
    column.Data.Source = model
    column.Width.Pixel(700)
    column.Height.Pixel(400)
    column.Caption.Text = "Women who won a Nobel Prize in science"
    column.ThemeName = FusionChartsTheme.ThemeName.FUSION

    Literal1.Text = column.Render()
End Sub
```

The file needs the `using` lines for `System.Data` and the two FusionCharts namespaces, or `Imports` in Visual Basic. The other guides show C# only. In Visual Basic, the names are the same, and you write `New` and `True` in its own style.

## Common problems

| What you see | What to do |
| --- | --- |
| Code on the page in place of the chart | `@Html.Raw` is missing |
| "FusionCharts is not defined" | The script tag comes after the chart, or its address is wrong |
| The chart has no style | The file of the theme is missing on the page |
| An exception when the page loads | The model has no rows, or no column with numbers. [Look at what it holds](/docs/dotnet/data-sources#see-what-the-model-holds) |
| A second chart takes the place of the first | Both have the same id |
| `Charts` isn't found | The line `using FusionCharts.Visualization;` is missing |

## Related

```tiles
- [Razor and MVC](/docs/dotnet/razor) Controllers, layouts and several charts.
- [Charts](/docs/dotnet/charts) The class for each type of chart.
- [Data sources](/docs/dotnet/data-sources) SQL Server, CSV and JSON.
- [Parts of a chart](/docs/dotnet/parts) Titles, labels and tooltips.
```
