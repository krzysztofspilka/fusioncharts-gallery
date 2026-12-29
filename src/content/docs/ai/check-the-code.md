---
title: Check the code an assistant wrote
line: Find and fix the typical mistakes
search: Fix the chart code an AI assistant wrote
description: Find the typical mistakes in FusionCharts code from an AI assistant, by what you see on the screen, and correct each one.
---

This page shows how to check FusionCharts code from an AI assistant before you use it. Follow the five steps below for every chart. If something looks wrong, find it in the table after them.

The check is necessary because most mistakes cause no error. FusionCharts ignores settings and events that it doesn't know. A chart with an invented setting still draws, and the browser's console stays empty.

You need the running chart in a browser, and the data it must show. For problems in code that you wrote yourself, see [Troubleshooting](/docs/help/troubleshooting).

## Check a chart in five steps

1. **Draw the chart with the browser's console open.** Press F12 to open the console. A red line shows an invented method or a missing element.
2. **Read the text in the chart.** "No data to display." and "Chart type not supported." are in the table below.
3. **Compare three values with your data.** Include the first and the largest value. You find numbers that were read wrong, and sample data that the assistant left in.
4. **Check each setting.** Look at what it changes on the screen. If it changes nothing, look it up in [all settings](/docs/api/settings), or [use a script](#check-all-setting-names-with-a-script).
5. **Check the imports.** Compare each package with [Install the package](/docs/getting-started/quick-start#2-install-fusioncharts).

The chart is ready when it passes all five steps.

| What you see | Cause |
| --- | --- |
| The chart draws, but a setting has no effect | [The setting doesn't exist](#settings-that-don-t-exist) |
| "… is not a function" in the console | [The method doesn't exist](#methods-and-events-that-don-t-exist) |
| A click does nothing | [The event doesn't exist](#methods-and-events-that-don-t-exist) |
| "Chart type not supported." | [The chart type doesn't exist](#chart-types-that-don-t-exist), or [a module is missing](#missing-modules) |
| "Loading chart" stays on the screen | [A module is missing](#missing-modules) |
| "No data to display." | [The data has the wrong shape](#data-in-the-wrong-shape) |
| Axes from 0 to 1 without columns | [The data has the wrong names](#data-in-the-wrong-shape) |
| One column is far too small | [A number is written as text](#numbers-and-labels-of-the-wrong-type) |
| A gray frame, and columns with a gradient | [The theme is missing](#a-missing-theme) |

## Settings that don't exist

This is the most common mistake. The assistant uses a name from another chart library, or invents one.

This chart has three settings that don't exist. It still draws, but the title and the values are missing. Click the button to replace them with the real names.

```js example title="Three settings that don't exist" height=360
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      title: "The highest peaks of three continents",
      barColor: "#F0722A",
      showDataLabels: true,
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
    ],
  },
  actions: {
    "Use the real names": (chart) =>
      chart.setChartAttribute({
        caption: "The highest peaks of three continents",
        paletteColors: "#F0722A",
        showValues: 1,
      }),
  },
}
```

Assistants often confuse these names:

| Not a FusionCharts setting | Use this setting |
| --- | --- |
| `title`, `subtitle` | `caption`, `subCaption` |
| `xAxisTitle`, `yAxisTitle` | `xAxisName`, `yAxisName` |
| `yAxisMin`, `yAxisMax` | `yAxisMinValue`, `yAxisMaxValue` |
| `colors`, `barColor` | `paletteColors` |
| `backgroundColor` | `bgColor` |
| `fontFamily` | `baseFont` |
| `showDataLabels` | `showValues` |
| `tooltip` | `plotToolText` |

If the name is right and the setting still has no effect, check two things:

- **The place.** The caption and the theme belong in `dataSource.chart`. Next to `type`, or directly in `dataSource`, they have no effect.
- **The chart type.** Some settings work only on some charts. Look at [the settings of your chart type](/docs/api/settings).

### Check all setting names with a script

This script compares the settings of your chart with the list on this site. You need Node.js.

1. Save the code below as `check-settings.mjs`, and replace `<this site>` with the address of this site.
2. Save the options of your chart as JSON in `chart.json`. The file contains `type` and `dataSource`.
3. Run `node check-settings.mjs chart.json` in a terminal. The script prints the names that aren't in the list for your chart type.

```js title="check-settings.mjs"
import { readFile } from "node:fs/promises";

const SITE = "<this site>";

// A file that holds { "type": "column2d", "dataSource": { … } }
const { type, dataSource } = JSON.parse(await readFile(process.argv[2], "utf8"));

const page = await fetch(`${SITE}/docs/api/settings/${type.toLowerCase()}.md`);
if (!page.ok) throw new Error(`There is no chart type "${type}"`);

const text = await page.text();
const known = new Set([...text.matchAll(/^- `(\w+)`/gm)].map(([, name]) => name.toLowerCase()));
const unknown = Object.keys(dataSource.chart).filter((name) => !known.has(name.toLowerCase()));

console.log(unknown.length ? `Not in the list for ${type}: ${unknown.join(", ")}` : "Every name is in the list.");
```

For the chart with the three wrong names, the script prints:

```text
Not in the list for column2d: title, barColor, showDataLabels
```

When the list has all your names, it prints "Every name is in the list."

The list doesn't have every setting. For example, `accessibility` and `plotHoverBrightness` work, and the script still prints them. So look each printed name up in these docs before you remove it.

An assistant can run this script too. Tell it to check each printed name before it changes the code. The [MCP server](/docs/ai/mcp-server) has a tool for the same check, `check_chart`.

## Chart types that don't exist

If a chart type doesn't exist, the chart shows "Chart type not supported."

| Not a chart type | Use this type |
| --- | --- |
| `bar`, `column` | `bar2d`, `column2d` |
| `pie`, `donut2d` | `pie2d`, `doughnut2d` |
| `multiseriesline` | `msline` |
| A name that ends in `.swf` | The same name without the ending, such as `column2d`. The ending is from the Flash versions |

Upper and lower case make no difference, so `Column2D` works. For all types, see [all settings](/docs/api/settings).

## Missing modules

FusionCharts has a core and several modules. A module is a file with a group of chart types, and the installation page calls it a part. Assistants often load only the core and the module with the common charts. A gauge or a sankey needs another module.

What you see depends on how you load FusionCharts:

| You load | The chart shows |
| --- | --- |
| `fusioncharts/core` from npm | "Chart type not supported." |
| `fusioncharts` from npm | "Loading chart", without an end |
| Script tags | "Loading chart", if the file of the module isn't next to `fusioncharts.js` |

Import the missing module and register it. This example adds the module for gauges:

```js
import FusionCharts from "fusioncharts/core";
import Charts from "fusioncharts/charts";
import Widgets from "fusioncharts/widgets";

FusionCharts.addDep(Charts);
FusionCharts.addDep(Widgets);
```

To find the module for your chart, see [Which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart).

## Outdated packages and mixed imports

Assistants sometimes mix old and current imports in one file. Check the code for these:

| In the code | Problem and solution |
| --- | --- |
| `angular2-fusioncharts` or `angular4-fusioncharts` | Old package names. Use `angular-fusioncharts` |
| `fusioncharts/core` with `fusioncharts/fusioncharts.charts` | Mixed imports. Every chart shows "Chart type not supported." |
| `fusioncharts` with `fusioncharts/charts` | Mixed imports. The chart stays at "Loading chart" |
| An address with an old version number, such as `/3.12.0/` | An old release. Use [the address with `latest`](/docs/getting-started/quick-start#from-the-cdn), or the version you chose |

With `fusioncharts/core`, import the modules as `fusioncharts/charts` or `fusioncharts/widgets`. The form `fusioncharts/fusioncharts.charts` is for projects that [use require](/docs/getting-started/quick-start#in-a-project-that-uses-require).

> [!WARNING]
> Look up a package on npm before you install it. An assistant can invent a package name, and a stranger may have published a package under this name. The [installation page](/docs/getting-started/quick-start#2-install-fusioncharts) lists the FusionCharts package for each framework.

## Data in the wrong shape

A chart with one series and a chart with several series read their data from different places. If the data is in the wrong place, the chart doesn't find it.

| In the code | What you see |
| --- | --- |
| `data` inside `chart` | "No data to display." |
| `categories` and `dataset` for a chart with one series | "No data to display." |
| `data` without `dataset` for a chart with several series | "No data to display." |
| `labels` and `datasets`, as in other chart libraries | "No data to display." |
| `{ name: "Asia", y: 8849 }` instead of `label` and `value` | Axes from 0 to 1 without columns |
| `data: [8849, 6961]` in a `dataset`, without `value` | Axes from 0 to 1 without columns |
| `categories: ["Asia", "Africa"]` | A white box without a message |
| More values than labels | The last values are missing |

A chart with one series uses `data`:

```js
data: [{ label: "Asia", value: 8849 }]
```

A chart with several series uses `categories` and `dataset`. Both are lists:

```js
categories: [{ category: [{ label: "2024" }, { label: "2025" }] }],
dataset: [{ seriesName: "Solar", data: [{ value: 12 }, { value: 17 }] }],
```

For other chart types, see [Data format](/docs/data/format). Give this page to your assistant when it uses the wrong shape.

## Numbers and labels of the wrong type

This mistake is hard to notice, because the chart looks finished. Click `8,849` and look at the first column.

```js example title="One number written as text" height=360 try="Asia's value = dataSource.data.0.value: 8849|8,849"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest peaks of four continents",
      numberSuffix: " m",
      formatNumberScale: 0,
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
    ],
  },
}
```

The value `"8,849"` becomes 8. FusionCharts reads a text from the left and stops at the first character that isn't part of a number, such as the comma.

| In the code | What the chart shows | Use instead |
| --- | --- | --- |
| `value: "8,849"` | 8 | `value: 8849` |
| `value: "$300"` | Nothing | `value: 300` |
| `label: 2024` | No labels | `label: "2024"` |
| `showValues: "false"` | The values stay | `showValues: 0` |

Write values as plain numbers. The chart [adds the comma and the unit](/docs/customization/numbers).

Also check that the numbers are yours. Assistants fill gaps with sample data and don't always say so. Search the code for lists of numbers, and compare them with your source.

## A missing theme

A theme needs its name in `chart.theme` and its file in your code. If the file is missing or the name is misspelled, FusionCharts shows no message and draws the chart in its old default style. Click `novaLight` to see this style.

```js example title="A theme with a typing error" height=380 try="Theme = dataSource.chart.theme: nova-light|novaLight"
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "World Heritage sites",
      subCaption: "By kind",
    },
    categories: [
      { category: [{ label: "Italy" }, { label: "China" }, { label: "France" }, { label: "Germany" }] },
    ],
    dataset: [
      { seriesName: "Cultural", data: [{ value: 56 }, { value: 42 }, { value: 47 }, { value: 52 }] },
      { seriesName: "Natural", data: [{ value: 6 }, { value: 15 }, { value: 7 }, { value: 3 }] },
    ],
  },
}
```

A gray frame and gradients in the columns are the signs. Check the name of the theme first, and then the import of its file.

Assistants also use old themes, such as `fint` and `zune`. These themes still work, but they look dated. Use `nova-light`, or `nova-dark` on a dark page. For all themes, see [Themes](/docs/themes/overview).

## Methods and events that don't exist

A method that doesn't exist stops the script. The console shows a message such as "chart.update is not a function".

| Not a method | Use this method |
| --- | --- |
| `update()`, `updateData()`, `setData()` | `setJSONData()`, with the whole data source |
| `setOption()`, `setOptions()` | `setChartAttribute()` |
| `resize()` | `resizeTo()` |
| `destroy()` | `dispose()` |
| `refresh()`, `redraw()` | `render()` |

An event that doesn't exist causes no message. `onClick` and `click` never fire. For a click on a column, slice or point, use `dataPlotClick`.

A placeholder that the chart doesn't know appears as text in the tooltip, for example `$total`. For the placeholders of each chart, see [Tooltips](/docs/customization/tooltips).

## Prevent these mistakes

Add these rules to your project instructions, such as `AGENTS.md`. Your assistant then reads them before every task.

```md title="AGENTS.md"
## FusionCharts

- Look up every setting on <this site>/docs/api/settings/<type>.md.
  The library ignores unknown names without a message.
- Look up the shape of the data on <this site>/docs/data/format.md.
- Import from fusioncharts/core, fusioncharts/charts and their neighbors only.
- Values are numbers, without commas or units. Labels are text.
- Use the theme "nova-light". Don't use old ones such as fint.
- Never fill in sample data. If a value is missing, ask.
- Draw the chart and read the console before you say it is done.
```

## Related

```tiles
- [Troubleshooting](/docs/help/troubleshooting) From what you see to the cause, for any chart.
- [Data format](/docs/data/format) The right shape for every chart.
- [All settings](/docs/api/settings) Every setting of every chart type.
- [Test your charts](/docs/advanced/testing) Let your tests find these mistakes.
```
