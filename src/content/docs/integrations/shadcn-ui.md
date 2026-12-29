---
title: FusionCharts with shadcn/ui
line: Gauges and heat maps inside shadcn/ui cards
search: shadcn/ui charts, gauges and heat maps
description: Place gauges and heat maps inside shadcn/ui cards. The charts read the same color variables as your components, light and dark.
---

```integration shadcn-ui
```

The components of shadcn/ui live in your own code and take their colors from CSS variables. The charts read the same variables, so a gauge in a card matches the rest of your page in both themes.

## How the two work together

- shadcn/ui names its colors with variables such as `--card` and `--chart-1`. The chart reads the same variables, so it matches light and dark themes.
- Each chart is inside a plain `CardContent`, and the theme needs no configuration.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Energy:** a card with the output history beside a card with a growth gauge
- **Human resources:** a heat map of absences in an administration panel
- **Finance:** an account overview with a gauge for the used budget
- **Software:** an analytics page where the team owns the code of every card

## Related

```tiles
- [Angular gauge](/docs/gauges/angular) A needle on a dial.
- [Heat maps](/docs/charts/heat-map) Colors for a grid of numbers.
```
