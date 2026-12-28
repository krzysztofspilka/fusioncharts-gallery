import { expect, test } from "@playwright/test";
import { MAP_CHART_DEMOS, MAP_DEMOS, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { CHART_SVG, chartsDrawn, collectErrors, linkTo, visit, withBase } from "./helpers";

test("every map example has copy, key elements and the map packs", () => {
  const all = [...MAP_DEMOS, ...MAP_CHART_DEMOS];
  expect(new Set(all.map((d) => d.slug)).size).toBe(all.length);
  for (const d of all) {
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
  await visit(page, ROUTES.maps);
  for (const d of [...MAP_DEMOS, ...MAP_CHART_DEMOS]) await expect(page.locator(linkTo(mapDemoHref(d.slug))).first()).toBeAttached();
  await page.goto(withBase("/maps/examples"));
  await expect(page).toHaveURL(/\/demos\/maps$/);
});

for (const d of MAP_DEMOS) {
  test(`map example ${d.slug} renders with the map first and without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, mapDemoHref(d.slug));
    await expect(page.getByRole("heading", { name: d.title, level: 1 })).toBeVisible();
    // The first chart on the page, in reading order, is the map.
    const firstChart = () =>
      page.evaluate(() => {
        const fc = (window as unknown as { FusionCharts?: { items: Record<string, { args?: { type?: string } }> } }).FusionCharts;
        const first = [...document.querySelectorAll("main .fusioncharts-container")].find((el) => el.getBoundingClientRect().width > 0);
        return first && fc ? String(fc.items[first.id]?.args?.type ?? "") : "";
      });
    await expect.poll(firstChart, { timeout: 45_000 }).toMatch(/^maps\//);
    // The example sits in a chart card: its tabs, the chart theme menu, share and fullscreen.
    await expect(page.getByRole("tablist", { name: "Map view" })).toBeVisible();
    await expect(page.getByLabel("Chart theme")).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy link to this chart" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Fullscreen" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "About this example" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The charts behind it" })).toBeVisible();
    await expect(page.locator("main [data-live]")).toHaveAttribute("data-live", "on");
    await chartsDrawn(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
}

test("a live map example prints its main map's code, and the chart theme menu redraws it in that theme", async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => localStorage.setItem("fc-chart-theme", "dark"));
  await visit(page, mapDemoHref("outbreak"));
  const area = page.locator("[data-chart-area]");
  const map = area.locator(".fusioncharts-container").first();
  await expect(map).toBeVisible({ timeout: 45_000 });
  // The colours FusionCharts was given for the example's charts, which follow the theme the example draws in.
  const look = () =>
    page.evaluate(() => {
      const fc = (window as unknown as { FusionCharts?: { items: Record<string, { getJSONData?: () => { chart?: unknown } }> } }).FusionCharts;
      return Object.values(fc?.items ?? {})
        .map((c) => JSON.stringify(c.getJSONData?.()?.chart ?? {}))
        .join("|");
    });
  await expect(area).toHaveAttribute("data-theme", "dark");
  await chartsDrawn(page);
  const dark = await look();
  await page.getByLabel("Chart theme").selectOption("light");
  await expect(area).toHaveAttribute("data-theme", "light");
  await expect.poll(look, { timeout: 10_000 }).not.toBe(dark);
  await expect(area).toHaveCSS("background-color", "rgb(255, 255, 255)");

  await page.getByRole("tab", { name: "Code", exact: true }).click();
  const code = page.locator("main pre").first();
  await expect(code).toContainText('import FusionCharts from "fusioncharts/core";');
  await expect(code).toContainText('type="maps/');
  expect(await code.innerText()).not.toMatch(/^\s*\/\//m);
  await page.getByRole("tab", { name: "TypeScript", exact: true }).click();
  await expect(page.getByText("Chart.tsx", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Install", exact: true }).click();
  await expect(page.locator("main pre").first()).toContainText("fusioncharts");
  await page.getByRole("tab", { name: "Preview", exact: true }).click();
  await expect(map).toBeVisible();
  expect(errors).toEqual([]);
});

test("the outbreak opens in the middle of the wave, and its map never goes blank between two days", async ({ page }) => {
  await visit(page, mapDemoHref("outbreak"));
  const slider = page.locator("main").getByRole("slider").first();
  await expect.poll(async () => Number(await slider.inputValue()), { timeout: 30_000 }).toBeGreaterThanOrEqual(111);
  // While the map redraws, a picture of the last day covers it.
  const covered = page.locator("main .fusioncharts-container > svg[aria-hidden]");
  await expect(covered).toHaveCount(1, { timeout: 15_000 });
  await page.getByRole("button", { name: /^Pause/ }).first().click();
  await expect(covered).toHaveCount(0);
});

test("map tile art stays still until its tile is hovered", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await visit(page, ROUTES.maps);
  const animating = (el: Element) => [...el.querySelectorAll("svg, svg *")].some((n) => n.getAnimations().length > 0);
  // Every tile has art and is still while nobody points at it. The Map explorer over them has a picture of a globe.
  await expect(page.locator("[data-explorer-tile] img")).toBeVisible();
  const tiles = page.locator("main a.dash-tile");
  await expect(tiles).toHaveCount(MAP_DEMOS.length + MAP_CHART_DEMOS.length);
  expect(await tiles.evaluateAll((all) => all.every((el) => el.querySelector("svg")))).toBe(true);
  await expect.poll(() => page.locator("main a.dash-tile").evaluateAll((tiles) => tiles.filter((el) => [...el.querySelectorAll("svg, svg *")].some((n) => n.getAnimations().length > 0)).length)).toBe(0);
  const tile = page.locator(`main ${linkTo(mapDemoHref("air-traffic"))}`);
  await expect(tile).toBeVisible();
  const running = () => tile.evaluate(animating);
  await tile.hover();
  await expect.poll(running).toBe(true);
  await page.mouse.move(0, 0);
  await expect.poll(running).toBe(false);
});

test("map chart examples stay off the Charts page", async ({ page }) => {
  await visit(page, ROUTES.charts);
  for (const d of MAP_CHART_DEMOS) await expect(page.locator("main").locator(linkTo(mapDemoHref(d.slug)))).toHaveCount(0);
});

for (const d of MAP_CHART_DEMOS) {
  test(`map chart example ${d.slug} renders in the chart frame without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, mapDemoHref(d.slug));
    await expect(page.getByRole("heading", { name: d.title, level: 1 })).toBeVisible();
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("tab", { name: "Code" })).toBeVisible();
    await chartsDrawn(page);
    expect(errors).toEqual([]);
  });
}

test("the route map follows one journey, opens a stop and resets", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, mapDemoHref("route-map"));
  await expect(page.locator("main .fusioncharts-container svg").first()).toBeVisible({ timeout: 45_000 });
  await page.getByRole("radio", { name: /^Bly/ }).click();
  await expect(page.getByRole("list", { name: "Stops of Nellie Bly" })).toBeVisible();
  await page.getByRole("button", { name: "Colombo, day 24" }).click();
  // The clock stops at the stop, and the panel says what happened there.
  await expect(page.getByRole("region", { name: "Colombo" })).toContainText("8 Dec 1889");
  await expect(page.getByRole("button", { name: /^(Play|Replay)$/ })).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("radio", { name: /^All/ })).toHaveAttribute("aria-checked", "true");
  expect(errors).toEqual([]);
});

test("the icon map filters by kind and opens an observatory", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, mapDemoHref("icon-map"));
  await expect(page.locator("main .fusioncharts-container svg").first()).toBeVisible({ timeout: 45_000 });
  const shown = page.getByRole("list", { name: "Observatories shown" }).getByRole("button");
  await expect(shown).toHaveCount(19);
  await page.getByRole("button", { name: /Gravitational-wave detectors|Gravitational waves/ }).click();
  await expect(shown).toHaveCount(15);
  await page.getByRole("button", { name: "Parkes" }).click();
  await expect(page.getByRole("region", { name: "Parkes Radio Telescope, Murriyang" })).toContainText("1961");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(shown).toHaveCount(19);
  expect(errors).toEqual([]);
});

test("the drill-down map opens a continent, then a country, and comes back", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, mapDemoHref("drill-down-map"));
  await expect(page.locator("main .fusioncharts-container svg").first()).toBeVisible({ timeout: 45_000 });
  // The first drawing on the page may be a bar chart, with the world map still on its first draw. A map replaced
  // inside that draw finishes it off the page, and FusionCharts then logs a NaN position for each of its labels.
  await chartsDrawn(page);
  const trail = page.getByRole("navigation", { name: "Map level" });
  // The panel beside the map lists the continents; the site's sidebar has its own Europe.
  await page.getByRole("region", { name: "The world" }).getByRole("button", { name: "Europe", exact: true }).click();
  await expect(trail).toContainText("Europe");
  await expect.poll(() => page.evaluate(() => Object.values((window as unknown as { FusionCharts: { items: Record<string, { args?: { type?: string } }> } }).FusionCharts.items).some((c) => c.args?.type === "maps/europe")), { timeout: 30_000 }).toBe(true);
  await page.getByRole("button", { name: /^1\s*Italy/ }).click();
  await expect(trail).toContainText("Italy");
  await expect(page.getByRole("region", { name: "Italy" })).toContainText("Venice and its Lagoon");
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
  expect(errors).toEqual([]);
});
