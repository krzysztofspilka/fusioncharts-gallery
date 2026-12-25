import { expect, test } from "@playwright/test";
import { chartHref } from "@/lib/catalog";
import { visit } from "./helpers";

// A time series zooms on the wheel and would hold the page still. The wheel over it must scroll the page.
test("the wheel scrolls the page over a time series chart", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones scroll by touch, which the chart never captures.");
  await page.setViewportSize({ width: 1280, height: 600 });
  await visit(page, chartHref({ slug: "cumulative-profit-and-loss" }));
  const area = page.locator("[data-chart-area]");
  await expect(area.locator("svg").first()).toBeVisible({ timeout: 30_000 });
  await area.evaluate((el) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - 40));
  const box = await area.boundingBox();
  if (!box) throw new Error("The chart has no box.");
  await page.mouse.move(box.x + box.width / 2, Math.min(box.y + box.height / 2, 520));

  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 100);

});

// FusionCharts moves a chart that has scroll bars only by dragging them. The wheel and the touchpad must move it too.
test("the wheel scrolls a Gantt chart sideways and down, then the page", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones have no wheel.");
  await visit(page, chartHref({ slug: "scrollable-gantt" }));
  const area = page.locator("[data-chart-area]");
  const label = (text: string) => area.locator("svg text").filter({ hasText: new RegExp(`^\\s*${text}\\s*$`) }).first();
  await expect(label("Swimming")).toBeVisible({ timeout: 30_000 });
  const at = async (text: string) => (await label(text).boundingBox()) ?? { x: 0, y: 0 };
  const box = await area.boundingBox();
  if (!box) throw new Error("The chart has no box.");
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.45);

  const [month, sport] = [await at("July 2024"), await at("Swimming")];
  await page.mouse.wheel(150, 0);
  await expect.poll(async () => (await at("July 2024")).x).toBeLessThan(month.x - 50);
  // A pause between two turns of the wheel makes them two scrolls.
  await page.waitForTimeout(400);
  await page.mouse.wheel(0, 100);
  await expect.poll(async () => (await at("Swimming")).y).toBeLessThan(sport.y - 50);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.waitForTimeout(400);
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(400);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
});
