---
title: Events, export and errors
line: React to a click, and handle errors
search: Chart clicks, export and errors in .NET
description: Run your JavaScript when a reader clicks a FusionCharts.NET chart. Let readers save the chart, and decide what they see when it fails.
---

On the page, a chart from C# is a normal FusionCharts chart. In C#, you can prepare what happens to it in the browser:

- [React to a click](#react-to-a-click) with a JavaScript function that you name.
- [Let readers save the chart](#let-readers-save-the-chart) from a menu.
- [Show errors your way](#show-errors-your-way) when a chart can't be drawn.

If you haven't drawn a chart in C# yet, start with [your first chart](/docs/dotnet/overview).

Click a column in this chart, and the line below the chart shows what the click passed on:

```js example title="Click a column" height=380
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The seven largest human chromosomes",
      subcaption: "Millions of base pairs",
      exportEnabled: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "1", value: 249 },
      { label: "2", value: 242.2 },
      { label: "3", value: 198.3 },
      { label: "4", value: 190.2 },
      { label: "5", value: 181.5 },
      { label: "6", value: 170.8 },
      { label: "7", value: 159.3 },
    ],
  },
  events: {
    dataPlotClick: (event) => console.log(`Chromosome ${event.data.categoryLabel}: ${event.data.displayValue}`),
  },
}
```

## React to a click

Name the event and your function before `Render()`. For a click on a value, such as a column or a slice, the event is `DATAPLOTCLICK`:

```csharp
column.Events.AttachGenericEvents(FusionChartsEvents.GenericEvents.DATAPLOTCLICK, "onColumnClick");
```

Then write the function on the page. Put it before the chart, in a script of its own that isn't a module:

```html
<p id="picked">Click a column</p>
<script>
  function onColumnClick(event) {
    const { categoryLabel, displayValue } = event.data;
    document.getElementById("picked").textContent = `${categoryLabel}: ${displayValue}`;
  }
</script>
@Html.Raw(Model.Chart)
```

Click a column. Its label and number should appear in the line. If nothing happens, look at the [common problems](#common-problems).

The first value that your function gets is the event. `event.data` holds the label and the number of the column, both as the chart writes them. [Events](/docs/interactivity/events) lists what else is in it.

### Open a page from a click

This function opens a page about the column, with the label in the address:

```js
function onColumnClick(event) {
  location.href = `/chromosomes/${encodeURIComponent(event.data.categoryLabel)}`;
}
```

If a link is all you need, you can stay in C#. Set `Link` on the [values that meet a condition](/docs/dotnet/parts#mark-values-that-meet-a-condition), or `LabelLink` on [a label](/docs/dotnet/parts#style-one-label).

To show more rows for a column in the same place, see [drill-down](/docs/interactivity/drill-down).

## Find the event you need

There are four methods. Each takes a name from its own list:

| Method | List |
| --- | --- |
| `AttachGenericEvents` | `FusionChartsEvents.GenericEvents` |
| `AttachRenderedEvents` | `FusionChartsEvents.RenderedEvents` |
| `AttachDataLoadEvent` | `FusionChartsEvents.DataLoadEvents` |
| `AttachSpecialEvents` | `PieDoughnutEvents.SpecialEvents` or `ScrollChartEvents.SpecialEvents` |

These are the events people use most:

| Name | List | When |
| --- | --- | --- |
| `DATAPLOTCLICK` | Generic | A click on a column, a slice or a point |
| `DATAPLOTROLLOVER` | Generic | The mouse comes over one |
| `DATAPLOTROLLOUT` | Generic | The mouse leaves it |
| `DATALABELCLICK` | Generic | A click on a label of the axis |
| `LEGENDITEMCLICKED` | Generic | A click in the legend |
| `CHARTCLICK` | Generic | A click anywhere on the chart |
| `EXPORTED` | Generic | The file is ready |
| `RENDERCOMPLETE` | Rendered | The chart is drawn, first and after each change |
| `DATALOADED` | Data load | The data arrived |
| `DATALOADERROR` | Data load | The data didn't arrive |
| `NODATATODISPLAY` | Data load | There is nothing to draw |
| `SLICINGEND` | Pie and donut | A slice moved out or in |
| `CENTERLABELCLICK` | Pie and donut | A click in the middle of a donut |
| `SCROLLEND` | Scroll | The reader stopped scrolling |

The rest of the lists follow the names of the [JavaScript events](/docs/api/events), in capitals.

### Stop a step

An event whose name starts with `BEFORE` comes ahead of a step, and your function can stop that step. This one keeps readers from saving a chart before they accept the terms:

```csharp
column.Events.AttachGenericEvents(FusionChartsEvents.GenericEvents.BEFOREEXPORT, "onBeforeExport");
```

```js
function onBeforeExport(event) {
  if (!document.getElementById("terms").checked) event.preventDefault();
}
```

> [!WARNING]
> This only guides the reader. The numbers of a chart are in the page, so leave out what a reader must not see.

## Let readers save the chart

These two lines add a menu to a corner of the chart, and name the file:

```csharp
column.Export.Enabled = true;
column.Export.ExportedFileName = "chromosomes";
```

Write the name without an ending, because the format that the reader picks adds it. The browser makes the file, so your server does nothing.

### Choose the entries of the menu

List them. Each entry is a format and the text of the menu, with an equals sign between them:

```csharp
column.Export.Format = "PNG=Save as PNG|PDF=Save as PDF|CSV=Save the numbers";
```

### Save from a button of your own

To hide the menu, set `column.Export.ShowMenuItem = false`. Leave `Enabled` on `true`, or the button does nothing. Then call [`exportChart()`](/docs/export/in-the-browser) with the chart's id, here `chromosomes`:

```html
<button type="button" onclick="FusionCharts('chromosomes').exportChart({ exportFormat: 'png' })">Save the picture</button>
```

### Send the file to your server

You may want to keep what readers save, for example for a report. The browser then makes the picture and posts it to an address of yours:

```csharp
column.Export.Enabled = true;
column.Export.Action = Exporter.ExportAction.SAVE;
column.Export.HandlerPath = "/Charts/Keep";
```

[Export on your server](/docs/export/on-your-server) has the handler that receives the file, and what to check before you keep it. To make files without a browser, such as for an email, use [FusionExport](/docs/fusionexport/overview).

## Show errors your way

When a chart can't be drawn, for example because it has no data, `Render()` throws an exception. `Suppress` changes that:

| Set `Suppress` to | What happens | Use it when |
| --- | --- | --- |
| `false`, the normal way | `Render()` throws an exception | You are building the page, or the chart is all there is on it |
| `true` | `Render()` returns the message in a `<div>` | The page has more than the chart, and it must open in any case |

With `true`, check for an error after `Render()`:

```csharp
column.Exceptions.Suppress = true;
Chart = column.Render();

if (column.Exceptions.IsOccurred)
{
    logger.LogError(column.Exceptions.Details, "The chart wasn't drawn");
    Chart = "<p>The chart can't be shown right now.</p>";
}
```

Without the last line, readers see the text of the error in place of the chart. In your logs, `Details` has the exception with its message and the place in the code.

In a time series, the rows come from [another address](/docs/dotnet/time-series#1-hand-out-the-rows). Pass its `suppressexception` argument on, and errors in the data show in the chart as well.

## Common problems

| What you see | What to do |
| --- | --- |
| A click does nothing | The browser's console says "onColumnClick is not defined". Move the function above the chart, and out of any `type="module"` script |
| An event isn't found in C# | It is in another list. See [the four methods](#find-the-event-you-need) |
| No menu in the corner | `Export.Enabled` isn't set, or `ShowMenuItem` is `false` |
| Readers see a technical message | `Suppress` is on, and the code doesn't check `IsOccurred` |

## Related

```tiles
- [Events](/docs/interactivity/events) What each event tells you.
- [Export in the browser](/docs/export/in-the-browser) Formats and names.
- [Change a chart](/docs/interactivity/change-a-chart) New data without a new page.
- [Classes and properties](/docs/dotnet/classes) Every property in one place.
```
