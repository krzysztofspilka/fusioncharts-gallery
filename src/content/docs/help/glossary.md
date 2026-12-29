---
title: Glossary
line: The words of these docs in plain English
search: Chart terms explained in plain English
description: The words FusionCharts uses in its settings and in these docs, each in plain English with a link to more.
---

Use this page to look up a word that FusionCharts uses in its settings or in these docs. The words are in alphabetical order. Each entry says what the word means and which names use it.

Books and forum posts often use older words. [Words from older pages](#words-from-older-pages) translates them.

## See the parts on a chart

In this chart, most parts carry their own name. The buttons under it show or hide three of them.

```js example title="The parts of a chart" height=460 try="Canvas = canvasBgAlpha: 0|12" try="Anchors = drawAnchors: 0|1" try="Crossline = drawCrossLine: 0|1"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Caption",
      subCaption: "Sub-caption: mean temperature in Qiqihar, China",
      xAxisName: "X-axis name",
      yAxisName: "Y-axis name",
      numberSuffix: " °C",
      canvasBgColor: "#8A6EFF",
      canvasBgAlpha: 12,
      drawAnchors: 1,
      drawCrossLine: 0,
      divLineColor: "#8A6EFF",
      divLineAlpha: 40,
      lineThickness: 3,
      zeroPlaneColor: "#F0507A",
      zeroPlaneThickness: 2,
      zeroPlaneAlpha: 100,
    },
    categories: [
      { category: [{ label: "Jan" }, { label: "Feb" }, { label: "Mar" }, { label: "Apr" }, { vLine: 1, label: "Vertical line", color: "#8A6EFF" }, { label: "May" }, { label: "Jun" }, { label: "Jul" }, { label: "Aug" }, { label: "Sep" }, { label: "Oct" }, { label: "Nov" }, { label: "Dec" }] },
    ],
    dataset: [
      { seriesName: "Series name", data: [{ value: -17.9 }, { value: -12.6 }, { value: -3.2 }, { value: 7.4 }, { value: 15.6 }, { value: 21.3 }, { value: 23.8 }, { value: 21.7 }, { value: 15.3 }, { value: 6 }, { value: -6 }, { value: -15.8 }] },
    ],
    trendlines: [
      {
        line: [
          { startValue: 10, displayValue: "Trend line", color: "#F0722A", thickness: 2 },
          { startValue: -20, endValue: -10, isTrendZone: 1, displayValue: "Trend zone", color: "#3E92F0", alpha: 60 },
        ],
      },
    ],
  },
}
```

- **Zero plane:** the pink line at zero
- **Div lines:** the thin lines across
- **Canvas:** the light purple area behind them
- **Crossline:** the line that appears when you turn it on and move the mouse over the chart

[Key concepts](/docs/getting-started/key-concepts#settings-are-named-after-the-parts-of-a-chart) names the parts of a doughnut and a gauge in the same way.

## How the name of a setting is built

Most names say the part first and then what changes about it. If you know that the plotting area is called the canvas, you can guess what `canvasBgColor` does.

| Setting | Part | What changes |
| --- | --- | --- |
| `canvasBgColor` | Canvas | Its background color |
| `divLineThickness` | Div line | How thick it is |
| `legendItemFontSize` | Entry of the legend | The size of its letters |
| `showValues` | Values | Whether they show |

These short forms appear in many names:

| Short form | Means | Example |
| --- | --- | --- |
| `Bg` | Background | `canvasBgColor` |
| `Alpha` | How solid a color is, from 0 for invisible to 100 | `canvasBgAlpha` |
| `Num` | A count | `numDivLines` |

## A to C

### Anchor

A dot on a line or area chart, one for each value. In settings: `drawAnchors`, `anchorRadius`. See [columns, lines and markers](/docs/customization/columns-lines-and-markers).

### Annotation

A shape or text of your own, drawn on top of a chart or behind it. In settings: `annotations`. See [annotations](/docs/customization/annotations).

### Binning

Putting many points of time into fewer groups, such as days into months. FusionStock does this as people zoom, so a long history stays readable. See [grouping](/docs/fusionstock/grouping).

### Canvas

The area inside the axes where the data is drawn. It isn't the `<canvas>` element of HTML. In settings: `canvasBgColor`, `canvasPadding`. See [background and borders](/docs/customization/background-and-borders).

### Caption

The chart's title. The line under it is the sub-caption. In settings: `caption`, `subCaption`. See [titles](/docs/customization/titles).

### Category

One place along the x-axis, such as a month. Every series has one value for each category. In data: `categories`, `category`. See [data format](/docs/data/format).

### Chart type

The word that names a chart, such as `column2d`. It has no spaces. In options: `type`. See [every type](/docs/api/settings).

### Color range

The colors of a gauge or a map, with the values each color stands for. In data: `colorRange`. See [angular gauge](/docs/gauges/angular) and [color by value](/docs/fusionmaps/colors).

### Connector

A line that joins two things, such as two markers on a map or two nodes in a diagram. In data: `connectors`. See [markers and connectors](/docs/fusionmaps/markers).

### Container

The element of your page that a chart is drawn in. In options: `renderAt`. See [key concepts](/docs/getting-started/key-concepts).

### Crossline

A line that follows the mouse and shows the values of every series at that place. These docs also call it a crosshair. In settings: `drawCrossLine`. See [crosshair](/docs/customization/crosshair).

## D to L

### Data plot

One drawn value, such as a column or a slice. In events and settings: `dataPlotClick`, `plotToolText`, `plotFillAlpha`. See [events](/docs/interactivity/events).

### Data source

The object with a chart's settings and data. In options: `dataSource`. See [key concepts](/docs/getting-started/key-concepts).

### Data table

The rows and columns FusionStock draws from. You make a data table in a data store. In code: `DataStore`, `createDataTable`. See [the data engine](/docs/fusionstock/data-engine).

### Dataset

One series in the data, with its name and values. In data: `dataset`, `seriesName`. See [multi-series charts](/docs/charts/multi-series).

### Dial

The needle of a round gauge. A gauge can have several. In data: `dials`, `dial`. See [angular gauge](/docs/gauges/angular).

### Dispose

Removing a chart from the page, with everything it holds in memory. In code: `dispose()`. See [methods](/docs/interactivity/methods).

### Div line

A grid line across the canvas, short for division line. In settings: `numDivLines`, `divLineColor`. See [grid lines](/docs/customization/grid-lines).

### Drill-down

Opening more detail with a click, such as a year that opens into its months. In data: `link`, `linkedData`. See [drill-down](/docs/interactivity/drill-down).

### Entity

One region of a map, such as a country or a state. In events: `entityClick`. See [regions and IDs](/docs/fusionmaps/regions).

### Event

A message from the chart to your code when something happens, such as a click. In code: `events`, `addEventListener`. See [events](/docs/interactivity/events).

### Label

The name of one entry, written on the axis or next to a slice. In data: `label`. See [labels](/docs/customization/labels).

### Legend

The list of series or slices with their colors. A click on the name of a series hides the series. In settings: `showLegend`. See [legend](/docs/customization/legend).

## M to S

### Marker

A point of your own on a map, such as a city. In data: `markers`. See [markers and connectors](/docs/fusionmaps/markers).

### Method

A function of the chart object that changes a chart or reads from it, such as giving it new data. In code: `setJSONData()`, `resizeTo()`. See [methods](/docs/interactivity/methods).

### Navigator

The small chart under a FusionStock chart. Drag its ends to choose the time you see. In settings: `navigator`. See [time navigator](/docs/fusionstock/time-navigator).

### Option

A value you give to `new FusionCharts()`, such as the chart type or the size. The look of a chart is not an option but a [setting](#setting). See [key concepts](/docs/getting-started/key-concepts).

### Pack

A file with a group of chart types, such as `widgets` for gauges. Many pages call it a part. You load the packs your charts need. See [installation](/docs/getting-started/quick-start#which-part-has-my-chart).

### Palette

The colors a chart gives to its series or slices, in order. In settings: `paletteColors`. See [colors](/docs/customization/colors).

### Pivot

The round knob in the middle of a gauge, where the dial turns. In settings: `pivotRadius`, `pivotFillColor`. See [angular gauge](/docs/gauges/angular).

### Placeholder

A word with a dollar sign that the chart replaces with a value. For example, `$label` becomes the label. In settings: `plotToolText`. See [tooltips](/docs/customization/tooltips).

### Pointer

The mark on a linear gauge that shows the value. In data: `pointers`. See [linear gauge](/docs/gauges/linear).

### Primary and secondary axis

The primary axis is the y-axis on the left, and the secondary axis is the one on the right. In settings: `pYAxisName` and `sYAxisName`, and `parentYAxis: "S"` to put a series on the right one. See [combination charts](/docs/charts/combination).

### Series

Values that belong together and share a name and a color, such as one line in a line chart. A chart with several is called multi-series, or `ms` in a type name. In data: `seriesName`. See [multi-series charts](/docs/charts/multi-series).

### Setting

One entry of `dataSource.chart`, such as `caption`. It says how a chart looks and behaves. See [every chart setting](/docs/api/settings).

### Smart labels

Labels of pie slices that move apart so they don't overlap. A smart line joins each label to its slice. In settings: `enableSmartLabels`, `smartLineColor`. See [pie and doughnut charts](/docs/charts/pie-and-doughnut).

## T to Z

### Theme

A named set of settings that gives charts their look. In settings: `theme`. See [themes](/docs/themes/overview).

### Tick mark

A small line on the scale of a gauge. Major ones carry a number, and minor ones sit between them. In settings: `majorTMNumber`, `minorTMNumber`. See [angular gauge](/docs/gauges/angular).

### Toolbar

The small buttons in the corner of a chart, such as the one that opens the export menu. In settings: `exportEnabled`, `toolbarHAlign`. See [toolbar](/docs/customization/toolbar).

### Tooltip

The box that appears next to the mouse or after a tap, with the value under it. In settings: `showToolTip`, `plotToolText`. See [tooltips](/docs/customization/tooltips).

### Trend line

A line at a value you choose, such as a target. FusionCharts doesn't work it out from your data. In data: `trendlines`. See [trend lines and zones](/docs/customization/trend-lines).

### Trend zone

A band between two values. In data: `isTrendZone: 1` on a trend line that has a start and an end. See [trend lines and zones](/docs/customization/trend-lines).

### Value

The number behind one column or slice. The chart can write the number on it. In data: `value`. In settings: `showValues`. See [values](/docs/customization/values).

### Vertical line

A line between two categories, such as the day a price changed. In data: `vLine`. See [trend lines and zones](/docs/customization/trend-lines).

### X-axis and y-axis

The x-axis has the categories, and the y-axis has the numbers. In a bar chart the x-axis runs up the side. In settings: `xAxisName`, `yAxisName`. See [axes](/docs/customization/axes).

### Zero plane

The line at zero when a chart has values above and below it. In settings: `zeroPlaneColor`. See [grid lines](/docs/customization/grid-lines).

## Words from older pages

Older pages use other words for the same things:

| You read | In these docs |
| --- | --- |
| Attribute | Setting |
| Macro | Placeholder |
| Data plot | Column, slice or point |
| Plot area | Canvas |
| Chart alias | Chart type |
| FusionCharts XT | The common charts, such as columns and lines |
| PowerCharts | The pack `powercharts`, with special charts such as the heat map |
| FusionWidgets | The pack `widgets`, with gauges and real-time charts |

## Related

```tiles
- [Key concepts](/docs/getting-started/key-concepts) The ideas behind every chart.
- [Every chart setting](/docs/api/settings) Look up any name.
- [Questions and answers](/docs/help/faq) Short answers with links.
```
