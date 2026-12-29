---
title: FusionCharts with Hono
line: The page knows the type of every answer
search: Hono charts with answers typed end to end
description: Feed a chart from a typed Hono server, so a renamed field shows up in your editor and never on the page your readers see.
---

```integration hono
```

Hono is a small web framework for Node.js and edge platforms. The page gets a client that knows the types of your server, so the editor marks a wrong field name long before a chart asks for it.

The answers in this demo were saved from the project's own server.

## How the two work together

- `validator` checks the year in the address, so an invalid year returns a clear error.
- `hc` creates a client from the type of the server. The page imports that type and no server code.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Media:** chart data from a server location close to the reader
- **Internet of Things:** a small service between devices and a status page
- **E-commerce:** order totals by sales channel from an edge function
- **Telecommunications:** stacked traffic by service for a selected period

## Related

```tiles
- [Load data from a URL](/docs/data/from-a-url) Waiting texts and failed requests.
- [Load data from a database](/docs/data/from-a-database) Rows for the server to send.
```
