import { expect, test } from "@playwright/test";

const CHART_SVG = '[data-testid="fc-canvas"] svg';

// The app is behind a client-side password gate; pre-seed the access cookie so
// tests see the app. The gate itself is exercised in its own test.
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "fc_access", value: "granted", url: "http://127.0.0.1:3000" }]);
});

test("password gate blocks until the code is entered", async ({ context, page }) => {
  await context.clearCookies();
  await page.goto("/c/column-chart");
  // Locked: the chart UI is not present, the gate is.
  await expect(page.getByRole("heading", { name: "This demo is password protected" })).toBeVisible();
  await expect(page.locator(CHART_SVG)).toHaveCount(0);
  await page.getByLabel("Access code").fill("8790");
  await page.getByRole("button", { name: "Unlock" }).click();
  // Unlocked: the chart page renders.
  await expect(page.getByRole("heading", { name: "Column Chart", level: 1 })).toBeVisible();
});

test("logo returns to the gallery from a chart page", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.getByRole("link", { name: "FusionCharts demo home" }).click();
  await expect(page).not.toHaveURL(/\/c\//);
  await expect(page.getByRole("heading", { name: "FusionCharts chart demos", level: 1 })).toBeVisible();
});

test("robots.txt disallows all crawlers", async ({ request }) => {
  const res = await request.get("/robots.txt");
  expect(res.ok()).toBeTruthy();
  const body = await res.text();
  expect(body).toMatch(/User-Agent:\s*\*/i);
  expect(body).toMatch(/Disallow:\s*\//i);
});

test("catalog landing renders and links into a chart", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "FusionCharts chart demos", level: 1 })).toBeVisible();
  // Friendly URL slug, scoped to main (sidebar isn't rendered on the gallery).
  await expect(page.locator('main a[href="/c/column-chart"]').first()).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(2);
});

test("column chart renders, code tab works, theme toggles without error", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/favicon|ResizeObserver|404/i.test(text)) return;
    consoleErrors.push(text);
  });

  await page.goto("/c/column-chart");
  await expect(page.getByRole("heading", { name: "Column Chart", level: 1 })).toBeVisible();
  await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 20_000 });

  // Code tab shows the generated snippet (alias preserved in code).
  await page.getByRole("tab", { name: "Code" }).click();
  const code = page.locator("pre:visible");
  await expect(code).toContainText("ReactFC.fcRoot(");
  await expect(code).toContainText('type="column2d"');
  await page.getByRole("tab", { name: "Preview" }).click();

  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole("button", { name: /switch to (light|dark) theme/i }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).not.toBe(before);

  expect(consoleErrors).toEqual([]);
});

test("chart frame title links to the docs in a new tab", async ({ page }) => {
  await page.goto("/c/multi-series-bar");
  // The toolbar title (unique via its title attr) replaces the raw alias.
  const docs = page.locator('a[title="Multi-series Bar — open documentation"]');
  await expect(docs).toBeVisible();
  await expect(docs).toHaveAttribute(
    "href",
    "https://www.fusioncharts.com/dev/chart-attributes/msbar2d",
  );
  await expect(docs).toHaveAttribute("target", "_blank");
});

test("charts render with a dark background in dark mode", async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("fc-theme", "dark");
    } catch {}
  });
  await page.goto("/c/column-chart");
  await page.locator(CHART_SVG).first().waitFor({ timeout: 20_000 });
  const fills = await page
    .locator(`${CHART_SVG} rect`)
    .evaluateAll((els) => els.map((e) => (e.getAttribute("fill") || "").toLowerCase()));
  expect(fills).toContain("#14161d");
});

test("tree map renders nested content (not empty)", async ({ page }) => {
  await page.goto("/c/tree-map");
  await page.locator(CHART_SVG).first().waitFor({ timeout: 20_000 });
  const shapes = await page
    .locator('[data-testid="fc-canvas"] svg rect, [data-testid="fc-canvas"] svg path')
    .count();
  expect(shapes).toBeGreaterThan(8);
});

test("line and area charts are multi-series", async ({ page }) => {
  for (const slug of ["line-chart", "area-chart"]) {
    await page.goto(`/c/${slug}`);
    await page.getByText("Data summary").click();
    await expect(page.getByRole("columnheader", { name: "Americas" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "APAC" })).toBeVisible();
  }
});

test("install tab guide is extensive (install + register + render)", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.getByRole("tab", { name: "Install" }).click();
  const code = page.locator("pre:visible");
  await expect(code).toContainText("npm install fusioncharts react-fusioncharts");
  await expect(code).toContainText("ReactFC.fcRoot(");
  await expect(code).toContainText("dataSource={dataSource}");
});

test("data summary table is present below the chart", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.getByText("Data summary").click();
  await expect(page.getByRole("cell", { name: "Direct" })).toBeVisible();
});

test("previous / next navigates between live charts", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/c\/bar-chart$/);
  await expect(page.getByRole("heading", { name: "Bar Chart", level: 1 })).toBeVisible();
});

test("sidebar search filters the catalog", async ({ page, viewport }) => {
  await page.goto("/c/column-chart");
  if ((viewport?.width ?? 0) < 1024) {
    await page.getByRole("button", { name: "Open chart menu" }).click();
  }
  const search = page.locator('input[placeholder="Search demo or tag"]:visible');
  await expect(search).toBeVisible();
  await search.fill("pie");
  await expect(page.locator('a[href="/c/pie-chart"]:visible')).toBeVisible();
  await expect(page.locator('a[href="/c/sankey-diagram"]:visible')).toHaveCount(0);
});

test("gallery search filters tiles by tag and use case", async ({ page }) => {
  await page.goto("/");
  const search = page.getByLabel("Search the demo gallery");
  const tile = (slug: string) => page.locator(`section a[href="/c/${slug}"]`);

  await search.fill("hierarchy");
  await expect(tile("tree-map")).toBeVisible();
  await expect(tile("column-chart")).toHaveCount(0);

  await search.fill("market share");
  await expect(tile("pie-chart")).toBeVisible();

  await search.fill("definitely-no-such-chart");
  await expect(page.getByText(/no charts match/i)).toBeVisible();
});

test("detail page shows tags and related demos", async ({ page }) => {
  await page.goto("/c/bubble-chart");
  await expect(page.locator('ul[aria-label="Tags"] li')).toHaveCount(4);

  await expect(page.getByRole("heading", { name: "Related demos" })).toBeVisible();
  await expect(page.locator('section a[href^="/c/"]')).toHaveCount(6);
});

/* ------------------------------------------------------------- DX features */

test("command menu (⌘K) jumps to a chart", async ({ page }) => {
  await page.goto("/");
  // Wait for hydration so the global ⌘K listener is attached before we press.
  await expect(page.getByLabel("Search the demo gallery")).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command menu" })).toBeVisible();
  await page.getByLabel("Command menu search").fill("donut");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/c\/donut-chart$/);
});

test("keyboard shortcuts navigate and show help", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.locator("body").click();

  // ] → next chart
  await page.keyboard.press("]");
  await expect(page).toHaveURL(/\/c\/bar-chart$/);

  // ? → shortcuts help
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
});

test("shuffle reshuffles the underlying data", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.getByText("Data summary").click();
  const cell = page.locator("table tbody tr").first().locator("td").nth(1);
  const before = (await cell.textContent())?.trim();
  await page.getByRole("button", { name: "Shuffle" }).click();
  await expect(cell).not.toHaveText(before ?? "");
});

test("install tab shows package-manager commands", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.getByRole("tab", { name: "Install" }).click();
  await expect(page.getByText("npm install fusioncharts react-fusioncharts")).toBeVisible();
  await page.getByRole("tab", { name: "pnpm" }).click();
  await expect(page.getByText("pnpm add fusioncharts react-fusioncharts")).toBeVisible();
});

test("code tab switches between frameworks", async ({ page }) => {
  await page.goto("/c/column-chart");
  await page.getByRole("tab", { name: "Code" }).click();
  await expect(page.locator("pre:visible")).toContainText("ReactFC.fcRoot(");
  // syntax highlighting is applied (keywords/strings get token spans)
  await expect(page.locator("pre:visible .tok-keyword").first()).toBeVisible();
  await expect(page.locator("pre:visible .tok-string").first()).toBeVisible();
  await page.getByRole("tab", { name: "HTML" }).click();
  await expect(page.locator("pre:visible")).toContainText("<!doctype html>");
  await page.getByRole("tab", { name: "Angular" }).click();
  await expect(page.locator("pre:visible")).toContainText("FusionChartsModule");
});

test("top nav dropdown exposes working product links", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1280, "center nav pill is desktop-only");
  await page.goto("/");
  await page.getByRole("button", { name: "Products" }).click();
  await expect(page.getByRole("menuitem", { name: "Charts" })).toHaveAttribute(
    "href",
    "https://www.fusioncharts.com/charts/",
  );
});

test("footer renders real links and copyright", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer.locator('a[href="https://www.fusioncharts.com/charts/"]').first()).toBeVisible();
  await expect(footer.locator('a[href="https://www.ideracorp.com/legal/fusioncharts"]')).toBeVisible();
  await expect(footer.getByText(/An Idera, Inc\. Company/)).toBeVisible();
});

/* ----------------------------------------------- coverage across all packs */

for (const slug of [
  "line-chart",
  "area-chart",
  "pie-chart",
  "donut-chart",
  "scatter-plot",
  "angular-gauge",
  "heat-map",
  "sankey-diagram",
  "tree-map",
  "world-choropleth",
  "usa-choropleth",
  "gantt",
  "candlestick",
  "zoom-line",
  "waterfall",
  "time-series",
  // newer demos — each verifies its render pack is correct
  "spline",
  "spline-area",
  "stacked-area",
  "stepped-line",
  "column-3d",
  "pareto",
  "pie-3d",
  "funnel",
  "pyramid",
  "radar",
  "marimekko",
  "box-plot",
  "linear-gauge",
  "thermometer",
  // Highcharts-gap closers
  "bar-3d",
  "donut-3d",
  "pie-styling",
  "dual-axis",
  "stacked-grouped-column",
  "log-axis-line",
  "error-bar",
  "trend-zones",
  "bullet-graph",
  "zoom-scatter",
  "sparkline",
  "spark-column",
  "win-loss",
  "negative-columns",
  "population-pyramid",
  "data-labels",
  "rotated-labels",
]) {
  test(`renders a FusionCharts SVG for ${slug}`, async ({ page }) => {
    await page.goto(`/c/${slug}`);
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 20_000 });
    // Assert real plot geometry, not just an <svg>: a stuck "Loading chart…"
    // state (e.g. a chart whose render pack is mis-declared, so its renderer is
    // missing on a cold direct load) still has an <svg>, so presence alone would
    // pass falsely. Each test runs in its own context = a true cold direct load.
    const shapes = page.locator(
      `${CHART_SVG} rect, ${CHART_SVG} path, ${CHART_SVG} polygon, ${CHART_SVG} circle`,
    );
    await expect.poll(() => shapes.count(), { timeout: 20_000 }).toBeGreaterThan(2);
  });
}

// Regression: Shuffling while a non-preview tab is open used to update the chart
// against a display:none (0-width) canvas, leaving it collapsed to a single column
// on return. The chart must come back fully rendered.
test("chart re-renders fully after shuffling on a hidden tab", async ({ page }) => {
  const segments = () =>
    page.evaluate(() => {
      const pal = ["6d4bff", "28d9c5", "5b8def"]; // Americas / EMEA / APAC fills
      return [...document.querySelectorAll('[data-testid="fc-canvas"] svg rect')].filter((r) => {
        const f = (r.getAttribute("fill") || "").toLowerCase().replace("#", "");
        const bb = (r as SVGGraphicsElement).getBBox?.() ?? { width: 0, height: 0 };
        return pal.some((p) => f.includes(p)) && bb.height > 10 && bb.width > 10;
      }).length;
    });

  await page.goto("/c/stacked-column");
  await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 20_000 });
  await expect.poll(segments, { timeout: 20_000 }).toBeGreaterThan(8); // 12 expected

  await page.getByRole("tab", { name: "Install" }).click();
  await page.getByRole("button", { name: "Shuffle" }).click();
  await page.getByRole("tab", { name: "Preview" }).click();

  // Used to collapse to 3 (one quarter); must return to the full stack.
  await expect.poll(segments, { timeout: 20_000 }).toBeGreaterThan(8);
});

// No uncaught page errors or unexpected console errors on the key routes.
for (const path of ["/", "/c/column-chart", "/c/tree-map", "/c/world-choropleth"]) {
  test(`no console or page errors on ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" && !/favicon|ResizeObserver|404/i.test(m.text())) errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto(path);
    if (path.startsWith("/c/")) {
      await page.locator(CHART_SVG).first().waitFor({ timeout: 20_000 });
    }
    await expect.poll(() => errors, { timeout: 3_000 }).toEqual([]);
  });
}
