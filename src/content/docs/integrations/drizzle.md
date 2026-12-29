---
title: FusionCharts with Drizzle
line: SQL in TypeScript, drawn as a waterfall
search: Drizzle charts from SQL in TypeScript
description: Write SQL in TypeScript with Drizzle, let the database work out the change of each year, and draw it as a waterfall chart.
---

```integration drizzle
```

Drizzle queries read like SQL and are written in TypeScript. In this example the database does the arithmetic. It returns the change from one year to the next, and each change is a step of a waterfall chart.

The answers in this demo were saved from the project's own server.

## How the two work together

- `lag()` is a window function of the database. The function places each year beside the previous one.
- The first year has no earlier value, so that year becomes the first column of the chart.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Finance:** monthly changes in a cash balance
- **Energy:** annual gains and losses in solar output
- **Human resources:** the net change in headcount by quarter
- **Subscription services:** customers gained or lost each month

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) The whole way from query to chart.
- [Waterfall charts](/docs/charts/waterfall) Steps up and down to a total.
```
