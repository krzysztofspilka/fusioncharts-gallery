---
title: FusionCharts with react-resizable-panels
line: Charts that refit when a divider moves
search: Resizable panels with charts that fit
description: Put charts in panels with dividers that readers can move. Each chart redraws to fit, with no resize code of your own.
---

```integration resizable-panels
```

react-resizable-panels splits a page into panels with dividers that move. A chart with a height of `100%` fills its panel and redraws as the panel changes, so its text stays sharp at every size.

## How the two work together

- Each chart has a height of `100%`, so the chart fills its panel.
- FusionCharts redraws a chart when its panel changes size, so no resize code is necessary.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Trading:** price and volume charts with an adjustable divider between them
- **Engineering:** sensor readings in panels sized for a wide monitor
- **Data analysis:** a workspace with a ranking above two detail charts
- **Network operations:** a traffic chart that fills most of the screen during an incident

## Related

```tiles
- [Size and responsive charts](/docs/customization/size) How a chart follows its box.
- [Layout and size](/docs/dashboards/layout) A grid that fits every screen.
```
