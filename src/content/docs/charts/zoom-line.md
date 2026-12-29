---
title: Zoom line charts
line: Thousands of points in one line
search: Zoom line charts for thousands of points
description: Draw thousands of points in a line that readers can zoom into with the mouse, and compare one period with another.
---

A zoom line chart shows a line with hundreds or thousands of points. It starts with a view of all the data. Readers drag across a part of the line to see that part in detail, and go back with a button. This works without any code of yours, because the chart holds all the data in the browser.

This page shows you how to build a zoom line chart, starting with a short format for long lists. It also explains how to keep short spikes visible in the wide view.

```js example title="Sunspots" height=440 try="Spikes in the wide view = showPeakData: 0|1" try="Room for each point = pixelsPerPoint: 1|5|15|30"
{
  type: "zoomline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Sunspots, month by month",
      compactDataMode: 1,
      dataSeparator: "|",
      pixelsPerPoint: 15,
      showPeakData: 0,
      maxPeakDataLimit: 130,
      showLegend: 0,
    },
    categories: [
      {
        category: "Jan 2009|Feb 2009|Mar 2009|Apr 2009|May 2009|Jun 2009|Jul 2009|Aug 2009|Sep 2009|Oct 2009|Nov 2009|Dec 2009|Jan 2010|Feb 2010|Mar 2010|Apr 2010|May 2010|Jun 2010|Jul 2010|Aug 2010|Sep 2010|Oct 2010|Nov 2010|Dec 2010|Jan 2011|Feb 2011|Mar 2011|Apr 2011|May 2011|Jun 2011|Jul 2011|Aug 2011|Sep 2011|Oct 2011|Nov 2011|Dec 2011|Jan 2012|Feb 2012|Mar 2012|Apr 2012|May 2012|Jun 2012|Jul 2012|Aug 2012|Sep 2012|Oct 2012|Nov 2012|Dec 2012|Jan 2013|Feb 2013|Mar 2013|Apr 2013|May 2013|Jun 2013|Jul 2013|Aug 2013|Sep 2013|Oct 2013|Nov 2013|Dec 2013|Jan 2014|Feb 2014|Mar 2014|Apr 2014|May 2014|Jun 2014|Jul 2014|Aug 2014|Sep 2014|Oct 2014|Nov 2014|Dec 2014|Jan 2015|Feb 2015|Mar 2015|Apr 2015|May 2015|Jun 2015|Jul 2015|Aug 2015|Sep 2015|Oct 2015|Nov 2015|Dec 2015|Jan 2016|Feb 2016|Mar 2016|Apr 2016|May 2016|Jun 2016|Jul 2016|Aug 2016|Sep 2016|Oct 2016|Nov 2016|Dec 2016|Jan 2017|Feb 2017|Mar 2017|Apr 2017|May 2017|Jun 2017|Jul 2017|Aug 2017|Sep 2017|Oct 2017|Nov 2017|Dec 2017|Jan 2018|Feb 2018|Mar 2018|Apr 2018|May 2018|Jun 2018|Jul 2018|Aug 2018|Sep 2018|Oct 2018|Nov 2018|Dec 2018|Jan 2019|Feb 2019|Mar 2019|Apr 2019|May 2019|Jun 2019|Jul 2019|Aug 2019|Sep 2019|Oct 2019|Nov 2019|Dec 2019|Jan 2020|Feb 2020|Mar 2020|Apr 2020|May 2020|Jun 2020|Jul 2020|Aug 2020|Sep 2020|Oct 2020|Nov 2020|Dec 2020|Jan 2021|Feb 2021|Mar 2021|Apr 2021|May 2021|Jun 2021|Jul 2021|Aug 2021|Sep 2021|Oct 2021|Nov 2021|Dec 2021|Jan 2022|Feb 2022|Mar 2022|Apr 2022|May 2022|Jun 2022|Jul 2022|Aug 2022|Sep 2022|Oct 2022|Nov 2022|Dec 2022|Jan 2023|Feb 2023|Mar 2023|Apr 2023|May 2023|Jun 2023|Jul 2023|Aug 2023|Sep 2023|Oct 2023|Nov 2023|Dec 2023|Jan 2024|Feb 2024|Mar 2024|Apr 2024|May 2024|Jun 2024|Jul 2024|Aug 2024|Sep 2024|Oct 2024|Nov 2024|Dec 2024",
      },
    ],
    dataset: [
      {
        seriesName: "Sunspots",
        color: "#F0722A",
        data: "1.3|1.2|0.6|1.2|2.9|6.3|5.5|0|7.1|7.7|6.9|16.3|19.5|28.5|24|10.4|13.9|18.8|25.2|29.6|36.4|33.6|34.4|24.5|27.3|48.3|78.6|76.1|58.2|56.1|64.5|65.8|120.1|125.7|139.1|109.3|94.4|47.8|86.6|85.9|96.5|92|100.1|94.8|93.7|76.5|87.6|56.8|96.1|60.9|78.3|107.3|120.2|76.7|86.2|91.8|54.5|114.4|113.9|124.2|117|146.1|128.7|112.5|112.5|102.9|100.2|106.9|130|90|103.6|112.9|93|66.7|54.5|75.3|88.8|66.5|65.8|64.4|78.6|63.6|62.2|58|57|56.4|54.1|37.9|51.5|20.5|32.4|50.2|44.6|33.4|21.4|18.5|26.1|26.4|17.7|32.3|18.9|19.2|17.8|32.6|43.7|13.2|5.7|8.2|6.8|10.7|2.5|8.9|13.1|15.6|1.6|8.7|3.3|4.9|4.9|3.1|7.7|0.8|9.4|9.1|9.9|1.2|0.9|0.5|1.1|0.4|0.5|1.5|6.2|0.2|1.5|5.2|0.2|5.8|6.1|7.5|0.6|14.6|34.5|23.1|10.4|8.2|17.2|24.5|21.2|25|34.3|22|51.3|37.4|34.8|67.5|55.3|60.9|78.6|84|96.5|70.3|91.4|74.6|96|95.5|80.5|112.8|144.4|111.3|123.3|97.6|137.4|160.5|160|114.8|134.2|99.9|107.1|113.5|126|123|103.7|137|172.1|164.1|196.8|216|141.1|165.8|154.1|154.6",
      },
    ],
  },
  events: {
    zoomed(event, args) {
      console.log("From", args.startLabel, "to", args.endLabel, "at level", args.level);
    },
  },
}
```

The wide view shows the cycle of the sun, with a low in 2009 and peaks around 2014 and 2024. Drag across the peak of 2014 to see the months in it. The buttons at the top right go back a step or show everything again.

## When to use a zoom line chart

Use a zoom line chart for hundreds or thousands of points in one order, such as readings from a sensor, when readers need both the long view and the details.

| Your data | Use instead |
| --- | --- |
| Fewer than a hundred points | A [line chart](/docs/charts/line-and-area), which shows them all |
| Dates with different distances between them | [FusionStock](/docs/fusionstock/overview), which has a real time axis and a range selector |
| Labels that readers go through one by one | A [scroll chart](/docs/charts/scroll) |
| Two numbers for every item | A [zoom scatter chart](/docs/charts/zoom-scatter) |

## Before you start

Add FusionCharts to your project, as described in [installation](/docs/getting-started/quick-start). The zoom line chart is in the module `fusioncharts/zoomline`, which you load after the main one.

## Build a zoom line chart

1. **Set the type** to `zoomline`.
2. **Turn on the short format.** Set `compactDataMode: 1` and choose a `dataSeparator`, such as `|`.
3. **Send the labels.** Join all of them into one text with the separator. Put the text into `category` of the first entry in `categories`.
4. **Send the values.** Give each series a `data` text of the same kind, with one value for every label.
5. **Tell readers what to do**, for example with the subtitle "Drag to zoom in".

```js program title="A first zoom line chart"
{
  type: "zoomline",
  dataSource: {
    chart: {
      caption: "Sunspots in 2023 and 2024",
      subCaption: "Drag across the line to zoom in",
      compactDataMode: 1,
      dataSeparator: "|",
      theme: "nova-light",
    },
    categories: [
      {
        category: "Jan 2023|Feb 2023|Mar 2023|Apr 2023|May 2023|Jun 2023|Jul 2023|Aug 2023|Sep 2023|Oct 2023|Nov 2023|Dec 2023|Jan 2024|Feb 2024|Mar 2024|Apr 2024|May 2024|Jun 2024|Jul 2024|Aug 2024|Sep 2024|Oct 2024|Nov 2024|Dec 2024",
      },
    ],
    dataset: [
      {
        seriesName: "Sunspots",
        data: "144.4|111.3|123.3|97.6|137.4|160.5|160|114.8|134.2|99.9|107.1|113.5|126|123|103.7|137|172.1|164.1|196.8|216|141.1|165.8|154.1|154.6",
      },
    ],
  },
}
```

You see the whole line, with a few labels below it. Drag across a part of the line, and that part fills the chart. If you see one long label and no line, `compactDataMode` is missing. If the box says "Chart type not supported", load `fusioncharts/zoomline`.

## The parts of a zoom line chart

```js parts title="The parts of a zoom line chart" height=430
{
  type: "zoomline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Sunspots, month by month",
      yAxisName: "Sunspot number",
      compactDataMode: 1,
      dataSeparator: "|",
      displayStartIndex: 24,
      displayEndIndex: 96,
      numVisibleLabels: 8,
      lineThickness: 2,
    },
    categories: [
      {
        category: "Jan 2009|Feb 2009|Mar 2009|Apr 2009|May 2009|Jun 2009|Jul 2009|Aug 2009|Sep 2009|Oct 2009|Nov 2009|Dec 2009|Jan 2010|Feb 2010|Mar 2010|Apr 2010|May 2010|Jun 2010|Jul 2010|Aug 2010|Sep 2010|Oct 2010|Nov 2010|Dec 2010|Jan 2011|Feb 2011|Mar 2011|Apr 2011|May 2011|Jun 2011|Jul 2011|Aug 2011|Sep 2011|Oct 2011|Nov 2011|Dec 2011|Jan 2012|Feb 2012|Mar 2012|Apr 2012|May 2012|Jun 2012|Jul 2012|Aug 2012|Sep 2012|Oct 2012|Nov 2012|Dec 2012|Jan 2013|Feb 2013|Mar 2013|Apr 2013|May 2013|Jun 2013|Jul 2013|Aug 2013|Sep 2013|Oct 2013|Nov 2013|Dec 2013|Jan 2014|Feb 2014|Mar 2014|Apr 2014|May 2014|Jun 2014|Jul 2014|Aug 2014|Sep 2014|Oct 2014|Nov 2014|Dec 2014|Jan 2015|Feb 2015|Mar 2015|Apr 2015|May 2015|Jun 2015|Jul 2015|Aug 2015|Sep 2015|Oct 2015|Nov 2015|Dec 2015|Jan 2016|Feb 2016|Mar 2016|Apr 2016|May 2016|Jun 2016|Jul 2016|Aug 2016|Sep 2016|Oct 2016|Nov 2016|Dec 2016|Jan 2017|Feb 2017|Mar 2017|Apr 2017|May 2017|Jun 2017|Jul 2017|Aug 2017|Sep 2017|Oct 2017|Nov 2017|Dec 2017|Jan 2018|Feb 2018|Mar 2018|Apr 2018|May 2018|Jun 2018|Jul 2018|Aug 2018|Sep 2018|Oct 2018|Nov 2018|Dec 2018|Jan 2019|Feb 2019|Mar 2019|Apr 2019|May 2019|Jun 2019|Jul 2019|Aug 2019|Sep 2019|Oct 2019|Nov 2019|Dec 2019|Jan 2020|Feb 2020|Mar 2020|Apr 2020|May 2020|Jun 2020|Jul 2020|Aug 2020|Sep 2020|Oct 2020|Nov 2020|Dec 2020|Jan 2021|Feb 2021|Mar 2021|Apr 2021|May 2021|Jun 2021|Jul 2021|Aug 2021|Sep 2021|Oct 2021|Nov 2021|Dec 2021|Jan 2022|Feb 2022|Mar 2022|Apr 2022|May 2022|Jun 2022|Jul 2022|Aug 2022|Sep 2022|Oct 2022|Nov 2022|Dec 2022|Jan 2023|Feb 2023|Mar 2023|Apr 2023|May 2023|Jun 2023|Jul 2023|Aug 2023|Sep 2023|Oct 2023|Nov 2023|Dec 2023|Jan 2024|Feb 2024|Mar 2024|Apr 2024|May 2024|Jun 2024|Jul 2024|Aug 2024|Sep 2024|Oct 2024|Nov 2024|Dec 2024",
      },
    ],
    dataset: [
      {
        seriesName: "Sunspots",
        color: "#F0722A",
        data: "1.3|1.2|0.6|1.2|2.9|6.3|5.5|0|7.1|7.7|6.9|16.3|19.5|28.5|24|10.4|13.9|18.8|25.2|29.6|36.4|33.6|34.4|24.5|27.3|48.3|78.6|76.1|58.2|56.1|64.5|65.8|120.1|125.7|139.1|109.3|94.4|47.8|86.6|85.9|96.5|92|100.1|94.8|93.7|76.5|87.6|56.8|96.1|60.9|78.3|107.3|120.2|76.7|86.2|91.8|54.5|114.4|113.9|124.2|117|146.1|128.7|112.5|112.5|102.9|100.2|106.9|130|90|103.6|112.9|93|66.7|54.5|75.3|88.8|66.5|65.8|64.4|78.6|63.6|62.2|58|57|56.4|54.1|37.9|51.5|20.5|32.4|50.2|44.6|33.4|21.4|18.5|26.1|26.4|17.7|32.3|18.9|19.2|17.8|32.6|43.7|13.2|5.7|8.2|6.8|10.7|2.5|8.9|13.1|15.6|1.6|8.7|3.3|4.9|4.9|3.1|7.7|0.8|9.4|9.1|9.9|1.2|0.9|0.5|1.1|0.4|0.5|1.5|6.2|0.2|1.5|5.2|0.2|5.8|6.1|7.5|0.6|14.6|34.5|23.1|10.4|8.2|17.2|24.5|21.2|25|34.3|22|51.3|37.4|34.8|67.5|55.3|60.9|78.6|84|96.5|70.3|91.4|74.6|96|95.5|80.5|112.8|144.4|111.3|123.3|97.6|137.4|160.5|160|114.8|134.2|99.9|107.1|113.5|126|123|103.7|137|172.1|164.1|196.8|216|141.1|165.8|154.1|154.6",
      },
    ],
  },
}
---
- 334,186 [Line](#the-data) One series. More of them share the axis.
- 676,44 [Zoom out](#zoom-in-and-out) Goes back one step.
- 708,44 [Reset](#zoom-in-and-out) Shows everything again.
- 740,44 [Pin](#compare-two-periods) Changes what dragging does.
- 288,272 [Scroll bar](#zoom-in-and-out) Moves the view, once the reader has zoomed in.
- 340,312 [Label](#labels-and-markers) Some of the labels. There is no room for all.
- 350,374 [Legend](/docs/customization/legend) A click on a name hides its line.
```

## Chart types

| Type | Draws |
| --- | --- |
| `zoomline` | One or more lines on one axis |
| `zoomlinedy` | Lines on two axes, one on each side |

In `zoomlinedy`, `parentYAxis: "S"` on a series measures it on the right. See [two scales](#two-scales).

## The data

A zoom line chart takes `categories` and `dataset` like any [multi-series chart](/docs/charts/multi-series). For long lists, use the short format: set `compactDataMode` to `1` and send the labels as one text and each series as another.

```js
const dataSource = {
  chart: { theme: "nova-light", compactDataMode: 1, dataSeparator: "|" },
  categories: [{ category: labels.join("|") }],
  dataset: [{ seriesName: "Sunspots", data: values.join("|") }],
};
```

- The short format is smaller to load, because the normal one wraps every value in braces and the word `value`.
- Use a separator that isn't in your labels.
- An empty place between two separators leaves a gap in the line.
- Labels are names, not dates. The distance between two points is always the same, even if a month is missing between them. Add an empty place for a missing period, or use FusionStock.

## Zoom in and out

Readers drag across the line to zoom in and use the scroll bar to move along. To choose what they see first, set `displayStartIndex` and `displayEndIndex`. They count points from zero.

```settings zoomline
displayStartIndex
displayEndIndex
scrollHeight
zoomPaneBgColor
zoomPaneBgAlpha
```

The color of the scroll bar comes from the theme. With `nova-light` and `nova-dark`, set `scrollThumbColor` for the part readers drag and `scrollTrackColor` for the bar behind it. `scrollColor` has no effect there.

These [methods](/docs/interactivity/methods) zoom from your own code, for example from a button:

| Method | Effect |
| --- | --- |
| `zoomTo(100, 150)` | Shows points 100 to 150 |
| `zoomOut()` | Goes back one step |
| `resetChart()` | Shows everything again |
| `setZoomMode(false)` | Switches from zooming to pinning |

## Keep short spikes visible

> [!WARNING]
> The wide view doesn't draw every point. A spike of one point can be missing until the reader zooms in, and the chart gives no message.

Two settings keep such spikes:

| Setting | Effect |
| --- | --- |
| `pixelsPerPoint` | The room for each point. `1` draws nearly all of them. Use it for the full line in the wide view |
| `showPeakData` | Always draws values above `maxPeakDataLimit` or below `minPeakDataLimit`. Use it when readers must see faults or alarms |

```settings zoomline
pixelsPerPoint
showPeakData
maxPeakDataLimit
minPeakDataLimit
```

The first chart of this page has a control for `pixelsPerPoint`. At 30 the line is smooth, and at 1 it shows every month.

## Two scales

`zoomlinedy` measures lines on two axes. Use it for two series with different units, such as a temperature and a price.

The next chart opens in January 2021. Scroll to the left, or press the reset button, for the years before.

```js example title="Euro and yen against the dollar" height=460 try="Opens in = displayStartIndex: 0|84|120" try="Thickness = lineThickness: 1|2|4"
{
  type: "zoomlinedy",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The euro and the yen against the dollar",
      subCaption: "Monthly averages, January 2014 to November 2026",
      pYAxisName: "Dollars for a euro",
      sYAxisName: "Yen for a dollar",
      pYAxisMinValue: 0.9,
      pYAxisMaxValue: 1.4,
      sYAxisMinValue: 90,
      sYAxisMaxValue: 165,
      compactDataMode: 1,
      dataSeparator: "|",
      displayStartIndex: 84,
      displayEndIndex: 154,
      lineThickness: 2,
    },
    categories: [
      {
        category: "Jan 2014|Feb 2014|Mar 2014|Apr 2014|May 2014|Jun 2014|Jul 2014|Aug 2014|Sep 2014|Oct 2014|Nov 2014|Dec 2014|Jan 2015|Feb 2015|Mar 2015|Apr 2015|May 2015|Jun 2015|Jul 2015|Aug 2015|Sep 2015|Oct 2015|Nov 2015|Dec 2015|Jan 2016|Feb 2016|Mar 2016|Apr 2016|May 2016|Jun 2016|Jul 2016|Aug 2016|Sep 2016|Oct 2016|Nov 2016|Dec 2016|Jan 2017|Feb 2017|Mar 2017|Apr 2017|May 2017|Jun 2017|Jul 2017|Aug 2017|Sep 2017|Oct 2017|Nov 2017|Dec 2017|Jan 2018|Feb 2018|Mar 2018|Apr 2018|May 2018|Jun 2018|Jul 2018|Aug 2018|Sep 2018|Oct 2018|Nov 2018|Dec 2018|Jan 2019|Feb 2019|Mar 2019|Apr 2019|May 2019|Jun 2019|Jul 2019|Aug 2019|Sep 2019|Oct 2019|Nov 2019|Dec 2019|Jan 2020|Feb 2020|Mar 2020|Apr 2020|May 2020|Jun 2020|Jul 2020|Aug 2020|Sep 2020|Oct 2020|Nov 2020|Dec 2020|Jan 2021|Feb 2021|Mar 2021|Apr 2021|May 2021|Jun 2021|Jul 2021|Aug 2021|Sep 2021|Oct 2021|Nov 2021|Dec 2021|Jan 2022|Feb 2022|Mar 2022|Apr 2022|May 2022|Jun 2022|Jul 2022|Aug 2022|Sep 2022|Oct 2022|Nov 2022|Dec 2022|Jan 2023|Feb 2023|Mar 2023|Apr 2023|May 2023|Jun 2023|Jul 2023|Aug 2023|Sep 2023|Oct 2023|Nov 2023|Dec 2023|Jan 2024|Feb 2024|Mar 2024|Apr 2024|May 2024|Jun 2024|Jul 2024|Aug 2024|Sep 2024|Oct 2024|Nov 2024|Dec 2024|Jan 2025|Feb 2025|Mar 2025|Apr 2025|May 2025|Jun 2025|Jul 2025|Aug 2025|Sep 2025|Oct 2025|Nov 2025|Dec 2025|Jan 2026|Feb 2026|Mar 2026|Apr 2026|May 2026|Jun 2026|Jul 2026|Aug 2026|Sep 2026|Oct 2026|Nov 2026",
      },
    ],
    dataset: [
      {
        seriesName: "Dollars for a euro",
        color: "#8A6EFF",
        data: "1.361|1.3659|1.3823|1.3813|1.3732|1.3592|1.3539|1.3316|1.2901|1.2673|1.2472|1.2331|1.1621|1.135|1.0838|1.0779|1.115|1.1213|1.0996|1.1139|1.1221|1.1235|1.0736|1.0877|1.086|1.1093|1.11|1.1339|1.1311|1.1229|1.1069|1.1212|1.1212|1.1026|1.0799|1.0543|1.0614|1.0643|1.0685|1.0723|1.1058|1.1229|1.1511|1.1807|1.1915|1.1756|1.1738|1.1836|1.22|1.2348|1.2336|1.2276|1.1812|1.1678|1.1686|1.1549|1.1659|1.1484|1.1367|1.1384|1.1416|1.1351|1.1302|1.1238|1.1185|1.1293|1.1218|1.1126|1.1004|1.1053|1.1051|1.1113|1.11|1.0905|1.1063|1.0862|1.0902|1.1255|1.1463|1.1828|1.1792|1.1775|1.1838|1.217|1.2171|1.2098|1.1899|1.1979|1.2146|1.2047|1.1822|1.1772|1.177|1.1601|1.1414|1.1304|1.1314|1.1342|1.1019|1.0819|1.0578|1.0566|1.0179|1.0128|0.9904|0.9826|1.0201|1.0589|1.0769|1.0715|1.0706|1.0968|1.0868|1.084|1.1058|1.0909|1.0684|1.0563|1.0808|1.0903|1.0905|1.0795|1.0872|1.0728|1.0812|1.0759|1.0844|1.1012|1.1106|1.0904|1.063|1.0479|1.0354|1.0413|1.0807|1.1214|1.1278|1.1516|1.1677|1.1631|1.1732|1.163|1.156|1.1709|1.1738|1.1824|1.1558|1.1706|1.1673|1.1518|1.1417|1.1593|1.1513|1.1202|1.1064",
      },
      {
        seriesName: "Yen for a dollar",
        parentYAxis: "S",
        color: "#F0722A",
        data: "103.76|102.13|102.34|102.46|101.77|102.06|101.74|102.94|107.43|108.03|116.3|119.32|118.25|118.76|120.39|119.51|120.8|123.72|123.31|123|120.15|120.05|122.64|121.64|118.23|114.62|112.93|109.55|108.85|105.35|104.19|101.24|101.78|103.91|108.44|116|114.87|112.91|112.92|110.09|112.24|110.91|112.42|109.83|110.78|112.91|112.82|112.94|110.87|107.97|106.05|107.66|109.69|110.06|111.52|111|112.1|112.72|113.34|112.2|108.96|110.44|111.14|111.64|109.97|108.07|108.29|106.19|107.54|108.14|108.86|109.1|109.27|110.03|107.67|107.74|107.2|107.58|106.68|106.01|105.59|105.21|104.41|103.8|103.79|105.38|108.7|109.04|109.11|110.11|110.21|109.85|110.16|113.12|113.97|113.83|114.83|115.28|118.58|126.37|128.85|133.96|136.71|135.28|143.28|147.05|142.44|134.91|130.45|133.05|133.66|133.47|137.05|141.36|140.94|144.78|147.84|149.59|149.68|143.98|146.29|149.62|149.82|153.89|155.87|157.86|157.52|146.26|142.95|149.89|153.71|153.81|156.48|151.57|149.06|144.13|144.88|144.48|147.2|147.48|147.86|151.35|155.14|155.91|156.65|155.1|158.68|159.12|158.15|160.77|162.33|158.85|156.42|157.97|158.95",
      },
    ],
  },
}
```

Settings that start with `pYAxis` belong to the axis on the left, and those with `sYAxis` to the axis on the right. Name both axes, so that readers know which line belongs to which. The place where the lines cross has no meaning, because it depends on the two scales.

## Compare two periods

Readers can lay one part of the line over another. They press the pin button at the top right and drag across a part of the line. The chart lifts a copy of that part, which they can move over another period.

`allowPinMode: 0` hides the button. `pinPaneBgColor` and `pinPaneBgAlpha` style the lifted part, and `pinLineThicknessDelta` changes the thickness of its line.

## Labels and markers

```settings zoomline
numVisibleLabels
pixelsPerLabel
rotateLabels
anchorMinRenderDistance
```

- The chart prints as many labels as fit. `numVisibleLabels` sets a lower number. The labels have even distances, so the chart takes the nearest number that works.
- Markers appear only when the points are far enough apart. `anchorMinRenderDistance` sets that distance in pixels.

## Text of the tooltip

A vertical line follows the pointer and shows the value of every series. While this line is on, `plotToolText` has no effect. Set `useCrossLine: 0` to get a normal [tooltip](/docs/customization/tooltips) on each point instead.

For the look of the vertical line, see [crosshair](/docs/customization/crosshair).

## React to a zoom

These events run when the view changes:

| Event | Runs when the reader |
| --- | --- |
| `zoomedIn` | Zooms in |
| `zoomedOut` | Goes back a step |
| `zoomReset` | Shows everything again |
| `zoomed` | Does any of these |

All four pass the same values:

| Value | Holds |
| --- | --- |
| `startIndex`, `endIndex` | The first and last point in view, counted from zero |
| `startLabel`, `endLabel` | Their labels |
| `level` | A number that grows each time the reader zooms in |

Use them to show the rows of a table that match the view:

```js
events: {
  zoomed(event, args) {
    showRows(args.startIndex, args.endIndex);
  },
}
```

`pinned` runs when a reader lifts a part of the line, and passes the same indexes and labels. A zoom line chart has no `dataPlotClick`, because single points don't react to clicks.

## Common problems

| What you see | What to do |
| --- | --- |
| One long label and no line | Set `compactDataMode: 1`, and check that `dataSeparator` is the sign in your data |
| A known peak is missing | The wide view left it out. Turn on `showPeakData` |
| The line has gaps | There are empty places in the text. Fill them, or leave them if the values are missing |
| The labels don't match the values | One of the texts has more entries than the other. Count both |
| `plotToolText` has no effect | Set `useCrossLine: 0` |
| Readers don't find the zoom | Write into the subtitle: "Drag across the line to zoom in" |
| "Chart type not supported" | Load `fusioncharts/zoomline` |

## Related

```tiles
- [Zoom line demo](/demos/charts/zoom-line) Three decades of sunspots, with the code in every framework.
- [Two axes demo](/demos/charts/zoom-line-dual-axis) Two currencies on their own axes.
- [All zoom line settings](/docs/api/settings/zoomline) Every setting, by the part of the chart it changes.
- [Zoom scatter](/docs/charts/zoom-scatter) The same idea for thousands of dots.
```
