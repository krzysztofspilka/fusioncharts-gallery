---
title: FusionCharts with MUI
line: One MUI theme for an app and its charts
search: MUI charts that share your app theme
description: Share one MUI theme between your app and its charts, so a new brand color reaches the buttons and the columns together.
---

```integration mui
```

MUI is a React component library that follows Material Design. Hand the palette of your theme to the chart once. A new brand color then changes the buttons and the columns together.

## How the two work together

- `tokens` maps the MUI palette to the variable names that the chart reads.
- The `sx` property of the card sets the variables, so any chart inside the card uses them.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Banking:** customer portals with charts in the colors of the bank
- **Insurance:** claims applications that combine long forms with charts
- **Healthcare:** administration screens where an MUI slider sets the period of a chart
- **Software vendors:** one product that is sold under several brands

## Related

```tiles
- [Create your own theme](/docs/themes/create-your-own) A theme for every chart you draw.
- [React](/docs/frameworks/react) The component inside the card.
```
