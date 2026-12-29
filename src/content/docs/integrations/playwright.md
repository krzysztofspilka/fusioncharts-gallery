---
title: FusionCharts with Playwright
line: Tests that click a bar and check the chart
search: Playwright tests for charts on a page
description: Test charts in a real browser with Playwright. Bars are SVG shapes that a test can click, and labels are text it can read.
---

```integration playwright
```

Playwright runs your page in a real browser. FusionCharts draws in SVG, so a test can click a bar like a button and read a label like any other text. It can also compare the chart with an earlier picture.

## How the two work together

- Charts are SVG, so a test can find a bar and click it like a button.
- Labels are real text. The test reads them, then compares an image of the chart.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **Banking:** regression tests for the charts of regulated reports
- **E-commerce:** a check of the sales dashboard before every deployment
- **Healthcare:** proof that a chart shows the expected values
- **Software vendors:** image comparisons after an update of a dependency

## Related

```tiles
- [Testing](/docs/advanced/testing) Check charts in your own tests.
- [Test your charts](/docs/accessibility/test-your-charts) Keyboards and screen readers.
```
