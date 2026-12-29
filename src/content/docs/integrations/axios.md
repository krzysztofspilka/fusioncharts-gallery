---
title: FusionCharts with Axios
line: One client loads the data for every chart
search: Axios charts with one client for the data
description: Load every chart through one Axios client, with the time limit and the error messages in one place instead of in each component.
---

```integration axios
```

Axios is an HTTP client for the browser and Node.js. Set the address and the time limit once, and every chart on the page loads its data the same way. When a request fails, the last chart stays on screen under a plain message.

## How the two work together

- `api.ts` sets the address and the time limit once, for every chart.
- An interceptor turns any failure into one plain sentence.
- The selection of another country cancels the request that is still pending.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Field services:** charts that stay readable on an unreliable connection
- **Financial services:** dashboards that load data from several internal APIs
- **Travel:** price charts that cancel the previous request when the route changes
- **Public sector:** pages that explain when an open data service is unavailable

## Related

```tiles
- [Load data from a URL](/docs/data/from-a-url) The same steps with plain fetch.
- [Messages](/docs/customization/messages) Word the chart's own texts.
```
