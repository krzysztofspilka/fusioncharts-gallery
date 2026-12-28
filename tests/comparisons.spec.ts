import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { COMPARISON_ORDER, comparisonHref, DYNAMIC_PATH } from "@/lib/comparisons/paths";
import { ROWS, TABLE_GROUPS } from "@/lib/comparisons/rows";
import { ROUTES } from "@/lib/routes";
import { collectErrors, hydrated, openFromMenu, visit, withBase } from "./helpers";

/**
 * The Comparisons section: the menu item, the sidebar, the overview table, one comparison and the Markdown twins. The
 * libraries are read from the pages themselves, so the spec follows whatever the data holds.
 */

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

/** A link's address as `lib/routes` writes it, without the base path the site may be served under. */
const sitePath = (href: string) => href.slice(withBase("").length) || "/";

/** The section's list in the sidebar, opening the drawer first on a phone. */
async function sidebarList(page: Page) {
  if (!isDesktop(page)) await page.getByRole("button", { name: /^Open the .* list$/ }).click();
  const list = page.getByRole("navigation", { name: "Library comparisons" }).filter({ visible: true });
  await expect(list).toBeVisible();
  return list;
}

/** Every comparison's address, read from the overview's tiles. Leaves the overview open. */
async function comparisonPaths(page: Page): Promise<string[]> {
  await visit(page, ROUTES.comparisons);
  const links = page.locator("main a[data-library-tile]");
  const hrefs = await links.evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(1);
  return hrefs.map(sitePath);
}

test("the menu item opens the section", async ({ page }) => {
  await visit(page, ROUTES.charts);
  await openFromMenu(page, "Comparisons");
  await expect(page).toHaveURL(withBase(ROUTES.comparisons));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Comparisons");
});

test("the overview shows a tile per library, with its logo, in two groups", async ({ page }) => {
  const paths = await comparisonPaths(page);
  await expect(page.getByRole("heading", { level: 2, name: "Commercial" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Open source and free" })).toBeVisible();
  // Dynamic Comparison's tile comes first, above the groups.
  await expect(page.locator("main a[data-dynamic-tile]")).toBeVisible();
  // FusionCharts' own tile leads the commercial group and opens the Dynamic Comparison.
  const own = page.locator("main a[data-own-tile]");
  await expect(own).toHaveCount(1);
  await expect(own).toContainText("FusionCharts");
  await expect(own).toHaveAttribute("href", withBase(DYNAMIC_PATH));
  expect(await page.locator('section[aria-labelledby="kind-commercial"] li a').first().getAttribute("data-own-tile")).toBe("");
  const tiles = page.locator("main a[data-library-tile]");
  await expect(tiles).toHaveCount(paths.length);
  // Every logo loads: scroll each into view, as they load lazily, then read its size.
  for (const img of await tiles.locator("img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.getByText(/facts? (were )?checked/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "View as Markdown" })).toBeVisible();
});

test("the sidebar lists the libraries and marks the current one", async ({ page }) => {
  const paths = await comparisonPaths(page);
  await visit(page, paths[0]);
  let list = await sidebarList(page);
  // The overview and Dynamic Comparison, then one row per library.
  await expect(list.getByRole("link")).toHaveCount(paths.length + 2);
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

test("a comparison shows its table and both lists of points, with one link to each product's website", async ({ page }) => {
  const [path] = await comparisonPaths(page);
  await visit(page, path);
  const table = page.getByRole("table", { name: /fact by fact/ });
  await expect(table).toBeVisible();
  // The header row, then each group's heading row and one row per fact, and one for the websites.
  await expect(table.getByRole("row")).toHaveCount(ROWS.length + 1 + TABLE_GROUPS.length + 1);
  for (const group of TABLE_GROUPS) await expect(table.getByRole("rowheader", { name: group.label, exact: true })).toBeVisible();
  for (const row of ROWS) await expect(table.getByRole("rowheader", { name: new RegExp(`^${row.label}`) })).toBeVisible();
  // The only links out of the table are the two in the last group: each product's own website.
  const site = table.getByRole("row", { name: /^Website/ });
  await expect(site.getByRole("link")).toHaveCount(2);
  await expect(site.getByRole("link").first()).toHaveText("fusioncharts.com");
  await expect(table.getByRole("link")).toHaveCount(2);
  await expect(page.locator('main a[href^="http"]')).toHaveCount(2);

  await expect(page.getByRole("heading", { name: "Side by side comparison" })).toBeVisible();
  await expect(page.getByText(/facts? checked/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "View as Markdown" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Where .+ shines$/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where FusionCharts fits better" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sources" })).toHaveCount(0);
  await expect(page.getByText("Product names and logos are trademarks of their owners.")).toBeVisible();

  // Nothing makes the page scroll sideways, on a phone either.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

/** The code files the widgets show, and run. */
const CODE = join(process.cwd(), "src/lib/comparisons/code");
const CODES = readdirSync(CODE).map((name) => readFileSync(join(CODE, name), "utf8").trimEnd());
/** Libraries whose licenses don't cover a page like this one: their half says so, and shows its code. */
const UNDRAWN = ["highcharts", "apexcharts", "syncfusion", "kendo-ui"];
const PICTURES = ["google-charts", "matplotlib", "quickchart"];

for (const slug of COMPARISON_ORDER.filter((each) => each !== "fusioncharts")) {
  test(`${slug}: both charts show side by side, and one click turns both to code`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, comparisonHref(slug));
    const widget = page.locator("[data-compare-widget]");
    await widget.scrollIntoViewIfNeeded();
    // Two tabs, and nothing else to press.
    await expect(widget.getByRole("tab")).toHaveText(["Preview", "Code"]);
    await expect(widget.getByRole("button")).toHaveCount(0);

    const preview = widget.getByRole("tabpanel", { name: "Preview" });
    const halves = preview.locator("[data-half]");
    await expect(halves).toHaveCount(2);
    await expect(halves.first()).toHaveAttribute("data-half", "FusionCharts");
    await expect(halves.first().locator('[data-chart="drawn"] svg').first()).toBeVisible({ timeout: 30_000 });
    const rival = halves.last();
    if (UNDRAWN.includes(slug)) await expect(rival.getByText("Preview not available")).toBeVisible();
    else if (PICTURES.includes(slug)) await expect.poll(() => rival.locator("img:visible").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    else await expect(rival.locator('[data-chart="drawn"] :is(svg, canvas)').first()).toBeVisible({ timeout: 30_000 });

    // Equal halves: beside each other on a wide screen, FusionCharts above on a phone.
    const [left, right] = [await halves.first().boundingBox(), await halves.last().boundingBox()];
    if (!left || !right) throw new Error("A half has no box");
    expect(Math.abs(left.width - right.width)).toBeLessThanOrEqual(2);
    if (isDesktop(page)) expect(right.x).toBeGreaterThanOrEqual(left.x + left.width - 1);
    else expect(right.y).toBeGreaterThanOrEqual(left.y + left.height - 1);

    const height = (await widget.boundingBox())?.height;
    await widget.getByRole("tab", { name: "Code" }).click();
    await expect(preview).toBeHidden();
    const codes = widget.getByRole("tabpanel", { name: "Code" }).locator("pre");
    await expect(codes).toHaveCount(2);
    // Our half shows one theme, as an app needs no more. The other shows the file it runs.
    await expect(codes.first()).toBeVisible();
    await expect(codes.first()).toContainText('"nova-light"');
    await expect(codes.first()).not.toContainText(/dark/i);
    await expect(codes.last()).toBeVisible();
    expect(CODES).toContain((await codes.last().textContent())?.trimEnd());
    expect((await widget.boundingBox())?.height).toBe(height);
    await widget.getByRole("tab", { name: "Preview" }).click();
    await expect(halves.first()).toBeVisible();
    await expect(codes.first()).toBeHidden();

    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("the arrow keys move between the two charts' tabs", async ({ page }) => {
  await visit(page, comparisonHref("chart-js"));
  const widget = page.locator("[data-compare-widget]");
  await widget.scrollIntoViewIfNeeded();
  await expect(widget.locator('[data-chart="drawn"]')).toHaveCount(2, { timeout: 30_000 });
  await widget.getByRole("tab", { name: "Preview" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(widget.getByRole("tab", { name: "Code" })).toBeFocused();
  await expect(widget.getByRole("tab", { name: "Code" })).toHaveAttribute("aria-selected", "true");
  // The code comes next, so the keyboard can scroll it.
  await page.keyboard.press("Tab");
  await expect(widget.getByLabel("FusionCharts code")).toBeFocused();
  await widget.getByRole("tab", { name: "Code" }).focus();
  await page.keyboard.press("Home");
  await expect(widget.getByRole("tab", { name: "Preview" })).toBeFocused();
  await expect(widget.getByRole("tabpanel", { name: "Preview" })).toBeVisible();
});

test("both charts follow the site's theme without a reload", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fc-theme", "light"));
  await visit(page, comparisonHref("d3"));
  const widget = page.locator("[data-compare-widget]");
  await widget.scrollIntoViewIfNeeded();
  await expect(widget.locator('[data-chart="drawn"]')).toHaveCount(2, { timeout: 30_000 });
  const ink = (half: string, selector: string) => widget.locator(`[data-half="${half}"]`).locator(selector).first().evaluate((el) => getComputedStyle(el).fill);
  const label = 'text:text-is("Japan")';
  await expect(widget.locator(`[data-half="FusionCharts"]`).locator(label).first()).toBeVisible();
  const light = [await ink("FusionCharts", label), await ink("D3", label)];
  await page.getByRole("combobox", { name: "Theme", exact: true }).selectOption("dark");
  await expect.poll(() => ink("D3", label)).not.toBe(light[1]);
  await expect.poll(() => ink("FusionCharts", label)).not.toBe(light[0]);
  // One chart in each half: the light one is gone.
  await expect(widget.locator('[data-half="D3"] svg')).toHaveCount(1);
  await expect(widget.locator('[data-half="FusionCharts"] .fusioncharts-container')).toHaveCount(1);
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
  expect(text).toContain("\n## The same chart in both\n");
  expect(text.match(/^```js$/gm)).toHaveLength(2);
  expect(text).toContain("\n## Side by side comparison\n");
  expect(text).toContain("\n### Enterprise maturity\n");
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

/** Dynamic Comparison's column headers, after the row names: FusionCharts, then each library. */
const dynamicHeads = (page: Page) => page.getByRole("table").locator("thead th[data-column]");

test("the Dynamic Comparison tile opens it, with FusionCharts, Highcharts and ECharts", async ({ page }) => {
  await visit(page, ROUTES.comparisons);
  await page.locator("main a[data-dynamic-tile]").click();
  await expect(page).toHaveURL(withBase(DYNAMIC_PATH));
  await hydrated(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dynamic Comparison");
  const heads = await dynamicHeads(page).evaluateAll((all) => all.map((th) => th.getAttribute("data-column")));
  expect(heads).toEqual(["fusioncharts", "highcharts", "echarts"]);
  for (const group of TABLE_GROUPS) await expect(page.getByRole("rowheader", { name: group.label, exact: true })).toHaveCount(1);
  // One link out for each column: the product's own website.
  await expect(page.getByRole("table").locator('a[href^="http"]')).toHaveText(["fusioncharts.com", "highcharts.com", "echarts.apache.org"]);
  // Nothing above the table but the heading: no picks, filters or toggles.
  await expect(page.getByRole("button", { name: "Notes" })).toHaveCount(0);
  await expect(page.getByText("Quick picks")).toHaveCount(0);
});

test("Dynamic Comparison adds and removes libraries, and keeps them in the address", async ({ page }) => {
  await visit(page, `${DYNAMIC_PATH}?with=highcharts`);
  await hydrated(page);
  await expect(dynamicHeads(page)).toHaveCount(2);

  // Add one from the picker that the table's own button opens, found by its search box.
  await page.getByRole("button", { name: "Add library" }).click();
  const picker = page.getByRole("dialog", { name: "Add libraries" });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole("searchbox", { name: "Search libraries" })).toBeFocused();
  await picker.getByRole("searchbox", { name: "Search libraries" }).fill("plotly");
  await picker.getByRole("button", { name: /^Plotly\.js/ }).click();
  await expect(picker.getByRole("button", { name: /^Plotly\.js/ })).toHaveAttribute("aria-pressed", "true");
  await picker.getByRole("button", { name: "Done" }).click();
  await expect(picker).toBeHidden();
  await expect(page).toHaveURL(/[?&]with=highcharts,plotly$/);
  await expect(dynamicHeads(page)).toHaveCount(3);

  // Remove one from its column.
  await page.getByRole("button", { name: "Remove Highcharts" }).click();
  await expect(page).toHaveURL(/[?&]with=plotly$/);
  await expect(dynamicHeads(page)).toHaveCount(2);

  // The address alone brings the libraries back.
  await page.reload();
  await hydrated(page);
  await expect(dynamicHeads(page)).toHaveCount(2);
  await expect(dynamicHeads(page).nth(1)).toHaveAttribute("data-column", "plotly");
});

test("Dynamic Comparison keeps the focus on a remove button as libraries go, then on Add library", async ({ page }) => {
  await visit(page, `${DYNAMIC_PATH}?with=highcharts,echarts,d3`);
  await expect(dynamicHeads(page)).toHaveCount(4);
  const remove = (library: string) => page.getByRole("button", { name: new RegExp(`^Remove ${library}`) });
  // The library after the one removed takes the focus; after the last, the one before; then the button that adds one.
  await remove("Highcharts").focus();
  await page.keyboard.press("Enter");
  await expect(remove("Apache ECharts")).toBeFocused();
  await remove("D3").focus();
  await page.keyboard.press("Enter");
  await expect(remove("Apache ECharts")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dynamicHeads(page)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Add library" })).toBeFocused();
});

test("a comparison with a long package name still fits a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await visit(page, comparisonHref("google-charts"));
  await expect(page.getByText("@types/google.visualization").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("an open menu lies over the Dynamic Comparison's fixed cells", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "the menu of a wide screen");
  await visit(page, DYNAMIC_PATH);
  await page.evaluate(() => scrollTo(0, 200));
  await page.getByRole("button", { name: "Resources", exact: true }).click();
  const box = page.locator("[data-open] .bar-box");
  await expect(box).toBeVisible();
  await page.waitForTimeout(400);
  const covered = await box.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    const points = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((x) => [0.1, 0.5, 0.95].map((y) => [left + width * x, top + height * y]));
    return points.filter(([x, y]) => !el.contains(document.elementFromPoint(x, y))).length;
  });
  expect(covered).toBe(0);
});

test("Dynamic Comparison scrolls sideways once the libraries don't fit, keeping FusionCharts and the add button in view", async ({ page }) => {
  const every = COMPARISON_ORDER.filter((slug) => slug !== "fusioncharts");
  await visit(page, `${DYNAMIC_PATH}?with=${every.join(",")}`);
  await hydrated(page);
  await expect(dynamicHeads(page)).toHaveCount(every.length + 1);
  const scroller = page.locator("[data-dynamic-scroller]");
  await expect.poll(() => scroller.evaluate((el) => el.scrollWidth > el.clientWidth + 200)).toBe(true);
  const fc = dynamicHeads(page).first();
  const add = page.getByRole("button", { name: "Add library" });
  const [fcBefore, addBefore] = [await fc.boundingBox(), await add.boundingBox()];
  await scroller.evaluate((el) => el.scrollTo({ left: el.scrollWidth / 2 }));
  await expect.poll(() => scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(200);
  const [fcAfter, addAfter] = [await fc.boundingBox(), await add.boundingBox()];
  expect(Math.abs((fcAfter?.x ?? 0) - (fcBefore?.x ?? 0))).toBeLessThanOrEqual(1);
  // The button stands above the table, at its right edge, so it never moves with the columns.
  expect(addAfter).toEqual(addBefore);
  expect(addBefore!.y + addBefore!.height).toBeLessThan((await scroller.boundingBox())!.y);
  // The page itself never scrolls sideways; only the table's frame does.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("links out of the section are nofollow, except to FusionCharts' own sites", async ({ page }) => {
  const [path] = await comparisonPaths(page);
  for (const address of [path, DYNAMIC_PATH]) {
    await visit(page, address);
    await hydrated(page);
    const links = await page.locator('main a[href^="http"]').evaluateAll((all) => all.map((a) => ({ href: a.getAttribute("href") ?? "", rel: a.getAttribute("rel") ?? "" })));
    expect(links.length, address).toBeGreaterThan(1);
    for (const { href, rel } of links) {
      const own = /^(.+\.)?fusioncharts\.com$/.test(new URL(href).hostname);
      expect(rel.split(" ").includes("nofollow"), `${address}: ${href}`).toBe(!own);
    }
  }
});
