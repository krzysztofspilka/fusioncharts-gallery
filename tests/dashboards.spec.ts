import { expect, test, type Page } from "@playwright/test";
import { DASHBOARD_CATEGORIES, DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { subscribeTick, tickSubscribers } from "@/components/dashboards/kit/clock";
import { ROUTES } from "@/lib/routes";
import { chartsDrawn, collectErrors, hydrated, linkTo, ticked, visit, withBase } from "./helpers";

/**
 * Each dashboard's primary view, by the start of its panel's accessible name (a `Panel` title), or `null` for the
 * topmost chart. See docs/dashboards/DESIGN.md.
 */
const PRIMARY_PANEL: Record<string, string | null> = {
  "trading-desk": "Daily chart",
  "retirement-odds": "Portfolio over time",
  "revenue-drilldown": "Revenue against budget and forecast",
  "hedge-fund": "NAV vs benchmark",
  "payments-fraud": "Transactions and approval rate",
  "ops-center": "Service map",
  "earthquake-watch": "Epicenter map",
  "mars-mission": "Crew vitals",
  "nuclear-plant": "Plant state polygon",
  "warehouse-flow": "Goods flow",
  "election-night": "Electoral map",
  "match-day": "Live player ratings",
  "rank-race": "Bar chart race",
  "chart-art": null,
  "gpu-cluster": "Data hall floor",
  "security-ops": "ATT&CK techniques",
  "f1-pit-wall": "Race trace",
  "social-monitoring": "Mention stream",
  "airline-occ": "Aircraft rotations",
  "grid-control": "Network single-line diagram",
  "hospital-capacity": "Bed census by",
  "ecommerce-ops": "Sales per minute by brand",
  "taxi-fleet": "New York supply and demand",
  "offshore-wind": "Farm layout",
  "engineering-productivity": "DORA trends",
  "ski-resort": "Resort lift map",
  "container-terminal": "Berth plan",
  "metro-control": "Line diagram",
  "autonomous-mine": "Pit map",
  "semiconductor-fab": "SPC charts",
  "crypto-trading": "Bitcoin price",
  "pharma-pipeline": "Approvals by year",
  "ev-factory": "Where the line loses cars",
};

/** Dashboards not yet laid out to docs/dashboards/DESIGN.md. Remove a slug once its primary chart starts high enough. */
const LAYOUT_PENDING = new Set<string>([
]);

/** Dashboards whose text holds still until the reader acts, so there is no tick to wait for. Chart Art moves only its charts. */
const STILL = new Set(["revenue-drilldown", "retirement-odds", "earthquake-watch", "chart-art"]);

/** The furthest the primary chart's top may sit below the top of the page, at 1440×900 and at 1280×800. */
const FIRST_CHART_MAX = 560;

/** Where the primary view's chart starts, in page pixels: its first chart, or its panel's top plus a panel header. */
function primaryChartTop(page: Page, label: string | null): Promise<number> {
  return page.evaluate((label) => {
    const missing = 99_999;
    const live = document.querySelector("main [data-live]");
    if (!live) return missing;
    const top = (el: Element) => Math.round(el.getBoundingClientRect().top + window.scrollY);
    if (label === null) {
      const charts = [...live.querySelectorAll(".fc-canvas")].filter((c) => c.getBoundingClientRect().height > 120);
      return charts.length > 0 ? Math.min(...charts.map(top)) : missing;
    }
    const panel = [...live.querySelectorAll("section[aria-label]")].find((s) => s.getAttribute("aria-label")?.startsWith(label));
    if (!panel) return missing;
    const chart = panel.querySelector(".fc-canvas");
    return chart ? top(chart) : top(panel) + 75;
  }, label);
}

test.describe("dashboard catalog", () => {
  test("every dashboard has a category, about copy and key elements", () => {
    expect(new Set(DASHBOARDS.map((d) => d.slug)).size).toBe(DASHBOARDS.length);
    for (const d of DASHBOARDS) {
      expect(DASHBOARD_CATEGORIES, d.slug).toContain(d.category);
      expect(d.about.length, d.slug).toBeGreaterThan(0);
      expect(d.elements.length, d.slug).toBeGreaterThanOrEqual(3);
      expect(d.packs.length, d.slug).toBeGreaterThan(0);
      for (const text of [d.title, d.tagline, d.audience, ...d.about, ...d.elements.flatMap((e) => [e.name, e.text])]) {
        expect(text, d.slug).not.toContain("·");
      }
    }
  });

  test("the shared clock runs every subscriber on its own period and stops when unsubscribed", async () => {
    let fast = 0;
    let slow = 0;
    const stopFast = subscribeTick(40, () => fast++);
    const stopSlow = subscribeTick(120, () => slow++);
    expect(tickSubscribers()).toBe(2);
    await new Promise((r) => setTimeout(r, 650));
    stopFast();
    const fastAtStop = fast;
    await new Promise((r) => setTimeout(r, 200));
    stopSlow();
    expect(tickSubscribers()).toBe(0);
    expect(fast).toBe(fastAtStop);
    expect(fast).toBeGreaterThanOrEqual(10);
    expect(slow).toBeGreaterThanOrEqual(4);
    expect(fast).toBeGreaterThan(slow * 2);
  });
});

test("dashboards have their own page with every dashboard in one grid, and are not on the charts page", async ({ page }) => {
  await visit(page, ROUTES.dashboards);
  await expect(page.getByRole("heading", { name: "Dashboards", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "All", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main h2")).toHaveText(["Dashboards"]);
  await expect(page.locator("main a[data-dashboard-tile]")).toHaveCount(DASHBOARDS.length);
  for (const d of DASHBOARDS) await expect(page.locator(`main ${linkTo(dashboardHref(d.slug))}`)).toBeVisible();

  await page.getByRole("button", { name: "Industry", exact: true }).click();
  await expect(page.locator("main a[data-dashboard-tile]")).toHaveCount(DASHBOARDS.filter((d) => d.category === "Industry").length);
  await page.getByRole("button", { name: "Industry", exact: true }).click();
  await page.getByLabel("Search dashboards").fill("flight director");
  await expect(page.locator(`main ${linkTo(dashboardHref("mars-mission"))}`)).toBeVisible();
  await expect(page.locator(`main a[href^='${withBase(ROUTES.dashboards)}/']`)).toHaveCount(1);

  await visit(page, ROUTES.charts);
  const dashboardLinks = [ROUTES.dashboards, "/dashboards", "/advanced"].map((root) => `main a[href^='${withBase(root)}/']`);
  await expect(page.locator(dashboardLinks.join(", "))).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Advanced", exact: true })).toHaveCount(0);
});

test("old advanced links redirect to dashboards", async ({ page }) => {
  await page.goto(withBase("/advanced/hedge-fund"));
  await expect(page).toHaveURL(/\/demos\/dashboards\/hedge-fund$/);
  await page.goto(withBase("/off-the-charts/match-day"));
  await expect(page).toHaveURL(/\/demos\/dashboards\/match-day$/);
  await page.goto(withBase("/advanced"));
  await expect(page).toHaveURL(/\/demos\/dashboards$/);
});

test("gallery tiles are calm: an icon, the title and the tagline, with nothing animating", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await visit(page, ROUTES.dashboards);
  const tile = page.locator(`main ${linkTo(dashboardHref("ops-center"))}`);
  await expect(tile).toBeVisible();
  await expect(tile.locator("svg")).toHaveCount(1);
  await expect(tile.getByRole("heading", { level: 3 })).toHaveText("Live Ops Center");
  // A hover may fade the tile's colour; that transition is fine. Keyframe animations, such as moving art, are not.
  const animating = () => page.locator("main a[data-dashboard-tile]").evaluateAll((tiles) => tiles.filter((el) => el.getAnimations({ subtree: true }).some((a) => !(a instanceof CSSTransition))).length);
  await tile.hover();
  expect(await animating()).toBe(0);
});

for (const d of DASHBOARDS) {
  test(`dashboard ${d.slug} renders with its about section and without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, dashboardHref(d.slug));
    await expect(page.getByRole("heading", { name: d.title, level: 1 })).toBeVisible();
    await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { name: "About this dashboard" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The charts behind it" })).toBeVisible();
    await expect(page.getByText("How it’s built")).toHaveCount(0);
    await expect(page.locator("main [data-live]")).toHaveAttribute("data-live", "on");
    // Every chart has drawn and the dashboard has run a step, which is when a layout or a simulation would break.
    await chartsDrawn(page);
    if (!STILL.has(d.slug)) await ticked(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
}

for (const d of DASHBOARDS) {
  test(`dashboard ${d.slug} starts its primary chart on the first screen`, async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) < 1024, "measured at desktop sizes");
    test.skip(LAYOUT_PENDING.has(d.slug), "not yet laid out to docs/dashboards/DESIGN.md");
    for (const size of [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await visit(page, dashboardHref(d.slug));
      await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
      await chartsDrawn(page);
      expect(await primaryChartTop(page, PRIMARY_PANEL[d.slug] ?? null), `${d.slug} at ${size.width}×${size.height}`).toBeLessThanOrEqual(FIRST_CHART_MAX);
    }
  });
}

test("a dashboard's category crumb opens the gallery filtered to that category", async ({ page }) => {
  const category = "Science & health";
  const inCategory = DASHBOARDS.filter((d) => d.category === category).length;
  await visit(page, dashboardHref("hospital-capacity"));
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: category }).click();
  await hydrated(page);
  await expect(page).toHaveURL(/\/demos\/dashboards\?category=science-health$/);
  await expect(page.getByRole("button", { name: category, exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main a[data-dashboard-tile]")).toHaveCount(inCategory);

  await page.getByRole("button", { name: category, exact: true }).click();
  await expect(page).toHaveURL(/\/demos\/dashboards$/);
  await expect(page.locator("main a[data-dashboard-tile]")).toHaveCount(DASHBOARDS.length);
});

// These dashboards draw one map from the FusionCharts CDN: another host, which a network can block or lose.
for (const slug of ["hospital-capacity", "container-terminal", "earthquake-watch"]) {
  test(`${slug}: a map the CDN can't serve says so in its own panel, and loads on another try`, async ({ page }) => {
    let blocked = true;
    await page.route("https://cdn.fusioncharts.com/**", (route) => (blocked ? route.abort() : route.continue()));
    const mapDrawn = () =>
      page.evaluate(() => {
        const fc = (window as unknown as { FusionCharts?: { items: Record<string, { args?: { type?: string }; hasRendered?: () => boolean }> } }).FusionCharts;
        return Object.values(fc?.items ?? {}).some((chart) => String(chart.args?.type ?? "").startsWith("maps/") && chart.hasRendered?.() === true);
      });

    await visit(page, dashboardHref(slug));
    const notice = page.locator("main").getByRole("alert").filter({ hasText: "This map couldn’t load." });
    await expect(notice).toBeVisible({ timeout: 30_000 });
    // The rest of the dashboard carries on: its charts draw, and the notice for a whole dashboard stays away.
    await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await expect(page.getByText("This dashboard couldn’t load.")).toHaveCount(0);
    expect(await mapDrawn()).toBe(false);

    blocked = false;
    await notice.getByRole("button", { name: "Try again" }).click();
    await expect.poll(mapDrawn, { timeout: 30_000 }).toBe(true);
    await expect(notice).toHaveCount(0);
  });
}

test("moving between dashboards in one tab leaves no errors behind", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop only, to keep the suite fast");
  // Thirty dashboards take about two and a half minutes on their own, and longer while the rest of the suite runs.
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await visit(page, ROUTES.dashboards);
  for (const d of DASHBOARDS) {
    await page.locator(`main ${linkTo(dashboardHref(d.slug))}`).click();
    await expect(page.getByRole("heading", { name: d.title, level: 1 })).toBeVisible();
    await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await chartsDrawn(page);
    if (!STILL.has(d.slug)) await ticked(page);
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Dashboards", exact: true, level: 1 })).toBeVisible();
    await hydrated(page);
  }
  expect(errors).toEqual([]);
});
