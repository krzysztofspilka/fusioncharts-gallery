---
title: CSV and spreadsheets
line: Draw a chart from a file
search: Make a chart from CSV, Excel or Sheets
description: Draw a chart from a CSV file, an Excel file or a Google Sheet, in the browser or while you build your site.
---

You have a table in a CSV file or a spreadsheet, and you want a chart of it. This page shows how to read the file with a few lines of JavaScript and hand its rows to FusionCharts.

A CSV file is a table written as text. Each line is a row, and a separator such as a comma stands between the cells. FusionCharts takes its data as [JavaScript objects](/docs/data/format), not as CSV, so your code reads the file first.

| Where the table is | Go to |
| --- | --- |
| A CSV file on your website | [Draw a chart from a CSV file](#draw-a-chart-from-a-csv-file) |
| A file on the reader's computer | [Let the reader choose a file](#let-the-reader-choose-a-file) |
| A CSV file in your project | [Read a CSV while you build](#read-a-csv-while-you-build) |
| An Excel workbook | [Read an Excel file](#read-an-excel-file) |
| A Google Sheet | [Read a Google Sheet](#read-a-google-sheet) |

The button under this chart reads a short CSV text. The text has decimal commas, such as `93,2` for 93.2, so a semicolon separates its cells.

```js example title="From CSV text to a chart" height=360
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "UK electricity from four sources in 2010",
      yAxisName: "Terawatt hours",
      yAxisMaxValue: 200,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0",
    },
    data: [
      { label: "Coal", value: 107.6 },
      { label: "Gas", value: 175.7 },
      { label: "Nuclear", value: 62.1 },
      { label: "Wind and solar", value: 10.3 },
    ],
  },
  actions: {
    "Read the CSV for 2025": (chart) => {
      const text = "Source;TWh\nCoal;0\nGas;93,2\nNuclear;35,9\nWind and solar;106,6";
      console.log(text);

      const [names, ...rows] = text.split("\n").map((line) => line.split(";"));
      chart.setJSONData({
        chart: { ...chart.getJSONData().chart, caption: "UK electricity from four sources in 2025" },
        data: rows.map(([label, number]) => ({ label, value: Number(number.replace(",", ".")) })),
      });
    },
  },
}
```

The code splits the text into lines and the lines into cells. The first line holds the names of the columns, so `[names, ...rows]` sets it apart. `Number` turns the text of a cell into a number, after `replace` has changed the comma into a dot.

Splitting works for a text you know. Real files also have quotes and empty cells, and the program below handles those.

## Draw a chart from a CSV file

You need a CSV file and a local web server, because a browser doesn't load modules or files from your disk. The three files below go in one folder.

1. Save your table as `peaks.csv`. In Excel or Google Sheets, export the sheet as CSV.
2. Save the two functions as `csv.js`.
3. Save the page as `index.html`. Change `Continent` and `Height` to the names of your own columns.
4. Open the page through your web server.

```text title="peaks.csv"
Continent,Peak,Height
Asia,Everest,"8,849"
South America,Aconcagua,"6,961"
North America,Denali,"6,190"
Africa,Kilimanjaro,"5,895"
Europe,Elbrus,"5,642"
Antarctica,Vinson,"4,892"
Oceania,Puncak Jaya,"4,884"
```

```js title="csv.js"
// CSV text in, a list of objects out: one object for each row, with the column names as keys.
export function parseCsv(text, separator = ",") {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const row = rows.at(-1);
    if (quoted && c === '"' && text[i + 1] === '"') row[row.length - 1] += text[++i];
    else if (c === '"') quoted = !quoted;
    else if (!quoted && c === separator) row.push("");
    else if (!quoted && c === "\n") rows.push([""]);
    else if (quoted || c !== "\r") row[row.length - 1] += c;
  }
  const [names, ...cells] = rows.filter((row) => row.some((cell) => cell.trim()));
  return cells.map((row) => Object.fromEntries(names.map((name, i) => [name.trim(), (row[i] ?? "").trim()])));
}

// "8,849" becomes 8849. With decimal "," the text "8.849,5" becomes 8849.5. An empty cell becomes null.
export function toNumber(text, decimal = ".") {
  const plain = (decimal === "," ? text.replaceAll(".", "").replace(",", ".") : text.replaceAll(",", "")).replace(/[\s$€£%]/g, "");
  return plain === "" || Number.isNaN(Number(plain)) ? null : Number(plain);
}
```

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Highest peaks</title>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.nova-light.js"></script>
  </head>
  <body>
    <div id="chart"></div>
    <script type="module">
      import { parseCsv, toNumber } from "./csv.js";

      const response = await fetch("peaks.csv");
      if (!response.ok) throw new Error(`The server answered ${response.status}`);
      const rows = parseCsv(await response.text());

      new FusionCharts({
        type: "bar2d",
        renderAt: "chart",
        width: "100%",
        height: 400,
        dataFormat: "json",
        dataSource: {
          chart: { theme: "nova-light", caption: "Highest peak on every continent", numberSuffix: " m", formatNumberScale: 0 },
          data: rows.map((row) => ({ label: row.Continent, value: toNumber(row.Height) })),
        },
      }).render();
    </script>
  </body>
</html>
```

You see a bar chart with seven bars, and the longest says Asia. If the page stays empty and the console says "Cannot read properties of undefined", a column name in the code differs from the one in the file. Add `console.log(rows[0])` to see the names your file has.

### Draw several columns

When each column of the file holds a series, take the names of the columns from the first row. In this code the first column is the label, and all others are numbers:

```js
const [label, ...series] = Object.keys(rows[0]);

const dataSource = {
  chart: { theme: "nova-light" },
  categories: [{ category: rows.map((row) => ({ label: row[label] })) }],
  dataset: series.map((name) => ({
    seriesName: name,
    data: rows.map((row) => ({ value: toNumber(row[name]) })),
  })),
};
```

Use it with a type for several series, such as `mscolumn2d`. If your file has one row for each number instead, [turn the rows into series](/docs/data/from-rows) first.

## Let the reader choose a file

A file input gives your code the file a reader picks. `file.text()` reads it in the browser, and nothing is sent to a server.

```html
<input type="file" id="file" accept=".csv,text/csv" />
```

```js
document.getElementById("file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;

  const rows = parseCsv(await file.text());
  const [label, value] = Object.keys(rows[0]);
  chart.setChartData({
    chart: { theme: "nova-light", caption: file.name },
    data: rows.map((row) => ({ label: row[label], value: toNumber(row[value]) })),
  }, "json");
});
```

`chart` is a chart you have drawn. The code takes the first column as labels and the second as values.

Text from a file you didn't write goes into the labels of your chart, so read [text from users](/docs/security/text-from-users) before you publish such a page.

Try it with a CSV or JSON file of your own. The file stays on your computer.

```source file-from-disk
```

## Let the reader paste cells

People often have the numbers in a spreadsheet that is already open. When they copy cells, the clipboard holds them as text with tabs in between, so the parser from this page can read them. Listen for the `paste` event:

```js
document.getElementById("paste").addEventListener("paste", (event) => {
  const text = event.clipboardData.getData("text/plain");
  const rows = parseCsv(text, "\t");
  const [label, value] = Object.keys(rows[0]);
  chart.setChartData({
    chart: { theme: "nova-light" },
    data: rows.map((row) => ({ label: row[label], value: toNumber(row[value]) })),
  }, "json");
});
```

Copy a few cells from a spreadsheet, headings included, and paste them into the box:

```source paste-from-a-spreadsheet
```

## Handle separators, quotes and empty cells

Programs write CSV in different ways. The functions `parseCsv` and `toNumber` from this page handle these cases:

| In the file | Example | What to do |
| --- | --- | --- |
| Another separator | `Gas;93,2` | `parseCsv(text, ";")` |
| Tabs between the cells | Text copied from a spreadsheet | `parseCsv(text, "\t")` |
| A separator inside a cell | `"Bonn, Germany",12` | Nothing. The quotes keep the cell together |
| A quote inside a cell | `"The ""big"" one",12` | Nothing. Two quotes become one |
| Thousands separators | `"8,849"` | `toNumber(text)` |
| Decimal commas | `8.849,5` | `toNumber(text, ",")` |
| A currency or percent sign | `$12.50` | `toNumber(text)` |
| An empty cell, or `n/a` | `Gas,` | `toNumber` returns `null`, and the chart leaves a [gap](/docs/data/missing-values) |

Always convert the numbers yourself. FusionCharts reads the text `"8,849"` as 8, because it stops at the comma.

Edit the CSV in this example or open another file. Then change the separator, the encoding or the decimal comma, and the Code tab writes the matching code.

```source csv
```

### Fix wrong letters

If `Kraków` shows as `Krak�w`, the file isn't in UTF-8, the encoding browsers expect. Export it again as "CSV UTF-8". If you can't, decode the file with the encoding it has:

```js
const bytes = await response.arrayBuffer();
const text = new TextDecoder("windows-1250").decode(bytes);
```

`windows-1250` is common for files from Central Europe, and `windows-1252` for files from Western Europe.

### Turn dates into labels

A category chart shows the text you give it. Change `2025-03` into a short label in your code:

```js
const month = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

month.format(new Date("2025-03")); // "Mar 2025"
```

`new Date` reads dates written as year, month and day reliably. For another order, such as `31/12/2025`, split the text and build the date yourself.

[FusionStock](/docs/fusionstock/overview) needs no labels. It reads the date text as it is, once you give its [format](/docs/fusionstock/data-and-dates) in the schema.

## Read a CSV while you build

When the file is part of your project, turn it into JSON before you publish. The page then loads finished data, and a broken file stops your build instead of your page.

```js title="build-data.mjs"
import { readFile, writeFile } from "node:fs/promises";
import { parseCsv, toNumber } from "./csv.js";

const text = await readFile("peaks.csv", "utf8");
const data = parseCsv(text).map((row) => ({ label: row.Continent, value: toNumber(row.Height) }));

if (data.some(({ value }) => value === null)) throw new Error("peaks.csv has a row without a number");
await writeFile("peaks.json", JSON.stringify(data));
console.log(`${data.length} rows saved`);
```

Run it with `node build-data.mjs`. It prints `7 rows saved`, and `peaks.json` holds a list you can use as `data`.

If your project has no `"type": "module"` in its `package.json`, rename `csv.js` to `csv.mjs`, and change the import to match.

## Read an Excel file

An `.xlsx` file is a zip archive, not text, so `parseCsv` can't read it. You have two ways:

- **Save the sheet as CSV.** In Excel, choose Save As and the type "CSV UTF-8". This is the shorter way for a file you own.
- **Read the workbook with a package.** This suits a page where readers bring their own files.

[read-excel-file](https://www.npmjs.com/package/read-excel-file) is a package with an MIT license. It returns the rows as lists, and numbers as numbers:

```js
import { readSheet } from "read-excel-file/browser";

const [names, ...rows] = await readSheet(file);
const data = rows.map(([label, value]) => ({ label: String(label), value }));
```

`file` comes from a file input, as above. In Node.js, import from `read-excel-file/node` and pass the path of the file.

## Read a Google Sheet

Google can publish a sheet as CSV at an address of its own. Your page reads that address like any other CSV file.

> [!WARNING]
> Anyone who has the address can read a published sheet. Publish a sheet that holds the numbers of the chart and nothing else.

1. In Google Sheets, open File, then Share, then **Publish to web**.
2. Choose the sheet with your table, not the entire document.
3. Choose **Comma-separated values (.csv)** as the format, and publish.
4. Copy the address and use it in `fetch` in place of `peaks.csv`.

```js
const response = await fetch("https://docs.google.com/spreadsheets/d/e/PUBLISHED_ID/pub?output=csv");
const rows = parseCsv(await response.text());
```

The chart shows the numbers of the sheet each time the page loads. After a change in the sheet, [Google needs a few minutes](https://support.google.com/docs/answer/183965) to update the published copy. Published cells look as they do in the sheet, so `12,400` arrives in quotes and needs `toNumber`.

An administrator can turn publishing off for a company account. Then read the sheet on your own server.

This chart reads a saved copy of what a published sheet returns. Pick the column to draw:

```source google-sheets-published
```

## Use a parser for files you don't know

`parseCsv` needs to know the separator, and it reads the whole file at once. If your page takes any file a reader brings, use [Papa Parse](https://www.papaparse.com/docs), a CSV parser with an MIT license. It finds the separator itself, reports broken rows, and can read a large file in a worker, so that the page keeps responding.

```js
import Papa from "papaparse";

const { data: rows, errors } = Papa.parse(text, { header: true, skipEmptyLines: true });
```

`rows` has the same form as the result of `parseCsv`, so the rest of your code stays the same. Keep `toNumber`, because Papa Parse returns text too.

## Common problems

| What you see | What to do |
| --- | --- |
| "Cannot read properties of undefined" in the console | Log `rows[0]`. If it holds one long name, the separator is wrong, so try `";"` or `"\t"`. If not, compare its names with those in your code |
| "No data to display." | The file has a row of names and nothing below it |
| Every bar is far too short | The numbers are still text such as `"8,849"`. Use `toNumber` |
| `�` in the labels | The file isn't UTF-8. [Fix wrong letters](#fix-wrong-letters) |
| A CORS error in the console | The file is on another domain that doesn't allow yours. Host a copy on your own site |
| An error page is read as data | Check `response.ok` before you read the text |

## Related

```tiles
- [Turn rows into series](/docs/data/from-rows) Group, sort and total the rows you read.
- [Load data from a URL](/docs/data/from-a-url) Show a message while the file loads.
- [Missing values](/docs/data/missing-values) What a chart does with an empty cell.
- [Every data source](/docs/data/sources) Find the guide for your format.
```
