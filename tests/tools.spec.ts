import { expect, test } from "@playwright/test";
import { LAB } from "@/lib/lab";
import { collectErrors } from "./helpers";

test("demos page opens with every advanced demo", async ({ page }) => {
  await page.goto("/");
  const first = page.locator("section[aria-labelledby^='gh-']").first();
  await expect(first.getByRole("heading", { name: "Advanced", level: 2 })).toBeVisible();
  for (const item of LAB) await expect(first.locator(`a[href="/advanced/${item.slug}"]`)).toBeVisible();
  await page.getByRole("button", { name: "Advanced", exact: true }).click();
  await expect(page.locator("section[aria-labelledby^='gh-']")).toHaveCount(1);
});

test("old Off the Charts links redirect", async ({ page }) => {
  await page.goto("/off-the-charts/hedge-fund");
  await expect(page).toHaveURL(/\/advanced\/hedge-fund$/);
  await page.goto("/off-the-charts");
  await expect(page.getByRole("heading", { name: "Explore demos", level: 1 })).toBeVisible();
});

for (const item of LAB) {
  test(`advanced demo ${item.slug} renders without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/advanced/${item.slug}`);
    await expect(page.getByRole("heading", { name: item.title, level: 1 })).toBeVisible();
    await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });
}

test("map explorer searches and renders a map from the CDN", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/maps");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  const nav = page.getByRole("navigation", { name: "Maps" });
  await page.getByLabel("Search maps").fill("bavaria");
  await nav.getByRole("button", { name: "Bavaria", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Bavaria", level: 2 }).first()).toBeVisible();
  await expect.poll(() => page.locator("main .fc-canvas svg path").count(), { timeout: 30_000 }).toBeGreaterThan(6);
  for (const tab of ["React", "TypeScript", "Angular", "JavaScript", "HTML"]) {
    await expect(page.getByRole("tab", { name: tab, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Related maps" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("button", { name: "Germany" })).toBeVisible();
  await expect(page.locator("figure figcaption").first()).toHaveCSS("user-select", "none");
  await expect(page.getByText("Did you know")).toBeVisible();
  await page.getByRole("radio", { name: "Ocean" }).click();
  await expect(page.getByRole("radio", { name: "Ocean" })).toHaveAttribute("aria-checked", "true");
  expect(errors).toEqual([]);
});

test("map explorer navigates by continent with versions under each country", async ({ page }) => {
  await page.goto("/maps");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  const nav = page.getByRole("navigation", { name: "Maps" });
  await expect(nav.getByRole("button", { name: "World", exact: true })).toBeVisible();
  for (const continent of ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]) {
    await expect(nav.getByRole("button", { name: new RegExp(`^${continent} \\d+$`) })).toHaveAttribute("aria-expanded", "false");
  }
  await nav.getByRole("button", { name: /^Africa \d+$/ }).click();
  await nav.getByRole("button", { name: "The Gambia", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText("Africa");
  await nav.getByRole("button", { name: /^Europe \d+$/ }).click();
  await expect(nav.getByRole("button", { name: "France Departments", exact: true })).toHaveCount(0);
  await nav.getByRole("button", { name: /Show \d+ maps inside France/ }).click();
  await expect(nav.getByRole("button", { name: "France Departments", exact: true })).toBeVisible();
});

test("chart builder applies a preset and exports code for every framework", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/chart-builder");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Paper" }).click();
  await expect.poll(() => page.locator("main .fc-canvas svg rect[fill='#faf6ee'], main .fc-canvas svg rect[fill='#231f1a']").count(), { timeout: 10_000 }).toBeGreaterThan(0);
  await page.getByRole("radio", { name: "Pie" }).click();
  await page.getByRole("button", { name: "Get code" }).first().click();
  const drawer = page.getByRole("dialog", { name: "Get the code" });
  await expect(drawer.getByText(/my-paper(-dark)?\.theme\.js/)).toBeVisible();
  await expect(drawer.locator("pre").first()).toContainText('type: "theme"');
  for (const tab of ["React", "TypeScript", "Angular", "JavaScript", "HTML"]) {
    await drawer.getByRole("tab", { name: tab, exact: true }).click();
    await expect(drawer.locator("pre").first()).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("chart builder offers verified accessible styles with vision simulation", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/chart-builder");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("radio", { name: "Accessible" }).click();
  const presets = page.locator('button[aria-pressed]').filter({ hasText: /Protanopia|Deuteranopia|Tritanopia|Achromatopsia|Universal|Low vision|Calm focus|anomaly/ });
  expect(await presets.count()).toBe(10);
  await expect(page.getByText("WCAG ✓")).toHaveCount(10);
  await page.getByRole("button", { name: /^Deuteranopia/ }).click();
  await expect(page.getByLabel("Simulate vision")).toHaveValue("deuteranopia");
  await expect(page.getByText("Distinct ✓").first()).toBeVisible();
  expect(errors).toEqual([]);
});
