---
title: FusionCharts with React Hook Form and Zod
line: A form that redraws the chart on every change
search: React Hook Form and Zod with a live chart
description: Redraw a chart while someone fills in a form. Zod checks every change, so only valid numbers reach the chart.
---

```integration react-hook-form
```

React Hook Form handles the fields of a form, and Zod checks their values. Each valid change redraws the chart. After a wrong value, the last good chart stays on screen, and the form says what to fix.

## How the two work together

- Zod checks every change, and only a valid plan reaches the chart.
- While a field is invalid, the last valid chart remains on the screen.
- `jitless` allows Zod to work under a strict content security policy.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Banking:** a savings calculator that separates deposits from earnings
- **Insurance:** premium estimates that change with each answer
- **Energy:** the payback period of a solar installation
- **Real estate:** mortgage costs at different interest rates
- **Human resources:** pension projections by monthly contribution

## Related

```tiles
- [Update the data](/docs/data/update) New numbers without a new chart.
- [React](/docs/frameworks/react) The component beside the form.
```
