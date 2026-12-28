import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { docHref, OUTLINE } from "@/lib/docs/outline";
import { collectErrors, openCommandMenu, visit, withBase } from "./helpers";

/**
 * The docs in a real browser: every live example of every page draws, and the parts a reader uses work, from the example
 * card to the search. `DOCS=charts/radar pnpm test:e2e tests/docs.spec.ts` draws only the examples of one page or section.
 */
const QUICK_START = "/docs/getting-started/quick-start";
const COLUMN = "/docs/charts/column-and-bar";

/** What FusionCharts writes in place of a chart it can't draw. */
const TROUBLE = /no data to display|not supported|invalid data|unable to load|error loading/i;

/** The written pages, with the titles of their live examples. Each title is on the first line of its code fence. */
const EXAMPLES = OUTLINE.flatMap((section) =>
  section.pages.flatMap(({ slug }) => {
    const file = join(__dirname, "../src/content/docs", section.slug, `${slug}.md`);
    const markdown = existsSync(file) ? readFileSync(file, "utf8") : "";
    return [{ path: docHref(section.slug, slug), titles: [...markdown.matchAll(/^```js example\b.*? title="([^"]+)"/gm)].map((match) => match[1]) }];
  }),
);

const card = (page: Page, title: string) => page.getByRole("figure", { name: title, exact: true });

/** The docs' sidebar, or the drawer it becomes on a phone, opened. */
async function sidebar(page: Page) {
  if (page.viewportSize()!.width < 1024) await page.getByRole("button", { name: /^Open the .* list$/ }).click();
  const panel = page.locator("aside[data-sidebar=docs]");
  await expect(panel).toBeVisible();
  return panel;
}

test.describe("every example draws", () => {
  const only = `/docs/${process.env.DOCS ?? ""}`;
  for (const { path, titles } of EXAMPLES.filter((entry) => entry.titles.length > 0 && entry.path.startsWith(only))) {
    test(path, async ({ page, isMobile }) => {
      test.skip(isMobile, "One size is enough for drawing. The card's own tests run on a phone too.");
      test.slow();
      const errors = collectErrors(page);
      await page.goto(path);
      for (const title of titles) {
        const example = card(page, title);
        // The card wakes up as it nears the screen, and is only server-drawn code until then.
        await page.locator("astro-island", { has: page.locator(`[aria-label=${JSON.stringify(title)}]`) }).scrollIntoViewIfNeeded();
        await expect(example.locator("svg:has(g), .fg-cell, .fg-card-cell").first()).toBeVisible({ timeout: 30_000 });
        await expect(example).not.toContainText(TROUBLE);
      }
      expect(errors).toEqual([]);
    });
  }
});

test.describe("the example card", () => {
  test("a data grid stays drawn when the page turns dark", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("fc-theme", "dark"));
    await visit(page, "/docs/fusiongrid/sort-filter-search");
    const example = card(page, "Medals at Paris 2024");
    await example.scrollIntoViewIfNeeded();
    // The grid draws itself again as the page takes the dark theme, so give it a moment to do so.
    await page.waitForTimeout(2_000);
    await expect(example.locator(".fg-root-wrapper")).toHaveCount(1);
    await expect(example.locator(".fg-cell").first()).toBeVisible({ timeout: 30_000 });
  });

  test("redraws from its buttons and from the options a reader types, and goes back", async ({ page }) => {
    await visit(page, COLUMN);
    const example = card(page, "Tallest peak on every continent");
    await example.scrollIntoViewIfNeeded();
    const columns = example.locator('svg [class*="plot"] rect');
    await expect(columns.first()).toBeVisible({ timeout: 30_000 });
    await expect(example.getByText("8.85K m")).toHaveCount(0);

    await example.getByRole("button", { name: "On", exact: true }).click();
    await expect(example.getByText("8.85K m").first()).toBeVisible();
    await example.getByRole("tab", { name: "Code" }).click();
    const options = example.getByRole("textbox", { name: "Options of Tallest peak on every continent" });
    await expect(options).toHaveValue(/showValues: 1/);

    await options.fill((await options.inputValue()).replace("value: 8849", "value: 9500"));
    await example.getByRole("tab", { name: "Preview" }).click();
    await expect(example.getByText("9.5K m").first()).toBeVisible();
    await example.getByRole("tab", { name: "Code" }).click();

    await options.fill("{ type: ");
    await expect(example.getByRole("alert")).toContainText("Line 1");

    await example.getByRole("button", { name: "Reset" }).click();
    await expect(options).toHaveValue(/value: 8849/);
    await expect(example.getByRole("alert")).toHaveCount(0);
  });

  test("shows the whole program for the framework picked, on this page and the next", async ({ page }) => {
    await visit(page, COLUMN);
    const example = card(page, "Tallest peak on every continent");
    await example.scrollIntoViewIfNeeded();
    await example.getByRole("tab", { name: "Code" }).click();
    await example.getByRole("tab", { name: "Vue" }).click();
    await expect(example.getByRole("tabpanel", { name: "Vue" })).toContainText("vue-fusioncharts");

    await page.goto(QUICK_START);
    await expect(page.getByText("npm install fusioncharts vue-fusioncharts")).toBeVisible();
    await expect(page.getByText("npm install fusioncharts react-fusioncharts")).toBeHidden();
  });
});

test("the framework tabs of one step change every step", async ({ page }) => {
  await visit(page, QUICK_START);
  const steps = page.getByRole("group", { name: "Framework" });
  await steps.first().getByRole("button", { name: "Angular", exact: true }).click();
  await expect(steps.nth(1).getByRole("button", { name: "Angular", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("npm install fusioncharts angular-fusioncharts")).toBeVisible();
  await expect(page.getByText("npm install fusioncharts react-fusioncharts")).toBeHidden();
  // A page without Angular text shows its first framework's.
  await page.goto("/docs/advanced/bundle-size");
  await expect(page.getByRole("group", { name: "Framework" }).first().locator('[aria-pressed="true"]')).toBeVisible();
});

test.describe("the list of pages", () => {
  test("holds one product's pages, with the one being read marked, and the second row leads to the others", async ({ page }) => {
    await visit(page, COLUMN);
    const list = (await sidebar(page)).getByRole("navigation", { name: "Docs" });
    await expect(list.locator('a[aria-current="page"]')).toHaveAttribute("href", withBase(COLUMN));
    await expect(list.locator('a[aria-current="page"]')).toBeVisible();

    await visit(page, COLUMN);
    const row = page.getByRole("navigation", { name: "Docs by product" });
    await expect(row.getByRole("link")).toHaveText(["Charts", "Maps", "Stock", "Grid", "Export", "Dashboards"]);
    await row.getByRole("link", { name: "Stock", exact: true }).click();
    await expect(page).toHaveURL(/\/docs\/fusionstock$/);
    await expect(row.locator("[aria-current]")).toHaveText("Stock");
  });

  test("its filter finds a page by name", async ({ page }) => {
    await visit(page, "/docs");
    const list = (await sidebar(page)).getByRole("navigation", { name: "Docs" });
    await page.getByRole("searchbox", { name: "Filter pages" }).fill("tooltips");
    await list.getByRole("link", { name: "Tooltips", exact: true }).click();
    await expect(page).toHaveURL(/\/docs\/customization\/tooltips$/);
  });
});

test("a page can be copied as Markdown", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test read the clipboard.");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await visit(page, COLUMN);
  await page.getByRole("button", { name: "Copy for LLM" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("# Column and bar charts");
});

test("the menu beside Copy for LLM opens the page as Markdown or in an assistant, and Escape closes it", async ({ page }) => {
  await visit(page, COLUMN);
  const more = page.locator('summary[aria-label="More ways to take this page along"]');
  const list = page.getByRole("list", { name: "Take this page along" });
  await expect(list).toBeHidden();
  await more.click();
  await expect(list.getByRole("link", { name: "View as Markdown" })).toHaveAttribute("href", withBase(`${COLUMN}.md`));
  await expect(list.getByRole("link", { name: "Ask Claude" })).toHaveAttribute("href", /column/);
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(more).toBeFocused();
  await more.click();
  // At its left edge, as the open menu covers the rest of the title on a phone.
  await page.getByRole("heading", { level: 1 }).click({ position: { x: 8, y: 8 } });
  await expect(list).toBeHidden();
});

test.describe("finding things", () => {
  test("the site's search puts the docs first on a docs page", async ({ page }) => {
    await visit(page, "/docs");
    await page.getByRole("button", { name: /Search guides and settings/ }).click();
    const menu = page.getByRole("dialog", { name: "Command menu" });
    await menu.getByRole("combobox").fill("tooltips");
    await expect(menu.getByRole("option").first()).toContainText("Tooltips");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/docs\/customization\/tooltips$/);
  });

  test("the same search finds a setting by name", async ({ page }) => {
    await visit(page, QUICK_START);
    await openCommandMenu(page);
    const menu = page.getByRole("dialog", { name: "Command menu" });
    await menu.getByRole("combobox").fill("plotSpacePercent");
    await expect(menu.getByRole("option", { name: /plotSpacePercent/i }).first()).toBeVisible();
  });

  test("the settings finder lists matches and links to them", async ({ page }) => {
    await visit(page, "/docs/api/settings");
    await page.getByRole("searchbox", { name: "Find a setting" }).fill("numberPrefix");
    const found = page.getByRole("link", { name: /^numberPrefix/ }).first();
    await expect(found).toBeVisible();
    await found.click();
    await expect(page).toHaveURL(/\/docs\/api\/settings\/\w+#numberprefix$/);
    await expect(page.locator("#numberprefix")).toBeInViewport();
  });

  test("a chart type's page narrows to the settings typed", async ({ page }) => {
    await visit(page, "/docs/api/settings/column2d");
    const box = page.getByRole("searchbox", { name: "Find a setting" });
    await box.fill("captionFontColor");
    await expect(page.locator("#captionfontcolor")).toBeVisible();
    await expect(page.locator("#showlegend, #theme").first()).toBeHidden();
    await box.fill("no such setting");
    await expect(page.getByRole("status").filter({ hasText: "No settings match." })).toBeVisible();
  });
});

test("every docs page has its Markdown copy beside it", async ({ page, request }) => {
  await page.goto(COLUMN);
  const copy = await page.locator('link[rel="alternate"][type="text/markdown"]').getAttribute("href");
  const response = await request.get(new URL(copy!).pathname);
  expect(response.status()).toBe(200);
  const text = await response.text();
  expect(text).toContain("\n# Column and bar charts\n");
  // The example comes along as plain code, and the settings as a list.
  expect(text).toContain('type: "column2d"');
  expect(text).toMatch(/^- `plotSpacePercent`/m);
});

test("long code scrolls inside its field, which is never taller than 600 pixels, and lower on a phone", async ({ page, viewport }) => {
  await visit(page, "/docs/charts/select-scatter");
  const field = page.locator(".doc-code").filter({ hasText: "main.js" }).first();
  await field.scrollIntoViewIfNeeded();
  expect((await field.boundingBox())!.height).toBeLessThanOrEqual((viewport?.width ?? 0) < 768 ? 400 : 600);
  const code = field.locator("[data-panel]:visible");
  expect(await code.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
});
