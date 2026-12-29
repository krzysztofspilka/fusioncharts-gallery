---
title: Scroll charts
line: Fit many columns into one chart
search: Scroll charts for a long list of columns
description: Fit many columns into one chart by showing a few at a time, with a scroll bar for the rest. Works for lines and areas too.
---

A scroll chart shows a few columns at a time, and readers scroll to the others. The columns stay wide and the labels stay readable, however many there are. The axis and the legend don't move.

Use a scroll chart when there are more labels than fit the width, and readers look at each one by itself. Don't use it when readers must compare the first value with the last, because the two are never on screen together. Many readers also don't scroll, so put what matters most in view.

The chart below holds all 23 men's World Cups. Drag the chart or the bar under it to reach the later ones, and change how many you see at once.

```js example title="Matches at every World Cup" height=420 try="Chart = type: scrollcolumn2d|scrollline2d|scrollarea2d" try="Shown at once = numVisiblePlot: 5|8|12"
{
  type: "scrollcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Matches played at every men's World Cup",
      numVisiblePlot: 8,
      showValues: 1,
      showLegend: 0,
    },
    categories: [
      {
        category: [
          { label: "1930" }, { label: "1934" }, { label: "1938" }, { label: "1950" }, { label: "1954" }, { label: "1958" },
          { label: "1962" }, { label: "1966" }, { label: "1970" }, { label: "1974" }, { label: "1978" }, { label: "1982" },
          { label: "1986" }, { label: "1990" }, { label: "1994" }, { label: "1998" }, { label: "2002" }, { label: "2006" },
          { label: "2010" }, { label: "2014" }, { label: "2018" }, { label: "2022" }, { label: "2026" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Matches",
        data: [
          { value: 18, color: "#8A6EFF" }, { value: 17, color: "#8A6EFF" }, { value: 18, color: "#8A6EFF" },
          { value: 22, color: "#8A6EFF" }, { value: 26, color: "#8A6EFF" }, { value: 35, color: "#1FBD87" },
          { value: 32, color: "#1FBD87" }, { value: 32, color: "#1FBD87" }, { value: 32, color: "#1FBD87" },
          { value: 38, color: "#1FBD87" }, { value: 38, color: "#1FBD87" }, { value: 52, color: "#F0722A" },
          { value: 52, color: "#F0722A" }, { value: 52, color: "#F0722A" }, { value: 52, color: "#F0722A" },
          { value: 64, color: "#3E92F0" }, { value: 64, color: "#3E92F0" }, { value: 64, color: "#3E92F0" },
          { value: 64, color: "#3E92F0" }, { value: 64, color: "#3E92F0" }, { value: 64, color: "#3E92F0" },
          { value: 64, color: "#3E92F0" }, { value: 104, color: "#F0507A" },
        ],
      },
    ],
  },
}
```

`numVisiblePlot` sets how many columns are in view. Each color marks one range of match counts. The largest step comes last, so it is out of view until readers scroll.

## When to use a scroll chart

| Your data | Use |
| --- | --- |
| Too many labels for the width, each read by itself | A scroll chart |
| A ranking where the top matters most | A [bar chart](/docs/charts/column-and-bar) with the first ten |
| Hundreds of points in a row | A [zoom line chart](/docs/charts/zoom-line), which shows the whole and the detail |
| Dates over months or years | [FusionStock](/docs/fusionstock/overview), with its own time navigator |
| Up to about a dozen long names | A [bar chart](/docs/charts/column-and-bar) |
| Labels that are slightly too long | A normal chart with [rotated or shortened labels](/docs/customization/labels) |

## Build a scroll chart

Before you start, [install FusionCharts](/docs/getting-started/quick-start). All scroll types are in the `fusioncharts/charts` file, which that page loads.

1. Set `type` to `scrollcolumn2d`, or to another [scroll type](#scroll-chart-types).
2. Write the labels in `categories`. A scroll chart needs them there, even with one series.
3. Add the values as an entry in `dataset`, one for each label and in the same order.
4. In `dataSource.chart`, set `numVisiblePlot` to the number of columns you want in view.
5. For dates, set `scrollToEnd` to `1` to open the chart at the latest one.
6. Set a `caption`, and set `theme` to `nova-light`.

This program shows four of eight columns. It leaves out `scrollToEnd`, so it opens at the first label:

```js program title="A first scroll chart"
{
  type: "scrollcolumn2d",
  dataSource: {
    chart: {
      caption: "Matches played at the World Cup",
      theme: "nova-light",
      numVisiblePlot: 4,
    },
    categories: [
      {
        category: [
          { label: "1998" }, { label: "2002" }, { label: "2006" }, { label: "2010" },
          { label: "2014" }, { label: "2018" }, { label: "2022" }, { label: "2026" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Matches",
        data: [
          { value: 64 }, { value: 64 }, { value: 64 }, { value: 64 },
          { value: 64 }, { value: 64 }, { value: 64 }, { value: 104 },
        ],
      },
    ],
  },
}
```

You should see four columns with a scroll bar under them. If you see a message in place of the columns, look it up under [common problems](#common-problems).

## The parts of a scroll chart

The settings use the names below. Each link leads to more about that part.

```js parts title="The parts of a scroll chart"
{
  type: "scrollcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Matches played at every men's World Cup",
      subCaption: "Drag to see the later ones",
      yAxisName: "Matches",
      numVisiblePlot: 7,
      showValues: 1,
      scrollShowButtons: 1,
      scrollHeight: 16,
    },
    categories: [
      {
        category: [
          { label: "1930" }, { label: "1934" }, { label: "1938" }, { label: "1950" }, { label: "1954" }, { label: "1958" },
          { label: "1962" }, { label: "1966" }, { label: "1970" }, { label: "1974" }, { label: "1978" }, { label: "1982" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Matches",
        color: "#8A6EFF",
        data: [
          { value: 18 }, { value: 17 }, { value: 18 }, { value: 22 }, { value: 26 }, { value: 35 },
          { value: 32 }, { value: 32 }, { value: 32 }, { value: 38 }, { value: 38 }, { value: 52 },
        ],
      },
    ],
  },
}
---
- 601,35 [Caption](/docs/customization/titles) The heading. It says what the chart is about.
- 502,57 [Subcaption](/docs/customization/titles) A good place to say that there is more to see.
- 34,153 [Y-axis](/docs/customization/axes) It stays in place, and it covers all the values, hidden ones too.
- 499,262 [Column](/docs/customization/columns-lines-and-markers) One value of your data. The row moves as you drag.
- 594,140 [Value](/docs/customization/values) The number printed on a column. Turn them all off with one setting.
- 334,321 [Handle](#style-the-scroll-bar) Its width shows how much of the data is in view.
- 560,321 [Scroll bar](#style-the-scroll-bar) A click or a drag moves to another part.
- 727,297 **Arrow button** It moves a small step. You can hide both buttons.
- 154,345 [Label](/docs/customization/labels) The name of a column. It scrolls along with it.
- 459,388 [Legend](/docs/customization/legend) The name and the color of the series. It never scrolls.
```

## Scroll chart types

Each type is the scrolling version of another chart. It takes the settings of that chart, and the ones for scrolling.

| Type | Scrolls through |
| --- | --- |
| `scrollcolumn2d`, `scrollbar2d` | [Columns and bars](/docs/charts/multi-series), with one series or more |
| `scrollline2d`, `scrollarea2d` | [Lines and areas](/docs/charts/multi-series) |
| `scrollstackedcolumn2d`, `scrollstackedbar2d` | [Stacks](/docs/charts/stacked) |
| `scrollcombi2d`, `scrollcombidy2d` | [Combinations](/docs/charts/combination) on one axis or two |
| `scrollmsstackedcolumn2d` | [Groups of stacks](/docs/charts/stacked) |
| `scrollmsstackedcolumn2dlinedy` | Groups of stacks with a line |

Bars scroll up and down, and all other types scroll from left to right. There are no 3D scroll types.

## Data for a scroll chart

A scroll chart takes `categories` and `dataset`, like every [multi-series chart](/docs/charts/multi-series).

```js
categories: [{ category: [{ label: "2022" }, { label: "2026" }] }],
dataset: [{ seriesName: "Matches", data: [{ value: 64 }, { value: 104 }] }],
```

> [!WARNING]
> A plain `data` list, as in `column2d`, gives the message "No data to display". Move the labels to `categories` and the values to `dataset`.

The chart holds all of your data from the start, but draws only the columns in view. A chart with 2,000 columns therefore opens quickly. The y-axis covers all values, so it doesn't change while readers scroll.

## Choose how many columns are in view

`numVisiblePlot` sets the number of columns that a scroll chart shows at once.

| `numVisiblePlot` | What the chart shows |
| --- | --- |
| Left out | As many as fit its width. A wider chart shows more |
| A number, such as `8` | That many at every width, also on a phone |
| `0` | All of them, without a scroll bar |

What the number counts depends on the type:

- **Labels** in most types.
- **Single columns** in `scrollcolumn2d`, in the combinations and in the groups of stacks. With two series of columns, `numVisiblePlot: 12` shows six labels.

When all columns fit, the chart has no scroll bar. You can use a scroll type for data that grows, and the bar appears when it is needed.

## Choose where the chart opens

A scroll chart opens at the first label. Two features change its position:

- `scrollToEnd: 1` opens the chart at the last label, such as the latest date.
- `chart.scrollTo()` moves the chart from your own code. It takes a number from `0` for the start to `1` for the end, so `0.5` goes to the middle.

The chart below ranks countries, so it opens at the start. Change `scrollToEnd`, or press the buttons that call `scrollTo`.

```js example title="Paris 2024 medals" height=460 try="Open at the end = scrollToEnd: 0|1" try="Shown at once = numVisiblePlot: 6|8|12"
{
  type: "scrollstackedbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Medals at the Paris 2024 Olympics",
      numVisiblePlot: 8,
      scrollToEnd: 0,
      showSum: 1,
    },
    categories: [
      {
        category: [
          { label: "United States" }, { label: "China" }, { label: "Japan" }, { label: "Australia" },
          { label: "France" }, { label: "Netherlands" }, { label: "Great Britain" }, { label: "Republic of Korea" },
          { label: "Italy" }, { label: "Germany" }, { label: "New Zealand" }, { label: "Canada" },
          { label: "Uzbekistan" }, { label: "Hungary" }, { label: "Spain" }, { label: "Sweden" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Gold",
        color: "#C99A1E",
        data: [
          { value: 40 }, { value: 40 }, { value: 20 }, { value: 18 }, { value: 16 }, { value: 15 }, { value: 14 }, { value: 13 },
          { value: 12 }, { value: 12 }, { value: 10 }, { value: 9 }, { value: 8 }, { value: 6 }, { value: 5 }, { value: 4 },
        ],
      },
      {
        seriesName: "Silver",
        color: "#8C97AD",
        data: [
          { value: 44 }, { value: 27 }, { value: 12 }, { value: 19 }, { value: 26 }, { value: 7 }, { value: 22 }, { value: 9 },
          { value: 13 }, { value: 13 }, { value: 7 }, { value: 7 }, { value: 2 }, { value: 7 }, { value: 4 }, { value: 4 },
        ],
      },
      {
        seriesName: "Bronze",
        color: "#F0722A",
        data: [
          { value: 42 }, { value: 24 }, { value: 13 }, { value: 16 }, { value: 22 }, { value: 12 }, { value: 29 }, { value: 10 },
          { value: 15 }, { value: 8 }, { value: 3 }, { value: 11 }, { value: 3 }, { value: 6 }, { value: 9 }, { value: 3 },
        ],
      },
    ],
  },
  actions: {
    "Go to the start": (chart) => chart.scrollTo(0),
    "Go to the end": (chart) => chart.scrollTo(1),
  },
  events: {
    scrollEnd(event, args) {
      console.log("Stopped at", args.scrollPosition);
    },
  },
}
```

The `scrollEnd` event runs when readers stop scrolling. `args.scrollPosition` holds the position, from `0` to `1`. Use it to load more data, or to move a second chart along with the first. The `scrollStart` event runs when the scrolling begins.

A scroll chart keeps its position when you change a setting or the data.

## Style the scroll bar

You can move the scroll bar and change its look. A thicker bar is easier to use with a finger. The chart below shows the teams of each World Cup as columns, and the goals per match as a line on the right axis.

```js example title="Teams and goals at the World Cup" height=440 try="Bar = scrollPosition: bottom|top" try="Thickness = scrollHeight: 8|14|22" try="Arrow buttons = scrollShowButtons: 0|1"
{
  type: "scrollcombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Teams and goals per match at every men's World Cup",
      pYAxisName: "Teams",
      sYAxisName: "Goals per match",
      sYAxisMaxValue: 6,
      pYAxisMaxValue: 60,
      numDivLines: 2,
      numVisiblePlot: 10,
      scrollHeight: 14,
      scrollShowButtons: 0,
      scrollThumbColor: "#8A6EFF",
      scrollTrackColor: "#E9E4FF",
    },
    categories: [
      {
        category: [
          { label: "1930" }, { label: "1934" }, { label: "1938" }, { label: "1950" }, { label: "1954" }, { label: "1958" },
          { label: "1962" }, { label: "1966" }, { label: "1970" }, { label: "1974" }, { label: "1978" }, { label: "1982" },
          { label: "1986" }, { label: "1990" }, { label: "1994" }, { label: "1998" }, { label: "2002" }, { label: "2006" },
          { label: "2010" }, { label: "2014" }, { label: "2018" }, { label: "2022" }, { label: "2026" },
        ],
      },
    ],
    dataset: [
      {
        seriesName: "Teams",
        color: "#3E92F0",
        data: [
          { value: 13 }, { value: 16 }, { value: 15 }, { value: 13 }, { value: 16 }, { value: 16 }, { value: 16 }, { value: 16 },
          { value: 16 }, { value: 16 }, { value: 16 }, { value: 24 }, { value: 24 }, { value: 24 }, { value: 24 }, { value: 32 },
          { value: 32 }, { value: 32 }, { value: 32 }, { value: 32 }, { value: 32 }, { value: 32 }, { value: 48 },
        ],
      },
      {
        seriesName: "Goals per match",
        parentYAxis: "S",
        renderAs: "line",
        color: "#F0722A",
        data: [
          { value: 3.89 }, { value: 4.12 }, { value: 4.67 }, { value: 4 }, { value: 5.38 }, { value: 3.6 }, { value: 2.78 }, { value: 2.78 },
          { value: 2.97 }, { value: 2.55 }, { value: 2.68 }, { value: 2.81 }, { value: 2.54 }, { value: 2.21 }, { value: 2.71 }, { value: 2.67 },
          { value: 2.52 }, { value: 2.3 }, { value: 2.27 }, { value: 2.67 }, { value: 2.64 }, { value: 2.69 }, { value: 2.96 },
        ],
      },
    ],
  },
}
```

`scrollPosition` takes `bottom` or `top`. In a bar chart, it takes `left` or `right`.

The settings for the color depend on the theme:

| Theme | Setting |
| --- | --- |
| `nova-light` and `nova-dark` | `scrollThumbColor` for the part you drag, and `scrollTrackColor` for the groove behind it |
| No theme, or an older one | `scrollColor` for both |

```settings scrollcolumn2d
numVisiblePlot
scrollToEnd
scrollColor
scrollHeight
scrollPadding
scrollPosition
scrollShowButtons
```

## Help readers find the rest of the data

- **Put the important columns first.** Some readers never scroll.
- **Say that there is more.** Use a subcaption such as "Drag to see the later ones".
- **Offer a data file.** A picture or a PDF holds only the part in view. [CSV and Excel files](/docs/export/chart-data) hold all of the data.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" | The data is in a plain `data` list. Use `categories` and `dataset` |
| "Chart type not supported" | Check the spelling of `type`, and load `fusioncharts/charts` |
| No scroll bar | All columns fit. Set a lower `numVisiblePlot` |
| Half as many labels as you asked for | `numVisiblePlot` counts single columns here. Double it for two series |
| Thin columns on a phone | `numVisiblePlot` is the same at every width. Lower it, or leave it out |
| `scrollColor` changes nothing | With a Nova theme, use `scrollThumbColor` and `scrollTrackColor` |
| The latest value is out of view | Set `scrollToEnd` to `1` |

## Related

```tiles
- [Scroll column demo](/demos/charts/scroll-column) The same chart with its code in every framework.
- [Scroll combination demo](/demos/charts/scroll-combination) Columns and a line that scroll together.
- [All scroll column settings](/docs/api/settings/scrollcolumn2d) Every setting, by the part of the chart it changes.
- [Labels](/docs/customization/labels) Rotate or shorten the names before you add scrolling.
```
