import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { ROUTES } from "@/lib/routes";
import { visit } from "./helpers";

const PAGES = [
  ROUTES.home,
  ROUTES.charts,
  ...["column-chart", "pie-chart"].map((slug) => chartHref({ slug })),
  ROUTES.dashboards,
  ...["retirement-odds", "ops-center", "earthquake-watch", "social-monitoring", "mars-mission", "payments-fraud"].map(dashboardHref),
  ROUTES.maps,
  ROUTES.allMaps,
  ROUTES.themeEditor,
];
const NO_CHARTS = new Set<string>([ROUTES.home, ROUTES.charts, ROUTES.dashboards, ROUTES.maps]);

// Measure settled colours: some panels fade new rows in, and a half-faded row is not a real contrast failure.
test.use({ reducedMotion: "reduce" });

for (const path of PAGES) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await visit(page, path);
    if (!NO_CHARTS.has(path)) await page.locator("main .fc-canvas svg").first().waitFor({ timeout: 30_000 });
    const results = await new AxeBuilder({ page }).disableRules(["svg-img-alt"]).analyze();
    const serious = results.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious).toEqual([]);
  });
}

const PANELS = [
  { path: ROUTES.allMaps, trigger: /^Browse maps/ },
  { path: ROUTES.themeEditor, trigger: /^Customize$/ },
];

for (const { path, trigger } of PANELS) {
  test(`no serious accessibility violations with the ${path} panel open on mobile`, async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) >= 1024, "mobile layout");
    await visit(page, path);
    await page.locator("main .fc-canvas svg").first().waitFor({ timeout: 30_000 });
    await page.getByRole("button", { name: trigger }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
    const results = await new AxeBuilder({ page }).disableRules(["svg-img-alt"]).analyze();
    const serious = results.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious).toEqual([]);
  });
}
