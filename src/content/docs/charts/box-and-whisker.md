---
title: Box and whisker chart
line: Compare how values are spread
search: Box and whisker plots in JavaScript
description: Compare how the values of several groups are spread, and see at once which values lie far from the rest.
---

A box and whisker chart shows how the values of a group are spread. Each group is one shape:

- The **box** holds the middle half of the values.
- The line in the box is the **median**. Half of the values are above it and half are below.
- The **whiskers** are the thin lines at both ends. They reach the lowest and the highest value.

This page shows you how to build a box and whisker chart from raw values or from finished figures. It also explains how the chart counts, so you can compare its figures with yours.

```js example title="Two groups of maize plants" height=440 try="Mean = showMean: 0|1" try="Median line = medianThickness: 1|3|6"
{
  type: "boxandwhisker2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Crossed maize plants grew taller",
      subCaption: "Height in inches, 1876",
      yAxisMinValue: 10,
      yAxisMaxValue: 25,
      showLegend: 0,
      showMean: 0,
      meanIconShape: "polygon",
      meanIconSides: 4,
      meanIconRadius: 6,
      meanIconColor: "#FFFFFF",
      medianThickness: 3,
      medianColor: "#FFFFFF",
    },
    categories: [{ category: [{ label: "Cross-fertilized" }, { label: "Self-fertilized" }] }],
    dataset: [
      {
        seriesName: "Height",
        data: [
          {
            value: "23.5,12,21,22,19.125,21.5,22.125,20.375,18.25,21.625,23.25,21,22.125,23,12",
            upperBoxColor: "#8A6EFF",
            lowerBoxColor: "#8A6EFF",
          },
          {
            value: "17.375,20.375,20,20,18.375,18.625,18.625,15.25,16.5,18,16.25,18,12.75,15.5,18",
            upperBoxColor: "#1FBD87",
            lowerBoxColor: "#1FBD87",
          },
        ],
      },
    ],
  },
}
```

Charles Darwin grew these plants in pairs, one of each kind. The two boxes don't overlap: three quarters of the crossed plants were taller than three quarters of the others. The long lower whisker shows that a few crossed plants stayed short.

## When to use a box and whisker chart

Use a box and whisker chart when you have many values for each group and want to compare their spread. Examples are test results and waiting times. Two groups can have the same average and a very different spread.

| Your data | Use instead |
| --- | --- |
| Fewer than ten values in a group | A [scatter chart](/docs/charts/scatter-and-bubble), which shows each of them |
| One number for each group | A [column chart](/docs/charts/column-and-bar) |
| An estimate with a margin of error | [Error bars](/docs/charts/error-bars) |
| How often each size occurs in one group | A histogram: count the values yourself and draw [columns](/docs/charts/column-and-bar) without gaps |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). This chart is in the module `fusioncharts/powercharts`, which you load after the main one.

## Build a box and whisker chart

1. **Set the type** to `boxandwhisker2d`.
2. **Name the groups.** Add one `label` for each box to `categories[0].category`.
3. **Add the values.** Put one entry for each group into the `data` of a `dataset`. Its `value` is a text with all the numbers of the group, separated by commas.
4. **Set the axis.** `setAdaptiveYMin: 1` starts the axis near your lowest value, which makes the boxes larger. By default it starts at zero.
5. **Color the boxes.** Each box has two halves. Set `upperBoxColor` and `lowerBoxColor` on its entry.

```js program title="A first box and whisker chart"
{
  type: "boxandwhisker2d",
  dataSource: {
    chart: {
      caption: "Height of maize plants, in inches",
      setAdaptiveYMin: 1,
      showLegend: 0,
      theme: "nova-light",
    },
    categories: [{ category: [{ label: "Crossed" }, { label: "Self-fertilized" }] }],
    dataset: [
      {
        seriesName: "Height",
        data: [
          {
            value: "23.5,12,21,22,19.125,21.5,22.125,20.375,18.25,21.625,23.25,21,22.125,23,12",
            upperBoxColor: "#8A6EFF",
            lowerBoxColor: "#8A6EFF",
          },
          {
            value: "17.375,20.375,20,20,18.375,18.625,18.625,15.25,16.5,18,16.25,18,12.75,15.5,18",
            upperBoxColor: "#1FBD87",
            lowerBoxColor: "#1FBD87",
          },
        ],
      },
    ],
  },
}
```

You see one box for each label, with a line inside it and a whisker at each end. If no chart appears, `value` holds a list. Turn it into a text with commas. If the box says "Chart type not supported", load `fusioncharts/powercharts`.

## The parts of a box and whisker chart

```js parts title="The parts of a box and whisker chart" height=440
{
  type: "boxandwhisker2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Measuring the speed of light in 1879",
      yAxisName: "Speed in km/s above 299,000",
      yAxisMinValue: 600,
      yAxisMaxValue: 1100,
      plotSpacePercent: 60,
      showAllOutliers: 1,
      showMean: 1,
      meanIconShape: "polygon",
      meanIconSides: 4,
      meanIconRadius: 6,
      meanIconColor: "#FFFFFF",
      outlierIconRadius: 6,
      outlierIconColor: "#C99A1E",
      medianColor: "#FFFFFF",
      medianThickness: 3,
    },
    categories: [{ category: [{ label: "Run 1" }, { label: "Run 2" }] }],
    dataset: [
      {
        seriesName: "Speed",
        includeInLegend: 0,
        data: [
          { min: 740, q1: 850, median: 940, q3: 980, max: 1070, mean: 909, outliers: "650", upperBoxColor: "#8A6EFF", lowerBoxColor: "#8A6EFF" },
          { min: 760, q1: 800, median: 845, q3: 895, max: 960, mean: 856, upperBoxColor: "#1FBD87", lowerBoxColor: "#1FBD87" },
        ],
      },
    ],
  },
}
---
- 92,92 **Value axis** The scale of the values. It doesn't have to start at zero.
- 292,79 [Upper whisker](#how-the-chart-counts) Reaches the highest value.
- 314,122 [Q3](#how-the-chart-counts) A quarter of the values are above this edge.
- 182,148 [Median](#how-the-chart-counts) The value in the middle.
- 270,166 [Mean](#show-the-mean-and-the-deviations) The average, drawn as a small mark.
- 314,200 [Q1](#how-the-chart-counts) A quarter of the values are below this edge.
- 292,255 [Lower whisker](#how-the-chart-counts) Reaches the lowest value.
- 268,302 [Outlier](#mark-outliers) A value that you keep out of the count.
```

## Chart types

| Type | Draws |
| --- | --- |
| `boxandwhisker2d` | One box for every entry, side by side for several series |

With more than one entry in `dataset`, each group has one box from every series. Use this to compare within the groups, such as this year with last year.

## The data of a box and whisker chart

You can give a box its raw values or its finished figures.

**Raw values.** Write them into `value` as one text with commas. The chart sorts them and works out the figures.

```js
data: [{ value: "23.5,12,21,22,19.125,21.5,22.125,20.375" }]
```

**Finished figures.** Use these when your database has worked them out, or when the list is too long to send:

```js
data: [{ min: 740, q1: 850, median: 940, q3: 980, max: 1070, mean: 909 }]
```

| Rule | Reason |
| --- | --- |
| Give all five figures from `min` to `max` | Without one of them, the chart leaves out the box |
| `mean` is optional | The chart needs it only to show the mean |
| Don't mix `value` with figures | If an entry has both, the figures are used |
| Write decimals with a point, such as `19.125` | A comma starts the next value |
| Turn a list into a text with `values.join(",")` | A list in `value` stops the whole chart from drawing |

## How the chart counts

The chart sorts the values and cuts them into four parts, each with a quarter of the values. A short part means that its values are close together.

| Part | Its place among the sorted values |
| --- | --- |
| Lower edge of the box, Q1 | (n + 1) ÷ 4 |
| Line in the box, the median | The middle |
| Upper edge of the box, Q3 | 3 × (n + 1) ÷ 4 |
| Ends of the whiskers | The lowest and the highest value |

Here `n` is the number of values. With 15 values, Q1 is the fourth value and Q3 the twelfth. A place can fall between two values: for the numbers from 1 to 8, Q1 is at place 2.25, and its value is 2.25.

There is more than one way to count quartiles, so a spreadsheet can give slightly different figures.

## Print the figures

`showValues: 1` prints three numbers on every box: the median and both ends of the whiskers. The edges of the box have their own settings, `showQ1Values` and `showQ3Values`.

The next chart uses finished figures, worked out from the weights of 342 penguins:

```js example title="The weight of three kinds of penguins" height=460 try="Values = showValues: 0|1" try="Lower edge, Q1 = showQ1Values: 0|1" try="Upper edge, Q3 = showQ3Values: 0|1"
{
  type: "boxandwhisker2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Penguins of the Palmer Archipelago",
      subCaption: "Body mass in grams",
      yAxisMinValue: 2500,
      yAxisMaxValue: 6500,
      numDivLines: 3,
      formatNumberScale: 0,
      plotSpacePercent: 50,
      showLegend: 0,
      showValues: 1,
      showQ1Values: 0,
      showQ3Values: 0,
      showMedianValues: 1,
      medianColor: "#FFFFFF",
      medianThickness: 3,
    },
    categories: [{ category: [{ label: "Adélie" }, { label: "Chinstrap" }, { label: "Gentoo" }] }],
    dataset: [
      {
        seriesName: "Body mass",
        data: [
          { min: 2850, q1: 3350, median: 3700, q3: 4000, max: 4775, upperBoxColor: "#8A6EFF", lowerBoxColor: "#8A6EFF" },
          { min: 2700, q1: 3462.5, median: 3700, q3: 3950, max: 4800, upperBoxColor: "#F0722A", lowerBoxColor: "#F0722A" },
          { min: 3950, q1: 4700, median: 5000, q3: 5500, max: 6300, upperBoxColor: "#1FBD87", lowerBoxColor: "#1FBD87" },
        ],
      },
    ],
  },
}
```

The first two kinds have the same median, 3,700 grams. The box of the chinstraps is shorter, so their weights are closer together. The lightest gentoo weighs almost as much as the upper edge of the other two boxes.

```settings boxandwhisker2d
showValues
showMinValues
showQ1Values
showMedianValues
showQ3Values
showMaxValues
```

## Show the mean and the deviations

`showMean: 1` draws the mean, which is the average, as a small mark on every box. If the mean is far from the median, a few extreme values pull it to their side.

The chart can work out three more figures. Each one measures the spread in one number:

| Setting | Figure | What it says |
| --- | --- | --- |
| `showSD` | Standard deviation | The usual distance from the mean, with far values counting more |
| `showMD` | Mean deviation | The average distance from the mean |
| `showQD` | Quartile deviation | Half the height of the box |

A deviation is a distance, so its mark is on the axis at that number. On an axis that doesn't start near zero, the mark isn't visible. Show the deviation in the [tooltip](#text-of-the-tooltip) instead.

The settings for the look of the mean start with `meanIcon`. The other three figures have settings of the same kind.

```settings boxandwhisker2d
showMeanValues
meanIconShape
meanIconSides
meanIconRadius
meanIconColor
```

`drawMeanConnector` joins the means of all boxes with a line. Use it when the groups follow each other in time.

## Mark outliers

An outlier is a value far from all others. The chart doesn't find outliers by itself: a single high number in `value` makes the whisker longer. To mark an outlier, take the number out of `value` and put it into `outliers`. It then no longer counts for the box.

A common rule calls a value an outlier when it is further from the box than one and a half times the height of the box. The next chart follows this rule. In 1879, Albert Michelson measured the speed of light in five runs of 20 measurements each.

```js example title="Five series of measurements with outliers" height=460 try="Join the means = drawMeanConnector: 0|1"
{
  type: "boxandwhisker2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Measuring the speed of light in 1879",
      subCaption: "Speed in km/s above 299,000",
      setAdaptiveYMin: 1,
      showAllOutliers: 1,
      drawMeanConnector: 0,
      showMean: 1,
      meanIconShape: "polygon",
      meanIconSides: 4,
      meanIconRadius: 5,
      meanIconColor: "#FFFFFF",
      outlierIconShape: "polygon",
      outlierIconSides: 3,
      outlierIconRadius: 5,
      outlierIconColor: "#C99A1E",
      medianColor: "#FFFFFF",
      medianThickness: 2,
    },
    categories: [
      { category: [{ label: "Run 1" }, { label: "Run 2" }, { label: "Run 3" }, { label: "Run 4" }, { label: "Run 5" }] },
    ],
    dataset: [
      {
        seriesName: "Speed",
        includeInLegend: 0,
        data: [
          { min: 740, q1: 850, median: 940, q3: 980, max: 1070, mean: 909, outliers: "650", upperBoxColor: "#8A6EFF", lowerBoxColor: "#8A6EFF" },
          { min: 760, q1: 800, median: 845, q3: 895, max: 960, mean: 856, upperBoxColor: "#1FBD87", lowerBoxColor: "#1FBD87" },
          { min: 840, q1: 840, median: 855, q3: 880, max: 910, mean: 845, outliers: "620,720,720,950,970", upperBoxColor: "#F0722A", lowerBoxColor: "#F0722A" },
          { min: 720, q1: 762.5, median: 815, q3: 875, max: 920, mean: 820.5, upperBoxColor: "#3E92F0", lowerBoxColor: "#3E92F0" },
          { min: 740, q1: 802.5, median: 810, q3: 870, max: 950, mean: 831.5, upperBoxColor: "#F0507A", lowerBoxColor: "#F0507A" },
        ],
      },
    ],
  },
}
```

Run 3 has the shortest box and the most outliers: most of its measurements agree, and five are far off. In empty space, light travels at 299,792 km/s, so all five medians are too high.

> [!WARNING]
> The axis fits the boxes and the whiskers. Outliers beyond the axis are hidden, without a message, until you set `showAllOutliers: 1`.

If you leave out outliers completely, say so next to the chart.

## Colors

A box has two halves, split at the median. Set the color of both, on one entry or on a series. Two shades of one color make the median easier to find.

```settings boxandwhisker2d data
upperBoxColor
lowerBoxColor
medianColor
upperWhiskerColor
lowerWhiskerColor
```

Each line of the shape also has a thickness and an opacity, such as `medianThickness` and `medianAlpha`. `whiskersLimitsWidthRatio` is the width of the lines at the ends of the whiskers, as a percentage of the width of the box.

## The legend

The legend lists each series and every mark you turned on, such as the mean. A click on an entry hides it.

If one series has a different color for each box, the legend can't show them. Hide it with `showLegend: 0`, or take the series out of it with `includeInLegend: 0`.

## Text of the tooltip

By default the tooltip lists the five figures of the box and the marks that are turned on. To write your own text, set `plotToolText`. These placeholders are filled in:

| Placeholder | Prints |
| --- | --- |
| `$maxDataValue`, `$minDataValue` | The highest and the lowest value |
| `$Q1`, `$Q3` | The edges of the box |
| `$median` | The median |
| `$mean` | The average |
| `$SD` | The standard deviation |
| `$QD` | The quartile deviation |
| `$MD` | The mean deviation |

```js
plotToolText: "<b>$label</b><br>Half of the plants measured $Q1 to $Q3 inches",
```

A sentence like this one explains the box to readers who don't know the chart. For more placeholders, see [tooltips](/docs/customization/tooltips).

## Common problems

| What you see | What to do |
| --- | --- |
| One box is missing | One of the five figures is missing. Give all five, or the raw values |
| No chart at all, with raw values | They are a list. Join them into one text with commas |
| Flat boxes high above the axis | Set `setAdaptiveYMin: 1`, or a `yAxisMinValue` |
| Outliers don't show | Set `showAllOutliers: 1` |
| Quartiles differ from the spreadsheet | The spreadsheet counts in another way. Send its figures instead of the raw values |
| Readers don't understand the chart | Say in the subtitle what the box and the whiskers are |
| A group with few values looks as exact as a large one | Add the number of values to the label |
| "Chart type not supported" | Load `fusioncharts/powercharts` |

## Related

```tiles
- [Box plot demo](/demos/charts/box-plot) The chart with its code in every framework.
- [Mean and outliers demo](/demos/charts/box-plot-with-mean-and-outliers) The same with marks for the mean and the odd ones out.
- [Box and whisker settings](/docs/api/settings/boxandwhisker2d) Every setting, by the part of the chart it changes.
- [Error bars](/docs/charts/error-bars) One value and how sure you are of it.
```
