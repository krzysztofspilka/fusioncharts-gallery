---
title: Labels
line: Keep the names on a chart readable
search: Rotate, wrap or hide chart axis labels
description: Turn, wrap, thin out, style or hide the names along the axis and around a pie, so readers can read them.
---

Make the names on a chart readable, and choose which ones appear. Labels stand under the columns, beside the bars or around a pie. Each one comes from the `label` of an entry in your data.

Use this page when names are long or when there are too many. It also shows how to highlight one name. In other cases, leave the labels alone. The chart measures them, wraps long ones and turns them when there are many.

Before you start, you need a chart on your page. The [quick start](/docs/getting-started/quick-start) makes one. The settings here go into `chart`, inside `dataSource`, unless the text names an entry of the data.

```js example title="The largest telescope mirrors" height=440 try="Labels = labelDisplay: auto|rotate|stagger|wrap" try="Slanted = slantLabels: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest telescope mirrors",
      numberSuffix: " m",
      labelDisplay: "rotate",
      slantLabels: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "Southern African Large Telescope", value: 11 },
      { label: "Hobby-Eberly Telescope", value: 11 },
      { label: "Gran Telescopio Canarias", value: 10.4 },
      { label: "Keck I and II", value: 10 },
      { label: "Large Binocular Telescope", value: 8.4 },
      { label: "Subaru Telescope", value: 8.2 },
      { label: "Very Large Telescope", value: 8.2 },
    ],
  },
}
```

The first row of buttons sets `labelDisplay`. Slanted labels need `rotate` in that row, because `slantLabels` changes only turned labels.

## Add labels

In a chart with one series, write the label in the same entry as the value:

```js
data: [
  { label: "Keck I and II", value: 10 },
  { label: "Subaru Telescope", value: 8.2 },
]
```

In a chart with several series, all series share the same names. Write the labels in a list called `categories`. The values of each series follow the same order:

```js
categories: [{ category: [{ label: "2024" }, { label: "2025" }] }],
dataset: [
  { seriesName: "Men", data: [{ value: 12 }, { value: 14 }] },
  { seriesName: "Women", data: [{ value: 11 }, { value: 15 }] },
]
```

Every setting for a single entry on this page works for an entry of `category` too.

## Choose how the names are laid out

`labelDisplay` sets one layout, and the chart keeps it at every width:

| `labelDisplay` | What it does | Good for |
| --- | --- | --- |
| `auto` | Wraps, or turns the labels if there are many | Most charts. This is the default |
| `wrap` | Breaks long labels into lines | Names of two or three words |
| `rotate` | Turns them upright, or slanted with `slantLabels: 1` | Many short names, such as dates |
| `stagger` | Puts them on two levels, or more with `staggerLines` | Names a little too wide for one row |
| `none` | Leaves them as they are, even if they overlap | Names you know will fit |

Turned labels are the hardest to read. To avoid them, combine `labelDisplay: "wrap"` with `rotateLabels: 0`. When there are too many labels, the chart then leaves some out and turns none.

## Keep long names readable

If names are longer than two words, use a [bar chart](/docs/charts/column-and-bar). Its labels lie flat and have more room. Set `type` to `bar2d`, and keep your data as it is.

```js example title="Long names on bars" height=380 try="Room for the names = maxLabelWidthPercent: 10|20|40"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The largest telescope mirrors",
      numberSuffix: " m",
      maxLabelWidthPercent: 40,
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Southern African Large Telescope", value: 11 },
      { label: "Hobby-Eberly Telescope", value: 11 },
      { label: "Gran Telescopio Canarias", value: 10.4 },
      { label: "Keck I and II", value: 10 },
      { label: "Large Binocular Telescope", value: 8.4 },
    ],
  },
}
```

This chart has the same names as the first one, and all of them fit on one line. `maxLabelWidthPercent` limits the share of the width that names may take. Press "10", and the names are cut to leave more room for the bars.

On a column chart, the limit is a height. `maxLabelHeight` sets it in pixels. Without a limit, long names can leave little height for the columns.

When a name doesn't fit, the chart cuts it and adds three dots. A [tooltip](/docs/customization/tooltips) over the cut label shows the full name. A phone has no mouse to open that tooltip, so use short names there.

## Show fewer labels

With days or hours along the axis, one label for each point is too many. `labelStep: 7` shows every seventh label, starting with the first. All the data stays on the chart.

```js example title="Moonlight in December" height=380 try="Show every = labelStep: 1|3|7"
{
  type: "splinearea",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How much of the Moon was lit, December 2026",
      numberSuffix: "%",
      yAxisMaxValue: 100,
      labelStep: 7,
      paletteColors: "#8A6EFF",
    },
    data: [
      { label: "Dec 1", value: 52.9 }, { label: "Dec 2", value: 42.1 }, { label: "Dec 3", value: 32 }, { label: "Dec 4", value: 22.8 },
      { label: "Dec 5", value: 15 }, { label: "Dec 6", value: 8.6 }, { label: "Dec 7", value: 4 }, { label: "Dec 8", value: 1.2 },
      { label: "Dec 9", value: 0.2 }, { label: "Dec 10", value: 1 }, { label: "Dec 11", value: 3.5 }, { label: "Dec 12", value: 7.7 },
      { label: "Dec 13", value: 13.5 }, { label: "Dec 14", value: 20.5 }, { label: "Dec 15", value: 28.7 }, { label: "Dec 16", value: 37.9 },
      { label: "Dec 17", value: 47.7 }, { label: "Dec 18", value: 57.9 }, { label: "Dec 19", value: 68.2 }, { label: "Dec 20", value: 77.9 },
      { label: "Dec 21", value: 86.6 }, { label: "Dec 22", value: 93.5 }, { label: "Dec 23", value: 98.1 }, { label: "Dec 24", value: 99.9 },
      { label: "Dec 25", value: 98.6 }, { label: "Dec 26", value: 94.3 }, { label: "Dec 27", value: 87.6 }, { label: "Dec 28", value: 78.9 },
      { label: "Dec 29", value: 69 },
    ],
  },
}
```

All 29 days are still on the chart, as the tooltips show. With `labelStep: 1` the names touch each other. With `7` there is one name for each week.

Without `labelStep`, the chart leaves out labels only when they can't fit even if turned. It skips them at an even distance. Set `labelStep` when the remaining labels should have a meaning, such as every Monday.

For real dates over months or years, use [FusionStock](/docs/fusionstock/overview). Its axis changes between days and years as the reader zooms.

## Labels on line and area charts

On a line or area chart, the first point is near the edge, and its label is centered under it. When a long first or last name reaches over the edge, the chart makes the plotting area narrower. No label is cut.

To set that room yourself, use `canvasPadding`. It moves the first and the last point inward, in pixels. [Spacing](/docs/customization/spacing) shows an example.

## Labels on pie and doughnut charts

On a pie or doughnut chart, each label sits beside its slice, joined by a thin line. The label also holds the percentage, unless you set `showValues: 0`. If two labels would overlap, the chart leaves one out.

```js example title="What Earth's crust is made of" height=420 try="Names = showLabels: 0|1" try="Position = labelPosition: outside|inside"
{
  type: "pie2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What Earth's crust is made of, by weight",
      showLabels: 1,
      labelPosition: "outside",
      showLegend: 0,
      paletteColors: "#3E92F0,#F0722A,#C99A1E,#F0507A,#1FBD87",
    },
    data: [
      { label: "Oxygen", value: 46.6 },
      { label: "Silicon", value: 27.7 },
      { label: "Aluminum", value: 8.1 },
      { label: "Iron", value: 5 },
      { label: "Other", value: 12.6 },
    ],
  },
}
```

Names inside the slices leave more room for the pie on a phone. They fit only in wide slices. These settings help with the narrow ones:

- `minAngleForLabel` hides the names of slices narrower than that many degrees. It works with `labelPosition: "inside"`.
- `skipOverlapLabels: 0` shows every label, even where two touch.
- `manageLabelOverflow: 1` cuts a label that would run off the edge of the chart.

You can also set `labelPosition` on one entry of the data. For example, put the names of the large slices inside and keep the others outside.

## Hide the labels

`showLabels: 0` hides all of them, and `showLabel: 0` on an entry hides that one.

You can also turn all labels off and then show a few with `showLabel: 1` on their entries. Use this on a long line where readers need only the first and the last date.

## Style the labels

The font settings start with `labelFont`. They work in `chart` for all labels, or on one entry. To highlight one name, style only its entry:

```js example title="One label that stands out" height=360 try="Same color as the column = useDataPlotColorForLabels: 0|1"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hours of sleep a day",
      labelFontSize: 14,
      useDataPlotColorForLabels: 0,
      showValues: 1,
      paletteColors: "#8A6EFF,#F0722A,#1FBD87,#3E92F0",
    },
    data: [
      { label: "Giant armadillo", value: 18.1 },
      { label: "Human", value: 8, labelFontBold: 1, labelBgColor: "#F0722A", labelFontColor: "#1E1B3A", labelBorderPadding: 5, labelBorderRadius: 4 },
      { label: "Asian elephant", value: 3.9 },
      { label: "Horse", value: 2.9 },
    ],
  },
}
```

In this example, `labelFontSize` in `chart` makes every name larger. The entry "Human" adds its own background and padding. The button turns on `useDataPlotColorForLabels`, which gives each label the color of its column.

Labels take a few HTML tags. `<br>` starts a new line, and `<b>` makes a word bold. [Titles](/docs/customization/titles#break-a-line-or-style-a-word) lists all of them.

## Make a label clickable

`labelLink` on an entry opens an address when a reader clicks its name. On the chart itself, it applies to all the labels at once.

```js
data: [{ label: "Subaru Telescope", value: 8.2, labelLink: "https://example.com/subaru" }]
```

To run your own code instead, listen for the `dataLabelClick` event. It passes the text of the label and its position in the data. Click a name in this chart, and the box under the chart shows both:

```js example title="Click a label" height=320
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Click a name",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A",
    },
    data: [
      { label: "Keck I and II", value: 10 },
      { label: "Large Binocular Telescope", value: 8.4 },
      { label: "Subaru Telescope", value: 8.2 },
    ],
  },
  events: {
    dataLabelClick(event, args) {
      console.log(`${args.text}, entry ${args.dataIndex}`);
    },
  },
}
```

The first entry has the index 0. To make the columns or slices clickable, use the `link` setting. [Drill-down](/docs/interactivity/drill-down) explains it.

## Common problems

| What you see | What to do |
| --- | --- |
| Names stand on their side | Use a bar chart, or set `labelDisplay: "wrap"` with `rotateLabels: 0` |
| Some names are missing | There are too many to fit. Set `labelStep`, or make the chart wider |
| Names end in three dots | Raise `maxLabelHeight` on columns, or `maxLabelWidthPercent` on bars |
| Names take half of the chart | Lower the same two settings |
| `slantLabels` does nothing | It needs turned labels, with `labelDisplay: "rotate"` |
| "No data to display" in a chart with several series | Put the names in `categories`, not in the data of a series |

## All label settings

```settings column2d
showLabels
labelDisplay
rotateLabels
slantLabels
staggerLines
labelStep
maxLabelHeight
useEllipsesWhenOverflow
labelPadding
labelFont
labelFontSize
labelFontColor
labelFontBold
labelFontItalic
labelBgColor
labelBorderColor
labelBorderPadding
labelBorderRadius
labelAlpha
labelLink
useDataPlotColorForLabels
```

## Related

```tiles
- [Values](/docs/customization/values) Show the numbers on the columns, lines and slices.
- [Tooltips](/docs/customization/tooltips) Put the long name where there is room for it.
- [Special characters](/docs/data/special-characters) Write signs, accents and line breaks in a label.
```
