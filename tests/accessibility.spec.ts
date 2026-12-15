import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/", "/c/column-chart", "/c/pie-chart", "/advanced/retirement-odds", "/maps", "/chart-builder"];

for (const path of PAGES) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path !== "/") await page.locator("main .fc-canvas svg").first().waitFor({ timeout: 30_000 });
    const results = await new AxeBuilder({ page }).disableRules(["svg-img-alt"]).analyze();
    const serious = results.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious).toEqual([]);
  });
}
