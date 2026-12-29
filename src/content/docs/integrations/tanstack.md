---
title: FusionCharts with TanStack
line: Query loads it, Table sorts it, the chart follows
search: TanStack Query and Table with live charts
description: Load chart data with TanStack Query and sort it with TanStack Table, so the table and the chart always show the same rows.
---

```integration tanstack
```

TanStack Query loads the data of a page and keeps it. TanStack Table sorts the rows and leaves the HTML to you. A chart beside them draws the rows in the order your reader picked in the table.

## How the two work together

- TanStack Query loads the data of one country and keeps it, so a return to that country is instant.
- `keepPreviousData` leaves the last chart on the screen while the next one loads.
- The chart draws the rows of TanStack Table in their sorted order.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Sales:** a sortable list of accounts with a chart in the same order
- **Energy:** output by year, with the exact figures in a table beside the chart
- **Logistics:** delivery times that stay loaded while a planner compares routes
- **Procurement:** suppliers that a buyer sorts by price or by volume

## Related

```tiles
- [React](/docs/frameworks/react) The component this example builds on.
- [Load data from a URL](/docs/data/from-a-url) Waiting texts and failed requests.
```
