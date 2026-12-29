---
title: Options
line: Every option in one place
search: Every FusionGrid option in one place
description: Every option of FusionGrid in one place, from columns and rows to pages, cards and what changes on a small screen.
---

This reference lists every option of FusionGrid, with what it does and what happens when you leave it out. If you are new to the grid, start with [Your first grid](/docs/fusiongrid/overview).

Pass the options as one object, the third argument of `new FusionGrid()`. Each option is optional, but the object isn't. With `{}` you get every field as a column 200 pixels wide, in a table that scrolls.

This grid uses options from four parts:

- `columns` picks the columns.
- `defaultColumnOptions` sets their width, and lets readers sort.
- `rowOptions` colors every second row.
- `pagination` splits the table into pages of eight. The number beside "items per page" offers the three sizes from its `options` list.

```js example grid title="World Cups by page" height=400
{
  schema: [
    { name: "Year" },
    { name: "Teams", type: "number" },
    { name: "Matches", type: "number" },
    { name: "Goals", type: "number" },
  ],
  data: [
    ["2026", 48, 104, 308], ["2022", 32, 64, 172], ["2018", 32, 64, 169], ["2014", 32, 64, 171],
    ["2010", 32, 64, 145], ["2006", 32, 64, 147], ["2002", 32, 64, 161], ["1998", 32, 64, 171],
    ["1994", 24, 52, 141], ["1990", 24, 52, 115], ["1986", 24, 52, 132], ["1982", 24, 52, 146],
    ["1978", 16, 38, 102], ["1974", 16, 38, 97], ["1970", 16, 32, 95], ["1966", 16, 32, 89],
  ],
  columns: [{ field: "Year" }, { field: "Teams" }, { field: "Matches" }, { field: "Goals" }],
  defaultColumnOptions: { width: "25%", sortable: true },
  rowOptions: {
    style: ({ rowIndex }) => (rowIndex % 2 ? { "background-color": "rgba(138, 110, 255, 0.08)" } : {}),
  },
  layout: { type: "row", density: "default" },
  pagination: {
    pageSize: { default: 8, options: [4, 8, 16] },
    showPages: { enable: true, showTotal: true },
    showRecordCount: true,
  },
}
```

## The parts of the options

| Option | What it holds |
| --- | --- |
| `columns` | The columns to show, in order |
| `defaultColumnOptions` | What every column has in common |
| `defaultColGroupOptions` | `headerClass` and `headerStyle` for every group title |
| `rowOptions` | Height, looks and selection of the rows |
| `layout` | Rows or cards, and how tight they sit |
| `pagination` | Pages |
| `viewports` | Different options for different screens |
| `events` | Functions to run, by [event](/docs/fusiongrid/events-and-methods) |

When two options set the same thing, the more specific one wins:

- A column's own `width` wins over the one in `defaultColumnOptions`.
- An option for one screen size wins over the one for all screens.

To change an option after the grid was drawn, call the method named after it, such as `grid.setLayout()`. [Events and methods](/docs/fusiongrid/events-and-methods#options) lists these methods.

## Columns

These options work on a single column and in `defaultColumnOptions`. [Columns](/docs/fusiongrid/columns) has examples.

| Option | What it does | If left out |
| --- | --- | --- |
| `field` | The name of the column in the data | Required |
| `headerText` | The title over the column | The field, with a capital |
| `type` | `string`, `number`, `datetime`, `html` or `chart` | The type in the schema |
| `width` | Pixels, or a share such as `"25%"` | `200` |
| `minWidth`, `maxWidth` | Limits for `sizeColumnsToFit()` | `50`, no limit |
| `formatter` | A function that returns the text to show | The value |
| `template` | A function that returns HTML, for the type `html` | None |
| `chartConfig` | How the bars look, for the type `chart` | Blue bars |
| `sortable` | `true`, or `{ enable, order, showSortIndicator }` | `false` |
| `searchable` | `true` puts a search box under the header | `false` |
| `filter` | `true`, or `{ enable, type: "conditional" }` | `false` |
| `tooltip` | Notes on hover, for the header and the cells | None |
| `hover` | `{ enable, class, style }` for the column under the mouse | Off |
| `style`, `class` | Looks of the header and the cells | None |
| `headerStyle`, `headerClass` | Looks of the header | None |
| `cellStyle`, `cellClass` | Looks of the cells | None |

`width` in `defaultColumnOptions` needs a `columns` list to work on.

## Rows

`rowOptions` applies to every row.

| Option in `rowOptions` | What it does | If left out |
| --- | --- | --- |
| `rowHeight` | Height of a row's text in pixels. The density adds space around it | `12` |
| `headerRowHeight` | The same for the header | `12` |
| `style`, `class` | Looks of a row, or a function that returns them | None |
| `hover` | `{ enable, class, style }` for the row under the mouse | On |
| `selection` | Lets readers [pick rows](/docs/fusiongrid/select-rows) | Off |
| `animateRows` | Rows glide to their new place after a sort | `false` |
| `animateRowsDuration` | How long that takes, in seconds | `1` |
| `forceDataStoreRefresh` | Shows [new rows](/docs/fusiongrid/update) without `refreshCells()` | `false` |

To treat some rows in another way, give `style` or `class` a function. The function gets `rowIndex` and `values`. The example at the top stripes its rows by `rowIndex`. This one colors rows by a value:

```js
{
  rowOptions: {
    style: ({ values }) => (values.Goals > 170 ? { "font-weight": 600 } : {}),
  },
}
```

### How high a row is

The height of a row is `rowHeight` plus the space that the density adds:

| `density` | Space it adds | A row, if `rowHeight` is left out |
| --- | --- | --- |
| `"compact"` | 16 pixels | 28 pixels |
| `"default"` | 20 pixels | 32 pixels |
| `"comfortable"` | 24 pixels | 36 pixels |

All rows have the same height, and long text ends in three dots. To show more text, make the column wider. A higher row doesn't show more.

## Layout

A grid shows your data as a table or as cards. Use a table when readers compare rows. Use cards on a narrow screen, or when each row stands for itself.

| Option in `layout` | What it does |
| --- | --- |
| `type` | `"row"` for a table, `"card"` for cards |
| `density` | `"compact"`, `"default"` or `"comfortable"` |
| `numCards` | How many cards are side by side. If left out, as many as fit |
| `cardTemplate` | A function that returns the HTML of a card |
| `autoHeight` | `true` makes the grid as tall as its rows, so it never scrolls |

### Show cards

A card lists each column with its value. Phones show cards unless you set another layout. Each card is about 270 pixels wide.

```js example grid title="The last six World Cups, as cards" height=330
{
  schema: [
    { name: "Year" },
    { name: "Teams", type: "number" },
    { name: "Matches", type: "number" },
    { name: "Goals", type: "number" },
  ],
  data: [
    ["2026", 48, 104, 308], ["2022", 32, 64, 172], ["2018", 32, 64, 169],
    ["2014", 32, 64, 171], ["2010", 32, 64, 145], ["2006", 32, 64, 147],
  ],
  layout: { type: "card" },
}
```

To decide what is on a card, add a `cardTemplate`. The function gets the row's `values` and its `recordIndex`, and returns HTML. The grid puts this HTML into the page as it is, so [clean any text that people typed](/docs/security/text-from-users#clean-the-text). This template shows the year in large type with the goals under it, three cards side by side:

```js
{
  layout: {
    type: "card",
    numCards: 3,
    cardTemplate: ({ values }) => `
      <div style="padding: 12px 0; line-height: 1.6">
        <b style="font-size: 20px">${values.Year}</b><br>
        ${values.Goals} goals
      </div>`,
  },
}
```

Cards have no headers, so readers can't sort or search them. If you offer that from [your own buttons](/docs/fusiongrid/events-and-methods#sort-search-and-export), turn on `pagination` as well. The grid then draws the right cards after each change.

### Let the page scroll instead of the grid

`autoHeight: true` makes the grid as tall as its rows, so the box needs no height. Use it for a short table inside an article. Leave it off for hundreds of rows, because the grid then draws all of them at once.

## Pages

`pagination: {}` turns pages on. Each page then holds as many rows as fit. Use pages for long tables, so that readers see how much there is and can find a place again.

| Option in `pagination` | What it does | If left out |
| --- | --- | --- |
| `enable` | Turns pages on or off | `true` |
| `pageSize` | `{ default, options }`. `options` lists the sizes to choose from | Rows that fit |
| `showPages` | `{ enable, showTotal, userInput }`. Writes the page as "2 of 5" and lets readers type one | Arrows alone |
| `showRecordCount` | Writes "Showing 1-8 of 16 items" | `false` |
| `showJumpToEndButtons` | Buttons for the first and last page | `false` |
| `showJumpToFirstPageButton`, `showJumpToLastPageButton` | One of the two alone | `false` |

This bar has everything on it:

```js
{
  pagination: {
    pageSize: { default: 10, options: [10, 25, 50] },
    showPages: { enable: true, showTotal: true, userInput: true },
    showJumpToEndButtons: true,
    showRecordCount: true,
  },
}
```

- The `default` size has to be one of the `options`. Without `options`, the size is fixed and readers can't choose.
- Searching and sorting cover every page, because all rows are in the browser from the start.

## Set options by screen size

The grid knows five screen sizes, and changes its layout with them:

| Name | Screen width | Layout |
| --- | --- | --- |
| `mobile` | Up to 550 pixels | Cards |
| `tablet-portrait` | 551 to 1023 | Compact rows |
| `tablet-landscape` | 1024 to 1199 | Compact rows |
| `desktop` | 1200 to 1399 | Rows |
| `large-desktop` | 1400 and more | Comfortable rows |

A `layout` in your options applies to all five. For a single one, name it under `viewports` and give it options of its own, with the widths it covers. Here a phone gets a table of two columns instead of cards. Keep `minScreenWidth` and `maxScreenWidth` in it, or the options apply to every screen:

```js
{
  viewports: {
    mobile: {
      minScreenWidth: 0,
      maxScreenWidth: 550,
      config: {
        columns: [{ field: "Year" }, { field: "Goals" }],
        layout: { type: "row" },
      },
    },
  },
}
```

You can add a screen size with a name of your own. Give it a `minScreenWidth` and a `maxScreenWidth`. Its `config` takes most of the same options, such as `columns` and `layout`.

```js
{
  viewports: {
    "wall-screen": {
      minScreenWidth: 2000,
      maxScreenWidth: 5000,
      config: { rowOptions: { rowHeight: 24 }, layout: { density: "comfortable" } },
    },
  },
}
```

On a phone or a tablet, the grid chooses again when the reader turns the device. On a computer it chooses once, when it is drawn. `grid.getCurrentViewport()` returns the one in use.

> [!NOTE]
> The grid measures the whole screen, not its own box. In a narrow sidebar on a wide screen, set the layout yourself.

## Common problems

| What you see | What to do |
| --- | --- |
| An option does nothing | Check which part it belongs to. `density` goes in `layout`, and `rowHeight` in `rowOptions` |
| `width` in `defaultColumnOptions` has no effect | Add a `columns` list |
| The grid shows cards on your phone | Set `layout: { type: "row" }` to keep the table |
| Another page size than your `default` | Add it to the list in `options` |
| The grid ignores a narrower window | On a computer, the screen size is read once. Call `grid.setLayout()` from your own code |

## Related

```tiles
- [Columns](/docs/fusiongrid/columns) Widths, formats, bars and colors, with examples.
- [Events and methods](/docs/fusiongrid/events-and-methods) Change these options on a grid that is on the page.
- [Your first grid](/docs/fusiongrid/overview) From install to a table on the page.
```
