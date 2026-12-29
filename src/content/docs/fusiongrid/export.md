---
title: Export a grid
line: Save a table for Excel or another program
search: Export a data grid to Excel or to CSV
description: Save a FusionGrid table as a file for Excel or for other programs, with all of its rows or only the ones shown.
---

`grid.export()` saves the table of a FusionGrid as a file. The browser makes the file and saves it on the reader's computer. Nothing is sent to a server, so exports also work without internet access.

The grid has no export button. Add a button of your own, and call the method from it. You choose the [format](#pick-a-format), and whether the file has [every row or only the ones shown](#save-only-what-is-shown).

> [!WARNING]
> A plain export contains every field of your data, also fields without a column. Keep fields that readers shouldn't see out of the data.

Sort this grid, then save it. "Show as JSON" saves no file, and writes the rows in the box below.

```js example grid title="Mountain stages of the 2025 Tour" height=360
{
  schema: [{ name: "Day" }, { name: "Start" }, { name: "Finish" }],
  data: [
    ["2025-07-14", "Ennezat", "Le Mont-Dore Puy de Sancy"],
    ["2025-07-17", "Auch", "Hautacam"],
    ["2025-07-19", "Pau", "Luchon-Superbagnères"],
    ["2025-07-22", "Montpellier", "Mont Ventoux"],
    ["2025-07-24", "Vif", "Courchevel Col de la Loze"],
  ],
  columns: [
    { field: "Day", width: "26%" },
    { field: "Start", width: "28%" },
    { field: "Finish", width: "46%" },
  ],
  defaultColumnOptions: { sortable: true },
  layout: { density: "default" },
  actions: {
    "Save for Excel": (grid) => grid.export({ format: "xlsx" }),
    "Save as CSV": (grid) => grid.export({ format: "csv" }),
    "Show as JSON": (grid) => console.log(JSON.stringify(grid.export({ format: "json" }).data)),
  },
}
```

Each button is one call. The file arrives in the reader's downloads folder.

## Pick a format

| `format` | What you get | Use it for |
| --- | --- | --- |
| `"xlsx"` | A file for Excel, named `grid_data.xlsx` | Files that people read. Numbers stay numbers |
| `"csv"` | A text file, named `grid_data.csv` | Files that other programs read |
| `"json"` | No file. The call returns an object with the `data` and the `schema` | Your own code |

The formats write some values in different ways:

| Value | In `xlsx` | In `csv` |
| --- | --- | --- |
| Accents | Correct in Excel | Can look wrong in Excel |
| An empty cell | Empty | The word `null` |
| Quotation marks inside a text | As they are | As they are, not escaped |

- **Dates** of the type `datetime` are written the American way in all formats, such as 7/14/2025. For another order, keep the dates as text in your data, as the example does.
- **On an iPhone or iPad** the grid always saves CSV, whatever `format` says.

## Save only what is shown

Set the `mode` to `view` when readers searched or filtered the table and want only those rows:

```js
grid.export({ format: "xlsx", mode: "view" });
```

| | `full` | `view` |
| --- | --- | --- |
| Rows | All of them | Those left after a search or a filter, from all pages |
| Order of the rows | As in your data | As sorted by the reader |
| Columns | Every field of the schema | The columns on the page, in their order |

`full` is the default. If you offer both, name your buttons "Save all rows" and "Save these rows".

In both modes, the file has your values, not the text that a `formatter` made of them. The first line has the names of the fields, not the titles of the columns.

> [!NOTE]
> With `mode: "view"`, a column of the type `html` needs a `field`. Without one the export stops with an error.

## Save only the picked rows

If readers can [select rows](/docs/fusiongrid/select-rows), make a second table from the picked rows, and export that one. Its grid never appears on the page.

```js
const rows = grid.getSelection().selectedRows.map((row) => row.slice(0, -1));
// Picked rows hold dates as numbers, so this table takes no `format`
const columns = schema.map(({ format, ...column }) => column);
const table = new FusionGrid.DataStore().createDataTable(rows, columns);

new FusionGrid(document.createElement("div"), table, {}).export({ format: "xlsx" });
```

`slice(0, -1)` removes the last value of each row, which is the number the grid gave it. A picked row holds a `datetime` value as milliseconds. The grid reads that number as a date when the column has no `format`.

## Headers in a CSV file

These two options go beside `format`, and change the lines at the top of a CSV file:

| Option | What it does | If left out |
| --- | --- | --- |
| `skipColumnHeaders` | Leaves out the line with the column names | `false` |
| `skipColumnHeaderGroups` | `false` adds a line with the [group titles](/docs/fusiongrid/columns#group-columns-under-one-header) | `true` |

## Name the file yourself

`export` always uses the same file name. To choose the name, get the rows as JSON and save them with your own function:

1. **Get the rows.** With `mode: "view"`, you get the rows and columns that the reader sees.
2. **Write the text.** Each value goes in quotation marks, and each row on a line.
3. **Save it** with a link that has a `download` name.

```js title="save-csv.js"
function saveAs(name, grid) {
  const { data, schema } = grid.export({ format: "json", mode: "view" });

  const cell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const lines = [schema.map((column) => column.name), ...data];
  const text = lines.map((row) => row.map(cell).join(",")).join("\r\n");

  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/csv" }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

saveAs("tour-2025.csv", grid);
```

The `\uFEFF` at the start makes Excel read accents correctly. This function also leaves empty cells empty, and escapes quotation marks inside a text.

On an iPhone or iPad, `export` saves the grid's own CSV file and returns no rows. Check for `data` before you go on if your readers use these devices.

If names in your table come from users, a cell that starts with `=` can run as a formula in a spreadsheet program. [Make spreadsheet cells harmless](/docs/security/export#make-spreadsheet-cells-harmless) has a function that prevents it.

### Send the rows to your server

`grid.getCSVData()` returns the CSV text without saving a file. The text has all rows, whatever the reader searched for.

```js
await fetch("/api/reports", {
  method: "POST",
  headers: { "Content-Type": "text/csv" },
  body: grid.getCSVData(),
});
```

## Know when a file is ready

`exportTriggered` comes before each export, and `exported` comes after it. Both pass the options of the export, and `exported` adds the `data`. Use them to count exports, for example.

```js
grid.on("exported", (event, { exportConfig, data }) => {
  console.log(`Saved ${data.length} rows as ${exportConfig.format}`);
});
```

## Common problems

| What you see | What to do |
| --- | --- |
| Nothing is saved | Check the format. The one for Excel is `"xlsx"`, and `"xls"` does nothing |
| An error about `format` | `export` needs an object, even for one option: `{ format: "csv" }` |
| The file has more rows than the page shows | Add `mode: "view"` |
| Accents look wrong in Excel | Use `xlsx`, or [write the CSV yourself](#name-the-file-yourself) with `\uFEFF` at the start |
| Units or badges are missing in the file | They come from a `formatter`. Add the text as a field of its own |

## Related

```tiles
- [Sort, filter and search](/docs/fusiongrid/sort-filter-search) Narrow the rows down before you save them.
- [Export the data of a chart](/docs/export/chart-data) The same for a chart.
- [Options](/docs/fusiongrid/options) Every option in one place.
```
