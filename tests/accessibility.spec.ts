import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { chartHref } from "@/lib/catalog";
import { comparisonHref, DYNAMIC_PATH } from "@/lib/comparisons/paths";
import { dashboardHref } from "@/lib/dashboards";
import { mapDemoHref } from "@/lib/map-demos";
import { dataSourceHref } from "@/lib/data-sources/pages";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { openCommandMenu, visit } from "./helpers";

/** One page of each template, and whether it draws FusionCharts, which axe should only check once they have drawn. */
const PAGES: { path: string; charts?: boolean; light?: boolean }[] = [
  { path: ROUTES.showcase },
  // The website is light in both themes.
  ...WEBSITE_PAGES.map(({ path }) => ({ path, light: true })),
  { path: ROUTES.charts },
  // A Gantt chart and an org chart keep their width on a phone and scroll sideways in their card.
  ...["column-chart", "pie-chart", "realtime-line", "gantt", "org-chart"].map((slug) => ({ path: chartHref({ slug }), charts: true })),
  { path: chartHref({ slug: "stock-chart-with-volume" }), charts: true },
  { path: ROUTES.dashboards },
  ...["trading-desk", "retirement-odds", "ops-center", "earthquake-watch", "social-monitoring", "mars-mission", "payments-fraud", "revenue-drilldown", "grid-control", "match-day"].map((slug) => ({
    path: dashboardHref(slug),
    charts: true,
  })),
  { path: ROUTES.maps },
  { path: ROUTES.allMaps, charts: true },
  { path: mapDemoHref("air-traffic"), charts: true },
  { path: ROUTES.solutions },
  { path: ROUTES.themeEditor, charts: true },
  { path: ROUTES.comparisons },
  { path: comparisonHref("highcharts") },
  { path: DYNAMIC_PATH },
  { path: ROUTES.dataSources },
  { path: ROUTES.integrations },
  { path: `${ROUTES.integrations}/shadcn-ui` },
  { path: dataSourceHref("json"), charts: true },
  { path: ROUTES.docs },
  { path: "/docs/charts" },
  // Its first example is in view, so it draws without scrolling.
  { path: "/docs/charts/column-and-bar", charts: true },
  { path: "/docs/fusiongrid/overview" },
  { path: "/docs/api/settings" },
  { path: "/docs/api/settings/column2d" },
  { path: "/docs/api/methods" },
  { path: "/this-page-does-not-exist" },
];

const THEMES = ["dark", "light"] as const;

/** Serious and critical axe violations on the page as it stands. FusionCharts' own SVG has no alt to give. */
async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).disableRules(["svg-img-alt"]).analyze();
  return results.violations
    .filter((v) => ["critical", "serious"].includes(v.impact ?? ""))
    .map((v) => ({ id: v.id, help: v.help, targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")) }));
}

// Measure settled colours: some panels fade new rows in, and a half-faded row is not a real contrast failure.
test.use({ reducedMotion: "reduce" });

for (const theme of THEMES) {
  test.describe(`${theme} site theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript((t) => localStorage.setItem("fc-theme", t), theme);
    });

    for (const { path, charts } of PAGES.filter(({ light }) => !light || theme === "light")) {
      test(`no serious accessibility violations on ${path}`, async ({ page }) => {
        await visit(page, path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        if (charts) await page.locator("main .fc-canvas svg").first().waitFor({ timeout: 30_000 });
        expect(await seriousViolations(page)).toEqual([]);
      });
    }

    test("no serious accessibility violations with the command menu open", async ({ page }) => {
      await visit(page, ROUTES.charts);
      await openCommandMenu(page);
      const menu = page.getByRole("dialog", { name: "Command menu" });
      await expect(menu.getByRole("combobox", { name: "Command menu search" })).toBeFocused();
      await expect(menu.getByRole("option").first()).toBeVisible();
      await expect(menu.getByRole("status")).toHaveText(/\d+ results/);
      expect(await seriousViolations(page)).toEqual([]);
    });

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
        expect(await seriousViolations(page)).toEqual([]);
      });
    }
  });
}

test.describe("command menu", () => {
  test("follows the combobox pattern, keeps focus inside and gives it back", async ({ page }) => {
    await visit(page, ROUTES.charts);
    const opener = page.getByRole("link", { name: "FusionCharts home" });
    await opener.focus();
    await openCommandMenu(page);
    const menu = page.getByRole("dialog", { name: "Command menu" });
    const box = menu.getByRole("combobox", { name: "Command menu search" });
    await expect(box).toBeFocused();
    await expect(box).toHaveAttribute("aria-expanded", "true");
    const list = menu.getByRole("listbox", { name: "Results" });
    await expect(box).toHaveAttribute("aria-controls", (await list.getAttribute("id")) ?? "");
    // Options hold no buttons or links: the box owns the focus and points at the active option.
    await expect(list.locator("button, a")).toHaveCount(0);
    const active = async () => menu.locator(`[id="${await box.getAttribute("aria-activedescendant")}"]`);
    await expect(await active()).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(await active()).toHaveAttribute("aria-selected", "true");
    await expect(list.getByRole("option", { selected: true })).toHaveCount(1);
    await expect(list.getByRole("option").nth(2)).toHaveAttribute("aria-selected", "true");
    // Tab and Shift+Tab stay in the dialog.
    await page.keyboard.press("Tab");
    await expect(box).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(box).toBeFocused();
    await page.keyboard.type("donut");
    await expect(menu.getByRole("status")).toHaveText(/\d+ results?/);
    await expect(list.getByRole("option").first()).toContainText("Donut");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});
