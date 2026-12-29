---
title: Pareto charts
line: Find the few causes that matter most
search: Pareto charts: find the causes that matter
description: Sort the causes from large to small and add a line for the running total, to see which few matter most.
---

A Pareto chart shows which few things make up most of a total. It sorts the columns from large to small, and a line adds them up to 100%.

Use a Pareto chart when you have to decide where to start, such as which faults to fix first. The parts must add up to a total that means something. Don't use it for labels whose order matters, such as months, because the chart always sorts them. Use [columns](/docs/charts/column-and-bar) for those.

The chart below splits the salt in seawater into its parts. Turn the values on the line and on the columns on and off.

```js example title="The salt in seawater" height=440 try="Values on the line = showLineValues: 0|1" try="Values on the columns = showValues: 0|1"
{
  type: "pareto2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the salt in seawater is made of",
      numberSuffix: "%",
      showLineValues: 1,
      showValues: 0,
      lineColor: "#F0722A",
      paletteColors: "#3E92F0",
    },
    data: [
      { label: "Calcium", value: 1.2 },
      { label: "Chloride", value: 55 },
      { label: "Magnesium", value: 3.7 },
      { label: "Potassium", value: 1.1 },
      { label: "Sodium", value: 30.6 },
      { label: "Sulfate", value: 7.7 },
      { label: "All others", value: 0.7 },
    ],
  },
}
```

The data isn't in order, and the chart sorts it. Chloride and sodium already reach 86% of the salt, and the other five columns hardly move the line. `showLineValues` prints the running total at each column.

## When to use a Pareto chart

| Your data | Use |
| --- | --- |
| Causes that add up to a total, where the largest matter most | A Pareto chart |
| Labels whose order means something, such as months | [Columns](/docs/charts/column-and-bar) |
| Parts of a whole, without the running total | A [pie](/docs/charts/pie-and-doughnut) or sorted [bars](/docs/charts/column-and-bar) |
| Gains and losses | A [waterfall](/docs/charts/waterfall) |
| Columns with a line that has data of its own | A [combination chart](/docs/charts/combination) |
| Parts of about the same size | [Bars](/docs/charts/column-and-bar), because the line would be straight |

## Build a Pareto chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). Both Pareto types are in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `pareto2d`.
2. Add a list called `data` to `dataSource`. Give each cause a `label` and a `value`, in any order.
3. If you have more than about twelve causes, add up the small ones as "All others".
4. In `dataSource.chart`, name both axes. `pYAxisName` is the left one with your own unit, and `sYAxisName` is the right one with the running total.
5. Give the columns one color in `paletteColors`, and the line another one in `lineColor`.
6. Set a `caption`, and set `theme` to `nova-light`.

This program follows the steps, and leaves the left axis without a name because its unit is in `numberSuffix`:

```js program title="A first Pareto chart"
{
  type: "pareto2d",
  dataSource: {
    chart: {
      caption: "What the salt in seawater is made of",
      numberSuffix: "%",
      sYAxisName: "Running total",
      paletteColors: "#3E92F0",
      lineColor: "#F0722A",
      theme: "nova-light",
    },
    data: [
      { label: "Calcium", value: 1.2 },
      { label: "Chloride", value: 55 },
      { label: "Magnesium", value: 3.7 },
      { label: "Sodium", value: 30.6 },
      { label: "Sulfate", value: 7.7 },
      { label: "All others", value: 1.8 },
    ],
  },
}
```

You should see six columns that get smaller from left to right, and a line that rises to 100%. If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of a Pareto chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a Pareto chart"
{
  type: "pareto2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What the salt in seawater is made of",
      pYAxisName: "Share of the salt",
      sYAxisName: "Running total",
      numberSuffix: "%",
      showLineValues: 1,
      showValues: 0,
      lineColor: "#F0722A",
      paletteColors: "#3E92F0",
      drawAnchors: 1,
      anchorAlpha: 100,
    },
    data: [
      { label: "Chloride", value: 55 },
      { label: "Sodium", value: 30.6 },
      { label: "Sulfate", value: 7.7 },
      { label: "Magnesium", value: 3.7 },
      { label: "Calcium", value: 1.2 },
      { label: "Potassium", value: 1.1 },
      { label: "All others", value: 0.7 },
    ],
  },
}
---
- 201,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 127,260 **Column** One cause. The largest always comes first.
- 168,156 [Line](#change-the-line) Adds the columns up, from left to right.
- 240,118 **Line value** The share of the total that you have reached at this column.
- 65,194 [Left axis](#read-the-two-axes) Measures the columns in your own unit.
- 688,157 [Right axis](#read-the-two-axes) Measures the line, always from 0% to 100%.
- 627,416 [Label](/docs/customization/labels) The name of the cause.
```

## Pareto chart types

| Type | Draws |
| --- | --- |
| `pareto2d` | Flat columns and a line |
| `pareto3d` | Columns with depth and a line |

Both types take the same data. Use `pareto2d` when readers compare numbers closely, because depth makes exact values harder to read.

## Data for a Pareto chart

Each entry in `data` is one column. The chart sorts the columns and works out the line.

```js
data: [
  { label: "Sodium", value: 30.6 },
  { label: "Chloride", value: 55 },
]
```

The values don't have to be percentages. The right axis runs to 100% for any unit.

The unit decides the order, so pick it with care. If you count complaints, the most common fault comes first. If you count their cost, a rare but expensive fault may come first.

## Find the causes that matter most

Follow the line to 80% on the right axis, and then look down. The columns to the left of that point are the ones to work on first.

This is called the 80/20 rule: a fifth of the causes makes four fifths of the effect. It is a rule of thumb, not a law. Your own data may cross 80% after one column or after ten.

To mark a level on the chart, add a [trend line](/docs/customization/trend-lines) on the right axis. The chart below has one at 90%.

```js example title="What the body is made of" height=440
{
  type: "pareto2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Elements in the human body, by weight",
      numberSuffix: "%",
      lineColor: "#F0507A",
      paletteColors: "#1FBD87",
      labelDisplay: "rotate",
    },
    data: [
      { label: "Oxygen", value: 65 },
      { label: "Carbon", value: 18.5 },
      { label: "Hydrogen", value: 9.5 },
      { label: "Nitrogen", value: 3.2 },
      { label: "Calcium", value: 1.5 },
      { label: "Phosphorus", value: 1 },
      { label: "Potassium", value: 0.4 },
      { label: "Sulfur", value: 0.3 },
      { label: "Sodium", value: 0.2 },
      { label: "Chlorine", value: 0.2 },
      { label: "Magnesium", value: 0.1 },
    ],
    trendlines: [{ line: [{ startValue: 90, parentYAxis: "S", displayValue: "90%", color: "#8A6EFF", dashed: 1 }] }],
  },
}
```

The first three elements make up 93% of our weight. `parentYAxis: "S"` measures the trend line on the right axis. Without it, the line would stand at 90 on the left axis.

## Change the line

The line belongs to the chart, not to your data. These settings change it:

- `showLineValues: 1` prints the running total at each column. With many columns, leave it off, because the tooltip shows the number too.
- `decimals: 0` rounds the numbers on the line and on the columns.
- `showCumulativeLine: 0` removes the line and the right axis. A column chart that sorts its own data remains.

```settings pareto2d
showCumulativeLine
showLineValues
lineColor
lineThickness
lineDashed
decimals
```

## Read the two axes

The left axis of a Pareto chart measures the columns in your own unit. The right axis measures the line, and always runs from 0% to 100%. The two scales differ, so don't compare the height of the line with the height of the columns.

If the right axis confuses your readers, set `showSecondaryLimits` and `showDivLineSecondaryValue` to `0` to hide its numbers. Then print the values on the line with `showLineValues`.

```settings pareto2d
pYAxisName
sYAxisName
showSecondaryLimits
showDivLineSecondaryValue
```

## Color the columns that matter

Use one color for all columns of a Pareto chart. The order already shows which one is larger, and the line stands out. To mark the few that matter, give those entries a strong `color` and the others a pale one.

```js
data: [
  { label: "Chloride", value: 55, color: "#3E92F0" },
  { label: "Sodium", value: 30.6, color: "#3E92F0" },
  { label: "Sulfate", value: 7.7, color: "#BFDDFB" },
]
```

## Tooltip placeholders in a Pareto chart

Use these in `plotToolText`, together with the [common placeholders](/docs/customization/tooltips):

| Placeholder | Gives |
| --- | --- |
| `$cumulativeDataValue` | This column and all columns before it, added up |
| `$sum` | The total of all columns |

The tooltip has a second row for the line, with the percentage.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | Move `data` into `dataSource`, beside `chart` and not inside it |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| Your own order is gone | A Pareto chart always sorts. Use a [combination chart](/docs/charts/combination) and work out the line yourself |
| Many small columns on the right | Add them up in one column called "All others" |
| "All others" in the middle | The chart sorts it like any other column. Split it up, because it hides a cause that matters |
| A loss that looks like a gain | The chart drops the minus sign. Use a [waterfall](/docs/charts/waterfall) for gains and losses |
| Numbers on the line that overlap | Set `decimals` to `0`, or `showLineValues` to `0` |

## Related

```tiles
- [Pareto demo](/demos/charts/pareto) The same chart with its code in every framework.
- [All Pareto settings](/docs/api/settings/pareto2d) Every setting, by the part of the chart it changes.
- [Combination charts](/docs/charts/combination) Columns and lines for any two series.
- [Trend lines](/docs/customization/trend-lines) Mark a goal or a limit.
```
