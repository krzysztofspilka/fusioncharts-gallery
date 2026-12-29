---
title: Troubleshooting
line: Find what you see, and fix the cause
search: Chart not showing? Find and fix the cause
description: Start from what you see on the page, such as an empty box or wrong numbers, and find the cause and the fix.
---

Use this page when a FusionCharts chart doesn't show up or doesn't look right. The sections go by what you see on the screen. In each one the most common cause comes first.

## Start with three checks

1. **Open the browser's console.** Press F12, or right-click the page and choose Inspect. A red line names the problem, and often the file too.
2. **Read the words in the chart's place.** A chart that can't draw says why, such as "No data to display". Look the words up in the table below.
3. **Draw a chart that must work.** Put the chart from the [quick start](/docs/getting-started/quick-start) on the same page. If it draws, your setup works, and the cause is in your data or settings.

| What you see | Go to |
| --- | --- |
| Nothing at all | [The chart's place is empty](#the-chart-s-place-is-empty) |
| A thin line | [The chart is only a thin line](#the-chart-is-only-a-thin-line) |
| "Chart type not supported." | [Chart type not supported](#chart-type-not-supported) |
| "Loading chart" that stays | [Loading chart never ends](#loading-chart-that-never-ends) |
| "No data to display." | [No data to display](#no-data-to-display) |
| "Invalid data." or "Error in loading data." | [Invalid data](#invalid-data-or-error-in-loading-data) |
| Wrong or missing values | [Numbers are wrong or missing](#numbers-are-wrong-or-missing) |
| Old values after a change | [The chart doesn't change with my data](#the-chart-doesn-t-change-with-my-data) |
| The plain look, or a trial mark | [The theme](#the-chart-doesn-t-look-like-its-theme) or [the license](#the-trial-mark-is-still-there) |

## The chart's place is empty

A chart that fails to draw leaves a message. If there is no message, FusionCharts never drew the chart, or the chart had no element to draw in.

**Nothing calls `render()`.** `new FusionCharts()` only prepares a chart. Call `render()` to draw it:

```js
new FusionCharts({ type: "column2d", renderAt: "chart", dataSource }).render();
```

**The element isn't there.** The console says "Unable to find the container DOM element". The script ran before the element existed, or `renderAt` names another `id`. Move the script below the element, or wait for the page:

```js
document.addEventListener("DOMContentLoaded", () => chart.render());
```

In a framework, use the [component](/docs/getting-started/quick-start), which draws at the right moment by itself.

**The library didn't load.** The console says "FusionCharts is not defined". The path in the script tag is wrong, or something blocks the file. The Network tab of the browser shows which.

**Another chart took its place.** Two charts with the same `renderAt` draw into one element, and you see only the last one. Give each chart its own element.

## The chart is only a thin line

The chart's `height` is `100%`, and the element around it has no height of its own. Give the element a height, or set the chart's `height` in pixels.

```html
<div id="chart" style="height: 400px"></div>
```

## "Chart type not supported"

FusionCharts doesn't know the word in `type`, or the file with that chart type isn't loaded.

- **A typing error.** The name is one word without spaces, such as `column2d` or `msline`. Capital letters don't matter. The [settings reference](/docs/api/settings) lists every name.
- **The type isn't loaded.** With a bundler you add each part of FusionCharts yourself. A gauge needs `fusioncharts/widgets`, and a heat map needs `fusioncharts/powercharts`.

```js
import Widgets from "fusioncharts/widgets";

FusionCharts.addDep(Widgets);
```

[Which part has my chart](/docs/getting-started/quick-start#which-part-has-my-chart) lists every part.

## "Loading chart" that never ends

Your code imports the full `fusioncharts` package, and the part with your chart isn't registered with it. The chart waits for a file that doesn't come. This happens when two ways to import are mixed.

Import the core and the parts in the same way:

```js
import FusionCharts from "fusioncharts/core";
import Column2D from "fusioncharts/viz/column2d";

FusionCharts.addDep(Column2D);
```

[Installation](/docs/getting-started/quick-start#in-a-project-that-uses-require) also shows the older way, with `require`.

## "No data to display"

The chart found nothing it could draw. It gives the same message when there is data in the shape of another chart type.

- **The list is empty.** Your request hasn't finished yet, or a filter leaves nothing.
- **The shape belongs to another chart type.** `column2d` reads `data`. Charts with several series, such as `mscolumn2d`, read `categories` and `dataset`.
- **You passed the list itself.** `dataSource` is an object that holds the list: `{ chart: {}, data: rows }`.
- **A chart with `jsonurl` got no answer.** There is no connection, or the browser blocks the request because the address is on another domain. The console shows the reason. [Load from a URL](/docs/data/from-a-url) shows what the other server has to allow.
- **The fields have other names.** The chart reads `label` and `value`, not `month` and `sales`. [From rows to a chart](/docs/data/from-rows) turns one into the other.

[Data format](/docs/data/format) shows the shape for each chart type. To change the words of the message, see [Messages](/docs/customization/messages).

## "Invalid data" or "Error in loading data"

**"Invalid data"** means that the chart got a text that isn't JSON. Paste the text into a JSON checker, or pass an object instead. If the text comes from an address, look at what the server sent. It may be a sign-in page.

**"Error in loading data"** means that the server answered a `jsonurl` chart with an error, such as 404 or 500. Open the address in a new tab to see the answer.

## Numbers are wrong or missing

Send each value as a number, such as `1234`. FusionCharts reads a text from the left and stops at the first sign that isn't part of a number. It gives no message.

| You send | The chart draws |
| --- | --- |
| `1234` or `"1234"` | 1234 |
| `"1,234"` | 1 |
| `"900 km"` | 900 |
| `"$900"` | Nothing |
| `"n/a"` | Nothing |

| Cause | What to do |
| --- | --- |
| A value has a comma or a unit in it | Send the bare number, and let the chart [write the comma and the unit](/docs/customization/numbers) |
| A value is a word, such as `"n/a"` | The chart leaves an empty place. [Missing values](/docs/data/missing-values) shows your choices |
| The chart says 1.23K | FusionCharts shortens large numbers. Set `formatNumberScale` to `0` to see them in full |
| A label is missing | The label is a number, such as `2026`. Pass it as text, with `String()` |
| The last values are gone | In a chart with several series, each value needs an entry in `categories`. Add the missing ones |

## The chart doesn't change with my data

A chart reads its data once and doesn't watch your object. If you change the object, hand it over again:

```js
dataSource.data.push({ label: "June", value: 30 });
chart.setJSONData(dataSource);
```

In a framework, the component updates the chart when it gets a new object. Make a new object instead of changing the old one. [Update the data](/docs/data/update) covers each way.

## The chart doesn't look like its theme

The theme's file isn't loaded. Naming the theme in `chart.theme` isn't enough, and the chart gives no message.

```js
import NovaLightTheme from "fusioncharts/themes/es/fusioncharts.theme.nova-light";

FusionCharts.addDep(NovaLightTheme);
```

- **With script tags**, add the theme's file after `fusioncharts.js`.
- **Check the name.** `theme` has to match the file: `nova-light`, not `novaLight`.

## The trial mark is still there

Your license call runs after the first chart is drawn, or the key has a typing error. A wrong key gives no message. Put this call in the file that loads FusionCharts:

```js
FusionCharts.options.license({ key: "YOUR_LICENSE_KEY", creditLabel: false });
```

The [license page](/docs/getting-started/license#when-the-mark-is-still-there) has the rarer causes.

## "document is not defined"

A server is running code that needs a browser. Load the chart only in the browser, as [server rendering](/docs/advanced/server-rendering) shows.

## A setting does nothing

- **The setting is in the wrong place.** Settings go into `dataSource.chart`, next to `caption`. Only options such as `type` and `width` go outside `dataSource`.
- **This chart type doesn't have the setting.** The [settings reference](/docs/api/settings) lists what each type reads. FusionCharts ignores other names without a message.
- **A closer setting wins.** A `color` on an entry of the data beats the chart's `paletteColors`.
- **`"false"` is in quotes.** Most settings take `0` and `1`. The text `"false"` counts as on.

## The export button does nothing

`exportChart` needs `exportEnabled: 1` on the chart. In a project with a bundler, the Excel export also needs [a file of its own](/docs/export/in-the-browser#add-excel-export).

## A chart fails after readers leave a page and come back

The old chart still exists, or your code holds a chart that you removed. The console shows one of two messages:

| The console says | What happened |
| --- | --- |
| "A FusionCharts object with the specified id … already exists" | You made a second chart with the same `id`, and the first one still exists |
| "Cannot read properties of undefined (reading 'dataSource')" | You changed a chart after its `dispose()` |

Call `dispose()` when the page goes away, and make a new chart when it returns. The framework components do both for you.

## Report chart errors from your code

A chart raises an event when something goes wrong. Listen on `FusionCharts` itself to hear from every chart on the page. In a live app, send the message to the service that collects your errors, in place of `console.warn`:

```js
const problems = ["dataInvalid", "dataLoadError", "noDataToDisplay", "chartTypeInvalid"];

for (const name of problems) {
  FusionCharts.addEventListener(name, (event) => {
    console.warn(`Chart ${event.sender.id}: ${event.eventType}`);
  });
}
```

Give each chart an `id`, so that the message names it.

To see everything a chart does, turn on the debugger. It writes a line for each event, over a hundred for one chart, so turn it on only while you search:

```js
FusionCharts.debugger.outputFormat("text");
FusionCharts.debugger.outputTo((line) => console.log(line));
FusionCharts.debugger.enable(true);
```

Look for the last line before the problem. [Events](/docs/interactivity/events) explains the names.

## If nothing here helps

1. Press **StackBlitz** on an example in these docs that looks like your chart. It opens a project that runs.
2. Change that project step by step until it shows the problem.
3. Send its address to [our support team](/enterprise/support). [Get help](/docs/help/support) says what else to put in the message.

## Related

```tiles
- [Installation](/docs/getting-started/quick-start) Packs, themes and where they go.
- [Data format](/docs/data/format) The shape each chart type reads.
- [Questions and answers](/docs/help/faq) Shorter answers about everything else.
- [Support](/docs/help/support) Ways to reach a person.
```
