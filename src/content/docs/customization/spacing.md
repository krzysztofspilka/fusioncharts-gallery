---
title: Spacing
line: Set the space around and inside a chart
search: Chart margins, padding and column gaps
description: Set the space around a chart, between its parts and between its columns, and line up several charts on a page.
---

Change the space around a chart and between its parts. You can also line up several charts under each other.

A chart sets its own spacing, and most charts need no change. Change it in these cases:

- The parts of the chart are too close together.
- The chart is in a small card and wastes space.
- Two charts under each other don't line up.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. All settings here go into `chart`, inside `dataSource`.

## How margins and paddings differ

Settings with `Margin` in the name set the space around the chart. Settings with `Padding` set the space between two parts of it. All are in pixels.

```js example title="Triathlon formats" height=440 try="Sides = chartLeftMargin: 0|24|80" try="Under the title = captionPadding: 0|16|50" try="Above the legend = legendPadding: 0|16|40"
{
  type: "stackedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How far each triathlon goes",
      numberSuffix: " km",
      chartLeftMargin: 24,
      captionPadding: 16,
      legendPadding: 16,
    },
    categories: [
      { category: [{ label: "Sprint" }, { label: "Olympic" }, { label: "Middle" }, { label: "Long" }] },
    ],
    dataset: [
      { seriesName: "Swim", data: [{ value: 0.75 }, { value: 1.5 }, { value: 1.9 }, { value: 4 }] },
      { seriesName: "Bike", data: [{ value: 20 }, { value: 40 }, { value: 90 }, { value: 120 }] },
      { seriesName: "Run", data: [{ value: 5 }, { value: 10 }, { value: 20 }, { value: 30 }] },
    ],
  },
}
```

Press "50" for "Under the title", and the bars get thinner. The size of the chart stays the same, so more space leaves less for the data. In a small chart, make the gaps smaller.

## Find the setting for a gap

This picture names the gaps. They are wider than usual here, so you can see each one:

```js parts title="The gaps in a chart" height=520
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How far each triathlon goes",
      subCaption: "Kilometers for each part",
      xAxisName: "Format",
      yAxisName: "Kilometers",
      showValues: 0,
      chartLeftMargin: 32,
      captionPadding: 36,
      yAxisNamePadding: 30,
      yAxisValuesPadding: 30,
      labelPadding: 30,
      xAxisNamePadding: 30,
      legendPadding: 36,
      plotSpacePercent: 45,
    },
    categories: [
      { category: [{ label: "Sprint" }, { label: "Olympic" }, { label: "Middle" }, { label: "Long" }] },
    ],
    dataset: [
      { seriesName: "Swim", data: [{ value: 0.75 }, { value: 1.5 }, { value: 1.9 }, { value: 4 }] },
      { seriesName: "Bike", data: [{ value: 20 }, { value: 40 }, { value: 90 }, { value: 120 }] },
      { seriesName: "Run", data: [{ value: 5 }, { value: 10 }, { value: 20 }, { value: 30 }] },
    ],
  },
}
---
- 432,81 **captionPadding** Between the titles and the data.
- 16,300 **chartLeftMargin** From the edge of the chart to its first part. Each side has one.
- 64,210 **yAxisNamePadding** Between the name of the axis and its numbers.
- 114,210 **yAxisValuesPadding** Between the numbers and the data.
- 281,290 **plotSpacePercent** Between the columns, in percent.
- 500,337 **labelPadding** Between the axis line and the labels.
- 432,382 **xAxisNamePadding** Between the labels and the name of the axis.
- 432,436 **legendPadding** Between the chart and the legend.
```

This table has the same settings and a few more:

| Space | Setting |
| --- | --- |
| Left and right of the whole chart | `chartLeftMargin` and `chartRightMargin` |
| Above and below the whole chart | `chartTopMargin` and `chartBottomMargin` |
| Between the title and the chart | `captionPadding` |
| Between an axis and its title | `xAxisNamePadding` and `yAxisNamePadding` |
| Between the axis line and its numbers | `yAxisValuesPadding` |
| Between the axis line and the labels | `labelPadding` |
| Between a column or point and its value | `valuePadding` |
| Between the chart and the legend | `legendPadding` |
| Between the first point and the edge | `canvasPadding` |
| Between columns | `plotSpacePercent`, in percent |

The Nova themes leave 24 pixels around the chart. In a small card, set the four margins to `8`.

## Keep the first and last point off the edge

The canvas is the area between the axes. Lines and areas start at its edge. `canvasPadding` moves the first and the last point inward, and it gives long labels more room.

```js example title="How far away is Venus?" height=360 try="At both ends = canvasPadding: 0|30|80"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Venus comes closer during 2026",
      subCaption: "Distance from Earth, in millions of kilometers",
      canvasPadding: 30,
      showValues: 1,
      anchorAlpha: 100,
      yAxisMaxValue: 300,
      paletteColors: "#F0722A",
    },
    data: [
      { label: "Jan", value: 255.8 },
      { label: "Mar", value: 247.9 },
      { label: "May", value: 215.2 },
      { label: "Jul", value: 156 },
      { label: "Sep", value: 82.9 },
      { label: "Nov", value: 41.9 },
    ],
  },
}
```

Press "0", and the line touches both sides. Use `0` for an area chart. For a line with markers or values, use about 30 pixels.

### Make room on one side

Four settings add space on one side of the canvas only. They are named after the side, such as `canvasLeftPadding` and `canvasTopPadding`. Use them on bubble charts, where a large bubble near the edge is cut off:

```js example title="The Great Lakes" height=420 try="Room above = canvasTopPadding: 0|50"
{
  type: "bubble",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The Great Lakes",
      subCaption: "Bubble size shows the volume of water",
      xAxisName: "Surface",
      yAxisName: "Deepest point",
      xNumberSuffix: " km²",
      yNumberSuffix: " m",
      yAxisMaxValue: 450,
      numDivLines: 2,
      xAxisMinValue: 0,
      xAxisMaxValue: 100000,
      canvasTopPadding: 50,
      chartRightMargin: 40,
      bubbleScale: 1.5,
      minBubbleRadius: 6,
      showValues: 1,
      showLegend: 0,
      plotToolText: "<b>Lake $name</b>{br}Water: $zValue km³",
    },
    dataset: [
      {
        data: [
          { name: "Superior", x: 82100, y: 406, z: 12100, color: "#3E92F0" },
          { name: "Michigan", x: 57800, y: 282, z: 4920, color: "#1FBD87" },
          { name: "Huron", x: 59600, y: 229, z: 3540, color: "#F0722A" },
          { name: "Erie", x: 25700, y: 64, z: 484, color: "#F0507A" },
          { name: "Ontario", x: 18960, y: 244, z: 1640, color: "#8A6EFF" },
        ],
      },
    ],
  },
}
```

Lake Superior is 406 meters deep, and the axis ends at 450. With `0`, the top of its bubble is missing. With `50`, the bubble is complete, and the numbers of the axis stay the same.

## Line up charts under each other

`canvasLeftMargin` sets the distance from the edge of the chart to the canvas. Give two charts the same number, and their columns start at the same place. Without it, a chart with `1,000,000` on the axis starts further right than one with `10`.

```js
const aligned = { canvasLeftMargin: 80, canvasRightMargin: 24 };

const visits = { chart: { caption: "Visits", ...aligned }, data: visitsData };
const orders = { chart: { caption: "Orders", ...aligned }, data: ordersData };
```

The two charts now start at the same distance from the left. Choose a number large enough for the longest text on the axis. If the text needs more space, the chart takes it, and the charts no longer line up.

For charts side by side, use `canvasTopMargin` and `canvasBottomMargin` in the same way. [Dashboards](/docs/dashboards/overview) has more about pages with several charts.

## Common problems

| What you see | What to do |
| --- | --- |
| Too much empty space in a small card | Set the four `chart…Margin` settings to `8` or less |
| The first or last value is cut off | Raise `canvasPadding` |
| A bubble is cut off at the top | Raise `canvasTopPadding`, or set a higher `yAxisMaxValue` |
| Two charts still don't line up | Raise `canvasLeftMargin` in both, until the longest number fits |
| The columns are too thin or too wide | Change `plotSpacePercent` |
| The bars got too small | Lower the margins and paddings, or make the chart taller |

## All spacing settings

```settings mscolumn2d
chartLeftMargin
chartRightMargin
chartTopMargin
chartBottomMargin
captionPadding
xAxisNamePadding
yAxisNamePadding
yAxisValuesPadding
labelPadding
valuePadding
canvasPadding
canvasLeftPadding
canvasRightPadding
canvasTopPadding
canvasBottomPadding
canvasLeftMargin
canvasRightMargin
canvasTopMargin
canvasBottomMargin
legendPadding
plotSpacePercent
```

## Related

```tiles
- [Size and responsive charts](/docs/customization/size) Make a chart follow the width of your page.
- [Columns, lines and markers](/docs/customization/columns-lines-and-markers) Make columns wide or narrow.
- [Labels](/docs/customization/labels) Turn, wrap or skip labels when there isn't room.
```
