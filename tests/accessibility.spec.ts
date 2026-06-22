import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/", "/c/column-chart", "/c/pie-chart"];

// Bypass the client password gate so axe sees the real app.
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "fc_access", value: "granted", url: "http://127.0.0.1:3000" }]);
});

for (const path of PAGES) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);

    // Let the live chart paint so the analysed DOM matches what users see.
    if (path.startsWith("/c/")) {
      await page.locator('[data-testid="fc-canvas"] svg').first().waitFor({ timeout: 20_000 });
    }

    const results = await new AxeBuilder({ page })
      // FusionCharts draws raw <svg> without <title>; the chart is wrapped in a
      // role="img" with an accessible name and backed by a data-summary table.
      .disableRules(["svg-img-alt"])
      .analyze();

    const serious = results.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact ?? ""),
    );

    expect(serious).toEqual([]);
  });
}
