---
title: FusionCharts with nuqs
line: A chart view to share as a link
search: nuqs charts: share a view as a link
description: Keep the whole view of a chart in the page address with nuqs, so a copied link opens the chart just as you left it.
---

```integration nuqs
```

nuqs stores React state in the address of the page. Put the view of a chart there, and a copied link opens the same chart for everyone. A value that isn't allowed falls back to its default, so old links still work.

## How the two work together

- The address of the page holds the whole view, with types and defaults.
- A value that is not allowed falls back to its default, so an old link still opens a chart.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Finance:** a filtered report that a colleague opens from a message
- **Customer support:** a link to the exact view a customer sees
- **Sales:** a saved view for each region
- **Journalism:** a chart that opens on the figures an article quotes

## Related

```tiles
- [Change a chart in code](/docs/interactivity/change-a-chart) From a new value to a new drawing.
- [React](/docs/frameworks/react) The component this example builds on.
```
