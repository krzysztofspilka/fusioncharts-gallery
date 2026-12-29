---
title: FusionCharts with SolidJS
line: Press play, and the bars race through the years
search: SolidJS charts that follow your signals
description: Draw a chart in SolidJS without a wrapper. Create it once, then hand it new data. The demo races bars through the years.
---

```integration solidjs
```

SolidJS updates only the parts of a page that change, and a chart fits that well. You create it once and pass it new data from then on. Press play in the demo to watch the bars race through the years.

## How the two work together

- `FusionChart.tsx` creates the chart once and keeps it. A second effect supplies new data.
- `createMemo` sorts the countries for the selected year. The play button changes only that year.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Journalism:** an animated ranking of countries over several decades
- **Sports:** the points of each team as a season advances
- **Broadcasting:** vote counts that change during a live program
- **Education:** population growth by continent as an animation

## Related

```tiles
- [Update the data](/docs/data/update) New numbers without a new chart.
- [JavaScript](/docs/frameworks/javascript) FusionCharts without a framework.
```
