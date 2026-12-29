---
title: Screen readers
line: What a screen reader says about a chart
search: Charts and screen readers: what they say
description: What a screen reader says about a chart, how to write better sentences, and how to do it in any language.
---

A screen reader is a program that speaks the text on a page. A chart is mostly shapes, so a screen reader needs a text for each of them. The accessibility extension writes one sentence for the chart and one for each point, and gives each button a name.

The extension builds the sentences from your titles and the names of your axes. This page is for you if a chart should say something else, or should say it in another language. Before you start, [set up the extension](/docs/accessibility/overview#set-it-up), and check that it covers [your chart type](#chart-types-with-sentences).

## What a screen reader says by default

```js parts title="What a screen reader says" height=440
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Ten years of solar electricity",
      xAxisName: "Country",
      yAxisName: "Terawatt-hours",
      exportEnabled: 1,
      showValues: 1,
    },
    categories: [
      { category: [{ label: "Japan" }, { label: "Germany" }, { label: "Spain" }, { label: "France" }] },
    ],
    dataset: [
      { seriesName: "2014", data: [{ value: 23.5 }, { value: 35.5 }, { value: 13.7 }, { value: 6.4 }] },
      { seriesName: "2024", data: [{ value: 96.8 }, { value: 74.1 }, { value: 58.3 }, { value: 25.1 }] },
    ],
  },
}
---
- 40,40 **The chart** "This is a multi series column chart created with FusionCharts Suite XT. Title of the chart is Ten years of solar electricity. Country is plotted on x-axis and Terawatt-hours is plotted on y-axis"
- 187,190 **A column** "Terawatt-hours of 2024 for Country Japan is 96.8. Plot 1 of 4. Series 2 of 2"
- 316,385 **A legend entry** "Toggle the visibility of 2014." The reader adds the word "button".
- 700,18 **The export button** "View export options." This is a button too.
```

The sentence for the chart contains its caption and the names of its axes. The sentence for a point contains its label and value, and its place in the row.

The value is spoken as the chart writes it. A chart that shortens 8849 to 8.85K also says "8.85K". Set `formatNumberScale: 0` to say the whole number, and `numberSuffix` to add a unit.

## Fill in the names

A name that you leave out is missing in the sentence as well. Set these first:

| If you leave this out | People hear |
| --- | --- |
| `caption` | "Title of the chart is undefined" |
| `subcaption` of a gauge, or of a pie or a pyramid | "What the universe is made of for undefined is plotted" |
| `xAxisName` and `yAxisName` | "of 2024 for Japan is 96.8", without what was counted |
| `seriesName` | Nothing that tells one series from another |

If you don't want a name to show on the chart, [write your own sentence](#write-your-own-sentences) without it.

## Write your own sentences

The default sentences are long when you hear forty of them. A shorter one puts the value first: "Japan, 2024: 96.8 terawatt-hours".

1. **Give the chart an `id`** in its options, beside `type`.
2. **Write the sentences** under that `id`. Names in braces are placeholders, and the chart fills them in.
3. **Set the sentences before the chart is drawn.**

```js title="solar.js"
FusionCharts.Accessibility.setAlternateTexts({
  solar: {
    chart: "Column chart. Solar electricity grew in all four countries between 2014 and 2024.",
    plot: "{label}, {seriesName}: {formattedValue} terawatt-hours.",
    legendItem: "Show or hide {legendText}",
    exportMenu: "Save this chart",
  },
});

new FusionCharts({
  id: "solar",
  type: "mscolumn2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Ten years of solar electricity", accessibility: 1 },
    categories: [{ category: [{ label: "Japan" }, { label: "Germany" }, { label: "Spain" }, { label: "France" }] }],
    dataset: [
      { seriesName: "2014", data: [{ value: 23.5 }, { value: 35.5 }, { value: 13.7 }, { value: 6.4 }] },
      { seriesName: "2024", data: [{ value: 96.8 }, { value: 74.1 }, { value: 58.3 }, { value: 25.1 }] },
    ],
  },
}).render();
```

To check a sentence, inspect a column in the developer tools of your browser. Its `aria-label` contains the text. If it has the old one, call `chart.render()`, because a chart on the page takes new sentences the next time it is drawn.

- In the sentence for the chart, say what the chart shows. The title already names the subject.
- You can set some of the sentences and leave the rest as they are.
- Older code calls the same function through `FusionCharts.accesibilityTexts`, which the library spells with one "s". Both names work.

### Placeholders

Write each placeholder exactly as in this table, with its small and capital letters. If the chart doesn't know a placeholder, the screen reader speaks it with its braces.

| Placeholder | Stands for | In |
| --- | --- | --- |
| `{caption}` `{subcaption}` | The titles | Any chart |
| `{chartType}` | The kind of chart, in English | Any chart |
| `{xAxisName}` `{yAxisName}` | The names of the axes | Charts with axes |
| `{label}` | The name of the point | Any point |
| `{seriesName}` | The name of its series | Charts with several series |
| `{formattedValue}` | The value as the chart writes it | Any point |
| `{value}` | The number from your data | Any point |
| `{percentValue}` | The share of the whole | Pie and doughnut charts |
| `{plotIndex}` `{totalPlots}` | "2" of "7" points | Any point |
| `{seriesIndex}` `{totalSeries}` | "1" of "2" series | Charts with several series |
| `{xValue}` `{yValue}` | The two values of a point | Scatter and bubble charts |
| `{zValue}` `{bubbleName}` | The size and the name of a bubble | Bubble charts |
| `{xAxisLabel}` `{yAxisLabel}` | The column and the row of a cell | Heat maps |
| `{legendText}` | The words of a legend entry | `legendItem` |

On charts with two value axes, use `{value}` and write the unit yourself. There, `{formattedValue}` always uses the units of the first axis.

## Set them for every chart

Sentences under the name `default` apply to all charts on the page. Under `default`, these names sort the sentences by the kind of data:

| Name | For |
| --- | --- |
| `singleSeries` | Charts with one series and axes |
| `multiSeries` | Charts with several series |
| `nonCartesian` | Pie and doughnut charts, and gauges |
| `scatter`, `bubble`, `funnel`, `heatmap` | These four types |
| `base` | Whatever the others don't set |
| `column2d`, `pie2d` or another type | One chart type |

```js
FusionCharts.Accessibility.setAlternateTexts({
  default: {
    pie2d: { chart: "Pie chart. {caption}.", plot: "{label}: {percentValue}." },
  },
});
```

Set the defaults before you create the first chart. If several sentences fit, the chart uses the first one it finds in this order:

1. the `id` of the chart
2. its type
3. its kind of data, such as `singleSeries`
4. `base`

## Speak another language

A screen reader picks its voice by the language of the page. A German voice that reads English sentences is hard to understand, so translate the sentences. These German ones cover most charts:

```js title="german-sentences.js"
const german = {
  chart: "Diagramm. {caption}.",
  plot: "{label}: {formattedValue}. {plotIndex} von {totalPlots}.",
  legendItem: "{legendText} zeigen oder verbergen",
  exportMenu: "Diagramm speichern",
  exportMenuItems: [],
};

FusionCharts.Accessibility.setAlternateTexts({
  default: {
    base: german,
    singleSeries: german,
    multiSeries: { ...german, plot: "{seriesName}, {label}: {formattedValue}. {plotIndex} von {totalPlots}." },
    nonCartesian: german,
  },
});
```

With an empty `exportMenuItems`, the screen reader speaks the words in the menu. [Localization](/docs/customization/localization#translate-the-chart-s-own-words) shows how to translate those.

Set `lang` on the page, as in `<html lang="de">`. If a chart is in another language than the page, set `lang` on the element around it.

Two sentences about [detail charts](/docs/interactivity/drill-down) have no setting. Replace them each time the chart is drawn:

```js
const texts = [
  [" This is a clickable plot", " Öffnet ein Detail."],
  ["Back Button. Click this button to go back to the previous chart.", "Zurück"],
];

const events = {
  renderComplete() {
    for (const part of document.querySelectorAll("#chart [aria-label]")) {
      let name = part.getAttribute("aria-label");
      for (const [from, to] of texts) name = name.replace(from, to);
      part.setAttribute("aria-label", name);
    }
  },
};
```

## Why the arrow keys may not reach the chart

A screen reader uses the arrow keys in two ways:

- **To read the page.** NVDA starts in browse mode, where the arrows read the page line by line. They don't get to the chart.
- **To control the page.** NVDA and Space together switch to focus mode. The arrows then move from point to point, as the [Keyboard](/docs/accessibility/keyboard) page describes.

VoiceOver on a Mac has a similar switch, called Quick Nav. Turn it off to use the arrows in the chart. Your page can't change these modes, so don't write instructions that count on one of them.

Each screen reader also adds words of its own. [Test your charts](/docs/accessibility/test-your-charts#listen-to-it) has the first steps with NVDA and VoiceOver.

## Chart types with sentences

These types have a sentence for every point:

| Group | Types |
| --- | --- |
| [Columns and bars](/docs/charts/column-and-bar) | One series, [several series](/docs/charts/multi-series) and [stacked](/docs/charts/stacked), in 2D and 3D. [Waterfall](/docs/charts/waterfall) too |
| [Lines and areas](/docs/charts/line-and-area) | Lines with one or several series, areas, stacked areas. [Spline](/docs/charts/spline-and-step) and step lines, but not spline areas |
| [Combinations](/docs/charts/combination) | Columns with lines, in 2D and 3D, also with two value axes |
| [Pie and doughnut](/docs/charts/pie-and-doughnut) | In 2D and 3D |
| [Funnel and pyramid](/docs/charts/funnel-and-pyramid) | Both. In a funnel, the first part is in the sentence of the chart |
| [Scatter and bubble](/docs/charts/scatter-and-bubble) | Both |
| [Logarithmic](/docs/charts/logarithmic) and [inverse](/docs/charts/inverse-axis) | Columns, lines and inverse areas |
| [Sparklines](/docs/charts/sparklines) | All three. Write your own sentence, as they have no axis names |
| Other charts | [Heat map](/docs/charts/heat-map), [radar](/docs/charts/radar) and [Kagi](/docs/charts/kagi) |
| Gauges | [Angular](/docs/gauges/angular), [linear](/docs/gauges/linear), [LED](/docs/gauges/led), [bulb](/docs/gauges/bulb) and [bullet](/docs/gauges/bullet) |

The extension is in beta. Listen to your own charts before you rely on it, above all to 3D and combined types.

## Charts without sentences

For all other types the extension adds nothing. These include:

- [maps](/docs/fusionmaps/overview)
- [FusionStock](/docs/fusionstock/overview)
- real-time charts
- rarer types, such as treemaps

Give such a chart one name, and put its numbers in [a table](/docs/accessibility/text-and-tables). In this code, `role="img"` turns the chart into a single picture with a name. `aria-hidden` stops the screen reader from speaking the words inside the chart as well:

```html
<div role="img" aria-label="Line chart. In Tromsø the sun does not set between late May and late July.">
  <div id="chart" aria-hidden="true"></div>
</div>
```

Don't use this wrapper on charts that the extension covers, because it hides their points.

## Common problems

| What you hear | What to do |
| --- | --- |
| "undefined" | [Fill in](#fill-in-the-names) `caption` and `subcaption` |
| Braces and a name | Compare the spelling with [the table](#placeholders), and check that this chart type has the placeholder |
| The old sentence | The texts were set after the chart was drawn. Call `chart.render()` |
| "8.85K" instead of 8,849 | Set `formatNumberScale: 0` |
| The wrong file format in the export menu | You changed `exportFormats`. Set `exportMenuItems: []` as in the [German example](#speak-another-language) |
| A legend entry that doesn't say whether it is on | Say it in your text about the chart, or show the numbers in a table |

## Related

```tiles
- [Keyboard](/docs/accessibility/keyboard) The keys between the sentences.
- [Text and tables](/docs/accessibility/text-and-tables) What helps when a chart can't speak.
- [Localization](/docs/customization/localization) Numbers, dates and menus in other languages.
- [Test your charts](/docs/accessibility/test-your-charts) First steps with VoiceOver and NVDA.
```
