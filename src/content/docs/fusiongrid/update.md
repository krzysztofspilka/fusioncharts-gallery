---
title: Update rows
line: Change rows while the grid is on the page
search: Add, change or remove data grid rows
description: Add or change rows while a FusionGrid is on the page, or swap the whole table for new data in one call.
---

You can change the rows of a FusionGrid while it is on the page, without drawing a new grid. The rows are in the table you made with `createDataTable`, and that table belongs to a store. You change the rows in the store, and the grid shows the change. Two grids that share a table both follow.

Pick the way that fits your change:

| You have | Do this |
| --- | --- |
| A few rows that changed | [Name your table](#name-your-table), then change the rows in the store |
| A whole new list, such as the answer to a new search | [Swap the table](#swap-the-whole-table) |
| A change that the reader may cancel | [Change what is shown](#change-what-is-shown-and-keep-the-data) |

Try the first way. The grid shows the pole vault records at the end of each year. The first button changes a row, and the second adds one:

```js example grid title="Pole vault records" height=380
{
  schema: [
    { name: "End of", type: "number" },
    { name: "World (m)", type: "number" },
    { name: "Olympic (m)", type: "number" },
  ],
  data: [
    [2019, 6.16, 6.03],
    [2020, 6.18, 6.03],
    [2021, 6.18, 6.03],
    [2022, 6.21, 6.03],
    [2023, 6.23, 6.03],
    [2024, 6.26, 6.03],
  ],
  columns: [
    { field: "End of", width: "26%" },
    { field: "World (m)", width: "37%" },
    { field: "Olympic (m)", width: "37%" },
  ],
  layout: { type: "row", density: "default" },
  actions: {
    "Paris 2024: 6.25 m": (grid) => {
      const table = grid.getDataTable();
      table.getDataStore().updateRow(5, [2024, 6.26, 6.25], table.getID());
    },
    "Add 2025": (grid) => {
      const table = grid.getDataTable();
      table.getDataStore().appendRows([[2025, 6.3, 6.25]], table.getID());
      grid.refreshCells();
    },
  },
}
```

`updateRow` changes the sixth row, whose place is 5, and the grid shows it at once. `appendRows` adds a row, and `refreshCells` makes the grid draw it.

> [!NOTE]
> Every change draws the rows in their own order again. This ends the sorting and the search, and deselects all rows. Call `grid.sort()` afterward if your table should stay sorted.

## Name your table

The store finds a table by its name. Pass a name as the third argument, and keep the store in a variable.

```js
const store = new FusionGrid.DataStore();
const table = store.createDataTable(data, schema, "records");
```

If you only have the grid, as in the example above, get both from it. `grid.getDataTable()` returns the table. The table's `getDataStore()` returns the store, and its `getID()` returns the name.

## Add rows

`appendRows` adds rows at the end of the table. Pass a list of rows, even for one row. Then tell the grid to draw them:

```js
store.appendRows([[2025, 6.3, 6.25]], "records");
grid.refreshCells();
```

Rows can be lists of values, as here, or objects with the names of the columns as keys.

If you set `rowOptions: { forceDataStoreRefresh: true }`, new rows show without `refreshCells()`.

## Change a row

`updateRow` takes the row's place in the data, from 0, and all of its values. A value you leave out becomes empty. The grid draws the change by itself.

```js
store.updateRow(5, [2024, 6.26, 6.25], "records");
```

The place is the one in your data, not on the screen. Sorting doesn't change it. When your server sends an ID and no place, look the place up in your own list:

```js
const place = data.findIndex((row) => row[0] === change.id);
if (place >= 0) store.updateRow(place, change.row, "records");
```

## Remove rows

`deleteRows` takes an operator, which describes the rows to remove. Every row that matches goes.

```js
const { equals, less } = FusionGrid.DataStore.Operators;

store.deleteRows(equals("End of", 2019), "records");
store.deleteRows(less("World (m)", 6.2), "records");
grid.refreshCells();
```

Each operator takes the column first:

| Operator | Matches |
| --- | --- |
| `equals` | One value |
| `less`, `lessEquals` | Smaller values |
| `greater`, `greaterEquals` | Larger values |
| `between` | Values from one number to another |
| `IN` | Any value from a list, as in `IN("End of", [2019, 2020])` |
| `contains`, `startsWith`, `endsWith` | Text |
| `or`, `not` | Several operators together, or the opposite of one |

To remove rows that a reader picked, see [Remove the picked rows](/docs/fusiongrid/select-rows#remove-the-picked-rows).

## Swap the whole table

When nearly every row is different, for example after a new search on your server, make a new table and pass it to the grid:

```js
const response = await fetch("/api/records");
const table = new FusionGrid.DataStore().createDataTable(await response.json(), schema);

grid.setDataTable(table);
```

The columns stay, as long as the new table has the same fields. If it has others, call `grid.setColumns()` afterward.

Use one way for each grid. After `setDataTable`, changes in the old store no longer reach the grid, so pass it a new table each time.

## Rows that change every few seconds

Prices and scores often arrive as small changes through a socket. Change only the rows that differ:

```js
const socket = new WebSocket("wss://example.com/records");

socket.addEventListener("message", (event) => {
  const change = JSON.parse(event.data);
  const place = data.findIndex((row) => row[0] === change.id);
  if (place >= 0) store.updateRow(place, change.row, "records");
});
```

- **Use [`pagination`](/docs/fusiongrid/options#pages) for a long table.** Each change draws the rows again from the top, so a reader who scrolled down loses the place. With pages, the grid stays on the page the reader opened.
- **Collect fast changes.** When hundreds arrive each second, keep them in a list and apply them once a second.
- **Close the socket when the grid goes away.** Otherwise it changes a table that nobody sees.

## Show rows moving

With `animateRows`, rows move to their new place after a sort, so readers can follow them. The duration is in seconds. Half a second is enough to see the movement.

```js
{
  rowOptions: { animateRows: true, animateRowsDuration: 0.5 },
}
```

## Change what is shown, and keep the data

`setRowData` changes a row on the page and doesn't change your table. Use it for a preview that the reader can cancel.

```js
grid.setRowData(5, [2024, 6.26, 6.25]);
```

To keep the preview, call `grid.syncCells()`, which writes the shown rows into the table. To cancel it, call `grid.refreshCells()`, which draws the table again.

## Read the rows back

`grid.getRowData()` returns every row of the table, and `grid.getRowData(2)` returns the third one. Each row is a list of values, with the grid's own number for the row at the end. Remove that number before you send the rows to your server:

```js
const rows = grid.getRowData().map((row) => row.slice(0, -1));
```

## Common problems

| What you see | What to do |
| --- | --- |
| New rows don't show | Call `grid.refreshCells()`, or set `forceDataStoreRefresh: true` |
| "DataTable with id … is not found" | The name doesn't match the one you gave `createDataTable` |
| Changes stopped reaching the grid | The grid shows another table since `setDataTable`. Pass it a new one, or change that table |
| The wrong row changed | `updateRow` counts places in your data, from 0, and not on the screen |
| The table jumps back to its own order | Every change does that. Call `grid.sort()` after it |

## Related

```tiles
- [Select rows](/docs/fusiongrid/select-rows) Let readers pick the rows to change.
- [Events and methods](/docs/fusiongrid/events-and-methods) Read rows back from the grid.
- [Update a chart](/docs/data/update) The same for a chart beside the grid.
```
