---
title: Heat map
line: Turn a table of numbers into color
search: Heat map charts: a table of numbers in color
description: Show a table of numbers or categories as colored cells in JavaScript, with a color scale that fits your values.
---

A heat map is a table in which every cell has a color. The color comes from the value of the cell, so readers find the high and the low values without reading each number.

A heat map fits values that belong to two things at once, such as a country and a year. One of them names the rows and the other names the columns.

This page shows you how to build a heat map from numbers, and how to color cells by category instead.

```js example title="Solar's share of electricity" height=420 try="Gradient = dataSource.colorRange.gradient: 0|1" try="Values = showValues: 0|1"
{
  type: "heatmap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar's share of the electricity made in a year",
      numberSuffix: "%",
      showValues: 1,
      valueFontColor: "#1F1B3A",
    },
    colorRange: {
      gradient: 1,
      minValue: 5,
      code: "#BFE3FF",
      color: [
        { code: "#BFE3FF", minValue: 5, maxValue: 10 },
        { code: "#8FE3C0", minValue: 10, maxValue: 15 },
        { code: "#FFD479", minValue: 15, maxValue: 20 },
        { code: "#FF9E80", minValue: 20, maxValue: 25 },
      ],
    },
    dataset: [
      {
        data: [
          { rowId: "Spain", columnId: "2021", value: 10 },
          { rowId: "Spain", columnId: "2022", value: 12.4 },
          { rowId: "Spain", columnId: "2023", value: 17.4 },
          { rowId: "Spain", columnId: "2024", value: 20.8 },
          { rowId: "Greece", columnId: "2021", value: 9.7 },
          { rowId: "Greece", columnId: "2022", value: 13.8 },
          { rowId: "Greece", columnId: "2023", value: 18.2 },
          { rowId: "Greece", columnId: "2024", value: 19.7 },
          { rowId: "Netherlands", columnId: "2021", value: 9.4 },
          { rowId: "Netherlands", columnId: "2022", value: 13.9 },
          { rowId: "Netherlands", columnId: "2023", value: 16.3 },
          { rowId: "Netherlands", columnId: "2024", value: 17.8 },
          { rowId: "Hungary", columnId: "2021", value: 10.5 },
          { rowId: "Hungary", columnId: "2022", value: 13.2 },
          { rowId: "Hungary", columnId: "2023", value: 19.5 },
          { rowId: "Hungary", columnId: "2024", value: 24.2 },
        ],
      },
    ],
  },
}
```

Read each row from left to right. Solar grows in all four countries, and Hungary ends with the strongest color. Turn the gradient off to see the same values in four flat colors, with a legend that names each range.

## When to use a heat map

Use a heat map when the pattern matters more than the exact numbers, and when both the rows and the columns have more than two or three names.

| Your data | Use instead |
| --- | --- |
| Exact numbers that readers look up | A [table](/docs/fusiongrid) |
| A few rows over time | A [line chart](/docs/charts/line-and-area) |
| One number for each name | A [bar chart](/docs/charts/column-and-bar) |
| Parts of a whole, in groups | A [treemap](/docs/charts/treemap) |
| Two numbers for every item | A [scatter chart](/docs/charts/scatter-and-bubble) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The heat map is in the module `fusioncharts/powercharts`, which you load after the main one.

## Build a heat map

1. **Set the type** to `heatmap`.
2. **Add the cells.** Put one entry into `dataset`, and list the cells in its `data`. `rowId` and `columnId` give each cell its place, and `value` gives it its color.
3. **Start the color scale.** Add a `colorRange` with `gradient: 1`. Set `minValue` to the lowest value and `code` to its color.
4. **End the color scale.** Put one entry into `colorRange.color`. Set `maxValue` to the highest value and `code` to its color.
5. **Print the values** with `showValues: 1`.

```js program title="A first heat map"
{
  type: "heatmap",
  dataSource: {
    chart: {
      caption: "Solar's share of electricity",
      numberSuffix: "%",
      showValues: 1,
      theme: "nova-light",
    },
    colorRange: {
      gradient: 1,
      minValue: 5,
      code: "#DCEBFF",
      color: [{ code: "#FFB347", maxValue: 25 }],
    },
    dataset: [
      {
        data: [
          { rowId: "Spain", columnId: "2023", value: 17.4 },
          { rowId: "Spain", columnId: "2024", value: 20.8 },
          { rowId: "Hungary", columnId: "2023", value: 19.5 },
          { rowId: "Hungary", columnId: "2024", value: 24.2 },
        ],
      },
    ],
  },
}
```

You see a grid of colored cells with a number in each, and a color scale below it. "No data to display" means that `colorRange` is missing. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a heat map

```js parts title="The parts of a heat map" height=430
{
  type: "heatmap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar's share of the electricity made in a year",
      xAxisName: "Year",
      yAxisName: "Country",
      numberSuffix: "%",
      showValues: 1,
      valueFontColor: "#1F1B3A",
      showPlotBorder: 1,
      plotBorderColor: "#FFFFFF",
      plotBorderThickness: 2,
    },
    colorRange: {
      gradient: 1,
      minValue: 5,
      code: "#BFE3FF",
      color: [{ code: "#8FE3C0", maxValue: 15 }, { code: "#FFD479", maxValue: 20 }, { code: "#FF9E80", maxValue: 25 }],
    },
    dataset: [
      {
        data: [
          { rowId: "Spain", columnId: "2021", value: 10 },
          { rowId: "Spain", columnId: "2022", value: 12.4 },
          { rowId: "Spain", columnId: "2023", value: 17.4 },
          { rowId: "Spain", columnId: "2024", value: 20.8 },
          { rowId: "Greece", columnId: "2021", value: 9.7 },
          { rowId: "Greece", columnId: "2022", value: 13.8 },
          { rowId: "Greece", columnId: "2023", value: 18.2, brLabel: "+4.4" },
          { rowId: "Greece", columnId: "2024", value: 19.7 },
          { rowId: "Netherlands", columnId: "2021", value: 9.4 },
          { rowId: "Netherlands", columnId: "2022", value: 13.9 },
          { rowId: "Netherlands", columnId: "2023", value: 16.3 },
          { rowId: "Netherlands", columnId: "2024", value: 17.8 },
        ],
      },
    ],
  },
}
---
- 34,110 [Y-axis name](/docs/customization/axes) What the rows are.
- 62,165 [Row label](#order-and-names) The name of a row, from its id or its label.
- 298,84 [Cell](#the-data-of-a-heat-map) One row and one column meet here. Its color is its value.
- 470,164 [Value](/docs/customization/values) The number in the middle of a cell.
- 600,190 [Corner label](#labels-in-the-corners) Extra text in one of the four corners.
- 696,285 [Column label](#order-and-names) The name of a column.
- 350,330 [Color scale](#the-color-scale) Which color stands for which number.
- 160,350 [Pointer](#filter-cells-with-the-legend) The reader drags it to hide cells.
```

## Chart types

| Type | Draws |
| --- | --- |
| `heatmap` | A grid of cells, colored by a number or by a category |

## The data of a heat map

Each entry in `dataset[0].data` is one cell. If you leave out a pair of row and column, that cell stays empty.

```settings heatmap dataset.data
rowId
columnId
value
displayValue
color
alpha
toolText
link
```

- `color` on a cell replaces the color from the scale. Use it to mark a single cell.
- `displayValue` prints your own text in place of the number. The color still comes from `value`.

### Order and names

By default, rows and columns appear in the order in which the data first names them. To set the order, or to show other names than the ids, add `rows` and `columns`:

```js
rows: { row: [{ id: "es", label: "Spain" }, { id: "gr", label: "Greece" }] },
columns: { column: [{ id: "2023" }, { id: "2024" }] },
dataset: [{ data: [{ rowId: "es", columnId: "2024", value: 20.8 }] }],
```

Always add both. With only one of the two, the chart ignores it.

`rows` and `columns` also filter the data. A row that isn't in `rows` isn't drawn, even if it has cells.

The column names are below the chart. `placeXAxisLabelsOnTop: 1` moves them above it.

## The color scale

`colorRange` turns values into colors. Every heat map needs one. There are two kinds:

| Kind | Setting | How it works | Use it for |
| --- | --- | --- | --- |
| Gradient | `gradient: 1` | `minValue` and `code` set the start. Each entry in `color` adds a color at its `maxValue`, and the colors blend in between | Numbers without fixed limits, such as temperatures |
| Ranges | `gradient: 0` | Each entry in `color` gives one flat color to the values from its `minValue` to its `maxValue` | Numbers with a meaning, such as "too low" |

Give each range a `label`, and the legend prints it in place of the numbers:

```js
colorRange: {
  gradient: 0,
  color: [
    { code: "#FF9E80", minValue: 0, maxValue: 10, label: "Too low" },
    { code: "#8FE3C0", minValue: 10, maxValue: 30, label: "Fine" },
  ],
}
```

A value on the border of two ranges belongs to the upper one. On a gradient, `startLabel` and `endLabel` print a word at each end of the scale.

### Numbers on both sides of a middle

Some values have a middle, such as 0 between profit and loss. Give the middle a pale color and each end a strong one. The color then shows the direction of a value, and its strength shows the size.

The next chart shows correlations. They run from -1 to 1, and 0 means that two measurements aren't related.

```js example title="A scale with a middle" height=440 try="Values = showValues: 0|1" try="Lines between cells = showPlotBorder: 0|1"
{
  type: "heatmap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How four measurements of 342 penguins move together",
      subCaption: "1 means they rise together, -1 means one falls as the other rises",
      showValues: 1,
      valueFontColor: "#1F1B3A",
      showPlotBorder: 1,
      plotBorderColor: "#FFFFFF",
      plotBorderThickness: 2,
    },
    colorRange: {
      gradient: 1,
      minValue: -1,
      code: "#F0722A",
      color: [{ code: "#EFEBFF", maxValue: 0 }, { code: "#1FBD87", maxValue: 1 }],
    },
    rows: {
      row: [
        { id: "length", label: "Bill length" },
        { id: "depth", label: "Bill depth" },
        { id: "flipper", label: "Flipper" },
        { id: "mass", label: "Body mass" },
      ],
    },
    columns: {
      column: [
        { id: "length", label: "Bill length" },
        { id: "depth", label: "Bill depth" },
        { id: "flipper", label: "Flipper" },
        { id: "mass", label: "Body mass" },
      ],
    },
    dataset: [
      {
        data: [
          { rowId: "length", columnId: "length", value: 1 },
          { rowId: "length", columnId: "depth", value: -0.24 },
          { rowId: "length", columnId: "flipper", value: 0.66 },
          { rowId: "length", columnId: "mass", value: 0.6 },
          { rowId: "depth", columnId: "length", value: -0.24 },
          { rowId: "depth", columnId: "depth", value: 1 },
          { rowId: "depth", columnId: "flipper", value: -0.58 },
          { rowId: "depth", columnId: "mass", value: -0.47 },
          { rowId: "flipper", columnId: "length", value: 0.66 },
          { rowId: "flipper", columnId: "depth", value: -0.58 },
          { rowId: "flipper", columnId: "flipper", value: 1 },
          { rowId: "flipper", columnId: "mass", value: 0.87 },
          { rowId: "mass", columnId: "length", value: 0.6 },
          { rowId: "mass", columnId: "depth", value: -0.47 },
          { rowId: "mass", columnId: "flipper", value: 0.87 },
          { rowId: "mass", columnId: "mass", value: 1 },
        ],
      },
    ],
  },
}
```

The scale starts at -1 in orange, has a pale color at 0 and ends at 1 in green. The row of bill depth is mostly orange: penguins with deep bills tend to have short flippers.

`showPlotBorder` draws the white lines between the cells. `plotBorderColor` and `plotBorderThickness` change them.

### A scale from 0 to 100 percent

Set `mapByPercent: 1` when you don't know the range of the values in advance. The smallest value becomes 0% and the largest becomes 100%. The numbers in `color` are then percentages too, and the cells print a percentage in place of the value.

```settings heatmap colorRange
gradient
minValue
code
mapByPercent
startLabel
endLabel
```

### Filter cells with the legend

Readers can hide cells with the legend. You don't need to set anything.

- On a gradient, they drag the pointers at both ends of the scale. Cells outside the pointers disappear.
- With ranges, they click an entry to hide its cells and click again to bring them back.

## Color by category

When a cell holds a category instead of a number, set `mapByCategory: 1`. Write the category of each cell into `colorRangeLabel`. It must match a `label` in `colorRange`. Categories have no gradient.

In the next chart, the categories are the rules for spacecraft that visit other worlds. The rules are stricter where life may have been possible.

```js example title="Cells with categories" height=400
{
  type: "heatmap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How strict the rules are for keeping other worlds clean",
      mapByCategory: 1,
      showValues: 1,
      valueFontColor: "#1F1B3A",
    },
    colorRange: {
      color: [
        { label: "None", code: "#BFE3FF" },
        { label: "Light", code: "#8FE3C0" },
        { label: "Medium", code: "#FFD479" },
        { label: "Strict", code: "#FF9E80" },
      ],
    },
    dataset: [
      {
        data: [
          { rowId: "Mars", columnId: "Flyby", colorRangeLabel: "Medium", displayValue: "III" },
          { rowId: "Mars", columnId: "Landing", colorRangeLabel: "Strict", displayValue: "IV" },
          { rowId: "Mars", columnId: "Sample return", colorRangeLabel: "Strict", displayValue: "V" },
          { rowId: "Venus and Moon", columnId: "Flyby", colorRangeLabel: "Light", displayValue: "II" },
          { rowId: "Venus and Moon", columnId: "Landing", colorRangeLabel: "Light", displayValue: "II" },
          { rowId: "Venus and Moon", columnId: "Sample return", colorRangeLabel: "Light", displayValue: "V" },
          { rowId: "Heated asteroids", columnId: "Flyby", colorRangeLabel: "None", displayValue: "I" },
          { rowId: "Heated asteroids", columnId: "Landing", colorRangeLabel: "None", displayValue: "I" },
          { rowId: "Heated asteroids", columnId: "Sample return", colorRangeLabel: "None", displayValue: "V" },
        ],
      },
    ],
  },
}
```

These categories have an order, so their colors run from cool to warm. For categories without an order, such as names of teams, choose colors of equal strength. The number in each cell is its `displayValue`.

## Labels in the corners

A cell has room for four small labels around its value, for example for a rank. Each corner has its own setting on the cell:

| Setting | Corner |
| --- | --- |
| `tlLabel` | Top left |
| `trLabel` | Top right |
| `blLabel` | Bottom left |
| `brLabel` | Bottom right |

In the next chart, the label in the corner is the change since the year before, in percentage points.

```js example title="The change in the corner" height=440 try="Size of the value = valueFontSize: 13|18|24" try="Columns on top = placeXAxisLabelsOnTop: 0|1"
{
  type: "heatmap",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Solar's share of electricity and its growth",
      numberSuffix: "%",
      showValues: 1,
      valueFontSize: 18,
      valueFontColor: "#1F1B3A",
      brType: "Points more than the year before",
      brFontColor: "#1F1B3A",
      placeXAxisLabelsOnTop: 0,
    },
    colorRange: {
      gradient: 1,
      minValue: 5,
      code: "#BFE3FF",
      color: [{ code: "#8FE3C0", maxValue: 15 }, { code: "#FFD479", maxValue: 20 }, { code: "#FF9E80", maxValue: 25 }],
    },
    dataset: [
      {
        data: [
          { rowId: "Spain", columnId: "2022", value: 12.4, brLabel: "+2.4" },
          { rowId: "Spain", columnId: "2023", value: 17.4, brLabel: "+5.0" },
          { rowId: "Spain", columnId: "2024", value: 20.8, brLabel: "+3.4" },
          { rowId: "Greece", columnId: "2022", value: 13.8, brLabel: "+4.1" },
          { rowId: "Greece", columnId: "2023", value: 18.2, brLabel: "+4.4" },
          { rowId: "Greece", columnId: "2024", value: 19.7, brLabel: "+1.5" },
          { rowId: "Netherlands", columnId: "2022", value: 13.9, brLabel: "+4.5" },
          { rowId: "Netherlands", columnId: "2023", value: 16.3, brLabel: "+2.4" },
          { rowId: "Netherlands", columnId: "2024", value: 17.8, brLabel: "+1.5" },
          { rowId: "Hungary", columnId: "2022", value: 13.2, brLabel: "+2.7" },
          { rowId: "Hungary", columnId: "2023", value: 19.5, brLabel: "+6.3" },
          { rowId: "Hungary", columnId: "2024", value: 24.2, brLabel: "+4.7" },
        ],
      },
    ],
  },
}
```

Tell readers what the label means. `brType` names the bottom right label in the tooltip, and the other corners have a setting of the same kind.

## Text of the tooltip

By default the tooltip of a cell shows its value and its corner labels. To write your own text, set `plotToolText`. These placeholders work besides the [common ones](/docs/customization/tooltips):

| Placeholder | Prints |
| --- | --- |
| `$rowLabel` | The name of the row |
| `$columnLabel` | The name of the column |
| `$value` | The value, as you sent it |
| `$colorRangeLabel` | The category of the cell |
| `$percentValue` | The percentage, with `mapByPercent` on |
| `$tlLabel` | The top left label. The other three work the same way |

For example, `"$rowLabel, $columnLabel: $dataValue"` names the row and the column, so readers don't have to look them up at the edges.

## React to a click

The event `dataPlotClick` runs when a reader clicks a cell. It passes the `rowId` and the `columnId` of the cell, and its number as `value`.

```js
events: {
  dataPlotClick(event, args) {
    console.log(args.rowId, args.columnId, args.value);
  },
}
```

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | Add a `colorRange` |
| White cells | Their values are outside the scale. Extend it past your smallest and largest value |
| The order or the names in `rows` have no effect | Add `columns` as well |
| A row is missing | Add it to `rows` |
| Two cells look the same but have different values | The scale is too long for your values. Bring its ends closer together |
| Readers can't tell the colors apart | Print the values with `showValues: 1`, and check the scale in shades of gray |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Heat map demo](/demos/charts/heat-map) The chart with its code in every framework.
- [Correlation matrix demo](/demos/charts/correlation-matrix) A scale with a middle point, on a full page.
- [Heat map settings](/docs/api/settings/heatmap) Every setting, by the part of the chart it changes.
- [Treemap](/docs/charts/treemap) Color and size at once, for data in groups.
```
