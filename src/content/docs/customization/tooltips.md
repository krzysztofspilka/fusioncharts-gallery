---
title: Tooltips
line: Your own text when a reader points at a value
search: Custom chart tooltips with your own HTML
description: Write your own text for a chart's tooltips, add HTML, share one tooltip between series, and style the box.
---

Write your own tooltips for a chart, and style them to match your page. A tooltip is the small box that opens when the mouse is over a part of the chart, such as a column. One setting holds its text: `plotToolText`.

Every chart has tooltips without any setting. Most show the name and the value. A [radial bar](/docs/gauges/radial-bar) shows only the name, and other gauges show only the value. Write your own when readers need more, such as a unit or an exact date. Don't put facts that everyone needs into a tooltip, because people without a mouse may never see it.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`, unless the text names a series or an entry.

```js example title="World records in the jumps" try="Shared by all series = drawCrossLine: 0|1"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World records in the four jumps",
      numberSuffix: " m",
      decimals: 2,
      drawCrossLine: 0,
      plotToolText: "<b>$label</b><br>The $seriesName's record is $dataValue",
    },
    categories: [
      { category: [{ label: "High jump" }, { label: "Pole vault" }, { label: "Long jump" }, { label: "Triple jump" }] },
    ],
    dataset: [
      { seriesName: "Men", data: [{ value: 2.45 }, { value: 6.31 }, { value: 8.95 }, { value: 18.29 }] },
      { seriesName: "Women", data: [{ value: 2.1 }, { value: 5.06 }, { value: 7.52 }, { value: 15.74 }] },
    ],
  },
}
```

Point at a column to see the sentence. FusionCharts replaces the words that start with `$` for each column. Turn on "Shared by all series" to see both records in one box.

## Write your own text

1. **Set `plotToolText`** in `dataSource.chart`. It holds the text for all tooltips of the chart.
2. **Add placeholders where the data belongs.** They start with a `$`, such as `$label` and `$dataValue`.
3. **Add `<br>` where a new line should start,** and `<b>` around the most important words.

```js
chart: {
  plotToolText: "<b>$label</b><br>$dataValue above sea level",
}
```

Point at a column, and the tooltip shows its name in bold with the value below. If a word with a `$` appears in the tooltip, the chart type doesn't know that placeholder.

### Common placeholders

These placeholders work in nearly every chart:

| Placeholder | Fills in | For 6,961 meters |
| --- | --- | --- |
| `$label` | The name on the axis or the slice | `South America` |
| `$dataValue` | The value, formatted like the rest of the chart | `6,961 m` |
| `$value` | The value as it is in your data | `6961` |
| `$displayValue` | The `displayValue` of that entry | Empty without one |
| `$seriesName` | The name of the series, in charts with more than one | |
| `$xAxisName` `$yAxisName` | The names of the axes | `Height` |

Use `$dataValue` for readers, because it follows your [number settings](/docs/customization/numbers). Use `$value` when you need the raw number, for example in a web address.

Three rules apply to all placeholders:

- Capital letters make no difference.
- A placeholder that the chart type doesn't know stays in the text as you typed it.
- To write a word that is also a placeholder, put a backslash before it. In JavaScript that takes two: `"\\$value"`.

Many chart types have more placeholders. See [Placeholders by chart type](#placeholders-by-chart-type).

## Set it for one series or one point

Give one series or one point its own text when it needs an explanation, such as a record. The closest setting wins:

1. `toolText` on a point
2. `plotToolText` on its series
3. `plotToolText` in `chart`

```js
dataset: [
  {
    seriesName: "Men",
    plotToolText: "Men: $dataValue",
    data: [
      { value: 2.45, toolText: "The high jump record: $dataValue" },
      { value: 6.31 },
    ],
  },
]
```

In this code, the first point shows its own sentence, and the second one shows the text of the series. Placeholders work in all three places.

The text can also come from your data. When each row has a comment, add it while you build the list:

```js
const data = rows.map((row) => ({
  label: row.name,
  value: row.total,
  toolText: `<b>$label</b>: $dataValue<br>${row.comment}`,
}));
```

> [!TIP]
> When a label is short, such as "SAL", say the full name in the tooltip. Labels in `categories` take a `toolText` for this, and `$label` then fills in the long name.

## Add HTML

Tooltips take HTML, such as bold text and small tables. Inline styles work too, so you can set colors and spaces inside the box.

```js example title="A small table in the tooltip" height=360
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The deepest point of the Great Lakes",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
      plotToolText: "<b>$label</b><table><tr><td>Deepest point</td><td style='padding-left:12px'>$dataValue</td></tr><tr><td>Average depth</td><td style='padding-left:12px'>$displayValue</td></tr></table>",
      showValues: 0,
    },
    data: [
      { label: "Lake Superior", value: 406, displayValue: "147 m" },
      { label: "Lake Michigan", value: 282, displayValue: "85 m" },
      { label: "Lake Ontario", value: 244, displayValue: "86 m" },
      { label: "Lake Huron", value: 229, displayValue: "59 m" },
      { label: "Lake Erie", value: 64, displayValue: "19 m" },
    ],
  },
}
```

The table in this tooltip shows two numbers for each lake, and the chart draws only one of them as a bar. The entry holds the average depth in `displayValue`, because `$displayValue` can hold any text. `showValues: 0` keeps that text off the bars.

FusionCharts removes scripts from the HTML of a tooltip before it shows it. If any of the text comes from your users, read [Text and links from users](/docs/security/text-from-users) as well.

Don't put links or buttons in a tooltip. It closes when the mouse leaves the point, so nobody can click them. Open your own panel from a [click event](/docs/interactivity/events) instead.

## One tooltip for all series

In the Nova themes, a chart with several series shows all of them in one tooltip. The setting for it is `drawCrossLine`. The chart also marks the place under the mouse with a line or a band.

In a shared tooltip, `plotToolText` writes one line for each series. Keep it short, and leave out `$label`:

```js
chart: { plotToolText: "$seriesName: <b>$dataValue</b>" }
```

Set `drawCrossLine` to `0` to get a separate tooltip for each column or point. [Crosshair](/docs/customization/crosshair) covers the line and the band.

`plotColorInTooltip: 1` puts a small square in the color of the column before the text. A shared tooltip has the square without any setting.

## Style the tooltip

The theme styles the box of the tooltip. Change its settings to match the tooltips of your own app:

```js example title="A dark tooltip" height=360 try="Shadow = showToolTipShadow: 0|1" try="Corners = toolTipBorderRadius: 0|4|12"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peak on three continents",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
      toolTipBgColor: "#1E1B3A",
      toolTipColor: "#FFFFFF",
      toolTipBorderColor: "#1E1B3A",
      toolTipBorderRadius: 4,
      toolTipPadding: 10,
      showToolTipShadow: 0,
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
    ],
  },
}
```

This box is dark in light mode too. The border has the same color as the background, so you don't see it. `toolTipPadding` adds space around the text. To use the same look in all your charts, put these settings into [a theme](/docs/themes/create-your-own).

```settings column2d
showToolTip
toolTipBgColor
toolTipColor
toolTipBorderColor
toolTipBorderThickness
toolTipBorderRadius
toolTipPadding
showToolTipShadow
toolTipPosition
toolTipSepChar
plotColorInTooltip
```

`toolTipSepChar` is the sign between the name and the value in the standard text. The default is a comma. It has no effect on your own `plotToolText`.

`toolTipPosition` takes three values:

| Value | Where the box opens |
| --- | --- |
| `auto` | Under the mouse, as long as it fits there. This is the default |
| `top` | Above the mouse |
| `bottom` | Under the mouse |

## Tooltips on other parts

Other parts of a chart have tooltips with settings of their own. Most of them take the same HTML and placeholders.

| Part | Setting |
| --- | --- |
| [Trend lines](/docs/customization/trend-lines) | `trendLineToolText` on the chart, or `toolText` on one line |
| Links in a [Sankey](/docs/charts/sankey) or [chord diagram](/docs/charts/chord) | `linkToolText` on the chart |
| Connectors between [nodes you can drag](/docs/charts/draggable) | `connectorToolText` on the chart |
| Milestones in a [Gantt chart](/docs/charts/gantt) | `toolText` on the milestone |
| Dials and pointers of a [gauge](/docs/gauges/angular) | `toolText` on the dial or the pointer |
| [Markers](/docs/fusionmaps/markers) on a map | `toolText` on the marker |

A label that was cut to fit also opens a small tooltip with its full text. This needs no setting.

## Turn it off

Set `showToolTip` to `0`. Do this on a small chart, or on one that writes every value on the columns already.

Some people can't use a mouse and never see a tooltip. Put anything they need on the chart or in the text beside it.

## Placeholders by chart type

Some chart types calculate numbers that others don't have. A pie chart knows the total, so its tooltip can show the share of a slice:

```js example title="A share in the tooltip" height=360
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Jupiter holds most of the planets' mass",
      numberSuffix: " × 10²⁴ kg",
      formatNumberScale: 0,
      showLegend: 0,
      showValues: 0,
      plotToolText: "$label has <b>$percentValue</b> of it<br>$dataValue out of $sum",
      paletteColors: "#F0722A,#C99A1E,#3E92F0,#12C0DE,#8A6EFF",
    },
    data: [
      { label: "Jupiter", value: 1898.1 },
      { label: "Saturn", value: 568.3 },
      { label: "Neptune", value: 102.4 },
      { label: "Uranus", value: 86.8 },
      { label: "Rocky planets", value: 11.8 },
    ],
  },
}
```

A column chart doesn't know `$percentValue` and `$sum`. The pie chart calculates both, so they stay correct when the data changes.

These placeholders work in addition to the [common ones](#common-placeholders). Where two names stand together, the one with `Data` in it is formatted, and the other one is the plain number.

| Chart | Placeholders | Fills in |
| --- | --- | --- |
| Pie and doughnut | `$percentValue` | The share of the whole |
| | `$sum` `$unformattedSum` | The total |
| Stacked | `$percentValue` | The share of its own stack |
| | `$sum` `$unformattedSum` | The total of the stack |
| Marimekko | `$xAxisPercentValue` | The share its column has of the width |
| Funnel | `$percentValue` `$percentOfPrevValue` | The share of the first stage, and of the stage before |
| Pyramid | `$percentValue` `$sum` | The share of the whole, and the total |
| Pareto and waterfall | `$cumulativeDataValue` `$cumulativeValue` | The sum up to this column |
| Scatter and bubble | `$xDataValue` `$xValue` | The place on the x-axis |
| | `$yDataValue` `$yValue` | The place on the y-axis |
| Bubble | `$zDataValue` `$zValue` | The size of the bubble |
| | `$name` | The `name` of the bubble |
| Candlestick | `$openDataValue` `$closeDataValue` | The first and the last price |
| | `$highDataValue` `$lowDataValue` | The highest and the lowest price |
| | `$volumeDataValue` | How much was traded |
| Heat map | `$rowLabel` `$columnLabel` | The names of the row and the column |
| | `$colorRangeLabel` | The name of the color's range |
| | `$tlLabel` `$trLabel` `$blLabel` `$brLabel` | The texts in the four corners |
| Error bars | `$errorDataValue` `$errorPercentValue` | The size of the error |
| Error scatter | `$horizontalErrorDataValue` `$verticalErrorDataValue` | The error in each direction |
| Box and whisker | `$minDataValue` `$maxDataValue` | The two ends |
| | `$Q1` `$median` `$Q3` | The box and its middle line |
| | `$mean` `$SD` | The average, and the standard deviation |
| Treemap | `$svalue` | The number behind the color |
| Gantt | `$start` `$end` `$percentComplete` | The dates, and how far the task is |
| Trend lines | `$startDataValue` `$endDataValue` `$axisName` | Where the line starts and ends |
| Maps | `$sName` `$lName` | The short and the long name of the region |

The page of each chart type in [Charts](/docs/charts/column-and-bar) shows its placeholders in use.

## Common problems

| What you see | What to do |
| --- | --- |
| `$percentValue` or another word in the text | This chart type doesn't know it. See [Placeholders by chart type](#placeholders-by-chart-type) |
| "6.96K m" where you want "6,961 m" | Set `formatNumberScale` to `0`. See [number formats](/docs/customization/numbers) |
| Your text appears once for every series | The tooltip is shared. Set `drawCrossLine` to `0`, or shorten the text |
| The tooltip lost its style | Your page has a strict security policy. See [Content security policy](/docs/security/content-security-policy) |
| The box covers the column on a phone | Shorten the text, or set `toolTipPosition: "top"` |

## Related

```tiles
- [Number formats](/docs/customization/numbers) How `$dataValue` gets its prefix, decimals and commas.
- [Values](/docs/customization/values) Show the numbers on the chart itself.
- [Crosshair](/docs/customization/crosshair) The line behind the shared tooltip.
- [Events](/docs/interactivity/events) Run code when the mouse enters or leaves a point.
```
