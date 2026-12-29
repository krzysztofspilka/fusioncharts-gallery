---
title: Kagi chart
line: Follow a price by its turns
search: Kagi charts: follow a price by its turns
description: Follow a price by its turns instead of by the day, so small moves disappear and rises and falls stand out.
---

A kagi chart shows the turns of a price and leaves out the small moves between them. The chart is one line. It goes up while the price rises, however long that takes. When the price moves back by an amount that you choose, called the reversal, the line steps to the right and goes the other way.

Kagi charts come from Japan, where traders used them in the 1870s. This page shows you how to build one and how to choose the reversal.

```js example title="The dollar in yen, turn by turn" height=440 try="Yen needed for a turn = reversalValue: 1|2|3" try="Dots = drawAnchors: 0|1"
{
  type: "kagi",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The turns of the dollar in yen, 2026",
      subCaption: "The last rate of every week",
      numberPrefix: "¥",
      yAxisMinValue: 150,
      yAxisMaxValue: 166,
      reversalValue: 2,
      rallyColor: "#1FBD87",
      declineColor: "#F0507A",
      rallyThickness: 4,
      declineThickness: 2,
      showValues: 0,
      drawAnchors: 0,
    },
    data: [
      { label: "Dec 29", value: 156.72 }, { label: "Jan 5", value: 158.07 }, { label: "Jan 12", value: 158.02 },
      { label: "Jan 19", value: 157.57 }, { label: "Jan 26", value: 154.34 }, { label: "Feb 2", value: 157.1 },
      { label: "Feb 9", value: 152.77 }, { label: "Feb 16", value: 154.99 }, { label: "Feb 23", value: 156.05 },
      { label: "Mar 2", value: 157.64 }, { label: "Mar 9", value: 159.54 }, { label: "Mar 16", value: 159.26 },
      { label: "Mar 23", value: 160.16 }, { label: "Mar 30", value: 159.64 }, { label: "Apr 6", value: 159.22 },
      { label: "Apr 13", value: 158.1 }, { label: "Apr 20", value: 159.35 }, { label: "Apr 27", value: 156.76 },
      { label: "May 4", value: 156.64 }, { label: "May 11", value: 158.69 }, { label: "May 18", value: 159.2 },
      { label: "May 25", value: 159.23 }, { label: "Jun 1", value: 160.26 }, { label: "Jun 8", value: 160.24 },
      { label: "Jun 15", value: 161.37 }, { label: "Jun 22", value: 161.67 }, { label: "Jun 29", value: 160.9 },
      { label: "Jul 6", value: 161.31 }, { label: "Jul 13", value: 162.43 }, { label: "Jul 20", value: 163.71 },
      { label: "Jul 27", value: 159.16 }, { label: "Aug 3", value: 157.54 }, { label: "Aug 10", value: 159.21 },
      { label: "Aug 17", value: 158.91 }, { label: "Aug 24", value: 159.97 }, { label: "Aug 31", value: 156.11 },
      { label: "Sep 7", value: 153.71 }, { label: "Sep 14", value: 156.87 }, { label: "Sep 21", value: 157.18 },
      { label: "Sep 28", value: 157.81 }, { label: "Oct 5", value: 158.34 }, { label: "Oct 12", value: 158 },
      { label: "Oct 19", value: 156.87 }, { label: "Oct 26", value: 157.47 },
    ],
  },
}
```

The line is thick and green after the price passed its last high. It is thin and red after the price fell below its last low. The chart holds 44 weeks in a few steps, and the rise to the high of July is easy to see.

The bottom axis has no fixed scale of time. One step can stand for one week or for ten.

## When to use a kagi chart

Use a kagi chart when readers ask where a price turned, not what the price was on a certain day.

| Your data | Use instead |
| --- | --- |
| Readers need to know how long a move took | A [line chart](/docs/charts/line-and-area) |
| The highest and lowest price of each day matter | A [candlestick chart](/docs/charts/candlestick) |
| Several prices, compared with each other | [One line for each](/docs/charts/multi-series) |
| Years of prices with zoom | [FusionStock](/docs/fusionstock/overview) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The kagi chart is in the module `fusioncharts/powercharts`, which you load after the main one.

You need a list of periods and prices, sorted from the oldest to the newest.

## Build a kagi chart

1. **Set the type** to `kagi`.
2. **Add the prices.** Each entry in `data` has a `label` and a `value`.
3. **Set the reversal.** `reversalValue` is the amount the price has to move back before the line turns.
4. **Set the axis.** Set `yAxisMinValue` a little below the lowest price. A price rarely comes near zero.
5. **Hide the values** with `showValues: 0`, so that the numbers don't cover the line.

```js program title="A first kagi chart"
{
  type: "kagi",
  dataSource: {
    chart: {
      caption: "The turns of the dollar in yen, early 2026",
      numberPrefix: "¥",
      yAxisMinValue: 150,
      yAxisMaxValue: 162,
      reversalValue: 2,
      showValues: 0,
      theme: "nova-light",
    },
    data: [
      { label: "Dec 29", value: 156.72 }, { label: "Jan 5", value: 158.07 }, { label: "Jan 12", value: 158.02 },
      { label: "Jan 19", value: 157.57 }, { label: "Jan 26", value: 154.34 }, { label: "Feb 2", value: 157.1 },
      { label: "Feb 9", value: 152.77 }, { label: "Feb 16", value: 154.99 }, { label: "Feb 23", value: 156.05 },
      { label: "Mar 2", value: 157.64 }, { label: "Mar 9", value: 159.54 }, { label: "Mar 16", value: 159.26 },
      { label: "Mar 23", value: 160.16 }, { label: "Mar 30", value: 159.64 }, { label: "Apr 6", value: 159.22 },
      { label: "Apr 13", value: 158.1 }, { label: "Apr 20", value: 159.35 }, { label: "Apr 27", value: 156.76 },
    ],
  },
}
```

You see one line that goes up and down in steps, partly thick and partly thin. If you see a single straight line, the reversal is larger than any move in your data. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a kagi chart

```js parts title="The parts of a kagi chart" height=430
{
  type: "kagi",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The turns of the dollar in yen, 2026",
      yAxisName: "Yen for a dollar",
      numberPrefix: "¥",
      yAxisMinValue: 150,
      yAxisMaxValue: 166,
      reversalValue: 2,
      rallyColor: "#1FBD87",
      declineColor: "#F0507A",
      rallyThickness: 5,
      declineThickness: 2,
      maxHShiftPercent: 12,
      showValues: 0,
      drawAnchors: 0,
    },
    data: [
      { label: "Dec 29", value: 156.72 }, { label: "Jan 5", value: 158.07 }, { label: "Jan 12", value: 158.02 },
      { label: "Jan 19", value: 157.57 }, { label: "Jan 26", value: 154.34 }, { label: "Feb 2", value: 157.1 },
      { label: "Feb 9", value: 152.77 }, { label: "Feb 16", value: 154.99 }, { label: "Feb 23", value: 156.05 },
      { label: "Mar 2", value: 157.64 }, { label: "Mar 9", value: 159.54 }, { label: "Mar 16", value: 159.26 },
      { label: "Mar 23", value: 160.16 }, { label: "Mar 30", value: 159.64 }, { label: "Apr 6", value: 159.22 },
      { label: "Apr 13", value: 158.1 }, { label: "Apr 20", value: 159.35 }, { label: "Apr 27", value: 156.76 },
      { label: "May 4", value: 156.64 }, { label: "May 11", value: 158.69 }, { label: "May 18", value: 159.2 },
      { label: "May 25", value: 159.23 }, { label: "Jun 1", value: 160.26 }, { label: "Jun 8", value: 160.24 },
      { label: "Jun 15", value: 161.37 }, { label: "Jun 22", value: 161.67 }, { label: "Jun 29", value: 160.9 },
      { label: "Jul 6", value: 161.31 }, { label: "Jul 13", value: 162.43 }, { label: "Jul 20", value: 163.71 },
      { label: "Jul 27", value: 159.16 }, { label: "Aug 3", value: 157.54 }, { label: "Aug 10", value: 159.21 },
      { label: "Aug 17", value: 158.91 }, { label: "Aug 24", value: 159.97 }, { label: "Aug 31", value: 156.11 },
      { label: "Sep 7", value: 153.71 }, { label: "Sep 14", value: 156.87 }, { label: "Sep 21", value: 157.18 },
      { label: "Sep 28", value: 157.81 }, { label: "Oct 5", value: 158.34 }, { label: "Oct 12", value: 158 },
      { label: "Oct 19", value: 156.87 }, { label: "Oct 26", value: 157.47 },
    ],
  },
}
---
- 442,160 [Rally](#rally-and-decline) The price is above its last high.
- 280,314 [Decline](#rally-and-decline) The price is below its last low.
- 474,107 [Turn](#how-large-a-turn-is) The price moved back far enough, so the line steps to the right.
- 650,224 [Change of color](#rally-and-decline) Here the price passed the last high or low.
- 100,63 [Price axis](/docs/customization/axes) The scale of the prices. It can start above zero.
- 345,382 [Label](#the-data-of-a-kagi-chart) The last period of the step above it.
```

## Chart types

| Type | Draws |
| --- | --- |
| `kagi` | One line that turns when the value does |

## The data of a kagi chart

The data is a list of periods in order of time, each with a `label` and a `value`.

```js
data: [
  { label: "Jan 5", value: 158.07 },
  { label: "Jan 12", value: 158.02 },
]
```

- The chart finds the turns by itself. It prints the label of the last period of each step.
- Send every period you have. The width of the chart depends on the number of turns, not on the number of values.
- Other values than prices work too, such as the level of a river.

## How large a turn is

The reversal decides which moves count. The chart leaves out smaller ones. Set one of these:

```settings kagi
reversalValue
reversalPercentage
```

| Setting | What a turn is |
| --- | --- |
| `reversalValue` | An amount in the unit of your data. Use it when you know the data, and want to say "a turn is two yen" |
| `reversalPercentage` | A share of the distance between the lowest and the highest value. Use it when you don't know the data, for example when users pick the stock |

A reversal that is too small shows every small move. One that is too large hides real changes. Start with `reversalPercentage: 10` and adjust it. If the turns don't fit the width, the chart scrolls.

```js example title="Fewer turns, a dashed decline" height=400 try="Share of the range = reversalPercentage: 5|20|30" try="Decline dashed = declineDashed: 0|1"
{
  type: "kagi",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Only the large turns of 2026",
      numberPrefix: "¥",
      yAxisMinValue: 150,
      yAxisMaxValue: 166,
      reversalPercentage: 20,
      maxHShiftPercent: 20,
      rallyColor: "#3E92F0",
      declineColor: "#F0722A",
      rallyThickness: 4,
      declineThickness: 4,
      declineDashed: 1,
      showValues: 0,
    },
    data: [
      { label: "Dec 29", value: 156.72 }, { label: "Jan 5", value: 158.07 }, { label: "Jan 12", value: 158.02 },
      { label: "Jan 19", value: 157.57 }, { label: "Jan 26", value: 154.34 }, { label: "Feb 2", value: 157.1 },
      { label: "Feb 9", value: 152.77 }, { label: "Feb 16", value: 154.99 }, { label: "Feb 23", value: 156.05 },
      { label: "Mar 2", value: 157.64 }, { label: "Mar 9", value: 159.54 }, { label: "Mar 16", value: 159.26 },
      { label: "Mar 23", value: 160.16 }, { label: "Mar 30", value: 159.64 }, { label: "Apr 6", value: 159.22 },
      { label: "Apr 13", value: 158.1 }, { label: "Apr 20", value: 159.35 }, { label: "Apr 27", value: 156.76 },
      { label: "May 4", value: 156.64 }, { label: "May 11", value: 158.69 }, { label: "May 18", value: 159.2 },
      { label: "May 25", value: 159.23 }, { label: "Jun 1", value: 160.26 }, { label: "Jun 8", value: 160.24 },
      { label: "Jun 15", value: 161.37 }, { label: "Jun 22", value: 161.67 }, { label: "Jun 29", value: 160.9 },
      { label: "Jul 6", value: 161.31 }, { label: "Jul 13", value: 162.43 }, { label: "Jul 20", value: 163.71 },
      { label: "Jul 27", value: 159.16 }, { label: "Aug 3", value: 157.54 }, { label: "Aug 10", value: 159.21 },
      { label: "Aug 17", value: 158.91 }, { label: "Aug 24", value: 159.97 }, { label: "Aug 31", value: 156.11 },
      { label: "Sep 7", value: 153.71 }, { label: "Sep 14", value: 156.87 }, { label: "Sep 21", value: 157.18 },
      { label: "Sep 28", value: 157.81 }, { label: "Oct 5", value: 158.34 }, { label: "Oct 12", value: 158 },
      { label: "Oct 19", value: 156.87 }, { label: "Oct 26", value: 157.47 },
    ],
  },
}
```

At 20 percent, a turn takes more than two yen, and the line goes up or down ten times. At 5 percent, the small steps are visible.

## Rally and decline

A kagi line has two looks, called rally and decline. The line turns into a rally where the price passes its last high. It turns into a decline where the price falls below its last low.

The looks don't follow the direction of the line. A rise can be part of a decline, and one vertical piece can have both colors.

```settings kagi
rallyColor
rallyThickness
rallyDashed
declineColor
declineThickness
declineDashed
maxHShiftPercent
```

- Set different thicknesses as well as colors, for print and for readers who can't tell red from green.
- `maxHShiftPercent` limits the width of each step, as a share of the chart. A chart with few turns doesn't fill its width.

## Text of the tooltip

Each period is a dot on the line. Point at a dot to read its period and value. Set `drawAnchors: 1` to show the dots, so that readers can find them.

> [!NOTE]
> Between the dots, the tooltip can name a period from another part of the line. Tell readers to point at a dot.

To write your own text, set `plotToolText` with `$label` and `$dataValue`. See [tooltips](/docs/customization/tooltips).

## React to a click

The event `dataPlotClick` runs when a reader clicks a dot. It passes the `categoryLabel` and the `value`.

## Common problems

| What you see | What to do |
| --- | --- |
| A line that jumps without a reason | The rows are out of order. Sort them by date |
| One straight line | The reversal is larger than any move in the data. Lower it |
| Too many steps | Raise `reversalValue` |
| Numbers all over the line | Set `showValues: 0` |
| The tooltip names the wrong period | The pointer is between two dots. Show the dots with `drawAnchors: 1` |
| The chart fills only the left half | There are few turns. Raise `maxHShiftPercent` |
| Readers take the width for time | Say in the subtitle how large a turn is, and that the steps have no fixed length |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Kagi demo](/demos/stock/kagi) The chart with its code in every framework.
- [Kagi settings](/docs/api/settings/kagi) Every setting, by the part of the chart it changes.
- [Candlestick chart](/docs/charts/candlestick) Four prices for every period.
- [Axes](/docs/customization/axes) Where the axis starts and ends.
```
