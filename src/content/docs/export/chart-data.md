---
title: Export the data
line: Save the numbers behind a chart
search: Export the data of a chart to CSV or Excel
description: Save the numbers behind a chart as a CSV or Excel file, or read them as text in your own code to use somewhere else.
---

A chart can save its numbers as well as its picture. This page shows what a data file holds and how to change it. It also shows how to read the same numbers in your own code. Use it when readers want to calculate with the numbers or check one.

There are two formats. A CSV file is plain text that every spreadsheet can read, and an XLSX file is made for Excel.

Press "Show the CSV" to see the text that goes into the file, or open the menu to save a file.

```js example title="Sun in summer, wind in winter" height=360
{
  type: "mscolumn2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Germany's wind and solar power in 2025",
      xAxisName: "Month",
      numberSuffix: " TWh",
      exportEnabled: 1,
      exportFileName: "germany-2025",
      exportFormats: "CSV=Save as CSV|XLSX=Save for Excel",
    },
    categories: [{ category: [{ label: "January" }, { label: "April" }, { label: "July" }, { label: "October" }] }],
    dataset: [
      { seriesName: "Wind", data: [{ value: 15.7 }, { value: 6.9 }, { value: 7.7 }, { value: 16.6 }] },
      { seriesName: "Solar", data: [{ value: 1.6 }, { value: 9 }, { value: 9.1 }, { value: 3.6 }] },
    ],
  },
  actions: {
    "Show the CSV": (chart) => console.log(chart.getDataAsCSV()),
    "Save for Excel": (chart) => chart.exportChart({ exportFormat: "xlsx" }),
  },
}
```

`exportFormats` leaves only the two data formats in the menu. "Show the CSV" calls `getDataAsCSV`, which returns the text without making a file.

## Pick a format

| You want | Offer |
| --- | --- |
| A file that opens right in Excel, in every country | `XLSX` |
| A file another program can read | `CSV` |
| Numbers on the clipboard | [A copy button](#copy-the-numbers) |

Set `exportEnabled: 1` to get the menu. The Excel format needs a file of its own, and [Add Excel export](/docs/export/in-the-browser#add-excel-export) shows how to load it.

## What the file holds

This is the CSV file of the chart with Germany's wind and solar power:

```text title="germany-2025.csv"
"Month","Wind","Solar"
"January","15.7","1.6"
"April","6.9","9"
"July","7.7","9.1"
"October","16.6","3.6"
```

- **Rows and columns.** There is one row for each label, and one column for each series.
- **Names.** The first row has the names. The name of the first column is the `xAxisName`, or "Label" without one.
- **Numbers.** Every number is written as it is in your data, not as the chart shows it.
- **Hidden data.** The file has all the data, also the part a scroll chart doesn't show.
- **Missing values.** The cell stays empty.

Charts with another kind of data have other columns:

| Chart | Columns |
| --- | --- |
| Scatter | `Series`, `x`, `y` |
| Bubble | `Series`, `Name`, `x`, `y`, `z` |
| Candlestick | `Open`, `Close`, `High`, `Low`, `Volume` |
| Heat map | One column for each column of the map |
| Sankey | `from`, `to`, `value` |

A candlestick file has no dates. If your readers need them, [write the file yourself](#write-your-own-file).

## Save the numbers the way the chart writes them

By default, a cell holds the bare number, such as `15.7`. Set `exportDataFormattedVal` to `1`, and the cell holds `15.7 TWh`:

```js
chart: { numberSuffix: " TWh", exportEnabled: 1, exportDataFormattedVal: 1 }
```

> [!WARNING]
> A spreadsheet reads `15.7 TWh` as text and can't add it up. The chart may also shorten large numbers, so 1234.567 becomes `1.235K TWh`. Leave the setting out for people who want to calculate.

In a CSV file, each cell stands between double quotes. `exportDataQualifier` sets another sign, or an empty text for none.

## Copy the numbers

`getDataAsCSV` returns the text of the CSV file. This button puts it on the clipboard:

```js
document.getElementById("copy").addEventListener("click", () => {
  navigator.clipboard.writeText(chart.getDataAsCSV());
});
```

You can also send the text to your server. See [Export on your server](/docs/export/on-your-server#send-the-data).

## Write your own file

Write the file yourself if you need other columns, or another sign between the cells. Many European versions of Excel expect `;` there, and show a file with commas in one long column.

This function builds the file from your rows:

```js
function saveCsv(rows, name, separator = ";") {
  const cell = (value) => {
    const text = String(value ?? "");
    const safe = /^[=+@\-]/.test(text) && Number.isNaN(Number(text)) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const lines = rows.map((row) => row.map(cell).join(separator));
  const file = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv" });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

saveCsv(
  [
    ["Month", "Wind", "Solar"],
    ["January", 15.7, 1.6],
    ["April", 6.9, 9],
  ],
  "germany-2025",
);
```

It takes care of three problems:

- **Quotes in a text.** A `"` inside a cell is doubled, as spreadsheets expect.
- **Letters with accents.** The sign `\uFEFF` at the start tells Excel that the file is UTF-8.
- **Texts that look like formulas.** A text that starts with `=` gets a `'` in front, so that the spreadsheet doesn't run it.

## Show a table beside the chart

A table with the same numbers helps people who can't see the chart, and people who want one exact value. Build it from the data you gave the chart:

```js
const rows = dataSource.data.map(({ label, value }) => {
  const row = document.createElement("tr");
  for (const text of [label, chart.formatNumber(value)]) {
    row.append(Object.assign(document.createElement("td"), { textContent: text }));
  }
  return row;
});
document.querySelector("#numbers tbody").replaceChildren(...rows);
```

To keep the table up to date when the chart changes, see [Show the numbers in a table too](/docs/interactivity/change-a-chart#show-the-numbers-in-a-table-too). For a table people can sort and filter, use [FusionGrid](/docs/fusiongrid/overview).

## Common problems

| What you see | What to do |
| --- | --- |
| No Excel entry in the menu | Load the [file for Excel](/docs/export/in-the-browser#add-excel-export) |
| Everything is in one column | Your Excel expects `;` between cells. Offer XLSX, or [write the file yourself](#write-your-own-file) |
| Accents turn into odd signs | Excel didn't read the CSV as UTF-8. Offer XLSX, or [write the file yourself](#write-your-own-file) |
| A label with double quotes breaks a row | Labels go into the CSV as they are. Use XLSX for such data |
| A cell shows a result instead of a text | Spreadsheets run a CSV text that starts with `=`. Clean labels that come from your users |
| The numbers can't be added up | `exportDataFormattedVal` is on, so the numbers are text. Set it to `0` |

## Related

```tiles
- [Export in the browser](/docs/export/in-the-browser) Save the picture as well.
- [Export options](/docs/export/options) The menu, the file name and events.
- [CSV and spreadsheets](/docs/data/csv) The other way round, from a file into a chart.
- [FusionGrid export](/docs/fusiongrid/export) Save a table people have sorted and filtered.
```
