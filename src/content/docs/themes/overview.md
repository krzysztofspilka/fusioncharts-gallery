---
title: Use a theme
line: One look for all your charts
search: Ten chart themes, and how to use one
description: Load one of the ten themes that come with FusionCharts, switch between light and dark, and set one theme for all charts.
---

Give all your charts the same look with one of the ten themes that come with FusionCharts. A theme holds settings that many charts share, such as colors and fonts.

Use a theme on every chart. Without one, a chart has a gray frame and gradients. To add your brand colors to a finished theme, see [Create your own theme](/docs/themes/create-your-own).

You need a chart on your page first. The [quick start](/docs/getting-started/quick-start) makes one with the theme `nova-light`.

## See what a theme changes

Load the file of a theme once, then write its name into `theme`, inside `chart`:

```js example title="Britain's electricity" height=420 try="Theme = dataSource.chart.theme: nova-light|nova-dark|fusion|candy"
{
  type: "stackedcolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "How Britain makes its electricity",
      numberSuffix: " TWh",
    },
    categories: [
      { category: [{ label: "2010" }, { label: "2015" }, { label: "2020" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Coal", data: [{ value: 107.6 }, { value: 75.9 }, { value: 5.7 }, { value: 0 }] },
      { seriesName: "Gas", data: [{ value: 175.7 }, { value: 99.9 }, { value: 111.9 }, { value: 93.2 }] },
      { seriesName: "Nuclear", data: [{ value: 62.1 }, { value: 70.3 }, { value: 50.2 }, { value: 35.9 }] },
      { seriesName: "Renewables", data: [{ value: 26.2 }, { value: 83.4 }, { value: 133.6 }, { value: 153 }] },
    ],
  },
}
```

Press the names to compare four themes. The data stays the same, and these things change:

- The colors of the data and the background
- The fonts and their sizes
- The spacing and the grid lines
- The legend and the tooltip

A theme keeps your data and your words, so you can change the theme at any time. It can change how a chart shows the numbers:

| What can differ | What to set in `chart` |
| --- | --- |
| `umber` starts the value axis near your lowest value, not at zero | `setAdaptiveYMin: 0` starts it at zero |
| A pie shows percentages in some themes and values in others | `showPercentValues: 1` for percentages, `0` for values |
| Some themes write the values on the chart | `showValues: 1` or `0` |

## Load the file of a theme

With a bundler, import the theme and add it after your charts. [Installation](/docs/getting-started/quick-start) has the code for each framework.

```js
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);
```

With script tags, load the theme after the library:

```html
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
```

> [!WARNING]
> A theme that isn't loaded gives no error. The chart appears with a gray frame and gradients instead. The same happens when the name is misspelled. Write theme names in small letters.

## Choose a theme

Load only the themes that you use:

| Theme | How it looks |
| --- | --- |
| `nova-light` | White, with strong colors. Made for new pages |
| `nova-dark` | The same style for dark pages |
| `fusion` | White, with softer colors. Loads a font from Google |
| `candy` | Dark blue-gray, with bright colors. Loads a font from Google |
| `umber` | A cream background, with the title on the left. Loads a font from Google |
| `gammel` | White, with pastel colors and round legend icons |
| `ocean` | Shades of blue and green |
| `carbon` | Shades of gray, good for print |
| `zune` and `fint` | White, with plain, bright colors |

The charts on this site use the two Nova themes. If your pages must not call other servers, choose a theme that loads no font.

### Choose for your page

| Your page | Good choice |
| --- | --- |
| A new page or app | `nova-light` |
| A page with a dark mode | Both Nova themes |
| An older app that must keep its look | The theme it has now |
| A report for a black and white printer | `carbon` |
| A page with strict brand rules | `nova-light` with [your own theme](/docs/themes/create-your-own) on top |

## Set one theme for every chart

Set `defaultTheme` once, before you make the first chart:

```js
FusionCharts.options.defaultTheme = "nova-light";
```

Every chart that you make after this line has the theme. A chart with its own `theme` keeps that one. Gauges and maps use the same theme names, and so does [FusionStock](/docs/fusionstock/styles).

## Change the theme of a chart on the page

Load the file of the new theme first. Then set its name with `setChartAttribute`, and the chart draws itself again:

```js
chart.setChartAttribute("theme", "candy");
```

## Switch between light and dark

Load both Nova themes and set `theme: "nova"`. `colorScheme` then chooses the light or the dark one. This code follows the setting of the reader's device:

```js
const dark = window.matchMedia("(prefers-color-scheme: dark)");
const scheme = () => (dark.matches ? "dark" : "light");

const chart = new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  dataSource: { chart: { theme: "nova", colorScheme: scheme() }, data },
}).render();

dark.addEventListener("change", () => chart.setChartAttribute("colorScheme", scheme()));
```

Change your device to dark mode, and the chart turns dark too. It keeps its data and your other settings. If it stays light, the file of `nova-dark` isn't loaded.

If your site has its own switch, call `chart.setChartAttribute("colorScheme", "dark")` from there.

Colors that you set yourself don't change with `colorScheme`. Leave the background and the text to the theme, and choose column colors that work on both.

## Know which setting wins

The same setting can be in several places. FusionCharts uses the first one it finds in this order:

1. The entry or the series in your data
2. The settings in `chart`
3. The part of the theme for this chart type
4. The part of the theme for all charts

A setting in `chart` changes one chart and leaves the theme as it is:

```js
chart: { theme: "nova-light", captionFontSize: 26 }
```

This title has 26 pixels. All other settings still come from `nova-light`.

## Combine two themes

Write both names with a comma between them: `theme: "nova-light,house"`. If both have the same setting, the last theme wins. Use this to add your brand to a finished theme.

## Common problems

| What you see | What to do |
| --- | --- |
| A gray frame and another font | The theme isn't loaded. Load its file, and spell the name in small letters |
| One chart looks different | It has a `theme` or a setting of its own in `chart` |
| Text you can't read after a switch to dark | You set a text color yourself. Leave it to the theme |
| The chart stays light with `colorScheme: "dark"` | Load the file of `nova-dark` too |
| The font of `fusion` or `candy` is missing | Your page blocks fonts from Google. Use a Nova theme |

## Related

```tiles
- [Create your own theme](/docs/themes/create-your-own) Your colors and fonts for every chart.
- [Theme Editor](/tools/theme-editor) Try colors on real charts and take the theme with you.
- [Colors](/docs/customization/colors) Change the colors of one chart.
```
