---
title: Axes
line: Set the limits and dates of an axis
search: Time axis: set dates and skip weekends
description: Set the unit and the limits of an axis in FusionStock, choose how its dates are written, and skip weekends on the time axis.
---

`xAxis` sets the time axis along the bottom of a FusionStock chart, and `yAxis` sets one or more value axes. Both work without settings. The time axis changes from years to days to fit the zoom, and the value axis shows round numbers around your data.

Use the settings on this page to:

- [add a title and a unit](#title-and-unit)
- [change how values are written](#write-the-values)
- [fix the ends of the value axis](#limits)
- [change how dates are written](#dates-on-the-time-axis)
- [skip days without a value](#skip-weekends)

This chart has a log scale. Click "linear" to compare: on an even scale, six of the eight records are too small to see.

```js example title="Known digits of pi" height=440 try="Scale = dataSource.yAxis.0.type: log|linear"
{
  type: "timeseries",
  schema: [
    { name: "Year", type: "date", format: "%Y" },
    { name: "Digits", type: "number" },
  ],
  data: [
    ["1950", 2037],
    ["1960", 16167],
    ["1970", 500000],
    ["1980", 1001250],
    ["1990", 1073740799],
    ["2000", 206158430000],
    ["2010", 5000000000000],
    ["2020", 50000000000000],
  ],
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#F0507A", showLegend: 0 },
    caption: { text: "Digits of pi worked out so far" },
    subcaption: { text: "The record at the end of every tenth year" },
    yAxis: [
      {
        plot: { value: "Digits", type: "line" },
        title: "Digits",
        type: "log",
        base: 10,
      },
    ],
    // One point for every ten years
    xAxis: { binning: { year: [10], month: [], day: [], hour: [], minute: [], second: [] } },
  },
}
```

`type: "log"` with `base: 10` gives each step of ten times the same height. Use a log scale when your numbers grow by factors, and name it in the title, as many readers expect even steps. A log scale can't show zero or numbers below zero.

## Title and unit

`title` says what the numbers are, and `format` adds the unit to each number. Set both on every chart.

```js
yAxis: [
  {
    plot: "Distance",
    title: "Distance from Earth",
    format: { suffix: " km" },
  },
],
```

Without a `title`, the axis shows the name of the column. The title has one line and is shortened when it is too long. `titleMaxLines: 2` gives it a second line.

The unit from `format` also shows in the tooltip.

## Write the values

The `format` object of a value axis sets how its numbers are written, on the axis and in the tooltip.

| Setting | What it does |
| --- | --- |
| `prefix` | Text before every value, such as `"$"` |
| `suffix` | Text after every value, such as `" km"` |
| `round` | The number of decimals |
| `defaultFormat` | `0` writes numbers in full, such as 400000. The default writes 400k |
| `formatter` | A function that returns the whole text, or a pattern such as `",.0f"` |

Use `formatter` for texts the other settings can't write, such as thousands with commas or seconds as minutes.

A `formatter` function gets an object with the `value`, and returns the text. The object also has a `type`, which is `"axis"` or `"tooltip"`. With it, you can write a short number on the axis and the full one in the tooltip. A `formatter` replaces `prefix` and `suffix` too, so add the unit in your function.

This chart writes the distance to the Moon in full, with commas.

```js example title="Your own number format" height=420 try="Unit = dataSource.yAxis.0.title: Distance|Kilometers from Earth"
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
        format: {
          formatter: ({ value }) => `${Math.round(value).toLocaleString("en-US")} km`,
        },
      },
    ],
  },
}
```

Point at the line, and the tooltip uses the same text as the axis. Without the `formatter`, both say 400k.

## Limits

The value axis starts a little below your lowest value and ends a little above the highest, and it changes with the zoom. Small changes are visible this way, but they can look larger than they are.

Set `min` and `max` to extend the axis past your data. Do this to compare two charts on the same scale, or to show a share out of 100%.

```js
yAxis: [{ plot: "Lit", min: 0, max: 100 }],
```

Columns and areas start at zero by default. Set `min: 0` for a line when readers need to compare its height with zero.

A `min` above your lowest value cuts the line off there. A `max` below your highest value has no effect.

## Axis side, grid bands and style

A value axis is on the left by default. `orientation: "right"` moves it to the right, next to the latest value.

`showGridband: 1` shades every other band between two grid lines. A log scale has no bands. Colors and fonts go in `style`, with a key for each part:

```js
yAxis: [
  {
    plot: "Yen",
    orientation: "right",
    showGridband: 1,
    style: {
      title: { "font-size": "14px" },
      label: { fill: "#666B80" },
      "grid-band": { fill: "#8A6EFF", "fill-opacity": 0.1 },
    },
  },
],
```

The keys `grid-line` and `tick-mark` take a `stroke`. [Styles](/docs/fusionstock/styles) explains these objects.

To draw a line at a value or shade a zone, see [Markers and zones](/docs/fusionstock/markers-and-zones).

## Dates on the time axis

The time axis changes its unit with the zoom, for example from years to months. `outputTimeFormat` holds a date format for each unit, written with the same [date codes](/docs/fusionstock/data-and-dates#date-formats) as your data.

The buttons change how this chart writes a month, on the axis and in the tooltip.

```js example title="Dates in your own words" height=420 try="Months = dataSource.xAxis.outputTimeFormat.month: %b|%B|%m/%Y" try="Months in the tooltip = dataSource.tooltip.outputTimeFormat.month: %B %Y|%b %y"
{
  type: "timeseries",
  schema: [
    { name: "Month", type: "date", format: "%Y-%m" },
    { name: "Sunshine", type: "number" },
  ],
  data: "oxford-sun.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#C99A1E", showLegend: 0 },
    caption: { text: "Hours of sunshine in Oxford" },
    yAxis: [{ plot: { value: "Sunshine", type: "column" }, title: "Sunshine", format: { suffix: " h" } }],
    xAxis: {
      initialInterval: { from: "1975-01", to: "1976-12" },
      outputTimeFormat: { year: "%Y", month: "%b", day: "%-d %b" },
    },
    tooltip: { outputTimeFormat: { month: "%B %Y" } },
  },
}
```

`xAxis` and `tooltip` each have an `outputTimeFormat` of their own, and so does the [navigator](/docs/fusionstock/time-navigator). The keys are the units of time, from `year` to `millisecond`. A unit you leave out keeps its default text.

The chart uses the entry of the unit on screen. When readers can zoom from months to days, set both `month` and `day`.

### Another language

To write the names of months and the range buttons in another language, set `chart.lang`.

```js
chart: { lang: "german" },
```

| Values of `lang` |
| --- |
| `english`, `german`, `french`, `spanish`, `portuguese`, `italian`, `catalan` |

`chart.lang` doesn't change the order of a date. To put the day before the month, use `outputTimeFormat`.

### Title and style of the time axis

The time axis has no title by default. Set `xAxis.title` when the dates need an explanation, such as fiscal years.

`xAxis.style` takes these keys:

| Key | What it styles |
| --- | --- |
| `label-major`, `tick-mark-major` | The text and the tick of the larger unit, such as the years |
| `label-minor`, `tick-mark-minor` | The text and the tick of the smaller unit, such as the months |
| `line` | The line of the axis |

## Skip weekends

Daily prices have no values at weekends, as the markets are closed. The time axis keeps a place for every day, so the line breaks at each weekend. Set `xAxis.autoClipNullData` to `"day"`, and the axis leaves out every day without a value, including holidays.

The two buttons show the same six weeks with and without the empty days.

```js example title="Six weeks of working days" height=430
{
  type: "timeseries",
  schema: [
    { name: "Date", type: "date", format: "%Y-%m-%d" },
    { name: "Yen", type: "number" },
  ],
  data: "dollar-yen.json",
  dataSource: {
    chart: { theme: "nova-light", paletteColors: "#8A6EFF", showLegend: 0 },
    caption: { text: "One dollar in yen" },
    yAxis: [{ plot: "Yen", title: "Yen for one dollar", format: { prefix: "¥" } }],
    xAxis: {
      initialInterval: { from: "2026-11-02", to: "2026-12-18" },
      autoClipNullData: "day",
    },
  },
  actions: {
    "Show every day": (chart) => {
      const source = chart.getJSONData();
      delete source.xaxis.autoclipnulldata;
      chart.setJSONData(source);
    },
    "Skip days without a value": (chart) => {
      const source = chart.getJSONData();
      source.xaxis.autoclipnulldata = "day";
      chart.setJSONData(source);
    },
  },
}
```

The value is the unit of the gaps. Use `"day"` for daily prices, and `"hour"` for hourly prices without values at night. Add `autoClipMultiplier: 2` to skip only gaps of two days or more. The axis then leaves out weekends, and keeps a gap for a single holiday.

### Leave out a period you choose

To leave out a fixed period, add it to `xAxis.clip`. Write the dates in the format of your data. Add `repeat` when the period comes back, such as every seven days.

```js
xAxis: {
  clip: [
    // A closed summer
    { from: "2026-07-01", to: "2026-08-31" },
    // Every weekend
    { from: "2026-01-03", to: "2026-01-04", repeat: { unit: "day", multiplier: 7 } },
  ],
}
```

The axis leaves out the dates in `from` and `to` as well. For data with hours, `clip` can leave out the nights. This one leaves out the hours from 5 PM to 8 AM, so each day continues at 9 AM:

```js
xAxis: {
  clip: [
    {
      from: "2026-01-05 17:00",
      to: "2026-01-06 08:00",
      repeat: { unit: "day", multiplier: 1 },
    },
  ],
}
```

| Use | When |
| --- | --- |
| `autoClipNullData` | The gaps aren't regular, such as weekends and holidays |
| `clip` | You know the times, or want to hide a period that has data |

## Common problems

| What you see | What to do |
| --- | --- |
| 400k instead of 400,000 | Set `format.formatter` to `",.0f"` |
| The unit is missing after you add a `formatter` | Add it to the text the function returns |
| A small change looks large | Set `min: 0`, or say the range in the subcaption |
| `max` has no effect | `max` extends the axis. It can't cut off a value above it |
| The line is in many short pieces | Days without a value break the line. Skip them with `autoClipNullData` |
| `outputTimeFormat` seems to have no effect | The chart shows another unit. Set the text for that unit too |

[FusionStock settings](/docs/api/fusionstock-settings#y-axis) lists every setting of the axes.

## Related

```tiles
- [Markers and zones](/docs/fusionstock/markers-and-zones) Mark a day, a period or a limit.
- [Grouping by time](/docs/fusionstock/grouping) Sums, averages and the length of a point.
- [Time navigator](/docs/fusionstock/time-navigator) Choose what the chart shows first.
- [Several series](/docs/fusionstock/several-series) Two units, on one panel or two.
```
