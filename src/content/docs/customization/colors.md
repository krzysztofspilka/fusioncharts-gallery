---
title: Colors
line: Give your charts the colors of your brand
search: Set chart colors and your own palette
description: Set a chart's palette, color one column or color by value, and keep a chart clear for color-blind readers.
---

Set the colors of a chart: the whole palette, one column, or each column by its value.

A theme already has colors that go together, so many charts need no color settings. Change the colors for one of these reasons:

- to match your brand
- to highlight one value
- to give each color a meaning

Don't let color be the only sign of a difference, because some readers can't see it. [Make it work for color-blind readers](#make-it-work-for-color-blind-readers) shows what to add.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`, unless the text names a series or an entry.

## Set your own palette

`paletteColors` sets the colors of a chart, in order, with commas between them:

```js example title="Solar eclipses" height=420
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar eclipses in each half-century",
      paletteColors: "#8A6EFF,#F0722A,#1FBD87",
    },
    categories: [
      { category: [{ label: "1851-1900" }, { label: "1901-1950" }, { label: "1951-2000" }, { label: "2001-2050" }] },
    ],
    dataset: [
      { seriesName: "Total", data: [{ value: 32 }, { value: 36 }, { value: 35 }, { value: 32 }] },
      { seriesName: "Annular", data: [{ value: 40 }, { value: 37 }, { value: 36 }, { value: 37 }] },
      { seriesName: "Hybrid", data: [{ value: 5 }, { value: 4 }, { value: 2 }, { value: 6 }] },
    ],
  },
  actions: {
    "Sunset": (chart) => chart.setChartAttribute("paletteColors", "#F0507A,#F0722A,#E3B341"),
    "Ocean": (chart) => chart.setChartAttribute("paletteColors", "#3E92F0,#12C0DE,#1FBD87"),
    "Color-blind safe": (chart) => chart.setChartAttribute("paletteColors", "#0072B2,#E69F00,#009E73"),
  },
}
```

Press "Sunset" or "Ocean" to change the colors of the columns. The buttons call `setChartAttribute`, which changes one setting on a chart that is already on the page.

The type of the chart decides what gets a color:

| Chart | Who gets a color |
| --- | --- |
| Several series | Each series, so all its columns look the same |
| One series | Each column, in order |
| Pie and doughnut | Each slice |

When there are more series or slices than colors, the list starts again, so two of them look the same.

The Nova themes have a palette of twelve colors. They draw a chart with one series in the first color, until you set `paletteColors`. The light and the dark theme use different shades of the same colors.

Your own palette stays the same in light and dark mode. Check it on both. Colors of medium lightness, like those in the example, work on both.

> [!WARNING]
> Write every color with six digits, such as `#FF8800`. The short code `#F80` comes out nearly black. Names such as `red` don't work, and `rgb()` doesn't either.

To use a color from your CSS, read it in JavaScript. The CSS must also write it with six digits:

```js
const brand = getComputedStyle(document.documentElement).getPropertyValue("--brand").trim();

const chart = { paletteColors: [brand, "#F0722A", "#1FBD87"].join(",") };
```

## Choose colors that fit the data

The kind of data decides which colors fit:

| Your data | Colors that fit | Example |
| --- | --- | --- |
| Groups with no order | Clearly different colors, six at the most | Countries, products |
| Steps from low to high | One color from pale to strong | Rainfall, age groups |
| Two directions from a middle | Two colors with a pale one between them | Above and below the average |

Use the same color for the same thing on the whole page. If Spain is orange in one chart, make it orange in the next one. The order in the data can differ between charts, so set `color` on the series and don't rely on the palette.

## Pick out one column

Put `color` on an entry of the data or on a series. It wins over the palette. One strong color among pale ones shows readers where to look:

```js example title="Shooting stars" height=380
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "December has the most shooting stars",
      subCaption: "Meteors an hour at the peak of each shower",
      paletteColors: "#A996FF",
      showValues: 1,
      yAxisMaxValue: 180,
    },
    data: [
      { label: "Jan", value: 80 },
      { label: "Apr", value: 18 },
      { label: "May", value: 50 },
      { label: "Aug", value: 100 },
      { label: "Oct", value: 20 },
      { label: "Dec", value: 150, color: "#F0722A" },
    ],
  },
}
```

The highlight works because the other columns share one color. When every column has its own color, make the others pale instead: `alpha: "30"` on an entry lets most of the background show through.

On a line chart, color the marker of the point. The theme hides markers, and `anchorAlpha: 100` on one entry shows that one:

```js example title="Farthest from the Sun" height=360 try="Size of the marker = dataSource.data.6.anchorRadius: 5|8|12"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "In July, Earth is farthest from the Sun",
      subCaption: "Distance on the first day of each month, 2026",
      paletteColors: "#8A6EFF",
      numberSuffix: "M km",
      yAxisMinValue: 146,
      yAxisMaxValue: 154,
    },
    data: [
      { label: "Jan", value: 147.1 },
      { label: "Feb", value: 147.4 },
      { label: "Mar", value: 148.2 },
      { label: "Apr", value: 149.5 },
      { label: "May", value: 150.7 },
      { label: "Jun", value: 151.7 },
      { label: "Jul", value: 152.1, showValue: 1, anchorRadius: 8, anchorAlpha: 100, anchorBgColor: "#F0722A" },
      { label: "Aug", value: 151.8 },
      { label: "Sep", value: 151 },
      { label: "Oct", value: 149.8 },
      { label: "Nov", value: 148.5 },
      { label: "Dec", value: 147.5 },
    ],
  },
}
```

`showValue: 1` writes the number of that point only. For the shape and the border of a marker, see [Columns, lines and markers](/docs/customization/columns-lines-and-markers).

## Color by value

To color each column by its value, calculate the color while you build the data. Column, bar and line charts have no setting for this. Your rule can use anything in the row:

```js
const colorOf = (value) => (value >= 60 ? "#1FBD87" : value >= 30 ? "#C99A1E" : "#F0507A");

const data = rows.map(({ country, share }) => ({ label: country, value: share, color: colorOf(share) }));
```

```js example title="Electric cars by country" height=380
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Share of new cars that are electric, 2025",
      numberSuffix: "%",
      showValues: 1,
      yAxisMaxValue: 110,
      showYAxisValues: 0,
    },
    data: [
      { label: "Norway", value: 95.9, color: "#1FBD87" },
      { label: "Denmark", value: 68.5, color: "#1FBD87" },
      { label: "Netherlands", value: 40.2, color: "#C99A1E" },
      { label: "Finland", value: 37.2, color: "#C99A1E" },
      { label: "Sweden", value: 36.5, color: "#C99A1E" },
      { label: "UK", value: 23.4, color: "#F0507A" },
    ],
  },
}
```

This chart has no legend, so say in the title or below the chart what the colors mean. If readers need a legend, make each group a series of its own.

### Use a color range

These charts color by value themselves, with a `colorRange`. They also show the scale beside the chart:

- [Heat maps](/docs/charts/heat-map) and [treemaps](/docs/charts/treemap)
- [Gauges](/docs/gauges/angular)
- [Maps](/docs/fusionmaps/colors)

A `colorRange` is a list of ranges. Each range has a `minValue` and a `maxValue`. Its `code` is the color:

```js
colorRange: {
  color: [
    { minValue: 0, maxValue: 50, code: "#1FBD87" },
    { minValue: 50, maxValue: 75, code: "#E3B341" },
    { minValue: 75, maxValue: 100, code: "#F0507A" },
  ],
}
```

Start each range where the one before it ends. The chart then treats these cases like this:

| Case | Which color |
| --- | --- |
| A value on the border, here `50` | The upper range |
| Two ranges overlap | The lower range, up to its largest value |
| A value in a gap, on a heat map | No color, the cell stays white |
| A value in a gap, on a bulb gauge | The color of the range below |

To use one rule in all your charts, write it into [your own theme](/docs/themes/create-your-own).

## Make it work for color-blind readers

About one man in twelve has trouble telling some colors apart, most often red and green. Give every difference a second sign:

- Pick colors that also differ in lightness, or the "Color-blind safe" ones above.
- Write the names or the values on the chart, so nobody has to match colors to a legend.
- Fill the columns with patterns. `usePattern: 1` turns them on, and each series can have its own.

In this chart, one series has lines and the other has dots, so readers can tell them apart in black and white:

```js example title="What the universe is made of" height=400 try="Patterns = usePattern: 0|1" try="Second pattern = dataSource.dataset.1.patternType: line|circle|square"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the universe is made of",
      subCaption: "Measured by two space telescopes",
      numberSuffix: "%",
      usePattern: 1,
    },
    categories: [
      { category: [{ label: "Dark energy" }, { label: "Dark matter" }, { label: "Ordinary matter" }] },
    ],
    dataset: [
      { seriesName: "WMAP", patternType: "line", data: [{ value: 71.4 }, { value: 24 }, { value: 4.6 }] },
      { seriesName: "Planck", patternType: "circle", data: [{ value: 68.3 }, { value: 26.8 }, { value: 4.9 }] },
    ],
  },
}
```

Use patterns on two or three series. With more, they are hard to look at. To check a chart, take a screenshot and turn it gray. You should still be able to tell the series apart.

[Color and contrast](/docs/accessibility/color-and-contrast) has the contrast values to aim for.

## Make colors see-through, or fade them

`plotFillAlpha` sets how solid the fill is, from 0 to 100. On column and bar charts, write the number as text, as in `plotFillAlpha: "60"`. With a bare number, the chart isn't drawn. The same is true for `alpha` on a series or an entry.

See-through colors help when shapes cover each other, such as bubbles or two areas. The grid lines show through too, so keep the value above 50 where you can.

`usePlotGradientColor: 1` fades each color into `plotGradientColor`, and `plotFillAngle` sets the direction. To fade a single column, write two colors into its `color`, with a comma between them: `color: "#8A6EFF,#12C0DE"`.

Don't use a fade on a chart that people read closely. It makes one end of a column stronger than the other, although both stand for the same value.

## Common problems

| What you see | What to do |
| --- | --- |
| Columns come out black or in odd colors | Write each color with six digits, such as `#FF8800` |
| Nothing is drawn after you set `alpha` | Write the number as text: `alpha: "30"` |
| All columns have the same color | Set `paletteColors`. With one series, the Nova themes use one color |
| Two series look the same | There are more series than colors. Add colors to the list |
| `palette` changes nothing | The theme already sets the colors. Use `paletteColors` |
| A marker you colored doesn't show | Add `anchorAlpha: 100` to the same entry |

## All color settings

```settings column2d
paletteColors
plotFillAlpha
usePlotGradientColor
plotGradientColor
plotFillAngle
plotFillRatio
plotFillHoverColor
usePattern
patternType
patternAngle
patternDensity
patternAlpha
```

## Related

```tiles
- [Columns, lines and markers](/docs/customization/columns-lines-and-markers) Widths, borders and the shape of the points.
- [Use a theme](/docs/themes/overview) Change the colors of every chart at once.
- [Background and borders](/docs/customization/background-and-borders) Color the space around the columns.
```
