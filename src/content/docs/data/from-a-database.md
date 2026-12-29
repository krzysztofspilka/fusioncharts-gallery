---
title: Load data from a database
line: From a SQL query to a chart
search: Make a chart from a SQL database query
description: Turn a SQL query into a chart, with a small endpoint that returns rows as JSON and a page that draws them.
---

This page shows how to draw the result of a database query as a chart. You write the query, an endpoint that returns its rows as JSON, and the code that draws them. A small sample database comes with it, so you can follow along before you use your own.

A chart runs in the browser, and a browser can't open your database. A program on your server sits between the two, which also keeps the password of the database out of the page. The data takes this path:

1. **The query** adds up the rows and returns a few numbers.
2. **The endpoint** runs the query and returns the result as JSON. An endpoint is an address on your server that answers with data instead of a page.
3. **The page** fetches the JSON and draws it as a chart.

This is the chart you get. The database counts one row for each rocket launch, and the page receives seven rows.

```js example title="Rocket launches to orbit, by year" height=380 try="Chart = type: column2d|bar2d|area2d"
{
  type: "column2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Rocket launches to orbit, by year",
      showValues: 1,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
    },
    data: [
      { label: "2019", value: 102 },
      { label: "2020", value: 114 },
      { label: "2021", value: 146 },
      { label: "2022", value: 186 },
      { label: "2023", value: 223 },
      { label: "2024", value: 262 },
      { label: "2025", value: 329 },
    ],
  },
}
```

The buttons change the type of the chart. These types all take [the same shape of data](/docs/data/format#one-series).

## Choose where the chart gets its rows

This page builds an endpoint, which fits most apps. A page that your server writes anyway can hold the rows itself.

| | An endpoint | Rows written into the page |
| --- | --- | --- |
| How it works | The page loads first, then asks for the rows | The server puts the rows into the HTML it sends |
| Good for | Apps, filters and data that changes while the page is open | Reports and pages your server writes anyway |
| A new period or filter | A new request, on the same page | A new page |

To write the rows into the page, see the guide for [PHP](/docs/frameworks/php), [Django](/docs/frameworks/django) or [Ruby on Rails](/docs/frameworks/ruby-on-rails). Each one also shows how to put the rows into the HTML safely.

## Before you start

- **A database.** Use your own, or make the sample below.
- **Node.js or Python** for the endpoint. Any other language with a database driver works too.
- **A page that can draw a chart.** If you don't have one, start with the [quick start](/docs/getting-started/quick-start).

### Make a database to try

Skip this step if you have a table of your own. The sample uses SQLite, which keeps a whole database in one file and needs no server.

1. Save these lines as `launches.sql`.
2. Run `sqlite3 launches.db < launches.sql` in a terminal.

```sql title="launches.sql"
CREATE TABLE launches (id INTEGER PRIMARY KEY, year INTEGER NOT NULL);
CREATE INDEX launches_by_year ON launches (year);

WITH RECURSIVE
  totals(year, total) AS (
    VALUES (2019, 102), (2020, 114), (2021, 146), (2022, 186), (2023, 223), (2024, 262), (2025, 329)
  ),
  number(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM number WHERE n < 329)
INSERT INTO launches (year)
SELECT year FROM totals JOIN number ON n <= total;
```

You get a file called `launches.db`, with one row for each launch, 1,362 in all. The index on `year` lets the database find the rows of one year without reading the whole table.

## 1. Let the database add things up

Ask for one row for each column of the chart. The database does the counting, and the page downloads only the result.

```sql
SELECT year, COUNT(*) AS launches
FROM launches
WHERE year >= 2019
GROUP BY year
ORDER BY year;
```

- `GROUP BY` decides what a column of the chart stands for.
- `COUNT` gives its height. For amounts, use `SUM(amount)` or `AVG(amount)`.
- `ORDER BY` puts the columns in order.

For a chart of the biggest ten, sort by the number and stop early:

```sql
SELECT country, SUM(amount) AS total
FROM orders
GROUP BY country
ORDER BY total DESC
LIMIT 10;
```

### Group dates by month

If your table holds full dates and the chart needs one value a month, cut each date down to its month and group by the result. Every database has its own function for that:

| Database | The month of a date, such as `2026-04` |
| --- | --- |
| PostgreSQL | `to_char(day, 'YYYY-MM')` |
| MySQL and MariaDB | `DATE_FORMAT(day, '%Y-%m')` |
| SQL Server | `FORMAT(day, 'yyyy-MM')` |
| SQLite | `strftime('%Y-%m', day)` |

With the year first, the text sorts in the order of time. Turn it into a label such as "Apr" after sorting.

## 2. Return the rows as JSON

Both of these programs run without installing a package. The one for Node.js uses `node:sqlite`, which comes with recent versions.

```js title="server.js" tab="Node.js"
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";

const database = new DatabaseSync("launches.db");
const byYear = database.prepare("SELECT year, COUNT(*) AS launches FROM launches WHERE year >= ? GROUP BY year ORDER BY year");

createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname !== "/api/launches") return response.writeHead(404).end();

  const since = Number(url.searchParams.get("since") ?? 2019);
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(byYear.all(since)));
}).listen(3000);
```

```python title="server.py" tab="Python"
import json
import sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse

BY_YEAR = "SELECT year, COUNT(*) AS launches FROM launches WHERE year >= ? GROUP BY year ORDER BY year"


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        if url.path != "/api/launches":
            return self.send_error(404)
        since = int(parse_qs(url.query).get("since", ["2019"])[0])
        with sqlite3.connect("launches.db") as database:
            database.row_factory = sqlite3.Row
            rows = [dict(row) for row in database.execute(BY_YEAR, (since,))]
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(rows).encode())


HTTPServer(("", 3000), Handler).serve_forever()
```

Start the program with `node server.js` or `python3 server.py`, and open `http://localhost:3000/api/launches?since=2023`. You should see three rows. Check this before you turn to the chart, because a chart can't draw what the endpoint doesn't return.

The number after `since=` comes from the page, so the reader can choose the period. It reaches the query as a separate value, in the place of the `?`.

> [!WARNING]
> Never build a query by joining text from the address into it. Pass values separately, like the `?` above. Otherwise anyone can run their own SQL on your database.

A database server such as PostgreSQL asks for a user and a password. Keep both in environment variables, and give that user only the right to read.

The docs menu has a guide for most server languages under Servers, such as [Java](/docs/frameworks/java) and [ASP.NET](/docs/frameworks/aspnet).

## 3. Draw the rows

The page gets `[{ "year": 2019, "launches": 102 }, ...]` and turns each row into a column. A label must be text, so the year goes through `String()`.

```js
const response = await fetch("/api/launches?since=2019");
const rows = await response.json();

new FusionCharts({
  type: "column2d",
  renderAt: "chart",
  width: "100%",
  height: 400,
  dataFormat: "json",
  dataSource: {
    chart: { theme: "nova-light", caption: "Rocket launches to orbit, by year" },
    data: rows.map((row) => ({ label: String(row.year), value: row.launches })),
  },
}).render();
```

You should see seven columns, one for each year. [Load data from a URL](/docs/data/from-a-url#fetch-then-draw) has the same step as a whole program for each framework, with messages for loading and errors.

The address `/api/launches` has no host in it, so the page asks the server it came from. During development, the page often comes from another port. Then tell your development server to pass such requests on. With Vite, that is one setting:

```js title="vite.config.js"
export default {
  server: { proxy: { "/api": "http://localhost:3000" } },
};
```

## Get several series from one query

Group by two columns, and you get one row for each pair:

```sql
SELECT year, country, COUNT(*) AS total
FROM launches
GROUP BY year, country
ORDER BY year, country;
```

[Data format](/docs/data/format#turn-database-rows-into-a-chart) has the code that turns such rows into `categories` and `dataset`. [Turn rows into series](/docs/data/from-rows) explains it.

## Fill the months without rows

A query returns no row for a month in which nothing happened, so that month is missing from the axis. Readers then see March next to June. To fill the holes, go through the full list of months in your code instead of the rows:

```js
// rows: [{ month: "2026-01", total: 5 }, { month: "2026-04", total: 7 }]
const totals = new Map(rows.map((row) => [row.month, row.total]));
const months = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`);

const data = months.map((month) => ({ label: month, value: totals.get(month) ?? 0 }));
```

- **Use `0`** when no row means that nothing happened, such as a month without orders.
- **Leave `value` out** when no row means that nobody measured. [Missing values](/docs/data/missing-values) shows the difference on a chart.

## Show the rows behind a column

To show the rows behind a total, let a click fetch them. The event gives you the label of the column, and the label goes into the address of the next request:

```js
events: {
  async dataPlotClick(event, args) {
    const response = await fetch(`/api/launches/${encodeURIComponent(args.categoryLabel)}`);
    showTable(await response.json());
  },
},
```

`showTable` stands for your own function, which could fill a table. To open a second chart in the place of the first, see [drill-down](/docs/interactivity/drill-down).

## Make the page load faster

- **Add up in the query**, not in the page. A hundred thousand rows are slow to send, even if the chart shows twelve columns.
- **Put an index** on the columns in `WHERE` and `GROUP BY`.
- **Let the browser keep the answer** if the numbers change once a day. The header `Cache-Control: max-age=3600` keeps it for an hour.
- **Run heavy queries ahead of time.** Write the result to a small table every night, and let the endpoint read that one.

## Common problems

| What you see | What to do |
| --- | --- |
| A month is missing from the axis | The query had no rows for it. [Fill the months without rows](#fill-the-months-without-rows) |
| The columns are in a random order | Add `ORDER BY` to the query. The chart keeps the order of the rows |
| April comes before January | The rows are sorted by the name of the month. Sort by the date, then make the label |
| Labels are missing | A year from a database is a number, and labels must be text. Wrap it in `String()` |
| A sum in your code joins the numbers as text | Some drivers return decimals as text, such as `"1200.50"`. Turn them into numbers with `Number()` first |
| The page is slow | Thousands of points don't fit on a normal axis. Group them by day or month, or use a [FusionStock chart](/docs/fusionstock/overview) |
| The chart shows yesterday's numbers | The browser or a server in between kept the last answer. Send a shorter `max-age`, or `Cache-Control: no-store` |
| Everyone can read the data | An endpoint is as public as any page. Check who is asking before you answer |

## Related

```tiles
- [Load data from a URL](/docs/data/from-a-url) Loading and error messages, in every framework.
- [Data format](/docs/data/format) The shape each kind of chart needs.
- [Live data](/docs/interactivity/live-data) Send new rows to a chart on the page.
- [Drill-down](/docs/interactivity/drill-down) From a total to what is behind it.
```
