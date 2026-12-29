---
title: FusionCharts with next-themes
line: Charts that turn dark along with the page
search: next-themes charts in light and dark
description: Switch a Next.js page between light and dark with next-themes, and let the charts follow without theme code of their own.
---

```integration next-themes
```

next-themes gives a React app a light and a dark theme and remembers what each reader chose. The chart notices when the page changes and takes the new colors, so its component holds no theme code.

## How the two work together

- next-themes puts a class on the page, and the page colors change with the class.
- The chart detects the change and takes the new colors. `SolarChart.tsx` contains no theme code.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Operations:** monitoring pages for control rooms with low light
- **Publishing:** articles with charts that follow the theme of the reader
- **Developer tools:** usage dashboards with a dark theme by default
- **Healthcare:** ward statistics for day and night shifts

## Related

```tiles
- [Use a theme](/docs/themes/overview) The themes that come with FusionCharts.
- [Next.js](/docs/frameworks/nextjs) Charts in a Next.js app.
```
