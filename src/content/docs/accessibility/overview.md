---
title: Make a chart accessible
line: Charts that work for everyone
search: Make a chart accessible, step by step
description: Make charts work with a keyboard and a screen reader, and keep them readable for people who don't see every color.
---

An accessible chart gives everyone the same facts, including people who can't see it or don't use a mouse. FusionCharts comes with an accessibility extension, which is one more file to load. The extension adds keyboard control and the sentences that a screen reader speaks. You add the text and choose the colors.

Use this page to set up a chart, and to check it before you publish it. The extension is in beta and covers the [most common chart types](/docs/accessibility/screen-readers#chart-types-with-sentences). Maps and FusionStock aren't among them. Give those [a name and a table](/docs/accessibility/screen-readers#charts-without-sentences) instead.

## Set it up

You need a page that loads FusionCharts with script tags. If your project has a bundler, see [the setup for a bundler](#in-a-project-with-a-bundler).

1. **Load the extension** after the main file.
2. **Turn it on** with `accessibility: 1` in the `chart` object. Each chart needs this setting.
3. **Set the names.** The sentences use the `caption` and the names of the axes. A pie or a gauge uses `subcaption` too.
4. **Say what the chart shows** in a sentence next to it.
5. **Turn the animation off** for readers who asked their system for less motion.

This is the whole page:

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <title>The highest mountain of each continent</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.accessibility.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <main>
      <h1>The highest mountain of each continent</h1>
      <p>Asia has the highest one. It stands almost 1,900 meters above the next, in South America.</p>
      <div id="chart" style="height: 420px"></div>
    </main>

    <script>
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

      new FusionCharts({
        type: "bar2d",
        renderAt: "chart",
        width: "100%",
        height: "100%",
        dataFormat: "json",
        dataSource: {
          chart: {
            theme: "nova-light",
            caption: "The highest mountain of each continent",
            xAxisName: "Continent",
            yAxisName: "Height in meters",
            formatNumberScale: 0,
            accessibility: 1,
            animation: calm ? 0 : 1,
          },
          data: [
            { label: "Asia", value: 8849 },
            { label: "South America", value: 6961 },
            { label: "North America", value: 6190 },
            { label: "Africa", value: 5895 },
            { label: "Europe", value: 5642 },
            { label: "Antarctica", value: 4892 },
            { label: "Oceania", value: 4884 },
          ],
        },
      }).render();
    </script>
  </body>
</html>
```

To check it, press Tab twice, and then the down arrow. The focus ring of the browser moves to South America. With a screen reader on, you hear "Height in meters for Continent South America is 6,961. Plot 2 of 7." If Tab goes past the chart, see [Common problems](#common-problems).

> [!WARNING]
> Without `accessibility: 1` the extension does nothing, and no message tells you.

### In a project with a bundler

The extension needs the full package, which is `fusioncharts` without `/core`. Call each module with FusionCharts, and don't pass the modules to `addDep`:

```js title="charts.js"
import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import Accessibility from "fusioncharts/fusioncharts.accessibility";
import NovaLightTheme from "fusioncharts/themes/fusioncharts.theme.nova-light";

Charts(FusionCharts);
Accessibility(FusionCharts);
NovaLightTheme(FusionCharts);

export default FusionCharts;
```

Import FusionCharts from this file wherever you draw a chart. With a framework, pass the same object to the component, as the guide of your [framework](/docs/frameworks) shows for the core package. The full package is larger than the core package, so load this file only on pages that have charts.

## What you get, and what you add

| Reader | A chart by itself | With the accessibility extension | Your part |
| --- | --- | --- | --- |
| Uses a keyboard | Tab goes past the chart | Keys reach every part of the chart | A [focus style](/docs/accessibility/keyboard#show-where-the-focus-is) that fits your page |
| Uses a screen reader | Hears single words and numbers, or nothing | Hears a sentence for the chart and for each point | Clear titles, and [your own sentences](/docs/accessibility/screen-readers#write-your-own-sentences) where they help |
| Doesn't see every color | Sees the Nova colors, which stand out from the background | The same | [A second sign](/docs/accessibility/color-and-contrast#never-rely-on-color-alone) beside color, such as a pattern |
| Enlarges the page | Sees sharp text at any size, because nearly all charts are drawn with vectors | The same | A chart that [fits a narrow page](/docs/accessibility/motion-and-zoom#zoom-in-to-400-percent) |
| Feels sick from movement | Sees the animation | The same | [One line of code](/docs/accessibility/motion-and-zoom#respect-the-wish-for-less-motion) |

The extension doesn't make a page meet WCAG or Section 508 by itself. [WCAG and your report](/docs/accessibility/standards) says which rules apply to a chart, and who takes care of each.

## Show the facts without color

The extension doesn't change how a chart looks, so readers who don't see every color need a second sign. This chart has patterns, and it writes the values out. Turn the patterns off, and picture the chart in gray:

```js example title="Nepal's wild tigers" height=380 try="Patterns = usePattern: 0|1" try="Values = showValues: 0|1"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Nepal's wild tigers against the goal of 250",
      usePattern: 1,
      showValues: 1,
      paletteColors: "#8A6EFF,#D9480F",
    },
    categories: [
      { category: [{ label: "2009" }, { label: "2013" }, { label: "2018" }, { label: "2022" }, { label: "2026" }] },
    ],
    dataset: [
      { seriesName: "Goal", patternType: "line", data: [{ value: 250 }, { value: 250 }, { value: 250 }, { value: 250 }, { value: 250 }] },
      { seriesName: "Counted", patternType: "square", data: [{ value: 121 }, { value: 198 }, { value: 235 }, { value: 355 }, { value: 429 }] },
    ],
  },
}
```

`usePattern: 1` gives each series the pattern from its `patternType`. `showValues: 1` writes the numbers on the columns, so nobody has to measure a column against the axis. [Color and contrast](/docs/accessibility/color-and-contrast) has the second signs for other chart types.

## The checklist

Go through the list for each chart before you publish it. Points 1 and 2 help the most people, and they work for every chart type.

1. **A sentence says what the chart shows,** and a table has its numbers. [Text and tables](/docs/accessibility/text-and-tables) builds both from the data of the chart.
2. **No fact is in a tooltip only.** People who use a screen reader or read on paper don't see tooltips. See [Keep facts out of tooltips](/docs/accessibility/text-and-tables#keep-facts-out-of-tooltips).
3. **Color is never the only sign.** Series also differ by a pattern or a name. [Color and contrast](/docs/accessibility/color-and-contrast) has the limits to check against.
4. **Keys do what the mouse does.** Tab follows the order of your page, and the focus is visible. [Keyboard](/docs/accessibility/keyboard) has every key.
5. **The spoken sentences are complete.** None contains "undefined", and they are in the language of the page. See [Screen readers](/docs/accessibility/screen-readers).
6. **Readers can stop movement.** Live charts have a pause button. See [Motion and zoom](/docs/accessibility/motion-and-zoom).
7. **The page works at 400 percent zoom.** Nobody has to scroll sideways to read a value.
8. **A person has tried the chart,** and an automatic test checks it. [Test your charts](/docs/accessibility/test-your-charts) has a routine and a test to copy.

## Common problems

| What you see | What to do |
| --- | --- |
| Tab goes past the chart | Load the extension, and set `accessibility: 1` in the chart itself |
| It works with script tags and not in your project | Your project uses `fusioncharts/core`. Change to [the full package](#in-a-project-with-a-bundler) |
| Tab reaches the chart before the links above it | Add the function [`keepPageOrder`](/docs/accessibility/keyboard#keep-the-order-of-your-page) |
| The screen reader says "undefined" | Set `caption` and `subcaption` |
| The chart is one block without points | The extension doesn't cover [this type](/docs/accessibility/screen-readers#charts-without-sentences). Give it a name and a table |

## Related

```tiles
- [Keyboard](/docs/accessibility/keyboard) Every key, and the order of the stops.
- [Screen readers](/docs/accessibility/screen-readers) What they say, and how to change it.
- [Text and tables](/docs/accessibility/text-and-tables) A sentence and a table for every chart.
- [Test your charts](/docs/accessibility/test-your-charts) Find problems before your readers do.
```
