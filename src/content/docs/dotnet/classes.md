---
title: Classes and properties
line: Look up any class and its properties
search: FusionCharts.NET classes and properties
description: Look up any class of FusionCharts.NET, with its properties and methods, and the values that each of them takes.
---

Look up any class of FusionCharts.NET here, with its properties and the values they take. To learn how the parts work together, start with [your first chart](/docs/dotnet/overview) or [the parts of a chart](/docs/dotnet/parts).

There are two namespaces. `FusionCharts.Visualization` draws, and `FusionCharts.DataEngine` holds the data. Most files need both:

```csharp
using System.Data;
using FusionCharts.DataEngine;
using FusionCharts.Visualization;
```

## How to read the tables

In the tables, `chart` stands for your own chart. Add the name of the property and a value:

```csharp
var chart = new Charts.ColumnChart("prizes");
chart.Data.Source = model;

chart.Caption.Text = "Women who won a Nobel Prize in science";  // a property that takes text
chart.Caption.FontSize = 18;                                    // a whole number
chart.Values.Position = ValueFormat.ValuePosition.ABOVE;        // one of a fixed list
chart.Width.Pixel(700);                                         // a method
```

- Colors are hex codes as text, such as `"#8A6EFF"`.
- Where a table says "Takes" and a name, write that name, a dot and one of its values.
- A property you don't set keeps the look of the theme.
- Set everything before `Render()`.

## The chart

[Pick a class](/docs/dotnet/charts#pick-a-class) lists the class for each type of chart.

| Member | What it does |
| --- | --- |
| `chart.Data.Source` | The `DataModel` to draw |
| `chart.Width` `chart.Height` | The size, with the method `Pixel`, `Percentage`, `Em` or `Point` |
| `chart.ThemeName` | A theme from `FusionChartsTheme.ThemeName` |
| `chart.PaletteColors(…)` | Your own colors, one text for each |
| `chart.Events` | [Connects your JavaScript](/docs/dotnet/events-and-export#find-the-event-you-need) to clicks and other events |
| `chart.Render()` | Returns the HTML and the script |
| `chart.Dispose()` | Frees the memory |
| `PageLevelTheme.Theme` | One theme for all charts of the page |

`FusionChartsTheme.ThemeName` has six values. The page has to load [the file of the theme](/docs/dotnet/parts#colors-and-themes) as well:

- `FUSION`
- `CANDY`
- `CARBON`
- `GAMMEL`
- `OCEAN`
- `ZUNE`

### Switches of single types

| Property | Turns on | On |
| --- | --- | --- |
| `ThreeD` | Depth | Columns, bars, stacks, combined charts, pies and donuts |
| `Overlapped` | Series on top of each other | Columns and bars |
| `Scrollable` | A scroll bar | Columns, lines, areas, stacks and combined charts |
| `DualY` | A second value axis | Combined charts |
| `StackType` | Takes `Charts.StackedChart.StackChartType`: `COLUMN`, `BAR` or `AREA` | Stacks |

## Title and subtitle

`chart.Caption` and `chart.SubCaption` take the same properties:

| Property | Takes |
| --- | --- |
| `Text` | Text |
| `FontName` | Text |
| `FontSize` | A whole number |
| `FontColor` | A color |
| `Bold` | `true` or `false` |
| `OnTop` | `true` for above the chart, `false` for below |
| `Alignment` | `CaptionObject.CaptionAlignment`: `LEFT`, `CENTER` or `RIGHT`. On the title only |

In a time series, both have `TextAlignment` instead. It takes `FusionTimeCaptionObject.Alignment` for the title, and `FusionTimeSubCaptionObject.Alignment` for the subtitle.

## Titles of the axes

`chart.XAxis` and `chart.YAxis` take the same properties. A combined chart with two value axes has `PrimaryYAxis` and `SecondaryYAxis` in place of `YAxis`.

| Property | Takes |
| --- | --- |
| `Text` | Text |
| `FontName` | Text |
| `FontSize` | A whole number |
| `FontColor` | A color |
| `Bold` `Italic` | `true` or `false` |
| `BorderColor` `BGColor` | A color |
| `BorderThickness` | A whole number |

## Labels

| Property of `chart.Labels` | What it does |
| --- | --- |
| `Show` | Shows or hides the labels |
| `Display` | Takes `LabelFormat.DisplayType`: `AUTO`, `WRAP`, `STAGGER`, `ROTATE` or `NONE` |
| `Rotate` | Turns them upright |
| `Slant` | Turns them halfway |
| `StaggerLines` | How many levels `STAGGER` uses |
| `Step` | Shows every second or third label |
| `Ellipsis` | Cuts a long label and adds dots |
| `MaxHeight` | The most room for labels, in pixels |
| `BinSize` | The smallest width of a label, in pixels. Labels with less room are left out |

## Values

| Property of `chart.Values` | What it does |
| --- | --- |
| `Show` | Shows or hides the numbers |
| `Position` | Takes `ValueFormat.ValuePosition`: `AUTO`, `ABOVE` or `BELOW` |
| `PlaceValueInside` | Puts them inside the columns |
| `Rotate` | Turns them upright |
| `ShowLimits` | The first and last number of the axis |
| `ShowDivLineValues` | The numbers in between |
| `PlotHighlightEffect` | Fades the other series while the mouse is on [a legend entry](/docs/dotnet/parts#legend) |

## Tooltip

| Property of `chart.ToolTip` | What it does |
| --- | --- |
| `Show` | Shows or hides it |
| `PlotToolText` | Your text, with [placeholders](/docs/customization/tooltips) |
| `Color` | The color of the text |
| `BGColor` | The background |
| `BorderColor` | The border |
| `BorderAlpha` | How solid the border is |
| `ShowShadow` | A shadow around it |
| `SeparatorChar` | The character between the name and the number |

A time series has only `ToolTip.Enable`.

## Legend

| Property of `chart.Legend` | What it does |
| --- | --- |
| `Show` | Shows or hides it |
| `Position` | Takes `LegendObject.LegendPosition`: `BOTTOM` or `RIGHT` |
| `Caption` | A title for it |
| `FontName` `FontSize` | The font |
| `FontColor` `Bold` | The look of the text |

## Export

| Property of `chart.Export` | What it does |
| --- | --- |
| `Enabled` | Adds the menu |
| `ExportedFileName` | The name of the file |
| `Format` | The entries, as in `"PNG=Save as PNG\|PDF=Save as PDF"` |
| `ShowMenuItem` | Hides the menu, so you can use your own button |
| `Mode` | Takes `Exporter.ExportMode`: `CLIENT` or `SERVER` |
| `HandlerPath` | The address of your [export server](/docs/export/on-your-server) |
| `Action` | Takes `Exporter.ExportAction`: `DOWNLOAD`, or `SAVE` to keep the file on the server |
| `Window` | Takes `Exporter.ExportTargetWindow`: `SELF` or `BLANK` |

## Errors

| Property of `chart.Exceptions` | What it does |
| --- | --- |
| `Suppress` | With `true`, `Render()` returns the error as text for the page. With `false`, it throws the error |
| `IsOccurred` | Tells you if something went wrong |
| `Details` | The exception |

## Which columns to draw

| Method of `chart.Data` | What it does |
| --- | --- |
| `CategoryField("Country")` | The column with the labels |
| `SeriesFields("2023", "2024")` | The columns with the numbers |

A combined chart names the columns by kind:

| Method of `chart.Data` | Draws the columns as |
| --- | --- |
| `ColumnPlots(…)` | Columns |
| `LinePlots(…)` | Lines |
| `SplinePlots(…)` | Curved lines |
| `AreaPlots(…)` | Areas |
| `SplineAreaPlots(…)` | Curved areas |
| `PrimaryYAxisAsParent(…)` | Measured on the left axis |
| `SecondaryYAxisAsParent(…)` | Measured on the right axis |

## Style one item

| Method | What it styles |
| --- | --- |
| `chart.Data.Categories.CategoryFormatting("Spain")` | One label |
| `chart.Data.Series.SeriesFormatting("2024")` | One series |
| `chart.Data.Series.ValueFormatting("value > 50")` | Each value that meets the condition |

Charts without axes, such as pies and funnels, have `chart.Data.LabelFormatting` and `chart.Data.ValueFormatting` instead.

You can chain these methods:

| Method | Label | Series | Value |
| --- | --- | --- | --- |
| `Alpha(50)` | Yes | Yes | Yes |
| `Color("#8A6EFF")` | | Yes | Yes |
| `Dashed(true)` | | Yes | Yes |
| `DisplayName("Now")` | | Yes | |
| `Visible(false)` | | Yes | |
| `ShowValues(true)` | | Yes | |
| `ShowValue(true)` | | | Yes |
| `DisplayValue("Record")` | | | Yes |
| `ValuePosition(…)` | | | Yes |
| `Link("/spain")` | | | Yes |
| `ToolText("…")` | Yes | | Yes |
| `ShowLabel(true)` | Yes | | |
| `LabelLink("/spain")` | Yes | | |
| `FontName` `FontSize` | Yes | | |
| `FontColor` `BGColor` | Yes | | |
| `BorderColor` | Yes | | |
| `Bold` `Italic` | Yes | | |

## Time series

The class is `Charts.TimeSeriesChart`. [Time series](/docs/dotnet/time-series) has examples.

| Member | What it does |
| --- | --- |
| `Data.SourcePathHandler` | The address that gives the rows |
| `SeriesName` | The column that splits the rows into series |
| `MultiCanvas.Enable` | `false` puts all measures in one chart |
| `TimeNavigator.Enable` | The strip under the chart |
| `StandardRangeSelector.Enable` | The buttons for a month or a year |
| `CustomRangeSelector.Enable` | The two date fields |
| `ReferenceLine.Add("Goal", 15)` | A line across the chart |
| `PredictiveData.PredictionDate` | The first date of a forecast |
| `DataMarker.AddMarker("Solar")` | Marks one point |
| `ClickUrl` | A page to open on click |

### Time axis

| Member of `TimeAxis` | What it does |
| --- | --- |
| `PlotName` | The column with the dates |
| `InitialInterval.From` `To` | The span you see first |
| `Binning.Month(1, 3)` | The steps for grouping, with a method for each unit |
| `TimeMarker.AddMarker("Summer")` | Marks a date or a span |
| `OutputTime.DayFormat` | How a day is written, with a property for each unit |

`OutputTime` has a format for each unit, from `YearFormat` down to `MilliSecondFormat`. The axis shows days when the reader zooms in, and years when they zoom out. The formats take the same [codes](/docs/fusionstock/data-and-dates#date-formats) as FusionStock, such as `"%b %-d, %Y"`.

```csharp
timeSeries.TimeAxis.OutputTime.MonthFormat = "%B, %Y";
timeSeries.TimeAxis.OutputTime.DayFormat = "%B %-d, %Y";
```

### Markers

`TimeMarker.AddMarker("Summer")` and `DataMarker.AddMarker("Solar")` return a marker, and you chain these methods to it:

| Method | On | What it takes |
| --- | --- | --- |
| `StartDate` `EndDate` | Time marker | A `DateTime`. Without the end, it marks one date |
| `TimeUnit` | Time marker | `TimeSeriesUnit.Time`, such as `MONTH` |
| `Multiplier` | Time marker | How many of these units |
| `Time` | Data marker | The date as text |
| `Identifier` | Data marker | One character to show in the marker |
| `ToolText` | Data marker | The text of the tooltip |
| `Type` | Data marker | `TimeSeries.DataMarker.MarkerType`: `FLAG` or `PIN` |
| `TimeFormat` | Both | How the date is written |

### Value axis

| Member of `YAxes` | What it does |
| --- | --- |
| `Plot.Add("TWh")` | The column to draw |
| `PlotType` | Takes `TimeSeriesYAxisObject.SeriesPlotType` |
| `Title` | The title of the axis |
| `Min` `Max` | Where the axis starts and ends |
| `Format.Prefix` `Suffix` | Text around each number |
| `Aggregation` | Takes `TimeSeriesAggregation.Function` |
| `AxisType` | Takes `TimeSeriesYAxisObject.YAxisType`: `LINEAR` or `LOG` |
| `LogBase` | The base for `LOG` |
| `Orientation` | Takes `TimeSeriesYAxisObject.OrientationType`: `LEFT` or `RIGHT` |
| `ReferenceZone.Min` `Max` `Label` | A colored range of levels |
| `ReferenceZone.AddNew()` | Starts another range |
| `AddNew()` | Starts another axis |

### Styles

| Member | What it styles |
| --- | --- |
| `PlotConfig` | Each kind of drawing |
| `CrossLine.Style` | The line under the mouse |
| `PredictiveData` | The forecast |

All of them end in the same four properties:

```csharp
timeSeries.PlotConfig.Area.AreaStyle.FillColor = "#3E92F0";
timeSeries.PlotConfig.Line.LineStyle.StrokeWidth = 3;
timeSeries.CrossLine.Style.LineStyle.StrokeColor = "#8A6EFF";
```

| Property | Takes |
| --- | --- |
| `FillColor` | A color |
| `StrokeColor` | A color |
| `StrokeWidth` | A whole number |
| `StrokeLineCap` | `PlotStyleConfigurationObject.LineCap`, such as `ROUND` |

`PlotConfig` has a part for each way of drawing. `Generic` holds for all of them:

| Part of `PlotConfig` | Its styles |
| --- | --- |
| `Generic` | All of the styles in this table, and `AnchorStyle` for the points |
| `Line` `SmoothLine` `StepLine` | `LineStyle` `PlotStyle` |
| `Area` `SmoothArea` `StepArea` | `AreaStyle` `LineStyle` |
| `Column` | `ColumnStyle` `PlotStyle` |
| `OHLC` `CandleStick` | `BullStyle` for a rise, `BearStyle` for a fall |

`PlotConfig.Line.ConnectNullData = true` draws a line across missing values.

## Data engine

These are the classes. [Data sources](/docs/dotnet/data-sources) and [Data engine](/docs/dotnet/data-engine) have examples:

| Class | What it does |
| --- | --- |
| `DataModel` | Holds the rows and changes them |
| `StaticSource` | Reads a `DataTable` |
| `MsSqlClass` | Reads SQL Server |
| `CsvFileSource` | Reads a CSV file |
| `JsonFileSource` | Reads a JSON file |
| `GroupColumn` | The columns to group by |
| `SortColumn` | The columns to sort by |
| `Aggregation` | How to add up the numbers |
| `CalculatedColumns` | New columns made from others |

`DataModel` has these members:

| Member of `DataModel` | What it does |
| --- | --- |
| `DataSources.Add(source)` | Adds the rows |
| `Data` | The rows, as a `DataTable` |
| `ColumnSchema` | The columns with their types |
| `DataSourceDateformat` | How dates are written in the source |
| `Culture` | The country whose dates and numbers the source has |
| `Where(…)` | Keeps the rows that meet a condition |
| `GroupBy(…)` | One row for each group |
| `Aggregate(…)` | One row for the whole table |
| `GroupingWithAggregation(…)` | `GroupBy` and `Aggregate` in one step |
| `OrderBy(…)` | Sorts |
| `TopRecords(5)` | Keeps the first rows |
| `SelectColumns(…)` | Keeps some of the columns |
| `AddNewCalculatedColumns(…)` | Adds columns |
| `Pivot(…)` | Turns rows into columns |
| `PageSize` | The number of rows on a page |
| `GetItemsFromPages(2, 3)` | The rows of those pages |
| `Dispose()` | Frees the memory |

### Values for the data engine

| Name | Its values |
| --- | --- |
| `Aggregation.Function` | `SUM` `AVERAGE` `COUNT` `MAX` `MIN` |
| `TimeSeriesAggregation.Function` | The same, and `FIRST` `LAST` `VARIANCE` `STDDEV` |
| `SortColumn.Order` | `ASC` `DESC` |
| `GroupColumn.DateGrouping` | `YEAR` `HALFYEAR` `QUARTER` `MONTH` `DATE` `HOUR` `MINUTE` `SECOND` `MILLISECOND` `NONE` |
| `DataBaseClass.SourceType` | `TABLE` `VIEW` `QUERY` |

`TimeSeriesData.RenderCompatibleDataInJson(model, suppress, chartId)` turns a model into the JSON for a time series.

## Related

```tiles
- [Your first chart](/docs/dotnet/overview) From a table to a chart.
- [Parts of a chart](/docs/dotnet/parts) The same properties with examples.
- [Data engine](/docs/dotnet/data-engine) Filter, group and sort.
- [Events, export and errors](/docs/dotnet/events-and-export) The names of the events.
```
