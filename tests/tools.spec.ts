import { readFileSync } from "node:fs";
import { expect, test, type Page, type ViewportSize } from "@playwright/test";
import { MAX_CATEGORIES, MAX_SERIES } from "@/lib/builder/share";
import { ROUTES } from "@/lib/routes";
import { collectErrors, hydrated, visit, withBase } from "./helpers";

const narrow = (viewport: ViewportSize | null) => (viewport?.width ?? 0) < 1024;

async function openMapList(page: Page, viewport: ViewportSize | null) {
  if (narrow(viewport)) await page.getByRole("button", { name: /^Browse maps/ }).click();
}

/** The search in the sidebar on screen: desktop and the phone menu each have one, and only one shows. */
const mapSearch = (page: Page) => page.getByLabel("Search maps").filter({ visible: true });

async function openControls(page: Page, viewport: ViewportSize | null) {
  if (narrow(viewport)) await page.getByRole("button", { name: "Customize", exact: true }).click();
}

test("former map demo pages open their map in the explorer, and the address follows the chosen map", async ({ page, viewport }) => {
  const errors = collectErrors(page);
  await page.goto(withBase("/c/asia-map"));
  await expect(page).toHaveURL(/\/demos\/maps\/browse\?map=asia$/);
  await hydrated(page);
  await expect(page.getByRole("heading", { name: "Asia", level: 2 }).first()).toBeVisible();
  await openMapList(page, viewport);
  await mapSearch(page).fill("france");
  await page.getByRole("navigation", { name: "Maps", exact: true }).getByRole("link", { name: "France", exact: true }).click();
  await expect(page).toHaveURL(/\/demos\/maps\/browse\?map=france$/);
  await expect(page.getByRole("heading", { name: "France", level: 2 }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("map explorer searches and renders a map from the CDN", async ({ page, viewport }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.allMaps);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  const nav = page.getByRole("navigation", { name: "Maps", exact: true });
  await openMapList(page, viewport);
  await mapSearch(page).fill("bavaria");
  await nav.getByRole("link", { name: "Bavaria", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Bavaria", level: 2 }).first()).toBeVisible();
  await expect.poll(() => page.locator("main .fc-canvas svg path").count(), { timeout: 30_000 }).toBeGreaterThan(6);
  await expect(page.getByRole("heading", { name: "Related maps" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Map trail" }).getByRole("link", { name: "Germany" })).toBeVisible();
  // A map picked from the search shows its profile beside it, sourced.
  await expect(page.getByRole("region", { name: "Bavaria", exact: true })).toContainText("Population");
  await expect(page.getByRole("region", { name: "Bavaria", exact: true })).toContainText("Source: Wikidata");
  // The card is a chart card: the Code tab holds the map's code in every framework, and Install holds the AI prompt.
  await page.getByRole("tab", { name: "Code", exact: true }).click();
  for (const tab of ["React", "TypeScript", "Angular", "Svelte", "JavaScript", "HTML"]) {
    await expect(page.getByRole("tab", { name: tab, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("tab", { name: "AI prompt", exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "Install", exact: true }).click();
  await page.getByRole("tab", { name: "AI prompt", exact: true }).click();
  await expect(page.locator("main pre").first()).toContainText("FusionCharts");
  await expect(page.locator("figure figcaption").first()).toHaveCSS("user-select", "none");
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  await expect(page.locator("#map-title")).toHaveText("Bavaria");
  expect(errors).toEqual([]);
});

test("map explorer prints the map on screen with ES imports, and the Next.js step under Install", async ({ page, viewport }) => {
  await visit(page, ROUTES.allMaps);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await openMapList(page, viewport);
  await mapSearch(page).fill("france");
  await page.getByRole("navigation", { name: "Maps", exact: true }).getByRole("link", { name: "France", exact: true }).click();
  await expect(page.locator("#map-title")).toHaveText("France");
  await page.getByRole("tab", { name: "Code", exact: true }).click();
  const code = page.locator("main pre").first();
  await expect(code).toContainText('from "fusionmaps/maps/es/fusioncharts.france"');
  await expect(code).not.toContainText("j-fcMapExplorerPointer");
  await page.getByRole("tab", { name: "TypeScript", exact: true }).click();
  await expect(page.getByText("fusioncharts.d.ts", { exact: true })).toBeVisible();
  await expect(code).toContainText('declare module "fusionmaps/*";');
  await page.getByRole("tab", { name: "HTML", exact: true }).click();
  await expect(code).toContainText("<!doctype html>");
  await page.getByRole("tab", { name: "Install", exact: true }).click();
  await expect(page.getByText("In Next.js, load the chart in the browser only")).toBeVisible();
});

test("map explorer navigates by continent with versions under each country", async ({ page, viewport }) => {
  await visit(page, ROUTES.allMaps);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  const nav = page.getByRole("navigation", { name: "Maps", exact: true });
  await openMapList(page, viewport);
  await expect(nav.getByRole("link", { name: "World", exact: true })).toBeVisible();
  for (const continent of ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]) {
    await expect(nav.getByRole("button", { name: continent, exact: true })).toHaveAttribute("aria-expanded", "false");
  }
  await nav.getByRole("button", { name: "Africa", exact: true }).click();
  await nav.getByRole("link", { name: "The Gambia", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Map trail" })).toContainText("Africa");
  await openMapList(page, viewport);
  await nav.getByRole("button", { name: "Europe", exact: true }).click();
  await expect(nav.getByRole("link", { name: "France Departments", exact: true })).toHaveCount(0);
  await nav.getByRole("button", { name: /Show maps inside France/ }).click();
  await expect(nav.getByRole("link", { name: "France Departments", exact: true })).toBeVisible();
});

test("opening a group in the Maps list leaves the list where the reader scrolled it", async ({ page, viewport }) => {
  await visit(page, ROUTES.allMaps);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  const nav = page.getByRole("navigation", { name: "Maps", exact: true });
  await openMapList(page, viewport);
  await nav.getByRole("button", { name: "Europe", exact: true }).click();
  // Spain is far down Europe's countries, so the map on screen, the world at the top of the list, is out of sight.
  const show = nav.getByRole("button", { name: /Show maps inside Spain/ });
  await show.scrollIntoViewIfNeeded();
  const before = await nav.evaluate((list) => list.scrollTop);
  expect(before).toBeGreaterThan(200);
  await show.click();
  await expect(nav.getByRole("button", { name: /Hide maps inside Spain/ })).toBeVisible();
  // The list glides when it moves, so its place is read once it has stood still for a few frames.
  const after = await nav.evaluate(
    (list) =>
      new Promise<number>((done) => {
        let last = list.scrollTop;
        let still = 0;
        const look = () => {
          still = list.scrollTop === last ? still + 1 : 0;
          last = list.scrollTop;
          if (still >= 12) done(last);
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
  );
  expect(Math.abs(after - before)).toBeLessThanOrEqual(2);
  await expect(nav.getByRole("button", { name: /Hide maps inside Spain/ })).toBeInViewport();
});

test("a map that failed to load drops its notice once it has loaded", async ({ page }) => {
  let blocked = true;
  await page.route(/cdn\.fusioncharts\.com\/.*fusioncharts\.europe\.js/, (route) => (blocked ? route.abort() : route.continue()));
  await visit(page, ROUTES.allMaps);
  await shows(page, "World");
  const notice = page.getByText("The map of Europe did not load");
  await page.getByRole("region", { name: "Inside World" }).getByRole("link", { name: "Europe", exact: true }).click();
  await expect(notice).toBeVisible({ timeout: 30_000 });
  // Back to the world, then to Europe again, which loads this time.
  blocked = false;
  await page.goBack();
  await shows(page, "World");
  await page.getByRole("region", { name: "Inside World" }).getByRole("link", { name: "Europe", exact: true }).click();
  await shows(page, "Europe");
  await expect(notice).toHaveCount(0);
});

/**
 * A point inside an area of the map on screen, found by the area's name, for a real mouse click. FusionCharts keeps
 * each area on its SVG paths as `__entity`; the point is one where the area itself is on top.
 */
async function areaPoint(page: Page, name: string) {
  await expect(page.locator('main [role="img"][aria-label^="Map of"] > div:not([aria-hidden]) svg path').first()).toBeVisible({ timeout: 30_000 });
  const point = await page.evaluate((label) => {
    type Shape = SVGPathElement & { __entity?: { config?: { label?: string } } };
    const layer = document.querySelector('main [role="img"][aria-label^="Map of"] > div:not([aria-hidden])');
    const paths = [...(layer?.querySelectorAll<Shape>("svg path") ?? [])].filter((p) => p.__entity?.config?.label === label);
    const size = (p: Element) => p.getBoundingClientRect().width * p.getBoundingClientRect().height;
    for (const p of paths.sort((a, b) => size(b) - size(a))) {
      const r = p.getBoundingClientRect();
      for (let i = 0; i < 81; i++) {
        const [x, y] = [r.left + (r.width * ((i % 9) + 0.5)) / 9, r.top + (r.height * (Math.floor(i / 9) + 0.5)) / 9];
        if (document.elementFromPoint(x, y) === p) return { x, y };
      }
    }
    return null;
  }, name);
  expect(point, `${name} on the map`).not.toBeNull();
  return point as { x: number; y: number };
}

/** Waits until the explorer shows `name`, drawn, with no other map loading behind it. */
async function shows(page: Page, name: string) {
  await expect(page.locator("#map-title")).toHaveText(name);
  await expect(page.locator('main [role="img"][aria-label^="Map of"]')).toHaveAttribute("aria-busy", "false", { timeout: 30_000 });
}

test("map explorer drills from the world to a region with clicks on the map, and goes back by the trail and the browser", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.allMaps);
  await shows(page, "World");
  const trail = page.getByRole("navigation", { name: "Map trail" });
  // At the top the trail is the world alone, named once in the card's header.
  await expect(trail.getByRole("listitem")).toHaveText(["World"]);
  await expect(page.locator("[data-chart-area] header").getByText("World", { exact: true })).toHaveCount(1);

  // An area with a map inside shows a pointer, and a click opens its map.
  const europe = await areaPoint(page, "Europe");
  await page.mouse.move(europe.x, europe.y);
  await expect.poll(() => page.evaluate(({ x, y }) => getComputedStyle(document.elementFromPoint(x, y) as Element).cursor, europe)).toBe("pointer");
  await page.mouse.click(europe.x, europe.y);
  await shows(page, "Europe");
  await expect(page).toHaveURL(/\?map=europe$/);
  await expect(page.locator("#map-title")).toBeFocused();

  const germany = await areaPoint(page, "Germany");
  await page.mouse.click(germany.x, germany.y);
  await shows(page, "Germany");
  const bavaria = await areaPoint(page, "Bavaria");
  await page.mouse.click(bavaria.x, bavaria.y);
  await shows(page, "Bavaria");
  await expect(page).toHaveURL(/\?map=bavaria$/);
  // The trail leads back up; on a phone the levels between the world and the parent fold away.
  await expect(trail.getByRole("link").first()).toHaveText("World");
  await expect(trail.getByRole("link").last()).toHaveText("Germany");
  await expect(page.locator("#map-title")).toHaveText("Bavaria");
  // Every level of the trail is the same size: the levels above are links, the current one ends it.
  const size = (el: Element) => getComputedStyle(el).fontSize;
  expect(await trail.getByRole("link").last().evaluate(size)).toBe(await page.locator("#map-title").evaluate(size));

  // A plain area shows its own profile in the panel, and the map stays.
  const district = await areaPoint(page, "Oberbayern");
  await page.mouse.click(district.x, district.y);
  await expect(page.getByRole("region", { name: "Oberbayern", exact: true })).toContainText("DE.BY.OB");
  await shows(page, "Bavaria");
  await expect(page.getByText(/deeper map|most detailed/i)).toHaveCount(0);

  // Back up by the trail, then with the browser's Back and Forward buttons.
  await trail.getByRole("link", { name: "Germany" }).click();
  await shows(page, "Germany");
  await trail.getByRole("link", { name: "Europe" }).click();
  await shows(page, "Europe");
  await expect(page).toHaveURL(/\?map=europe$/);
  await page.goBack();
  await shows(page, "Germany");
  await page.goBack();
  await shows(page, "Bavaria");
  await page.goBack();
  await shows(page, "Germany");
  await page.goBack();
  await shows(page, "Europe");
  await page.goBack();
  await shows(page, "World");
  await expect(page).toHaveURL(/\/demos\/maps\/browse$/);
  // The first-visit pin is gone for good once the reader has drilled.
  await expect(page.getByRole("button", { name: /^Click here for details/ })).toHaveCount(0);
  await page.goForward();
  await shows(page, "Europe");
  expect(errors).toEqual([]);
});

test("map explorer's first-visit pin over the United States opens North America", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.allMaps);
  await shows(page, "World");
  const pin = page.getByRole("button", { name: /^Click here for details/ });
  await expect(pin).toBeVisible();
  await pin.click();
  await shows(page, "North America");
  await expect(page).toHaveURL(/\?map=northamerica$/);
  await page.goBack();
  await shows(page, "World");
  await expect(pin).toHaveCount(0);
  await page.reload();
  await shows(page, "World");
  await expect(pin).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("map explorer profiles the map on screen and any area clicked on it, with population, area and source", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, `${ROUTES.allMaps}?map=tanzania`);
  await shows(page, "Tanzania");
  const country = page.getByRole("region", { name: "Tanzania", exact: true });
  await expect(country).toContainText("Country, in Africa");
  await expect(country).toContainText("Population");
  await expect(country).toContainText("km²");
  await expect(country).toContainText("Source: World Bank");

  const dodoma = await areaPoint(page, "Dodoma");
  await page.mouse.click(dodoma.x, dodoma.y);
  const region = page.getByRole("region", { name: "Dodoma", exact: true });
  await expect(region).toContainText("Population");
  await expect(region).toContainText("km²");
  await expect(region).toContainText("Source: Wikidata");
  await expect(page.locator("#map-title")).toHaveText("Tanzania");

  await region.getByRole("button", { name: "Show Tanzania" }).click();
  await expect(page.getByRole("region", { name: "Tanzania", exact: true })).toContainText("Source: World Bank");
  await expect(page.getByText(/deeper map|most detailed/i)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a region that shares its name with a city shows its own facts, not the city's", async ({ page }) => {
  const { maps, areas } = JSON.parse(readFileSync("src/lib/map-profiles.json", "utf8"));
  // Krasnoyarsk Krai and the city in it, Canada's land and lakes without its seas.
  expect(areas.russia["RU.KX"][4]).toBeGreaterThan(2_000_000);
  expect(maps.canada[4]).toBeLessThan(10_100_000);
  await visit(page, `${ROUTES.allMaps}?map=russia`);
  await shows(page, "Russia");
  const spot = await areaPoint(page, "Krasnoyarsk");
  await page.mouse.click(spot.x, spot.y);
  await expect(page.getByRole("region", { name: "Krasnoyarsk", exact: true })).toContainText("2,339,700 km²");
});

test("map explorer opens areas from the list beside the map, by keyboard", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, `${ROUTES.allMaps}?map=germany`);
  await shows(page, "Germany");
  const list = page.getByRole("region", { name: "Inside Germany" });
  await expect(list.getByRole("link", { name: "Bavaria" })).toHaveAttribute("href", /\?map=bavaria$/);
  await list.getByRole("link", { name: "Bavaria" }).focus();
  await page.keyboard.press("Enter");
  await shows(page, "Bavaria");
  await expect(page.locator("#map-title")).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Map trail" }).getByRole("link", { name: "Germany" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("chart builder applies a preset and exports code for every framework", async ({ page, viewport }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.themeEditor);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await openControls(page, viewport);
  await page.getByRole("button", { name: "Paper" }).click();
  await expect.poll(() => page.locator("main .fc-canvas svg rect[fill='#faf6ee'], main .fc-canvas svg rect[fill='#231f1a']").count(), { timeout: 10_000 }).toBeGreaterThan(0);
  if (narrow(viewport)) await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("radio", { name: "Pie" }).click();
  const getCode = page.getByRole("button", { name: "Get code" }).first();
  await getCode.click();
  const drawer = page.getByRole("dialog", { name: "Get the code" });
  await expect(drawer.getByText(/my-paper(-dark)?\.theme\.js/)).toBeVisible();
  // A modal dialog: the focus moves into it.
  await expect(drawer.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  await expect(drawer.locator("pre").first()).toContainText('type: "theme"');
  for (const tab of ["React", "TypeScript", "Angular", "Svelte", "JavaScript", "HTML", "AI prompt"]) {
    await drawer.getByRole("tab", { name: tab, exact: true }).click();
    await expect(drawer.locator("pre").first()).toBeVisible();
  }
  await drawer.getByRole("tab", { name: "Svelte", exact: true }).click();
  await expect(drawer.getByText("App.svelte", { exact: true })).toBeVisible();
  await expect(drawer.locator("pre").nth(1)).toContainText("fcRoot(FusionCharts, Charts, myPaper");
  await drawer.getByRole("tab", { name: "AI prompt", exact: true }).click();
  await expect(drawer.locator("pre").first()).toContainText("# Apply the");
  const note = drawer.getByText("In Next.js, load the chart with");
  await expect(note).toHaveCount(0);
  await drawer.getByRole("tab", { name: "React", exact: true }).click();
  await expect(note).toBeVisible();
  await expect(drawer.locator("pre").nth(1)).toContainText('import FusionCharts from "fusioncharts/core";');
  await expect(drawer.locator("pre").nth(1)).toContainText("const ReactFC = ReactFusionCharts.default || ReactFusionCharts;");
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(getCode).toBeFocused();
  expect(errors).toEqual([]);
});

/** What the editor's address holds: the state behind `#s=`, as text. */
const sharedState = (page: Page) => page.evaluate(() => atob(location.hash.slice(3).replace(/-/g, "+").replace(/_/g, "/")));

test("chart builder exports the grid lines its preview draws", async ({ page, viewport }) => {
  await visit(page, ROUTES.themeEditor);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await openControls(page, viewport);
  // Terminal draws vertical grid lines, which a chart has to ask for by their number.
  await page.getByRole("button", { name: "Terminal", exact: true }).click();
  if (narrow(viewport)) await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Get code" }).first().click();
  const drawer = page.getByRole("dialog", { name: "Get the code" });
  await drawer.getByRole("tab", { name: "JavaScript", exact: true }).click();
  const main = drawer.locator("figure").filter({ has: page.locator("figcaption", { hasText: /^main\.js/ }) }).locator("pre");
  await expect(main).toContainText('"numVDivLines": "5"');
});

test("a palette applied in dark mode is still there after a reload", async ({ page, viewport }) => {
  await visit(page, ROUTES.themeEditor);
  await page.getByLabel("Preview theme").selectOption("dark");
  await openControls(page, viewport);
  const first = page.getByLabel("Series color 1");
  const preset = await first.inputValue();
  await page.getByRole("button", { name: "Apply palette" }).click();
  await expect(first).not.toHaveValue(preset);
  const applied = await first.inputValue();
  // The address holds the theme: the preset's dark palette is taken away, not left to come back.
  await expect.poll(() => sharedState(page)).toContain('"darkPalette":null');
  await page.reload();
  await hydrated(page);
  await expect(page.getByLabel("Preview theme")).toHaveValue("dark");
  await expect(first).toHaveValue(applied);
});

test("chart builder reads a share link opened in the tab it is already in", async ({ page }) => {
  await visit(page, ROUTES.themeEditor);
  const title = page.getByLabel("Chart title");
  await title.fill("First title");
  await expect.poll(() => sharedState(page)).toContain("First title");
  const link = page.url();
  await title.fill("Second title");
  await expect.poll(() => sharedState(page)).toContain("Second title");
  // Only the fragment differs, so the page doesn't load again.
  await page.goto(link);
  await expect(title).toHaveValue("First title");
});

test("chart builder's data grid stops where a share link does, and a reload keeps it all", async ({ page }) => {
  await visit(page, ROUTES.themeEditor);
  const addSeries = page.getByRole("button", { name: "Add series" });
  const addRow = page.getByRole("button", { name: "Add row" });
  const series = page.getByLabel(/^Series \d+ name$/);
  const rows = page.getByLabel(/^Category \d+$/);
  for (let n = await series.count(); n < MAX_SERIES; n++) await addSeries.click();
  await expect(addSeries).toBeDisabled();
  for (let n = await rows.count(); n < MAX_CATEGORIES; n++) await addRow.click();
  await expect(addRow).toBeDisabled();
  await expect(series).toHaveCount(MAX_SERIES);
  await expect(rows).toHaveCount(MAX_CATEGORIES);
  // An emptied title stays empty too.
  await page.getByLabel("Chart title").fill("");
  await expect.poll(() => sharedState(page)).toContain('"t":""');
  await expect.poll(() => sharedState(page)).toContain(`Row ${MAX_CATEGORIES}`);
  await page.reload();
  await hydrated(page);
  await expect(series).toHaveCount(MAX_SERIES);
  await expect(rows).toHaveCount(MAX_CATEGORIES);
  await expect(page.getByLabel("Chart title")).toHaveValue("");
});

test("chart builder's radio groups and code tabs follow the arrow keys", async ({ page, viewport }) => {
  await visit(page, ROUTES.themeEditor);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  // Chart type: the arrows move the choice, round the ends, and the group is one Tab stop.
  const types = page.getByRole("radiogroup", { name: "Chart type" });
  const type = (name: string) => types.getByRole("radio", { name, exact: true });
  await type("Column").focus();
  await page.keyboard.press("ArrowRight");
  await expect(type("Bar")).toBeFocused();
  await expect(type("Bar")).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await expect(type("Doughnut")).toBeChecked();
  await expect(types.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);

  await openControls(page, viewport);
  const styles = page.getByRole("radiogroup", { name: "Style collection" });
  await styles.getByRole("radio", { name: "Styles", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(styles.getByRole("radio", { name: "Accessible", exact: true })).toBeChecked();
  await expect(page.getByRole("button", { name: /^Universal/ })).toBeVisible();
  await expect(styles.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);
  if (narrow(viewport)) await page.getByRole("button", { name: "Close panel" }).click();

  // The drawer's frameworks are tabs: End goes to the last, whose panel holds the prompt.
  await page.getByRole("button", { name: "Get code" }).first().click();
  const drawer = page.getByRole("dialog", { name: "Get the code" });
  const frameworks = drawer.getByRole("tablist", { name: "Framework" });
  await frameworks.getByRole("tab", { name: "React", exact: true }).focus();
  await page.keyboard.press("End");
  const prompt = frameworks.getByRole("tab", { name: "AI prompt", exact: true });
  await expect(prompt).toBeFocused();
  await expect(prompt).toHaveAttribute("aria-selected", "true");
  await expect(drawer.getByRole("tabpanel", { name: "AI prompt" })).toContainText("# Apply the");
  await expect(frameworks.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);

  // Every header cell of the data table has a name, the column of remove buttons included.
  const unnamed = await page.locator('section[aria-labelledby="builder-data"] thead th').evaluateAll((cells) => cells.filter((th) => !th.textContent?.trim() && !th.querySelector("input")).length);
  expect(unnamed).toBe(0);
});

test("chart builder offers accessible styles without badges or condition notes", async ({ page, viewport }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.themeEditor);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  await openControls(page, viewport);
  await page.getByRole("radio", { name: "Accessible" }).click();
  const presets = page.locator('button[aria-pressed]').filter({ hasText: /Protanopia|Deuteranopia|Tritanopia|Achromatopsia|Universal|Low vision|Calm focus|anomaly/ });
  expect(await presets.count()).toBe(10);
  await expect(page.getByText(/WCAG|cones/)).toHaveCount(0);
  await page.getByRole("button", { name: /^Deuteranopia/ }).click();
  await expect(page.getByRole("button", { name: /^Deuteranopia/ })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

const PAPER = "main .fc-canvas svg rect[fill='#faf6ee'], main .fc-canvas svg rect[fill='#231f1a']";

test("on mobile the chart builder shows the chart first and keeps it in view while customizing", async ({ page, viewport }) => {
  test.skip(!narrow(viewport), "mobile layout");
  const errors = collectErrors(page);
  await visit(page, ROUTES.themeEditor);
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

test("on mobile the map explorer shows the map first and lists maps in the site menu", async ({ page, viewport }) => {
  test.skip(!narrow(viewport), "mobile layout");
  await visit(page, ROUTES.allMaps);
  await expect(page.locator("main .fc-canvas svg").first()).toBeVisible({ timeout: 30_000 });
  // The whole map is on the first screen, under the card's two rows of buttons.
  const box = await page.getByRole("img", { name: /^Map of / }).boundingBox();
  expect(box ? box.y + box.height : Infinity).toBeLessThan(viewport?.height ?? 0);

  const nav = page.getByRole("navigation", { name: "Maps", exact: true });
  const drawer = page.getByRole("dialog", { name: "Maps menu" });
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
  await nav.getByRole("link", { name: "Japan", exact: true }).click();
  await expect(drawer).toHaveCount(0);
  await expect(nav).toBeHidden();
  await expect(page.getByRole("heading", { name: "Japan", level: 2 }).first()).toBeVisible();
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
});

test("on desktop the builder keeps its side column and Maps lists maps in the site sidebar", async ({ page, viewport }) => {
  test.skip(narrow(viewport), "desktop layout");
  await visit(page, ROUTES.themeEditor);
  const controls = page.getByRole("complementary", { name: "Customize" });
  const preview = page.getByRole("img", { name: /chart preview$/ });
  await expect(controls.getByRole("button", { name: "Paper" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Customize", exact: true })).toBeHidden();
  const [left, right] = [await controls.boundingBox(), await preview.boundingBox()];
  expect((left?.x ?? 0) + (left?.width ?? 0)).toBeLessThanOrEqual(right?.x ?? 0);

  await visit(page, ROUTES.allMaps);
  await expect(page.getByRole("complementary", { name: "Maps" }).getByRole("navigation", { name: "Maps", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Browse maps/ })).toBeHidden();
});
