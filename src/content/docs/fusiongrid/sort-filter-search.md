---
title: Sort, filter and search
line: Help readers find a row
search: Sort, filter and search a data grid
description: Let readers sort a FusionGrid by any column and find rows in it, and do the same from your own code.
---

FusionGrid gives readers three ways to find a row:

- **Sort** puts the rows in another order.
- **Filter** hides the rows that don't fit.
- **Search** finds a text in a column.

Each is one option, and is off until you turn it on. Set it in `defaultColumnOptions` for every column, or on a single column. The grid does the work in the browser, without a request to your server. Your own code can do the same, for example from a button elsewhere on the page.

The grid below has all three:

- Click a header to sort.
- Type in a box to search that column.
- Point at a box to see its filter icon, and click the icon.

```js example grid title="Medals at Paris 2024" height=520
{
  schema: [{ name: "Nation" }, { name: "Continent" }, { name: "Gold medals", type: "number" }],
  data: [
    ["United States", "North America", 40],
    ["China", "Asia", 40],
    ["Japan", "Asia", 20],
    ["Australia", "Oceania", 18],
    ["France", "Europe", 16],
    ["Netherlands", "Europe", 15],
    ["Great Britain", "Europe", 14],
    ["Republic of Korea", "Asia", 13],
    ["Italy", "Europe", 12],
    ["Germany", "Europe", 12],
    ["New Zealand", "Oceania", 10],
    ["Canada", "North America", 9],
  ],
  columns: [{ field: "Nation" }, { field: "Continent" }, { field: "Gold medals" }],
  defaultColumnOptions: { width: 230, sortable: true, searchable: true, filter: true },
  layout: { type: "row", density: "default" },
}
```

The options are in `defaultColumnOptions`. They work together, so a search in a filtered table stays filtered. With search and filters both on, make the columns 200 pixels wide or more, because the filter icon needs room beside the box.

> [!NOTE]
> On a phone the grid shows cards, which have no headers to click. `layout: { type: "row" }` keeps the table there, as in this example.

## Which one to turn on

| Your readers want to | Turn on |
| --- | --- |
| Find the largest or the latest | `sortable` |
| Find one row by a name or a code | `searchable` |
| Narrow the table to a group, such as one country | `filter: true` |
| Keep numbers or dates in a range | A [filter with conditions](#filter-with-conditions) |

For most tables, sorting on every column and a search box on the first column are enough.

## Sort

With `sortable`, a click on a header changes the order of the rows:

1. The first click sorts from low to high.
2. The second click sorts from high to low.
3. The third click brings the first order back.

An arrow in the header shows the direction. To hide the arrow, set `sortable: { enable: true, showSortIndicator: false }`.

Numbers sort by size. Text sorts by the alphabet, where capitals and accents don't matter. Empty cells come first from low to high.

### Start with a sorted table

Give one column an `order`, and the grid sorts by it before it draws. This works from the second column on. For the first column, sort the rows before you pass them in.

```js
{
  columns: [
    { field: "Nation" },
    { field: "Gold medals", sortable: { enable: true, order: "desc" } },
  ],
}
```

### Sort from code

Name the column by its place in the grid, starting at 0. The order is `asc` or `desc`. `none` removes the sorting.

```js
grid.sort({ columnIndex: 2, order: "desc" });
```

### Sort dates

If a column has dates before 2001, keep them as text with the year first, such as `1953-05-29`. Text in that form sorts in the order of time.

## Filter

`filter: true` gives each column a list of its values, with a checkbox beside each. Readers clear the values they don't want, and those rows go at once. The list has a search box of its own, and "Reset" brings all rows back.

Use this filter for columns with a few values that repeat, such as a country or a status. For a column of names, where every value is different, use a search box.

The filter icon shows when the mouse is over the header.

### Filter with conditions

For prices or dates, where nearly every value differs, let readers write conditions such as "greater than 100":

```js
{
  defaultColumnOptions: { filter: { enable: true, type: "conditional" } },
}
```

| Column | Conditions |
| --- | --- |
| Number | Equals, less than, greater than, between, or empty |
| Text | Is, contains, starts with, ends with, or empty |
| Date | Is, before, after, within, or on a day and before or after it |

"+ Add Filter" adds another condition. Readers join conditions with "and" or "or". The first choice counts for all conditions on that column.

A table has one kind of filter for all columns, because `type` works in `defaultColumnOptions` only. To turn the filter off for a single column, set `filter: false` on it.

### Filter from code

Filter your own list of rows, and give the grid a new table. This suits buttons outside the table, such as one for each continent:

```js
const showRows = (rows) => {
  grid.setDataTable(new FusionGrid.DataStore().createDataTable(rows, schema));
};

asiaButton.onclick = () => showRows(allRows.filter((row) => row[1] === "Asia"));
everythingButton.onclick = () => showRows(allRows);
```

Search and filters work on the new table too.

## Search

`searchable: true` puts a box under every header. The grid looks for the text anywhere in the value, and capitals don't matter. `searchable: false` on a column removes its box.

Text in two boxes has to match in both columns: "Europe" in one and "land" in the other finds the Netherlands. If each new search should clear the others, turn off `multiColSearch`:

```js
{
  defaultColumnOptions: { searchable: { enable: true, multiColSearch: false } },
}
```

### Search from code

To search from a box of your own, call `grid.search()` with the text. In the next grid, the first button searches all columns, and the second searches the cities for either of two words:

```js example grid title="Museums" height=420
{
  schema: [{ name: "Museum" }, { name: "City" }, { name: "Million visitors", type: "number" }],
  data: [
    ["Louvre", "Paris", 9.05],
    ["Shanghai Museum", "Shanghai", 7.03],
    ["Vatican Museums", "Vatican City", 6.93],
    ["National Museum of Korea", "Seoul", 6.51],
    ["British Museum", "London", 6.44],
    ["The Met", "New York", 5.98],
    ["National Museum of Anthropology", "Mexico City", 5.05],
    ["Prado", "Madrid", 3.51],
  ],
  columns: [
    { field: "Museum", width: "42%" },
    { field: "City", width: "28%" },
    { field: "Million visitors", width: "30%" },
  ],
  layout: { type: "row", density: "default" },
  actions: {
    "Find national": (grid) => grid.search("national"),
    "Cities with Mexico or York": (grid) => grid.search({ text: /mexico|york/i, columns: ["City"] }),
    "Show all": (grid) => grid.search(""),
  },
}
```

The text can be a pattern:

| Search for | Finds |
| --- | --- |
| `"york"` | Values with "york" anywhere in them |
| `"new*"` | Values that start with "new" |
| `"*city"` | Values that end with "city" |
| `/mexico|york/i` | Values that match a regular expression |
| `""` | Every row again |

This code connects a search box of your own to the grid:

```js
document.getElementById("find").addEventListener("input", (event) => {
  grid.search({ text: event.target.value, columns: ["Museum", "City"] });
});
```

- **Name the `columns` to look in.** Without them the grid also looks in the hidden number of each row. A search for "3" then finds the third row too.
- **Sort after the search.** A search from code starts from all the rows, and clears the sort and the filters.

### Read and clear the boxes

`getSearchText()` returns what readers typed under the headers. `resetSearch()` empties the boxes and shows every row again.

```js
grid.getSearchText("City"); // "par"
grid.getSearchText(); // a list, with one text for each column
grid.resetSearch();
```

## Show one row for each group

`groupBy` puts rows with the same value together, and calculates a number for each group. This code finds the largest moon of each planet:

```js
const { groupBy } = FusionGrid.DataStore.Operators;

const byPlanet = table.query(
  groupBy(
    [{ column: "Planet" }],
    [
      { column: "Moon", operation: "count", outputAs: "Moons" },
      { column: "Diameter", operation: "max", outputAs: "Largest" },
    ],
  ),
);

grid.setDataTable(byPlanet);
grid.setColumns([{ field: "Planet" }, { field: "Moons" }, { field: "Largest" }]);
```

The first list says what to group by, and the second says what to calculate. `query` doesn't change your table, so you can pass it back to the grid later. FusionStock uses the same data engine, and [The data engine](/docs/fusionstock/data-engine) has all its operations.

Readers can sort a grouped table. Turn search off for it, because the search boxes look in the table your rows came from.

## Know what the reader did

`sortChanged` and `searchChanged` tell your code what the reader clicked or typed. Use them to keep the choice in the address of the page, or to load rows from your server.

```js
grid.on("sortChanged", (event, { columns }) => {
  console.log(columns.name, columns.sortState);
});

grid.on("searchChanged", (event, { columns }) => {
  console.log(columns.name, columns.searchText);
});
```

## Common problems

| What you see | What to do |
| --- | --- |
| A click on a header does nothing | Turn on `sortable`. Columns don't sort unless you ask for it |
| 100 comes before 20 | The column holds text. Give it `type: "number"` in the schema |
| No header to click on a phone | The rows are shown as cards. Set `layout: { type: "row" }` |
| The filter's icon is missing | Point at the header. With search on too, the column needs about 200 pixels |
| `order` has no effect | It works from the second column on. Sort your rows first for the first column |
| The sorting is gone after a search from code | `grid.search()` starts from all the rows. Call `grid.sort()` after it |

## Related

```tiles
- [Select rows](/docs/fusiongrid/select-rows) Let readers pick rows and act on them.
- [Export](/docs/fusiongrid/export) Save the rows that are left after a filter.
- [Events and methods](/docs/fusiongrid/events-and-methods) Everything the grid tells you.
```
