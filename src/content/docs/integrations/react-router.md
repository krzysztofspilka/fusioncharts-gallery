---
title: FusionCharts with React Router
line: A loader for each route feeds its chart
search: React Router charts fed by a route loader
description: Give every chart an address of its own with React Router. A loader fetches the data of that route before the page opens.
---

```integration react-router
```

React Router can load the data of a route before its page opens. Give each country a route, and people can link straight to its chart. The Back button returns to the one before.

## How the two work together

- The `loader` runs on the server, so the browser receives one country and not the whole file.
- Each country has its own address, and the back button returns to the previous chart.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Real estate:** a page with price trends for each city
- **Retail:** the sales history of every store under its own address
- **Sports:** a statistics page for each team in a league
- **Education:** results by school on pages that parents can bookmark

## Related

```tiles
- [React](/docs/frameworks/react) The component on every route.
- [Load data from a URL](/docs/data/from-a-url) What the loader does, step by step.
```
