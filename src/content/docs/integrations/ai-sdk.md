---
title: FusionCharts with Vercel AI SDK
line: Ask a question and get a chart
search: Vercel AI SDK charts as chat answers
description: Answer a question with a chart. With the Vercel AI SDK, the model picks the chart and your own data supplies every number.
---

```integration ai-sdk
```

The Vercel AI SDK connects your app to a language model and checks each answer against a schema. Here the model picks the chart and never writes a figure. Every number comes from your own data. The demo uses saved answers instead of a model.

## How the two work together

- The model selects the chart type. The model also selects the countries and years to show.
- The model never writes a figure. The schema has no field for one, so every number comes from the application data.
- The API key stays on the server. Every question has a cost, so limit access before the page is published.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Business intelligence:** questions about sales without a query language
- **Energy:** comparisons of countries and years from a typed question
- **Customer support:** ticket statistics on request for team leads
- **Finance:** ad hoc charts where every figure must come from the ledger

## Related

```tiles
- [Charts in your AI product](/docs/ai/in-your-product) How to keep a model from inventing numbers.
- [Next.js](/docs/frameworks/nextjs) Charts in a Next.js app.
```
