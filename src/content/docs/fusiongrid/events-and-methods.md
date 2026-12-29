---
title: Events and methods
line: React to readers, and control a grid from code
search: Data grid events and methods, one by one
description: Every event a FusionGrid sends and what it passes, and every method you can call on a grid that is on the page.
---

Events and methods connect a FusionGrid with the rest of your page.

- **An event** tells your code that something happened, such as a click or a new page.
- **A method** is a call from your code that changes the grid, or reads something from it.

This page is a reference of all [events](#events) and all [methods](#methods), after a short guide to using them. If an [option](/docs/fusiongrid/options) does what you need, use the option and no code.

Click a row or a header in this grid. The events write what happened into the box below, and the buttons call methods.

```js example grid title="Largest telescopes" height=360
{
  schema: [{ name: "Telescope" }, { name: "Site" }, { name: "Mirror (m)", type: "number" }],
  data: [
    ["Gran Telescopio Canarias", "La Palma, Spain", 10.4],
    ["Keck I and II", "Maunakea, Hawaii", 10],
    ["Large Binocular Telescope", "Arizona, USA", 8.4],
    ["Subaru Telescope", "Maunakea, Hawaii", 8.2],
    ["Very Large Telescope", "Paranal, Chile", 8.2],
    ["Gemini North and South", "Hawaii and Chile", 8.1],
  ],
  columns: [
    { field: "Telescope", width: "42%" },
    { field: "Site", width: "34%" },
    { field: "Mirror (m)", width: "24%" },
  ],
  defaultColumnOptions: { sortable: true },
  layout: { density: "default" },
  events: {
    rowClicked(event, { rowIndex, rowData }) {
      console.log(`Row ${rowIndex}: ${rowData.Telescope}`);
    },
    cardClicked(event, { cardIndex }) {
      console.log(`Card ${cardIndex}`);
    },
    sortChanged(event, { columns }) {
      console.log(`Sorted by ${columns.name}: ${columns.sortState}`);
    },
  },
  actions: {
    "Widest first": (grid) => grid.sort({ columnIndex: 2, order: "desc" }),
    "Read the first row": (grid) => console.log(grid.getRowData(0).slice(0, 3).join(", ")),
  },
}
```

The functions under `events` get the details as their second argument. The braces pick out the details they use, such as `rowData`. "Widest first" sorts the table from code, and that doesn't send `sortChanged`.

## Listen to an event

`on` takes the name of an event and your function. Call it before `render()`, so that you don't miss the first events. `off` with the same function stops it.

```js
const onClick = (event, details) => console.log(details.rowData);

grid.on("rowClicked", onClick);
grid.render();

grid.off("rowClicked", onClick);
```

Several functions can listen to the same event.

You can also set your functions under `events` in the options. For `initialized` that is the only way, because the event comes while the grid is being made.

```js
{
  events: {
    initialized: () => console.log("Made"),
    rowClicked: (event, { rowData }) => console.log(rowData),
  },
}
```

## Call a method

Keep the grid that `new FusionGrid()` returns in a variable, and call its methods after `render()`.

```js
const grid = new FusionGrid(box, table, options);
grid.render();

document.getElementById("widest").addEventListener("click", () => {
  grid.sort({ columnIndex: 2, order: "desc" });
});
```

In React, Angular and Vue the component makes the grid, and [passes it to your code](/docs/fusiongrid/frameworks) when it is ready.

## Common jobs

### Show a chart for the row

This code changes a chart when the reader clicks a row. `chartFor` stands for your own function that turns a row into [the data of a chart](/docs/data/format).

```js
grid.on("rowClicked", (event, { rowData }) => {
  chart.setJSONData(chartFor(rowData));
});
```

`rowData` has all fields of the row, also those without a column. The numbers for the chart can stay in the data without showing in the table.

### Bring back the reader's view

This code saves the sorting and the page number in the browser, and sets them again on the next visit:

```js
const saved = JSON.parse(localStorage.getItem("telescopes") ?? "{}");
const save = (change) => {
  Object.assign(saved, change);
  localStorage.setItem("telescopes", JSON.stringify(saved));
};

grid.on("sortChanged", (event, { columns }) => save({ field: columns.name, order: columns.sortState }));
grid.on("pageChanged", (event, { newPageNumber }) => save({ page: newPageNumber }));
grid.render();

const place = columns.findIndex((column) => column.field === saved.field);
if (place >= 0) grid.sort({ columnIndex: place, order: saved.order });
if (saved.page) grid.jumpToPage(saved.page);
```

`columns` in the last lines is the list you gave the grid. Save the name of the field, not its place. `sortChanged` counts places in your schema, while `sort` counts them on the page.

### Switch between rows and cards

These two buttons let readers choose a table or cards:

```js
cardsButton.onclick = () => grid.setLayout({ type: "card", numCards: 3 });
rowsButton.onclick = () => grid.setLayout({ type: "row" });
```

## Events

Each table lists what your function gets as its second argument. You can write the names of events in any case, so `rowclicked` works too.

### Clicks and selection

| Event | When | Details |
| --- | --- | --- |
| `rowClicked` | A row is clicked | `rowIndex` and `rowData`, the row by field name |
| `cardClicked` | A card is clicked | `cardIndex` |
| `cardLongPressed` | A card is held down | `cardIndex` |
| `recordClicked` | A row or a card is clicked | `recordIndex` |
| `headerClicked` | A header is clicked | `cellIndex` and `columnType` |
| `rowHovered` | The mouse comes to a row | `rowIndex` and `rowData` |
| `rowSelected`, `rowDeselected` | A row is [picked or let go](/docs/fusiongrid/select-rows) | The row as a list of values |
| `allRowsSelected`, `allRowsDeselected` | All of them at once | The rows' places |

- `rowIndex` counts from the top of the current page, after sorting. To find out which record it is, use a field of `rowData`, such as its ID.
- On a phone the grid shows cards, and sends `cardClicked` instead of `rowClicked`. `cardIndex` counts through all pages.
- To open a page from a card, put a link into the card with a [`cardTemplate`](/docs/fusiongrid/options#layout).

### Sorting, searching and pages

| Event | When | Details |
| --- | --- | --- |
| `sortChanged` | A header sorts the table | `columns`, with `name`, `index` and `sortState` |
| `searchChanged` | A reader types in a search box | `columns`, with `name`, `index` and `searchText` |
| `pageChanged` | Another page opens | `previousPageNumber` and `newPageNumber` |
| `pageSizeChanged` | The rows on a page change | `previousPageSize` and `newPageSize` |
| `scroll` | The table scrolls | `direction`, `top` and `left` |

- `sortChanged` and `searchChanged` report what the reader did. `grid.sort()` and `grid.search()` don't send them.
- `index` is the column's place in your schema.
- After a reader's search, `grid.getRowCount()` returns how many rows are left. After `grid.search()`, count them with `grid.export({ format: "json", mode: "view" }).data.length`, which works for both.
- If your columns are in another order than in the schema, read the text with `grid.getSearchText("Site")`, and not from the event.

### Drawing and export

Wait for `rendered` when your code measures the grid or hides a "Loading" note.

| Event | When | Details |
| --- | --- | --- |
| `initialized` | The grid is made | None |
| `beforeRender` | Before the first drawing | `container` |
| `rendered` | After the first drawing | `container` |
| `updated` | After the grid draws a change | `gridConfig` |
| `layoutChanged` | The layout changes | `layout` and `viewport` |
| `layoutTypeChanged` | Rows turn into cards, or back | `layout` and `viewport` |
| `exportTriggered`, `exported` | Before and after an [export](/docs/fusiongrid/export) | `exportConfig`, and `data` after it |

### When something is wrong

The grid doesn't stop at a wrong option. It sends an event such as `error` or `warning`, with the reason in `msg`. Listen to both while you build:

```js
grid.on("error", (event, { msg }) => console.error(msg));
grid.on("warning", (event, { msg }) => console.warn(msg));
```

### Send an event of your own

`trigger` runs every function that listens to a name. The name can be one of your own:

```js
grid.on("rowsSaved", (event, { count }) => showNote(`${count} rows saved`));

grid.trigger("rowsSaved", { count: 12 });
```

## Methods

### Draw and remove

| Method | What it does |
| --- | --- |
| `render()` | Draws the grid for the first time |
| `on(name, fn)`, `off(name, fn)` | Starts or stops listening to an event |
| `trigger(name, details)` | Sends an event |
| `dispose()` | Removes the grid from the page. Empty the box yourself before you draw in it again |
| `refreshCells()` | Draws the table's rows again |

### Rows and data

| Method | What it does |
| --- | --- |
| `getRowData(2)` | Returns a row as a list of values, with the grid's own number for it at the end. Without a place it returns every row |
| `setRowData(2, row)` | Changes a row on the page and leaves the table alone |
| `syncCells()` | Writes the shown rows into the table |
| `getDataTable()` | Returns the table |
| `setDataTable(table)` | Shows another table |

[Update rows](/docs/fusiongrid/update) explains which one to use when.

### Sort, search and export

| Method | What it does |
| --- | --- |
| `sort({ columnIndex: 2, order: "desc" })` | Sorts by a column, counted from 0 on the page |
| `search("text")` | Shows the rows that hold the text |
| `getSearchText("Site")` | Returns what is typed above a column, or a list without a name |
| `resetSearch()` | Empties the search boxes and shows every row |
| `export({ format: "xlsx" })` | Saves the table |
| `getCSVData()` | Returns the table as CSV text |

[Sort, filter and search](/docs/fusiongrid/sort-filter-search) and [Export a grid](/docs/fusiongrid/export) have examples.

### Selection

| Method | What it does |
| --- | --- |
| `getSelection()` | Returns the picked rows in `selectedRows`, and the schema in `headers` |
| `isSelected()` | Returns whether any row is picked |
| `selectRows([0, 2])`, `deselectRows([0])` | Picks or deselects rows |
| `selectAll()`, `clearSelection()` | Picks every row, or none |
| `selectAllWithFilter()` | Picks the rows left after a filter |

[Select rows](/docs/fusiongrid/select-rows#select-from-code) says which options these methods need.

### Pages

These methods need a grid with `pagination`. The grid ignores a page that doesn't exist, such as `jumpToPage(99)`.

| Method | What it does |
| --- | --- |
| `jumpToPage(3)` | Opens a page |
| `jumpToNextPage()`, `jumpToPreviousPage()` | Goes one page on, or back |
| `jumpToFirstPage()`, `jumpToLastPage()` | Goes to the first or the last page |
| `getCurrentPage()`, `getTotalPages()` | Returns the open page, or the number of pages |
| `getPageSize()`, `setPageSize(50)` | Reads or sets the rows on a page. A new size goes back to page 1 |
| `getRowCount()` | Returns the number of rows. For rows left after a search, see [Sorting, searching and pages](#sorting-searching-and-pages) |

### Options

Each of these methods is named after the [option](/docs/fusiongrid/options) it changes. The grid draws the change at once.

| Method | What it does |
| --- | --- |
| `setColumns(columns)` | Replaces the columns |
| `getColumns()` | Returns the `columns` you gave the grid when you made it |
| `sizeColumnsToFit()` | Shares the grid's width out evenly |
| `sizeColumnsToContent()` | Makes each column as wide as its longest value |
| `getRowOptions()`, `setRowOptions("rowHeight", 20)` | Reads `rowOptions`, or changes one of them |
| `getLayout()`, `setLayout({ density: "compact" })` | Reads or changes the layout |
| `getPagination()`, `setPagination({ enable: false })` | Reads or changes the pages |
| `getCurrentViewport()` | Returns the [screen size](/docs/fusiongrid/options#set-options-by-screen-size) in use |

`setPagination` needs a grid whose options have `pagination`. To turn pages on later, start with `pagination: { enable: false, pageSize: { default: 10, options: [10, 25] } }`.

## Common problems

| What you see | What to do |
| --- | --- |
| Your function never runs | Look the event up in the tables above, as a name that doesn't exist gives no error |
| `rendered` never comes | Call `on` before `render()` |
| `rowClicked` never comes on a phone | The rows are cards there. Use `cardClicked`, or set `layout: { type: "row" }` |
| A method throws "Cannot read properties of undefined" | Call it after `render()`. For pages, put `pagination` in the options |
| Every click runs your function twice | You called `on` twice. Listen once, where you make the grid |

## Related

```tiles
- [Options](/docs/fusiongrid/options) What you set before the grid draws.
- [Select rows](/docs/fusiongrid/select-rows) Selection, step by step.
- [Update rows](/docs/fusiongrid/update) Change the data of a grid on the page.
```
