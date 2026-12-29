---
title: FusionCharts with tRPC
line: Call the server like a function, then draw
search: tRPC charts: call the server, then draw
description: Call a typed server function with tRPC and draw what it returns. The demo compares two years of solar power side by side.
---

```integration trpc
```

With tRPC, a page calls functions on your server as if they were local, and both sides share one set of types. The chart in this example asks one function for two years. A pair it has loaded before opens at once.

The answers in this demo were saved from the project's own server.

## How the two work together

- `compare` takes two years and checks them with Zod before the function runs.
- The page sends its requests through TanStack Query, so a pair of years that is already loaded appears at once.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Finance:** two reporting periods side by side for each cost center
- **Retail:** sales of the current season against an earlier one
- **Software:** product metrics where one repository holds the server and the page
- **Manufacturing:** output by plant before and after a process change

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) Rows for the function to return.
- [Multi-series](/docs/charts/multi-series) Two years in one chart.
```
