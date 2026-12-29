---
title: Testing
line: Test your charts in unit tests and in a browser
search: Test charts in Vitest and in a real browser
description: Test the data of a chart in unit tests and its drawing in a real browser, wait for the right moment, and take steady screenshots.
---

This page shows how to test the charts in your app. Use a unit test to check the data and the settings of a chart. Use a test in a real browser to check what people see, because FusionCharts measures letters and places shapes, and only a browser can do that.

| What you want to know | Test |
| --- | --- |
| Are the labels, values and settings right? | [A unit test of the options](#test-the-options) |
| Does your page pass the right data to the chart? | [A component test without the chart](#replace-the-chart-in-component-tests) |
| Can people read, hover and click the chart? | [A test in a browser](#test-the-chart-in-a-browser) |
| Does the chart still look the same? | [A screenshot](#take-screenshots) |
| Does a screen reader get a name for each point? | [A browser test of the names](#test-the-names-for-screen-readers) |

Unit tests run without a browser, so test the data there, and use browser tests for the rest. The examples use [Vitest](https://vitest.dev) and [Playwright](https://playwright.dev). You can write the same tests with Jest and Cypress.

In a browser test, wait until the chart is ready before you check it. This chart logs how long its drawing took. The first time includes the opening animation, which lasts about a second. Turn the animation off, and the chart is ready much sooner:

```js example title="When is it ready?" height=420 try="Animation = animation: 0|1"
{
  type: "bar2d",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "The highest mountain of each continent",
      numberSuffix: " m",
      formatNumberScale: 0,
      paletteColors: "#8A6EFF,#1FBD87,#F0722A,#3E92F0,#F0507A,#12C0DE,#C99A1E",
      animation: 1,
    },
    data: [
      { label: "Asia", value: 8849 },
      { label: "South America", value: 6961 },
      { label: "North America", value: 6190 },
      { label: "Africa", value: 5895 },
      { label: "Europe", value: 5642 },
      { label: "Antarctica", value: 4892 },
      { label: "Oceania", value: 4884 },
    ],
  },
  events: {
    beforeDataUpdate: () => performance.mark("start"),
    renderComplete: () => {
      const { duration } = performance.measure("chart", "start");
      console.log(`Ready after ${Math.round(duration)} ms`);
    },
  },
}
```

The event `renderComplete` fires when the chart is drawn and its opening animation has ended. Wait for this event in your tests, not for a fixed number of seconds.

## Test the options

Build the options of a chart in a function of its own. The function takes rows and returns a plain object, so a unit test can compare the result:

```js title="peaks-chart.js"
export function peaksChart(rows) {
  return {
    chart: { theme: "nova-light", caption: "Highest mountains", numberSuffix: " m", formatNumberScale: 0 },
    data: rows.map(({ name, height }) => ({ label: name, value: height })),
  };
}
```

`formatNumberScale: 0` makes the chart write the full number, as in "8,849 m". Without it the chart writes "8.85K m". The browser tests on this page look for the full number.

```js title="peaks-chart.test.js"
import { expect, test } from "vitest";
import { peaksChart } from "./peaks-chart.js";

test("one bar for each mountain", () => {
  const { data } = peaksChart([{ name: "Asia", height: 8849 }, { name: "Europe", height: 5642 }]);
  expect(data).toEqual([{ label: "Asia", value: 8849 }, { label: "Europe", value: 5642 }]);
});
```

If the test passes, the chart gets one entry for each row. Add a test for each of these cases too, because real data has them:

- No rows at all
- A row without a value, which should become a [gap](/docs/data/missing-values) and not a zero
- A number that arrives as text, such as `"1,200"`
- Two rows with the same label

## Replace the chart in component tests

A component test checks what your page passes to the chart. It doesn't need the drawing, so replace the chart with an empty component that stores its props:

```jsx title="Peaks.test.jsx"
import { render } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import Peaks from "./Peaks";

const drawn = vi.hoisted(() => []);

vi.mock("./FusionChart", () => ({
  default: (props) => {
    drawn.push(props);
    return null;
  },
}));

test("the chart gets one entry for each row", () => {
  render(<Peaks rows={[{ name: "Asia", height: 8849 }]} />);
  expect(drawn.at(-1).dataSource.data).toEqual([{ label: "Asia", value: 8849 }]);
});
```

`./FusionChart` is the file in your project that imports FusionCharts. The test never loads the library, so it runs fast and needs no browser. In Jest, use `jest.mock` the same way.

## Test the chart in a browser

A chart is SVG, so a test can find its titles and labels by their text. First let your page mark the chart as ready. In the options of the chart, `place` is the element it is drawn in:

```js
events: {
  renderComplete: () => {
    place.dataset.ready = "true";
  },
}
```

The test opens the page and waits for the mark. Then it reads a label, hovers over a bar and clicks it:

```ts title="peaks.spec.ts"
import { expect, test } from "@playwright/test";

test("people can read and click the chart", async ({ page }) => {
  await page.goto("/peaks");
  const chart = page.locator("#chart");
  await expect(chart).toHaveAttribute("data-ready", "true");

  await expect(chart.getByText("Asia", { exact: true })).toBeVisible();

  const bars = chart.locator('[class$="plot-group"] rect');
  await expect(bars).toHaveCount(7);

  await bars.first().hover();
  await expect(chart.locator(".fc__tooltip")).toContainText("8,849 m");

  await bars.first().click();
  await expect(page.getByRole("heading", { name: "Asia" })).toBeVisible();
});
```

The last two lines are for a page that shows the clicked name in its heading. Replace them with what a click does in your app.

| To find | Use |
| --- | --- |
| Titles, labels and values | Their text |
| Columns and bars | `[class$="plot-group"] rect` |
| The tooltip | `.fc__tooltip` |

> [!WARNING]
> Class names and element ids inside a chart can change between releases, and a test that uses them then fails. Prefer text, and keep the class names in one place in your tests.

### Read the data of a chart

`FusionCharts.items` holds every chart on the page by its `id`. A test can ask the chart with `id: "peaks"` for its data:

```ts
const rows = await page.evaluate(() => FusionCharts.items.peaks.getJSONData().data);
expect(rows).toHaveLength(7);
```

The test needs `FusionCharts` on the page's `window`, where script tags put it. In a project with imports, add `window.FusionCharts = FusionCharts` to your test build.

### Fail when a chart has no data

A chart with wrong data doesn't stop your page. It shows "Invalid data." or "No data to display.", and a test that checks something else still passes. FusionCharts reports these cases as events. Turn them into console errors with one listener for the whole page:

```js
for (const problem of ["dataInvalid", "dataLoadError", "noDataToDisplay", "chartTypeInvalid"]) {
  FusionCharts.addEventListener(problem, (event) => {
    console.error(`Chart ${event.sender.id}: ${event.eventType}`);
  });
}
```

Then let the test fail on any console error:

```ts
const errors: string[] = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

await page.goto("/peaks");
await expect(page.locator("#chart")).toHaveAttribute("data-ready", "true");
expect(errors).toEqual([]);
```

## Take screenshots

A screenshot test finds changes you didn't think of, such as a legend that covers the bars. It works only when two pictures of an unchanged chart are the same. Three things make them differ:

| Cause | What to do |
| --- | --- |
| Animation | Set `animation: 0`, or wait for `renderComplete`. Playwright's own option stops CSS animations, not the ones a chart draws |
| Fonts | Each system draws letters a little differently. Take and compare pictures on the same system, such as your build server, and wait for [web fonts](/docs/customization/fonts) before you draw |
| Data | Use fixed numbers and dates, not today's |

Then compare the chart with its saved picture:

```ts
await expect(chart).toHaveScreenshot("peaks.png", { maxDiffPixelRatio: 0.01 });
```

The first run saves `peaks.png` and fails, because there is no picture to compare with yet. Every later run compares the chart with the saved picture. `maxDiffPixelRatio: 0.01` lets one pixel in a hundred differ. Don't set it much higher. A chart is mostly empty space, so even a missing bar changes few of its pixels.

Take a picture at the width of a phone too, and one in dark mode if your site has it:

```ts
await page.setViewportSize({ width: 390, height: 844 });
await page.emulateMedia({ colorScheme: "dark" });
```

## Test the names for screen readers

With the [accessibility extension](/docs/accessibility/overview), each point of a chart has a name that a screen reader says. Load the extension on the page you test, and add `accessibility: 1` to `chart` in `peaksChart`. A test can then look for a name:

```ts
await expect(chart.getByRole("img", { name: /Asia is 8,849 m/ })).toBeAttached();
```

[Test for accessibility](/docs/accessibility/test-your-charts) has a whole test, with the keyboard and an automatic check.

## Draw a chart in jsdom

jsdom is a simulated browser that Vitest and Jest can use. Draw a chart in it to test your own code around the chart, such as an event listener or an update. Don't use it to test what people see.

| It works in jsdom | It doesn't work in jsdom |
| --- | --- |
| Events up to `renderComplete` | Clicks and tooltips |
| `getJSONData()`, `getCSVData()` and `getChartAttribute()` | Positions and sizes, which are made up |
| The title | Axis labels and the legend, because some texts are left out |

jsdom can't measure text, so `render()` stops with "createSVGMatrix is not a function". This setup file adds made-up measures:

```js title="chart-setup.js"
SVGElement.prototype.getBBox ??= () => ({ x: 0, y: 0, width: 50, height: 12 });
SVGElement.prototype.getComputedTextLength ??= () => 50;

const matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
for (const name of ["inverse", "multiply", "translate", "scale", "rotate"]) matrix[name] = () => matrix;
SVGSVGElement.prototype.createSVGMatrix ??= () => matrix;
```

```js title="vitest.config.js"
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "jsdom", setupFiles: ["./chart-setup.js"] },
});
```

A test can then draw a chart, wait for it and read it:

```js title="chart.test.js"
import { expect, test } from "vitest";
import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import { peaksChart } from "./peaks-chart.js";

Charts(FusionCharts);

test("the chart is drawn", async () => {
  document.body.innerHTML = '<div id="chart"></div>';
  const chart = new FusionCharts({
    type: "column2d",
    renderAt: "chart",
    width: 600,
    height: 400,
    dataFormat: "json",
    dataSource: peaksChart([{ name: "Asia", height: 8849 }]),
  });
  await new Promise((done) => {
    chart.addEventListener("renderComplete", done);
    chart.render();
  });

  expect(document.querySelector("#chart").textContent).toContain("Highest mountains");
  expect(chart.getCSVData()).toContain('"Asia","8849"');
  chart.dispose();
});
```

We tried this setup with 13 chart types, from columns and pies to a gauge and a Sankey diagram, and all of them were drawn. jsdom prints "Not implemented" lines about `getContext()`, which you can ignore.

## Common problems

| What you see | What to do |
| --- | --- |
| "createSVGMatrix is not a function" | The test draws in jsdom. Add the [setup file](#draw-a-chart-in-jsdom), or replace the chart |
| "Cannot use import statement outside a module" in Jest | Jest doesn't translate packages by default. Exclude `fusioncharts` from [`transformIgnorePatterns`](https://jestjs.io/docs/configuration#transformignorepatterns-arraystring) |
| A test passes alone and fails with others | Charts of earlier tests are still there. Call `chart.dispose()` at the end of each test |
| The test can't find a label | A narrow chart leaves labels out. Set the size of the window in the test |
| "FusionCharts is not defined" in `page.evaluate` | The library is imported, not on `window`. Put it there in your test build |
| Screenshots differ only on the build server | The fonts differ. Take the first picture there too |

## Related

```tiles
- [Events](/docs/interactivity/events) What a chart reports, and when.
- [Test for accessibility](/docs/accessibility/test-your-charts) Keyboard, screen reader and an automatic test.
- [Upgrade](/docs/changelog/upgrade) Use your tests when a new version comes.
- [Troubleshooting](/docs/help/troubleshooting) When the chart isn't there at all.
```
