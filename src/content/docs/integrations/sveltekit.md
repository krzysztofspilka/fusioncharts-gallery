---
title: FusionCharts with SvelteKit
line: One small Svelte component for every chart
search: SvelteKit charts with data on first load
description: Draw charts in SvelteKit with one small component, and keep the chosen year in the address so a link opens the same chart.
---

```integration sveltekit
```

SvelteKit loads the data of each page before it opens. This example keeps the chosen year in the address, so anyone who opens the link sees the same chart. One small component draws every chart type.

## How the two work together

- `Chart.svelte` draws inside an attachment, which runs only in the browser.
- The `load` function reads the year from the address and passes the data to the chart.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Journalism:** results of one election year under a permanent link
- **Government:** annual statistics with an address for each year
- **Sports:** season tables that supporters share
- **Nonprofits:** yearly donation reports on a public website

## Related

```tiles
- [Svelte](/docs/frameworks/svelte) Charts in Svelte with the official component.
- [Server rendering](/docs/advanced/server-rendering) Keep the chart out of the server's work.
```
