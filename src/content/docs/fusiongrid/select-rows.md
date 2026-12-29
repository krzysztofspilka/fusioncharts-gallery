---
title: Select rows
line: Let readers pick rows, and read them in code
search: Select rows in a data grid, with checkboxes
description: Let readers pick one row or many in a FusionGrid, with or without checkboxes, and read the picked rows in your code.
---

With `selection`, readers of a FusionGrid mark rows with a click, and your code can read which ones. Use it when your page does something with several rows, such as deleting them, or when it shows the details of one row beside the table. If a click should [open a page](#open-a-page-on-click), you don't need a selection.

Set `selection` in `rowOptions`. A click then picks a row, and a second click deselects it. The grid colors the picked rows and tells your code about each change.

Pick some rows in this grid, then press "List the picked rows". The box under the buttons shows what your code gets.

```js example grid title="Coffee growers" height=440
{
  schema: [{ name: "Country" }, { name: "Region" }, { name: "Million bags", type: "number" }],
  data: [
    ["Brazil", "South America", 65.5],
    ["Vietnam", "Asia", 29],
    ["Colombia", "South America", 14.8],
    ["Ethiopia", "Africa", 11.5],
    ["Indonesia", "Asia", 10.7],
    ["Uganda", "Africa", 6.7],
    ["India", "Asia", 6.1],
    ["Honduras", "Central America", 5.2],
  ],
  columns: [
    { field: "Country", width: "29%" },
    { field: "Region", width: "31%" },
    { field: "Million bags", width: "26%" },
  ],
  rowOptions: {
    selection: { enable: true, rowSelection: "multiple", enableSelectionCheckbox: true },
  },
  layout: { type: "row", density: "default" },
  events: {
    rowSelected(event, row) {
      if (row) console.log(`Picked ${row[0]}`);
    },
    rowDeselected(event, row) {
      if (row) console.log(`Let go of ${row[0]}`);
    },
  },
  actions: {
    "Pick all": (grid) => grid.selectAll(),
    "Clear": (grid) => grid.clearSelection(),
    "List the picked rows": (grid) => console.log(grid.getSelection().selectedRows.map((row) => row[0]).join(", ") || "None"),
  },
}
```

| Option in `selection` | What it does | If left out |
| --- | --- | --- |
| `enable` | Turns selection on | `true` |
| `rowSelection` | `"multiple"` lets readers pick many rows | One row at a time |
| `enableSelectionCheckbox` | Adds a column of checkboxes. A click anywhere on the row still counts | `false` |
| `selectionStyle` | CSS for a picked row, or a function that returns it | Light blue |
| `selectionClass` | A class for a picked row | None |

- `selection: true` is the short form for one row at a time.
- The checkbox in the header picks every row of the table. That includes rows on other pages, and rows that a search has hidden.
- The checkboxes take 48 pixels. Leave room for them when your column widths are shares of the grid.

## Let readers pick one row

Leave `rowSelection` out, and each click moves the selection to another row. Click a trail to see its details below the grid:

```js example grid title="Long walks" height=310
{
  schema: [{ name: "Trail" }, { name: "Country" }, { name: "Kilometers", type: "number" }],
  data: [
    ["Continental Divide Trail", "USA", 4989],
    ["Pacific Crest Trail", "USA", 4265],
    ["Appalachian Trail", "USA", 3538],
    ["Te Araroa", "New Zealand", 3000],
    ["Bibbulmun Track", "Australia", 1003],
  ],
  columns: [
    { field: "Trail", width: "50%" },
    { field: "Country", width: "25%" },
    { field: "Kilometers", width: "25%" },
  ],
  rowOptions: {
    selection: { enable: true, selectionStyle: { "background-color": "rgba(31, 189, 135, 0.25)" } },
  },
  layout: { type: "row", density: "default" },
  events: {
    rowSelected(event, row) {
      if (row) console.log(`${row[0]}, ${row[2]} km in ${row[1]}`);
    },
  },
}
```

`selectionStyle` gives the picked row its color. The color is partly transparent, so it works on a light page and on a dark one. To color rows by their values, make `selectionStyle` a function. It gets the row's `values` and its `rowIndex`.

## Read the picked rows

`getSelection()` returns the picked rows as lists of values, in the order of your schema. Call it when a reader presses one of your buttons.

```js
const { selectedRows } = grid.getSelection();
const countries = selectedRows.map((row) => row[0]);
```

- Each list has all fields of the row, also those without a column. Your server can use an ID that readers don't see.
- Each list ends with one extra value, the number that the grid gave the row.
- Dates are in milliseconds.

`grid.isSelected()` returns whether any row is picked. Use it to turn your buttons on and off.

## React to a pick

`rowSelected` and `rowDeselected` run your function with the row as soon as the selection changes.

```js
grid.on("rowSelected", (event, row) => {
  if (row) showDetails(row[0]);
});
```

Keep the `if (row)`. When one row is allowed at a time, the first pick calls your function a second time without a row.

`selectAll()` and the checkbox in the header call your function once for each row, and then send one `allRowsSelected`. If your function is slow, for example because it calls your server, do the work in `allRowsSelected`.

## Remove the picked rows

This button reads the picked rows and tells the server. It then removes the rows from the table:

```js
deleteButton.onclick = async () => {
  const names = grid.getSelection().selectedRows.map((row) => row[0]);
  if (!names.length) return;

  await fetch("/api/countries", { method: "DELETE", body: JSON.stringify(names) });

  const table = grid.getDataTable();
  const { IN } = FusionGrid.DataStore.Operators;
  table.getDataStore().deleteRows(IN("Country", names), table.getID());
  grid.refreshCells();
};
```

`IN` matches every row whose country is on the list. [Update rows](/docs/fusiongrid/update) has the other ways to change a table.

## Select from code

Your code can pick rows too, for example to show again what the reader picked the day before. Set `rowSelection: "multiple"` before you use these methods:

| Method | What it does |
| --- | --- |
| `grid.selectRows([0, 2])` | Picks rows by their place in the data, from 0. For more than one row, it needs `enableSelectionCheckbox` |
| `grid.deselectRows([0])` | Deselects rows |
| `grid.selectAll()` | Picks every row |
| `grid.selectAllWithFilter()` | Picks the rows left after a search or a filter. It needs a grid that shows every field of your data |
| `grid.clearSelection()` | Deselects every row |
| `grid.isSelected()` | Returns whether any row is picked |

To open the grid with rows already picked, call `selectRows` after `render`:

```js
grid.render();
grid.selectRows([0, 2]);
```

A selection stays through a sort or a search, and also when the reader opens another page. It ends when you [change the rows](/docs/fusiongrid/update), so read it first.

## Open a page on click

When a click should open a page, use the event `rowClicked`. It passes the row by field name, so your code doesn't depend on the order of the fields.

```js
grid.on("rowClicked", (event, { rowData }) => {
  location.href = `/countries/${encodeURIComponent(rowData.Country)}`;
});
```

## Common problems

| What you see | What to do |
| --- | --- |
| A click picks nothing | Set `enable: true` in `rowOptions.selection`. On a phone, set `layout: { type: "row" }`, as cards can't be picked |
| Only one row stays picked | Set `rowSelection: "multiple"` |
| The last column is cut off | The checkboxes take 48 pixels. Make the shares of your columns add up to less than 100% |
| `selectRows([0, 2])` does nothing | Turn on `enableSelectionCheckbox`. Without it, the method takes one row |
| The selection is gone after an update | New data starts without a selection. Read it first, then pick the rows again |

## Related

```tiles
- [Update rows](/docs/fusiongrid/update) Change or remove the rows a reader picked.
- [Export](/docs/fusiongrid/export) Save the table as a file.
- [Events and methods](/docs/fusiongrid/events-and-methods) Everything the grid tells you.
```
