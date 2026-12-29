---
title: Choose a chart
line: Find the chart that answers your question
search: Which chart to use for your question
description: Start from the question your readers have, and find the chart that answers it, with a link to each one.
---

Use this page to pick one of the more than a hundred chart types in FusionCharts. Start from the question your readers want answered, not from the look of a chart. "Which source makes the most electricity?" and "Is wind catching up with gas?" need different charts, even with the same numbers.

If you know the name of the chart you want, [look it up](#look-up-a-chart-by-its-name) instead.

## Pick a chart in three steps

1. **Write the question down** in one sentence, as a reader would say it. If you need two sentences, you need two charts.
2. **Find the question below.** The tables ask what your data looks like, so count the things you compare and the points in time.
3. **Try the first pick with your real data.** Long names and one huge value show up only there. Then change `type` and compare.

| The question | Go to |
| --- | --- |
| Which one is bigger? | [Compare sizes](#compare-sizes) |
| How does it change? | [Show change over time](#show-change-over-time) |
| What is it made of? | [Show the parts of a total](#show-the-parts-of-a-total) |
| How far apart are the values? | [Show the spread of values](#show-the-spread-of-values) |
| How far is it from normal? | [Show the distance from a target](#show-the-distance-from-a-target) |
| Do two things go together? | [Show how two measures relate](#show-how-two-measures-relate) |
| Where does it go? | [Show a flow](#show-a-flow) |
| Are we on target? | [Show one number against a goal](#show-one-number-against-a-goal) |
| When or where does it happen? | [Show a plan or a place](#show-a-plan-or-a-place) |

## Why the question matters

This chart always draws the same twelve numbers. The buttons change only `type`, and each type answers another question.

```js example title="UK electricity from gas, nuclear, wind and solar" height=420 try="Question = type: mscolumn2d|msline|stackedcolumn2d"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "UK electricity from gas, nuclear, wind and solar",
      yAxisName: "Terawatt hours",
      drawAnchors: 1,
    },
    categories: [{ category: [{ label: "2010" }, { label: "2015" }, { label: "2020" }, { label: "2025" }] }],
    dataset: [
      { seriesName: "Gas", data: [{ value: 175.7 }, { value: 99.9 }, { value: 111.9 }, { value: 93.2 }] },
      { seriesName: "Nuclear", data: [{ value: 62.1 }, { value: 70.3 }, { value: 50.2 }, { value: 35.9 }] },
      { seriesName: "Wind and solar", data: [{ value: 10.3 }, { value: 47.8 }, { value: 88.2 }, { value: 106.6 }] },
    ],
  },
}
```

- **Columns** show which source was bigger in a year, because they stand side by side.
- **Lines** show which way each source is going, because the eye follows a slope.
- **A stack** shows how much the sources make together. The change of nuclear alone is hard to see in it.

All three types read the same shape of data, so you can try another type before you decide.

## Compare sizes

Columns and bars show best which value is bigger, because people judge lengths well.

| Your data | Use |
| --- | --- |
| Up to about ten things with short names | [Columns](/docs/charts/column-and-bar) |
| Long names, or a long list | [Bars](/docs/charts/column-and-bar) |
| Two or three numbers for each thing | [Multi-series columns](/docs/charts/multi-series) |
| An actual value against a goal | [Overlapped columns](/docs/charts/overlapped) or a [bullet](/docs/gauges/bullet) |
| Several qualities of a few things | [Radar](/docs/charts/radar) |
| Tiny and huge values side by side | [Logarithmic](/docs/charts/logarithmic) |

## Show change over time

A line shows how a value changes, because time runs from left to right. The number of points decides which kind of line.

| Your data | Use |
| --- | --- |
| Up to about 50 points | [Line](/docs/charts/line-and-area) |
| Hundreds of points, by label | [Zoom line](/docs/charts/zoom-line) |
| Dates, and years of them | [FusionStock](/docs/fusionstock/overview) |
| New values every second | [Real-time](/docs/charts/real-time) |
| Two measures in different units | [Combination](/docs/charts/combination) |
| Values that go up in jumps | [Step line](/docs/charts/spline-and-step) |
| Prices with open, high, low and close | [Candlestick](/docs/charts/candlestick) |
| A trend inside a sentence or a table | [Sparkline](/docs/charts/sparklines) |

## Show the parts of a total

These charts split a total into parts. Use them only when the parts add up to something, such as 100% or a budget.

| Your data | Use |
| --- | --- |
| Two to six parts of one total | [Pie or doughnut](/docs/charts/pie-and-doughnut) |
| Parts of several totals | [Stacked columns](/docs/charts/stacked) |
| Totals whose size matters too | [Marimekko](/docs/charts/marimekko) |
| Many parts, in groups | [Treemap](/docs/charts/treemap) |
| Parts within parts | [Sunburst](/docs/charts/sunburst) |
| Steps that lead from one total to another | [Waterfall](/docs/charts/waterfall) |
| The few causes behind most of a problem | [Pareto](/docs/charts/pareto) |

A pie answers a question about the whole, and bars answer a question about sizes. The buttons under this chart switch between the two:

```js example title="What Earth's crust is made of" height=380 try="Chart = type: pie2d|bar2d"
{
  type: "pie2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "What Earth's crust is made of",
      subCaption: "Share of its mass",
      numberSuffix: "%",
      showLegend: 0,
      showValues: 1,
      paletteColors: "#1FBD87,#8A6EFF,#F0722A,#3E92F0,#12C0DE",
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

The pie shows that oxygen is nearly half of the total. The bars don't show the half, but they show that aluminum is ahead of iron.

## Show the spread of values

Two groups can have the same average, with values close to it in one group and far from it in the other. These charts show the difference.

| Your data | Use |
| --- | --- |
| Many values in each of several groups | [Box and whisker](/docs/charts/box-and-whisker) |
| Values you counted in ranges, such as ages | [Columns](/docs/charts/column-and-bar) without space between them |
| A measurement that is not exact | [Error bars](/docs/charts/error-bars) |
| Every single value | [Scatter](/docs/charts/scatter-and-bubble) |

## Show the distance from a target

Use these charts when the distance from a target or an average says more than the number itself.

| Your data | Use |
| --- | --- |
| Gains and losses | [Columns](/docs/charts/column-and-bar), which hang below the line when a value is negative |
| Values against one limit | Any chart with axes and a [trend line](/docs/customization/trend-lines) |
| Values that should stay in a range | The same, with a [trend zone](/docs/customization/trend-lines) |
| Wins and losses in a row | [Win/loss sparkline](/docs/charts/sparklines) |

## Show how two measures relate

These charts show a pattern between two measures, such as height and weight. Each point is one thing, and its place gives both numbers.

| Your data | Use |
| --- | --- |
| Pairs of numbers | [Scatter](/docs/charts/scatter-and-bubble) |
| Pairs of numbers, and a size | [Bubble](/docs/charts/scatter-and-bubble) |
| Thousands of points | [Zoom scatter](/docs/charts/zoom-scatter) |
| Two lists and a value where they meet | [Heat map](/docs/charts/heat-map) |
| Points that readers should pick from | [Select scatter](/docs/charts/select-scatter) |

## Show a flow

Flow charts follow an amount from one place or stage to the next. In a sankey or a chord diagram, the width of a band is the amount.

| Your data | Use |
| --- | --- |
| Amounts that move through stages | [Sankey](/docs/charts/sankey) |
| Trade both ways in one group | [Chord](/docs/charts/chord) |
| People who drop out at every step | [Funnel](/docs/charts/funnel-and-pyramid) |
| Things that are linked, such as people or servers | [Boxes and lines](/docs/charts/draggable) |

## Show one number against a goal

A gauge shows one number. Use it for the few figures people check every day, and use bars when there are many figures.

| Your data | Use |
| --- | --- |
| One value on a scale with zones | [Angular gauge](/docs/gauges/angular) |
| The same, in a narrow space | [Linear gauge](/docs/gauges/linear) or a [bullet](/docs/gauges/bullet) |
| Progress on a few goals | [Radial bar](/docs/gauges/radial-bar) |
| Good or bad, nothing between | [Bulb](/docs/gauges/bulb) |

- **To draw a target on another chart**, add a [trend line](/docs/customization/trend-lines) to any chart with axes.
- **To let readers change the numbers**, for example in a budget, use a [draggable chart](/docs/charts/draggable).

## Show a plan or a place

Plans and maps have charts of their own.

| Your data | Use |
| --- | --- |
| Tasks with a start and an end | [Gantt](/docs/charts/gantt) |
| A value for each country or region | [Map](/docs/fusionmaps/overview) |
| Places on a map | [Map markers](/docs/fusionmaps/markers) |

## Rules for every chart

- **Try bars first.** People compare lengths better than angles or colors. If bars answer the question, use bars.
- **Keep series few.** More than five or six lines in one chart are hard to follow. Show the main ones, or make several small charts.
- **Skip 3D for exact values.** Depth makes heights harder to compare.
- **Start columns at zero.** FusionCharts does so by itself. A line may start higher, because it shows change and not size.
- **Check the smallest screen.** Bars and lines work on a phone. A chart with thirty columns doesn't.

## Common mistakes

| What goes wrong | Do this instead |
| --- | --- |
| A pie with ten slices | Sort the values and use bars, or put the small ones into "Other" |
| A line between things that have no order, such as countries | Use columns. A line suggests that one point leads to the next |
| Two y-axes, so that two lines seem to meet | Two charts under each other, or a [combination](/docs/charts/combination) with clear axis names |
| One huge value that flattens all others | A [logarithmic axis](/docs/charts/logarithmic), or a sentence about the huge value |
| A gauge for every number on the page | One gauge for the main figure, and a table or bars for the rest |

## Look up a chart by its name

- [Chart types](/docs/charts) lists every chart, sorted by kind.
- [Gauges](/docs/gauges) lists every gauge.
- [Every chart setting](/docs/api/settings) goes by the word you write in `type`, such as `stackedcolumn2dlinedy`.

## Related

```tiles
- [Chart demos](/demos/charts) Every chart on real data, with its code.
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [Combination charts](/docs/charts/combination) Columns and lines in one chart.
- [Dashboards](/docs/dashboards/overview) Several charts that work together.
```
