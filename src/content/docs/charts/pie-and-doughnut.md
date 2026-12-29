---
title: Pie and doughnut charts
line: Show the parts of one whole
search: Pie and doughnut charts in JavaScript
description: Show the parts of one whole as slices with percentages. Includes a label in the center, slices that slide out and labels that fit.
---

A pie chart splits one whole into slices. The larger a part is, the larger its slice. A doughnut chart is a pie with a hole in the middle, where you can write a total or the name of the slice under the pointer.

Use a pie or a doughnut to show that one part of a whole is large or small, with two to six parts in all. Don't use either one for parts that are close in size. Use [bars](/docs/charts/column-and-bar) there, because people compare lengths better than angles.

The chart below splits Earth's crust into five parts. Switch between the four types, which all read the same data.

```js example title="What Earth's crust is made of" try="Chart = type: pie2d|doughnut2d|pie3d|doughnut3d" try="Legend = showLegend: 0|1"
{
  type: "pie2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What Earth's crust is made of",
      subCaption: "Share of its mass",
      numberSuffix: "%",
      showLegend: 0,
    },
    data: [
      { label: "Oxygen", value: 46.6 },
      { label: "Silicon", value: 27.7 },
      { label: "Aluminum", value: 8.1 },
      { label: "Iron", value: 5 },
      { label: "All others", value: 12.6 },
    ],
  },
}
```

You pass names and amounts in `data`, and the chart works out the percentages. Click a slice, and it slides out of the circle.

## When to use a pie or doughnut chart

| Your data | Use |
| --- | --- |
| Two to six parts of one whole | A pie, or a doughnut if you want text in the middle |
| Parts that are close in size | [Bars](/docs/charts/column-and-bar) |
| More than about six parts | Bars, sorted from large to small |
| The same whole at several times or places | [Stacked columns](/docs/charts/stacked) at 100% |
| Parts that have parts of their own | A [sunburst](/docs/charts/sunburst) |
| Numbers that don't add up to a whole | [Columns](/docs/charts/column-and-bar) |

## Build a pie chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). Pie and doughnut charts are in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `pie2d`, or to `doughnut2d` for a chart with a hole.
2. Add a list called `data` to `dataSource`. Give each entry a `label` and a `value`. Send amounts, not percentages.
3. Sort the list from large to small, and put "Other" last.
4. In `dataSource.chart`, set a `caption` that names the whole.
5. Add the unit of the amounts with `numberPrefix` or `numberSuffix`. The tooltip shows it.
6. Set `theme` to `nova-light`. The theme sets the look of the whole chart.

This program follows the six steps:

```js program title="A first pie chart"
{
  type: "pie2d",
  dataSource: {
    chart: {
      caption: "The plays in Shakespeare's First Folio",
      numberSuffix: " plays",
      theme: "nova-light",
    },
    data: [
      { label: "Comedies", value: 14 },
      { label: "Tragedies", value: 12 },
      { label: "Histories", value: 10 },
    ],
  },
}
```

You should see three slices with the labels 38.89%, 33.33% and 27.78%. To round them, set `decimals` to `0`. If you see a message in place of the slices, look it up under [common problems](#common-problems).

## The parts of a doughnut chart

A pie chart has all of these parts but the center label.

```js parts title="The parts of a doughnut chart"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The salt in the sea",
      subCaption: "In one kilogram of seawater",
      numberSuffix: " g",
      defaultCenterLabel: "35 g",
      doughnutRadius: "55%",
      startingAngle: 30,
      slicingDistance: 14,
      showLegend: 1,
    },
    data: [
      { label: "Chloride", value: 19.4 },
      { label: "Sodium", value: 10.8 },
      { label: "Sulfate", value: 2.7, isSliced: 1 },
      { label: "Others", value: 2.1 },
    ],
  },
}
---
- 473,35 [Caption](/docs/customization/titles) The heading. It names the whole that is split.
- 278,56 [Subcaption](/docs/customization/titles) A second line for the unit, the period or the source.
- 306,190 **Slice** One entry of your data. Its angle is its share of the whole.
- 493,250 [Slice pulled out](#pull-a-slice-out) It stands apart to catch the eye. A click does the same.
- 380,246 [Center label](#write-a-label-in-the-center-of-a-doughnut) Your own text in the hole. Doughnuts only.
- 625,231 [Label](#make-the-labels-fit) The name of a slice and its percentage.
- 395,334 [Connecting line](#make-the-labels-fit) It leads from a label to its slice.
- 664,389 [Legend](/docs/customization/legend) The names, colors and percentages once more. A click moves the slice.
```

## Pie and doughnut chart types

| Type | Draws |
| --- | --- |
| `pie2d` | A pie |
| `pie3d` | A pie with depth |
| `doughnut2d` | A pie with a hole |
| `doughnut3d` | A doughnut with depth |

In the 3D types, slices at the front look larger than slices at the back. Use the flat types when the exact shares matter.

## Data for a pie or doughnut chart

Each entry in `data` is one slice. Send the amounts, and the chart adds them up and works out the percentages.

```js
data: [
  { label: "Oxygen", value: 46.6 },
  { label: "Silicon", value: 27.7, isSliced: 1 },
]
```

`isSliced: 1` draws that slice apart from the others. An entry can carry more settings for its own slice:

```settings pie2d data
label
value
color
isSliced
displayValue
toolText
link
```

- A negative `value` loses its minus sign and is drawn as a positive one. Leave such entries out.
- A `value` of `0` has no slice, but its label still shows. Set `showZeroPies` to `0` in `chart` to hide it.

## Show percentages or amounts

With a Nova theme, the labels of a pie show percentages and the tooltip shows amounts. Without a theme, it is the other way round. Two settings choose what each place shows, with any theme:

| Setting | With `1` | With `0` |
| --- | --- | --- |
| `showPercentValues` | The labels show percentages | The labels show amounts |
| `showPercentInToolTip` | The tooltip shows percentages | The tooltip shows amounts |

To show both in the tooltip, write a `plotToolText`. A pie has three placeholders of its own besides the [common ones](/docs/customization/tooltips):

| Placeholder | Gives |
| --- | --- |
| `$percentValue` | The share of the slice, such as `27.7%` |
| `$sum` | The total of all slices, formatted |
| `$unformattedSum` | The total as a plain number |

```js
plotToolText: "$label: <b>$percentValue</b> of $sum"
```

## Write a label in the center of a doughnut

Two settings fill the hole of a doughnut chart. `defaultCenterLabel` is the text at rest. `centerLabel` replaces it while the pointer is on a slice, and takes placeholders such as `$label` and `$value`.

Point at a slice below and watch the middle.

```js example title="The mass of the planets" height=440 try="Size of the hole = doughnutRadius: 50%|65%|80%" try="Names around the ring = showLabels: 0|1"
{
  type: "doughnut2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Jupiter outweighs all the other planets together",
      subCaption: "In units of a trillion trillion kilograms",
      formatNumberScale: 0,
      defaultCenterLabel: "8 planets",
      centerLabel: "$label: $value",
      doughnutRadius: "65%",
      showLabels: 0,
      showValues: 0,
    },
    data: [
      { label: "Jupiter", value: 1898.1 },
      { label: "Saturn", value: 568.3 },
      { label: "Neptune", value: 102.4 },
      { label: "Uranus", value: 86.8 },
      { label: "Rocky planets", value: 11.8 },
    ],
  },
}
```

`doughnutRadius` sets the size of the hole, as a percentage of the ring or in pixels. This chart also turns off `showLabels` and `showValues`, which leaves more room for the ring. The center label and the legend name the slices instead.

```settings doughnut2d
defaultCenterLabel
centerLabel
centerLabelFontSize
centerLabelColor
centerLabelBold
doughnutRadius
```

## Pull a slice out

A click on a slice moves it out of the circle, and a second click puts it back. A click on its name in the legend does the same. There are three ways to control that:

- `isSliced: 1` on an entry of `data` pulls that slice out when the chart is drawn.
- `chart.slicePlotItem(1)` moves a slice from your own code. The number is the place of the slice in `data`, starting at `0`.
- `enableMultiSlicing: 0` keeps one slice out at a time. The first slice goes back in when another one comes out.

The chart below starts with one slice out, and the buttons above the code move the others.

```js example title="Shakespeare's First Folio" height=400 try="Several slices out = enableMultiSlicing: 0|1" try="Distance = slicingDistance: 8|20|40"
{
  type: "pie2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The 36 plays in Shakespeare's First Folio",
      numberSuffix: " plays",
      showPercentValues: 0,
      showLegend: 0,
      startingAngle: 90,
      slicingDistance: 20,
      enableMultiSlicing: 0,
    },
    data: [
      { label: "Comedies", value: 14, isSliced: 1 },
      { label: "Tragedies", value: 12 },
      { label: "Histories", value: 10 },
    ],
  },
  actions: {
    "Move the tragedies": (chart) => chart.slicePlotItem(1),
    "Move the histories": (chart) => chart.slicePlotItem(2),
    "Turn the pie": (chart) => chart.startingAngle(45, true),
  },
}
```

To keep the slices in place, set `enableSlicing` to `0`. To open a page or a more detailed chart on a click, give the slice a `link`, as in [drill down](/docs/interactivity/drill-down).

## Turn and resize a pie

The first slice of a pie starts at three o'clock, and the others follow counterclockwise. Set `startingAngle` to `90` to start at the top, where most readers look first.

The chart picks the largest radius that leaves room for the labels. To give two pies the same size, set `pieRadius` on both, in pixels or as a percentage.

```settings pie2d
startingAngle
enableRotation
enableSlicing
enableMultiSlicing
slicingDistance
pieRadius
```

With `enableRotation`, readers can drag the pie around instead of pulling slices out.

## Make the labels fit

The labels of a pie sit outside the slices, and a thin line leads from each label to its slice. The chart moves the labels so that they don't overlap. When there isn't enough room, it leaves out the labels of the smallest slices.

`labelPosition` moves the names onto the slices, and `valuePosition` does the same for the numbers. Text on the slices leaves more room for the pie.

```js example title="Britain's electricity" height=420 try="Names = labelPosition: outside|inside" try="Numbers = valuePosition: outside|inside" try="Hide on slices under = minAngleForValue: 0|30"
{
  type: "pie2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where Britain's electricity came from in 2025",
      numberSuffix: " TWh",
      labelPosition: "outside",
      valuePosition: "inside",
      minAngleForValue: 30,
      showLegend: 0,
    },
    data: [
      { label: "Renewables", value: 153 },
      { label: "Gas", value: 93.2 },
      { label: "Nuclear", value: 35.9 },
      { label: "Oil and other", value: 11.5 },
    ],
  },
}
```

Both settings work in the 2D types only. Set them for the whole chart, or on a single entry of `data`. A thin slice has no room for text, so two more settings hide it below an angle in degrees:

- `minAngleForValue` hides the number of a slice.
- `minAngleForLabel` hides a name that stands inside its slice.

If the labels still don't fit:

- **Long names that shrink the pie.** Set `showLabels` and `showValues` to `0`, and let the legend show both. This helps most on a phone.
- **Thin slices that lose their labels.** Join the small slices into "Other".

The settings for the lines start with `smartLine`:

```settings pie2d
labelPosition
valuePosition
minAngleForLabel
minAngleForValue
enableSmartLabels
skipOverlapLabels
smartLineColor
smartLineThickness
isSmartLineSlanted
```

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | Move `data` into `dataSource`, beside `chart` and not inside it |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| A small pie in a large space | The labels take the room. Shorten them, or turn them off and use the legend |
| Some slices without a label | The label had no room. Join small slices, or make the chart taller |
| Percentages with too many decimals | Set `decimals` to `0` or `1` |
| Labels cut off at the edge | Remove `pieRadius`, and the chart finds a size that fits |
| A label for a slice you can't see | The value is `0`. Set `showZeroPies` to `0` |

## Related

```tiles
- [Pie demo](/demos/charts/pie-chart) The same chart with its code in every framework.
- [Doughnut demo](/demos/charts/donut-chart) With a label in the center.
- [All pie settings](/docs/api/settings/pie2d) Every setting, by the part of the chart it changes.
- [Drill down](/docs/interactivity/drill-down) Open another chart when a slice is clicked.
```
