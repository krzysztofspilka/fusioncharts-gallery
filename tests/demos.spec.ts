import { expect, test } from "@playwright/test";
import { CHARTS } from "@/lib/catalog";
import { CHART_SHAPES, CHART_SVG, collectErrors } from "./helpers";

for (const chart of CHARTS) {
  test(`${chart.slug} renders and reshuffles`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/c/${chart.slug}`);
    await expect(page.getByRole("heading", { name: chart.title, level: 1 })).toBeVisible();
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => page.locator(CHART_SHAPES).count(), { timeout: 30_000 }).toBeGreaterThan(5);

    const messages = await page.locator(`${CHART_SVG} text`).allTextContents();
    expect(messages.join(" ")).not.toMatch(/no data to display|invalid data|chart type not supported/i);

    await page.getByText("Data summary").click();
    const table = page.locator("details table tbody");
    const before = await table.innerText();
    await page.getByRole("button", { name: "Shuffle" }).click();
    await expect.poll(() => table.innerText()).not.toBe(before);
    await expect.poll(() => page.locator(CHART_SHAPES).count(), { timeout: 30_000 }).toBeGreaterThan(5);

    expect(errors).toEqual([]);
  });
}
