---
title: FusionCharts with TypeORM
line: Two classes in, a heat map out
search: TypeORM charts: from two classes to a map
description: Map two TypeScript classes to database tables with TypeORM, and fill a whole FusionCharts heat map from a single query.
---

```integration typeorm
```

TypeORM maps database tables to TypeScript classes. One query in this example fills a heat map, and compares every year with the best year of its country. You choose the color ranges, and the legend follows them.

The answers in this demo were saved from the project's own server.

## How the two work together

- `entities.ts` holds two classes, and TypeORM creates the tables from them.
- The query compares each year with the best year of its country. The page selects only the colors.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Hospitality:** occupancy by hotel and month
- **Retail:** visitors by store and weekday
- **Manufacturing:** downtime by machine and shift
- **Agriculture:** yields by field as a percentage of the best season

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) The whole way from query to chart.
- [Heat maps](/docs/charts/heat-map) Colors for a grid of numbers.
```
