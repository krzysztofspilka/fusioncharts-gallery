---
title: Titles
line: Say what a chart shows
search: Add and style the title of a JavaScript chart
description: Add a title and a subtitle to a chart, place and style them, break a long title, and change it from code.
---

Give a chart a title and a subtitle, and choose their place and style. `caption` is the title. `subCaption` is a smaller line under it, for details such as the unit or the source.

Use a title on every chart that people may see without the page around it, such as a chart in a report. If your page already has a heading over the chart, read [When to leave the title out](#when-to-leave-the-title-out) first.

Before you start, you need a chart on your page. The [quick start](/docs/getting-started/quick-start) makes one. All settings here go into `chart`, inside `dataSource`. They work the same way in charts and gauges, and also in maps.

```js example title="How deep the oceans are" height=420 try="Position = captionAlignment: left|center|right" try="On top = captionOnTop: 0|1"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How deep the oceans are",
      subCaption: "Average depth in meters",
      captionAlignment: "left",
      captionOnTop: 1,
      formatNumberScale: 0,
      showValues: 1,
      yAxisMaxValue: 5000,
      paletteColors: "#3E92F0,#1FBD87,#F0722A,#8A6EFF,#12C0DE",
    },
    data: [
      { label: "Pacific", value: 3970 },
      { label: "Atlantic", value: 3646 },
      { label: "Indian", value: 3741 },
      { label: "Southern", value: 3270 },
      { label: "Arctic", value: 1205 },
    ],
  },
}
```

The first row of buttons moves both lines to one side or the middle. The second row puts them under the chart.

## Add a title

1. **Write the title.** Set `caption` in `dataSource.chart`.
2. **Add a second line if it helps.** `subCaption` holds the unit or the period, or where the data comes from.
3. **Name the axes** with `xAxisName` and `yAxisName`, unless the title already says what they measure. [Axes](/docs/customization/axes) covers both settings.

Here are the two lines in a whole program for your framework:

```js program title="A chart with a title and a subtitle"
{
  type: "column2d",
  dataSource: {
    chart: {
      caption: "How deep the oceans are",
      subCaption: "Average depth in meters",
      theme: "nova-light",
    },
    data: [
      { label: "Pacific", value: 3970 },
      { label: "Atlantic", value: 3646 },
      { label: "Arctic", value: 1205 },
    ],
  },
}
```

Both lines now appear above the columns, in the middle. If you see no title, check that `caption` is inside `chart`. A chart without a title uses the free space for the columns.

## The texts around a chart

A chart writes several texts, and each has settings of its own. The picture names them and links to the page for each one.

```js parts title="The texts around a chart" height=420
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How deep the oceans are",
      subCaption: "Average depth in meters",
      xAxisName: "Ocean",
      yAxisName: "Depth",
      formatNumberScale: 0,
      numberSuffix: " m",
      showValues: 1,
      yAxisMaxValue: 5000,
      paletteColors: "#3E92F0,#1FBD87,#F0722A,#8A6EFF,#12C0DE",
    },
    data: [
      { label: "Pacific", value: 3970 },
      { label: "Indian", value: 3741 },
      { label: "Atlantic", value: 3646 },
      { label: "Southern", value: 3270 },
      { label: "Arctic", value: 1205 },
    ],
  },
}
---
- 556,37 **Title** The caption setting. It says what the chart is about.
- 526,62 **Subtitle** The subCaption setting, for the unit, the period or the source.
- 34,160 [Y-axis name](/docs/customization/axes) What the values measure.
- 208,114 [Value](/docs/customization/values) The exact number, over its column.
- 706,346 [Label](/docs/customization/labels) The name of a column.
- 456,373 [X-axis name](/docs/customization/axes) What the labels have in common.
```

## Move the title

Two settings decide where the title goes:

- `captionAlignment` picks the side. It takes `left`, `center` or `right`, and the subtitle follows the title.
- `captionOnTop: 0` moves both lines under the chart. Use it on a page where every picture has its text below.

On a chart with axes, the title lines up with the plotting area, not with the whole chart. So a centered title sits over the columns. When the labels on the left are wide, that title is to the right of the chart's own middle.

```js example title="Center over the whole chart" height=340 try="Line up with the plotting area = alignCaptionWithCanvas: 0|1"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Sleep per day",
      alignCaptionWithCanvas: 0,
      numberSuffix: " h",
      paletteColors: "#1FBD87,#8A6EFF,#F0722A,#3E92F0",
    },
    data: [
      { label: "Little brown bat", value: 19.9 },
      { label: "Giant armadillo", value: 18.1 },
      { label: "Human", value: 8 },
      { label: "African elephant", value: 3.3 },
    ],
  },
}
```

In this example, `alignCaptionWithCanvas: 0` centers the title over the whole chart. Press "On" to move the title over the columns.

`alignCaptionWithCanvas` also decides where a title on the left starts:

- With `1`, the title starts where the columns start.
- With `0`, it starts at the edge of the chart, above the labels.

`captionHorizontalPadding` moves a title in from the left or the right edge, in pixels. It has no effect on a centered title.

## Style the title

Each line has its own font settings. Those for the title start with `captionFont`, and those for the subtitle with `subCaptionFont`.

```js example title="Tallest buildings" height=360 try="Size = captionFontSize: 16|22|30" try="Bold = captionFontBold: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The world's tallest buildings",
      subCaption: "Height in meters",
      captionFont: "Georgia, serif",
      captionFontSize: 22,
      captionFontColor: "#8A6EFF",
      captionFontBold: 0,
      subCaptionFontSize: 13,
      captionPadding: 20,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Burj Khalifa", value: 828 },
      { label: "Merdeka 118", value: 679 },
      { label: "Shanghai Tower", value: 632 },
      { label: "Clock Tower", value: 601 },
    ],
  },
}
```

In this example, the title has its own font settings, and the subtitle has only a smaller size. `captionPadding` sets the space between the titles and the chart. Raise it when you make the title larger.

To style the titles of all your charts, put these settings into [a theme of your own](/docs/themes/create-your-own) once.

### Sizes that follow the page

A plain number is a size in pixels. You can also give a size with a unit, as text:

| Size | Counts from |
| --- | --- |
| `22` | Nothing. It is always 22 pixels |
| `"1.5rem"` | The font size of your page |
| `"1.5em"` or `"150%"` | The chart's own `baseFontSize` |
| `"3vw"` | The width of the browser window |

Use `rem` if your page respects the reader's font size. When a reader sets a larger font in the browser, a title in `rem` grows with the rest of the page.

## Break a line, or style a word

A long title wraps by itself at the edge of the chart. To choose the place, put `<br>` in the text. `caption` and `subCaption` take these HTML tags:

```js example title="HTML in a title" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Asia has the <i>highest</i> peak,<br>and Europe is far behind",
      subCaption: "Height above sea level, in <b>meters</b>",
      formatNumberScale: 0,
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
    ],
  },
}
```

| Tag | What it does |
| --- | --- |
| `<br>` | Starts a new line |
| `<b>` or `<strong>` | Bold |
| `<i>` or `<em>` | Italics |
| `<u>` | A line under the word |
| `<s>` or `<del>` | A line through the word |
| `<sub>` and `<sup>` | Small letters below or above, as in CO₂ and m² |
| `<a href="…">` | A link |

The same tags work in other texts of a chart, such as labels. A tag that isn't in the table appears as plain text, with its brackets. Colors inside a `<span>` have no effect, so color the whole line with `captionFontColor`.

## Write a title that helps

Choose between two kinds of titles:

- **A title that names the data**, such as "How deep the oceans are". Use it on a dashboard. The numbers change there, and the title must stay true.
- **A title that says what the data shows**, such as "December has the most shooting stars". Use it in an article, where one chart makes one point.

Keep the title to one line where you can, and move details to the subtitle. Leave out words such as "chart" or "graph".

## Change the title from code

Change the title when the reader picks another year or country. `setChartAttribute` does it without drawing a new chart.

```js example title="Change the title with a button" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Orbital launches a year",
      subCaption: "All countries together",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "2022", value: 186 },
      { label: "2023", value: 223 },
      { label: "2024", value: 262 },
      { label: "2025", value: 329 },
    ],
  },
  actions: {
    "Say what it shows": (chart) => chart.setChartAttribute({ caption: "Launches to orbit rose 77% in three years", subCaption: "From 186 in 2022 to 329 in 2025" }),
    "Name the data": (chart) => chart.setChartAttribute({ caption: "Orbital launches a year", subCaption: "All countries together" }),
  },
}
```

Each button passes an object with both lines, so they change at the same moment. To remove a line, set it to an empty text: `chart.setChartAttribute("subCaption", "")`.

## When to leave the title out

Leave out `caption` when a heading over the chart says the same words. If you use the [accessibility extension](/docs/accessibility/overview), do one thing more. For a chart without a `caption`, a screen reader says "Title of the chart is undefined". [Fill in the names](/docs/accessibility/screen-readers#fill-in-the-names) shows what to write instead.

Keep the title inside the chart when people will save the chart as a picture. The saved file holds only what the chart draws, so it has no heading from your page.

## Common problems

| What you see | What to do |
| --- | --- |
| The title isn't in the middle of the card | Set `alignCaptionWithCanvas` to `0` |
| `<h2>` or another tag shows as text | Use a tag from [Break a line, or style a word](#break-a-line-or-style-a-word) |
| A long title takes three lines on a phone | Shorten it, and move details to `subCaption` |
| `captionHorizontalPadding` changes nothing | It needs `captionAlignment` set to `left` or `right` |
| No title at all | Check that `caption` is inside `chart`, and not beside it in `dataSource` |
| A screen reader says "undefined" | [Fill in the names](/docs/accessibility/screen-readers#fill-in-the-names) |

## All title settings

```settings column2d
caption
subCaption
captionAlignment
captionOnTop
alignCaptionWithCanvas
captionHorizontalPadding
captionPadding
captionFont
captionFontSize
captionFontColor
captionFontBold
subCaptionFont
subCaptionFontSize
subCaptionFontColor
subCaptionFontBold
```

## Related

```tiles
- [Axes](/docs/customization/axes) Name the axes, and set where they start.
- [Fonts](/docs/customization/fonts) Change the font of the whole chart at once.
- [Spacing](/docs/customization/spacing) Control the room around and inside a chart.
- [Special characters](/docs/data/special-characters) Write signs and accents in any text.
```
