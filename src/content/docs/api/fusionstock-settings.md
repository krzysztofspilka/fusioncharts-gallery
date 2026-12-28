---
title: FusionStock settings
line: Every setting of a time series chart
description: Every setting of a time series chart, with the values it takes and its default, sorted by the part of the chart it changes.
---

Look up a setting of a FusionStock chart: the values it takes and what it changes. To learn a task step by step, start with [your first time series](/docs/fusionstock/first-chart) instead.

A time series chart has one settings object for each of its parts. All the objects go into `dataSource`, next to the data:

```js example title="Oil since 1987" height=440 try="Navigator height = dataSource.navigator.height: 50|80" try="Value axis = dataSource.yAxis.0.orientation: left|right" try="Bands = dataSource.yAxis.0.showGridband: 0|1" try="Caption = dataSource.caption.position: left|center|right"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Price", type: "number" },
  ],
  data: "brent.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "A barrel of Brent oil", position: "left" },
    subcaption: { text: "Monthly average in US dollars" },
    yAxis: [
      {
        plot: { value: "Price", type: "area" },
        title: "US dollars",
        format: { prefix: "$" },
        orientation: "left",
        showGridband: 0,
      },
    ],
    navigator: { height: 50 },
  },
}
```

The buttons under this chart change settings in four of the objects. This table lists all of them:

| Object | What it changes |
| --- | --- |
| [`chart`](#chart) | Theme, colors and space of the whole chart |
| [`caption`, `subcaption`](#caption) | The title and the line under it |
| [`xAxis`](#time-axis) | The time axis, grouping and shaded periods |
| [`yAxis`](#y-axis) | The value axes, and what is drawn on them |
| [`series`](#series) | The column that splits rows into several lines |
| [`plotConfig`](#plot-looks) | The look of all lines, areas, columns or candles |
| [`dataMarker`](#data-markers) | Flags and pins on a line |
| [`tooltip`](#tooltip), [`crossline`](#crossline) | What shows under the mouse |
| [`navigator`](#navigator) | The small chart under the plot |
| [`extensions`](#extensions) | Range buttons, date picker and predictions |
| [`legend`](#legend) | The names of the series |
| [`styleDefinition`](#style-definition) | Named styles to use in several places |

The Default column in the tables below shows the value that a chart uses when neither you nor the theme sets one. Your own settings win over the theme.

## Chart

The `chart` object holds the settings for the whole time series:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `theme` | A name, such as `"nova-light"` | None | Sets the look of every part |
| `paletteColors` | Hex colors with commas between | The theme's colors | Colors the series in turn |
| `canvasHeightProportion` | Numbers such as `"3:1"` | Equal | Shares the height between canvases |
| `interCanvasSpace` | Pixels | `20` | Space between two canvases |
| `multiCanvas` | `0` or `1` | `1` | `0` draws two value axes on one canvas |
| `multiCanvasTooltip` | `0` or `1` | `1` | `0` shows only the values of the canvas under the mouse |
| `showLegend` | `0` or `1` | `1` | Shows the legend |
| `legendItemGap` | Pixels | From the theme | Space between legend entries |
| `borderRadius` | Pixels | `0` | Rounds the corners of the chart |
| `lang` | `"german"`, `"french"`, `"spanish"`, `"portuguese"`, `"italian"` or `"catalan"` | `"english"` | Language of the dates and buttons |
| `startOfWeek` | `0` for Sunday | Monday | First day of a week |
| `enableUTC` | `0` or `1` | `0` | Shows dates in UTC, not in the reader's time zone |
| `timeSpread` | `{ unit, multiplier }` | The time span of the first rows | How much time stays in a [live chart](/docs/fusionstock/live-data) |
| `scrollShowButtons` | `0` or `1` | `1` | Arrows at both ends of the scroll bar |
| `exportEnabled` | `0` or `1` | `0` | Shows the [export menu](/docs/fusionstock/export) |
| `exportFileName` | Text | `"FusionCharts"` | Name of the saved file |

`chart.style` takes these keys:

| Key | The part |
| --- | --- |
| `text` | All the text in the chart |
| `background` | The background of the chart |
| `canvas` | The plot area |

> [!NOTE]
> Most `chart` settings of the other chart types have no effect in a time series. For example, set the title in `caption`, and the number format in `yAxis`.

## Caption

`caption` is the title of the chart, and `subcaption` is the line under it. Both take the same settings:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `text` | Text | None | The text itself |
| `position` | `"left"`, `"center"` or `"right"` | `"left"` | Where the text stands |
| `style.text` | A style | From the theme | Color and font |

## Time axis

The `xAxis` object changes the time axis:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `plot` | A column name | The first date column | The column with the dates |
| `title` | Text | None | A title under the axis |
| `binning` | Lists of steps by unit | FusionStock decides | Which [lengths of time](/docs/fusionstock/grouping) a point may have |
| `initialInterval` | `{ from, to }` | All dates | The dates on screen at the start |
| `outputTimeFormat` | Date codes by unit | From the unit | How the [axis writes dates](/docs/fusionstock/axes) |
| `autoClipNullData` | A unit, such as `"day"` | None | Skips units without data |
| `autoClipMultiplier` | A number | `1` | How many units in a row must be empty |
| `clip` | A list of `{ from, to, repeat }` | None | Cuts out the periods you name |
| `showClippingCue` | `0` or `1` | `1` | Marks the places where time was cut |
| `timeMarker` | A list | None | [Marks a moment or a period](#time-markers) |
| `showTimeSpanMarkerTooltipAt` | A share from `0` to `1` | `1` | The widest period that still shows a tooltip, as a share of the plot |

Write every `from` and `to` in the format of the date column.

`xAxis.style` takes these keys:

| Key | The part |
| --- | --- |
| `label-major`, `label-minor` | The dates |
| `label-context` | The date in the corner |
| `tick-mark-major`, `tick-mark-minor` | The small lines at the dates |
| `line` | The line of the axis |
| `title` | The title |

The shorter keys `label` and `tick-mark` exist too. With a Nova theme, use the longer keys, because the theme sets those and they win.

### Time markers

`xAxis.timeMarker` marks a moment or a period on the time axis. Each entry of the list takes these settings:

| Setting | Takes | What it does |
| --- | --- | --- |
| `start` | A date | The moment, or the start of a period |
| `end` | A date | The end of the period |
| `timeFormat` | Date codes | How `start` and `end` are written |
| `label` | Text | The name |
| `type` | `"full"` | Shades the whole height of the plot |
| `repeat` | `{ unit, multiplier }` | Draws it again, such as every year |
| `style` | `marker`, `marker-box`, `marker-line`, `marker-notch`, `text` | Colors of the parts |

## Y axis

`yAxis` is a list with one object for each value axis. Two axes give two canvases, one above the other. Each object takes these settings:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `plot` | A column name, a [plot](#plots), or a list of either | Every number column, each on an axis of its own | What to draw |
| `plotType` | A plot type | `"line"` | The type for plots that don't name one |
| `aggregation` | `"avg"`, `"sum"`, `"min"`, `"max"`, `"first"`, `"last"` or `"count"` | `"avg"` | How values are [grouped](/docs/fusionstock/grouping) |
| `title` | Text | The column name | The title beside the axis |
| `titleMaxLines` | A number | One line, shortened | How many lines the title may take |
| `min`, `max` | Numbers | From the values | The ends of the axis |
| `strictPadding` | `0` or `1` | `0` | Turns on the next two settings |
| `minPadding`, `maxPadding` | Percent | None | Room below the lowest and above the highest value |
| `type` | `"log"` | Even steps | A logarithmic axis |
| `base` | A number | `10` | The base of a logarithmic axis |
| `orientation` | `"left"` or `"right"` | `"left"` | The side of the axis |
| `format` | An object | Short numbers, such as 400k | How [numbers are written](#number-format) |
| `showGridband` | `0` or `1` | `0` | Shades every other step |
| `referenceLine` | A list | None | [Lines across the plot](#reference-lines-and-zones) |
| `referenceZone` | A list | None | [Bands across the plot](#reference-lines-and-zones) |
| `style` | `title`, `label`, `grid-line`, `grid-band`, `tick-mark` | From the theme | Colors and fonts |

### Plots

`yAxis.plot` names the columns to draw. To change how a column is drawn, write an object with these settings:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `value` | A column name | Required | The numbers |
| `type` | A [plot type](/docs/fusionstock/plot-types) | `"line"` | How they are drawn |
| `aggregation` | The same as for the axis | `"avg"` | How values are grouped |
| `connectNullData` | `0` or `1` | `0` | Joins a line across missing values |
| `style` | The keys of [plot looks](#plot-looks) | From the theme | Width, dashes and see-through parts |
| `typeInNavigator` | `"line"`, `"area"` or `"column"` | From the type | For columns and candles, how they look in the navigator. Candles take `"line"` or `"area"` |

For candles and ranges, `value` is an object of columns, such as `{ open, high, low, close }`.

### Number format

`yAxis.format` changes how the numbers of an axis are written:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `prefix`, `suffix` | Text | None | Added before and after each number |
| `round` | A number of digits | All | Digits after the point |
| `defaultFormat` | `0` or `1` | `1` | `0` writes 400000 instead of 400k |
| `formatter` | A function, or a pattern such as `",.0f"` | None | Writes the number your way, without the prefix and suffix |

### Reference lines and zones

`yAxis.referenceLine` draws lines across the plot, and `yAxis.referenceZone` draws bands. Each entry of these lists takes these settings:

| Setting | Used by | What it does |
| --- | --- | --- |
| `value` | Line | Where the line runs |
| `valueMin`, `valueMax` | Zone | Where the band starts and ends |
| `label` | Both | The text, shown under the mouse |
| `alwaysVisible` | Line | `1` keeps the value on screen. Needs a `style` in the same object |
| `style` | Both | `marker` and `text`. A zone also has `marker-zone` |

## Series

`series` is the name of a text column. Each different text in that column becomes a series of its own:

```js
series: "Country"
```

[Several series](/docs/fusionstock/several-series) shows an example, and other ways to compare values.

## Plot looks

`plotConfig` changes the look of all plots of one type. It holds an object for each type, and `generic` for all types:

| Object | Keys in its `style` |
| --- | --- |
| `line` | `line`, `anchor` |
| `area` | `area`, `line`, `anchor` |
| `column` | `column` |
| `candlestick`, `ohlc` | `bull`, `bear`, `bull-wick`, `bear-wick`, `volume` |
| `generic` | `plot` |

Add `:hover` to a key to change the look under the mouse, as in `"column:hover"`.

Candles and OHLC bars take their colors from the `bull` and `bear` keys. For the other plots, a `stroke` or `fill` in `plotConfig` has no effect. Set their colors in `chart.paletteColors`, or in `paletteColor` on a column of the schema.

## Data markers

`dataMarker` puts flags or pins on a line. Each entry of the list takes these settings:

| Setting | Takes | What it does |
| --- | --- | --- |
| `value` | A column name | The line it sits on |
| `time` | A date | Where it sits |
| `timeFormat` | Date codes | How `time` is written. Required |
| `identifier` | A letter or two | The text on the marker |
| `type` | `"flag"` or `"pin"` | The shape. A flag if you leave it out |
| `tooltext` | Text | What it says under the mouse |
| `style` | `marker`, `text` | Colors |

## Tooltip

The `tooltip` object changes the box under the mouse:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `enabled` | `0` or `1` | `1` | Shows the tooltip |
| `outputTimeFormat` | Date codes by unit | From the unit | How the date is written |

`tooltip.style` takes CSS, not SVG, so write `color` and `"background-color"`. These are its keys:

| Key | The part |
| --- | --- |
| `container` | The box |
| `text` | All the text in the box |
| `header` | The date |
| `body` | Everything under the date |
| `label`, `value`, `series` | The parts of a row |
| `total-label`, `total-value` | The total of a stack |
| `dimmed` | The rows of the other series |

## Crossline

The `crossline` object changes the lines that follow the mouse. It takes only a `style`, with these keys:

| Key | The part |
| --- | --- |
| `line` | The lines through the mouse |
| `label`, `tag` | The value at the edge, and the box behind it |
| `vertical-band` | A band over the whole point |

Put `vertical-` or `horizontal-` before `line`, `label` or `tag` to style one direction.

## Navigator

The `navigator` object changes the small chart under the plot, which people drag to choose a period:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `enabled` | `0` or `1` | `1` | Shows the navigator |
| `height` | Pixels | A share of the chart | Height of the small chart |
| `outputTimeFormat` | One text, such as `"%d %b %Y"` | From the unit | The dates beside the handles |
| `plotConfig` | The same as [plot looks](#plot-looks) | The chart's own | Looks of the small chart |
| `scrollbar.height` | Pixels | From the theme | Height of the scroll bar |
| `scrollbar.style` | `track`, `scroller`, `button`, `arrow`, `grip` | From the theme | Colors of the scroll bar |
| `window.style` | `mask`, `mask-outside`, `handle`, `handle-grip`, `label`, `label-background` | From the theme | The part on screen, and the rest |
| `xAxis.style` | `label` | From the theme | Its dates |

## Extensions

The `extensions` object changes the range buttons, the date picker and the predictions:

| Setting | Takes | What it does |
| --- | --- | --- |
| `standardRangeSelector.enabled` | `"0"` as text | Hides the range buttons |
| `standardRangeSelector.style` | `button-text`, `button-background`, `button-underline`, `separator` | Their looks. Add `:hover` or `:active` |
| `customRangeSelector.enabled` | `"0"` as text | Hides the date picker |
| `customRangeSelector.style` | `title-text`, `title-icon`, `container`, `label`, `input`, `button-apply`, `button-cancel` | Its looks. The calendar has keys that start with `cal-` |
| `prediction.date` | A date in the format of the date column | The first [predicted](/docs/fusionstock/predictions) date |
| `prediction.style` | `line`, `area`, `column`, `plot` | Looks of the predicted part |

## Legend

The `legend` object changes the list of series names, and where it stands:

| Setting | Takes | Default | What it does |
| --- | --- | --- | --- |
| `enabled` | `0` or `1` | `1` | Shows the legend |
| `position` | `"bottom"`, `"top"`, `"left"` or `"right"` | `"bottom"` | The side of the chart |
| `alignment` | `"start"`, `"middle"` or `"end"` | `"start"` | Where on that side |
| `style.text` | A style | From the theme | Color and font. Write the color as hex |
| `item` | A list | None | Settings for single entries |

`legend.item` changes single entries of the legend. Each entry of the list takes these settings:

| Setting | Takes | What it does |
| --- | --- | --- |
| `value` | The name in the legend | Which entry it is |
| `initiallyHidden` | `0` or `1` | Starts with this series switched off |
| `legendTextStyle` | `color`, `opacity`, `font-size` | Looks of its text |
| `legendSymbolStyle` | `color`, `opacity`, `width` | Looks of its square |

## Style definition

`styleDefinition` gives a name to a style, so you write the style once. Then use the name in every `style` that needs it:

```js
styleDefinition: {
  quiet: { fill: "#666B80", "font-size": "12px" },
},
yAxis: [{ plot: "Price", style: { title: "quiet", label: "quiet" } }],
```

## Related

```tiles
- [Styles](/docs/fusionstock/styles) Colors, fonts and tooltips, with examples.
- [Axes](/docs/fusionstock/axes) Limits, number formats and dates.
- [Methods](/docs/api/fusionstock-methods) What you can call on the chart.
- [Events](/docs/api/fusionstock-events) What the chart tells your page.
```
