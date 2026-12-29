---
title: Blazor
line: FusionCharts in a Blazor app
search: Blazor charts with a component in C#
description: Add FusionCharts to a Blazor app with a component of your own, feed it from C#, and send clicks back to your code.
---

To draw FusionCharts in Blazor, you write a `FusionChart` component in two small files. After that, a chart is one tag in a page, such as `<FusionChart Type="column2d" Source="Source" />`. When your C# data changes, the chart on the page changes too.

FusionCharts is a JavaScript library. So one of the two files is a custom element, which gives the browser a new HTML tag. Blazor writes your data into an attribute of that tag, and the element draws the chart. Your C# code never calls JavaScript for it.

The component works in Blazor Web Apps, both with Blazor Server and with WebAssembly. For pages without Blazor, such as Razor Pages, read [ASP.NET](/docs/frameworks/aspnet).

In this example, the buttons change the type, which is one parameter of the component:

```js example title="Around the world alone, by sailboat" height=400 try="Chart = type: column2d|area2d|line"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Around the world alone, by sailboat",
      subCaption: "Winning time in the Vendée Globe",
      yAxisName: "Days",
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE",
    },
    data: [
      { label: "2005", value: 87.4 },
      { label: "2009", value: 84.1 },
      { label: "2013", value: 78.1 },
      { label: "2017", value: 74.1 },
      { label: "2021", value: 80.2 },
      { label: "2025", value: 64.8 },
    ],
  },
}
```

## Before you start

- You need a Blazor project. `dotnet new blazor` makes one.
- You don't need a license key. Without one, each chart carries a small trial mark until you [add a key](#set-your-license-key).

## Draw your first chart

### 1. Load the library

Add the scripts to the `<head>` of `App.razor`. The last one is the element that you write in step 2:

```html title="Components/App.razor"
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js" defer></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js" defer></script>
<script src="@Assets["fusion-chart.js"]" defer></script>
```

In a standalone WebAssembly app, the same lines go into `wwwroot/index.html`. Write the plain file name there, without `@Assets`.

The first file loads other parts, such as gauges, when a chart needs them. A map needs [files of its own](/docs/fusionmaps/overview).

### 2. Write the element

```js title="wwwroot/fusion-chart.js"
class FusionChartElement extends HTMLElement {
  static observedAttributes = ["type", "source"];

  get source() {
    return JSON.parse(this.getAttribute("source"));
  }

  connectedCallback() {
    // Blazor adds the inner div right after this element, so wait for it.
    queueMicrotask(() => this.isConnected && this.draw());
  }

  draw() {
    this.chart = new FusionCharts({
      type: this.getAttribute("type"),
      renderAt: this.firstElementChild,
      width: "100%",
      height: this.getAttribute("height"),
      dataFormat: "json",
      dataSource: this.source,
    });
    this.chart.render();
  }

  attributeChangedCallback(name, before, now) {
    if (!this.chart || before === now) return;
    if (name === "type") this.chart.chartType(now);
    else this.chart.setChartData(this.source, "json");
  }

  disconnectedCallback() {
    this.chart?.dispose();
    this.chart = undefined;
  }
}

customElements.define("fusion-chart", FusionChartElement);
```

| Method | When it runs | What it does |
| --- | --- | --- |
| `connectedCallback` | The element comes onto the page | Draws the chart |
| `attributeChangedCallback` | Blazor writes a new value into an attribute | Changes the chart that is there, so the columns move to their new height |
| `disconnectedCallback` | The element leaves the page | Removes the chart and frees its memory |

### 3. Write the component

```razor title="Components/FusionChart.razor"
@using System.Text.Json

<fusion-chart type="@Type" height="@Height" source="@JsonSerializer.Serialize(Source)" role="img" aria-label="@Label">
    <div data-permanent></div>
</fusion-chart>

@code {
    [Parameter, EditorRequired] public required string Type { get; set; }
    [Parameter, EditorRequired] public required object Source { get; set; }
    [Parameter, EditorRequired] public required string Label { get; set; }
    [Parameter] public int Height { get; set; } = 400;
}
```

- `Source` takes any C# object, and the serializer turns it into JSON.
- `Label` is a short text for people who can't see the chart. A screen reader reads it out.
- `data-permanent` tells Blazor to leave the inner `div` alone. The chart in it stays when you go to another page with the same component.

### 4. Use it in a page

```razor title="Components/Pages/Home.razor"
@page "/"
@rendermode InteractiveServer

<button @onclick="() => since = 2005">Since 2005</button>
<button @onclick="() => since = 2017">Since 2017</button>
<FusionChart Type="column2d" Source="Source" Label="Winning time in the Vendée Globe, by year" />

@code {
    private int since = 2005;
    private static readonly (int Year, double Days)[] Races = [(2005, 87.4), (2009, 84.1), (2013, 78.1), (2017, 74.1), (2021, 80.2), (2025, 64.8)];

    private object Source => new
    {
        chart = new { theme = "nova-light", caption = "Around the world alone", yAxisName = "Days" },
        data = Races.Where(race => race.Year >= since).Select(race => new { label = $"{race.Year}", value = race.Days }),
    };
}
```

- `Source` is a property that builds the whole chart from the current state. A button changes `since`, Blazor renders the page again, and the chart gets the new source.
- Write labels as text, as in `$"{race.Year}"`, because a chart reads labels only as text.

The component also works on pages without `@rendermode`, which render only on the server. The buttons do nothing there, so use links.

### 5. Run the app

Run `dotnet run`, and open the address it prints. You should see six columns under the title "Around the world alone". If you don't, look at the [common problems](#common-problems).

## Load rows from a database

Load the rows when the page starts, and draw the chart once they are there. Until then, show a text of the same height, so the page doesn't jump:

```razor
@inject IDbContextFactory<RacesContext> Database

@if (races is null)
{
    <p style="height: 400px">Loading the races</p>
}
else
{
    <FusionChart Type="column2d" Source="Source" Label="Winning time by year" />
}

@code {
    private List<Race>? races;

    protected override async Task OnInitializedAsync()
    {
        await using var database = await Database.CreateDbContextAsync();
        races = await database.Races.OrderBy(race => race.Year).ToListAsync();
    }
}
```

Add up the numbers in the query, with `GroupBy` and `Sum`. The whole source travels to the browser in one attribute, and twelve totals are faster than a million orders. A WebAssembly app can't reach the database, so fetch the rows from your API with `HttpClient`.

## Draw several series

A chart with several series reads two lists. `categories` holds the names along the axis, and `dataset` holds one entry for each series:

```csharp
private object Source => new
{
    chart = new { theme = "nova-light", caption = "How far each triathlon goes", numberSuffix = " km" },
    categories = new[] { new { category = races.Select(race => new { label = race.Name }) } },
    dataset = new[]
    {
        new { seriesName = "Swim", data = races.Select(race => new { value = race.Swim }) },
        new { seriesName = "Bike", data = races.Select(race => new { value = race.Bike }) },
        new { seriesName = "Run", data = races.Select(race => new { value = race.Run }) },
    },
};
```

Draw it with a type such as `stackedbar2d`. All lists come from the same `races`, so the values stay in line with the names. [Data format](/docs/data/format) has the shape for every other kind of chart.

## Handle events

The element can tell the page about a click, and Blazor passes it to your C# code. This takes three pieces of code.

First, add this at the end of `draw`:

```js
this.chart.addEventListener("dataPlotClick", (event, args) => {
  this.dispatchEvent(new CustomEvent("chartpick", { bubbles: true, detail: { label: args.categoryLabel } }));
});
```

Then register the event. Blazor loads a file with this name by itself, when `YourApp` is the name of your project:

```js title="wwwroot/YourApp.lib.module.js"
const register = (blazor) => {
  blazor.registerCustomEventType("chartpick", { createEventArgs: (event) => event.detail });
};

export const afterWebStarted = register; // a Blazor Web App calls this one
export const afterStarted = register; // a standalone WebAssembly app calls this one
```

Last, describe the event in C#:

```csharp title="ChartEvents.cs"
using Microsoft.AspNetCore.Components;

namespace YourApp;

[EventHandler("onchartpick", typeof(ChartPick), enableStopPropagation: true, enablePreventDefault: true)]
public static class EventHandlers { }

public class ChartPick : EventArgs
{
    public string? Label { get; set; }
}
```

Now `@onchartpick="Pick"` works on `<fusion-chart>`, and `Pick(ChartPick pick)` gets the label. For example:

- To filter other charts on the page, set a field that their sources read.
- To open another page, call `NavigateTo` on the `NavigationManager`.

Every other [event](/docs/interactivity/events) works in the same way. Put the values you need into `detail`.

## Call a method from C#

Data and type reach the chart as parameters. For anything else, such as saving a picture, call a [method](/docs/interactivity/methods) of the chart. Add one function at the end of `fusion-chart.js`:

```js title="wwwroot/fusion-chart.js"
window.callChart = (element, method, ...args) => {
  element.chart?.[method](...args);
};
```

Then give the component a method that uses it. `@ref` gives you the element itself:

```razor title="Components/FusionChart.razor"
@inject IJSRuntime JS

<fusion-chart @ref="element" type="@Type" height="@Height" source="@JsonSerializer.Serialize(Source)" role="img" aria-label="@Label">
    <div data-permanent></div>
</fusion-chart>

@code {
    private ElementReference element;

    public ValueTask Call(string method, params object[] args) => JS.InvokeVoidAsync("callChart", [element, method, .. args]);
}
```

In a page, keep a reference to the component, and call any method by its name:

```razor
<button @onclick="Save">Save as PNG</button>
<FusionChart @ref="chart" Type="column2d" Source="Source" Label="Winning time by year" />

@code {
    private FusionChart? chart;

    private async Task Save() => await chart!.Call("exportChart", new { exportFormat = "png" });
}
```

- `exportChart` works only with `exportEnabled = 1` in the chart's settings.
- Call methods from a click or from `OnAfterRenderAsync`. While the server is still rendering, there is no chart to call.

## Show live data

To show a new list every few seconds, change the field on a timer and tell Blazor to render:

```csharp
private readonly PeriodicTimer timer = new(TimeSpan.FromSeconds(10));

protected override void OnAfterRender(bool firstRender)
{
    if (firstRender) _ = Refresh();
}

private async Task Refresh()
{
    while (await timer.WaitForNextTickAsync())
    {
        races = await LoadRaces();
        await InvokeAsync(StateHasChanged);
    }
}

public void Dispose() => timer.Dispose();
```

Add `@implements IDisposable` at the top of the page, so the timer stops when the reader leaves.

For one new point a second, use a [real-time chart](/docs/charts/real-time), and send each point with `Call("feedData", "label=10:42&value=17")`. [Live data](/docs/interactivity/live-data) compares the ways.

## Draw a time series

A [FusionStock chart](/docs/fusionstock/overview) reads its rows from a data table, which the element makes in the browser. Replace the element's `get source()` with this one, which reads a second attribute with the columns:

```js
get source() {
  const source = JSON.parse(this.getAttribute("source"));
  const schema = this.getAttribute("schema");
  if (schema) source.data = new FusionCharts.DataStore().createDataTable(source.data, JSON.parse(schema));
  return source;
}
```

Give the component a parameter for it, `[Parameter] public object? Schema { get; set; }`. Pass it on in the markup, before `source`:

```razor
schema="@(Schema is null ? null : JsonSerializer.Serialize(Schema))"
```

Then send plain rows, from the oldest day to the newest, and set the type to `timeseries`:

```csharp
private static readonly object Schema = new object[]
{
    new { name = "Date", type = "date", format = "%Y-%m-%d" },
    new { name = "Daylight", type = "number" },
};

private object Source => new
{
    caption = new { text = "Daylight in Tromsø" },
    yAxis = new[] { new { plot = "Daylight", format = new { suffix = " h" } } },
    data = days.Select(day => new object[] { day.Date.ToString("yyyy-MM-dd"), day.Hours }),
};
```

FusionCharts loads the part for time series by itself. [Your first time series](/docs/fusionstock/first-chart) explains the columns and the formats of dates.

## Use the BlazorFusionCharts package

There is also a package on NuGet, `BlazorFusionCharts`, for apps that run on the server. It gives you a service that you call after the page is drawn.

Add the package:

```bash
dotnet add package BlazorFusionCharts
```

Register its service in `Program.cs`, before `builder.Build()`:

```csharp title="Program.cs"
builder.Services.AddScoped<FusionCharts.FusionChartsInterop.FusionChartsService>();
```

The package needs its own script, `blazor-fusionCharts.js`. Copy it into `wwwroot` from the `staticwebassets` folder of the package, under `~/.nuget/packages/blazorfusioncharts`. Load it with a script tag after `fusioncharts.js`.

You build the options of the whole chart in C#, with `renderAt` for the element, and pass them on as JSON. The page needs an interactive render mode:

```razor
@rendermode InteractiveServer
@using System.Text.Json
@using FusionCharts.FusionChartsInterop
@inject FusionChartsService Charts

<div id="races"></div>

@code {
    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender) await Charts.renderChart(JsonSerializer.Serialize(options));
    }
}
```

- `CallFusionChartsFunction` calls any method by the chart's id.
- `setDataStore` fills a time series.

The component in this guide needs less code for each chart, and follows your data by itself.

## Set your license key

Set your key in a small script after the library. [License](/docs/getting-started/license) shows the call.

## A finished app to start from

This app draws its chart from one C# component, and a click changes the scale to steps of ten. Its pages were saved from the project's own server. Take every file from the Code tab.

```integration blazor
```

## Common problems

| What you see | What to do |
| --- | --- |
| "JavaScript interop calls cannot be issued at this time" | You called a script while the server was still rendering. Move the call to `OnAfterRenderAsync`. The element itself needs no such calls |
| The chart disappears when you change pages | `data-permanent` is missing |
| The buttons do nothing | The page has no `@rendermode`, so it isn't interactive |
| The labels are empty | They arrived as numbers. Write them as text, as in `$"{race.Year}"` |
| "FusionCharts is not defined" | The scripts are in the wrong order. FusionCharts comes first |
| The chart doesn't follow a change | You changed an object in the background, and Blazor doesn't know. Call `StateHasChanged` |
| "Chart type not supported." | Check the spelling of the type. If you host the files yourself, [keep them next to each other](/docs/getting-started/quick-start#from-your-own-server), as the core loads its other parts from there. A map needs [files of its own](/docs/fusionmaps/overview) |

## Related

```tiles
- [ASP.NET](/docs/frameworks/aspnet) Razor Pages, MVC and Web Forms.
- [FusionCharts.NET](/docs/dotnet/overview) Charts from lists and tables in C#.
- [Update data](/docs/data/update) What happens when the data changes.
```
