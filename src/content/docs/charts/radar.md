---
title: Radar chart
line: Compare things across many measures
search: Radar charts that compare many measures
description: Compare the shape of two or three things across many measures, and choose a scale that shows where they differ.
---

A radar chart compares two or three things over many measures. Each measure is a spoke that starts at the center. A higher value is further out on its spoke, and a line joins the values into a closed shape. Radar charts are also called spider charts.

A round shape means similar values everywhere. A spike means one strong measure. This page shows you how to build a radar chart and how to choose a scale that makes the differences visible.

```js example title="Two records, two kinds of athlete" height=480 try="Fill = plotFillAlpha: 10|25|60" try="Outline = showPlotBorder: 0|1"
{
  type: "radar",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Two decathlon world records, event by event",
      subCaption: "Points scored in each event",
      yAxisMinValue: 600,
      yAxisMaxValue: 1100,
      plotFillAlpha: 25,
      showPlotBorder: 1,
      plotBorderThickness: 2,
      paletteColors: "#8A6EFF,#F0722A",
    },
    categories: [
      {
        category: [
          { label: "100 m" }, { label: "Long jump" }, { label: "Shot put" }, { label: "High jump" }, { label: "400 m" },
          { label: "110 m hurdles" }, { label: "Discus" }, { label: "Pole vault" }, { label: "Javelin" }, { label: "1500 m" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Record of 2018",
        data: [
          { value: 963 }, { value: 1010 }, { value: 851 }, { value: 850 }, { value: 889 },
          { value: 1007 }, { value: 882 }, { value: 1051 }, { value: 918 }, { value: 705 },
        ],
      },
      {
        seriesName: "Record of 2015",
        data: [
          { value: 1040 }, { value: 1030 }, { value: 760 }, { value: 813 }, { value: 1060 },
          { value: 1015 }, { value: 733 }, { value: 972 }, { value: 793 }, { value: 829 },
        ],
      },
    ],
  },
}
```

Both athletes held the world record with almost the same total. The shape of 2015 is larger at the running events, and the shape of 2018 is larger at throwing and vaulting.

## When to use a radar chart

Use a radar chart to compare the profile of two or three things over five to ten measures. All measures must share one scale, such as points.

| Your data | Use instead |
| --- | --- |
| Values that readers compare exactly | A [multi-series bar chart](/docs/charts/multi-series) |
| One measure for many things | [Columns](/docs/charts/column-and-bar) |
| More than three things | A [heat map](/docs/charts/heat-map), with one row for each |
| Measures over time | A [line chart](/docs/charts/line-and-area) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The radar chart is in the module `fusioncharts/powercharts`, which you load after the main one.

If your measures have different units, [turn them into a score](#bring-different-units-together) first.

## Build a radar chart

1. **Set the type** to `radar`.
2. **Name the spokes.** Add one `label` for each measure to `categories[0].category`. The first spoke points straight up, and the others follow counterclockwise.
3. **Add the shapes.** Each entry in `dataset` is one shape, with a `seriesName` and its `data`. List the values in the order of the spokes.
4. **Set the scale.** `yAxisMinValue` is the number at the center, and `yAxisMaxValue` is the number at the rim.
5. **Make the fill pale.** Set `plotFillAlpha` between 10 and 40, so that both shapes are visible.

```js program title="A first radar chart"
{
  type: "radar",
  dataSource: {
    chart: {
      caption: "Two decathlon world records",
      yAxisMinValue: 600,
      yAxisMaxValue: 1100,
      plotFillAlpha: 30,
      theme: "nova-light",
    },
    categories: [
      { category: [{ label: "100 m" }, { label: "Long jump" }, { label: "Shot put" }, { label: "High jump" }, { label: "400 m" }] },
    ],
    dataset: [
      { seriesName: "Record of 2018", data: [{ value: 963 }, { value: 1010 }, { value: 851 }, { value: 850 }, { value: 889 }] },
      { seriesName: "Record of 2015", data: [{ value: 1040 }, { value: 1030 }, { value: 760 }, { value: 813 }, { value: 1060 }] },
    ],
  },
}
```

You see two shapes over a grid, with a label at the end of each spoke. If a shape falls into the center at one spoke, its value is missing. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a radar chart

```js parts title="The parts of a radar chart" height=470
{
  type: "radar",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Two decathlon world records",
      yAxisMinValue: 600,
      yAxisMaxValue: 1100,
      showYAxisValues: 1,
      plotFillAlpha: 30,
      drawAnchors: 1,
      anchorAlpha: 100,
      anchorRadius: 4,
      radarSpikeColor: "#C9C3E6",
      paletteColors: "#8A6EFF,#F0722A",
    },
    categories: [
      { category: [{ label: "100 m" }, { label: "Long jump" }, { label: "Shot put" }, { label: "High jump" }, { label: "400 m" }] },
    ],
    dataset: [
      { seriesName: "Record of 2018", data: [{ value: 963 }, { value: 1010 }, { value: 851 }, { value: 850 }, { value: 889 }] },
      { seriesName: "Record of 2015", data: [{ value: 1040 }, { value: 1030 }, { value: 760 }, { value: 813 }, { value: 1060 }] },
    ],
  },
}
---
- 416,66 [Label](#the-data-of-a-radar-chart) The name of a measure, at the end of its spoke.
- 442,306 [Spoke](#the-data-of-a-radar-chart) One measure. Higher values sit further out.
- 342,112 [Scale](#the-scale-of-a-radar-chart) The numbers along the first spoke. All spokes share them.
- 292,298 [Grid](#style-the-grid-and-the-shapes) The web behind the shapes.
- 322,276 [Marker](#style-the-grid-and-the-shapes) The value of one shape on one spoke.
- 440,170 [Shape](#the-data-of-a-radar-chart) All values of a series, joined into one outline.
- 396,228 [Center](#the-scale-of-a-radar-chart) The lowest number of the scale, which isn't always zero.
- 226,414 [Legend](/docs/customization/legend) A click on a name hides its shape.
```

## Chart types

| Type | Draws |
| --- | --- |
| `radar` | One closed shape for each series |

## The data of a radar chart

`categories` holds the spokes, counterclockwise from the top. Each entry in `dataset` is one shape, with its values in the same order.

```js
categories: [{ category: [{ label: "100 m" }, { label: "Long jump" }, { label: "Shot put" }] }],
dataset: [
  { seriesName: "Record of 2018", data: [{ value: 963 }, { value: 1010 }, { value: 851 }] },
]
```

- Use at least three spokes. Five to ten work best.
- Give every spoke a value. The chart draws a missing value at the center, as if it were the lowest one.
- Put related measures next to each other. Their values then form one bulge in the shape.

### Bring different units together

All spokes of a radar chart share one scale, so seconds and kilograms don't fit together. Turn each measure into a score from 0 to 100 first, where 0 is the worst result in your data and 100 the best:

```js
const score = (value, worst, best) => (100 * (value - worst)) / (best - worst);
```

The function also works when lower is better, as with running times. Pass the slowest time as `worst` and the fastest as `best`.

## The scale of a radar chart

`yAxisMinValue` sets the number at the center and `yAxisMaxValue` the number at the rim. Press the buttons to change the number at the center.

```js example title="Where the scale starts" height=440 try="Center = yAxisMinValue: 0|400|600" try="Numbers on the scale = showYAxisValues: 0|1"
{
  type: "radar",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The decathlon record of 2018",
      subCaption: "Points scored in each event",
      yAxisMinValue: 0,
      yAxisMaxValue: 1100,
      showYAxisValues: 1,
      plotFillAlpha: 30,
      showLegend: 0,
      paletteColors: "#1FBD87",
    },
    categories: [
      {
        category: [
          { label: "100 m" }, { label: "Long jump" }, { label: "Shot put" }, { label: "High jump" }, { label: "400 m" },
          { label: "110 m hurdles" }, { label: "Discus" }, { label: "Pole vault" }, { label: "Javelin" }, { label: "1500 m" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Record of 2018",
        data: [
          { value: 963 }, { value: 1010 }, { value: 851 }, { value: 850 }, { value: 889 },
          { value: 1007 }, { value: 882 }, { value: 1051 }, { value: 918 }, { value: 705 },
        ],
      },
    ],
  },
}
```

With 0 at the center, all ten events look alike and the shape is almost a circle. A higher number brings out the differences, but it also makes them look larger than they are. Say in the subtitle where the scale starts.

If you show several radar charts next to each other, give all of them the same two numbers.

## Style the grid and the shapes

```settings radar
plotFillAlpha
showPlotBorder
plotBorderThickness
radarFillColor
radarBorderColor
radarSpikeColor
numDivLines
radarRadius
```

- `plotFillAlpha` fades the outline together with the fill, so `0` hides the shape.
- To make one shape paler than the others, set `alpha` on its series, such as `alpha: 30`.
- `drawAnchors: 1` with `anchorAlpha: 100` marks each value with a dot.
- `numDivLines` sets the number of grid lines. Four or five are enough to read a value roughly.
- `showValues: 1` prints the number at each value. With two shapes the numbers cover each other, so use the tooltip instead.

```js example title="A web with a colored background" height=460 try="Background = radarFillColor: #FFFFFF|#F1EEFF|#E9FAF3" try="Grid lines = numDivLines: 1|4|9" try="Dots = anchorAlpha: 0|100"
{
  type: "radar",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The decathlon record of 2015",
      subCaption: "Points in five events, from 600 at the center",
      yAxisMinValue: 600,
      yAxisMaxValue: 1100,
      numDivLines: 4,
      radarFillColor: "#F1EEFF",
      radarFillAlpha: 100,
      radarBorderColor: "#8A6EFF",
      radarSpikeColor: "#BDB2F2",
      plotFillAlpha: 45,
      drawAnchors: 1,
      anchorAlpha: 100,
      anchorRadius: 5,
      anchorBgColor: "#F0722A",
      showLegend: 0,
      paletteColors: "#F0722A",
    },
    categories: [
      { category: [{ label: "100 m" }, { label: "Long jump" }, { label: "Shot put" }, { label: "High jump" }, { label: "400 m" }] },
    ],
    dataset: [
      { seriesName: "Record of 2015", data: [{ value: 1040 }, { value: 1030 }, { value: 760 }, { value: 813 }, { value: 1060 }] },
    ],
  },
}
```

## Text of the tooltip

The tooltip of a radar chart shows the value with the names of its series and its measure. To write your own text, set `plotToolText`. The placeholders are those of every chart with several series, such as `$seriesName`. See [tooltips](/docs/customization/tooltips).

```js
plotToolText: "$seriesName: <b>$value points</b> in the $label",
```

## React to a click

The event `dataPlotClick` runs when a reader clicks a value. It works without visible dots too.

```js
events: {
  dataPlotClick(event, args) {
    console.log(args.datasetName, args.categoryLabel, args.dataValue);
  },
}
```

## Common problems

| What you see | What to do |
| --- | --- |
| All shapes look like circles | Start the scale higher with `yAxisMinValue`, and say so in the subtitle |
| The shape falls into the center | A value is missing. Give every spoke one |
| The shape isn't visible | `plotFillAlpha` is 0. Use a low number instead |
| One measure is much larger than the others | They have different units. Turn all of them into a score first |
| The lines cover each other | Draw one small radar chart for each thing, with the same scale |
| The chart is small | Long labels take the room. Shorten them, or set `radarRadius` |
| Readers compare the areas of the shapes | Tell them not to. The area changes with the order of the spokes, although the values stay the same |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Radar demo](/demos/charts/radar) The chart with its code in every framework.
- [Radar settings](/docs/api/settings/radar) Every setting, by the part of the chart it changes.
- [Multi-series charts](/docs/charts/multi-series) The same data as columns or bars, side by side.
- [Legend](/docs/customization/legend) Where the names of the shapes sit.
```
