---
title: Zoom scatter charts
description: Draw thousands of points and let readers drag a box around a cluster to look closer, then move around inside it.
---

A zoom scatter chart shows thousands of points, each placed by two numbers. Readers drag a box around some of the points to zoom in, and then move the view around.

The chart draws its points on a canvas, so it stays fast with far more points than a normal scatter chart. In exchange, you can style only whole groups of points, not single ones.

This page shows you how to build a zoom scatter chart, add a trend line and read the current view from your code.

```js example title="Asteroids" height=480 try="Trend through each group = showRegressionLine: 0|1" try="Dots keep their size = staticRadius: 0|1"
{
  type: "zoomscatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where the first asteroids orbit",
      subCaption: "1 AU is the distance from Earth to the Sun",
      xAxisName: "Distance from the Sun",
      yAxisName: "Tilt of the orbit",
      xNumberSuffix: " AU",
      yNumberSuffix: "°",
      showRegressionLine: 0,
      staticRadius: 0,
    },
    dataset: [
      {
        seriesName: "Main belt",
        data: [
          { x: 2.766, y: 10.59 }, { x: 2.77, y: 34.93 }, { x: 2.671, y: 12.99 }, { x: 2.361, y: 7.14 }, { x: 2.577, y: 5.36 }, { x: 2.426, y: 14.74 },
          { x: 2.386, y: 5.52 }, { x: 2.202, y: 5.89 }, { x: 2.387, y: 5.58 }, { x: 3.151, y: 3.83 }, { x: 2.452, y: 4.64 }, { x: 2.335, y: 8.37 },
          { x: 2.576, y: 16.53 }, { x: 2.588, y: 9.13 }, { x: 2.642, y: 11.76 }, { x: 2.926, y: 3.1 }, { x: 2.473, y: 5.6 }, { x: 2.296, y: 10.13 },
          { x: 2.442, y: 1.57 }, { x: 2.408, y: 0.71 }, { x: 2.434, y: 3.06 }, { x: 2.909, y: 13.7 }, { x: 2.629, y: 10.11 }, { x: 3.144, y: 0.74 },
          { x: 2.401, y: 21.6 }, { x: 2.655, y: 3.55 }, { x: 2.347, y: 1.58 }, { x: 2.778, y: 9.42 }, { x: 2.555, y: 6.08 }, { x: 2.365, y: 2.09 },
          { x: 3.162, y: 26.31 }, { x: 2.589, y: 5.52 }, { x: 2.871, y: 1.85 }, { x: 2.688, y: 5.5 }, { x: 3.004, y: 7.87 }, { x: 2.745, y: 18.37 },
          { x: 2.643, y: 3.07 }, { x: 2.743, y: 6.95 }, { x: 2.769, y: 10.38 }, { x: 2.268, y: 4.26 }, { x: 2.767, y: 15.73 }, { x: 2.445, y: 8.5 },
          { x: 2.204, y: 3.47 }, { x: 2.422, y: 3.71 }, { x: 2.723, y: 6.61 }, { x: 2.526, y: 2.35 }, { x: 2.879, y: 4.97 }, { x: 3.114, y: 6.56 },
          { x: 3.097, y: 3.2 }, { x: 2.651, y: 2.84 }, { x: 2.366, y: 9.97 }, { x: 3.094, y: 7.48 }, { x: 2.618, y: 5.18 }, { x: 2.71, y: 11.84 },
          { x: 2.758, y: 7.18 }, { x: 2.598, y: 8.08 }, { x: 3.156, y: 15.23 }, { x: 2.7, y: 5.07 }, { x: 2.713, y: 8.65 }, { x: 2.393, y: 3.6 },
          { x: 2.984, y: 18.21 }, { x: 3.129, y: 2.24 }, { x: 2.394, y: 5.77 }, { x: 2.68, y: 1.31 }, { x: 3.407, y: 3.57 }, { x: 2.647, y: 3.04 },
          { x: 2.421, y: 6.03 }, { x: 2.785, y: 7.96 }, { x: 2.977, y: 8.59 }, { x: 2.614, y: 11.6 }, { x: 2.754, y: 23.24 }, { x: 2.266, y: 5.42 },
          { x: 2.665, y: 2.37 }, { x: 2.782, y: 4.07 }, { x: 2.671, y: 5 }, { x: 3.408, y: 2.12 }, { x: 2.668, y: 2.42 }, { x: 2.623, y: 8.68 },
          { x: 2.444, y: 4.61 }, { x: 2.297, y: 8.67 }, { x: 2.852, y: 7.8 }, { x: 2.763, y: 2.83 }, { x: 2.431, y: 4.97 }, { x: 2.363, y: 9.31 },
          { x: 2.654, y: 11.96 }, { x: 3.103, y: 4.82 }, { x: 3.491, y: 10.85 }, { x: 2.766, y: 5.23 }, { x: 2.551, y: 16.12 }, { x: 3.141, y: 2.21 },
          { x: 2.589, y: 2.1 }, { x: 3.186, y: 9.92 }, { x: 2.753, y: 8.54 }, { x: 3.159, y: 7.97 }, { x: 3.065, y: 13.01 }, { x: 3.048, y: 15.98 },
        ],
      },
      {
        seriesName: "Mars-crossers",
        data: [
          { x: 2.612, y: 24.98 }, { x: 2.321, y: 23.2 }, { x: 2.594, y: 18.95 }, { x: 2.189, y: 8.75 }, { x: 2.616, y: 15.27 }, { x: 2.299, y: 4.06 },
          { x: 2.629, y: 15.71 }, { x: 2.395, y: 5.49 }, { x: 2.361, y: 8.38 }, { x: 2.228, y: 3.23 }, { x: 2.678, y: 15.31 }, { x: 1.947, y: 13.09 },
          { x: 2.326, y: 22.16 }, { x: 2.251, y: 2.73 }, { x: 2.263, y: 1.88 }, { x: 1.91, y: 25 }, { x: 2.227, y: 5.36 }, { x: 2.392, y: 21.05 },
        ],
      },
      {
        seriesName: "Near-Earth",
        data: [
          { x: 1.458, y: 10.83 }, { x: 2.637, y: 11.57 }, { x: 2.474, y: 9.4 }, { x: 2.664, y: 26.69 }, { x: 1.92, y: 11.87 }, { x: 1.078, y: 22.8 },
          { x: 2.195, y: 52.19 }, { x: 1.246, y: 13.34 }, { x: 1.863, y: 8.46 }, { x: 1.368, y: 9.38 }, { x: 1.471, y: 6.35 }, { x: 2.259, y: 18.38 },
          { x: 1.461, y: 22.22 }, { x: 1.08, y: 16.1 }, { x: 1.893, y: 41.21 }, { x: 2.545, y: 20.4 }, { x: 2.273, y: 12.88 }, { x: 2.149, y: 23.96 },
        ],
      },
      {
        seriesName: "Jupiter trojans",
        data: [
          { x: 5.216, y: 10.32 }, { x: 5.206, y: 22.06 }, { x: 5.277, y: 18.15 }, { x: 5.169, y: 4.52 }, { x: 5.211, y: 8.9 }, { x: 5.287, y: 21.75 },
          { x: 5.227, y: 3.14 }, { x: 5.24, y: 16.65 }, { x: 5.268, y: 6.93 }, { x: 5.255, y: 33.54 }, { x: 5.282, y: 18.03 }, { x: 5.229, y: 20.45 },
          { x: 5.154, y: 28.48 }, { x: 5.198, y: 5.65 }, { x: 5.141, y: 6.1 }, { x: 5.136, y: 26.9 }, { x: 5.313, y: 16.75 }, { x: 5.169, y: 3.97 },
        ],
      },
    ],
  },
  events: {
    zoomedIn(event, args) {
      console.log("Distance", args.startX.toFixed(2), "to", args.endX.toFixed(2));
      console.log("Tilt", args.startY.toFixed(1), "to", args.endY.toFixed(1));
    },
    zoomReset() {
      console.log("Showing everything again");
    },
  },
}
```

Drag a box around some dots to zoom in. After that, a drag moves the view, and the buttons at the top right go back. Most of these asteroids are between 2.2 and 3.2 times as far from the Sun as Earth is. The [demo](/demos/charts/zoom-scatter) draws 2,000 of them.

## When to use a zoom scatter chart

Use a zoom scatter chart when each item has two numbers and there are too many items for a normal scatter chart.

| Your data | Use instead |
| --- | --- |
| Up to a few hundred points | A [scatter chart](/docs/charts/scatter-and-bubble), where each point can have its own color and label |
| Points that readers select for your code | A [select scatter chart](/docs/charts/select-scatter) |
| Long series in time | A [zoom line chart](/docs/charts/zoom-line) |
| Counts in a grid | A [heat map](/docs/charts/heat-map) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/installation). The zoom scatter chart is in the module `fusioncharts/zoomscatter`, which you load after the main one.

## Build a zoom scatter chart

1. **Set the type** to `zoomscatter`.
2. **Add the groups.** Each entry in `dataset` is a group with a `seriesName` and a `color`.
3. **Add the points.** Each entry in the `data` of a group has an `x` and a `y`.
4. **Set the size of the dots** with `anchorRadius` on the group. The default is very small, because the chart expects many points.
5. **Name the axes** with `xAxisName` and `yAxisName`. No labels explain the numbers.

```js program title="A first zoom scatter chart"
{
  type: "zoomscatter",
  dataSource: {
    chart: {
      caption: "Where the first asteroids orbit",
      xAxisName: "Distance from the Sun, in astronomical units",
      yAxisName: "Tilt of the orbit, in degrees",
      theme: "nova-light",
    },
    dataset: [
      {
        seriesName: "Main belt",
        color: "#8A6EFF",
        anchorRadius: 4,
        data: [
          { x: 2.766, y: 10.59 }, { x: 2.77, y: 34.93 }, { x: 2.671, y: 12.99 }, { x: 2.361, y: 7.14 }, { x: 2.577, y: 5.36 }, { x: 2.426, y: 14.74 },
          { x: 2.386, y: 5.52 }, { x: 2.202, y: 5.89 }, { x: 2.387, y: 5.58 }, { x: 3.151, y: 3.83 }, { x: 2.452, y: 4.64 }, { x: 2.335, y: 8.37 },
          { x: 2.576, y: 16.53 }, { x: 2.588, y: 9.13 }, { x: 2.642, y: 11.76 }, { x: 2.926, y: 3.1 }, { x: 2.473, y: 5.6 }, { x: 2.296, y: 10.13 },
        ],
      },
      {
        seriesName: "Mars-crossers",
        color: "#F0722A",
        anchorRadius: 4,
        data: [
          { x: 2.612, y: 24.98 }, { x: 2.321, y: 23.2 }, { x: 2.594, y: 18.95 }, { x: 2.189, y: 8.75 }, { x: 2.616, y: 15.27 }, { x: 2.299, y: 4.06 },
          { x: 2.629, y: 15.71 }, { x: 2.395, y: 5.49 }, { x: 2.361, y: 8.38 }, { x: 2.228, y: 3.23 }, { x: 2.678, y: 15.31 }, { x: 1.947, y: 13.09 },
        ],
      },
    ],
  },
}
```

You see the points in the colors of their groups, with buttons at the top right. Drag a box around some of them to check the zoom. If the box says "Chart type not supported", load `fusioncharts/zoomscatter`.

## The parts of a zoom scatter chart

```js parts title="The parts of a zoom scatter chart" height=470
{
  type: "zoomscatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where the first asteroids orbit",
      xAxisName: "Distance from the Sun",
      yAxisName: "Tilt of the orbit",
      xNumberSuffix: " AU",
      yNumberSuffix: "°",
    },
    dataset: [
      {
        seriesName: "Main belt",
        color: "#8A6EFF",
        anchorRadius: 4,
        data: [
          { x: 2.766, y: 10.59 }, { x: 2.77, y: 34.93 }, { x: 2.671, y: 12.99 }, { x: 2.361, y: 7.14 }, { x: 2.577, y: 5.36 }, { x: 2.426, y: 14.74 },
          { x: 2.386, y: 5.52 }, { x: 2.202, y: 5.89 }, { x: 2.387, y: 5.58 }, { x: 3.151, y: 3.83 }, { x: 2.452, y: 4.64 }, { x: 2.335, y: 8.37 },
          { x: 2.576, y: 16.53 }, { x: 2.588, y: 9.13 }, { x: 2.642, y: 11.76 }, { x: 2.926, y: 3.1 }, { x: 2.473, y: 5.6 }, { x: 2.296, y: 10.13 },
          { x: 2.442, y: 1.57 }, { x: 2.408, y: 0.71 }, { x: 2.434, y: 3.06 }, { x: 2.909, y: 13.7 }, { x: 2.629, y: 10.11 }, { x: 3.144, y: 0.74 },
          { x: 2.401, y: 21.6 }, { x: 2.655, y: 3.55 }, { x: 2.347, y: 1.58 }, { x: 2.778, y: 9.42 }, { x: 2.555, y: 6.08 }, { x: 2.365, y: 2.09 },
          { x: 3.162, y: 26.31 }, { x: 2.589, y: 5.52 }, { x: 2.871, y: 1.85 }, { x: 2.688, y: 5.5 }, { x: 3.004, y: 7.87 }, { x: 2.745, y: 18.37 },
          { x: 2.643, y: 3.07 }, { x: 2.743, y: 6.95 }, { x: 2.769, y: 10.38 }, { x: 2.268, y: 4.26 }, { x: 2.767, y: 15.73 }, { x: 2.445, y: 8.5 },
          { x: 2.204, y: 3.47 }, { x: 2.422, y: 3.71 }, { x: 2.723, y: 6.61 }, { x: 2.526, y: 2.35 }, { x: 2.879, y: 4.97 }, { x: 3.114, y: 6.56 },
          { x: 3.097, y: 3.2 }, { x: 2.651, y: 2.84 }, { x: 2.366, y: 9.97 }, { x: 3.094, y: 7.48 }, { x: 2.618, y: 5.18 }, { x: 2.71, y: 11.84 },
          { x: 2.758, y: 7.18 }, { x: 2.598, y: 8.08 }, { x: 3.156, y: 15.23 }, { x: 2.7, y: 5.07 }, { x: 2.713, y: 8.65 }, { x: 2.393, y: 3.6 },
          { x: 2.984, y: 18.21 }, { x: 3.129, y: 2.24 }, { x: 2.394, y: 5.77 }, { x: 2.68, y: 1.31 }, { x: 3.407, y: 3.57 }, { x: 2.647, y: 3.04 },
          { x: 2.421, y: 6.03 }, { x: 2.785, y: 7.96 }, { x: 2.977, y: 8.59 }, { x: 2.614, y: 11.6 }, { x: 2.754, y: 23.24 }, { x: 2.266, y: 5.42 },
          { x: 2.665, y: 2.37 }, { x: 2.782, y: 4.07 }, { x: 2.671, y: 5 }, { x: 3.408, y: 2.12 }, { x: 2.668, y: 2.42 }, { x: 2.623, y: 8.68 },
          { x: 2.444, y: 4.61 }, { x: 2.297, y: 8.67 }, { x: 2.852, y: 7.8 }, { x: 2.763, y: 2.83 }, { x: 2.431, y: 4.97 }, { x: 2.363, y: 9.31 },
          { x: 2.654, y: 11.96 }, { x: 3.103, y: 4.82 }, { x: 3.491, y: 10.85 }, { x: 2.766, y: 5.23 }, { x: 2.551, y: 16.12 }, { x: 3.141, y: 2.21 },
          { x: 2.589, y: 2.1 }, { x: 3.186, y: 9.92 }, { x: 2.753, y: 8.54 }, { x: 3.159, y: 7.97 }, { x: 3.065, y: 13.01 }, { x: 3.048, y: 15.98 },
        ],
      },
      {
        seriesName: "Mars-crossers",
        color: "#F0722A",
        anchorRadius: 4,
        showRegressionLine: 1,
        regressionLineColor: "#F0722A",
        regressionLineThickness: 2,
        data: [
          { x: 2.612, y: 24.98 }, { x: 2.321, y: 23.2 }, { x: 2.594, y: 18.95 }, { x: 2.189, y: 8.75 }, { x: 2.616, y: 15.27 }, { x: 2.299, y: 4.06 },
          { x: 2.629, y: 15.71 }, { x: 2.395, y: 5.49 }, { x: 2.361, y: 8.38 }, { x: 2.228, y: 3.23 }, { x: 2.678, y: 15.31 }, { x: 1.947, y: 13.09 },
          { x: 2.326, y: 22.16 }, { x: 2.251, y: 2.73 }, { x: 2.263, y: 1.88 }, { x: 1.91, y: 25 }, { x: 2.227, y: 5.36 }, { x: 2.392, y: 21.05 },
        ],
      },
    ],
  },
}
---
- 430,98 [Dot](#the-data-of-a-zoom-scatter-chart) One item, placed by its two numbers.
- 240,254 [Trend line](#show-a-trend) The straight line that fits a group best.
- 656,44 [Zoom in and out](#move-around) Zoom one step, with the center in place.
- 689,44 [Reset](#move-around) Shows everything again.
- 722,44 [Box or hand](#move-around) Switches between drawing a box and moving the view.
- 92,131 [Y-axis](/docs/customization/axes) The scale of the second number.
- 280,414 [Legend](/docs/customization/legend) A click on a name hides the group.
```

## Chart types

| Type | Draws |
| --- | --- |
| `zoomscatter` | Dots in one or more groups, with zooming and moving |

## The data of a zoom scatter chart

Each entry in `dataset` is one group. Each point in it has an `x` and a `y`.

```js
dataset: [
  { seriesName: "Main belt", data: [{ x: 2.766, y: 10.59 }, { x: 2.77, y: 34.93 }] },
]
```

A point has no other settings. Color and size belong to the whole group:

```settings zoomscatter dataset
seriesName
color
anchorRadius
alpha
showRegressionLine
drawLine
visible
```

- To make one point stand out, put it into a group of its own with a larger `anchorRadius`.
- With many points, set a low `alpha`. Where dots cover each other, the color gets stronger and shows where most points are.

## Move around

A drag on the chart does one of two things. At first it draws a box to zoom into. After the first zoom it moves the view. The buttons at the top right, from left to right:

| Button | Effect |
| --- | --- |
| Zoom in | Goes one step closer, around the center of the view |
| Zoom out | Goes one step back |
| Reset | Shows everything again |
| Select | Turns a drag into a box to zoom into |
| Hand | Turns a drag into a move |

These settings change the behavior:

```settings zoomscatter
maxZoomLimit
staticRadius
toolbarPosition
```

- `staticRadius: 1` keeps the size of the dots. By default they grow as the reader zooms in.
- `toolbarPosition: "TL"` moves the buttons to the top left.

A zoom scatter chart has no methods for zooming, such as `zoomTo`. Only the reader can change the view.

## Show a trend

`showRegressionLine: 1` draws the straight line that runs closest to all points of a group. Set it in `chart` for every group, or on one entry of `dataset` for that group.

The next chart shows penguins. It also uses quadrants, which divide the chart into four fields.

```js example title="Longer flippers, heavier birds" height=480 try="Trend = showRegressionLine: 0|1" try="Four fields = drawQuadrant: 0|1" try="Predict = showYOnX: 1|0"
{
  type: "zoomscatter",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Flippers and weight of two kinds of penguin",
      xAxisName: "Flipper length in millimeters",
      yAxisName: "Body mass in grams",
      formatNumberScale: 0,
      yAxisMinValue: 2500,
      yAxisMaxValue: 6500,
      showRegressionLine: 1,
      showYOnX: 1,
      regressionLineThickness: 2,
      drawQuadrant: 1,
      quadrantXVal: 205,
      quadrantYVal: 4500,
      quadrantLineColor: "#8A90A6",
      quadrantLineDashed: 1,
    },
    dataset: [
      {
        seriesName: "Chinstrap",
        color: "#F0507A",
        regressionLineColor: "#F0507A",
        anchorRadius: 4,
        data: [
          { x: 192, y: 3500 }, { x: 196, y: 3900 }, { x: 193, y: 3650 }, { x: 188, y: 3525 }, { x: 197, y: 3725 }, { x: 198, y: 3950 },
          { x: 178, y: 3250 }, { x: 197, y: 3750 }, { x: 195, y: 4150 }, { x: 198, y: 3700 }, { x: 193, y: 3800 }, { x: 194, y: 3775 },
          { x: 185, y: 3700 }, { x: 201, y: 4050 }, { x: 190, y: 3575 }, { x: 201, y: 4050 }, { x: 197, y: 3300 }, { x: 181, y: 3700 },
          { x: 190, y: 3450 }, { x: 195, y: 4400 }, { x: 181, y: 3600 }, { x: 191, y: 3400 }, { x: 187, y: 2900 }, { x: 193, y: 3800 },
          { x: 195, y: 3300 }, { x: 197, y: 4150 }, { x: 200, y: 3400 }, { x: 200, y: 3800 }, { x: 191, y: 3700 }, { x: 205, y: 4550 },
          { x: 187, y: 3200 }, { x: 201, y: 4300 }, { x: 187, y: 3350 }, { x: 203, y: 4100 }, { x: 195, y: 3600 }, { x: 199, y: 3900 },
          { x: 195, y: 3850 }, { x: 210, y: 4800 }, { x: 192, y: 2700 }, { x: 205, y: 4500 }, { x: 210, y: 3950 }, { x: 187, y: 3650 },
          { x: 196, y: 3550 }, { x: 196, y: 3500 }, { x: 196, y: 3675 }, { x: 201, y: 4450 }, { x: 190, y: 3400 }, { x: 212, y: 4300 },
          { x: 187, y: 3250 }, { x: 198, y: 3675 }, { x: 199, y: 3325 }, { x: 201, y: 3950 }, { x: 193, y: 3600 }, { x: 203, y: 4050 },
          { x: 187, y: 3350 }, { x: 197, y: 3450 }, { x: 191, y: 3250 }, { x: 203, y: 4050 }, { x: 202, y: 3800 }, { x: 194, y: 3525 },
          { x: 206, y: 3950 }, { x: 189, y: 3650 }, { x: 195, y: 3650 }, { x: 207, y: 4000 }, { x: 202, y: 3400 }, { x: 193, y: 3775 },
          { x: 210, y: 4100 }, { x: 198, y: 3775 },
        ],
      },
      {
        seriesName: "Gentoo",
        color: "#3E92F0",
        regressionLineColor: "#3E92F0",
        anchorRadius: 4,
        data: [
          { x: 211, y: 4500 }, { x: 230, y: 5700 }, { x: 210, y: 4450 }, { x: 218, y: 5700 }, { x: 215, y: 5400 }, { x: 210, y: 4550 },
          { x: 211, y: 4800 }, { x: 219, y: 5200 }, { x: 209, y: 4400 }, { x: 215, y: 5150 }, { x: 214, y: 4650 }, { x: 216, y: 5550 },
          { x: 214, y: 4650 }, { x: 213, y: 5850 }, { x: 210, y: 4200 }, { x: 217, y: 5850 }, { x: 210, y: 4150 }, { x: 221, y: 6300 },
          { x: 209, y: 4800 }, { x: 222, y: 5350 }, { x: 218, y: 5700 }, { x: 215, y: 5000 }, { x: 213, y: 4400 }, { x: 215, y: 5050 },
          { x: 215, y: 5000 }, { x: 215, y: 5100 }, { x: 216, y: 4100 }, { x: 215, y: 5650 }, { x: 210, y: 4600 }, { x: 220, y: 5550 },
          { x: 222, y: 5250 }, { x: 209, y: 4700 }, { x: 207, y: 5050 }, { x: 230, y: 6050 }, { x: 220, y: 5150 }, { x: 220, y: 5400 },
          { x: 213, y: 4950 }, { x: 219, y: 5250 }, { x: 208, y: 4350 }, { x: 208, y: 5350 }, { x: 208, y: 3950 }, { x: 225, y: 5700 },
          { x: 210, y: 4300 }, { x: 216, y: 4750 }, { x: 222, y: 5550 }, { x: 217, y: 4900 }, { x: 210, y: 4200 }, { x: 225, y: 5400 },
          { x: 213, y: 5100 }, { x: 215, y: 5300 }, { x: 210, y: 4850 }, { x: 220, y: 5300 }, { x: 210, y: 4400 }, { x: 225, y: 5000 },
          { x: 217, y: 4900 }, { x: 220, y: 5050 }, { x: 208, y: 4300 }, { x: 220, y: 5000 }, { x: 208, y: 4450 }, { x: 224, y: 5550 },
          { x: 208, y: 4200 }, { x: 221, y: 5300 }, { x: 214, y: 4400 }, { x: 231, y: 5650 }, { x: 219, y: 4700 }, { x: 230, y: 5700 },
          { x: 214, y: 4650 }, { x: 229, y: 5800 }, { x: 220, y: 4700 }, { x: 223, y: 5550 }, { x: 216, y: 4750 }, { x: 221, y: 5000 },
          { x: 221, y: 5100 }, { x: 217, y: 5200 }, { x: 216, y: 4700 }, { x: 230, y: 5800 }, { x: 209, y: 4600 }, { x: 220, y: 6000 },
          { x: 215, y: 4750 }, { x: 223, y: 5950 }, { x: 212, y: 4625 }, { x: 221, y: 5450 }, { x: 212, y: 4725 }, { x: 224, y: 5350 },
          { x: 212, y: 4750 }, { x: 228, y: 5600 }, { x: 218, y: 4600 }, { x: 218, y: 5300 }, { x: 212, y: 4875 }, { x: 230, y: 5550 },
          { x: 218, y: 4950 }, { x: 228, y: 5400 }, { x: 212, y: 4750 }, { x: 224, y: 5650 }, { x: 214, y: 4850 }, { x: 226, y: 5200 },
          { x: 216, y: 4925 }, { x: 222, y: 4875 }, { x: 203, y: 4625 }, { x: 225, y: 5250 }, { x: 219, y: 4850 }, { x: 228, y: 5600 },
          { x: 215, y: 4975 }, { x: 228, y: 5500 }, { x: 216, y: 4725 }, { x: 215, y: 5500 }, { x: 210, y: 4700 }, { x: 219, y: 5500 },
          { x: 208, y: 4575 }, { x: 209, y: 5500 }, { x: 216, y: 5000 }, { x: 229, y: 5950 }, { x: 213, y: 4650 }, { x: 230, y: 5500 },
          { x: 217, y: 4375 }, { x: 230, y: 5850 }, { x: 217, y: 4875 }, { x: 222, y: 6000 }, { x: 214, y: 4925 }, { x: 215, y: 4850 },
          { x: 222, y: 5750 }, { x: 212, y: 5200 }, { x: 213, y: 5400 },
        ],
      },
    ],
  },
}
```

In both kinds, longer flippers go with more weight. Most gentoos are in the upper right field, and nearly all chinstraps are in the lower left.

By default the line predicts `y` from `x`, here the weight from the flipper. `showYOnX: 0` predicts `x` from `y`, which gives another slope.

> [!NOTE]
> The chart always draws a trend line, even through points without any trend. Check how close the dots are to the line before you rely on it.

## React to a zoom

These events run when the view changes:

| Event | Runs when the reader |
| --- | --- |
| `zoomedIn` | Zooms in, by dragging or with the button |
| `zoomedOut` | Goes back a step |
| `zoomReset` | Shows everything again |
| `zoomed` | Does any of these |
| `zoomModeChanged` | Switches between zooming and moving. `panModeActive` says which |

The first four events pass the edges of the view, in the numbers of your data:

| Value | Holds |
| --- | --- |
| `startX`, `endX` | The left and right edge |
| `startY`, `endY` | The bottom and top edge |

Use the edges to filter your own list, for example for a table next to the chart:

```js
events: {
p.x >= view.startX && p.x <= view.endX && p.y >= view.startY && p.y <= view.endY,
    );
    showRows(inView); =>   zoomed(event, view) {
    const inView = points
      .filter((p) => p.x >= view.startX && p.x <= view.endX)
      .filter((p) => p.y >= view.startY && p.y <= view.endY);
    showRows(inView); => p.x >= view.startX && p.x <= view.endX && p.y >= view.startY && p.y <= view.endY,
    );
    showRows(inView);
  },
}
```

The events also pass `startIndex` and `startLabel`. They describe the labels on the axis, not your points, so use the edges instead.

The event `dataPlotClick` runs when a reader clicks a dot, and passes its `x` and `y`.

## Text of the tooltip

Set `plotToolText` to write your own text. `$xDataValue` and `$yDataValue` print the two numbers with their units, and `$seriesName` prints the group. `$name` doesn't work on this chart. See [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| Very small dots | Set `anchorRadius` on every group. Three to five works for a few hundred points |
| Dots that cover each other | Lower `alpha`, or make the dots smaller |
| A point ignores its color | Points have no settings. Put the point into a group of its own |
| `zoomTo` is not a function | This chart has no methods for zooming. The [zoom line chart](/docs/charts/zoom-line) has them |
| Readers can't get back to the full view | The buttons are the only way back. Don't cover them with a title or a menu |
| The page takes long to load | The data is large. See [performance](/docs/advanced/performance) |
| "Chart type not supported" | Load `fusioncharts/zoomscatter` |

## Related

```tiles
- [Zoom scatter demo](/demos/charts/zoom-scatter) 2,000 asteroids, with the code in every framework.
- [All zoom scatter settings](/docs/api/settings/zoomscatter) Every setting, by the part of the chart it changes.
- [Scatter and bubble](/docs/charts/scatter-and-bubble) Trends, quadrants and axis labels.
- [Performance](/docs/advanced/performance) Keep large charts quick.
```
