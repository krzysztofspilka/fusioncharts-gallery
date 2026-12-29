---
title: FusionCharts with NestJS
line: One app serves the numbers and the page
search: NestJS charts from your own controller
description: Serve the numbers and the page from one NestJS app: a service picks the rows, and a small React page draws them as a chart.
---

```integration nestjs
```

NestJS is a Node.js framework that gives every feature a module of its own. In this example, one app answers with the numbers and also serves the page that draws them. That suits an internal tool you want to deploy as one piece.

The answers in this demo were saved from the project's own server.

## How the two work together

- `solar.service.ts` selects the year and sorts the countries. In a real project, replace the sample data there with a database call.
- `ParseIntPipe` checks the year before the service receives it, so an invalid year returns a clear error.
- The page imports the type of the service, so the server and the chart use the same names.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Manufacturing:** a Pareto chart of defects by cause from a quality system
- **Banking:** internal reports from a service that validates every request
- **Retail:** product lines ranked by revenue from an order database
- **Telecommunications:** a large back end with a separate module for each report

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) Put a query behind the service.
- [React](/docs/frameworks/react) The chart on the page.
```
