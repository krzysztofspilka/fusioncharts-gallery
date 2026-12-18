import { expect, test } from "@playwright/test";
import { DASHBOARD_CATEGORIES, DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { subscribeTick, tickSubscribers } from "@/components/dashboards/kit/clock";
import { collectErrors } from "./helpers";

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
  await page.goto("/dashboards");
  await expect(page.getByRole("heading", { name: "Dashboards", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "All", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main h2")).toHaveCount(0);
  await expect(page.locator("main a.dash-tile")).toHaveCount(DASHBOARDS.length);
  for (const d of DASHBOARDS) await expect(page.locator(`main a[href="${dashboardHref(d.slug)}"]`)).toBeVisible();

  await page.getByRole("button", { name: "Industry", exact: true }).click();
  await expect(page.locator("main a.dash-tile")).toHaveCount(DASHBOARDS.filter((d) => d.category === "Industry").length);
  await page.getByRole("button", { name: "Industry", exact: true }).click();
  await page.getByLabel("Search dashboards").fill("flight director");
  await expect(page.locator(`main a[href="${dashboardHref("mars-mission")}"]`)).toBeVisible();
  await expect(page.locator("main a[href^='/dashboards/']")).toHaveCount(1);

  await page.goto("/");
  await expect(page.locator("main a[href^='/dashboards/'], main a[href^='/advanced/']")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Advanced", exact: true })).toHaveCount(0);
});

test("old advanced links redirect to dashboards", async ({ page }) => {
  await page.goto("/advanced/hedge-fund");
  await expect(page).toHaveURL(/\/dashboards\/hedge-fund$/);
  await page.goto("/off-the-charts/match-day");
  await expect(page).toHaveURL(/\/dashboards\/match-day$/);
  await page.goto("/advanced");
  await expect(page).toHaveURL(/\/dashboards$/);
});

test("tile art stays still until the tile is hovered", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dashboards");
  const tile = page.locator(`main a[href="${dashboardHref("ops-center")}"]`);
  await expect(tile).toBeVisible();
  const running = () => tile.evaluate((el) => el.querySelectorAll("svg").length > 0 && [...el.querySelectorAll("svg, svg *")].some((n) => n.getAnimations().length > 0));
  await expect.poll(running).toBe(false);
  await tile.hover();
  await expect.poll(running).toBe(true);
  await page.mouse.move(0, 0);
  await expect.poll(running).toBe(false);
});

for (const d of DASHBOARDS) {
  test(`dashboard ${d.slug} renders with its about section and without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(dashboardHref(d.slug));
    await expect(page.getByRole("heading", { name: d.title, level: 1 })).toBeVisible();
    await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { name: "About this dashboard" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What matters most" })).toBeVisible();
    await expect(page.getByText("How it’s built")).toHaveCount(0);
    await expect(page.locator("main [data-live]")).toHaveAttribute("data-live", "on");
    await page.waitForTimeout(1500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
}

test("moving between dashboards in one tab leaves no errors behind", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop only, to keep the suite fast");
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  await page.goto("/dashboards");
  for (const d of DASHBOARDS) {
    await page.locator(`main a[href="${dashboardHref(d.slug)}"]`).click();
    await expect(page.getByRole("heading", { name: d.title, level: 1 })).toBeVisible();
    await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(2500);
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Dashboards", exact: true, level: 1 })).toBeVisible();
    await page.waitForTimeout(800);
  }
  expect(errors).toEqual([]);
});
