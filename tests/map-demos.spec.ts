import { expect, test } from "@playwright/test";
import { MAP_DEMOS, mapDemoHref } from "@/lib/map-demos";
import { collectErrors } from "./helpers";

test("every map example has copy, key elements and the map packs", () => {
  expect(new Set(MAP_DEMOS.map((d) => d.slug)).size).toBe(MAP_DEMOS.length);
  for (const d of MAP_DEMOS) {
    expect(d.about.length, d.slug).toBeGreaterThan(0);
    expect(d.elements.length, d.slug).toBeGreaterThanOrEqual(3);
    expect(d.packs, d.slug).toContain("maps");
    expect(d.tagline.length, d.slug).toBeLessThanOrEqual(40);
    for (const text of [d.title, d.tagline, d.summary, ...d.about, ...d.elements.flatMap((e) => [e.name, e.text])]) {
      expect(text, d.slug).not.toContain("·");
      expect(text, d.slug).not.toContain("Coming soon");
    }
  }
});

test("the maps sidebar links to every map example, and the old gallery redirects to maps", async ({ page }) => {
  await page.goto("/maps");
  for (const d of MAP_DEMOS) await expect(page.locator(`a[href="${mapDemoHref(d.slug)}"]`).first()).toBeAttached();
  await page.goto("/maps/examples");
  await expect(page).toHaveURL(/\/maps$/);
});

for (const d of MAP_DEMOS) {
  test(`map example ${d.slug} renders with the map first and without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(mapDemoHref(d.slug));
    await expect(page.getByRole("heading", { name: d.title, level: 1 })).toBeVisible();
    // The first chart on the page, in reading order, is the map.
    const firstChart = () =>
      page.evaluate(() => {
        const fc = (window as unknown as { FusionCharts?: { items: Record<string, { args?: { type?: string } }> } }).FusionCharts;
        const first = [...document.querySelectorAll("main .fusioncharts-container")].find((el) => el.getBoundingClientRect().width > 0);
        return first && fc ? String(fc.items[first.id]?.args?.type ?? "") : "";
      });
    await expect.poll(firstChart, { timeout: 45_000 }).toMatch(/^maps\//);
    await expect(page.getByRole("heading", { name: "About this example" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What matters most" })).toBeVisible();
    await expect(page.locator("main [data-live]")).toHaveAttribute("data-live", "on");
    await page.waitForTimeout(1500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
}
