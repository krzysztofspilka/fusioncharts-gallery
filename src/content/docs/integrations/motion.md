---
title: FusionCharts with Motion
line: A small tile grows into a full chart
search: Motion charts: a tile that grows in place
description: Open a small tile into a full chart with Motion. Both sizes draw the same data, so readers keep their place on the page.
---

```integration motion
```

Motion animates React components from one state to the next. In this example a tile with a plain line grows into a panel with the full chart. People who ask their device for less motion get it without the movement.

## How the two work together

- The tile and the full view share one `layoutId`, so Motion changes one into the other.
- The large chart draws after the panel has settled, which keeps the movement smooth.
- `MotionConfig` respects the setting of readers who prefer less motion.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Investment:** a watchlist where each tile expands into the price history
- **Retail:** store tiles that open the sales of one branch
- **Executive reporting:** a page of key figures that open in place for detail
- **Telecommunications:** region tiles that expand into network traffic by hour

## Related

```tiles
- [Animation](/docs/customization/animation) The chart's own movement.
- [Key numbers and gauges](/docs/dashboards/key-numbers) Small tiles that say a lot.
```
