---
title: FusionCharts with DuckDB
line: One query over 23,000 days in a plain file
search: DuckDB charts from one query on a file
description: Query a CSV file of 23,000 days with DuckDB and send the chart a few short lines. No import, and no database server to run.
---

```integration duckdb
```

DuckDB is an analytics database that runs inside your app and queries files where they are. This example reads 23,000 days from one CSV file and sends the page an average for each month, so a chart of several decades stays small.

The answers in this demo were saved from the project's own server.

## How the two work together

- `read_csv` uses the file as a table, so no import is necessary.
- The query reduces the days to one average for each month and decade. The page draws one line for each decade.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Climate research:** daily temperatures averaged by month and decade
- **Finance:** trade records in Parquet files without a data warehouse
- **Information technology:** server logs summarized by hour from plain files
- **Astronomy:** long observation series that are stored as CSV

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) Add the numbers up on the server.
- [CSV and spreadsheets](/docs/data/csv) Read a small file in the browser.
```
