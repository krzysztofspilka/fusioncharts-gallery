---
title: FusionCharts with Vite
line: The page opens first, the charts load after
search: Vite charts that load after the page
description: Keep FusionCharts out of your first bundle with Vite. The page opens right away, and the chart arrives a moment later.
---

```integration vite
```

Vite splits your code into files that load when the page needs them. This example loads the chart library with `import()`. Your readers can start on the text while the chart is still on its way.

## How the two work together

- `draw-chart.ts` loads FusionCharts with `import()`, so Vite keeps the library out of the first bundle.
- The slider changes only React state. The chart redraws from its new data.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Startups:** the first dashboard of a single-page application
- **Internal tools:** a reporting page where the controls appear before the chart
- **Mobile commerce:** sales pages for visitors on slow connections
- **Software teams:** a chart prototype that changes several times a day

## Related

```tiles
- [Bundle size](/docs/advanced/bundle-size) Load only the parts you draw with.
- [Performance](/docs/advanced/performance) Make a busy page faster.
```
