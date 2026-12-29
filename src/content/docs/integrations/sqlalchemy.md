---
title: FusionCharts with SQLAlchemy and FastAPI
line: Python answers, and the page draws
search: SQLAlchemy and FastAPI charts in Python
description: Query a database in Python with SQLAlchemy, let FastAPI check the answer, and draw two measures in one chart.
---

```integration sqlalchemy
```

SQLAlchemy reads the database, and FastAPI turns the result into an address your page can ask. Python stays on the server, and a few lines of JavaScript draw the answer. The chart shows size and growth together, each on an axis of its own.

The answers in this demo were saved from the project's own server.

## How the two work together

- `growth()` joins one table twice, once for each year.
- `response_model` defines the structure of a response. FastAPI checks every row against the definition before the response is sent.
- The page is plain React. The page requests an address and draws the rows in the response.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Data science:** results that a Python team publishes for other departments
- **Economics:** gross domestic product and growth rate by country
- **Banking:** loan volume and default rate by customer segment
- **Public health:** case numbers and their rate of change by region

## Related

```tiles
- [Load data from a database](/docs/data/from-a-database) The whole way from query to chart.
- [Multiple axes](/docs/charts/multi-axis) Measures with different units.
```
