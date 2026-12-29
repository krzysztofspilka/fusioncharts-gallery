---
title: Create your own theme
line: Your colors and fonts in every chart
search: Create a chart theme in your brand colors
description: Write your brand's colors, fonts and spacing once, on top of a finished theme, and use them in every chart you draw.
---

Write your brand's colors and fonts once, and use them in every chart. When the brand changes, you change one file.

Make a theme of your own when several charts share settings that Nova doesn't have. For a single chart, set them in `chart` instead.

You need a page where a chart with the theme `nova-light` works. [Use a theme](/docs/themes/overview) shows how to load it. Your theme goes on top of Nova and holds only what differs.

## Register a theme

`FusionCharts.register("theme", …)` adds a theme of your own. Write only the settings that differ from Nova, and use both names together: `theme: "nova-light,house"`.

```js example title="The Great Lakes" height=420
{
  type: "msbar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The Great Lakes",
      subCaption: "How deep are they?",
      numberSuffix: " m",
    },
    categories: [
      { category: [{ label: "Superior" }, { label: "Michigan" }, { label: "Ontario" }, { label: "Huron" }, { label: "Erie" }] },
    ],
    dataset: [
      { seriesName: "Deepest point", data: [{ value: 406 }, { value: 282 }, { value: 244 }, { value: 229 }, { value: 64 }] },
      { seriesName: "Average", data: [{ value: 147 }, { value: 85 }, { value: 86 }, { value: 59 }, { value: 19 }] },
    ],
  },
  actions: {
    "Use the house theme": (chart) => {
      FusionCharts.register("theme", {
        name: "house",
        theme: {
          base: {
            chart: {
              paletteColors: "#0E9594,#F2A541,#7D5BA6,#E4572E,#4C9F70",
              baseFont: "Georgia, serif",
              captionAlignment: "left",
              captionFontSize: 24,
              legendPosition: "top-left",
            },
          },
          msbar2d: { chart: { plotSpacePercent: 40 } },
        },
      });
      const nova = chart.getChartAttribute("theme").split(",")[0];
      chart.setChartAttribute("theme", `${nova},house`);
    },
    "Back to Nova": (chart) => chart.setChartAttribute("theme", chart.getChartAttribute("theme").split(",")[0]),
  },
}
```

Press "Use the house theme" to see its six settings on the chart. The grid and the tooltip still come from Nova.

A theme can hold any setting that a chart takes, under the same name. Leave out what belongs to one chart, such as its title.

## Choose what goes into the theme

1. Take one real chart, and change the settings in `chart` until it looks right.
2. Mark the settings that every chart should have, such as colors and fonts.
3. Move those settings into the theme, and delete them from the chart.
4. Draw three other chart types with the theme. If a setting looks wrong on one type, [change it for that type only](#style-one-kind-of-chart).

Keep the theme small. A short theme is quick to check, and all other settings still come from Nova.

## Load the theme on every page

Register the theme once, in the file where you load the library. Every chart on the page can then use it:

```js title="fusioncharts.js"
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(Charts);
FusionCharts.addDep(NovaLightTheme);

FusionCharts.register("theme", {
  name: "house",
  theme: {
    base: {
      chart: {
        paletteColors: "#0E9594,#F2A541,#7D5BA6,#E4572E,#4C9F70",
        baseFont: "Georgia, serif",
      },
    },
  },
});

FusionCharts.options.defaultTheme = "nova-light,house";

export default FusionCharts;
```

The last name wins, so write your theme last. Your charts now have the new colors without any setting of their own. If they look like plain Nova, check that the name in `register` and in `defaultTheme` is the same.

Without a bundler, write the `FusionCharts.register` call into its own file. Load that file after the library and after Nova:

```html
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
<script src="/js/house-theme.js"></script>
```

> [!WARNING]
> Don't use your theme alone. Without Nova, every setting that your theme leaves out gets the plain look of the library, with a gray frame and gradients.

## Style one kind of chart

`base` holds the settings for all charts. Next to `base`, add a part with the name of a chart type. Its settings win over `base`:

```js
theme: {
  base: {
    chart: { paletteColors: "#0E9594,#F2A541,#7D5BA6" },
    trendlines: [{ line: [{ color: "#E4572E", thickness: 2 }] }],
  },
  line: { chart: { lineThickness: 4, anchorAlpha: 100 } },
  pie2d: { chart: { showLegend: 0 } },
}
```

The name must be the exact chart type, so `line` has no effect on `msline`. Add a part for each type that you use.

A theme can have these parts:

| Part | Charts it changes |
| --- | --- |
| `base` | All charts |
| The name of a type, such as `column2d` | Only that type |
| `timeseries` | All time series of FusionStock |
| `geo` | All maps |
| `world` or the name of another map | Only that map |

The more exact part wins. For a world map, `world` wins over `geo`, and `geo` wins over `base`.

### Style trend lines and other parts

Some settings of a chart are in objects next to `chart`, such as `trendlines`. Write them next to `chart` in the theme too, in the same shape as in your data. For a Gantt chart, `processes` styles the list on the left:

```js
gantt: { processes: { headerFontSize: 16, headerFontColor: "#7D5BA6" } }
```

## Use the theme in light and dark

Use only settings that work on light and dark pages, such as fonts and strong colors. Load both Nova themes, and let `colorScheme` choose the one under your theme:

```js
chart: { theme: "nova,house", colorScheme: "dark" }
```

[Switch between light and dark](/docs/themes/overview#switch-between-light-and-dark) shows how to follow the setting of the reader's device.

## Color by value in every chart

A theme can hold a function that looks at each value and returns settings for it. This function makes months below freezing blue and the others orange:

```js example title="A year in Qiqihar, China" height=400
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "A year in Qiqihar, China",
      subCaption: "Average temperature",
      numberSuffix: " °C",
      showValues: 1,
      yAxisMinValue: -30,
      yAxisMaxValue: 30,
      paletteColors: "#8A6EFF,#1FBD87,#F0507A,#C99A1E,#12C0DE",
    },
    data: [
      { label: "Jan", value: -17.9 },
      { label: "Mar", value: -3.2 },
      { label: "May", value: 15.6 },
      { label: "Jul", value: 23.8 },
      { label: "Sep", value: 15.3 },
      { label: "Nov", value: -6 },
    ],
  },
  actions: {
    "Color by temperature": (chart) => {
      FusionCharts.register("theme", {
        name: "freezing",
        theme: {
          base: {
            data: (index, entry, count) => ({ color: entry.value < 0 ? "#3E92F0" : "#F0722A" }),
          },
        },
      });
      const nova = chart.getChartAttribute("theme").split(",")[0];
      chart.setChartAttribute("theme", `${nova},freezing`);
    },
    "Back to Nova": (chart) => chart.setChartAttribute("theme", chart.getChartAttribute("theme").split(",")[0]),
  },
}
```

Press "Color by temperature". The data has no colors in it. The function in the theme sets one for each month, and it does the same on every chart with this theme.

The function runs once for each entry and gets these values:

| Value | What it is |
| --- | --- |
| `index` | The place in the list, starting at `0` |
| `entry` | The object from your data, with its label and value |
| `count` | How many entries there are |

Return an object with settings for that entry, such as its `color`. This works for charts with one series. For charts with several series, put the function in `dataset: { data: … }`.

## Stop charts from changing a setting

A setting in `chart` normally wins over a theme. To make the theme win, add a space and `!important` to the value:

```js
base: { chart: { exportEnabled: "0 !important" } }
```

Use `!important` only for rules that every chart must follow. The setting in `chart` then has no effect, and the chart gives no message about it.

## Design a theme in the Theme Editor

Use the [Theme Editor](/tools/theme-editor) to choose colors and fonts on real charts. It gives you the code of the theme.

## Common problems

| What you see | What to do |
| --- | --- |
| The theme has no effect | Register it before the chart is drawn, and check that the name is the same in both places |
| Gray frames and gradients | Your theme is used alone. Write `"nova-light,house"` |
| Nova wins over your theme | Put your theme last |
| The theme works on `line`, but not on `msline` | Add a part for each type, or use `base` |
| A setting in `chart` has no effect | The theme may have `!important` on it |
| Your colors are hard to see in dark mode | Choose colors that work on both, or register a second theme for dark pages |

## Related

```tiles
- [Use a theme](/docs/themes/overview) The ten themes you can start from.
- [Theme Editor](/tools/theme-editor) Design a theme on real charts.
- [Fonts](/docs/customization/fonts) Load a web font before the chart is drawn.
```
