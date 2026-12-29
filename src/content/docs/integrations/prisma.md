---
title: FusionCharts with Prisma
line: Related tables become a stacked chart
search: Prisma charts from related database tables
description: Turn related tables into a stacked column chart with Prisma. One query returns nested rows, and every region becomes a column.
---

```integration prisma
```

Prisma describes your tables in one schema file and gives every query full types. Its nested results fit a stacked chart: each region arrives with its countries and becomes one column.

The answers in this demo were saved from the project's own server.

## How the two work together

- `schema.prisma` links each region to its countries, and each country to its years.
- `regionsSince` requests all of them in one call. The page turns each region into a stacked column.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Sales:** revenue by region and country from related tables
- **Education:** enrollment by faculty and department
- **Logistics:** shipments by hub and carrier
- **Subscription services:** customers by plan and billing period

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) The whole way from query to chart.
- [Stacked charts](/docs/charts/stacked) Parts that add up to a total.
```
