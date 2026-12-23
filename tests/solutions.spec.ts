import { expect, test } from "@playwright/test";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { SOLUTIONS } from "@/lib/solutions";
import { ROUTES } from "@/lib/routes";
import { collectErrors, visit, withBase } from "./helpers";

test.describe("solutions catalog", () => {
  test("twelve industries with short copy and dashboards from the catalog", () => {
    expect(SOLUTIONS).toHaveLength(12);
    expect(new Set(SOLUTIONS.map((s) => s.slug)).size).toBe(SOLUTIONS.length);
    const known = DASHBOARDS.map((d) => d.slug);
    for (const s of SOLUTIONS) {
      expect(s.description.length, s.slug).toBeLessThanOrEqual(90);
      expect(s.useCases.length, s.slug).toBeGreaterThanOrEqual(2);
      expect(s.useCases.length, s.slug).toBeLessThanOrEqual(3);
      expect((s.dashboards ?? []).length, s.slug).toBeLessThanOrEqual(2);
      for (const slug of s.dashboards ?? []) expect(known, s.slug).toContain(slug);
      for (const text of [s.title, s.description, ...s.useCases]) {
        expect(text, s.slug).not.toContain("·");
        expect(text, s.slug).not.toMatch(/\.$/);
      }
    }
  });
});

test("solutions page shows twelve industry tiles without horizontal overflow", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.solutions);
  await expect(page.getByRole("heading", { name: "Solutions", exact: true, level: 1 })).toBeVisible();

  const tiles = page.locator('main ul[aria-label="Industries"] > li');
  await expect(tiles).toHaveCount(SOLUTIONS.length);
  await expect(tiles).toHaveCount(12);
  for (const s of SOLUTIONS) await expect(page.getByRole("heading", { name: s.title, exact: true, level: 2 })).toBeVisible();
  await expect(page.locator("main a.dash-tile")).toHaveCount(0);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("dashboard links on solution tiles open dashboards from the catalog", async ({ page, request }) => {
  await visit(page, ROUTES.solutions);
  const hrefs = await page.locator('main ul[aria-label="Industries"] > li a').evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  const expected = SOLUTIONS.flatMap((s) => (s.dashboards ?? []).map((slug) => withBase(dashboardHref(slug))));
  expect(hrefs).toEqual(expected);

  const catalog = DASHBOARDS.map((d) => withBase(dashboardHref(d.slug)));
  for (const href of new Set(hrefs)) {
    expect(catalog).toContain(href);
    const response = await request.get(href!);
    expect(response.status(), href!).toBe(200);
  }
});

