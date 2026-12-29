---
title: Columns, lines and markers
line: Style the marks that carry the data
search: Style the columns, lines and markers
description: Set the width of columns, make lines thick or dashed, show markers on points, and style areas and slices.
---

Change the shapes that a chart draws for your data. Each shape has its own section:

- [Columns and bars](#columns-and-bars)
- [Lines](#lines)
- [Markers on the points](#markers-on-the-points)
- [Areas](#areas)
- [Slices](#slices)

The themes choose sizes that work for most charts. Change them when a chart has only a few values or many of them, or when you want to highlight one shape. For the colors of the shapes, see [Colors](/docs/customization/colors).

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`, unless the text names a series or an entry.

## Columns and bars

A chart divides its width between the columns, so more data means thinner columns. `plotSpacePercent` sets how much of that width stays empty. A small number makes wide columns:

```js example title="Wind and solar power in the UK" height=400 try="Space = plotSpacePercent: 10|40|70" try="Border = showPlotBorder: 0|1"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wind and solar power in the UK",
      numberSuffix: " TWh",
      plotSpacePercent: 40,
      showPlotBorder: 0,
      plotBorderColor: "#8A6EFF",
      plotBorderThickness: 2,
    },
    categories: [
      { category: [{ label: "2016" }, { label: "2019" }, { label: "2022" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Wind", data: [{ value: 37.2 }, { value: 63.8 }, { value: 80.2 }, { value: 86.5 }] },
      { seriesName: "Solar", data: [{ value: 10.4 }, { value: 12.4 }, { value: 14 }, { value: 20.1 }] },
    ],
  },
}
```

At `10`, the groups nearly touch, and it is hard to see which column belongs to which year. At `70`, the columns are thin. Use a value between 30 and 50 to keep each group together.

With two or three columns, a wide chart draws large blocks. `maxColWidth` limits the width in pixels. More settings for columns:

| To | Set |
| --- | --- |
| Keep columns narrow when there are few of them | `maxColWidth: 40` |
| Leave a gap between the columns of one group | `plotPaddingPercent: 10` |
| Draw a border | `showPlotBorder: 1`, with `plotBorderColor` and `plotBorderThickness` |
| Make a dashed border | `plotBorderDashed: 1` |
| Add a shadow | `showShadow: 1` |
| Draw the columns as shiny round bars | `useRoundEdges: 1` |

With `plotBorderColor: "inherit"`, each border takes the color of its column. This code combines it with a pale fill:

```js
chart: { showPlotBorder: 1, plotBorderColor: "inherit", plotBorderThickness: 2, plotFillAlpha: "40" }
```

`dashed: 1` on one entry of the data gives only that column a dashed border, for example to mark a forecast. It needs `showPlotBorder: 1` in `chart`.

### Change a column under the mouse

A column gets a little lighter when the mouse is over it, so readers know which column the tooltip describes. These settings change the effect:

| Setting | What it does |
| --- | --- |
| `plotFillHoverColor` | The color under the mouse |
| `plotBorderHoverColor` | The color of the border under the mouse, with `plotBorderHoverThickness` |
| `hoverColor` | The same for one entry in the data |
| `plotHoverEffect: 0` | No change at all |

## Lines

Set two things on a line: its thickness, and whether it is solid or dashed. Readers see a dashed line as less certain, so use it for the series in the background:

```js example title="Nights in Finland" height=420 try="Thickness = lineThickness: 1|3|6" try="Markers = anchorAlpha: 0|100"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nights spent in Finland, 2025",
      subCaption: "Hotels and other places to stay, in thousands",
      formatNumberScale: 0,
      lineThickness: 3,
      anchorAlpha: 100,
      anchorRadius: 5,
    },
    categories: [
      { category: [{ label: "Feb" }, { label: "Apr" }, { label: "Jun" }, { label: "Aug" }, { label: "Oct" }, { label: "Dec" }] },
    ],
    dataset: [
      { seriesName: "Finnish residents", data: [{ value: 1124 }, { value: 1152 }, { value: 1743 }, { value: 1593 }, { value: 1312 }, { value: 951 }] },
      { seriesName: "Visitors from abroad", dashed: 1, data: [{ value: 710 }, { value: 317 }, { value: 590 }, { value: 763 }, { value: 396 }, { value: 989 }] },
    ],
  },
}
```

The two series differ in more than their color, so readers can tell them apart in print. Use a thickness of 2 or 3 pixels on most charts. Use up to 5 for a single line on a large screen, and 1 when many lines cross.

You can set dashes in three places:

- `lineDashed: 1` in `chart` makes every line dashed.
- `dashed: 1` on a series makes that line dashed.
- `dashed: 1` on a point changes the part of the line after that point. `color` works there too.

```js
{ seriesName: "Visitors", lineThickness: 5, dashed: 1, lineDashLen: 6, lineDashGap: 4, data: [/* … */] }
```

For steps or smooth curves, use another chart type. See [Spline and step charts](/docs/charts/spline-and-step).

## Markers on the points

A marker is the small shape on each point of a line. It shows where the real values are. Show markers on a line with up to about ten points. With fifty points, they hide the line.

The names of the settings use the word anchor for a marker. In the Nova themes, markers appear only near the mouse. Set `anchorAlpha` to `100` to show them all the time.

| Setting | What it does |
| --- | --- |
| `anchorRadius` | The size, in pixels |
| `anchorSides` | The shape: `3` is a triangle and `4` a diamond. Without it, markers are round |
| `anchorBgColor` and `anchorBorderColor` | The fill and the edge |
| `anchorBorderThickness` | The width of the edge |
| `drawAnchors: 0` | Removes the markers, also under the mouse |

Each of these settings works in `chart`, on one series or on one point. Give each series its own shape to help readers who can't tell the colors apart. To mark one point, style its entry:

```js
data: [
  { value: 21 },
  { value: 48, anchorAlpha: 100, anchorRadius: 8, anchorBgColor: "#F0722A" },
]
```

The points of a scatter chart are markers too, so the same settings style them.

### Use a picture as a marker

`anchorImageUrl` on an entry puts a picture on that point, such as a flag. Set `anchorAlpha` to `100` as well, because the picture is hidden without it:

```js
data: [
  { value: 21 },
  { value: 48, anchorImageUrl: "/images/star.svg", anchorImageScale: 150, anchorAlpha: 100 },
]
```

`anchorImageScale` is a percentage, so `150` makes the picture half as large again. A picture is sharpest at its own size, so save it at the size you need.

## Areas

An area is filled with the color of its series. Use a pale fill with a strong line on top. The grid lines then show through, so the chart is easier to read:

```js example title="People aged 100 and over in Japan" height=380 try="Line = showPlotBorder: 0|1" try="Around all sides = drawFullAreaBorder: 0|1"
{
  type: "area2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Japan has more than 100,000 centenarians",
      paletteColors: "#8A6EFF",
      plotFillAlpha: "30",
      showPlotBorder: 1,
      plotBorderThickness: 3,
      plotBorderAlpha: 100,
      drawFullAreaBorder: 0,
    },
    data: [
      { label: "2016", value: 65692 },
      { label: "2018", value: 69785 },
      { label: "2020", value: 80450 },
      { label: "2022", value: 90526 },
      { label: "2024", value: 95119 },
      { label: "2026", value: 107677 },
    ],
  },
}
```

Four settings make this look:

- `plotFillAlpha` sets how solid the fill is.
- `showPlotBorder: 1` draws the line.
- `drawFullAreaBorder: 0` keeps the line off the sides and the bottom.
- `plotBorderAlpha: 100` keeps the line solid. Without it, the line gets as pale as the fill.

When several areas cover each other, a pale fill also keeps the ones behind visible.

## Slices

A pie or doughnut chart uses the largest size that leaves room for its labels. These settings change its shape:

```js example title="The salt in the sea" height=420 try="Hole = doughnutRadius: 40|80|110" try="Start at = startingAngle: 0|90|180"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The salt in a kilogram of seawater",
      numberSuffix: " g",
      showPercentValues: 0,
      doughnutRadius: 80,
      startingAngle: 0,
      showLegend: 0,
      paletteColors: "#3E92F0,#F0722A,#C99A1E,#1FBD87,#8A6EFF",
    },
    data: [
      { label: "Chloride", value: 19.4 },
      { label: "Sodium", value: 10.8 },
      { label: "Sulfate", value: 2.7 },
      { label: "Magnesium", value: 1.3 },
      { label: "Others", value: 0.8 },
    ],
  },
}
```

- `pieRadius` sets the size of the whole pie, in pixels. Without it, the chart picks the largest that fits.
- `isSliced: 1` on an entry pulls that slice out, and `slicingDistance` sets how far.
- `startingAngle` is where the first slice begins. `0` points to the right, and higher numbers go counterclockwise.

Use "Start at" to move the thin slices to a side with more room for their labels. If the labels are still too close, combine the smallest slices as "Others", as this chart does.

## Common problems

| What you see | What to do |
| --- | --- |
| Two columns fill the whole chart | Set `maxColWidth`, for example to `40` |
| `dashed` on a column has no effect | Set `showPlotBorder` to `1`, so there is a border to dash |
| Markers don't show | Set `anchorAlpha` to `100` |
| A picture on a point is missing | Add `anchorAlpha: 100` to the same entry |
| Nothing is drawn after you set `plotFillHoverAlpha` | Write the number as text: `"60"` |
| The pie is small | Its labels take the space. Shorten them, or set `showLabels` to `0` and use the legend |

## All settings on this page

```settings mscolumn2d
plotSpacePercent
plotPaddingPercent
maxColWidth
showPlotBorder
plotBorderColor
plotBorderThickness
plotBorderAlpha
plotBorderDashed
showShadow
plotHoverEffect
plotFillHoverColor
```

```settings line
lineThickness
lineAlpha
lineDashed
lineDashLen
lineDashGap
drawAnchors
anchorAlpha
anchorRadius
anchorSides
anchorBgColor
anchorBorderColor
anchorBorderThickness
```

## Related

```tiles
- [Colors](/docs/customization/colors) Palettes, color by value and patterns.
- [Values](/docs/customization/values) Write the numbers next to the shapes.
- [Column and bar charts](/docs/charts/column-and-bar) How to build one, from the data to the finished chart.
```
