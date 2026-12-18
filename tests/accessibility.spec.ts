import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/", "/c/column-chart", "/c/pie-chart", "/dashboards", "/dashboards/retirement-odds", "/dashboards/ops-center", "/dashboards/earthquake-watch", "/dashboards/social-monitoring", "/dashboards/mars-mission", "/dashboards/payments-fraud", "/maps", "/theme-editor"];
const NO_CHARTS = new Set(["/", "/dashboards"]);

// Measure settled colours: some panels fade new rows in, and a half-faded row is not a real contrast failure.
test.use({ reducedMotion: "reduce" });

for (const path of PAGES) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    if (!NO_CHARTS.has(path)) await page.locator("main .fc-canvas svg").first().waitFor({ timeout: 30_000 });
    const results = await new AxeBuilder({ page }).disableRules(["svg-img-alt"]).analyze();
    const serious = results.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious).toEqual([]);
  });
}

const PANELS = [
  { path: "/maps", trigger: /^Browse maps/ },
  { path: "/theme-editor", trigger: /^Customize$/ },
];

for (const { path, trigger } of PANELS) {
  test(`no serious accessibility violations with the ${path} panel open on mobile`, async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) >= 1024, "mobile layout");
    await page.goto(path);
    await page.locator("main .fc-canvas svg").first().waitFor({ timeout: 30_000 });
    await page.getByRole("button", { name: trigger }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
    const results = await new AxeBuilder({ page }).disableRules(["svg-img-alt"]).analyze();
    const serious = results.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious).toEqual([]);
  });
}
