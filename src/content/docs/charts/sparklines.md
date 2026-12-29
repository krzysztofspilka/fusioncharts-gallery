---
title: Sparklines
line: Small trends that fit in a table cell
search: Sparklines: small charts for table cells
description: Draw small trend lines, or marks for wins and losses, that fit in a table cell or beside a number on a dashboard.
---

A sparkline is a small chart without axes or a grid. It shows the shape of a trend in the space of a table cell. There are [three types](#sparkline-types).

Use a sparkline beside a number, to show how the number got there. Sparklines work best in rows, such as one for each product. Don't use one when people need to read or compare values. Use a [line chart](/docs/charts/line-and-area) with axes for that.

The chart below counts the Iberian lynx, a cat that came close to dying out. Turn the numbers beside the line on and off.

```js example title="Iberian lynx in the wild" height=140 try="First value = showOpenValue: 0|1" try="Highest and lowest = showHighLowValue: 0|1"
{
  type: "sparkline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Iberian lynx",
      subCaption: "2020 to 2025",
      formatNumberScale: 0,
      showOpenValue: 1,
      showCloseValue: 1,
      showHighLowValue: 0,
      lineColor: "#8A6EFF",
      lineThickness: 3,
    },
    dataset: [
      {
        data: [
          { label: "2020", value: 1111 }, { label: "2021", value: 1365 }, { label: "2022", value: 1668 },
          { label: "2023", value: 2021 }, { label: "2024", value: 2401 }, { label: "2025", value: 2663 },
        ],
      },
    ],
  },
}
```

The line shows that the number rises every year. `showCloseValue` prints the latest value on the right, and `showOpenValue` prints the first one on the left.

## When to use a sparkline

| Your data | Use |
| --- | --- |
| A trend beside a number, or in a table | A sparkline |
| Values that people need to read or compare | A [line chart](/docs/charts/line-and-area) with axes |
| Only the latest value, and its target | A [bullet gauge](/docs/gauges/bullet) |
| Two or more lines in one frame | A [multi-series chart](/docs/charts/multi-series) |
| Values that arrive every second | A [real-time chart](/docs/charts/real-time) |

## Build a sparkline

Before you start, [install FusionCharts](/docs/getting-started/quick-start). All three types are in the `fusioncharts/widgets` file, which you load beside the main library.

1. Set `type` to `sparkline`, or to another [sparkline type](#sparkline-types).
2. Put the values into `dataset`, as one entry with a `data` list.
3. Set a small `width` and `height`, such as 300 by 60 pixels.
4. In `dataSource.chart`, set `showCloseValue` to `1` to print the latest value.
5. Set a `caption`, or leave it out when the name stands beside the chart.
6. Set `theme` to `nova-light`.

This program follows the six steps, with a height of 120 pixels:

```js program title="A first sparkline"
{
  type: "sparkline",
  height: 120,
  dataSource: {
    chart: {
      caption: "Iberian lynx",
      theme: "nova-light",
      showCloseValue: 1,
      formatNumberScale: 0,
    },
    dataset: [
      {
        data: [
          { label: "2020", value: 1111 }, { label: "2021", value: 1365 }, { label: "2022", value: 1668 },
          { label: "2023", value: 2021 }, { label: "2024", value: 2401 }, { label: "2025", value: 2663 },
        ],
      },
    ],
  },
}
```

You should see a rising line, with the caption on its left and the number 2,663 on its right. If you see a message in place of the line, look it up under [common problems](#common-problems).

## The parts of a sparkline

The figure shows a `sparkline`. A `sparkcolumn` has colors for the highest and the lowest value too, and a `sparkwinloss` shows only the score.

```js parts title="The parts of a sparkline" height=180
{
  type: "sparkline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Moonlight",
      subCaption: "December 2026",
      numberSuffix: "%",
      showOpenValue: 1,
      showCloseValue: 1,
      showHighLowValue: 1,
      openColor: "#3E92F0",
      closeColor: "#3E92F0",
      highColor: "#1FBD87",
      lowColor: "#F0507A",
      lineColor: "#8A6EFF",
      anchorRadius: 5,
      periodLength: 7,
      chartRightMargin: 40,
    },
    dataset: [
      {
        data: [
          { label: "1 Dec", value: 52.9 }, { label: "2 Dec", value: 42.1 }, { label: "3 Dec", value: 32 }, { label: "4 Dec", value: 22.8 },
          { label: "5 Dec", value: 15 }, { label: "6 Dec", value: 8.6 }, { label: "7 Dec", value: 4 }, { label: "8 Dec", value: 1.2 },
          { label: "9 Dec", value: 0.2 }, { label: "10 Dec", value: 1 }, { label: "11 Dec", value: 3.5 }, { label: "12 Dec", value: 7.7 },
          { label: "13 Dec", value: 13.5 }, { label: "14 Dec", value: 20.5 }, { label: "15 Dec", value: 28.7 }, { label: "16 Dec", value: 37.9 },
          { label: "17 Dec", value: 47.7 }, { label: "18 Dec", value: 57.9 }, { label: "19 Dec", value: 68.2 }, { label: "20 Dec", value: 77.9 },
          { label: "21 Dec", value: 86.6 }, { label: "22 Dec", value: 93.5 }, { label: "23 Dec", value: 98.1 }, { label: "24 Dec", value: 99.9 },
          { label: "25 Dec", value: 98.6 }, { label: "26 Dec", value: 94.3 }, { label: "27 Dec", value: 87.6 }, { label: "28 Dec", value: 78.9 },
          { label: "29 Dec", value: 69 }, { label: "30 Dec", value: 58.5 }, { label: "31 Dec", value: 48 },
        ],
      },
    ],
  },
}
---
- 22,35 [Caption](/docs/customization/titles) Stands beside the line, not above it.
- 162,108 **First value** Where the line begins.
- 614,108 **Last value** Where it ends, which is often today.
- 675,108 **Highest and lowest value** In brackets, one after the other.
- 498,50 **Highest point** Has a dot and a color of its own.
- 297,118 **Lowest point** Marked the same way, in another color.
- 440,122 [Period](#shade-blocks-of-periods) A shaded block of points. Here each one is a week long.
```

## Sparkline types

| Type | Draws | Good for |
| --- | --- | --- |
| `sparkline` | A line | Something that moves all the time, such as a temperature |
| `sparkcolumn` | A row of columns | An amount for each period, such as the sales of a day |
| `sparkwinloss` | A mark for each win, loss or draw | A row of results |

## Data for a sparkline

The values go in `dataset`, even though there is only one series. The chart never draws the `label`, but the tooltip shows it.

```js
dataset: [{ data: [{ label: "2024", value: 2401 }, { label: "2025", value: 2663 }] }]
```

An empty entry, `{}`, breaks the line. Set `connectNullData` to `1` to draw the line across the gap.

## Mark points on the line

A `sparkline` can mark four of its points. Each one has settings of its own:

| Point | Dot | Number | Color |
| --- | --- | --- | --- |
| The first | `showOpenAnchor` | `showOpenValue` | `openColor` |
| The last | `showCloseAnchor` | `showCloseValue` | `closeColor` |
| The highest | `showHighAnchor` | `showHighLowValue` | `highColor` |
| The lowest | `showLowAnchor` | `showHighLowValue` | `lowColor` |

The Nova themes show the dots and leave the numbers off. The first number stands on the left of the line, and the last one on the right. The highest and the lowest number follow in brackets. All four numbers take a lot of room, so pick one or two.

`anchorRadius` sets the size of all dots.

## Shade blocks of periods

`periodLength` shades blocks of points in the background, so that a year or a quarter stands out. `periodColor` and `periodAlpha` change the look of the blocks. In the chart below, one block is four years.

```js example title="Rockets launched to orbit" height=160 try="Years in a block = periodLength: 3|4|6"
{
  type: "sparkcolumn",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Launches to orbit",
      subCaption: "2014 to 2025",
      plotFillColor: "#3E92F0",
      highColor: "#F0722A",
      lowColor: "#D6469E",
      periodLength: 4,
    },
    dataset: [
      {
        data: [
          { label: "2014", value: 92 }, { label: "2015", value: 87 }, { label: "2016", value: 85 }, { label: "2017", value: 90 },
          { label: "2018", value: 114 }, { label: "2019", value: 102 }, { label: "2020", value: 114 }, { label: "2021", value: 146 },
          { label: "2022", value: 186 }, { label: "2023", value: 223 }, { label: "2024", value: 262 }, { label: "2025", value: 329 },
        ],
      },
    ],
  },
}
```

The blocks help readers count. The first column of the second block is 2018, for example. `highColor` and `lowColor` mark the highest and the lowest column.

```settings sparkline
highColor
lowColor
showHighLowValue
periodLength
periodColor
```

## Show small changes in a sparkline

The scale of a sparkline starts at zero, so a value that moves between 1,000 and 1,010 looks flat. Set `setAdaptiveYMin` to `1` to start the scale near the lowest value instead.

```js example title="Closer and farther" height=150 try="Scale starts near the lowest value = setAdaptiveYMin: 0|1"
{
  type: "sparkline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "To the Sun",
      subCaption: "First day of each month, 2026",
      setAdaptiveYMin: 1,
      lineColor: "#F0722A",
      lineThickness: 3,
      plotToolText: "<b>$label</b><br>$value million km",
    },
    dataset: [
      {
        data: [
          { label: "Jan", value: 147.1 }, { label: "Feb", value: 147.4 }, { label: "Mar", value: 148.2 }, { label: "Apr", value: 149.5 },
          { label: "May", value: 150.7 }, { label: "Jun", value: 151.7 }, { label: "Jul", value: 152.1 }, { label: "Aug", value: 151.8 },
          { label: "Sep", value: 151 }, { label: "Oct", value: 149.8 }, { label: "Nov", value: 148.5 }, { label: "Dec", value: 147.5 },
        ],
      },
    ],
    trendlines: [{ line: [{ startValue: 149.6, displayValue: " ", color: "#8A6EFF" }] }],
  },
}
```

With the setting on, readers see that Earth is farthest from the Sun in July. A sparkline has no axis that shows the cut. Side by side, a change of 3% and a change of 300% can then look the same.

This chart also has a [trend line](/docs/customization/trend-lines) at the average distance. A trend line prints its value at the left edge, over the title. Set its `displayValue` to a space to hide that text. To shade a range instead, add `isTrendZone: 1` with a `startValue` and an `endValue`.

## Show wins and losses

A `sparkwinloss` takes a letter in place of a number:

| `value` | Means | Drawn |
| --- | --- | --- |
| `"W"` | A win | Above the line |
| `"L"` | A loss | Below the line |
| `"D"` | A draw | A thin mark in the middle |

An empty entry leaves a gap, as for 2020 in the chart below, when there was no race.

```js example title="Cambridge in the Boat Race" height=140 try="The score = showValue: 0|1"
{
  type: "sparkwinloss",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Cambridge",
      subCaption: "Boat Race, 2012 to 2026",
      winColor: "#1FBD87",
      lossColor: "#F0507A",
      showValue: 1,
    },
    dataset: [
      {
        data: [
          { value: "W" }, { value: "L" }, { value: "L" }, { value: "L" }, { value: "W" }, { value: "L" }, { value: "W" }, { value: "W" },
          {}, { value: "W" }, { value: "L" }, { value: "W" }, { value: "W" }, { value: "W" }, { value: "W" },
        ],
      },
    ],
  },
}
```

`showValue: 1` prints the score, first the wins and then the losses. If there were draws, their number comes last. A `sparkwinloss` has no tooltip, so name the period in the title.

You can use it for any row of yes and no, such as builds that passed. In sports, `scoreless: 1` on an entry marks a match without a point, and `scoreLessColor` sets the color of that mark.

```settings sparkwinloss
winColor
lossColor
drawColor
scoreLessColor
showValue
periodLength
```

## Fit one in a table cell

To fit a sparkline in a table cell, leave out the title and set the four margins to `0`:

```js
chart: {
  theme: "nova-light",
  chartLeftMargin: 0,
  chartRightMargin: 0,
  chartTopMargin: 0,
  chartBottomMargin: 0,
}
```

A frame of 120 by 32 pixels is enough for a line. Give each cell an `id`, and draw one chart into each cell:

```js
for (const row of rows) {
  new FusionCharts({
    type: "sparkline",
    renderAt: row.cellId,
    width: 120,
    height: 32,
    dataFormat: "json",
    dataSource: { chart: smallChart, dataset: [{ data: row.values }] },
  }).render();
}
```

Put the name and the value in the table itself, where screen readers can reach them. Each cell is a chart of its own, so read [many charts on a page](/docs/advanced/many-charts) before you build a long table.

You can shrink any other chart the same way. Turn off everything but the data itself:

```js
chart: {
  theme: "nova-light",
  showLabels: 0,
  showYAxisValues: 0,
  showValues: 0,
  showLegend: 0,
  numDivLines: 0,
  chartLeftMargin: 0,
  chartRightMargin: 0,
  chartTopMargin: 0,
  chartBottomMargin: 0,
}
```

## Tooltip placeholders in a sparkline

The tooltip shows the label and the value of the point nearest to the pointer, so readers don't have to hit the line. In `plotToolText`, you can also use these:

| Placeholder | Gives |
| --- | --- |
| `$highDataValue` | The highest value of the whole line |
| `$lowDataValue` | The lowest value of the whole line |

In a `sparkline`, both placeholders are empty unless `showHighLowValue` is `1`. A `sparkcolumn` fills them in either way.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The values are in `data`. Put them in `dataset` |
| "Chart type not supported" | Load `fusioncharts/widgets` as well |
| A line that looks flat | Set `setAdaptiveYMin` to `1` |
| A very small line in a large space | Set the four margins to `0`, and leave out the title |
| "2.66K" in place of 2,663 | Set `formatNumberScale` to `0` |
| Numbers cut off on the right | Set `showHighLowValue` to `0`, or raise `chartRightMargin` |

## Related

```tiles
- [Sparkline demo](/demos/charts/sparkline) The lynx, with the code in every framework.
- [Win-loss demo](/demos/charts/win-loss) Results of fifteen years in one row.
- [All sparkline settings](/docs/api/settings/sparkline) Every setting, by the part of the chart it changes.
- [Dashboards](/docs/dashboards/overview) Several charts on one page that work as one.
```
