import { expect, test, type Page, type ViewportSize } from "@playwright/test";
import { LAB } from "@/lib/lab";
import { collectErrors } from "./helpers";

const narrow = (viewport: ViewportSize | null) => (viewport?.width ?? 0) < 1024;

async function openMapList(page: Page, viewport: ViewportSize | null) {
  if (narrow(viewport)) await page.getByRole("button", { name: /^Browse maps/ }).click();
}

async function openControls(page: Page, viewport: ViewportSize | null) {
  if (narrow(viewport)) await page.getByRole("button", { name: "Customize", exact: true }).click();
}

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
  await expect(page.getByRole("heading", { name: "Charts", exact: true, level: 1 })).toBeVisible();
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

test("map explorer searches and renders a map from the CDN", async ({ page, viewport }) => {
  const errors = collectErrors(page);
  await page.goto("/maps");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  const nav = page.getByRole("navigation", { name: "Maps" });
  await openMapList(page, viewport);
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

test("map explorer snippets use ES imports with a Next.js note", async ({ page, viewport }) => {
  await page.goto("/maps");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await openMapList(page, viewport);
  await page.getByLabel("Search maps").fill("france");
  await page.getByRole("navigation", { name: "Maps" }).getByRole("button", { name: "France", exact: true }).click();
  const code = page.getByRole("region", { name: "Code" });
  const note = code.getByText("In Next.js, load the chart with");
  await expect(code.locator("pre").first()).toContainText('from "fusionmaps/maps/es/fusioncharts.france"');
  await expect(note).toBeVisible();
  await code.getByRole("tab", { name: "TypeScript", exact: true }).click();
  await expect(code.getByText("fusioncharts.d.ts", { exact: true })).toBeVisible();
  await expect(code.locator("pre").first()).toContainText('declare module "fusionmaps/*";');
  await expect(note).toBeVisible();
  await code.getByRole("tab", { name: "HTML", exact: true }).click();
  await expect(code.locator("pre").first()).toContainText("<!doctype html>");
  await expect(note).toHaveCount(0);
});

test("map explorer navigates by continent with versions under each country", async ({ page, viewport }) => {
  await page.goto("/maps");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  const nav = page.getByRole("navigation", { name: "Maps" });
  await openMapList(page, viewport);
  await expect(nav.getByRole("button", { name: "World", exact: true })).toBeVisible();
  for (const continent of ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]) {
    await expect(nav.getByRole("button", { name: new RegExp(`^${continent} \\d+$`) })).toHaveAttribute("aria-expanded", "false");
  }
  await nav.getByRole("button", { name: /^Africa \d+$/ }).click();
  await nav.getByRole("button", { name: "The Gambia", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText("Africa");
  await openMapList(page, viewport);
  await nav.getByRole("button", { name: /^Europe \d+$/ }).click();
  await expect(nav.getByRole("button", { name: "France Departments", exact: true })).toHaveCount(0);
  await nav.getByRole("button", { name: /Show \d+ maps inside France/ }).click();
  await expect(nav.getByRole("button", { name: "France Departments", exact: true })).toBeVisible();
});

test("chart builder applies a preset and exports code for every framework", async ({ page, viewport }) => {
  const errors = collectErrors(page);
  await page.goto("/chart-builder");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await openControls(page, viewport);
  await page.getByRole("button", { name: "Paper" }).click();
  await expect.poll(() => page.locator("main .fc-canvas svg rect[fill='#faf6ee'], main .fc-canvas svg rect[fill='#231f1a']").count(), { timeout: 10_000 }).toBeGreaterThan(0);
  if (narrow(viewport)) await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("radio", { name: "Pie" }).click();
  await page.getByRole("button", { name: "Get code" }).first().click();
  const drawer = page.getByRole("dialog", { name: "Get the code" });
  await expect(drawer.getByText(/my-paper(-dark)?\.theme\.js/)).toBeVisible();
  await expect(drawer.locator("pre").first()).toContainText('type: "theme"');
  for (const tab of ["React", "TypeScript", "Angular", "JavaScript", "HTML"]) {
    await drawer.getByRole("tab", { name: tab, exact: true }).click();
    await expect(drawer.locator("pre").first()).toBeVisible();
  }
  const note = drawer.getByText("In Next.js, load the chart with");
  await expect(note).toHaveCount(0);
  await drawer.getByRole("tab", { name: "React", exact: true }).click();
  await expect(note).toBeVisible();
  await expect(drawer.locator("pre").nth(1)).toContainText('import FusionCharts from "fusioncharts/core";');
  await expect(drawer.locator("pre").nth(1)).toContainText("const ReactFC = ReactFusionCharts.default || ReactFusionCharts;");
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("chart builder offers verified accessible styles with vision simulation", async ({ page, viewport }) => {
  const errors = collectErrors(page);
  await page.goto("/chart-builder");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await openControls(page, viewport);
  await page.getByRole("radio", { name: "Accessible" }).click();
  const presets = page.locator('button[aria-pressed]').filter({ hasText: /Protanopia|Deuteranopia|Tritanopia|Achromatopsia|Universal|Low vision|Calm focus|anomaly/ });
  expect(await presets.count()).toBe(10);
  await expect(page.getByText("WCAG ✓")).toHaveCount(10);
  await page.getByRole("button", { name: /^Deuteranopia/ }).click();
  await expect(page.getByLabel("Simulate vision")).toHaveValue("deuteranopia");
  await expect(page.getByText("Distinct ✓").first()).toBeVisible();
  expect(errors).toEqual([]);
});

const PAPER = "main .fc-canvas svg rect[fill='#faf6ee'], main .fc-canvas svg rect[fill='#231f1a']";

test("on mobile the chart builder shows the chart first and keeps it in view while customizing", async ({ page, viewport }) => {
  test.skip(!narrow(viewport), "mobile layout");
  const errors = collectErrors(page);
  await page.goto("/chart-builder");
  const preview = page.getByRole("img", { name: /chart preview$/ });
  await expect(preview.locator("svg").first()).toBeVisible({ timeout: 30_000 });
  expect((await preview.boundingBox())?.y ?? Infinity).toBeLessThan((viewport?.height ?? 0) * 0.7);

  const panel = page.getByRole("dialog", { name: "Customize" });
  const open = page.getByRole("button", { name: "Customize", exact: true });
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Paper", exact: true })).toBeHidden();

  await open.click();
  await expect(panel).toBeVisible();
  await expect(page.getByRole("button", { name: "Close panel" })).toBeFocused();
  await expect
    .poll(async () => {
      const chart = await preview.boundingBox();
      const sheet = await panel.boundingBox();
      return chart && sheet && chart.y >= 64 && chart.y + chart.height <= sheet.y + 1;
    })
    .toBe(true);

  await panel.getByRole("button", { name: "Paper", exact: true }).click();
  await expect.poll(() => page.locator(PAPER).count(), { timeout: 10_000 }).toBeGreaterThan(0);
  const line = page.getByRole("radio", { name: "Line", exact: true });
  await line.click();
  await expect(line).toHaveAttribute("aria-checked", "true");
  await expect(panel).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Paper", exact: true })).toBeHidden();
  await expect(line).toBeFocused();

  await open.click();
  await expect(panel).toBeVisible();
  await page.getByRole("button", { name: "Close panel" }).click();
  await expect(panel).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(errors).toEqual([]);
});

test("on mobile the map explorer shows the map first and lists maps in a drawer", async ({ page, viewport }) => {
  test.skip(!narrow(viewport), "mobile layout");
  await page.goto("/maps");
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  expect((await page.getByRole("img", { name: /^Map of / }).boundingBox())?.y ?? Infinity).toBeLessThan((viewport?.height ?? 0) / 2);

  const nav = page.getByRole("navigation", { name: "Maps" });
  const drawer = page.getByRole("dialog", { name: "Maps" });
  const open = page.getByRole("button", { name: /^Browse maps/ });
  await expect(nav).toBeHidden();

  await open.click();
  await expect(drawer).toBeVisible();
  await expect(nav).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(open).toBeFocused();

  await open.click();
  await drawer.getByLabel("Search maps").fill("japan");
  await nav.getByRole("button", { name: "Japan", exact: true }).click();
  await expect(drawer).toHaveCount(0);
  await expect(nav).toBeHidden();
  await expect(page.getByRole("heading", { name: "Japan", level: 2 }).first()).toBeVisible();
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
});

test("on desktop the builder and map explorer keep their side columns", async ({ page, viewport }) => {
  test.skip(narrow(viewport), "desktop layout");
  await page.goto("/chart-builder");
  const controls = page.getByRole("complementary", { name: "Customize" });
  const preview = page.getByRole("img", { name: /chart preview$/ });
  await expect(controls.getByRole("button", { name: "Paper" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Customize", exact: true })).toBeHidden();
  const [left, right] = [await controls.boundingBox(), await preview.boundingBox()];
  expect((left?.x ?? 0) + (left?.width ?? 0)).toBeLessThanOrEqual(right?.x ?? 0);

  await page.goto("/maps");
  await expect(page.getByRole("complementary", { name: "Maps" }).getByRole("navigation", { name: "Maps" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Browse maps/ })).toBeHidden();
});
