---
title: Columns
line: Choose what each column shows
search: Data grid columns: widths and formats
description: Choose which columns a FusionGrid shows, set their widths, format their values and draw bars inside the cells.
---

The `columns` option decides which fields of your data FusionGrid shows, in which order, and how each value looks. Without it, the grid shows every field as a column 200 pixels wide.

Set `columns` when your data has more fields than readers need, or when a value should show with a unit or as a bar. The data itself doesn't change, so sorting and exports still use the real values.

This page is for developers who have [a grid on the page](/docs/fusiongrid/overview). The grid below shows the same number twice, as text and as a bar:

```js example grid title="The largest moons" height=440
{
  schema: [
    { name: "moon" },
    { name: "planet" },
    { name: "diameter", type: "number" },
  ],
  data: [
    ["Ganymede", "Jupiter", 5262],
    ["Titan", "Saturn", 5150],
    ["Callisto", "Jupiter", 4821],
    ["Io", "Jupiter", 3643],
    ["The Moon", "Earth", 3475],
    ["Europa", "Jupiter", 3122],
    ["Triton", "Neptune", 2705],
    ["Titania", "Uranus", 1578],
    ["Rhea", "Saturn", 1527],
  ],
  columns: [
    { field: "moon", headerText: "Moon", width: "24%", cellStyle: { "font-weight": 600 } },
    { field: "planet", headerText: "Circles", width: "22%" },
    {
      field: "diameter",
      headerText: "Diameter",
      width: "18%",
      formatter: ({ cellValue }) => `${cellValue.toLocaleString("en-US")} km`,
    },
    {
      field: "diameter",
      headerText: "Compared",
      width: "36%",
      type: "chart",
      chartConfig: {
        showValue: false,
        style: ({ values }) => {
          const colors = { Jupiter: "#F0722A", Saturn: "#8A6EFF", Earth: "#1FBD87", Neptune: "#3E92F0", Uranus: "#12C0DE" };
          return { positiveBarStyle: { fill: colors[values.planet] } };
        },
      },
    },
  ],
  layout: { density: "default" },
}
```

- `headerText` writes the title over a column.
- `formatter` adds the unit and the comma to the number.
- `type: "chart"` turns the second diameter into bars. `chartConfig` gives each bar the color of the planet that the moon circles.

## Choose the columns

List the fields in the order they should appear. The order in your data doesn't matter.

```js
{
  columns: [
    { field: "planet", headerText: "Circles" },
    { field: "moon", headerText: "Moon" },
  ],
}
```

| Option | What it does |
| --- | --- |
| `field` | Names the column in your schema, letter for letter |
| `headerText` | Writes the title. If left out, it is the field with a capital letter. An empty text leaves the header blank |

- A field can appear more than once, as `diameter` does in the first example.
- A field you leave out has no column, but a formatter or a style can still use it.

## Set the widths

`width` takes a number of pixels, or a share of the grid such as `"25%"`. A column without a width is 200 pixels wide. When the columns together are wider than the grid, the grid scrolls sideways.

```js
{
  columns: [
    { field: "moon", width: "40%" },
    { field: "planet", width: 160, minWidth: 80 },
  ],
}
```

- Use shares when the table should fill its box, and let them add up to 100%.
- Use pixels for columns whose content has a fixed length, such as a date or a code.
- Give names more room than numbers, because text that doesn't fit is cut.

The grid computes shares once, when it draws. After its box changes size, call one of these methods:

| Method | What it does |
| --- | --- |
| `sizeColumnsToFit()` | Gives every column the same width, so that together they fill the grid |
| `sizeColumnsToContent()` | Makes each column as wide as its longest value |

`minWidth` and `maxWidth` set limits for both. This code fits the columns again each time the window changes:

```js
window.addEventListener("resize", () => grid.sizeColumnsToFit());
```

## Set something for every column

`defaultColumnOptions` holds the options that all columns share. An option on a single column wins over it. Here readers can sort by every column but the diameter:

```js
{
  defaultColumnOptions: { width: "33.3%", sortable: true },
  columns: [
    { field: "moon" },
    { field: "planet" },
    { field: "diameter", sortable: false },
  ],
}
```

## Format a value

`formatter` is a function that gets the cell and returns the text to show. Everything else, such as sorting and exports, still uses the value itself, so "9 km" comes before "10 km".

```js
{
  field: "diameter",
  formatter: ({ cellValue, values }) => `${cellValue} km around ${values.planet}`,
}
```

The function gets one object with four names. Every other function on this page gets the same four:

| Name | Holds |
| --- | --- |
| `cellValue` | The value in this cell |
| `values` | The whole row, by field name |
| `rowIndex` | The row's place, from 0 |
| `cellIndex` | The column's place, from 0 |

A `datetime` value arrives as milliseconds. Pass it to `new Date()` to format it:

```js
{
  field: "found",
  formatter: ({ cellValue }) =>
    new Date(cellValue).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
}
```

Without a formatter, dates show the American way, such as 5/29/1953.

The formatter also runs for empty cells, where `cellValue` holds nothing. If a cell can be empty, check for that first. Otherwise `cellValue.toLocaleString()` stops with an error.

## Put HTML in a cell

A formatter returns plain text, so a tag in it shows as a tag. For links and badges, set the type to `html` and return the markup from `template`. Such a column needs no `field`, because it can use the whole row.

> [!WARNING]
> The grid puts what `template` returns into the page as it is. [Clean any text that people typed](/docs/security/text-from-users#clean-the-text) before you put it in there.

In this grid, the badge depends on the length of the trail:

```js example grid title="Badges and links" height=300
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
    { field: "Trail", width: "40%" },
    { field: "Kilometers", width: "25%" },
    {
      type: "html",
      headerText: "Length",
      width: "35%",
      template: ({ values }) =>
        values.Kilometers > 4000
          ? `<span style="padding:2px 10px;border-radius:99px;background:#1FBD87;color:#04261A">Months</span>`
          : `<span style="padding:2px 10px;border-radius:99px;background:#FFC94D;color:#3A2A00">Weeks</span>`,
    },
  ],
  layout: { type: "row", density: "default" },
}
```

`template` reads `values.Kilometers` from the row and returns one of two badges.

For a button in a cell, give it a class in the template, and listen for its clicks on the box of the grid:

```js
document.getElementById("grid").addEventListener("click", (event) => {
  const button = event.target.closest(".open-trail");
  if (button) openTrail(button.dataset.id);
});
```

One listener on the box works for every row, also after the grid draws its rows again.

## Draw bars in the cells

Bars let readers compare the numbers of a column at a glance. `type: "chart"` turns a number column into bars. `chartConfig` styles them.

| Option | What it does | If left out |
| --- | --- | --- |
| `minValue` | The low end of the scale | Zero, or the lowest value below it |
| `maxValue` | The high end of the scale | The largest value |
| `showValue` | Writes the number beside the bar | `true` |
| `valueTextPosition` | `left`, `right`, `top`, `bottom` or `inside` | `right` |
| `barHeight` | The bar's height in pixels | Fits the row |
| `showHundredPercentBar` | Draws the full length behind each bar | `false` |
| `style` | Colors, for all bars or for each one | Blue, or orange below zero |

- The scale always covers your data. A `maxValue` below your largest number has no effect.
- Give two columns the same `maxValue` if readers should compare them with each other.
- `style` takes `positiveBarStyle`, and `negativeBarStyle` for bars below zero. As a function, it gets the same four names as `formatter`.

## Color cells by value

`cellStyle` takes CSS, or a function that returns CSS. Write the names as in a stylesheet, in quotes: `"background-color"`, not `backgroundColor`.

This one marks every moon that is wider than the planet Mercury, at 4,879 km:

```js
{
  field: "diameter",
  cellStyle: ({ cellValue }) => (cellValue > 4879 ? { "background-color": "#E9F9F2" } : {}),
}
```

| For | Style | Class |
| --- | --- | --- |
| The cells | `cellStyle` | `cellClass` |
| The header | `headerStyle` | `headerClass` |
| Both | `style` | `class` |

Use a class when your colors are in a stylesheet, or when they change with a dark theme. A class can be a function too:

```js
{
  field: "diameter",
  cellClass: ({ cellValue }) => (cellValue > 4879 ? "wider-than-mercury" : ""),
}
```

To color a whole row, use [`rowOptions.style`](/docs/fusiongrid/options#rows).

### Highlight the column under the mouse

The row under the mouse changes color by default. To highlight the column as well, turn on `hover`:

```js
{
  defaultColumnOptions: { hover: { enable: true, style: { "background-color": "#F3F1FF" } } },
}
```

## Group columns under one header

A group puts one title over several columns. Give an entry `headerName` and `children`:

```js example grid title="Metals" height=380
{
  schema: [
    { name: "Metal" },
    { name: "Melts", type: "number" },
    { name: "Boils", type: "number" },
  ],
  data: [
    ["Titanium", 1668, 3287],
    ["Iron", 1538, 2861],
    ["Silver", 962, 2162],
    ["Magnesium", 650, 1090],
    ["Zinc", 420, 907],
    ["Mercury", -39, 357],
  ],
  columns: [
    { headerName: "Element", children: [{ field: "Metal" }] },
    { headerName: "Temperature (°C)", children: [{ field: "Melts" }, { field: "Boils" }] },
  ],
  defaultColumnOptions: { width: 230, sortable: true },
  layout: { type: "row", density: "default" },
}
```

Set one width in pixels for every column, in `defaultColumnOptions`. The title of a group takes its width from there.

A group can hold another group. Each level adds one line to the header:

```js
{
  columns: [
    { headerName: "Element", children: [{ field: "Metal" }] },
    {
      headerName: "Changes",
      children: [
        { headerName: "Temperature (°C)", children: [{ field: "Melts" }, { field: "Boils" }] },
      ],
    },
  ],
}
```

`headerStyle` and `headerClass` on a group style its title. To style the titles of all groups, set the two in `defaultColGroupOptions`, beside `columns`.

## Explain a column

`tooltip` shows a note when the reader points at a header or a cell. `enableHeaderHelperIcon` adds a small icon to the header, so that readers know the note is there.

```js
{
  field: "diameter",
  tooltip: {
    headerTooltip: "Mean diameter",
    enableHeaderHelperIcon: true,
    cellTooltip: ({ values }) => `${values.moon} circles ${values.planet}`,
  },
}
```

| Option in `tooltip` | What it does | If left out |
| --- | --- | --- |
| `headerTooltip` | The note on the header | The header's text |
| `cellTooltip` | A function that returns the note on a cell | The cell's text |
| `enableHeaderHelperIcon` | Shows the header's note on a small icon | `false` |
| `enableCellHelperIcon` | Shows each cell's note on a small icon | `false` |
| `enableHeaderTooltip`, `enableCellTooltip` | `false` turns that note off | `true` |

`tooltip: {}` is enough to show the full text of the cells in a narrow column. Tooltips take HTML, so clean text that people typed here too.

## Change the columns later

`grid.setColumns()` takes a new list and draws the table again. Use it for a menu where readers pick the columns, for example. The new list goes through the same `defaultColumnOptions` as the first one.

```js
grid.setColumns([{ field: "moon" }, { field: "diameter" }]);
```

## Common problems

| What you see | What to do |
| --- | --- |
| A column is missing | Its `field` isn't in the schema. Capitals and spaces count |
| Empty space to the right of the table | The columns are narrower than the grid. Use shares that add up to 100%, or call `sizeColumnsToFit()` |
| "undefined" stands over a group of columns | Name the group with `headerName`. `headerText` is for a single column |
| Tags such as `<b>` show as text | Use `type: "html"` with `template` instead of `formatter` |
| A style has no effect | Write its name as CSS does, such as `"font-weight"` |
| Numbers where you asked for bars | The field has no `type: "number"` in the schema |
| One width for all columns has no effect | `width` in `defaultColumnOptions` needs a `columns` list to work on |

## Related

```tiles
- [Sort, filter and search](/docs/fusiongrid/sort-filter-search) What readers can do with a column.
- [Options](/docs/fusiongrid/options) Rows, layout and pages.
- [Sparklines](/docs/charts/sparklines) Small charts for a table made without a grid.
```
