import { expect, test, type Page } from "@playwright/test";
import { dashboardHref } from "@/lib/dashboards";
import { chartsDrawn, collectErrors, ticked, visit } from "./helpers";

/**
 * Three energy dashboards replay real open data: Grid Control Room (Great Britain on 22 April 2026, Elexon and NESO),
 * Offshore Wind Farm (Beatrice on Britain's record wind day and through a storm, Elexon and Open-Meteo) and Reactor
 * Control Room (McGuire 1's daily power from NRC reports). These checks cover the real-data labels, the sources note
 * and every control, with real clicks. Run against the dev server:
 * `PORT=4321 pnpm exec playwright test tests/dashboards-real-energy.spec.ts --project=chromium`.
 */

type Theme = "dark" | "light";

/** Opens a dashboard in the given site and chart themes, and waits for its first chart. */
async function open(page: Page, slug: string, site: Theme = "dark", chart: Theme = "dark") {
  await page.addInitScript(
    ([s, c]) => {
      localStorage.setItem("fc-theme", s);
      localStorage.setItem("fc-chart-theme", c);
    },
    [site, chart],
  );
  await visit(page, dashboardHref(slug));
  await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
}

const status = (page: Page, name: string) => page.getByRole("region", { name });
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// <grid-control>
test.describe("grid control room replays Great Britain's grid", () => {
  test("labels the real day and cites Elexon and NESO", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "grid-control");
    const bar = status(page, "Grid status");
    await expect(bar).toContainText("Real grid replay, 22 April 2026");
    await expect(bar).toContainText(/22 Apr 1\d:\d\d:\d\d/);
    await expect(page.getByText("System price", { exact: true })).toBeVisible();
    await expect(page.getByText("5 min data, last 2 h")).toBeVisible();
    const note = page.locator("main p", { hasText: "Great Britain's real grid on" });
    await expect(note.getByRole("link", { name: "Elexon BMRS" })).toBeVisible();
    await expect(note.getByRole("link", { name: "NESO Data Portal" })).toBeVisible();
    await expect(note).toContainText("The network below the national totals is simulated");
    expect(errors).toEqual([]);
  });

  test("every control works with real clicks", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await open(page, "grid-control");
    const range = page.getByRole("radiogroup", { name: "Time range" });
    for (const name of ["1 h", "24 h"]) {
      await range.getByRole("radio", { name }).click();
      await expect(range.getByRole("radio", { name })).toHaveAttribute("aria-checked", "true");
    }
    await range.getByRole("radio", { name: "Replay" }).click();
    await page.getByRole("button", { name: "Play replay" }).click();
    await expect(page.getByRole("button", { name: "Pause replay" })).toBeVisible();
    await page.getByRole("button", { name: "Pause replay" }).click();
    const slider = page.getByRole("slider");
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveValue("0");
    await range.getByRole("radio", { name: "Live" }).click();

    const level = page.getByRole("radiogroup", { name: "Voltage level" });
    await level.getByRole("radio", { name: "275 kV" }).click();
    await expect(level.getByRole("radio", { name: "275 kV" })).toHaveAttribute("aria-checked", "true");
    await level.getByRole("radio", { name: "400 kV" }).click();
    const transformer = page.getByRole("combobox", { name: "Transformer" });
    await transformer.selectOption({ index: 3 });
    await expect(transformer).toHaveValue("3");

    await page.getByRole("button", { name: "Play scenario" }).click();
    await expect(page.getByText("A simulated trip on the real day").first()).toBeVisible();
    await expect(page.getByText(/BritNed tripped/).first()).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Stop/ }).click();
    await expect(page.getByText("Back to the real replay").first()).toBeVisible();
    await expect(status(page, "Grid status")).toContainText("Real grid replay, 22 April 2026", { timeout: 10_000 });
    expect(errors).toEqual([]);
  });

  test("works in the light themes on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = collectErrors(page);
    await open(page, "grid-control", "light", "light");
    await expect(status(page, "Grid status")).toContainText("Real grid replay");
    await chartsDrawn(page);
    await ticked(page);
    expect(await overflow(page)).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});
// </grid-control>

// <offshore-wind>
test.describe("offshore wind farm replays Beatrice", () => {
  test("labels the record day and cites Elexon and Open-Meteo", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "offshore-wind");
    const bar = status(page, "Farm status");
    await expect(bar).toContainText("Real replay, 25 March 2026");
    await expect(bar).toContainText(/25 Mar \d\d:\d\d/);
    await expect(page.getByRole("region", { name: "Farm layout" }).getByText("Simulated", { exact: true })).toBeVisible();
    const note = page.locator("main p", { hasText: "Real replay of Beatrice" });
    await expect(note.getByRole("link", { name: "Elexon BMRS" })).toBeVisible();
    await expect(note.getByRole("link", { name: "Open-Meteo" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("every control works with real clicks, the storm included", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await open(page, "offshore-wind");
    const range = page.getByRole("radiogroup", { name: "Time range" });
    for (const name of ["1 h", "24 h"]) {
      await range.getByRole("radio", { name }).click();
      await expect(range.getByRole("radio", { name })).toHaveAttribute("aria-checked", "true");
    }
    await range.getByRole("radio", { name: "Replay" }).click();
    const replay = page.getByRole("region", { name: "Replay" });
    await replay.getByRole("button").click();
    await replay.getByRole("slider", { name: "Replay position" }).focus();
    await page.keyboard.press("Home");
    await range.getByRole("radio", { name: "Live" }).click();
    await page.locator("main select").first().selectOption({ index: 10 });
    await expect(page.locator("main aside[aria-label^='Turbine']")).toHaveAttribute("aria-label", "Turbine A11");

    await page.getByRole("button", { name: "Replay the storm" }).click();
    const bar = status(page, "Farm status");
    await expect(bar).toContainText("Storm replay:");
    await expect(bar).toContainText(/3 Oct \d\d:\d\d/);
    // The storm plays ten model minutes a second, so the clock moves on.
    await expect(bar).toContainText("Gale rising, the farm rides it out");
    await expect(bar).toContainText(/3 Oct 1[7-9]:\d\d/, { timeout: 15_000 });
    await page.getByRole("button", { name: /Stop/ }).click();
    await expect(bar).toContainText(/25 Mar \d\d:\d\d/);
    expect(errors).toEqual([]);
  });

  test("works in the light themes on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = collectErrors(page);
    await open(page, "offshore-wind", "light", "light");
    await expect(status(page, "Farm status")).toContainText("Real replay");
    await chartsDrawn(page);
    await ticked(page);
    expect(await overflow(page)).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});
// </offshore-wind>

// <nuclear-plant>
test.describe("reactor control room grounds its unit in McGuire 1's real year", () => {
  test("shows the real unit history and cites the NRC", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "nuclear-plant");
    await expect(page.getByText("McGuire 1 daily power, refuelling outages shaded")).toBeVisible();
    await expect(page.getByText("Last refuelling")).toBeVisible();
    await expect(page.getByRole("img", { name: /McGuire 1's real percent power/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "NRC power reactor status reports" })).toBeVisible();
    await expect(page.getByText(/Unit 1 and its shift are simulated/)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("every control works with real clicks", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "nuclear-plant");
    // Wide screens get scenario buttons; a phone gets a select, since four buttons don't fit.
    const scenario = page.getByRole("radiogroup", { name: "Scenario" });
    const picker = page.getByRole("combobox", { name: "Scenario" });
    for (const name of ["Load follow", "Turbine trip", "Tube leak", "Normal"]) {
      if (await picker.isVisible()) {
        await picker.selectOption({ label: name });
        await expect(picker.locator("option:checked")).toHaveText(name);
      } else {
        await scenario.getByRole("radio", { name }).click();
        await expect(scenario.getByRole("radio", { name })).toHaveAttribute("aria-checked", "true");
      }
    }
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
    await page.getByRole("button", { name: "Resume" }).click();
    const ack = page.getByRole("button", { name: "Acknowledge all" });
    if (await ack.isEnabled()) await ack.click();
    expect(errors).toEqual([]);
  });

  test("works in the light themes on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = collectErrors(page);
    await open(page, "nuclear-plant", "light", "light");
    await expect(page.getByRole("heading", { name: "Unit history" })).toBeVisible();
    await chartsDrawn(page);
    await ticked(page);
    expect(await overflow(page)).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});
// </nuclear-plant>

// <mixed-themes>
test.describe("the energy dashboards in mixed site and chart themes", () => {
  for (const slug of ["grid-control", "offshore-wind", "nuclear-plant"]) {
    for (const [site, chart] of [
      ["dark", "light"],
      ["light", "dark"],
    ] as const) {
      test(`${slug} with a ${site} site and ${chart} charts`, async ({ page }) => {
        const errors = collectErrors(page);
        await open(page, slug, site, chart);
        await chartsDrawn(page);
        await ticked(page);
        expect(await overflow(page)).toBeLessThanOrEqual(2);
        expect(errors).toEqual([]);
      });
    }
  }
});
// </mixed-themes>
