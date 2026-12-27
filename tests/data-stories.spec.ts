import { expect, test, type Page } from "@playwright/test";
import { DATA_STORIES, dataStoryHref } from "@/lib/data-stories";
import { ROUTES } from "@/lib/routes";
import { chartsDrawn, collectErrors, linkTo, visit } from "./helpers";

/** The data stories in a real browser: reading on changes the chart, and the words stand on their own without it. */

/** Brings a step to where a reader reads it: the middle of the screen, or under the chart on a phone. */
const readStep = async (page: Page, scene: number, step: number) =>
  page.locator(".story-scene").nth(scene).locator(".story-step").nth(step).evaluate((el) => {
    const { top, height } = el.getBoundingClientRect();
    window.scrollBy({ top: top + height / 2 - innerHeight * (innerWidth < 1024 ? 0.69 : 0.53), behavior: "instant" });
  });

test("the overview opens every story", async ({ page }) => {
  await visit(page, ROUTES.dataStories);
  for (const { slug } of DATA_STORIES) await expect(page.locator(".story-cards").locator(linkTo(dataStoryHref(slug)))).toBeVisible();
  await page.getByRole("link", { name: "Read the first story" }).click();
  await expect(page).toHaveURL(new RegExp(`${dataStoryHref(DATA_STORIES[0].slug)}$`));
});

for (const { slug } of DATA_STORIES) {
  test(`${slug} draws a chart for each scene and changes it as the reader goes on`, async ({ page }) => {
    test.slow();
    const errors = collectErrors(page);
    await visit(page, dataStoryHref(slug));
    await expect(page.locator("h1")).toHaveCount(1);
    const scenes = page.locator(".story-scene");
    const count = await scenes.count();
    expect(count).toBeGreaterThan(0);
    for (let scene = 0; scene < count; scene++) {
      const steps = scenes.nth(scene).locator(".story-step");
      const chart = scenes.nth(scene).locator("[role=img]").first();
      const last = (await steps.count()) - 1;
      for (const step of [0, last]) {
        await readStep(page, scene, step);
        await expect(steps.nth(step)).toHaveAttribute("data-on", "");
        // The chart's name ends with the point of the step it shows.
        await expect(chart).toHaveAttribute("aria-label", new RegExp(`${(await steps.nth(step).locator("h2").innerText()).replace(/[^\w\s]/g, ".")}$`), { timeout: 30_000 });
        await expect(chart).toBeInViewport({ ratio: 0.6 });
      }
    }
    await chartsDrawn(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("a story still has its words, its numbers and its sources", async ({ page }) => {
    await page.goto(dataStoryHref(DATA_STORIES[0].slug));
    await expect(page.locator(".story-step h2").first()).toBeVisible();
    await expect(page.locator("table").first()).toBeAttached();
    await expect(page.getByRole("heading", { name: "Sources" })).toBeVisible();
  });
});
