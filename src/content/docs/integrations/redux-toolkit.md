---
title: FusionCharts with Redux Toolkit
line: Cross-filtering from a single slice
search: Redux Toolkit charts that filter together
description: Cross-filter a page of charts with Redux Toolkit. Each click is a named action, so you can see how a reader got to a view.
---

```integration redux-toolkit
```

Redux Toolkit is the official way to write Redux. Keep the selection in one slice, and a click on any chart becomes an action that filters the others. When someone reports a problem, the list of actions shows how they got there.

## How the two work together

- One slice holds the selection, with an action for the country and another for the year.
- Each chart selects the values it needs and dispatches an action when a user clicks it.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Banking:** risk dashboards where a team must trace every filter change
- **Insurance:** claims analysis in an application that already uses Redux
- **Healthcare:** patient flow charts in a product with a long support period
- **Logistics:** a control page where many charts share one selection

## Related

```tiles
- [Connect the charts](/docs/dashboards/connect-charts) The same idea without a library.
- [Events](/docs/interactivity/events) What a chart tells you about a click.
```
