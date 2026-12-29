---
title: FusionCharts with Zustand
line: One click filters four charts
search: Zustand charts: one click filters all four
description: Let the charts of a React dashboard filter each other. They share one small Zustand store, so a click on one changes them all.
---

```integration zustand
```

Zustand keeps values that any part of a React page can read and change. Give your charts one store, and a click on a bar filters all the others. The charts are the filters, so the page needs no menus.

## How the two work together

- `store.ts` holds the selected country and year.
- Each chart reads the store directly, so no props pass between the charts.
- `onSelect` turns a click on a chart into a change to the store.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Sales:** a regional dashboard where a selected bar filters every other chart
- **Quality management:** defects by plant and month in four linked views
- **Marketing:** campaign results that analysts filter without a separate form
- **Human resources:** headcount by department with the history of the selected one

## Related

```tiles
- [Connect the charts](/docs/dashboards/connect-charts) The same idea without a library.
- [Events](/docs/interactivity/events) What a chart tells you about a click.
```
