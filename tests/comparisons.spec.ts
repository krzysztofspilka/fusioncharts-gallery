import { expect, test, type Page } from "@playwright/test";
import { ROWS } from "@/lib/comparisons/rows";
import { ROUTES } from "@/lib/routes";
import { collectErrors, hydrated, visit, withBase } from "./helpers";

/**
 * The Comparisons section: the menu item, the sidebar, the overview table, one comparison and the Markdown twins. The
 * libraries are read from the pages themselves, so the spec follows whatever the data holds.
 */

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

/** A link's address as `lib/routes` writes it, without the base path the site may be served under. */
const sitePath = (href: string) => href.slice(withBase("").length) || "/";

/** The section's list in the sidebar, opening the drawer first on a phone. */
async function sidebarList(page: Page) {
  if (!isDesktop(page)) await page.getByRole("button", { name: /^open .*menu$/i }).click();
  const list = page.getByRole("navigation", { name: "Library comparisons" }).filter({ visible: true });
  await expect(list).toBeVisible();
  return list;
}

/** Every comparison's address, read from the overview's grid of links. Leaves the overview open. */
async function comparisonPaths(page: Page): Promise<string[]> {
  await visit(page, ROUTES.comparisons);
  const links = page.locator("main li").getByRole("link", { name: /^FusionCharts vs / });
  const hrefs = await links.evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(1);
  return hrefs.map(sitePath);
}

test("the menu item opens the section", async ({ page }) => {
  await visit(page, ROUTES.charts);
  if (isDesktop(page)) {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /^Comparisons/ }).click();
  } else {
    await page.getByRole("button", { name: "Site menu" }).click();
    await page.getByRole("menuitem", { name: /^Comparisons/ }).click();
  }
  await expect(page).toHaveURL(withBase(ROUTES.comparisons));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Comparisons");
  if (isDesktop(page)) {
    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /^Comparisons/ })).toHaveAttribute("aria-current", "page");
  }
});

test("the overview table lists every library, FusionCharts first", async ({ page }) => {
  const paths = await comparisonPaths(page);
  const table = page.getByRole("table", { name: /key facts/ });
  await expect(table).toBeVisible();
  const rows = table.locator("tbody tr");
  await expect(rows).toHaveCount(paths.length + 1);
  await expect(rows.first().locator("th")).toHaveText("FusionCharts");
  await expect(table.locator("thead th")).toHaveCount(7);
  // Each other library's name links to its comparison, in the grid's order.
  const linked = await rows.locator("th a").evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""));
  expect(linked.map(sitePath)).toEqual(paths);
});

test("the sidebar lists the libraries and marks the current one", async ({ page }) => {
  const paths = await comparisonPaths(page);
  await visit(page, paths[0]);
  let list = await sidebarList(page);
  // The overview, then one row per library.
  await expect(list.getByRole("link")).toHaveCount(paths.length + 1);
  await expect(list.locator('a[aria-current="page"]')).toHaveCount(1);
  await expect(list.locator('a[aria-current="page"]')).toHaveAttribute("href", withBase(paths[0]));

  // A real click on another library opens its page and moves the mark there.
  const other = list.locator(`a[href="${withBase(paths[1])}"]`);
  const name = (await other.textContent())?.trim() ?? "";
  await other.click();
  await expect(page).toHaveURL(withBase(paths[1]));
  await hydrated(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`FusionCharts vs ${name}`);
  list = await sidebarList(page);
  await expect(list.locator('a[aria-current="page"]')).toHaveAttribute("href", withBase(paths[1]));
});

test("a comparison shows its table, both lists of points and its sources", async ({ page }) => {
  const [path] = await comparisonPaths(page);
  await visit(page, path);
  const table = page.getByRole("table", { name: /fact by fact/ });
  await expect(table).toBeVisible();
  // The header row, then one row per fact.
  await expect(table.getByRole("row")).toHaveCount(ROWS.length + 1);
  for (const row of ROWS) await expect(table.getByRole("rowheader", { name: new RegExp(`^${row.label}`) })).toBeVisible();
  // Every answer links to the page that confirms it.
  expect(await table.locator('a[target="_blank"][href^="https://"]').count()).toBe(ROWS.length * 2);

  await expect(page.getByRole("heading", { name: /^Where .+ shines$/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where FusionCharts fits better" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sources", exact: true })).toBeVisible();
  const sources = await page.locator('section[aria-labelledby="sources"] li a').evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""));
  expect(sources.length).toBeGreaterThanOrEqual(4);
  for (const href of sources) expect(href).toMatch(/^https:\/\//);

  // Nothing makes the page scroll sideways, on a phone either.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("each page has a Markdown twin", async ({ page, request }) => {
  const [path] = await comparisonPaths(page);
  const overview = await request.get(withBase(`${ROUTES.comparisons}.md`));
  expect(overview.status()).toBe(200);
  expect(overview.headers()["content-type"]).toMatch(/^text\/markdown/);
  expect(await overview.text()).toMatch(/^---\n[\s\S]*?\n---\n\n# Comparisons\n/);
  const twin = await request.get(withBase(`${path}.md`));
  expect(twin.status()).toBe(200);
  expect(twin.headers()["content-type"]).toMatch(/^text\/markdown/);
  const text = await twin.text();
  expect(text).toMatch(/\n# FusionCharts vs .+\n/);
  expect(text).toContain("\n## Side by side\n");
  expect(text).toContain("\n## Sources\n");
});

for (const theme of ["light", "dark"] as const) {
  test(`no console errors in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((mode) => localStorage.setItem("fc-theme", mode), theme);
    const errors = collectErrors(page);
    const [path] = await comparisonPaths(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await visit(page, path);
    await expect(page.getByRole("table", { name: /fact by fact/ })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
