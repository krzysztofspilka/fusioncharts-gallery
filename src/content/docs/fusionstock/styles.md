---
title: Styles
line: Give a time series the look of your page
search: Style a time series chart and its parts
description: Change the look of a FusionStock chart with a theme and your own colors, and style single parts such as the grid.
---

You can change the look of a FusionStock chart in three ways. Start with the first, and use the next one when you need more.

| To change | Use |
| --- | --- |
| The whole chart | A theme, set with `chart.theme` |
| The colors of the data | `chart.paletteColors` |
| One part, such as the grid lines | A `style` object in the settings of that part |

A `style` wins over the theme. Settings that color other FusionCharts charts, such as `bgColor` or `baseFontSize`, have no effect in a FusionStock chart.

This chart uses all three. It has the Nova theme and one color of its own. Styles change parts such as the grid and the active range button.

```js example title="A chart in its own style" height=450
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Price", type: "number" },
  ],
  data: "brent.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0507A", showLegend: 0 },
    caption: { text: "Price of a barrel of Brent oil", style: { text: { "font-size": 22 } } },
    yAxis: [
      {
        plot: { value: "Price", type: "area" },
        title: "US dollars a barrel",
        style: { "grid-line": { "stroke-dasharray": "2 5" }, label: { "font-weight": "bold" } },
      },
    ],
    plotConfig: {
      area: { style: { line: { "stroke-width": 3 }, area: { "fill-opacity": 0.2 } } },
    },
    navigator: {
      window: { style: { mask: { fill: "#8A6EFF", stroke: "#8A6EFF", "fill-opacity": 0.15 }, handle: { fill: "#8A6EFF" } } },
      scrollbar: { style: { scroller: { fill: "#8A6EFF" } } },
    },
    extensions: {
      standardRangeSelector: {
        style: { "button-text:active": { fill: "#FFFFFF" }, "button-background:active": { fill: "#8A6EFF" } },
      },
    },
  },
}
```

Each `style` goes in the object of the part it changes. The grid belongs to a value axis, so its style is in `yAxis`. [Where each style goes](#where-each-style-goes) has a picture with the names of all parts.

## Themes, font and background

All FusionCharts themes work in a FusionStock chart. [Themes](/docs/themes/overview) shows them, and explains how to switch between light and dark.

`chart.style` holds the styles for the whole chart.

```js
chart: {
  theme: "nova-light",
  style: {
    text: { "font-family": "Georgia" },
    background: { fill: "#FFF7E6" },
    canvas: { fill: "#FFFFFF", "fill-opacity": 1 },
  },
}
```

| Key | What it changes |
| --- | --- |
| `text` | The font of all text. To change a color, style the text of one part, as the theme sets those colors |
| `background` | The fill of the whole chart |
| `canvas` | The fill of the plot area and the navigator. With the Nova themes, set `"fill-opacity": 1` too, as their canvas is transparent |

`chart.borderRadius` rounds the corners of the background.

## Colors of the plots

Lines, areas and columns take their colors from `chart.paletteColors`, in order. A color in their `style` has no effect.

To give one column of your data its own color, set `paletteColor` in the schema.

```js
const schema = [
  { name: "Month", type: "date", format: "%Y-%m" },
  { name: "Price", type: "number", paletteColor: "#F0507A" },
];
```

## Where each style goes

Each number in this picture is the key of a style. The table below says which object the key belongs to.

```js parts title="The names of the styles" height=460
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Extra", type: "number" },
  ],
  data: "day-length.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "How much longer than 24 hours a day is" },
    yAxis: [{ plot: "Extra", title: "Extra time", format: { suffix: " ms" } }],
    xAxis: { initialInterval: { from: "2020-01-01", to: "2021-12-31" } },
  },
}
---
- 452,27 **text of the caption** The title.
- 190,60 **button-text** The range buttons.
- 545,61 **title-text, title-icon** The dates and the calendar icon.
- 61,103 **label** The values of the value axis.
- 42,235 **title** The name of the value axis.
- 640,125 **grid-line** The lines across the plot.
- 59,317 **label-major** The larger unit on the time axis.
- 223,310 **label-minor** The smaller unit on the time axis.
- 335,366 **mask** The window of the navigator.
- 258,386 **handle, handle-grip** The two ends of the window.
- 520,407 **mask-outside** The part that isn't on screen.
- 600,419 **track, scroller** The scroll bar and its moving part.
```

| Part | Object | Keys in its `style` |
| --- | --- | --- |
| All text and the background | `chart` | `text`, `background`, `canvas` |
| Title and subtitle | `caption`, `subcaption` | `text` |
| Value axis | An entry of `yAxis` | `title`, `label`, `grid-line`, `tick-mark` |
| Time axis | `xAxis` | `label-major`, `label-minor`, `line`, `tick-mark-major` |
| Every plot of a type | `plotConfig.<type>` | `line`, `area`, `column` |
| Candles | `plotConfig.candlestick` | `bull`, `bear`, `bull-wick`, `bear-wick`, `volume` |
| Navigator window | `navigator.window` | `mask`, `mask-outside`, `handle`, `handle-grip`, `label` |
| Scroll bar | `navigator.scrollbar` | `track`, `scroller`, `button`, `arrow`, `grip` |
| Range buttons | `extensions.standardRangeSelector` | `button-text`, `button-background`, `separator` |
| Dates and calendar | `extensions.customRangeSelector` | `title-text`, `title-icon`, `container`, `button-apply`, `button-cancel` |
| Tooltip | `tooltip` | `container`, `header`, `label`, `value` |
| Crossline | `crossline` | `line`, `label`, `tag`, `vertical-band` |
| Legend | `legend` | `text` |

Add `:hover` to a key to style the part under the pointer, such as `"column:hover"`. For the range buttons, `:active` styles the button of the period on screen.

[FusionStock settings](/docs/api/fusionstock-settings) lists the keys of every part.

## The names inside a style

A FusionStock chart is an SVG drawing, so its styles use the property names of SVG.

| To set | Write |
| --- | --- |
| The color of text or a fill | `fill` |
| The color of a line or an edge | `stroke` |
| The width of a line | `"stroke-width"` |
| Dashes | `"stroke-dasharray"`, such as `"4 3"` |
| The opacity | `"fill-opacity"` or `"stroke-opacity"`, from 0 to 1 |
| Text | `"font-size"`, `"font-family"`, `"font-weight"` |

The tooltip and the calendar are HTML, so their styles use CSS names, such as `color` and `"background-color"`.

Put names with a hyphen in quotes. Write colors as hex codes with six digits.

## Tooltip and crossline

The tooltip lists the values under the pointer, and the crossline marks their point on the time axis. Point at this chart to see both.

```js example title="A tooltip of your own" height=420
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Sunshine", type: "number" },
  ],
  data: "oxford-sun.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#C99A1E", showLegend: 0 },
    caption: { text: "Hours of sunshine in Oxford" },
    yAxis: [{ plot: { value: "Sunshine", type: "column" }, title: "Sunshine", format: { suffix: " h" } }],
    xAxis: { initialInterval: { from: "1980-01", to: "1983-12" } },
    plotConfig: {
      column: { style: { column: { "fill-opacity": 0.5 }, "column:hover": { "fill-opacity": 1 } } },
    },
    tooltip: {
      style: {
        container: { "background-color": "#241B55", "border-color": "#8A6EFF", "border-radius": "14px" },
        header: { color: "#FFFFFF" },
        label: { color: "#C9BFFF" },
        value: { color: "#FFD166" },
      },
    },
    crossline: { style: { line: { stroke: "#8A6EFF" }, "vertical-band": { fill: "#8A6EFF", "fill-opacity": 0.15 } } },
  },
}
```

These are the keys of `tooltip.style`.

| Key | What it styles |
| --- | --- |
| `container` | The box |
| `header` | The date |
| `label`, `value` | The name and the value in each row |
| `total-label`, `total-value` | The total of a stack |

In `crossline.style`, `vertical-band` is the light stripe behind the point.

To change the text of the tooltip, use these settings:

| To change | Set |
| --- | --- |
| How the date is written | `tooltip.outputTimeFormat`. See [Dates on the time axis](/docs/fusionstock/axes#dates-on-the-time-axis) |
| How a value is written | `format` of its [axis](/docs/fusionstock/axes#write-the-values) |
| The name of a row | The name of the column in the schema |

`tooltip: { enabled: 0 }` turns the tooltip off.

## Use a style more than once

To use one style in several places, such as the same grid on three axes, give it a name in `dataSource.styleDefinition`. Then write the name in place of the object.

This chart defines two styles for its line. Click the buttons to change between them.

```js example title="Two styles to pick from" height=400 try="Line = dataSource.yAxis.0.plot.style.line: thin|thick"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Distance", type: "number" },
    { name: "Lit", type: "number" },
    { name: "Height", type: "number" },
  ],
  data: "moon.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#1FBD87", showLegend: 0 },
    caption: { text: "How much of the Moon is lit" },
    styleDefinition: {
      thin: { "stroke-width": 1, "stroke-dasharray": "4 3" },
      thick: { "stroke-width": 5 },
    },
    yAxis: [{ plot: { value: "Lit", type: "line", style: { line: "thin" } }, title: "Lit", format: { suffix: "%" } }],
  },
}
```

To combine two styles, write both names with a space between them, such as `"thin faded"`.

## Common problems

| What you see | What to do |
| --- | --- |
| A color on a line or column has no effect | Set `chart.paletteColors` instead |
| A color on a label has no effect | Use `fill` in place of `color` |
| A color in the tooltip has no effect | Use `color` in place of `fill` |
| Only half of the time axis changes | Style both `label-major` and `label-minor` |
| A color is wrong | Write all six digits, `#FF0000` and not `#F00` |

## Related

```tiles
- [FusionStock settings](/docs/api/fusionstock-settings) Every part and every style key.
- [Themes](/docs/themes/overview) Switch between light and dark.
- [Markers and zones](/docs/fusionstock/markers-and-zones) Mark a day, a period or a limit.
- [Time navigator](/docs/fusionstock/time-navigator) Choose the first dates, hide the controls.
```
