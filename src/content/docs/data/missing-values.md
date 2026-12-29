---
title: Missing values
line: Show a gap, or join the line across it
search: Show missing values as gaps in a chart
description: Show a gap where a value is missing or join the line across it, and keep zeros apart from unknown numbers.
---

When your data has no number for a day or a month, leave `value` out of that entry and keep its label. FusionCharts then shows a gap, and the name stays on the axis, so readers see where something is missing. You don't need a setting for that.

This page shows how to join a line across a gap, and what each kind of chart does with a missing value.

```js example title="Sunrise in Narvik, north of the Arctic Circle" height=400 try="Join the gaps = dataSource.chart.connectNullData: 0|1" try="Chart = type: line|column2d|area2d"
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Sunrise in Narvik, north of the Arctic Circle",
      subCaption: "First day of each month in 2026. In summer the sun never sets.",
      yAxisName: "Hour of sunrise",
      connectNullData: 0,
      drawAnchors: 1,
      lineColor: "#8A6EFF",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Jan" },
      { label: "Feb", value: 9.2 },
      { label: "Mar", value: 7.2 },
      { label: "Apr", value: 6 },
      { label: "May", value: 3.7 },
      { label: "Jun" },
      { label: "Jul" },
      { label: "Aug", value: 3 },
      { label: "Sep", value: 5.2 },
      { label: "Oct", value: 7.1 },
      { label: "Nov", value: 8.1 },
      { label: "Dec", value: 10.7 },
    ],
  },
}
```

In Narvik the sun doesn't rise at the start of January, and doesn't set at the start of June and July. There is no hour of sunrise on those days, so the three entries hold a label and nothing else, and the line breaks.

Press "On" next to "Join the gaps", and the chart draws a line straight through the summer. The line then says that the sun came up at about half past three in June, which is false. Here the gap is the better choice.

## What counts as missing

| Value | What the chart does |
| --- | --- |
| No `value` | Leaves a gap |
| `null`, `""` or `NaN` | Leaves a gap |
| Text that isn't a number, such as `"n/a"` | Leaves a gap |
| `0` | Draws a zero |

> [!WARNING]
> Don't turn unknown values into `0`. A zero means that somebody measured zero. Readers would take it for a real number, and a line would fall to the bottom of the chart.

A missing value can become a zero in your own code. In JavaScript, `Number(null)` and `Number("")` are both `0`, and so is `value || 0` for a missing value. Check for the missing value first:

```js
const data = rows.map((row) => ({
  label: row.month,
  ...(row.total == null ? {} : { value: row.total }),
}));
```

## Keep an entry for every name

A gap shows only if the entry is there. If the whole entry is missing, the chart draws its neighbors side by side.

This happens most with rows from a database, because a query returns nothing for a month without rows. Go through the full list of names in your code, and add an entry for each one. [Load from a database](/docs/data/from-a-database#fill-the-months-without-rows) has the code for months.

## Join the line across a gap

Join the line only when the trend across the gap is safe to assume, such as in a yearly figure that skips two years.

1. **Keep the entries without a value**, so the distance on the axis stays right.
2. **Set `connectNullData: 1`** in `chart`. The line now runs straight from the last known point to the next one.
3. **Add `dashed: 1`** to the last point before the gap. The chart draws that stretch as dashes, which tells readers that it is a guess.
4. **Say what the dashes mean**, in the subcaption or in the text next to the chart.

This chart has all four. The dots are the years with a figure, and the dashes join them across the years without one.

```js example title="Beijing's air has become three times cleaner" height=400
{
  type: "line",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Beijing's air has become three times cleaner",
      subCaption: "Yearly average of fine dust (PM2.5) in µg/m³. Dashes join years without a figure.",
      connectNullData: 1,
      drawAnchors: 1,
      lineColor: "#1FBD87",
    },
    data: [
      { label: "2013", value: 89.5, dashed: 1 },
      { label: "2014" },
      { label: "2015" },
      { label: "2016" },
      { label: "2017", value: 58, dashed: 1 },
      { label: "2018" },
      { label: "2019" },
      { label: "2020", value: 38 },
      { label: "2021", value: 33 },
      { label: "2022", value: 30 },
      { label: "2023", value: 32, dashed: 1 },
      { label: "2024" },
      { label: "2025", value: 27 },
    ],
  },
}
```

| Setting | Works on |
| --- | --- |
| `connectNullData` | Line and area charts, curved ones too, with one series or several |
| `dashed` | `line` and `msline`. A spline or an area draws the joined stretch like the rest |

```settings line
connectNullData
drawAnchors
```

## Show a point between two gaps

A line needs two points next to each other. A single value between two gaps has nothing to connect to, so readers don't see it. Set `drawAnchors: 1`, and every known point gets a dot. The Nova themes draw no dots unless you ask for them.

Use dots on any line with gaps. They show which values were measured, even where the line is joined.

## What each kind of chart does

| Chart | A missing value |
| --- | --- |
| Line, spline and area | Breaks the line, unless you join it |
| Column and bar | Leaves an empty place over the name |
| Pie and doughnut | Has no slice. The percentages are counted without it |
| Stacked column and bar | Leaves the part out. The total covers only the values that are there |
| Stacked area | Leaves a hole, and the areas above it drop down |
| Heat map | Leaves the cell empty |

> [!WARNING]
> In a stacked area, a missing part makes everything on top of it fall, and it looks as if the other parts had changed. Use stacked columns for data with gaps, and say in the chart's text that a total isn't complete.

FusionStock charts have a real time axis and rules of their own. [Data and dates](/docs/fusionstock/data-and-dates) covers their missing values.

## Missing values in several series

Each series matches its values to the categories by position. Put an empty object where a value is missing, so the later values stay in place.

```js
categories: [{ category: [{ label: "Jan" }, { label: "Feb" }, { label: "Mar" }] }],
dataset: [
  { seriesName: "North", data: [{ value: 12 }, {}, { value: 15 }] },
  { seriesName: "South", data: [{ value: 9 }, { value: 11 }, { value: 10 }] },
]
```

North has no value for February here. Without the `{}`, the 15 would move to February, and March would be empty.

`connectNullData` belongs to the whole chart. To join the gaps of one line and leave another line broken, draw the lines in separate charts.

## Say why a value is missing

Give the reason in the label, because it sits right under the gap. `<br>` starts a second line:

```js
{ label: "Jun<br>sensor off" }
```

A sentence in the `subCaption` works too, as in both charts on this page. If the last value is missing because the period isn't over, you can also leave that period out until it is complete.

## When there are no values at all

- **An empty `data` list.** The chart says "No data to display". You can [change that message](/docs/customization/messages).
- **Entries with labels and no values.** The chart draws its axis and the names, with nothing over them. To show a message instead, check the values yourself and pass an empty list.

## Common problems

| What you see | What to do |
| --- | --- |
| The line drops to zero | The missing value became a `0` in your code. Leave `value` out instead |
| No gap, although a month is missing | The entry isn't there at all. Add one with a label and no value |
| Values under the wrong name | A series has no entry for a missing value. Put `{}` in its place |
| A joined line has no dashes | `dashed` is on the wrong point. Put it on the last point before the gap |

## Related

```tiles
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [Line and area charts](/docs/charts/line-and-area) Every setting for lines.
- [Messages](/docs/customization/messages) What a chart says when it can't draw.
- [Dates and data in FusionStock](/docs/fusionstock/data-and-dates) Long series with a real date axis.
```
