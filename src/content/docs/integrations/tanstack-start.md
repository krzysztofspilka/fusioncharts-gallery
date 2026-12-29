---
title: FusionCharts with TanStack Start
line: The address picks the data, with types
search: TanStack Start charts with typed data
description: Pick a chart's data from the page address in TanStack Start, with TypeScript checking every route and every link to it.
---

```integration tanstack-start
```

TanStack Start is a full-stack React framework that checks routes and links with TypeScript. The page compares the address with the data before it loads, so a shared link never opens an empty chart.

## How the two work together

- `validateSearch` turns the address into a country that exists in the data.
- The loader receives that country, and TypeScript checks every link to it.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Statistics offices:** country pages that still open when an address contains an error
- **Software products:** reports with many links between charts
- **Travel:** destination pages with prices by month
- **Research:** data portals where every citation links to a valid chart

## Related

```tiles
- [React](/docs/frameworks/react) The component on the page.
- [TypeScript](/docs/advanced/typescript) Types for a chart and its data.
```
