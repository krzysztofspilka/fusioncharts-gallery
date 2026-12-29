---
title: Waterfall charts
line: Explain how one number became another
search: Waterfall charts for gains and losses
description: Explain how a first number became the last one, with a column for each gain and each loss in between.
---

A waterfall chart explains a change. It starts with one number, and each column begins where the last one ended. A gain goes up and a loss goes down. The last column is the total. The chart is also called a bridge chart.

Use a waterfall when a few steps in one unit lead from a start to an end, such as the way from revenue to profit. Don't use it when the steps don't add up to a number that matters. Use [columns](/docs/charts/column-and-bar) there, which go below zero too.

The chart below explains how Britain replaced coal. It starts with the electricity of 2012 and ends with that of 2025.

```js example title="Britain's electricity without coal" height=460 try="Values = showValues: 0|1" try="Total at the end = showSumAtEnd: 0|1"
{
  type: "waterfall2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What replaced coal in Britain's electricity",
      subCaption: "Terawatt hours, from 2012 to 2025",
      showValues: 1,
      showSumAtEnd: 1,
      sumLabel: "2025",
    },
    data: [
      { label: "2012", value: 363.6, color: "#6B7280" },
      { label: "Coal", value: -143.2 },
      { label: "Gas", value: -7 },
      { label: "Nuclear", value: -34.5 },
      { label: "Wind", value: 66.6 },
      { label: "Solar", value: 18.7 },
      { label: "Bioenergy", value: 26.4 },
      { label: "Other", value: 3 },
    ],
  },
}
```

You give the chart the start and the steps in `data`, and it works out the total. `sumLabel` names that last column. The chart shows that wind made up for almost half of the coal, and that Britain made less electricity in 2025 than in 2012.

## When to use a waterfall chart

| Your data | Use |
| --- | --- |
| A few steps in one unit that lead from a start to an end | A waterfall chart |
| Steps that don't add up to a number that matters | [Columns](/docs/charts/column-and-bar) |
| The parts of one total | A [stacked chart](/docs/charts/stacked) or a [pie](/docs/charts/pie-and-doughnut) |
| People or things that drop out stage by stage | A [funnel](/docs/charts/funnel-and-pyramid) |
| A value that moves over time | A [line chart](/docs/charts/line-and-area) |
| Amounts that flow between several places | A [Sankey diagram](/docs/charts/sankey) |

## Build a waterfall chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). The waterfall chart is in the `fusioncharts/powercharts` file, which you load beside the main library.

1. Set `type` to `waterfall2d`. There are no other types.
2. Add a list called `data` to `dataSource`. Make the first number the first entry, such as last year's result. Give it a neutral `color`, because it is neither a gain nor a loss.
3. Add the steps in the order you want to show them. Write a loss as a negative number.
4. Leave out the last number. The chart adds it up and draws it.
5. In `dataSource.chart`, name the last column with `sumLabel`. Without it, the column says "Total".
6. Set a `caption`, and set `theme` to `nova-light`.

This program follows the six steps:

```js program title="A first waterfall chart"
{
  type: "waterfall2d",
  dataSource: {
    chart: {
      caption: "What replaced coal in Britain's electricity",
      subCaption: "Terawatt hours, from 2012 to 2025",
      sumLabel: "2025",
      theme: "nova-light",
    },
    data: [
      { label: "2012", value: 363.6, color: "#6B7280" },
      { label: "Coal", value: -143.2 },
      { label: "Gas and nuclear", value: -41.5 },
      { label: "Wind and solar", value: 85.3 },
      { label: "All others", value: 29.4 },
    ],
  },
}
```

You should see a gray column for 2012, then four steps, and at the end a total called "2025". If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of a waterfall chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a waterfall chart"
{
  type: "waterfall2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What replaced coal in Britain's electricity",
      subCaption: "From 2012 to 2025",
      yAxisName: "Terawatt hours",
      showValues: 1,
      sumLabel: "2025",
    },
    data: [
      { label: "2012", value: 363.6, color: "#6B7280" },
      { label: "Coal", value: -143.2 },
      { label: "Gas", value: -7 },
      { label: "Nuclear", value: -34.5 },
      { label: "Wind", value: 66.6 },
      { label: "Solar", value: 18.7 },
      { label: "Bioenergy", value: 26.4 },
      { label: "Other", value: 3 },
    ],
  },
}
---
- 216,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 130,300 **Start** The first number. It stands on the zero line.
- 201,160 **Loss** A negative value. The column goes down from where the last one ended.
- 415,222 **Gain** A positive value. The column goes up.
- 308,200 [Connector](#style-the-lines-between-the-columns) A thin line from the end of one step to the start of the next.
- 557,126 [Value](/docs/customization/values) The size of the step, with its sign.
- 700,269 [Total](#add-totals-along-the-way) All steps added up. The chart draws it by itself.
- 53,265 [Axis](#where-the-axis-of-a-waterfall-chart-starts) Starts at zero, so the first and the last column show their true size.
```

## Data for a waterfall chart

Each entry in `data` is one step with a `label` and a `value`, and the chart keeps the order of the list.

```js
data: [
  { label: "2012", value: 363.6 },
  { label: "Coal", value: -143.2 },
  { label: "Wind", value: 66.6 },
]
```

- Put all losses first and then all gains, or the largest step first. A mixed order makes the steps harder to follow.
- If the running total falls below zero, the columns cross the zero line, and the axis makes room for them.
- A step with the value `0` has no height, so only its connecting line shows.
- A step without a `value` leaves a gap in the line.

## Add totals along the way

A waterfall chart draws a total at the end. These settings change which totals it shows:

| Setting | Goes in | What it does |
| --- | --- | --- |
| `showSumAtEnd: 0` | `chart` | Leaves out the total at the end |
| `isSum: 1` | An entry of `data` without a `value` | Draws the total so far at that place |
| `cumulative: 0` | An entry with `isSum: 1` | Counts only the steps since the last total |

The chart below has two totals before the last column. Switch `cumulative` for the second one.

```js example title="Teeth of an adult" height=420 try="The second total counts = dataSource.data.5.cumulative: 0|1" try="Lines between = showConnectors: 0|1"
{
  type: "waterfall2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The teeth of an adult",
      showValues: 1,
      sumLabel: "All teeth",
      showConnectors: 1,
      positiveColor: "#3E92F0",
      sumColor: "#F0722A",
    },
    data: [
      { label: "Incisors", value: 8 },
      { label: "Canines", value: 4 },
      { label: "Front teeth", isSum: 1 },
      { label: "Premolars", value: 8 },
      { label: "Molars", value: 12 },
      { label: "Back teeth", isSum: 1, cumulative: 0 },
    ],
  },
}
```

With `cumulative: 0`, the second total counts the back teeth, which are 20. With `1`, it counts all teeth so far, which are 32. The two kinds also stand in different places. A total of everything starts at the zero line, and a total of a few steps starts where those steps began.

```settings waterfall2d data
label
value
color
isSum
cumulative
```

## Color the gains and losses

Three settings change the colors of the Nova themes:

| Columns | Color in the Nova themes | Setting |
| --- | --- | --- |
| Gains | Green | `positiveColor` |
| Losses | Red | `negativeColor` |
| Totals | Gray | `sumColor` |

- When a higher number is bad, as with costs, swap the colors of gains and losses. Readers take green for good news.
- The first column counts as a gain, so it is green too. Give it a `color` of its own when it is only the starting point.
- Keep `showValues` on. The signs of the values help readers who can't tell red from green.

## Style the lines between the columns

Thin lines join the end of one column to the start of the next. Set `showConnectors` to `0` to remove them. This table also holds the settings for the totals and the colors:

```settings waterfall2d
showConnectors
connectorColor
connectorThickness
connectorDashed
showSumAtEnd
sumLabel
positiveColor
negativeColor
sumColor
```

## Where the axis of a waterfall chart starts

The axis of a waterfall chart starts at zero, so the first and the last column show their true size. If the steps are small next to the total, they are hard to see.

Set `setAdaptiveYMin` to `1` to cut the axis and make the steps larger. The first and the last column then say nothing about size, so say in the subcaption that the axis is cut.

## Tooltip placeholders in a waterfall chart

Use these in `plotToolText`, together with the [common placeholders](/docs/customization/tooltips):

| Placeholder | Gives |
| --- | --- |
| `$dataValue` | The size of the step |
| `$cumulativeDataValue` | The total after this step |
| `$sum` | The total at the end |

For example, `plotToolText: "$label: $dataValue, now $cumulativeDataValue"` shows a step and the total it leads to.

## Common problems

| What you see | What to do |
| --- | --- |
| "Chart type not supported" | Load `fusioncharts/powercharts` as well |
| A last column that is far too tall | The end is counted twice. Leave the last number out of `data`, or set `showSumAtEnd` to `0` |
| A loss that goes up | Write its `value` with a minus sign |
| A scroll bar under the chart | The columns don't fit, which happens first on a phone. Join the small steps into "Other" |
| Steps too small to see | Join them, or [cut the axis](#where-the-axis-of-a-waterfall-chart-starts) |
| A green first column | The first column counts as a gain. Give it a `color` of its own |

## Related

```tiles
- [Waterfall demo](/demos/charts/waterfall) The same chart with its code in every framework.
- [Stacked waterfall demo](/demos/charts/stacked-waterfall) Steps that are split into parts.
- [All waterfall settings](/docs/api/settings/waterfall2d) Every setting, by the part of the chart it changes.
- [Values](/docs/customization/values) Place and format the numbers on the columns.
```
