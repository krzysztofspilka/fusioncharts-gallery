---
title: Crosshair
line: Read every series at one point
search: Add a crosshair that reads every series
description: Turn on the line that follows the pointer across a chart, change its color, and compare all series in one tooltip.
---

Show readers which place on the axis they point at, and list every series there in one tooltip. This mark is the crosshair. The settings call it a cross line, so the one that turns it on is `drawCrossLine`.

Use the crosshair to compare series, and on phones, where a point is hard to hit. Any place above a label opens the tooltip. Turn it off when the tooltip should show only one column or point.

You need a chart with axes on your page first. The [quick start](/docs/getting-started/quick-start) makes one. The Nova themes turn the crosshair on. All settings here go into `chart`, inside `dataSource`.

## Turn the crosshair on or off

`drawCrossLine: 1` turns the crosshair on, and `0` turns it off:

```js example title="Hours of daylight" height=440 try="Crosshair = drawCrossLine: 0|1" try="Chart = type: msline|msarea|mscolumn2d" try="Color squares = plotColorInTooltip: 0|1"
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hours of daylight",
      subCaption: "On the 21st of each month in 2026",
      drawCrossLine: 1,
      yAxisMaxValue: 24,
      numDivLines: 3,
      plotToolText: "$seriesName: <b>$dataValue hours</b>",
    },
    categories: [
      { category: [{ label: "Jan" }, { label: "Mar" }, { label: "May" }, { label: "Jul" }, { label: "Sep" }, { label: "Nov" }] },
    ],
    dataset: [
      { seriesName: "Tromsø", data: [{ value: 2.9 }, { value: 12.4 }, { value: 24 }, { value: 24 }, { value: 12.5 }, { value: 2.8 }] },
      { seriesName: "Edinburgh", data: [{ value: 8 }, { value: 12.3 }, { value: 16.7 }, { value: 16.7 }, { value: 12.3 }, { value: 7.9 }] },
      { seriesName: "Singapore", data: [{ value: 12.1 }, { value: 12.1 }, { value: 12.2 }, { value: 12.2 }, { value: 12.1 }, { value: 12.1 }] },
    ],
  },
}
```

Move the mouse over the chart, and all three cities appear in the tooltip. On 21 May, Tromsø has 24 hours of daylight and Singapore about 12.

The type of the chart decides what the crosshair looks like:

| Chart | The crosshair is |
| --- | --- |
| Lines and areas | A thin upright line |
| Columns | A band behind the whole group |
| Bars | A band from left to right |

Charts with one series have a crosshair too. Their tooltip shows a single value. When a reader hides a series with a click on the legend, that series leaves the tooltip as well.

### Write one line for each series

The shared tooltip repeats your `plotToolText` once for each series, as in the example. Keep it to one short line with `$seriesName` in it. Without the name, readers can't tell the values apart. [Tooltips](/docs/customization/tooltips) lists the other placeholders.

## When to turn the crosshair off

Set `drawCrossLine` to `0` in these cases:

- The tooltip should show only the column or point under the mouse.
- The chart has so many series that the shared tooltip covers it.
- An [annotation](/docs/customization/annotations) behind the columns has its own tooltip.

## Change how the crosshair looks

`crossLineColor` sets the color. `crossLineAlpha` sets how solid it is, from 0 to 100. Keep the crosshair paler than the data:

```js example title="Hours of daylight, styled" height=380 try="Color = crossLineColor: #8A6EFF|#F0722A|#1FBD87" try="Opacity = crossLineAlpha: 10|25|50"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Hours of daylight",
      yAxisMaxValue: 24,
      numDivLines: 3,
      crossLineColor: "#8A6EFF",
      crossLineAlpha: 25,
    },
    categories: [
      { category: [{ label: "Mar" }, { label: "Jun" }, { label: "Sep" }, { label: "Dec" }] },
    ],
    dataset: [
      { seriesName: "Tromsø", data: [{ value: 12.4 }, { value: 24 }, { value: 12.5 }, { value: 0 }] },
      { seriesName: "Edinburgh", data: [{ value: 12.3 }, { value: 17.6 }, { value: 12.3 }, { value: 7 }] },
      { seriesName: "Singapore", data: [{ value: 12.1 }, { value: 12.2 }, { value: 12.1 }, { value: 12.1 }] },
    ],
  },
}
```

Two more settings change the line or band:

- `drawCrossLineOnTop: 1` draws it over the data. Use it when a filled area hides the line, and keep `crossLineAlpha` low.
- `crossLineAnimation: 1` moves it smoothly from one place to the next. It is off by default.

These settings change the shared tooltip:

- `plotColorInTooltip: 0` removes the small squares in the colors of the series.
- `tooltipGrayOutColor` sets the text color of the other series while the mouse is on one column.

For the text and the box of the tooltip, see [Tooltips](/docs/customization/tooltips).

## Charts with another crosshair, or none

- **Pie and scatter charts** have no crosshair. Each slice or point shows its own tooltip.
- **Zoom line charts** use other names. `useCrossLine` turns the crosshair on, and `crossLineThickness` sets its width. See [Zoom line](/docs/charts/zoom-line).
- **FusionStock** has a crosshair of its own. See [Styles](/docs/fusionstock/styles).

## Common problems

| What you see | What to do |
| --- | --- |
| No crosshair at all | Set `drawCrossLine` to `1`. Without a theme it may be off |
| The crosshair is hard to see | Set a stronger `crossLineColor`, or a higher `crossLineAlpha` |
| An area hides the crosshair | Set `drawCrossLineOnTop` to `1` |
| The tooltip is too long | Shorten `plotToolText`, or show fewer series |
| You want only the column under the mouse | Set `drawCrossLine` to `0` |

## All crosshair settings

```settings msline
drawCrossLine
crossLineColor
crossLineAlpha
drawCrossLineOnTop
tooltipGrayOutColor
crossLineAnimation
crossLineAnimationDuration
plotColorInTooltip
```

## Related

```tiles
- [Tooltips](/docs/customization/tooltips) Write your own text and style the box.
- [Grid lines](/docs/customization/grid-lines) The lines that are always there.
- [Events](/docs/interactivity/events) Run your own code when the mouse moves over a point.
```
