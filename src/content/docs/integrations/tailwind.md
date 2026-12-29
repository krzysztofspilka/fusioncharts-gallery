---
title: FusionCharts with Tailwind CSS
line: Chart colors and fonts from Tailwind classes
search: Tailwind CSS charts in your own colors
description: Color your charts with Tailwind CSS classes. A chart takes its colors and font from the card around it, so there is no second theme.
---

```integration tailwind
```

Tailwind CSS sets a design with short class names in your markup. The chart reads its colors and its font from the card it sits in. Change a class on the card, and the chart changes with it.

## How the two work together

- The classes of the card set `--chart-1` and the colors after it from the Tailwind palette.
- The chart reads the colors and the font from the card that contains it.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Software products:** usage charts that match the rest of the interface
- **Design agencies:** one chart component in the brand colors of each client
- **E-commerce:** a campaign page with a separate look for each season
- **Startups:** an internal dashboard without a custom style sheet

## Related

```tiles
- [Colors](/docs/customization/colors) Every way to color a chart.
- [Create your own theme](/docs/themes/create-your-own) One look for every chart.
```
