---
title: Parts of a chart
line: Style a chart from C#
search: Style a chart from C#, part by part
description: Change how a FusionCharts.NET chart looks from C#, from its title down to the color of a single value.
---

In FusionCharts.NET, each part of a chart is an object on the chart, such as `Caption` or `Legend`. Its properties set the text and the look of that part. Set them before you call `Render()`, in any order.

The theme sets the look of a new chart, and the chart works out its axes from your numbers. You add what the data means, such as a title and names for the axes.

If you haven't drawn a chart in C# yet, start with [your first chart](/docs/dotnet/overview). When you know the part and need only the name of a property, go to [classes and properties](/docs/dotnet/classes).

In this example, use the buttons to see what the legend and the values add:

```js example title="Every part on one chart" height=440 try="Legend = showLegend: 0|1" try="Values = showValues: 0|1"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Countries in the Antarctic Treaty",
      subcaption: "Counted on 31 December",
      xAxisName: "Year",
      yAxisName: "Countries",
      plotToolText: "<b>$label</b><br>$seriesName: $value",
      showLegend: 1,
      showValues: 0,
    },
    categories: [
      { category: [{ label: "1961" }, { label: "1971" }, { label: "1981" }, { label: "1991" }, { label: "2001" }, { label: "2011" }, { label: "2021" }] },
    ],
    dataset: [
      { seriesName: "Take part in decisions", data: [{ value: 12 }, { value: 12 }, { value: 14 }, { value: 26 }, { value: 27 }, { value: 28 }, { value: 29 }] },
      { seriesName: "Attend without a vote", data: [{ value: 1 }, { value: 5 }, { value: 11 }, { value: 14 }, { value: 18 }, { value: 21 }, { value: 25 }] },
    ],
  },
}
```

This code sets the same parts:

```csharp
var line = new Charts.LineChart("treaty");
line.Data.Source = model;

line.Caption.Text = "Countries in the Antarctic Treaty";
line.SubCaption.Text = "Counted on 31 December";
line.XAxis.Text = "Year";
line.YAxis.Text = "Countries";
line.Values.Show = false;
line.Legend.Show = true;
line.ToolTip.PlotToolText = "<b>$label</b><br>$seriesName: $value";
line.ThemeName = FusionChartsTheme.ThemeName.FUSION;
```

Every line names the chart, then the part, then the property. Visual Studio lists the parts after `line.` and the properties after the next dot.

## Find a part

The names in C# are the names of these parts. Follow one to its section:

```js parts title="The parts and their names in C#" height=440
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Countries in the Antarctic Treaty",
      subcaption: "Counted on 31 December",
      xAxisName: "Year",
      yAxisName: "Countries",
      showLegend: 1,
      showValues: 0,
      exportEnabled: 1,
    },
    categories: [
      { category: [{ label: "1961" }, { label: "1971" }, { label: "1981" }, { label: "1991" }, { label: "2001" }, { label: "2011" }, { label: "2021" }] },
    ],
    dataset: [
      { seriesName: "Take part in decisions", data: [{ value: 12 }, { value: 12 }, { value: 14 }, { value: 26, showValue: 1 }, { value: 27 }, { value: 28 }, { value: 29 }] },
      { seriesName: "Attend without a vote", data: [{ value: 1 }, { value: 5 }, { value: 11 }, { value: 14, showValue: 1 }, { value: 18 }, { value: 21 }, { value: 25 }] },
    ],
  },
}
---
- 562,35 [Caption](/docs/dotnet/parts#titles) The title of the chart.
- 505,57 [SubCaption](/docs/dotnet/parts#titles) A second line that says when or where.
- 32,140 [YAxis](/docs/dotnet/parts#titles) What the numbers count.
- 438,345 [XAxis](/docs/dotnet/parts#titles) What the labels are.
- 134,317 [Labels](/docs/dotnet/parts#labels-that-don-t-fit) One text for each row of the table.
- 427,94 [Values](/docs/dotnet/parts#values-on-the-chart) The number of a point.
- 566,83 [Series](/docs/dotnet/parts#style-one-series) One number column of the table.
- 218,387 [Legend](/docs/dotnet/parts#legend) Which color is which series.
- 712,17 [Export](/docs/dotnet/events-and-export#let-readers-save-the-chart) The menu that saves the chart as a file.
```

## Titles

Say in the title what the reader sees, and in the subtitle when or where. In the titles of the axes, name the units:

```csharp
line.Caption.FontSize = 18;
line.Caption.Alignment = CaptionObject.CaptionAlignment.LEFT;
line.SubCaption.FontColor = "#555555";
line.YAxis.Bold = true;
```

All four titles take the same font properties.

- `Alignment` belongs to the title, and it moves the subtitle along.
- `line.Caption.OnTop = false` puts the title under the chart.
- An axis title can have a box, with `BGColor` for the inside and `BorderColor` for its line.
- A combined chart with two value axes has `PrimaryYAxis` and `SecondaryYAxis` in place of `YAxis`.

## Labels that don't fit

Long names under the columns run into each other. The chart then picks a layout by itself, and you can choose another one. Try them on these names:

```js example title="The largest telescope mirrors" height=440 try="Display = labelDisplay: auto|wrap|stagger|rotate" try="Slant = slantLabels: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest telescope mirrors",
      numberSuffix: " m",
      labelDisplay: "rotate",
      slantLabels: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Southern African Large Telescope", value: 11 },
      { label: "Hobby-Eberly Telescope", value: 11 },
      { label: "Gran Telescopio Canarias", value: 10.4 },
      { label: "Keck I and II", value: 10 },
      { label: "Large Binocular Telescope", value: 8.4 },
      { label: "Subaru Telescope", value: 8.2 },
      { label: "Very Large Telescope", value: 8.2 },
    ],
  },
}
```

```csharp
column.Labels.Display = LabelFormat.DisplayType.ROTATE;
column.Labels.Slant = true;
```

| Value of `Display` | What it does |
| --- | --- |
| `AUTO` | The chart decides |
| `WRAP` | Breaks a long name into lines |
| `STAGGER` | Puts the names on two or more levels |
| `ROTATE` | Turns the names |
| `NONE` | Leaves them as they are |

- `Slant` turns rotated names halfway, which makes them easier to read than upright.
- If the names stay hard to read, draw a `BarChart`, which gives each of them a line of its own.
- With many labels, show every third one with `line.Labels.Step = 3`. That suits dates, where a reader can fill in what is missing.

## Style one label

`CategoryFormatting` finds a label by its text, so write the text as it is in the table:

```csharp
line.Data.Categories.CategoryFormatting("1991").Bold(true).FontColor("#F0722A");
```

The label can open a page as well:

```csharp
line.Data.Categories.CategoryFormatting("1991").LabelLink("/treaty/1991").ToolText("Open the year 1991");
```

On a chart without axes, such as a pie or a funnel, write `pie.Data.LabelFormatting("Spain")`.

## Values on the chart

The numbers are in the tooltip from the start. Show them on the chart too when readers need them exactly, or when they print the chart:

```csharp
line.Values.Show = true;
line.Values.Position = ValueFormat.ValuePosition.ABOVE;
```

- `Position` also takes `BELOW` and `AUTO`. With `AUTO`, the chart finds a free place for each number.
- On columns, `column.Values.PlaceValueInside = true` moves the numbers into the columns.
- With several lines close together, the numbers cover each other. Show only the ones that matter, with [a condition](#mark-values-that-meet-a-condition).

## Tooltip

The tooltip appears when a reader points at a value, with the name and the number. To write your own text:

```csharp
line.ToolTip.PlotToolText = "<b>$label</b><br>$dataValue countries";
```

The words that start with `$` are placeholders, and the chart fills them in for each value. `$label` is the name, and `$dataValue` is the number. [Tooltips](/docs/customization/tooltips) lists all of them. The text can hold simple HTML, such as `<b>` for bold and `<br>` for a new line.

| To change | Set |
| --- | --- |
| The background | `line.ToolTip.BGColor = "#1A1033"` |
| The color of the text | `line.ToolTip.Color` |
| Whether it appears | `line.ToolTip.Show = false` |

## Legend

The legend says which color is which series. A click on an entry hides that series, and another click brings it back.

```csharp
line.Legend.Position = LegendObject.LegendPosition.RIGHT;
line.Legend.Caption = "Countries that";
```

`RIGHT` suits a wide and low chart. With one series, the legend only repeats the title, so hide it with `line.Legend.Show = false`.

With many lines, the legend can help the reader to find one. This fades the other series while the mouse is on an entry:

```csharp
line.Values.PlotHighlightEffect = "fadeout|color=#B9B3C9, alpha=30";
```

## Colors and themes

A theme sets the whole look:

```csharp
line.ThemeName = FusionChartsTheme.ThemeName.CANDY;
```

Load the file with the same name on the page, or the chart has no style:

```html
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.candy.js"></script>
```

There are six themes to choose from:

- `FUSION`
- `CANDY`
- `CARBON`
- `GAMMEL`
- `OCEAN`
- `ZUNE`

To give all charts of a page the same look, set the theme [once for the page](/docs/dotnet/razor#several-charts-on-one-page).

For your own colors, list them in the order of the series. They replace only the colors of the theme, so its fonts and lines stay:

```csharp
line.PaletteColors("#8A6EFF", "#1FBD87", "#F0722A");
```

On a pie or a donut, each slice takes the next color. When there are fewer colors than series, the list starts again.

## Style one series

`SeriesFormatting` takes the name of the number column:

```csharp
line.Data.Series.SeriesFormatting("Attend without a vote")
    .DisplayName("Observers")
    .Color("#F0722A")
    .Dashed(true);
```

- `DisplayName` changes the name in the legend and the tooltip, so the column in the table can keep a technical name.
- `Visible(false)` starts with the series hidden. A click in the legend brings it back.

## Mark values that meet a condition

A color of their own makes the values that matter stand out. In this chart, everything above 70 is green, and everything below 50 is orange:

```js example title="Values with a color of their own" height=380
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar electricity in five countries, 2024",
      numberSuffix: " TWh",
      showValues: 0,
      paletteColors: "#8A6EFF",
    },
    data: [
      { label: "Japan", value: 96.8, color: "#1FBD87", showValue: 1 },
      { label: "Germany", value: 74.1, color: "#1FBD87", showValue: 1 },
      { label: "Brazil", value: 70.7, color: "#1FBD87", showValue: 1 },
      { label: "Spain", value: 58.3 },
      { label: "Italy", value: 36, color: "#F0722A" },
    ],
  },
}
```

Write the condition as text, and start it with the word `value`. Each value that meets the condition gets the style:

```csharp
column.PaletteColors("#8A6EFF");
column.Data.Series.ValueFormatting("value > 70").Color("#1FBD87").ShowValue(true);
column.Data.Series.ValueFormatting("value < 50").Color("#F0722A");
```

The rules belong to the chart, and not to the data. When the numbers change, other columns turn green, and the code stays as it is.

| To | Write |
| --- | --- |
| Join two tests, with `and` or `or` | `"value >= 50 and value < 70"` |
| Look at one series only | `ValueFormatting("Women", "value > 25")` |
| Mark a slice of a pie or a funnel | `pie.Data.ValueFormatting("value > 50")` |

The condition takes the same words as a [filter](/docs/dotnet/data-engine#keep-some-of-the-rows).

You can chain these methods:

| Method | What it does |
| --- | --- |
| `Color("#1FBD87")` | Sets the color |
| `Alpha(50)` | Makes it see-through, from `0` to `100` |
| `Dashed(true)` | Draws a dashed border |
| `ShowValue(true)` | Shows the number |
| `DisplayValue("Record")` | Shows your text in place of the number |
| `ToolText("…")` | Sets the tooltip |
| `Link("/countries")` | Opens a page on click |

## Common problems

| What you see | What to do |
| --- | --- |
| The chart has no style, or the wrong one | The page loads another theme than the one in `ThemeName` |
| A style has no effect | The name differs from the table. Compare capitals and spaces |
| `CategoryFormatting` isn't found | The chart has no axes. Use `Data.LabelFormatting` |
| `YAxis` isn't found | A combined chart has `PrimaryYAxis` and `SecondaryYAxis` |
| A property has no effect | It is set after `Render()` |

## Related

```tiles
- [Classes and properties](/docs/dotnet/classes) Every property in one place.
- [Themes](/docs/themes/overview) What each theme looks like.
- [Tooltips](/docs/customization/tooltips) All placeholders.
- [Events, export and errors](/docs/dotnet/events-and-export) React to a click.
```
