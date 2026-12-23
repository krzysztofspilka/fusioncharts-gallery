import { expect, test } from "@playwright/test";
import { CHARTS, chartHref } from "@/lib/catalog";
import { CHART_SHAPES, CHART_SVG, collectErrors, visit } from "./helpers";

for (const chart of CHARTS) {
  test(`${chart.slug} renders with its data summary`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, chartHref(chart));
    await expect(page.getByRole("heading", { name: chart.title, level: 1 })).toBeVisible();
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => page.locator(CHART_SHAPES).count(), { timeout: 30_000 }).toBeGreaterThan(5);

    const messages = await page.locator(`${CHART_SVG} text`).allTextContents();
    expect(messages.join(" ")).not.toMatch(/no data to display|invalid data|chart type not supported/i);

    await page.getByRole("button", { name: "Data summary" }).click();
    await expect(page.locator("[data-chart-frame] table tbody tr, section table tbody tr").first()).toBeVisible();

    expect(errors).toEqual([]);
  });
}
