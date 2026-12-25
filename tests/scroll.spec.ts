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
