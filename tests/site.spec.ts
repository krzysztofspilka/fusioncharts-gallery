import { expect, test } from "@playwright/test";
import { chartHref, groupsIn, neighbors } from "@/lib/catalog";
import { CDN } from "@/lib/cdn";
import { linksOf, MENU } from "@/lib/menu";
import { ROUTES } from "@/lib/routes";
import { DEMOS, SECTION_HOME, type Section } from "@/lib/sections";
import { CHART_SVG, chartsDrawn, collectErrors, hydrated, linkTo, openCommandMenu, visit, withBase } from "./helpers";

/** A demo's address, by its slug. */
const demo = (slug: string) => chartHref({ slug });

test("robots.txt disallows all crawlers", async ({ request }) => {
  const body = await (await request.get(withBase("/robots.txt"))).text();
  expect(body).toMatch(/User-Agent:\s*\*/i);
  expect(body).toMatch(/Disallow:\s*\//i);
});

test("the story has one main heading, the header and the footer, and no sidebar", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.showcase);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "FusionCharts home" })).toBeVisible();
  await expect(page.locator("footer")).toBeVisible();
  await expect(page.locator("aside")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Open the .* list$/ })).toHaveCount(0);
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

test("the Charts overview ends with a tile that opens the dashboards", async ({ page }) => {
  await visit(page, "/demos/charts");
  const tile = page.locator("a[data-dashboards-tile]");
  await expect(tile).toContainText("See charts in action");
  await tile.click();
  await expect(page).toHaveURL(/\/demos\/dashboards$/);
});

test("the gallery shows every group at once, with no search and no filters", async ({ page }) => {
  await visit(page, ROUTES.charts);
  await expect(page.locator("section[aria-labelledby^='gh-']")).toHaveCount(groupsIn("charts").length);
  await expect(page.locator("main").getByRole("searchbox")).toHaveCount(0);
  await expect(page.locator("main button[aria-pressed]")).toHaveCount(0);
});

test("the menu opens each group of pages with a click, and Escape closes it", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop menu");
  await visit(page, ROUTES.charts);
  const menu = page.getByRole("navigation", { name: "Primary" });
  await expect(menu.locator(":scope > ul > li > :is(button, a)")).toHaveText(MENU.map((item) => item.label));
  for (const item of MENU) {
    if ("href" in item) {
      await expect(menu.getByRole("link", { name: item.label, exact: true })).toHaveAttribute("href", withBase(item.href));
      continue;
    }
    const button = menu.getByRole("button", { name: item.label, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    for (const { label } of linksOf(item)) await expect(menu.getByRole("link", { name: new RegExp(`^${label}`) }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
  }
  await expect(page.getByRole("banner").getByRole("link", { name: "Try for free" })).toBeVisible();
});

test("a product still to come shows in the menu, and leads nowhere", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop menu");
  await visit(page, ROUTES.charts);
  const menu = page.getByRole("navigation", { name: "Primary" });
  await menu.getByRole("button", { name: "Products", exact: true }).click();
  await expect(menu.getByText("FusionLens", { exact: true })).toBeVisible();
  await expect(menu.getByRole("link", { name: /FusionLens/ })).toHaveCount(0);
});

test("logo loads and returns to the home page", async ({ page }) => {
  await visit(page, demo("column-chart"));
  const logo = page.getByRole("link", { name: "FusionCharts home" });
  await expect(logo).toBeVisible();
  await logo.click();
  await expect(page).toHaveURL(withBase(ROUTES.home));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("chart page says what the chart is, where it works best and which charts are related", async ({ page }) => {
  await visit(page, demo("bubble-chart"));
  await expect(page.getByRole("heading", { name: "What is a Bubble Chart?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where it works best" })).toBeVisible();
  const points = page.locator('section[aria-labelledby="best-for"] li');
  expect(await points.count()).toBeGreaterThanOrEqual(4);
  await expect(page.getByRole("heading", { name: "Related charts" })).toBeVisible();
});

test("a chart links to the one it is built from, which shows its whole family", async ({ page }) => {
  await visit(page, demo("lollipop-chart"));
  await page.getByText("Built from: ").getByRole("link", { name: "Combination Chart" }).click();
  await expect(page).toHaveURL(withBase(demo("combination-chart")));
  const family = page.getByRole("region", { name: "Charts based on the Combination Chart" });
  await family.getByRole("link", { name: "Lollipop Chart" }).click();
  await expect(page).toHaveURL(withBase(demo("lollipop-chart")));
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
  // The version in the address is the one `src/lib/cdn.ts` names, which a unit test ties to the installed package.
  await expect(page.locator("figure pre:visible").first()).toContainText(`${CDN}/`);
  await expect(nextStep).toHaveCount(0);
});

test("chart is whole again after a visit to another tab", async ({ page }) => {
  await visit(page, demo("stacked-column"));
  await expect.poll(() => page.locator(`${CHART_SVG} rect`).count(), { timeout: 30_000 }).toBeGreaterThan(12);
  await page.getByRole("tab", { name: "Install" }).click();
  await page.getByRole("tab", { name: "Preview" }).click();
  await expect.poll(() => page.locator(`${CHART_SVG} rect`).count(), { timeout: 30_000 }).toBeGreaterThan(12);
});

test("a chart that needs room comes back from the Code tab as it was, drawn once", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop layout");
  await visit(page, demo("sankey-diagram"));
  const boxes = page.locator("[data-chart-area] .fusioncharts-container");
  await expect(boxes.locator("svg").first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("tab", { name: "Code", exact: true }).click();
  await expect(boxes).toHaveCount(0);
  // Every chart the preview mounts from here on, and whether it ever gets the title a phone puts above the chart: the
  // hidden preview has no width, which must not read as a phone's.
  await page.evaluate(() => {
    const seen = { charts: new Set<string>(), title: false };
    (window as unknown as { previewSeen: typeof seen }).previewSeen = seen;
    const area = document.querySelector("[data-chart-area]")!;
    new MutationObserver(() => {
      for (const box of area.querySelectorAll(".fusioncharts-container")) seen.charts.add(box.id);
      if (area.querySelector('[role="img"] > div > p')) seen.title = true;
    }).observe(area, { childList: true, subtree: true });
  });
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  await chartsDrawn(page);
  const seen = await page.evaluate(() => {
    const { charts, title } = (window as unknown as { previewSeen: { charts: Set<string>; title: boolean } }).previewSeen;
    return { charts: charts.size, title };
  });
  expect(seen).toEqual({ charts: 1, title: false });
});

test("the bracket keys move between demos", async ({ page }) => {
  await visit(page, demo("column-chart"));
  await hydrated(page);
  await page.keyboard.press("]");
  await expect(page).toHaveURL(/\/demos\/charts\/bar-chart$/);
  await hydrated(page);
  await page.keyboard.press("[");
  await expect(page).toHaveURL(/\/demos\/charts\/column-chart$/);
});

test("sidebar search filters the catalog", async ({ page, viewport }) => {
  await visit(page, demo("column-chart"));
  if ((viewport?.width ?? 0) < 1024) await page.getByRole("button", { name: "Open the Charts list" }).click();
  const search = page.getByLabel("Search charts").filter({ visible: true });
  await search.fill("pie");
  await expect(page.locator(`aside ${linkTo(demo("pie-chart"))}:visible`)).toBeVisible();
  await expect(page.locator(`aside ${linkTo(demo("sankey-diagram"))}:visible`)).toHaveCount(0);
});

test("each demo section has a list of its own, and the second row leads from one to the next", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop layout");
  const row = page.getByRole("navigation", { name: "Demos pages" });
  await visit(page, SECTION_HOME.charts.href);
  for (const [section, noun] of Object.entries(DEMOS) as [Section, string][]) {
    const { label, href } = SECTION_HOME[section];
    await row.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(withBase(href));
    await expect(row.locator('[aria-current="page"]')).toHaveText(label);
    const sidebar = page.getByRole("complementary", { name: label });
    await expect(sidebar.getByLabel(`Search ${noun}`)).toBeVisible();
    // Its links stay in the section.
    const elsewhere = await sidebar.getByRole("navigation", { name: label }).getByRole("link").evaluateAll((links, root) => links.map((link) => link.getAttribute("href")!).filter((to) => !to.startsWith(root)), withBase(href));
    expect(elsewhere, label).toEqual([]);
  }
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

  await page.locator("main").getByRole("link", { name: "Bar Chart", exact: true }).first().click();
  await expect(page).toHaveURL(/\/demos\/charts\/bar-chart$/);
  // Hidden from the first paint, before the sidebar island hydrates.
  await expect(sidebar).toBeHidden();
  await expect(expand).toBeVisible();

  await hydrated(page);
  await expand.click();
  await expect(sidebar).toBeVisible();
  await page.keyboard.press("]");
  await expect(page).toHaveURL(new RegExp(`${chartHref(neighbors("bar-chart").next!)}$`));
  await expect(sidebar).toBeVisible();
  await expect(expand).toBeHidden();
});

test("the sidebar list keeps its scroll position on the next page", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop layout");
  const list = page.getByRole("complementary", { name: "Charts" }).getByRole("navigation", { name: "Charts" });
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

test("the sidebar list shows the current page's row where the browser blocks storage", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop layout");
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
  });
  // The last demo in the list, far below the fold.
  const last = groupsIn("charts").at(-1)!.items.at(-1)!;
  await visit(page, chartHref(last));
  await expect(page.getByRole("complementary", { name: "Charts" }).locator('a[aria-current="page"]')).toBeInViewport();
});

test("the menu button opens the sidebar when a larger default font keeps the phone layout on a wide window", async ({ page, context, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "desktop layout");
  // The browser's own default font size, as a reader sets it. The stylesheet's breakpoints are in rem, so at 20 px
  // a 1100 px window is still below `lg`.
  const session = await context.newCDPSession(page);
  await session.send("Page.setFontSizes", { fontSizes: { standard: 20 } });
  await page.setViewportSize({ width: 1100, height: 800 });
  await visit(page, demo("column-chart"));
  const open = page.getByRole("button", { name: "Open the Charts list" });
  await expect(open).toBeVisible();
  await open.click();
  await expect(page.getByRole("dialog", { name: "Charts menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});

test("command menu jumps to a chart", async ({ page }) => {
  await visit(page, ROUTES.charts);
  await openCommandMenu(page);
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
  const help = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(help).toBeVisible();
  // A modal dialog: the focus is in it, and Escape closes it.
  await expect(help).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(help).toHaveCount(0);
});

test("the / key focuses the sidebar's search, and opens the site's search when the sidebar is out of sight", async ({ page, viewport }) => {
  await visit(page, ROUTES.charts);
  const heading = page.getByRole("heading", { name: "Charts", exact: true, level: 1 });
  if ((viewport?.width ?? 0) >= 1024) {
    await heading.click();
    await page.keyboard.press("/");
    await expect(page.getByLabel("Search charts", { exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
  }
  await heading.click();
  await page.keyboard.press("/");
  await expect(page.getByRole("dialog", { name: "Command menu" })).toBeVisible();
});

test("fullscreen keeps the keyboard inside the card, and Escape gives the focus back", async ({ page }) => {
  await visit(page, demo("column-chart"));
  await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
  const card = page.locator("section", { has: page.getByRole("tablist", { name: "Chart view" }) });
  const drawn = await card.locator(".fusioncharts-container").getAttribute("id");
  const open = card.getByRole("button", { name: "Fullscreen", exact: true });
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(card).toHaveCSS("position", "fixed");
  await expect(card.getByRole("button", { name: "Exit fullscreen" })).toBeFocused();
  // The rest of the page is out of reach, and Tab goes round inside the card, both ways.
  await expect(page.locator("footer")).toHaveAttribute("inert", "");
  for (const key of [...Array<string>(10).fill("Tab"), ...Array<string>(6).fill("Shift+Tab")]) {
    await page.keyboard.press(key);
    expect(await card.evaluate((el) => el.contains(document.activeElement)), key).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(card).not.toHaveCSS("position", "fixed");
  await expect(open).toBeFocused();
  await expect(page.locator("footer")).not.toHaveAttribute("inert");
  // The same chart all along: the card kept its place in the page.
  await expect(card.locator(".fusioncharts-container")).toHaveAttribute("id", drawn ?? "");
});

test("the card's tabs follow the arrow keys, with one Tab stop and a panel each", async ({ page }) => {
  await visit(page, demo("column-chart"));
  const tabs = page.getByRole("tablist", { name: "Chart view" });
  const tab = (name: string) => tabs.getByRole("tab", { name, exact: true });
  await tab("Preview").focus();
  await page.keyboard.press("ArrowRight");
  await expect(tab("Code")).toBeFocused();
  await expect(tab("Code")).toHaveAttribute("aria-selected", "true");
  // The tab names its panel, which holds the code.
  const panel = page.locator(`[id="${await tab("Code").getAttribute("aria-controls")}"]`);
  await expect(panel).toHaveRole("tabpanel");
  await expect(panel).toHaveAttribute("aria-labelledby", (await tab("Code").getAttribute("id")) ?? "");
  await expect(panel.locator("pre").first()).toBeVisible();
  await page.keyboard.press("End");
  await expect(tab("Install")).toBeFocused();
  // Round the ends, and back.
  await page.keyboard.press("ArrowRight");
  await expect(tab("Preview")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(tab("Install")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Home");
  await expect(tab("Preview")).toHaveAttribute("aria-selected", "true");
  await expect(tabs.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);

  // The frameworks of the Code tab are tabs of the same kind.
  await tab("Code").click();
  const frameworks = page.getByRole("tablist", { name: "Framework" });
  await frameworks.getByRole("tab", { name: "React", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(frameworks.getByRole("tab", { name: "TypeScript", exact: true })).toBeFocused();
  await expect(page.getByText("fusioncharts.d.ts", { exact: true })).toBeVisible();
  await expect(frameworks.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
});

test("single-key shortcuts leave controls alone, and the sheet turns them off", async ({ page }) => {
  await visit(page, demo("column-chart"));
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const before = await theme();
  // On a tab a key is the tab's own.
  await page.getByRole("tab", { name: "Preview", exact: true }).focus();
  await page.keyboard.press("t");
  expect(await theme()).toBe(before);
  // On a button the shortcuts answer: `?` opens the sheet, with its switch.
  const button = page.getByRole("button", { name: "Fullscreen", exact: true });
  await button.focus();
  await page.keyboard.press("?");
  const help = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  const keys = help.getByRole("switch", { name: "Single-key shortcuts" });
  await expect(keys).toHaveAttribute("aria-checked", "true");
  await keys.click();
  await expect(keys).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Escape");
  await expect(help).toHaveCount(0);
  await expect(button).toBeFocused();
  await page.keyboard.press("t");
  expect(await theme()).toBe(before);

  // The choice is kept for the next page, and the command menu still opens the sheet.
  await page.reload();
  await hydrated(page);
  await openCommandMenu(page);
  await page.getByLabel("Command menu search").fill("keyboard shortcuts");
  await expect(page.getByRole("option", { name: /Keyboard shortcuts/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(keys).toHaveAttribute("aria-checked", "false");
  await keys.click();
  await expect(keys).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Escape");
  await expect(help).toHaveCount(0);
  await button.focus();
  await page.keyboard.press("t");
  await expect.poll(theme).not.toBe(before);
});

test("the top bar fits the narrowest phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await visit(page, demo("column-chart"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const toggle = await page.getByRole("combobox", { name: "Theme", exact: true }).boundingBox();
  expect((toggle?.x ?? 0) + (toggle?.width ?? 0)).toBeLessThanOrEqual(320);
  expect(toggle?.width).toBeGreaterThanOrEqual(36);
});

test("the wheel scrolls the command menu's list, not the page behind it", async ({ page, isMobile }) => {
  test.skip(isMobile, "mouse wheel");
  await visit(page, ROUTES.charts);
  await page.mouse.move(640, 500);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const before = await page.evaluate(() => window.scrollY);
  await openCommandMenu(page);
  const list = page.getByRole("listbox", { name: "Results" });
  await expect(list.getByRole("option").nth(20)).toBeAttached();
  // First over the backdrop, then over the list: once the list has moved, the first turn of the wheel has been dealt with.
  await page.mouse.move(20, 600);
  await page.mouse.wheel(0, 400);
  const box = await list.boundingBox();
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("breadcrumb links are a comfortable height under a finger", async ({ page, isMobile }) => {
  test.skip(!isMobile, "touch layout");
  await visit(page, demo("column-chart"));
  const heights = await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => a.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(40);
});

test("the focus ring is a real outline in forced colours, and the logo keeps its contrast", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
  await visit(page, ROUTES.charts);
  // Box shadows, which draw the ring otherwise, are dropped in forced colours.
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => getComputedStyle(document.activeElement ?? document.body).outlineStyle)).toBe("solid");
  // The header takes the reader's own background, a light one here, so the white logo turns black.
  await expect(page.locator("header img")).toHaveCSS("filter", "brightness(0)");
});

test("the theme follows the device until the reader picks one, and charts follow it", async ({ page }) => {
  const errors = collectErrors(page);
  const html = page.locator("html");
  const area = page.locator("[data-chart-area]");
  const theme = page.getByRole("combobox", { name: "Theme", exact: true });
  await page.emulateMedia({ colorScheme: "light" });
  await visit(page, demo("column-chart"));
  await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
  await expect(theme).toHaveValue("auto");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(area).toHaveAttribute("data-theme", "light");

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(area).toHaveAttribute("data-theme", "dark");

  await theme.selectOption("light");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(theme).toHaveValue("light");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
  expect(errors).toEqual([]);
});

test("the docs open in light on a device set to dark, until the reader picks a theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await visit(page, ROUTES.docs);
  const html = page.locator("html");
  const theme = page.getByRole("combobox", { name: "Theme", exact: true });
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(theme).toHaveValue("light");
  await theme.selectOption("auto");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(theme).toHaveValue("auto");
});

test("the website stays light on a device set to dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => localStorage.setItem("fc-theme", "dark"));
  await visit(page, ROUTES.home);
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.waitForTimeout(500);
  await page.keyboard.press("t");
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("unknown pages show the 404 page", async ({ page }) => {
  await visit(page, "/no-such-page");
  await expect(page.getByRole("heading", { name: "This page is off the chart" })).toBeVisible();
  await page.getByRole("link", { name: /back to charts/i }).click();
  await expect(page.getByRole("heading", { name: "Charts", exact: true, level: 1 })).toBeVisible();
});

test("footer renders real links and copyright", async ({ page }) => {
  await visit(page, ROUTES.showcase);
  const footer = page.locator("footer");
  await expect(footer.locator('a[href="https://www.ideracorp.com/legal/fusioncharts"]')).toBeVisible();
  await expect(footer.getByText(/An Idera, Inc\. Company/)).toBeVisible();
});

test("no kind of page scrolls sideways on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of [ROUTES.home, ROUTES.pricing, ROUTES.trial, ROUTES.docs, "/docs/getting-started/quick-start", chartHref({ slug: "column-chart" }), ROUTES.dashboards, ROUTES.integrations, ROUTES.comparisons]) {
    await visit(page, path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
});

test("the menu and the footer stand in the same place on every kind of page, and no page is wider than the menu", async ({ page }) => {
  const kinds = [ROUTES.home, ROUTES.pricing, ROUTES.docs, ROUTES.charts, chartHref({ slug: "column-chart" }), ROUTES.maps, ROUTES.dashboards, ROUTES.integrations, ROUTES.dataSources, ROUTES.comparisons, ROUTES.dataStories, ROUTES.themeEditor, ROUTES.showcase];
  const seen: Record<string, unknown> = {};
  for (const path of kinds) {
    await page.goto(withBase(path));
    seen[path] = await page.evaluate(() => {
      const box = (selector: string) => {
        const { left, top, width, height } = document.querySelector(selector)!.getBoundingClientRect();
        return [left, top, width, height].map(Math.round);
      };
      const footer = document.querySelector("footer .shell")!.getBoundingClientRect();
      return { logo: box(".bar-logo img"), row: box(".bar-row"), names: box(".bar-nav"), trial: box(".bar-end a:last-of-type"), footer: [footer.left, footer.width, footer.height].map(Math.round) };
    });
    const [left, right] = await page.evaluate(() => {
      const frame = document.querySelector(".bar-row")!.getBoundingClientRect();
      const list = document.querySelector("[data-sidebar-panel]")?.getBoundingClientRect();
      const inside = !list || list.width === 0 || list.right <= 0 || list.left >= frame.left;
      return [inside, document.documentElement.scrollWidth <= innerWidth];
    });
    expect([left, right], path).toEqual([true, true]);
  }
  for (const path of kinds) expect(seen[path], path).toEqual(seen[ROUTES.home]);
});
