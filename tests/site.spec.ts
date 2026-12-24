import { expect, test } from "@playwright/test";
import { chartHref, neighbors } from "@/lib/catalog";
import { ROUTES } from "@/lib/routes";
import { CHART_SVG, collectErrors, hydrated, linkTo, visit, withBase } from "./helpers";

/** A demo's address, by its slug. */
const demo = (slug: string) => chartHref({ slug });

test("robots.txt disallows all crawlers", async ({ request }) => {
  const body = await (await request.get(withBase("/robots.txt"))).text();
  expect(body).toMatch(/User-Agent:\s*\*/i);
  expect(body).toMatch(/Disallow:\s*\//i);
});

test("home page has one main heading, the header and the footer, and no sidebar", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.home);
  // The home page is the story; its title is the story's copy, so the test asks for one main heading, not its words.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "FusionCharts home" })).toBeVisible();
  await expect(page.locator("footer")).toBeVisible();
  await expect(page.locator("aside")).toHaveCount(0);
  await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open chart menu" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("overview shows the intro and the gallery", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.charts);
  await expect(page.getByRole("heading", { name: "Charts", exact: true, level: 1 })).toBeVisible();
  await expect(page.locator(linkTo("/off-the-charts"))).toHaveCount(0);
  await expect(page.locator(`main ${linkTo(demo("column-chart"))}`)).toBeVisible();
  await expect(page.getByText(/newly added demos/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /open a chart/i })).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test("gallery shows three tiles per row beside the sidebar on desktop", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1280, "desktop layout");
  await visit(page, ROUTES.charts);
  const tops = await page
    .locator(`section[aria-labelledby="gh-column-bar"] a[href^="${withBase(ROUTES.charts)}/"]`)
    .evaluateAll((tiles) => tiles.slice(0, 4).map((t) => Math.round(t.getBoundingClientRect().top)));
  expect(new Set(tops.slice(0, 3)).size).toBe(1);
  expect(tops[3]).toBeGreaterThan(tops[0]);
});

test("category chips filter the gallery without jumping the page", async ({ page }) => {
  await visit(page, ROUTES.charts);
  await page.evaluate(() => window.scrollTo(0, 400));
  const before = await page.evaluate(() => window.scrollY);
  await expect(page.getByRole("button", { name: "Maps", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Gauges & KPI", exact: true }).click();
  await expect(page.locator("section[aria-labelledby^='gh-']")).toHaveCount(1);
  await expect(page.locator('section[aria-labelledby="gh-kpi"]')).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(before);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.locator("section[aria-labelledby^='gh-']").first()).toBeVisible();
  expect(await page.locator("section[aria-labelledby^='gh-']").count()).toBeGreaterThan(10);
});

test("gallery search matches titles and tags, not group labels", async ({ page }) => {
  await visit(page, ROUTES.charts);
  const search = page.getByLabel("Search the chart gallery");
  await search.fill("hierarchy");
  await expect(page.locator(`main ${linkTo(demo("tree-map"))}`)).toBeVisible();
  await expect(page.locator(`main ${linkTo(demo("column-chart"))}`)).toHaveCount(0);
  await search.fill("definitely-no-such-chart");
  await expect(page.locator("main").getByText(/no charts match/i)).toBeVisible();
});

test("header has the site sections in order, the AI Builder link and no trial button", async ({ page, viewport }) => {
  await visit(page, ROUTES.charts);
  const header = page.locator("header").first();
  await expect(page.getByRole("link", { name: "Start free trial" })).toHaveCount(0);
  await expect(header.getByText(/deploy/i)).toHaveCount(0);
  await expect(page.locator('a[href*="vercel.com"]')).toHaveCount(0);
  await expect(page.getByText("Create with AI")).toHaveCount(0);
  if ((viewport?.width ?? 0) >= 1024) {
    const ai = header.getByRole("link", { name: /AI Builder/ });
    await expect(ai).toHaveAttribute("target", "_blank");
    await expect(ai).toHaveAttribute("title", "FusionDev AI");
    const names = await header.getByRole("navigation", { name: "Primary" }).getByRole("link").allTextContents();
    expect(names.map((n) => n.trim())).toEqual(["Charts", "Stock", "Maps", "Dashboards", "Comparisons new", "Editor", "AI Builder"]);
  }
});

test("logo loads and returns to the home page", async ({ page }) => {
  await visit(page, demo("column-chart"));
  const logo = page.getByRole("link", { name: "FusionCharts home" });
  await expect(logo).toBeVisible();
  await logo.click();
  await expect(page).toHaveURL(withBase(ROUTES.home));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("chart page shows about, where it works best and related charts", async ({ page }) => {
  await visit(page, demo("bubble-chart"));
  await expect(page.getByRole("heading", { name: "About this chart" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where it works best" })).toBeVisible();
  const points = page.locator('section[aria-labelledby="best-for"] li');
  expect(await points.count()).toBeGreaterThanOrEqual(4);
  await expect(page.getByRole("heading", { name: "Related charts" })).toBeVisible();
});

test("code tab offers every framework, including JavaScript", async ({ page }) => {
  await visit(page, demo("column-chart"));
  await page.getByRole("tab", { name: "Code" }).click();
  const code = page.locator("figure pre:visible").first();
  await expect(code).toContainText("ReactFC.fcRoot(");
  await expect(code).toContainText('import FusionCharts from "fusioncharts/core";');
  await expect(code).toContainText("const ReactFC = ReactFusionCharts.default || ReactFusionCharts;");
  await expect(page.locator("pre:visible .tok-keyword").first()).toBeVisible();
  await page.getByRole("tab", { name: "JavaScript" }).click();
  await expect(page.getByText("main.js", { exact: true })).toBeVisible();
  await expect(page.locator("figure pre:visible").last()).toContainText("Charts(FusionCharts);");
  await page.getByRole("tab", { name: "TypeScript" }).click();
  await expect(page.getByText("fusioncharts.d.ts", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Angular" }).click();
  await expect(page.locator("figure pre:visible").first()).toContainText("FusionChartsModule.fcRoot(");
  await page.getByRole("tab", { name: "HTML" }).click();
  await expect(page.locator("figure pre:visible").first()).toContainText("<!doctype html>");
});

test("install tab shows numbered steps for each package manager", async ({ page }) => {
  await visit(page, demo("column-chart"));
  await page.getByRole("tab", { name: "Install" }).click();
  await expect(page.getByText("npm install fusioncharts react-fusioncharts")).toBeVisible();
  const nextStep = page.getByText("In Next.js, load the chart in the browser only");
  await expect(nextStep).toBeVisible();
  await expect(page.locator("figure pre:visible", { hasText: 'import("./Chart"), { ssr: false }' })).toBeVisible();
  await page.getByRole("tab", { name: "pnpm" }).click();
  await expect(page.getByText("pnpm add fusioncharts react-fusioncharts")).toBeVisible();
  await page.getByRole("tab", { name: "CDN" }).click();
  await expect(page.locator("figure pre:visible").first()).toContainText("cdn.fusioncharts.com/fusioncharts/4.3.0");
  await expect(nextStep).toHaveCount(0);
});

test("chart is whole again after a visit to another tab", async ({ page }) => {
  await visit(page, demo("stacked-column"));
  await expect.poll(() => page.locator(`${CHART_SVG} rect`).count(), { timeout: 30_000 }).toBeGreaterThan(12);
  await page.getByRole("tab", { name: "Install" }).click();
  await page.getByRole("tab", { name: "Preview" }).click();
  await expect.poll(() => page.locator(`${CHART_SVG} rect`).count(), { timeout: 30_000 }).toBeGreaterThan(12);
});

test("previous and next navigate between demos", async ({ page }) => {
  await visit(page, demo("column-chart"));
  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/demos\/charts\/bar-chart$/);
});

test("sidebar search filters the catalog", async ({ page, viewport }) => {
  await visit(page, demo("column-chart"));
  if ((viewport?.width ?? 0) < 1024) await page.getByRole("button", { name: "Open chart menu" }).click();
  const search = page.locator('input[placeholder="Search chart or tag"]:visible');
  await search.fill("pie");
  await expect(page.locator(`${linkTo(demo("pie-chart"))}:visible`)).toBeVisible();
  await expect(page.locator(`${linkTo(demo("sankey-diagram"))}:visible`)).toHaveCount(0);
});

test("a collapsed sidebar stays collapsed on the next page, and an expanded one stays open", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop layout");
  const sidebar = page.getByRole("complementary", { name: "Charts" });
  const expand = page.getByRole("button", { name: "Expand sidebar" });
  await visit(page, demo("column-chart"));
  await expect(sidebar).toBeVisible();
  await sidebar.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(sidebar).toBeHidden();
  await expect(expand).toBeVisible();

  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/demos\/charts\/bar-chart$/);
  // Hidden from the first paint, before the sidebar island hydrates.
  await expect(sidebar).toBeHidden();
  await expect(expand).toBeVisible();

  await hydrated(page);
  await expand.click();
  await expect(sidebar).toBeVisible();
  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(new RegExp(`${chartHref(neighbors("bar-chart").next!)}$`));
  await expect(sidebar).toBeVisible();
  await expect(expand).toBeHidden();
});

test("the sidebar list keeps its scroll position on the next page", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop layout");
  const list = page.getByRole("complementary", { name: "Charts" }).getByRole("navigation", { name: "Chart catalog" });
  await visit(page, demo("column-chart"));
  await expect(list).toBeVisible();
  const scrolled = await list.evaluate((nav) => {
    nav.scrollTop = 900;
    return nav.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(100);
  // A link already in view, so the click itself doesn't scroll the list.
  const href = await list.evaluate((nav) => {
    const box = nav.getBoundingClientRect();
    const here = location.pathname;
    const link = [...nav.querySelectorAll("a")].find((a) => {
      const r = a.getBoundingClientRect();
      return r.top >= box.top && r.bottom <= box.bottom && a.pathname !== here;
    });
    return link?.getAttribute("href") ?? null;
  });
  expect(href).not.toBeNull();
  await list.locator(`a[href="${href}"]`).click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect.poll(() => list.evaluate((nav) => nav.scrollTop)).toBeGreaterThanOrEqual(scrolled - 2);
  expect(await list.evaluate((nav) => nav.scrollTop)).toBeLessThanOrEqual(scrolled + 2);
});

test("command menu jumps to a chart", async ({ page }) => {
  await visit(page, ROUTES.charts);
  await expect(page.getByLabel("Search the chart gallery")).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByLabel("Command menu search").fill("donut chart");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/demos\/charts\/donut-chart$/);
});

test("keyboard shortcuts navigate and show help", async ({ page }) => {
  await visit(page, demo("column-chart"));
  await page.locator("body").click();
  await page.keyboard.press("]");
  await expect(page).toHaveURL(/\/demos\/charts\/bar-chart$/);
  // The next demo is a new page: its shortcuts listen once it has hydrated.
  await hydrated(page);
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
});

test("theme toggle switches the site without errors, and the chart keeps its own theme", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, demo("column-chart"));
  await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole("button", { name: /switch to (light|dark) theme/i }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).not.toBe(before);
  // Charts are drawn in Nova Dark until the card's Chart theme menu says otherwise (see chart-card.spec.ts).
  await expect(page.locator("[data-chart-area]")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
  expect(errors).toEqual([]);
});

test("unknown pages show the 404 page", async ({ page }) => {
  await visit(page, "/no-such-page");
  await expect(page.getByRole("heading", { name: "This page is off the chart" })).toBeVisible();
  await page.getByRole("link", { name: /back to charts/i }).click();
  await expect(page.getByRole("heading", { name: "Charts", exact: true, level: 1 })).toBeVisible();
});

test("footer renders real links and copyright", async ({ page }) => {
  await visit(page, ROUTES.home);
  const footer = page.locator("footer");
  await expect(footer.locator('a[href="https://www.ideracorp.com/legal/fusioncharts"]')).toBeVisible();
  await expect(footer.getByText(/An Idera, Inc\. Company/)).toBeVisible();
});
