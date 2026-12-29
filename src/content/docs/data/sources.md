---
title: Every data source
line: Find the guide for the data you have
search: Every data source you can chart from
description: Get data into a chart from a file, a spreadsheet, an API or a database. Find your source in the list, and try a live example of it.
---

FusionCharts draws a chart from an object with your numbers, and those numbers can come from nearly anywhere. Find your source in one of the tables below. Each link opens a guide with a live example, so you can try it on sample data and take the code.

FusionCharts reads JSON and XML by itself, as long as they have [the chart's own shape](/docs/data/format). For everything else, a few lines of your own code turn the data into that shape.

## Data the chart reads by itself

| You have | How it reaches the chart |
| --- | --- |
| [JSON](/docs/data/format#json-xml-or-an-address) | Pass the object as `dataSource` |
| [XML](/docs/data/format#json-xml-or-an-address) | Pass the text, with `dataFormat` set to `"xml"` |
| [The address of a finished file](/docs/data/from-a-url#let-the-chart-fetch-a-finished-file) | The chart fetches JSON or XML from it |
| [Values for the regions of a map](/docs/fusionmaps/data#what-goes-in-an-entry) | A list with an id and a number for each region |
| [Rows with dates](/docs/fusionstock/data-and-dates#the-rows) | A table with a schema, for FusionStock |

## Data that keeps coming

| You have | How it reaches the chart |
| --- | --- |
| [An address with the latest reading](/docs/interactivity/live-data#let-the-chart-ask-your-server) | The chart asks it again every few seconds |
| [Readings in your own code](/docs/interactivity/live-data#send-your-first-points) | You hand each one over with `feedData` |
| [A WebSocket](/docs/interactivity/live-data#send-points-from-a-websocket) | Each message becomes a point |
| [New rows for a long history](/docs/fusionstock/live-data#add-your-first-rows) | They join the time series on screen |

## Data from an API or a page

| You have | How it reaches the chart |
| --- | --- |
| [An API with its own field names](/docs/data/from-a-url#let-readers-pick-the-fields) | You map two fields to a label and a value |
| [An OData service](/docs/data/from-a-url#ask-an-odata-service) | You ask for the rows in the address |
| [An old JSONP service](/docs/data/from-a-url#read-an-older-jsonp-service) | A script hands the object to your page |
| [An HTML table](/docs/data/html-tables) | Your code reads its cells |
| [A GeoJSON file](/docs/fusionmaps/data#color-a-map-from-a-geojson-file) | You read the facts of each place |
| [A TopoJSON file](/docs/fusionmaps/data#read-a-topojson-file) | A small package turns it into GeoJSON first |

## Files and spreadsheets

| You have | How it reaches the chart |
| --- | --- |
| [A CSV file](/docs/data/csv#draw-a-chart-from-a-csv-file) | Your page fetches it and splits it into rows |
| [A file on your reader's computer](/docs/data/csv#let-the-reader-choose-a-file) | The browser reads it, and nothing is uploaded |
| [Cells copied from a spreadsheet](/docs/data/csv#let-the-reader-paste-cells) | Your page reads the clipboard on paste |
| [A Google Sheet](/docs/data/csv#read-a-google-sheet) | Google publishes it as CSV |
| [An Excel workbook](/docs/data/csv#read-an-excel-file) | You save it as CSV, or read it with a package |

## Databases and servers

| You have | How it reaches the chart |
| --- | --- |
| [A SQL database](/docs/data/from-a-database) | An endpoint on your server returns the rows as JSON |
| [A .NET server](/docs/dotnet/data-sources) | FusionCharts.NET reads SQL Server and files in C# |
| [An ORM such as Prisma or Drizzle](/docs/integrations) | The integrations show a running project for each |

## Related

```tiles
- [Data format](/docs/data/format) The shape of the object for each kind of chart.
- [Turn rows into series](/docs/data/from-rows) From flat rows to several lines or stacks.
- [Update the data](/docs/data/update) New numbers without a new chart.
```
