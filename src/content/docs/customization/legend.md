---
title: Legend
line: Move or hide the names of the series
search: Move, style or hide the legend of a chart
description: Move, style or hide a chart's legend, leave a series out of it, and choose what a click on a name does.
---

Change the legend of a chart: move it, style it, or change what a click on a name does. The legend is the row of names that says which color belongs to which series.

A chart with several named series has a legend without any setting. Readers can use it too: a click on a name hides that series. Hide the legend when the names are already on the chart. [When you need one](#when-you-need-one) helps you decide.

You need a chart with several series first. [Column and bar charts](/docs/charts/column-and-bar) shows one. The settings here go into `chart`, inside `dataSource`, unless the text names a series.

```js example title="What the human body is made of" height=440 try="Legend = showLegend: 0|1" try="Position = legendPosition: bottom|top|right|left" try="Reverse = reverseLegend: 0|1"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the human body is made of",
      numberSuffix: "%",
      yAxisMaxValue: 100,
      showLegend: 1,
      legendPosition: "bottom",
    },
    categories: [
      { category: [{ label: "By weight" }, { label: "By number of atoms" }] },
    ],
    dataset: [
      { seriesName: "Oxygen", data: [{ value: 65 }, { value: 26.4 }] },
      { seriesName: "Carbon", data: [{ value: 18.5 }, { value: 10 }] },
      { seriesName: "Hydrogen", data: [{ value: 9.5 }, { value: 61.3 }] },
      { seriesName: "Nitrogen", data: [{ value: 3.2 }, { value: 1.5 }] },
      { seriesName: "Everything else", data: [{ value: 3.8 }, { value: 0.7 }] },
    ],
  },
}
```

The names come from `seriesName` in each series. On pie and doughnut charts they come from the `label` of each slice. Turn on "Reverse" with the legend on the right. The names are then in the same order as the layers of the columns.

## When you need one

With a legend, the reader looks back and forth between the names and the chart. That works for three to six series. In other cases, choose something else:

| Your chart | What to do |
| --- | --- |
| One series | Leave it out, because the title says it all. Types such as `column2d` have no legend |
| Two or three lines | Try no legend, and write the name at the end of each line. See [Values](/docs/customization/values) |
| Three to six series | Keep the legend, under the chart or at its side |
| More than eight | Show fewer series, or draw [several small charts](/docs/advanced/many-charts) |
| A pie with labels beside the slices | `showLegend: 0`, as the names are there already |

`showLegend: 0` hides the legend, and the chart uses the free space.

## Put it somewhere else

`legendPosition` moves the legend to another side. Choose the side by what the reader needs:

| Value | Good for |
| --- | --- |
| `bottom` | Most charts, and every phone. This is the default |
| `top` | Readers who need the names before the data |
| `left` or `right` | Many names. They stand under each other, but the chart gets narrower |

Add a second word to push the legend to one end of a side. The first word is always the side. `top-left` puts it above the chart, at the left. `right-top` puts it beside the chart, at the top.

To place the legend at any point, set the position to `absolute`. Then give the distance from the left and from the top, in pixels:

```js
chart: {
  legendPosition: "absolute",
  legendXPosition: 80,
  legendYPosition: 60,
}
```

The chart keeps no space free for an `absolute` legend, so it can cover the data. Choose a corner without data, and check it at every width of your page. `legendAllowDrag: 1` lets readers move the legend.

## Leave a series out, or start with it hidden

Two settings on a series change how it appears in the legend. Use the first for a helper line, such as an average. Use the second when a chart has many series and readers should start with the main ones.

| On the series | What the reader sees |
| --- | --- |
| `includeInLegend: 0` | The series is drawn, but has no name in the legend |
| `initiallyHidden: 1` | The name is there with a gray icon, and a click shows the series |

```js example title="Start with one series hidden" height=380 try="UK hidden at first = dataSource.dataset.2.initiallyHidden: 0|1" try="UK in the legend = dataSource.dataset.2.includeInLegend: 0|1"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar power's share of electricity",
      numberSuffix: "%",
      drawCrossLine: 0,
    },
    categories: [
      { category: [{ label: "2016" }, { label: "2018" }, { label: "2020" }, { label: "2022" }, { label: "2024" }] },
    ],
    dataset: [
      { seriesName: "Hungary", data: [{ value: 0.753 }, { value: 1.97 }, { value: 7.04 }, { value: 13.2 }, { value: 24.2 }] },
      { seriesName: "Spain", data: [{ value: 5.04 }, { value: 4.69 }, { value: 7.97 }, { value: 12.4 }, { value: 20.8 }] },
      {
        seriesName: "United Kingdom",
        initiallyHidden: 1,
        includeInLegend: 1,
        data: [{ value: 3.07 }, { value: 3.8 }, { value: 4.04 }, { value: 4.11 }, { value: 5.2 }],
      },
    ],
  },
}
```

The third line isn't drawn yet, and its icon in the legend is gray. A click on the name draws it. Don't use both settings on one series: a hidden series without a name in the legend can't be switched on.

## Choose what a click does

A click on a name hides that series, and a second click brings it back. On a pie chart, a click pulls the slice out. `interactiveLegend: 0` turns clicks off, for example when a total must always include every series.

The axis keeps its range when a series is hidden, so the heights stay comparable. When the hidden series was much larger than the rest, the others look flat. `transposeAxis: 1` fits the axis to the series that remain.

`plotHighlightEffect: "fadeout"` fades the other series while the mouse is over a name. Use it on a chart with many series.

```js example title="Solar power by country" height=440 try="Clicks = interactiveLegend: 0|1" try="Fade the others = plotHighlightEffect: fadeout|none"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Electricity made by solar panels",
      numberSuffix: " TWh",
      plotHighlightEffect: "fadeout",
      drawCrossLine: 0,
      legendCaption: "Point at a name",
    },
    categories: [
      { category: [{ label: "2016" }, { label: "2018" }, { label: "2020" }, { label: "2022" }, { label: "2024" }] },
    ],
    dataset: [
      { seriesName: "Japan", data: [{ value: 43.3 }, { value: 61.2 }, { value: 75.7 }, { value: 91.1 }, { value: 96.8 }] },
      { seriesName: "Germany", data: [{ value: 37.6 }, { value: 44.3 }, { value: 49.5 }, { value: 60.3 }, { value: 74.1 }] },
      { seriesName: "Brazil", data: [{ value: 0.1 }, { value: 3.5 }, { value: 10.7 }, { value: 30.1 }, { value: 70.7 }] },
      { seriesName: "Spain", data: [{ value: 13.6 }, { value: 12.7 }, { value: 20.7 }, { value: 35.7 }, { value: 58.3 }] },
      { seriesName: "Italy", data: [{ value: 22.1 }, { value: 22.7 }, { value: 24.9 }, { value: 28.1 }, { value: 36 }] },
    ],
  },
}
```

Point at "Brazil", and the other four lines fade. To choose how they fade, add a color and an opacity after a `|` sign:

```js
chart: { plotHighlightEffect: "fadeout|color=#7f7f7f, alpha=60" }
```

To run your own code on a click, listen for the `legendItemClicked` [event](/docs/interactivity/events). It passes these values:

- the name of the series
- its index
- whether it is visible after the click

## Style the legend

The theme styles the legend like the rest of the chart. This example adds a title and a box, and it makes the icons round:

```js example title="A legend with a title and a box" height=420 try="Icon size = legendIconScale: 1|1.5|2" try="Names = legendItemFontSize: 12|14|18"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World records in the four jumps",
      numberSuffix: " m",
      legendCaption: "Record held by",
      legendItemFontSize: 14,
      legendIconScale: 1,
      drawCustomLegendIcon: 1,
      legendIconSides: 0,
      legendBgColor: "#8A6EFF",
      legendBgAlpha: 10,
      legendBorderColor: "#8A6EFF",
      legendBorderAlpha: 100,
      legendBorderThickness: 1,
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

The Nova themes hide the box of the legend. To show it, set the color and the matching `Alpha` setting together. With `legendBgAlpha: 10`, the background is pale and works in light and dark mode.

| Part | Settings |
| --- | --- |
| A title | `legendCaption`, with `legendCaptionFontSize` and `legendCaptionFontColor` |
| The place of the title | `legendCaptionAlignment`: `left`, `center` or `right` |
| The names | `legendItemFontSize`, `legendItemFontColor`, `legendItemFontBold` |
| A name under the mouse | `legendItemHoverFontColor` |
| A name that is switched off | `legendItemHiddenColor` |
| Size of the icons | `legendIconScale`: `2` is twice as large |
| Round icons | `drawCustomLegendIcon: 1` and `legendIconSides: 0` |
| Icons with corners | The same, with `legendIconSides` set to `3` or more |
| A background | `legendBgColor` with `legendBgAlpha: 100` |
| A border | `legendBorderColor` and `legendBorderThickness`, with `legendBorderAlpha: 100` |

## Long legends

When there are many names, the chart puts them in several rows. When the rows take too much height, the legend gets a scroll bar, and readers see only the first names. Two settings change the layout:

- `legendNumColumns` puts the names in that many columns, so they line up.
- `legendWidth` limits the width in pixels, so rows break earlier.

A legend with a scroll bar means that the chart has too many series. Combine the small ones as "Other", or let readers choose which ones to draw.

## Charts without this legend

Chart types for a single series, such as `column2d` and `line`, have no legend. To explain the colors of single columns, make each color a series of its own.

Heat maps and maps show a scale of colors instead of names. [Heat maps](/docs/charts/heat-map) explains its settings, which also start with `legend`.

## Common problems

| What you see | What to do |
| --- | --- |
| No legend in a chart with several series | Each series needs a `seriesName` |
| No legend in a column chart with many colors | It has one series. Give each color a series of its own |
| The legend covers the data | You used `absolute`. Choose a side instead |
| A background or a border that doesn't show | Set its `Alpha` setting to `100` as well |
| Your own icon shape is ignored | Set `drawCustomLegendIcon` to `1` |

## All legend settings

```settings mscolumn2d
showLegend
legendPosition
legendXPosition
legendYPosition
legendNumColumns
legendWidth
legendPadding
legendCaption
legendCaptionAlignment
legendItemFontSize
legendItemFontColor
legendItemHoverFontColor
legendItemHiddenColor
drawCustomLegendIcon
legendIconSides
legendIconScale
legendBgColor
legendBgAlpha
legendBorderColor
legendBorderAlpha
legendAllowDrag
reverseLegend
interactiveLegend
transposeAxis
plotHighlightEffect
```

## Related

```tiles
- [Tooltips](/docs/customization/tooltips) Show the exact numbers under the mouse.
- [Colors](/docs/customization/colors) Choose the color of each series.
- [Spacing](/docs/customization/spacing) Give the legend more or less room.
- [Events](/docs/interactivity/events) Run your own code when a name is clicked.
```
