---
title: Razor and MVC
line: Charts in MVC controllers and Razor pages
search: Charts in ASP.NET MVC and Razor Pages
description: Show FusionCharts.NET charts from an MVC controller or a Razor page, and put several charts on one page.
---

A chart from FusionCharts.NET ends as text. `Render()` returns the text, and `@Html.Raw` puts it on the page. Both work the same in Razor Pages and in MVC.

This guide draws a chart from a controller, and then covers what a larger app needs, such as several charts on one page. If you haven't drawn a chart in C# yet, start with [your first chart](/docs/dotnet/overview), which uses a Razor page.

This is the chart from the controller. Point at a bar to see how many people it stands for:

```js example title="The chart from the controller" height=420
{
  type: "msbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "People in Iceland by age",
      subcaption: "1 January 2025",
      showValues: 0,
    },
    categories: [
      { category: [{ label: "0 to 19" }, { label: "20 to 39" }, { label: "40 to 59" }, { label: "60 and over" }] },
    ],
    dataset: [
      { seriesName: "Men", data: [{ value: 49068 }, { value: 60406 }, { value: 49750 }, { value: 40398 }] },
      { seriesName: "Women", data: [{ value: 45722 }, { value: 54292 }, { value: 46907 }, { value: 42702 }] },
    ],
  },
}
```

## Draw from a controller

You need an MVC project with the package `FusionCharts.Visualization`. [Load the scripts](#load-the-scripts-once) in the layout first.

### 1. Make the chart in the action

Fill a table in the action, or in a service that the action calls. Then make the chart, and pass its text to the view through `ViewData`:

```csharp title="Controllers/PeopleController.cs"
using System.Data;
using FusionCharts.DataEngine;
using FusionCharts.Visualization;
using Microsoft.AspNetCore.Mvc;

namespace Iceland.Controllers;

public class PeopleController : Controller
{
    public IActionResult Index()
    {
        var table = new DataTable();
        table.Columns.Add("Age", typeof(string));
        table.Columns.Add("Men", typeof(double));
        table.Columns.Add("Women", typeof(double));
        table.Rows.Add("0 to 19", 49068, 45722);
        table.Rows.Add("20 to 39", 60406, 54292);
        table.Rows.Add("40 to 59", 49750, 46907);
        table.Rows.Add("60 and over", 40398, 42702);

        var model = new DataModel();
        model.DataSources.Add(new StaticSource(table));

        var bar = new Charts.BarChart("people");
        bar.Data.Source = model;
        bar.Width.Pixel(700);
        bar.Height.Pixel(420);
        bar.Caption.Text = "People in Iceland by age";
        bar.SubCaption.Text = "1 January 2025";
        bar.Values.Show = false;
        bar.ThemeName = FusionChartsTheme.ThemeName.FUSION;

        ViewData["Chart"] = bar.Render();
        return View();
    }
}
```

The table has one row for each age group. "Men" and "Women" are its number columns, and their names become the names in the legend.

In a larger app, use a view model with a property such as `public string AgeChart { get; init; }`. The compiler then checks the name for you.

### 2. Print the chart in the view

```html title="Views/People/Index.cshtml"
@{
    ViewData["Title"] = "People in Iceland";
}
<h1>@ViewData["Title"]</h1>
@Html.Raw(ViewData["Chart"])
```

### 3. Open the page

Run the app, and open `/People`. You should see four groups of bars under the title "People in Iceland by age". If you don't, look at the [common problems](#common-problems).

## Draw from a Razor page

In Razor Pages, the same code goes into `OnGet`, and the text goes into a property of the page model. See [the whole page](/docs/dotnet/overview#3-make-the-chart). A page that waits for a database uses `OnGetAsync`:

```csharp
public string Chart { get; private set; } = "";

public async Task OnGetAsync()
{
    var groups = await database.AgeGroups.OrderBy(group => group.From).ToListAsync();
    Chart = Draw("people", "People in Iceland by age", ToTable(groups));
}
```

`ToTable` stands for your own method that copies the rows into a `DataTable`, with a loop as in [data sources](/docs/dotnet/data-sources#a-list). `Draw` is the method from [Several charts on one page](#several-charts-on-one-page).

## Load the scripts once

Put the scripts in the `<head>` of the layout, and every page can draw charts:

```html title="Views/Shared/_Layout.cshtml"
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.fusion.js"></script>
```

Leave out `defer`. `Render()` writes a script that runs at that place, so FusionCharts has to be there first.

### Load them only on pages with charts

Put a section into the `<head>` of the layout:

```html title="Views/Shared/_Layout.cshtml"
@await RenderSectionAsync("Charts", required: false)
```

Then fill it in each view that has a chart:

```html title="Views/People/Index.cshtml"
@section Charts {
  <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
  <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.fusion.js"></script>
}
```

### Serve the files yourself

Copy the `fusioncharts` npm package to `wwwroot/lib/fusioncharts`, and use addresses such as `~/lib/fusioncharts/fusioncharts.js`. Keep all the files of the package together, because the first one looks for the others in its own folder.

In a project for .NET Framework, the files usually are in the `Scripts` folder. Write their address with `@Url.Content("~/Scripts/FusionCharts/fusioncharts.js")`.

## Several charts on one page

Give each chart its own id. A method that makes a chart from a table saves you the repeated lines:

```csharp
public string Men { get; private set; } = "";
public string Women { get; private set; } = "";

public void OnGet()
{
    Men = Draw("men", "Men in Iceland by age", MenTable());
    Women = Draw("women", "Women in Iceland by age", WomenTable());
}

private static string Draw(string id, string title, DataTable table)
{
    var model = new DataModel();
    model.DataSources.Add(new StaticSource(table));

    var bar = new Charts.BarChart(id);
    bar.Data.Source = model;
    bar.Width.Pixel(480);
    bar.Height.Pixel(320);
    bar.Caption.Text = title;
    return bar.Render();
}
```

In the page, print the charts where you want them. CSS puts them next to each other:

```html
<div style="display: flex; flex-wrap: wrap; gap: 24px">
  <div>@Html.Raw(Model.Men)</div>
  <div>@Html.Raw(Model.Women)</div>
</div>
```

One line sets the theme for all charts of the page. Write it before the first `Render()`:

```csharp
PageLevelTheme.Theme = FusionChartsTheme.ThemeName.FUSION;
```

A chart with a `ThemeName` of its own keeps its own theme.

## Let the reader choose

Read the choice from the address, and draw the rows that fit:

```csharp
public void OnGet(string sex = "women")
{
    var table = sex == "men" ? MenTable() : WomenTable();
    Chart = Draw("people", "People in Iceland by age", table);
}
```

```html
<a href="?sex=women">Women</a>
<a href="?sex=men">Men</a>
@Html.Raw(Model.Chart)
```

Readers can bookmark the page or send the link to somebody, and the browser's back button works. For a list of choices, use a form with `method="get"` and a `<select name="sex">`.

> [!WARNING]
> Compare the text from the address with the values you expect, as this code does. Never paste it into a query. [Data sources](/docs/dotnet/data-sources#sql-server) shows how to pass such a value to SQL Server.

## Change the chart without a new page

A change that needs no new rows can happen in the browser. Find the chart by its id, and call a [method](/docs/interactivity/methods):

```html
<button type="button" onclick="FusionCharts('people').chartType('msline')">As lines</button>
```

`msline` is the name of a line chart with several series. [Change a chart](/docs/interactivity/change-a-chart) shows what else you can do, such as another title.

If the rows change often while the page is open, use an [endpoint that returns JSON](/docs/frameworks/aspnet#data-from-an-endpoint) instead of a new page each time.

## Common problems

| What you see | What to do |
| --- | --- |
| The second chart is missing, or it replaces the first | Both have the same id. Give each its own |
| The chart draws on one page only | The scripts are on that page, and not in the layout |
| The chart is a line of text | The view has `@Model.Chart` in place of `@Html.Raw(Model.Chart)` |
| "FusionCharts is not defined" | The scripts have `defer`, or they come at the end of the layout. Move them into the `<head>` |
| Only the theme's colors are missing | The page loads another theme than the one in `ThemeName` |

## Related

```tiles
- [Your first chart](/docs/dotnet/overview) A whole Razor page.
- [Data sources](/docs/dotnet/data-sources) Lists, SQL Server and files.
- [Events, export and errors](/docs/dotnet/events-and-export) React to a click.
- [ASP.NET](/docs/frameworks/aspnet) Write the settings of the chart yourself.
```
