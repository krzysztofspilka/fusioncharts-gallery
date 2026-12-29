---
title: FusionCharts with Astro
line: A static page with one live chart
search: Astro charts on a fast, static page
description: Put an interactive chart on a static Astro page. The text ships as plain HTML, and only the chart loads JavaScript.
---

```integration astro
```

Astro sends pages as plain HTML and adds JavaScript only where a component needs it. That suits an article with a chart in it. The text is there at once, and the chart wakes up when your reader scrolls to it.

## How the two work together

- The heading and the figure are plain HTML, written when the site is built.
- `client:visible` loads the chart when it scrolls into view.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Documentation:** technical guides with an interactive example
- **Publishing:** long articles with a chart near the end
- **Marketing:** product pages with strict loading time targets
- **Research institutes:** reports with mostly text and one interactive chart

## Related

```tiles
- [Server rendering](/docs/advanced/server-rendering) Why a chart draws in the browser.
- [React](/docs/frameworks/react) The component inside the island.
```
