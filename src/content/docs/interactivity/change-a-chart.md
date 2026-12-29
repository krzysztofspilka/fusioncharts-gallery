---
title: Change a chart in code
line: Change a chart that is already on the page
search: Change a chart after it is on the page
description: Change a chart that is already on the page, from its data and type to its size, without drawing a new one.
---

This page shows how to change a chart that is on the page. Use it for controls of your own, such as buttons that switch between columns and bars. The chart redraws in place, and what you don't change stays as it was.

For new numbers from a server, go to [Update the data](/docs/data/update).

Try the buttons. They work on one chart, and you can press them in any order.

```js example title="Tallest buildings, three ways to look" height=380
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The five tallest buildings in the world",
      numberSuffix: " m",
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A",
    },
    data: [
      { label: "Burj Khalifa", value: 828 },
      { label: "Merdeka 118", value: 679 },
      { label: "Shanghai Tower", value: 632 },
      { label: "Makkah Clock Tower", value: 601 },
      { label: "Ping An Finance Center", value: 599 },
    ],
  },
  actions: {
    "Bars": (chart) => chart.chartType("bar2d"),
    "Columns": (chart) => chart.chartType("column2d"),
    "New title": (chart) => chart.setChartAttribute("caption", "How tall the tallest buildings are"),
    "Top three": (chart) => {
      const source = chart.getJSONData();
      chart.setJSONData({ ...source, data: source.data.slice(0, 3) });
    },
  },
}
```

- **Bars** and **Columns** change the type, and the data stays.
- **New title** changes one setting.
- **Top three** reads the data and puts a shorter list back.

In a framework you rarely need these methods. Change the props, and the component updates the chart. [Get the chart](/docs/interactivity/methods#get-the-chart) only for what props can't do.

## Pick the right method

You need the chart object for all of these. [Methods](/docs/interactivity/methods#get-the-chart) shows how to get it in plain JavaScript and in each framework.

| To change | Call |
| --- | --- |
| The title, a color or any other setting | [`setChartAttribute`](#change-a-setting) |
| The type | [`chartType`](#change-the-type) |
| The width or the height | [`resizeTo`](#change-the-size) |
| The numbers | [`setChartData`](#swap-the-data) |

If you change several of these at once, put everything into one `dataSource` and pass it to `setChartData`. The chart then draws once.

## Change a setting

`setChartAttribute` changes any setting in the `chart` part of your `dataSource`. It takes one name and value, or an object with several. The chart redraws once.

```js
chart.setChartAttribute("caption", "Buildings over 600 meters");

chart.setChartAttribute({ showValues: 0, numberSuffix: " meters" });
```

| Call | What happens |
| --- | --- |
| `setChartAttribute("caption", null)` | Removes your setting. The value of the theme comes back |
| `setChartAttribute("caption", "")` | Sets an empty text, so the caption disappears |
| `getChartAttribute("caption")` | Returns the setting |
| `getChartAttribute()` | Returns all settings |

To make a switch, read the setting and set the opposite:

```js
function toggleValues() {
  const shown = Number(chart.getChartAttribute("showValues"));
  chart.setChartAttribute("showValues", shown ? 0 : 1);
}
```

`setChartAttribute` also turns the chart's animation off, so later changes appear at once. Set `animation: 1` in your settings to keep them moving.

### Switch to dark colors

The theme is a setting like any other. Load both themes, and change the name when your page changes:

```js
const dark = window.matchMedia("(prefers-color-scheme: dark)");
const useTheme = () => chart.setChartAttribute("theme", dark.matches ? "nova-dark" : "nova-light");

dark.addEventListener("change", useTheme);
useTheme();
```

Colors you set yourself, such as `paletteColors`, stay when the theme changes. [Themes](/docs/themes/overview#switch-between-light-and-dark) has more on switching.

## Change the type

`chartType("bar2d")` keeps the data and draws it as another chart. Without an argument, `chartType()` returns the current type.

You can switch between types that read the same [data format](/docs/data/format):

| Data | Types you can switch between |
| --- | --- |
| One series, in `data` | `column2d` `bar2d` `line` `area2d` `spline` `pie2d` `doughnut2d` `pareto2d` `funnel` `pyramid` |
| Several series, in `dataset` | `mscolumn2d` `msbar2d` `msline` `msarea` `msspline` `stackedcolumn2d` `stackedbar2d` `stackedarea2d` |

The chart below has two series, and each button draws them another way.

```js example title="Reading and writing in India" height=400
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "India's literacy rate at each census",
      numberSuffix: "%",
      paletteColors: "#8A6EFF,#F0722A",
    },
    categories: [
      { category: [{ label: "1981" }, { label: "1991" }, { label: "2001" }, { label: "2011" }] },
    ],
    dataset: [
      { seriesName: "Women", data: [{ value: 29.8 }, { value: 39.3 }, { value: 53.7 }, { value: 64.6 }] },
      { seriesName: "Men", data: [{ value: 56.4 }, { value: 64.1 }, { value: 75.3 }, { value: 80.9 }] },
    ],
  },
  actions: {
    "Lines": (chart) => chart.chartType("msline"),
    "Columns": (chart) => chart.chartType("mscolumn2d"),
    "Bars": (chart) => chart.chartType("msbar2d"),
    "Curves": (chart) => chart.chartType("msspline"),
    "Which one is it?": (chart) => console.log(chart.chartType()),
  },
}
```

Offer your readers only the types that make sense for the numbers. FusionCharts can also stack these two series, but the sum of two percentages means nothing here.

To move to a type with another format, send the new data in the same call:

```js
chart.chartType("msline", { dataSource: dataWithSeries });
```

The new type has to be loaded, or the chart says "Chart type not supported." [Packages and modules](/docs/advanced/modules) shows which file each type is in.

## Change the size

A chart with `width: "100%"` follows its container by itself, so most pages don't need a method for the size. To set a size from your code, call `resizeTo` with a width and a height:

```js
chart.resizeTo(500, 250);
chart.resizeTo("50%");
```

When you change the size together with the data, the settings or the type, call `resizeTo` last. A change right after it can get lost.

A number is in pixels, and a text with a percent sign is a share of the container. Leave the height out to keep it. [Size](/docs/customization/size) has more on charts that fit their container.

## Swap the data

`setChartData` replaces the whole `dataSource`, the settings as well as the data. Read the current one, and pass it back with your new rows:

```js
const source = chart.getJSONData();

chart.setChartData({ ...source, data: rows }, "json");
```

> [!WARNING]
> If you pass only `{ data: rows }`, the title and the theme are gone too.

Older code uses `setJSONData(dataSource)`, which does the same. [Update the data](/docs/data/update) shows how to load new rows from a server.

## Say that you're loading

`showChartMessage` puts a text over the chart while your request runs. New data removes the message, and so does `hideChartMessage()`.

```js
async function load(year) {
  chart.showChartMessage("Loading", true);
  try {
    const response = await fetch(`/api/buildings?year=${year}`);
    const rows = await response.json();
    chart.setChartData({ ...chart.getJSONData(), data: rows }, "json");
  } catch {
    chart.showChartMessage("The numbers didn't arrive. Try again in a minute.", true);
  }
}
```

With `true` as the second argument, the chart stays visible behind the message. Without it, the message takes the place of the chart.

## Show the numbers in a table too

A table next to a chart gives exact values, and it works for people who can't see the chart. Build the table from the chart's own data, so that the two always match:

```js
function fillTable(chart, table) {
  const { data } = chart.getJSONData();
  const rows = data.map(({ label, value }) => {
    const row = document.createElement("tr");
    row.insertCell().textContent = label;
    row.insertCell().textContent = Number(value).toLocaleString("en-US");
    return row;
  });
  table.tBodies[0].replaceChildren(...rows);
}

const table = document.getElementById("buildings");
chart.addEventListener("renderComplete", () => fillTable(chart, table));
```

- `renderComplete` fires after the first drawing and after every change, so the table follows the chart.
- To write the values with the chart's own units, use `chart.formatNumber(value)`. It may shorten them, for example to 4.99K.
- In a chart with several series, the numbers are in `dataset`, one list for each series.

For text that goes into a spreadsheet, call `chart.getDataAsCSV()`. [Export the data](/docs/export/chart-data) covers that.

## Know when a change is done

A method returns before the new drawing is finished. The `renderComplete` event fires when it is, after each kind of change.

```js
chart.addEventListener("renderComplete", () => console.log("Now a", chart.chartType()));
```

> [!WARNING]
> Don't change the chart inside this function without a condition. Each change draws the chart and fires the event again, so it would never stop.

## Common problems

| What you see | What to do |
| --- | --- |
| "No data to display" after a change of type | The new type reads another format. Pass the matching data in the same call |
| "Chart type not supported" | The file with this type isn't loaded, or the name has a typing error |
| A setting has no effect | The type doesn't have it, or its name is misspelled. FusionCharts ignores names it doesn't know |
| The change is lost after an update | `setChartData` replaces all settings. Put lasting changes in the `dataSource` you pass |
| Changes jump instead of moving | Set `animation` to `1`, because `setChartAttribute` turns it off |

## Related

```tiles
- [Update the data](/docs/data/update) New data from a server, on a timer or on demand.
- [Live data](/docs/interactivity/live-data) Add one point at a time instead of all of them.
- [Animation](/docs/customization/animation) How a chart moves from old values to new ones.
- [Methods](/docs/interactivity/methods) Get hold of the chart in each framework.
```
