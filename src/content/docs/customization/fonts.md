---
title: Fonts
line: Use the font of your page
search: Change the font and text size of a chart
description: Change the font of all the text in a chart, use the font of your page, load a web font, or style one part.
---

Change the font of a whole chart with one setting, or style a single part, such as the title. The setting for the whole chart is `baseFont`.

Set the font when your page uses its own, so that the chart matches the text around it. If you use a web font, load it before you draw the chart. [Use a web font](#use-a-web-font) shows how.

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one. All settings here go into `chart`, inside `dataSource`.

## Set one font for the whole chart

`baseFont` sets the font of all the text in a chart. `baseFont: "inherit"` takes the font of your page:

```js example title="Olympic committees" height=420 try="Font = baseFont: Arial|Georgia|Verdana|Courier New" try="Title = captionFontSize: 14|18|26" try="Labels = labelFontSize: 11|13|16"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "National Olympic committees",
      subCaption: "How many each continent has",
      baseFont: "Georgia",
      captionFontSize: 18,
      labelFontSize: 13,
      showValues: 1,
      yAxisMaxValue: 70,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Africa", value: 54 },
      { label: "Europe", value: 50 },
      { label: "Asia", value: 44 },
      { label: "Americas", value: 41 },
      { label: "Oceania", value: 17 },
    ],
  },
}
```

Write the font as you write it in CSS, with others after it in case the first is missing: `"Inter, Arial, sans-serif"`. If the text doesn't change, the font isn't on the page, or its name is misspelled.

Use a plain font with clear digits, because a chart has little space for text. Press "Courier New" to see that a wide font makes the labels longer and the bars shorter.

A size without a unit is in pixels. You can also write `"0.9rem"`. The text then follows the font size that a reader has set in the browser.

## Change the size or color of all the text

`baseFontColor` colors all the text at once. Leave it out if your page has a light and a dark mode, because one color can't suit both. The theme has the right color for each.

`baseFontSize` changes only a few texts with the Nova themes. They give most parts a size of their own, and that size wins. Set the size of each part instead, or write the sizes once in [your own theme](/docs/themes/create-your-own).

`outCnvBaseFont` sets the font of the text outside the plotting area, such as the title and the labels. The values on the columns keep their font.

Two related settings, `outCnvBaseFontSize` and `outCnvBaseFontColor`, have no effect with the Nova themes. Those themes give each part its own size and color, so change them [part by part](#style-one-part).

## Style one part

The settings for one part share the same beginning. Take the setting for the font from the table, and add an ending. For the labels, these are:

- `labelFont` is the font of the labels.
- `labelFontSize` is their size.
- `labelFontColor` is their color.
- `labelFontBold: 1` makes them bold, and `0` makes them normal.

| Part | Setting |
| --- | --- |
| Title | `captionFont` |
| Subtitle | `subCaptionFont` |
| Labels along the x-axis | `labelFont` |
| Numbers on the y-axis | `yAxisValueFont` |
| Axis titles | `xAxisNameFont` and `yAxisNameFont` |
| Values on columns and points | `valueFont` |
| Names in the legend | `legendItemFont` |
| Title of the legend | `legendCaptionFont` |
| Text of trend lines | `trendValueFont` |

A part with its own setting ignores `baseFont`. For example, give the title another font and keep a plain one for the rest:

```js
chart: { baseFont: "Inter, sans-serif", captionFont: "Georgia, serif", captionFontSize: 22 }
```

The text in tooltips is HTML. [Tooltips](/docs/customization/tooltips) shows how to style it.

### Choose a size

| Part | A good size, in pixels |
| --- | --- |
| Title | 16 to 22 |
| Subtitle and legend | 13 to 15 |
| Labels and values | 12 to 14 |
| Numbers on the axis | 11 to 13 |

Don't go below 11 pixels, because many people can't read smaller text. When labels don't fit, turn or shorten them. [Labels](/docs/customization/labels) shows how.

## Use a web font

Load a web font before you draw the chart. The chart measures its text when it is drawn. If the font arrives later, the labels keep the places for the old font and can overlap.

```js
await document.fonts.load("16px Inter");

new FusionCharts({
  // …
  dataSource: { chart: { baseFont: "Inter, sans-serif" }, data },
}).render();
```

The chart now appears in your font from the start. Load each weight that you use. Titles and values are bold in the Nova themes, so add `document.fonts.load("bold 16px Inter")`.

## Common problems

| What you see | What to do |
| --- | --- |
| `baseFontSize` changes only a few texts | The theme sets the other sizes. Set them part by part |
| The chart shows Arial instead of your font | The font isn't loaded on the page, or its name is spelled in another way |
| Labels overlap after the page has loaded | The font came late. Wait for it before you draw the chart |
| One part ignores `baseFont` | It has a font of its own. Look for a setting such as `labelFont` |
| A saved picture shows another font | A picture can't load web fonts. See [export in the browser](/docs/export/in-the-browser) |

## All font settings

```settings column2d
baseFont
baseFontSize
baseFontColor
outCnvBaseFont
outCnvBaseFontSize
outCnvBaseFontColor
captionFont
subCaptionFont
labelFont
yAxisValueFont
xAxisNameFont
yAxisNameFont
valueFont
```

## Related

```tiles
- [Titles](/docs/customization/titles) Add a title and a subtitle, and move them.
- [Labels](/docs/customization/labels) Keep long labels from overlapping.
- [Create your own theme](/docs/themes/create-your-own) Write your fonts once for all charts.
```
