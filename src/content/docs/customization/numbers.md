---
title: Number formats
line: Write numbers the way readers expect
search: Format chart numbers: units and decimals
description: Add units, set decimals, shorten large numbers to K and M, and write numbers the way your readers' country does.
---

Format the numbers on a chart: units, decimals and short forms such as 9M. You give the chart plain numbers, such as `9046000`, and settings decide how they look.

The same settings format every number on the chart, so the axis and the values match. The tooltip follows them too. To write one value in another way, see [Write one value differently](#write-one-value-differently).

A chart already does this without any setting:

- It shows at most two decimals.
- It puts a comma between thousands.
- It shortens large numbers with K and M.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. All settings here go into `chart`, inside `dataSource`, unless the text names an entry of the data.

```js example title="Visitors to five art museums, 2025" height=420 try="Short numbers = formatNumberScale: 0|1" try="Decimals = decimals: 0|1|2"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Visitors to five art museums, 2025",
      numberSuffix: " visitors",
      formatNumberScale: 1,
      decimals: 1,
      showValues: 1,
      showYAxisValues: 0,
      yAxisMaxValue: 12000000,
      numDivLines: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Louvre", value: 9046000 },
      { label: "Shanghai Museum", value: 7028000 },
      { label: "Vatican Museums", value: 6934000 },
      { label: "British Museum", value: 6440000 },
      { label: "The Met", value: 5984000 },
    ],
  },
}
```

The data holds the full numbers, such as `9046000`. `numberSuffix` adds the word. `formatNumberScale` and `decimals` shorten the number to "9M". Turn "Short numbers" off to see the full numbers.

## Format numbers step by step

1. **Give the chart real numbers.** Write `value: 1234.5`, without signs or commas.
2. **Add the unit.** `numberPrefix` goes before every number, as in `"$"`. `numberSuffix` goes after it, as in `" km"`. Include the space where you want one.
3. **Choose the decimals.** `decimals` rounds what readers see.
4. **Choose short or full numbers.** `formatNumberScale: 0` writes them in full.

```js program title="Numbers with a unit"
{
  type: "column2d",
  dataSource: {
    chart: {
      caption: "The highest peak on every continent",
      numberSuffix: " m",
      decimals: 0,
      formatNumberScale: 0,
      theme: "nova-light",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
    ],
  },
}
```

Point at the first column, and the tooltip shows `8,849 m`. If a column is missing, its value is text with a sign in it. [Common problems](#common-problems) has the fix.

## Find the setting you need

| To get | Set |
| --- | --- |
| `$1,200` | `numberPrefix: "$", formatNumberScale: 0` |
| `45%` | `numberSuffix: "%"` |
| `1,234.50` | `decimals: 2, forceDecimals: 1, formatNumberScale: 0` |
| `1,252,322` and not `1.25M` | `formatNumberScale: 0` |
| `1252322` | `formatNumberScale: 0, formatNumber: 0` |
| `3.2B` and not `3,200M` | `numberScaleValue: "1000,1000,1000", numberScaleUnit: "K,M,B"` |
| `1.234,5` | `thousandSeparator: ".", decimalSeparator: ","` |
| `12,52,322` | `thousandSeparatorPosition: "2,3", formatNumberScale: 0` |

## Set the decimals

`decimals` limits the decimals, from 0 to 10. Without it, a chart shows at most two and drops zeros at the end. So 0.513 becomes 0.51, and 1.50 becomes 1.5.

`forceDecimals: 1` keeps the zeros, so every number has the same length. Use it for prices, where 1.50 should stand beside 1.25. It fills up to two decimals, or to the number in `decimals`.

The axis uses as many decimals as it needs to tell its steps apart. To set them yourself, use `yAxisValueDecimals` together with `forceYAxisValueDecimals: 1`.

## Shorten thousands and millions

Charts shorten large numbers unless you turn that off: 1,200 shows as 1.2K, and 2,500,000 as 2.5M. Set `formatNumberScale` to `0` to show numbers in full, for example when people compare them with a report.

The default scale has no B, so three billion shows as 3,000M. Two settings change the scale, and they go together:

- `numberScaleValue` holds the steps. Each step counts from the step before.
- `numberScaleUnit` holds a unit for each step.

```js example title="Millions and billions" height=380 try="Scale = numberScaleValue: 1000,1000|1000,1000,1000"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Average distance from the Sun",
      numberSuffix: " km",
      numberScaleValue: "1000,1000,1000",
      numberScaleUnit: " thousand, million, billion",
      decimals: 1,
      showValues: 1,
      showYAxisValues: 0,
      yAxisMaxValue: 5500000000,
      numDivLines: 0,
      paletteColors: "#3E92F0,#F0722A,#C99A1E,#12C0DE,#8A6EFF",
    },
    data: [
      { label: "Earth", value: 149600000 },
      { label: "Jupiter", value: 778300000 },
      { label: "Saturn", value: 1429400000 },
      { label: "Uranus", value: 2875000000 },
      { label: "Neptune", value: 4504500000 },
    ],
  },
}
```

The scale `1000,1000,1000` means: 1,000 make a thousand, and 1,000 of those make a million. The last step makes a billion. The units here are whole words, with a space in front. With only two steps, the chart stops at millions, and Neptune is 4,504.5 million kilometers away.

Write both settings as text, in quotes. With a bare number, as in `numberScaleValue: 1000`, the chart isn't drawn.

## Write numbers for another country

Set `thousandSeparator` and `decimalSeparator` to match your readers. The number 1,234.5 in the US is 1.234,5 in Germany and Brazil. For a Swiss style, put an apostrophe in `thousandSeparator`.

```js example title="Trails longer than a thousand kilometers" height=360 try="Thousands = thousandSeparator: .|,|'"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Trails longer than a thousand kilometers",
      formatNumberScale: 0,
      thousandSeparator: ".",
      decimalSeparator: ",",
      numberSuffix: " km",
      yAxisMaxValue: 6000,
      showValues: 1,
      paletteColors: "#1FBD87,#8A6EFF,#F0722A,#3E92F0",
    },
    data: [
      { label: "Continental Divide", value: 4989 },
      { label: "Pacific Crest", value: 4265 },
      { label: "Appalachian", value: 3538 },
      { label: "Te Araroa", value: 3000 },
    ],
  },
}
```

The chart gets `4989` in each case. The buttons change only the sign between the thousands.

In India, the groups after the first three digits have two digits, as in 12,52,322. Set `thousandSeparatorPosition` to `"2,3"` for that. Keep the quotes, because the chart isn't drawn with a bare number.

If your app has several languages, see [Localization](/docs/customization/localization). It sets these settings for each language at once.

## Use your own scale

The steps of a scale can have any size, such as 60 minutes or 1,024 bytes. This chart gets minutes and shows days and hours. `defaultNumberScale` names the unit of your data.

```js example title="Where Apollo 11's time went" height=380 try="Split into parts = scaleRecursively: 0|1"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Where Apollo 11's time went",
      defaultNumberScale: " min",
      numberScaleValue: "60,24",
      numberScaleUnit: " h, d",
      scaleRecursively: 1,
      maxScaleRecursion: 2,
      scaleSeparator: " ",
      showValues: 1,
      showYAxisValues: 0,
      numDivLines: 0,
      paletteColors: "#8A6EFF,#F0722A,#1FBD87,#3E92F0,#F0507A",
    },
    data: [
      { label: "To the Moon", value: 4380 },
      { label: "Orbiting the Moon", value: 1462 },
      { label: "Resting on the Moon", value: 763 },
      { label: "Moonwalk", value: 151 },
      { label: "Back to Earth", value: 3579 },
    ],
  },
}
```

`scaleRecursively: 1` splits a number into its parts, so 151 minutes reads 2 h 31 min. With `0` it reads 2.52 h. Two more settings control the parts:

- `maxScaleRecursion` limits how many parts to show. `-1` shows them all.
- `scaleSeparator` is the text between two parts.

Copy these settings for two common scales:

| Your data is in | Set |
| --- | --- |
| Seconds | `defaultNumberScale: " s", numberScaleValue: "60,60,24", numberScaleUnit: " min, h, d"` |
| Bytes | `defaultNumberScale: " B", numberScaleValue: "1024,1024,1024", numberScaleUnit: " KB, MB, GB"` |

## Format the second axis

On a chart with two y-axes, the settings on this page format the left one. Put an `s` in front for the right one, so `numberSuffix` becomes `sNumberSuffix`.

```js example title="New electric cars in Norway" height=400
{
  type: "mscombidy2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "New electric cars in Norway",
      numberSuffix: " cars",
      sNumberSuffix: "%",
      sYAxisMaxValue: 100,
    },
    categories: [
      { category: [{ label: "2021" }, { label: "2022" }, { label: "2023" }, { label: "2024" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "New electric cars", data: [{ value: 114000 }, { value: 138000 }, { value: 105000 }, { value: 114000 }, { value: 172000 }] },
      { seriesName: "Share of all new cars", parentYAxis: "S", renderAs: "line", data: [{ value: 64.5 }, { value: 79.3 }, { value: 82.4 }, { value: 88.9 }, { value: 95.9 }] },
    ],
  },
}
```

The columns count cars on the left axis, and the line shows a percentage on the right axis. Each value takes the format of its own side, also in the tooltip.

The right axis shows its numbers in full. Set `sFormatNumberScale` to `1` to shorten them.

Scatter and bubble charts have an `x` version for the horizontal axis, such as `xNumberSuffix`.

## Write one value differently

`displayValue` on an entry replaces what the chart writes for that value. Use it when one number needs words, such as "record". The column keeps its height, and the other values keep their format.

```js
data: [
  { label: "2024", value: 262 },
  { label: "2025", value: 329, displayValue: "329, a record" },
]
```

[Values](/docs/customization/values) shows `displayValue` on a chart.

## Format a number in your own code

Use `chart.formatNumber` when your page shows the same number outside the chart, for example in a table. It applies the chart's own settings, and it works before the chart is drawn.

```js
chart.formatNumber(1234567); // "$1.23M" on a chart with numberPrefix: "$"
```

`FusionCharts.formatNumber` needs no chart. You pass the settings yourself:

```js
FusionCharts.formatNumber(1234567, { formatNumberScale: 0 }); // "1,234,567"
FusionCharts.formatNumber(5368709120, {
  numberScaleValue: "1024,1024,1024",
  numberScaleUnit: " KB, MB, GB",
}); // "5 GB"
```

## Common problems

**1,234.5 is drawn as 1.** The value is text with a comma in it, and reading stops at the comma. Send numbers, or tell the chart which separators your data uses:

```js
chart: {
  inThousandSeparator: ",",
  inDecimalSeparator: ".",
}
```

| What you see | What to do |
| --- | --- |
| A column is missing | Its value is text that starts with a sign, such as `"$5"`. Send `5`, and set `numberPrefix` |
| The unit sticks to the number, as in "5km" | Put a space into the text: `numberSuffix: " km"` |
| The axis and the values have different decimals | Set `yAxisValueDecimals` with `forceYAxisValueDecimals: 1` |
| Two bars differ, but both say 1.2K | Raise `decimals`, or set `formatNumberScale` to `0` |
| The chart stays empty after you add a scale | Put quotes around `numberScaleValue` and `thousandSeparatorPosition` |

## All number settings

```settings column2d
numberPrefix
numberSuffix
decimals
forceDecimals
formatNumber
formatNumberScale
numberScaleValue
numberScaleUnit
defaultNumberScale
scaleRecursively
maxScaleRecursion
scaleSeparator
thousandSeparator
decimalSeparator
thousandSeparatorPosition
inThousandSeparator
inDecimalSeparator
yAxisValueDecimals
forceYAxisValueDecimals
```

## Related

```tiles
- [Values](/docs/customization/values) Show the numbers on the chart, and place them.
- [Axes](/docs/customization/axes) Set where the axis starts and ends.
- [Tooltips](/docs/customization/tooltips) Put a formatted value into your own text.
- [Localization](/docs/customization/localization) Use a chart in several languages.
```
