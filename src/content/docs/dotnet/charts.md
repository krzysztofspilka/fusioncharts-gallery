---
title: Charts
line: The class for each type of chart
search: The C# class for every type of chart
description: Find the FusionCharts.NET class for each type of chart, and see the code for types with settings of their own.
---

In FusionCharts.NET, each type of chart has a class of its own. To change the type, you make another class, and the table and the settings stay the same. The class reads the labels and the numbers from your table, so you don't shape the data for each type.

If you haven't drawn a chart in C# yet, start with [your first chart](/docs/dotnet/overview). For a type without a class, such as a map or a gauge, write its settings with the [ASP.NET package](/docs/frameworks/aspnet).

In this example, the buttons draw one table in four ways:

```js example title="Solar electricity in five countries" height=420 try="Chart = type: mscolumn2d|msbar2d|stackedcolumn2d|msline"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity in five countries",
      numberSuffix: " TWh",
      showValues: 0,
    },
    categories: [
      { category: [{ label: "Japan" }, { label: "Germany" }, { label: "Brazil" }, { label: "Spain" }, { label: "Italy" }] },
    ],
    dataset: [
      { seriesName: "2022", data: [{ value: 91.1 }, { value: 60.3 }, { value: 30.1 }, { value: 35.7 }, { value: 28.1 }] },
      { seriesName: "2023", data: [{ value: 96.4 }, { value: 63.9 }, { value: 50.6 }, { value: 48.6 }, { value: 30.7 }] },
      { seriesName: "2024", data: [{ value: 96.8 }, { value: 74.1 }, { value: 70.7 }, { value: 58.3 }, { value: 36 }] },
    ],
  },
}
```

The table has a text column for the countries and a number column for each year. Every code example that uses `model` draws from it:

```csharp
var table = new DataTable();
table.Columns.Add("Country", typeof(string));
table.Columns.Add("2022", typeof(double));
table.Columns.Add("2023", typeof(double));
table.Columns.Add("2024", typeof(double));
table.Rows.Add("Japan", 91.1, 96.4, 96.8);
table.Rows.Add("Germany", 60.3, 63.9, 74.1);
table.Rows.Add("Brazil", 30.1, 50.6, 70.7);
table.Rows.Add("Spain", 35.7, 48.6, 58.3);
table.Rows.Add("Italy", 28.1, 30.7, 36);

var model = new DataModel();
model.DataSources.Add(new StaticSource(table));
```

## Pick a class

| Chart | Class | Also takes |
| --- | --- | --- |
| Column | `Charts.ColumnChart` | `ThreeD` `Overlapped` `Scrollable` |
| Bar | `Charts.BarChart` | `ThreeD` `Overlapped` |
| Line | `Charts.LineChart` | `Scrollable` |
| Curved line | `Charts.SplineChart` | |
| Area | `Charts.AreaChart` | `Scrollable` |
| Stacked | `Charts.StackedChart` | `StackType` `ThreeD` `Scrollable` |
| Combined | `Charts.CombinationChart` | `DualY` `ThreeD` `Scrollable` |
| Pie | `Charts.PieChart` | `ThreeD` |
| Donut | `Charts.DoughnutChart` | `ThreeD` |
| Time series | `Charts.TimeSeriesChart` | [Its own page](/docs/dotnet/time-series) |
| Funnel | `Widget.FunnelChart` | |
| Pyramid | `Widget.PyramidChart` | |

Three of the switches work on several classes. Set them to `true` before `Render()`:

| Switch | What it does |
| --- | --- |
| `ThreeD` | Gives the chart depth |
| `Overlapped` | Puts the series on top of each other |
| `Scrollable` | Adds a scroll bar |

```csharp
var column = new Charts.ColumnChart("solar_3d");
column.ThreeD = true;
```

### Which one fits

| You want to show | Use |
| --- | --- |
| Amounts next to each other | `ColumnChart`, or `BarChart` when the names are long |
| A change over a few steps | `LineChart` or `SplineChart` |
| How large a total grows | `AreaChart` |
| Parts of a total, for many totals | `StackedChart` |
| Parts of one total | `PieChart` or `DoughnutChart`, with a handful of slices |
| Two kinds of numbers together | `CombinationChart` |
| Steps that lose people on the way | `FunnelChart` |
| Months or years of daily values | `TimeSeriesChart` |

[Choose a chart](/docs/getting-started/choose-a-chart) says more about the choice.

## Draw one of the simple types

For the other simple types, such as `Charts.LineChart`, only the name of the class changes:

```csharp
var column = new Charts.ColumnChart("solar");
column.Data.Source = model;
column.Width.Pixel(700);
column.Height.Pixel(420);
column.Caption.Text = "Solar electricity in five countries";
column.ThemeName = FusionChartsTheme.ThemeName.FUSION;
Chart = column.Render();
```

- The text in the brackets is the chart's id, and has to be different for each chart on the page. You also use it to [find the chart in JavaScript](/docs/dotnet/razor#change-the-chart-without-a-new-page).
- Each number column of the table becomes a series.
- With one series, the legend repeats the title. Turn it off with `column.Legend.Show = false`.

## Choose the columns to draw

When the table holds more than you want to show, name the columns:

```csharp
column.Data.CategoryField("Country");
column.Data.SeriesFields("2023", "2024");
```

`CategoryField` is the column with the labels. `SeriesFields` takes as many number columns as you like, and the chart draws them in that order. Capitals and spaces have to match the table.

## Stack the series

A stack shows the total of each label and what it is made of:

```csharp
var stacked = new Charts.StackedChart("solar_stacked");
stacked.StackType = Charts.StackedChart.StackChartType.BAR;
stacked.Data.Source = model;
```

`COLUMN` and `AREA` are the other two ways to stack. Stack only parts that add up to something, such as the kinds of electricity in one year. Three years of the same country don't.

## Compare two values in one place

`Overlapped` draws the bars of each label on top of each other, and the later ones are thinner. It suits a result next to a target:

```js example title="Then and now in one place" height=380
{
  type: "overlappedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity, 2024 and 2022",
      numberSuffix: " TWh",
      paletteColors: "#F0722A,#8A6EFF",
    },
    categories: [
      { category: [{ label: "Japan" }, { label: "Germany" }, { label: "Brazil" }, { label: "Spain" }, { label: "Italy" }] },
    ],
    dataset: [
      { seriesName: "2024", data: [{ value: 96.8 }, { value: 74.1 }, { value: 70.7 }, { value: 58.3 }, { value: 36 }] },
      { seriesName: "2022", data: [{ value: 91.1 }, { value: 60.3 }, { value: 30.1 }, { value: 35.7 }, { value: 28.1 }] },
    ],
  },
}
```

The thin bar of Brazil ends less than halfway along the wide one, so solar electricity there more than doubled. In the code, name the wide bar first:

```csharp
var bar = new Charts.BarChart("solar_overlapped");
bar.Overlapped = true;
bar.Data.Source = model;
bar.Data.CategoryField("Country");
bar.Data.SeriesFields("2024", "2022");
```

## Scroll through many labels

With dozens of labels, the names run into each other and the columns turn into thin lines. Let the reader scroll instead:

```csharp
column.Scrollable = true;
```

The chart shows a part of the labels, with a scroll bar under them. [Pick a class](#pick-a-class) shows which other classes scroll. For hundreds of dates, use a [time series](/docs/dotnet/time-series), because it can zoom.

## Combine columns with a line

`Charts.CombinationChart` draws each series in its own way. Name the columns of the table for each kind:

```csharp
var combined = new Charts.CombinationChart("laureates");
combined.Data.Source = model;
combined.Data.ColumnPlots("Women");
combined.Data.LinePlots("Share");
```

There are five kinds:

- `ColumnPlots`
- `LinePlots`
- `SplinePlots`
- `AreaPlots`
- `SplineAreaPlots`

When the numbers don't share a scale, give the line an axis of its own on the right:

```csharp
combined.DualY = true;
combined.Data.SecondaryYAxisAsParent("Share");
combined.PrimaryYAxis.Text = "Laureates";
combined.SecondaryYAxis.Text = "Share of all laureates, in percent";
```

- `DualY` turns the second axis on.
- `SecondaryYAxisAsParent` says which columns the second axis measures.
- Give both axes a title, so readers know which one belongs to what.

`Scrollable` and `ThreeD` work here too, with one axis or two.

```js example title="Women among Nobel science laureates" height=380
{
  type: "mscombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Women among Nobel science laureates",
      pYAxisName: "Laureates",
      sYAxisName: "Share of all laureates",
      sNumberSuffix: "%",
      sYAxisMaxValue: 20,
    },
    categories: [
      { category: [{ label: "1990s" }, { label: "2000s" }, { label: "2010s" }, { label: "2020 to 2026" }] },
    ],
    dataset: [
      { seriesName: "Women", data: [{ value: 1 }, { value: 5 }, { value: 4 }, { value: 7 }] },
      {
        seriesName: "Share",
        renderAs: "line",
        parentYAxis: "S",
        data: [{ value: 1.7 }, { value: 6.3 }, { value: 5.2 }, { value: 13.5 }],
      },
    ],
  },
}
```

With one axis for both, the axis would have to reach 13.5 for the line. The columns, of 7 at most, would fill only its lower half.

## Draw a pie or a donut

A pie shows how one total splits up. It draws one number column, so name that column:

```csharp
var pie = new Charts.PieChart("solar_pie");
pie.Data.Source = model;
pie.Data.CategoryField("Country");
pie.Data.SeriesFields("2024");
```

For a donut, write `Charts.DoughnutChart`:

```js example title="One year as a donut" height=380 try="Chart = type: doughnut2d|pie2d"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity in five countries, 2024",
      numberSuffix: " TWh",
      showLegend: 0,
      paletteColors: "#F0722A,#8A6EFF,#1FBD87,#C99A1E,#3E92F0",
    },
    data: [
      { label: "Japan", value: 96.8 },
      { label: "Germany", value: 74.1 },
      { label: "Brazil", value: 70.7 },
      { label: "Spain", value: 58.3 },
      { label: "Italy", value: 36 },
    ],
  },
}
```

- Sort the rows from the largest to the smallest, so the slices are easier to compare. [`OrderBy`](/docs/dotnet/data-engine#sort) does that on the model.
- A pie with more than six or seven slices is hard to read. Draw only the [first rows](/docs/dotnet/data-engine#take-the-first-rows), or draw bars.

## Draw a funnel or a pyramid

Both show stages, one below the other. A funnel suits steps in which something gets lost, such as visits that end in an order. A pyramid suits layers of one whole.

These two classes are in `Widget`, not in `Charts`:

```csharp
var funnel = new Widget.FunnelChart("steps");
funnel.Data.Source = model;
```

The table needs a text column with the stages and one number column. Put the rows in the order of the steps.

## Set the size

`Width` and `Height` take four units:

| Method | Example |
| --- | --- |
| `Pixel` | `column.Width.Pixel(700)` |
| `Percentage` | `column.Width.Percentage(100)` |
| `Em` | `column.Width.Em(40)` |
| `Point` | `column.Width.Point(500)` |

`Percentage(100)` fills the element around the chart. For the height, that works only if the element has a height of its own. Most pages use the full width and a fixed height.

## Common problems

| What you see | What to do |
| --- | --- |
| A series is missing | Its column holds text. Give the column the type `double` |
| The labels are numbers, or a year became a series | The table has no text column in the first place. Name the label column with `CategoryField` |
| The line lies flat at the bottom | It shares an axis with much larger numbers. Set `DualY`, and name the column in `SecondaryYAxisAsParent` |
| `ColumnPlots` isn't found | It belongs to `CombinationChart`. The other classes take `SeriesFields` |
| `Charts.FunnelChart` isn't found | It is `Widget.FunnelChart` |

## Related

```tiles
- [Parts of a chart](/docs/dotnet/parts) Titles, labels, colors and tooltips.
- [Time series](/docs/dotnet/time-series) Charts over dates, with zoom.
- [Data engine](/docs/dotnet/data-engine) Filter, group and sort before you draw.
- [Choose a chart](/docs/getting-started/choose-a-chart) Which type fits your data.
```
