---
title: Test your charts
line: Check that everyone can use your charts
search: Test the accessibility of your charts
description: Check by hand whether readers can use a chart, add an automatic test, and learn what each of the two finds.
---

Use this page to check whether people can use your charts without a mouse, or without seeing them. A chart can look right and still give a screen reader nothing to say.

Do two things for each kind of chart you use:

1. Go through [the routine](#the-routine) by hand. It takes a few minutes for a chart.
2. Add [an automatic test](#let-a-test-do-it), so that a problem you fixed doesn't come back.

An automatic test doesn't replace the routine. [Know what a tool misses](#know-what-a-tool-misses) says why.

## See what to look for

This chart draws without an error, and it has four problems. Look for them, then press "Fix it":

```js example title="Find the four problems" height=400
{
  type: "msline",
  dataSource: {
    chart: {
      theme: "nova-light",
      caption: "Wind and sun",
      lineThickness: 1,
      drawAnchors: 0,
      showValues: 0,
      paletteColors: "#6E8BC4,#7C94B8",
    },
    categories: [
      { category: [{ label: "2016" }, { label: "2019" }, { label: "2022" }, { label: "2025" }] },
    ],
    dataset: [
      { seriesName: "Wind", data: [{ value: 37.2 }, { value: 63.8 }, { value: 80.2 }, { value: 86.5 }] },
      { seriesName: "Solar", data: [{ value: 10.4 }, { value: 12.4 }, { value: 14 }, { value: 20.1 }] },
    ],
  },
  actions: {
    "Fix it": (chart) => chart.setChartAttribute({
      caption: "Electricity from wind and sun in the UK",
      yAxisName: "Terawatt-hours a year",
      paletteColors: "#8A6EFF,#E95F10",
      lineThickness: 3,
      drawAnchors: 1,
      anchorRadius: 5,
      showValues: 1,
    }),
  },
}
```

1. **The two colors are nearly the same,** and only the legend says which line is which.
2. **Nothing says what the numbers are.** The title is vague, and there is no unit.
3. **The exact values are in the tooltip only.** Without a mouse, nobody can read them.
4. **The lines are thin and have no markers,** so they are hard to see and hard to point at.

Each problem is a wrong or missing setting. An automatic checker reports none of the four.

## The routine

Do this once for each kind of chart you use, and again after larger changes.

1. **Look at the chart in gray.** Take a screenshot and remove the color. If you can't tell the series apart, see [Color and contrast](/docs/accessibility/color-and-contrast#never-rely-on-color-alone).
2. **Zoom the page to 200 and to 400 percent.** No text should be cut off or overlap. See [Motion and zoom](/docs/accessibility/motion-and-zoom#zoom-in-to-400-percent).
3. **Use the keyboard alone.** Click on the page above the chart, and press Tab until you are below it. Reach every point with the arrow keys, and hide a series in the legend. See [Keyboard](/docs/accessibility/keyboard).
4. **Watch the focus** while you do that. You should always see which part has it.
5. **Listen to the chart** with [a screen reader](#listen-to-it), with your eyes closed. You should know what the chart shows.
6. **Turn on less motion** in your system, and load the page again. The chart should appear at once.
7. **Read the text beside the chart.** It should say the main fact, and a table should have the numbers. See [Text and tables](/docs/accessibility/text-and-tables).

Then ask people who use a screen reader every day. They know how pages normally behave, and find problems you miss.

## Listen to it

You need one screen reader to start with. VoiceOver is part of every Mac, and NVDA for Windows is [free](https://www.nvaccess.org/download/). Use VoiceOver with Safari, or NVDA with Chrome or Firefox.

| To do this | VoiceOver on a Mac | NVDA on Windows |
| --- | --- | --- |
| Turn it on | Command and F5 | Ctrl, Alt and N |
| Go to the next stop | Tab | Tab |
| Go to the next item | VO and the right arrow | The down arrow |
| Read on from here | VO and A | NVDA and the down arrow |
| Use the arrow keys in the chart | Turn off Quick Nav | NVDA and Space |
| Turn it off | Command and F5 | NVDA and Q, then Enter |

VO stands for Control and Option held together. The NVDA key is Insert, or Caps Lock if you chose that. The guides of [VoiceOver](https://support.apple.com/guide/voiceover/welcome/mac) and [NVDA](https://download.nvaccess.org/documentation/userGuide.html) have all commands.

Check these points:

- **The chart has a name,** and it isn't "undefined".
- **A point makes sense alone.** "8,849" doesn't. "Asia, 8,849 meters" does.
- **Nothing is read twice** that people can't skip.
- **The words are in the language of the page.**
- **The headers of the table are read** along with the numbers.

[Screen readers](/docs/accessibility/screen-readers) has the fix for each.

## Let a test do it

[axe](https://github.com/dequelabs/axe-core) is a free checker that looks for known mistakes in a page. [Playwright](https://playwright.dev/) runs axe in a real browser, and the same test can press keys.

You need a Node.js project, and the address of a page with a chart. The test below is for a page with the mountains chart from [Make a chart accessible](/docs/accessibility/overview#set-it-up). A link called "Sources" is above the chart, and one called "Home" is below it.

1. **Install both tools:**

```bash
npm install --save-dev @playwright/test @axe-core/playwright
npx playwright install
```

2. **Save the test** in your test folder. Save [`contrast.js`](/docs/accessibility/color-and-contrast#measure-your-colors) beside it.

```ts title="mountains.spec.ts"
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { contrast } from "./contrast.js";

test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ page }) => {
  await page.goto("/mountains");
  await expect(page.locator('#chart [role="img"]').first()).toBeAttached();
});

test("the checker finds nothing", async ({ page }) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((rule) => rule.id)).toEqual([]);
});

test("keys lead into the chart and out again", async ({ page }) => {
  const focused = page.locator(":focus");

  await page.getByRole("link", { name: "Sources" }).focus();
  await page.keyboard.press("Tab");
  await expect(focused).toHaveAttribute("aria-label", /highest mountain of each continent/);
  await page.keyboard.press("Tab");
  await expect(focused).toHaveAttribute("aria-label", /Asia/);
  await page.keyboard.press("ArrowDown");
  await expect(focused).toHaveAttribute("aria-label", /South America/);
  await page.keyboard.press("Tab");
  await expect(focused).toHaveText("Home");
});

test("every point has a whole sentence", async ({ page }) => {
  const sentences = await page
    .locator("#chart [aria-label]")
    .evaluateAll((parts) => parts.map((part) => part.getAttribute("aria-label")));
  expect(sentences).toHaveLength(8);
  for (const sentence of sentences) expect(sentence).not.toMatch(/undefined|\{|\s{2}|^\s/);
});

test("the text stands out from the background", async ({ page }) => {
  const texts = await page
    .locator("#chart svg text")
    .evaluateAll((parts) => parts.map((part) => [part.textContent, getComputedStyle(part).fill]));
  const faint = texts.filter(([, color]) => contrast(color!, "#FFFFFF") < 4.5);
  expect(faint).toEqual([]);
});
```

3. **Change the address and the names** to those of your page.
4. **Run it** with `npx playwright test`. Playwright reports four passed tests. When a test fails, its message shows what is wrong.

| Test | What it checks |
| --- | --- |
| The checker finds nothing | The whole page with axe. It needs [`keepPageOrder`](/docs/accessibility/keyboard#keep-the-order-of-your-page) on the page |
| Keys lead into the chart and out again | The order of the stops. It needs `keepPageOrder` too |
| Every point has a whole sentence | The chart and its seven points have a sentence without holes |
| The text stands out from the background | The contrast of the text in the chart, which axe doesn't measure. Text on columns or on a dark chart needs its own background color here |

`reducedMotion: "reduce"` loads the page without animation if the page [respects the wish for less motion](/docs/accessibility/motion-and-zoom#respect-the-wish-for-less-motion). The test then runs faster, and checks that setting as well.

## Know what a tool misses

axe says on its page that it finds [57 percent of the issues](https://github.com/dequelabs/axe-core) on average. For charts, expect less. A tool sees that a name is there, and not whether the name is useful.

| axe reports | axe stays silent about |
| --- | --- |
| Stops that jump out of the order of the page | A chart that says nothing at all |
| A button without a name | A sentence with "undefined" in it |
| Text on the page that is too faint | Text in the chart, which it marks "needs review" |
| Hidden parts that still take the focus | Two series that differ only in color, or a fact in a tooltip only |

A chart without the extension passes axe without a complaint, although it says nothing to a screen reader. A clean report is therefore the start of a check, and the routine is the rest. W3C says the same about [all such tools](https://www.w3.org/WAI/test-evaluate/tools/selecting/).

## Common problems

| What you see | What to do |
| --- | --- |
| axe reports `tabindex` | Add [`keepPageOrder`](/docs/accessibility/keyboard#keep-the-order-of-your-page) |
| axe reports `aria-hidden-focus` | You hid a chart that has stops. Take `aria-hidden` away, or `accessibility: 1` |
| The test finds no points | The chart wasn't drawn yet, or the extension isn't loaded on that page |
| It passes on your computer and fails in the pipeline | Fonts differ, and so do positions. Test names and order, not pixels |
| NVDA doesn't move in the chart | It is in browse mode. Press NVDA and Space |

## Related

```tiles
- [Testing](/docs/advanced/testing) Tests for the options and the drawing.
- [Keyboard](/docs/accessibility/keyboard) What each key should do.
- [Screen readers](/docs/accessibility/screen-readers) What you should hear.
- [WCAG and your report](/docs/accessibility/standards) Where to write down what you found.
```
