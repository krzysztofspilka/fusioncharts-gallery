---
title: Your first grid
line: A sortable table from your own rows
search: Your first data grid, sortable at once
description: Draw a table from your own rows with FusionGrid, and let readers sort it. Runs in any page, with or without a framework.
---

FusionGrid is a JavaScript data grid. It draws a table from your rows, and readers can sort the table and look for rows in it. On a phone the same rows show as cards. FusionGrid is a package of its own and works without FusionCharts, so you can use it alone or beside your charts.

This page shows how to draw a first grid from your own data. It is for plain JavaScript, with or without a bundler. With a framework, use the [ready-made component](/docs/fusiongrid/frameworks).

This is a grid of ten rows. Click a header to sort by it, and click it again to reverse the order:

```js example grid title="The tallest buildings" height=460
{
  schema: [
    { name: "Building" },
    { name: "City" },
    { name: "Height (m)", type: "number" },
    { name: "Opened", type: "number" },
  ],
  data: [
    ["Burj Khalifa", "Dubai", 828, 2010],
    ["Merdeka 118", "Kuala Lumpur", 679, 2023],
    ["Shanghai Tower", "Shanghai", 632, 2015],
    ["Makkah Clock Tower", "Mecca", 601, 2012],
    ["Ping An Finance Center", "Shenzhen", 599, 2017],
    ["Lotte World Tower", "Seoul", 555, 2017],
    ["One World Trade Center", "New York City", 541, 2014],
    ["Guangzhou CTF", "Guangzhou", 530, 2016],
    ["Tianjin CTF", "Tianjin", 530, 2019],
    ["CITIC Tower", "Beijing", 528, 2018],
  ],
  columns: [
    { field: "Building", width: "34%" },
    { field: "City", width: "26%" },
    { field: "Height (m)", width: "20%" },
    { field: "Opened", width: "20%" },
  ],
  defaultColumnOptions: { sortable: true },
  layout: { density: "default" },
  actions: {
    "Compact rows": (grid) => grid.setLayout({ density: "compact" }),
    "Roomy rows": (grid) => grid.setLayout({ density: "comfortable" }),
  },
}
```

`schema` and `data` are the table. Everything after them is an option:

- `columns` picks the columns, and gives each one its share of the width.
- `defaultColumnOptions` applies to all columns. Here it lets readers sort by any of them.
- `layout` sets the space around the rows. The two buttons change it.

## When to use a grid

Use a grid when readers look for a row, or compare several numbers about the same thing. For other jobs, pick something else:

| Your reader wants to | A better pick |
| --- | --- |
| See which one is the largest at a glance | A [column or bar chart](/docs/charts/column-and-bar) |
| See how something changed over time | A [line chart](/docs/charts/line-and-area) |
| Read five rows that never change | A plain HTML table |
| See a small trend beside each name | A table with [sparklines](/docs/charts/sparklines), or a grid with [bars in its cells](/docs/fusiongrid/columns#draw-bars-in-the-cells) |

## Add a grid to your page

You need a project with a bundler such as Vite. Without one, use [the whole page in one file](#the-whole-page-in-one-file).

### 1. Install FusionGrid

```bash tab="npm"
npm install fusiongrid
```

```bash tab="pnpm"
pnpm add fusiongrid
```

```bash tab="yarn"
yarn add fusiongrid
```

```html tab="CDN"
<link rel="stylesheet" href="https://cdn.fusioncharts.com/fusiongrid/latest/fusiongrid.css" />
<script src="https://cdn.fusioncharts.com/fusiongrid/latest/fusiongrid.js"></script>
```

FusionGrid has two files, and the grid needs both. The script draws the table, and the stylesheet adds its lines and spacing.

### 2. Give it a place

Give the box a height. The grid fills the box, and scrolls when the rows need more room.

```html title="index.html"
<div id="grid" style="height: 460px"></div>
<script type="module" src="./main.js"></script>
```

For a grid as tall as its rows, leave the height out and set `layout: { autoHeight: true }`. Do this for short tables only, because the grid then draws every row at once.

### 3. Draw it

The code has four steps:

1. **Describe the columns.** `schema` names them, in the order your rows hold them.
2. **Make a table.** `createDataTable` reads the rows with the schema, and checks the type of each value.
3. **Make the grid** in the box, with the table and the options.
4. **Draw it** with `render()`.

```js title="main.js"
import FusionGrid from "fusiongrid";
import "fusiongrid/dist/fusiongrid.css";

const schema = [
  { name: "Building" },
  { name: "Height (m)", type: "number" },
];

const data = [
  ["Burj Khalifa", 828],
  ["Merdeka 118", 679],
  ["Shanghai Tower", 632],
];

const table = new FusionGrid.DataStore().createDataTable(data, schema);

const grid = new FusionGrid(document.getElementById("grid"), table, {
  columns: [
    { field: "Building", width: "60%" },
    { field: "Height (m)", width: "40%" },
  ],
  defaultColumnOptions: { sortable: true },
});

grid.render();
```

The page now shows a table with three rows, and a click on a header sorts it. If the box is empty, see [Common problems](#common-problems).

Keep the `grid` in a variable. Your page needs it later to call the grid's [methods](/docs/fusiongrid/events-and-methods#methods).

### The whole page in one file

This page draws the same grid from the CDN, without a bundler. Save it as an `.html` file and open it in your browser.

```html title="grid.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>The tallest buildings</title>
    <link rel="stylesheet" href="https://cdn.fusioncharts.com/fusiongrid/latest/fusiongrid.css" />
    <script src="https://cdn.fusioncharts.com/fusiongrid/latest/fusiongrid.js"></script>
  </head>
  <body>
    <div id="grid" style="height: 460px"></div>
    <script>
      const schema = [{ name: "Building" }, { name: "Height (m)", type: "number" }];
      const data = [
        ["Burj Khalifa", 828],
        ["Merdeka 118", 679],
        ["Shanghai Tower", 632],
      ];
      const table = new FusionGrid.DataStore().createDataTable(data, schema);
      const grid = new FusionGrid(document.getElementById("grid"), table, {
        defaultColumnOptions: { sortable: true },
      });
      grid.render();
    </script>
  </body>
</html>
```

## Describe your data

`schema` names the columns in the order your rows hold them. If you move a column in the schema, move it in every row too. A column holds text unless you give it another `type`.

| Type | Holds | Shows |
| --- | --- | --- |
| `string` | Text | The text, on the left |
| `number` | Numbers | The number, on the right |
| `datetime` | Dates | The date, such as 5/29/1953 |

The type also decides how the column sorts, and which conditions its filter offers. Give every column of numbers the type `number`. As text, 10 sorts before 9.

Give a date column the `format` your dates are written in, so that every browser reads them the same way.

```js
{ name: "Opened", type: "datetime", format: "%Y-%m-%d" }
```

Rows can be arrays, or objects with the column names as keys. In objects, the order of the keys doesn't matter.

```js
const data = [
  { Building: "Burj Khalifa", "Height (m)": 828 },
  { "Height (m)": 679, Building: "Merdeka 118" },
];
```

A missing value or `null` leaves an empty cell.

## Load the rows from your server

Fetch the rows first, and draw the grid when they arrive.

```js
const response = await fetch("/api/buildings");
const rows = await response.json();

const table = new FusionGrid.DataStore().createDataTable(rows, schema);
const grid = new FusionGrid(document.getElementById("grid"), table, options);
grid.render();
```

If your server sends objects with more fields than you need, name only the ones you want in the schema. To add or swap rows once the grid is on the page, see [Update rows](/docs/fusiongrid/update).

## Large tables

FusionGrid draws only the rows in view, and fills them with new values as the reader scrolls. A table of 20,000 rows opens in about a second.

This table has 718 rows, one for each month and observatory since 1997. Scroll it, or sort by the number of sunspots to find the highest ones.

```js example grid title="Sunspots month by month" height=440
{
  schema: [
    { name: "Month" },
    { name: "Counted by" },
    { name: "Sunspots", type: "number" },
  ],
  data: "sunspots.json",
  columns: [
    { field: "Month", width: "24%" },
    { field: "Counted by", width: "24%" },
    {
      field: "Sunspots",
      headerText: "Sunspots a day",
      width: "52%",
      type: "chart",
      chartConfig: { style: { positiveBarStyle: { fill: "#F0722A" } } },
    },
  ],
  defaultColumnOptions: { sortable: true },
  layout: { type: "row", density: "compact" },
}
```

`type: "chart"` draws the last column as bars, and `density: "compact"` fits more rows on the screen.

The header scrolls away with the rows. To keep it in view, add this rule to the CSS of your page:

```css
.fg-header-container {
  position: sticky;
  top: 0;
  z-index: 1;
}
```

To split a long table into pages, add `pagination`. [Pages](/docs/fusiongrid/options#pages) has the details.

```js
{
  pagination: { pageSize: { default: 50, options: [25, 50, 100] } },
}
```

## The parts of a grid

The other pages about FusionGrid use these names.

| Part | What it is | Set it in |
| --- | --- | --- |
| Header | The row of column titles. A click on one sorts the table | [`columns`](/docs/fusiongrid/columns) |
| Group title | One title over several columns | [`children`](/docs/fusiongrid/columns#group-columns-under-one-header) |
| Search box | A box under a header, for one column | [`searchable`](/docs/fusiongrid/sort-filter-search#search) |
| Filter icon | Opens a list of values, or a form for conditions | [`filter`](/docs/fusiongrid/sort-filter-search#filter) |
| Row and cell | One entry of your data, and one value of it | [`rowOptions`](/docs/fusiongrid/options#rows) and [`cellStyle`](/docs/fusiongrid/columns#color-cells-by-value) |
| Checkbox column | Lets readers pick rows | [`selection`](/docs/fusiongrid/select-rows) |
| Page bar | Buttons for the pages, under the table | [`pagination`](/docs/fusiongrid/options#pages) |
| Card | What a row turns into on a narrow screen | [`layout`](/docs/fusiongrid/options#layout) |

## Common problems

| What you see | What to do |
| --- | --- |
| An empty box | It has no height. Set one on the element, or use `autoHeight` |
| "Cannot read properties of undefined (reading 'events')" | The third argument is missing. Pass `{}` when you have no options |
| "No columns to show" | No `field` matches a name in the schema. Capitals and spaces count |
| A table without lines or colors | The stylesheet is missing. Import `fusiongrid/dist/fusiongrid.css` |
| Numbers that sort in an odd order | Give the column `type: "number"` in the schema |
| 1 where your data says "1,200" | A number written as text stops at the comma. Send plain numbers |
| Two tables in one box, or a page that stops answering | A second grid was drawn in the same box. Call `grid.dispose()` and then `box.replaceChildren()` before you draw again |

## Related

```tiles
- [React, Angular and Vue](/docs/fusiongrid/frameworks) The ready-made component for your framework.
- [Columns](/docs/fusiongrid/columns) Widths, formats, bars and colors.
- [Sort, filter and search](/docs/fusiongrid/sort-filter-search) Help readers find a row.
- [Options](/docs/fusiongrid/options) Every option in one place.
```
