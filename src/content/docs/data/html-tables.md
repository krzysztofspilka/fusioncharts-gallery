---
title: HTML tables
line: Draw a table that is already on your page
search: Turn an HTML table into a JavaScript chart
description: Read the numbers from a table that is already on your page and draw them as a chart, with or without jQuery.
---

This page shows how to draw a chart from an HTML table that is already on your page. Use it for a report or a price list, when you can't or don't want to change the code that writes the table. The chart reads the cells, so the two always show the same numbers.

If your code makes the table from data it holds, don't read the table. Give the [same data](/docs/data/format) to the chart. In a React or Vue app, this is nearly always the right way.

| Your page | Use |
| --- | --- |
| Any page, with or without a framework | [Your own function](#read-the-table-with-a-few-lines-of-code) |
| A page that uses jQuery already | [The jQuery plugin](#with-the-jquery-plugin) |
| A table with cells that span several rows or columns | [The jQuery plugin](#with-the-jquery-plugin) |

Here is a table to try it on:

| Lake | Deepest point (m) | Average depth (m) |
| --- | --- | --- |
| Superior | 406 | 147 |
| Michigan | 282 | 85 |
| Ontario | 244 | 86 |
| Huron | 229 | 59 |
| Erie | 64 | 19 |

The chart starts with one column of the table, typed in by hand. Press "Read the table", and the chart takes both columns from the table itself.

```js example title="How deep the Great Lakes are" height=400 try="Chart = type: msbar2d|mscolumn2d"
{
  type: "msbar2d",
  dataSource: {
    chart: { theme: "nova-light", caption: "How deep the Great Lakes are", numberSuffix: " m" },
    categories: [
      { category: [{ label: "Superior" }, { label: "Michigan" }, { label: "Ontario" }, { label: "Huron" }, { label: "Erie" }] },
    ],
    dataset: [
      { seriesName: "Deepest point (m)", data: [{ value: 406 }, { value: 282 }, { value: 244 }, { value: 229 }, { value: 64 }] },
    ],
  },
  actions: {
    "Read the table"(chart) {
      const table = document.querySelector("table");
      const [head, ...rows] = [...table.rows].map((row) => [...row.cells].map((cell) => cell.textContent.trim()));
      chart.setChartData({
        chart: chart.getJSONData().chart,
        categories: [{ category: rows.map(([label]) => ({ label })) }],
        dataset: head.slice(1).map((seriesName, i) => ({
          seriesName,
          data: rows.map((cells) => ({ value: parseFloat(cells[i + 1]) })),
        })),
      }, "json");
    },
  },
}
```

A table has the shape of a [multi-series chart](/docs/charts/multi-series). The first column holds the names, so it becomes `categories`. Every other column is one series, and its heading becomes the `seriesName`.

## Read the table with a few lines of code

This function works for any table with one heading row and names in the first column. It takes out everything that isn't part of the number, such as `$` or a comma. Where a cell holds no number, it leaves a gap.

```js title="table-to-chart.js"
export function tableToChart(table, chart) {
  const [head, ...rows] = [...table.rows].map((row) => [...row.cells].map((cell) => cell.textContent.trim()));

  const read = (text) => {
    const number = parseFloat(text.replace(/,/g, "").replace(/^[^\d.-]+/, ""));
    return Number.isNaN(number) ? {} : { value: number };
  };

  return {
    chart,
    categories: [{ category: rows.map(([label]) => ({ label })) }],
    dataset: head.slice(1).map((seriesName, i) => ({
      seriesName,
      data: rows.map((cells) => read(cells[i + 1])),
    })),
  };
}
```

To use the function on your page:

1. **Give the table an `id`**, so your code can find it.
2. **Add an empty element** where the chart should go.
3. **Load the script after the table**, or with `type="module"`, which waits for the page to be ready.
4. **Pass the table to the function**, along with the settings of the chart.
5. **Draw the chart** with the `dataSource` it returns.

This is the whole page, without a build step:

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>The Great Lakes</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <div id="chart"></div>
    <table id="lakes">
      <thead>
        <tr><th>Lake</th><th>Deepest point (m)</th><th>Average depth (m)</th></tr>
      </thead>
      <tbody>
        <tr><th>Superior</th><td>406</td><td>147</td></tr>
        <tr><th>Michigan</th><td>282</td><td>85</td></tr>
        <tr><th>Ontario</th><td>244</td><td>86</td></tr>
      </tbody>
    </table>
    <script type="module">
      import { tableToChart } from "./table-to-chart.js";

      const table = document.getElementById("lakes");
      const settings = { theme: "nova-light", caption: "How deep the Great Lakes are", numberSuffix: " m" };

      new FusionCharts({
        type: "msbar2d",
        renderAt: "chart",
        width: "100%",
        height: 400,
        dataFormat: "json",
        dataSource: tableToChart(table, settings),
      }).render();
    </script>
  </body>
</html>
```

Open the page through a local web server, because browsers don't load modules from a file on your disk. You should see the table and a chart with the same numbers.

### A table with one column of numbers

A pie or a plain column chart takes one number for each name. Read the first column for the label, and the column you want for the value:

```js
const rows = [...table.tBodies[0].rows];

const dataSource = {
  chart: { theme: "nova-light", caption: "The deepest point of each lake", numberSuffix: " m" },
  data: rows.map((row) => ({ label: row.cells[0].textContent, value: parseFloat(row.cells[1].textContent) })),
};
```

`table.tBodies[0]` holds the rows inside `<tbody>`. The heading row and a row of totals in `<tfoot>` stay out of the chart.

### Numbers with a decimal comma

If your table writes numbers such as `1.234,5`, change `read` to match. Take out the dots, then turn the comma into a dot:

```js
const number = parseFloat(text.replace(/\./g, "").replace(",", "."));
```

### Follow the table when it changes

The chart reads the table once. If a script changes the cells later, read the table again and pass the result to `setChartData`. A `MutationObserver` tells you when the cells change:

```js
const observer = new MutationObserver(() => {
  chart.setChartData(tableToChart(table, settings), "json");
});
observer.observe(table, { childList: true, characterData: true, subtree: true });
```

Change a cell of this table to see the chart read it again:

```source html-table
```

## With the jQuery plugin

The [jQuery plugin](/docs/frameworks/jquery) can read a table by itself. Call `convertToFusionCharts` on the table.

```js
$("#lakes").convertToFusionCharts(
  { type: "msbar2d", width: "100%", height: 400, renderAt: "chart", dataFormat: "htmltable" },
  { chartAttributes: { theme: "nova-light", caption: "How deep the Great Lakes are" } },
);
```

- **The first object** holds the usual options of a chart. Set `dataFormat` to `"htmltable"` and leave out `dataSource`, because the table takes its place. Without `renderAt`, the chart goes right above the table.
- **The second object** says how to read the table. These are the most used options:

| Option | What it does |
| --- | --- |
| `chartAttributes` | The chart's settings |
| `major: "column"` | Makes a series of each row, not of each column |
| `ignoreRows: [7]` | Skips rows, such as a row of totals. The heading row is number 1, and `-1` is the last row |
| `ignoreCols: [3]` | Skips columns. The first column is number 1, and `-1` is the last one |
| `labelSource`, `legendSource` | Which row or column holds the names, if the plugin picks the wrong one |
| `useLabels: false`, `useLegend: false` | Says that the table has no names, so that nothing is taken for one |
| `showLabels: false`, `showLegend: false` | Leaves the names out of the chart |
| `hideTable: true` | Hides the table once the chart is there |
| `convertBlankTo` | The number for an empty cell. It is `0` unless you change it |

The plugin also reads cells that span several rows or columns, which your own function doesn't.

> [!WARNING]
> The plugin stops reading at a comma, so `1,064` in a cell becomes 1. Write such numbers without the comma, or use the function above.

## Keep the table for your readers

The table gives exact values, and it works for people who use a screen reader. `hideTable` hides the table from them too. If you need the room, put the table into a `<details>` element instead. It stays closed until a reader opens it, and your code can still read it.

```html
<details>
  <summary>Show the numbers</summary>
  <table id="lakes">…</table>
</details>
```

[Text and tables](/docs/accessibility/text-and-tables) has more on tables next to charts.

## Common problems

| What you see | What to do |
| --- | --- |
| One series or one label too many | A row or column of totals was read as data. Skip it, or move it into `<tfoot>` and read `<tbody>` only |
| Old numbers | The chart read the table before it changed. [Read it again](#follow-the-table-when-it-changes) |
| An empty chart | The script ran before the table was on the page. Put it at the end of the body, or add `type="module"` to it |
| 1 where the table says 1,064 | A comma stopped the reading. Take it out first, as `read` does |
| A zero where a cell is empty | The plugin fills empty cells with `0`. Your own function leaves a [gap](/docs/data/missing-values) |

## Related

```tiles
- [jQuery](/docs/frameworks/jquery) Set up the plugin and its other methods.
- [Data format](/docs/data/format) What the chart gets from the table.
- [Text and tables](/docs/accessibility/text-and-tables) Why a table next to a chart helps.
- [Your first grid](/docs/fusiongrid/overview) A table that readers can sort and filter.
```
