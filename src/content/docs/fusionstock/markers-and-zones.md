---
title: Markers and zones
line: Mark events and limits
search: Mark events and limits on a time series
description: Mark events and periods on a FusionStock chart, and draw lines and bands at fixed values such as a limit or a goal.
---

Markers and zones add notes to a FusionStock chart. Use markers for events and periods, such as a new release or a sale. Use reference lines and zones for fixed values, such as a limit of 80%.

You need a chart that draws, as in [Your first time series](/docs/fusionstock/first-chart). Use up to five or six notes on one chart, because more of them cover the data.

This chart of the distance to the Moon has one of each kind. The notes keep their dates and values when a reader zooms.

```js parts title="Every way to explain a line" height=480
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Distance", type: "number" },
    { name: "Lit", type: "number" },
    { name: "Height", type: "number" },
  ],
  data: "moon.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0", showLegend: 0 },
    caption: { text: "How far away the Moon is" },
    yAxis: [
      {
        plot: { value: "Distance", type: "smooth-line" },
        title: "Distance",
        format: { suffix: " km" },
        max: 420000,
        referenceLine: [
          { value: 384400, label: "Average", style: { marker: { fill: "#F0722A", stroke: "#F0722A", "stroke-dasharray": "4 4" } } },
        ],
        referenceZone: [
          { valueMin: 355000, valueMax: 365000, label: "Near", style: { marker: { fill: "#F0507A", stroke: "#F0507A" } } },
        ],
      },
    ],
    dataMarker: [
      { value: "Distance", time: "2024-10-17", timeFormat: "%Y-%m-%d", identifier: "C", toolText: "The closest day of the six months" },
    ],
    xAxis: {
      timeMarker: [
        { start: "2025-01-01", end: "2025-01-31", timeFormat: "%Y-%m-%d", label: "January", type: "full", style: { marker: { fill: "#8A6EFF" } } },
        { start: "2025-03-01", end: "2025-03-31", timeFormat: "%Y-%m-%d", label: "March" },
        { start: "2024-11-15", timeFormat: "%Y-%m-%d", label: "Full moon" },
      ],
    },
  },
}
---
- 159,302 [Data marker](#mark-an-event) A flag on the line, at one date.
- 469,118 [Period](#shade-a-period) A time marker over the full height, from its start to its end.
- 704,301 [Strip](#shade-a-period) A time marker along the axis only.
- 282,300 [Moment](#shade-a-period) A time marker without an end.
- 346,190 [Reference line](#draw-a-line-or-a-band) One value across the whole chart.
- 570,275 [Reference zone](#draw-a-line-or-a-band) A range of values.
- 714,172 [Dot](#draw-a-line-or-a-band) Point at it to read the label of a line or a zone.
```

## Choose what to use

| To show | Use | Where |
| --- | --- | --- |
| An event at one date | `dataMarker` | Next to `yAxis` |
| A period, or a moment on the axis | `timeMarker` | In `xAxis` |
| A limit or a goal | `referenceLine` | In an entry of `yAxis` |
| A range of values | `referenceZone` | In an entry of `yAxis` |

## Mark an event

A data marker is a small flag with a letter, on the line at one date. Its text shows when a reader points at the flag. Add an entry to `dataMarker` for each event.

This chart has five data markers. Point at one to read its text.

```js example title="Fifty years of Voyager 1" height=440
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Distance", type: "number" },
  ],
  data: "voyager-1.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "How far Voyager 1 is from Earth" },
    subcaption: { text: "1 AU is as far as the Sun" },
    yAxis: [{ plot: { value: "Distance", type: "line" }, title: "Distance", format: { suffix: " AU" } }],
    dataMarker: [
      { value: "Distance", time: "1979-03-05", timeFormat: "%Y-%m-%d", identifier: "J", toolText: "Flies past Jupiter" },
      { value: "Distance", time: "1980-11-12", timeFormat: "%Y-%m-%d", identifier: "S", toolText: "Flies past Saturn" },
      { value: "Distance", time: "1990-02-14", timeFormat: "%Y-%m-%d", identifier: "P", toolText: "Takes the Pale Blue Dot picture" },
      { value: "Distance", time: "2012-08-25", timeFormat: "%Y-%m-%d", identifier: "I", toolText: "Reaches interstellar space" },
      { value: "Distance", time: "2026-11-18", timeFormat: "%Y-%m-%d", identifier: "L", toolText: "One light-day from Earth" },
    ],
  },
}
```

The chart puts each marker on its line, at the date in `time`. These settings go in an entry of `dataMarker`.

| Setting | What it takes |
| --- | --- |
| `value` | The column of the data that the line shows. Required |
| `series` | The line, on a chart with several, such as `{ Currency: "Euro" }` |
| `time` | The date of the event. Required |
| `timeFormat` | The [format](/docs/fusionstock/data-and-dates#date-formats) of that date. Required, or the marker doesn't show |
| `identifier` | One or two letters in the marker |
| `toolText` | The tooltip of the marker |
| `type` | `"flag"` or `"pin"` |

Use the first letter of the event, such as "J" for Jupiter. Numbers work too, if you explain them in the text under the chart.

On a chart with [several panels](/docs/fusionstock/several-series#one-panel-for-each-number), the marker appears on the panel that draws the column in `value`.

When two events fall into one point, the chart draws one marker with the number of events. They separate when a reader zooms in.

> [!WARNING]
> Write `time` as a full day, such as `"2012-08-25"`, so that the marker shows at every zoom from days to years. A marker with `"2012"` disappears when the points are months. A marker with a time of day disappears when the points are weeks.

## Shade a period

A `timeMarker` in `xAxis` marks a period from `start` to `end`, such as a sale or a holiday season. With `type: "full"`, it shades the whole height of the plot. Without a `type`, it is a strip along the axis.

This chart shades the months of summer time in Norway. The purple box on the axis marks a single day.

```js example title="Summer time in Tromsø" height=430
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Hours", type: "number" },
  ],
  data: "tromso-daylight.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#12C0DE", showLegend: 0 },
    caption: { text: "Hours of daylight in Tromsø in 2026" },
    yAxis: [{ plot: { value: "Hours", type: "line" }, title: "Daylight", format: { suffix: " h" }, max: 30 }],
    xAxis: {
      timeMarker: [
        {
          start: "2026-03-29",
          end: "2026-10-25",
          timeFormat: "%Y-%m-%d",
          label: "Summer time",
          type: "full",
          style: { marker: { fill: "#F0722A" } },
        },
        {
          start: "2026-06-21",
          timeFormat: "%Y-%m-%d",
          label: "Summer solstice",
          style: { "marker-box": { fill: "#8A6EFF", stroke: "#8A6EFF" } },
        },
      ],
    },
  },
}
```

The label of a period is at the top of the plot. The axis of this chart goes up to 30, to leave room for the label above the line. Use a label of one or two words, as a period that is too short for its label shows only the first letters.

To mark a single moment, leave out `end`. The marker is then a small box on the axis, and its label shows when a reader points at it.

To mark a period that comes back, such as the same months every year, add `repeat`. One entry then draws all of them.

```js
timeMarker: [
  {
    start: "2020-06-01",
    end: "2020-08-31",
    timeFormat: "%Y-%m-%d",
    type: "full",
    label: "Summer",
    repeat: { unit: "year", multiplier: 1 },
  },
]
```

To mark every weekend, set `start` and `end` to one weekend, and `repeat` to `{ unit: "day", multiplier: 7 }`. To leave weekends out of the chart instead, [skip them on the axis](/docs/fusionstock/axes#skip-weekends).

## Draw a line or a band

A reference line marks one value across the chart, such as an average or a limit. A reference zone marks a range of values. Both go in an entry of `yAxis`, next to the `plot` they belong to.

A `referenceLine` needs a `value`, and a `referenceZone` needs `valueMin` and `valueMax`. Both take a `label`, which shows when a reader points at the dot at the right end. Click "On" to keep the label of the line in view.

```js example title="Near and far" height=440 try="Label = dataSource.yAxis.0.referenceLine.0.alwaysVisible: 0|1"
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Distance", type: "number" },
    { name: "Lit", type: "number" },
    { name: "Height", type: "number" },
  ],
  data: "moon.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#3E92F0", showLegend: 0 },
    caption: { text: "How far away the Moon is" },
    yAxis: [
      {
        plot: { value: "Distance", type: "smooth-line" },
        title: "Distance",
        format: { suffix: " km" },
        referenceLine: [
          {
            value: 384400,
            label: "Average distance",
            alwaysVisible: 0,
            style: { marker: { fill: "#F0722A", stroke: "#F0722A" } },
          },
        ],
        referenceZone: [
          { valueMin: 355000, valueMax: 365000, label: "Near", style: { marker: { fill: "#F0507A", stroke: "#F0507A" } } },
          { valueMin: 400000, valueMax: 410000, label: "Far", style: { marker: { fill: "#1FBD87", stroke: "#1FBD87" } } },
        ],
      },
    ],
  },
}
```

`alwaysVisible: 1` keeps the label of a line in view. It works only when the line has a `style`, as in this chart.

On a chart with several panels, each entry of `yAxis` has its own lines and zones.

To draw a dashed line, add `"stroke-dasharray": "4 4"` to its `marker`. Readers can then tell the line from the data and the grid.

The chart doesn't draw a line above the end of the axis. Raise the axis with [`max`](/docs/fusionstock/axes#limits) to show it.

## Run your code on a click

Markers and reference lines have their own events, such as `dataMarkerClick` and `referenceLineClick`. Your function gets the text of the marker, with its date or value.

```js
events: {
  dataMarkerClick: (event, marker) => console.log(marker.tooltipText, marker.timeText),
}
```

The [FusionStock events reference](/docs/api/fusionstock-events) lists them all.

## Common problems

| What you see | What to do |
| --- | --- |
| A data marker doesn't show | Add `timeFormat`, and check that `value` is the exact column name |
| A marker disappears when a reader zooms out | Give `time` as a full day, without hours |
| A marker shows a number and not your letter | Several events share a point. Zoom in, or leave some out |
| A reference line doesn't show | Its value is above the axis. Raise the axis with `max` |
| `alwaysVisible` has no effect | Give the line a `style` too |
| A color is wrong | Write it with six digits, such as `#F0722A` |

## Related

```tiles
- [Styles](/docs/fusionstock/styles) Color markers, lines and zones.
- [Predictions](/docs/fusionstock/predictions) Draw a forecast in dashes.
- [Axes](/docs/fusionstock/axes) Raise or lower the ends of an axis.
- [Events and methods](/docs/fusionstock/events-and-methods) Run your code when a reader clicks or zooms.
```
