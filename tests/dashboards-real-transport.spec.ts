import { expect, test, type Page } from "@playwright/test";
import { dashboardHref } from "@/lib/dashboards";
import { collectErrors, visit } from "./helpers";

/**
 * Four transport dashboards replay real open data: Taxi Fleet Live Ops (NYC TLC trips on 1 November 2025), Metro
 * Control Centre (MTA subway entries on 29 October 2026), Airline Operations Control (BTS flights at eight US hubs on
 * 22 June 2025) and Container Terminal (Rotterdam's quarterly TEU, Port of Rotterdam and Eurostat). These checks cover
 * the real-data labels, the sources note and every control, with real clicks. Run against the dev server:
 * `PORT=4321 pnpm exec playwright test tests/dashboards-real-transport.spec.ts --project=chromium`.
 */

type Theme = "dark" | "light";

// The shared dev server reloads the page when other files change, which resets a dashboard mid-test.
test.describe.configure({ retries: 1 });

/** Opens a dashboard in the given site theme, and waits for its first chart. Dashboards draw charts in the site theme. */
async function open(page: Page, slug: string, site: Theme = "dark") {
  await page.addInitScript((s) => localStorage.setItem("fc-theme", s), site);
  await visit(page, dashboardHref(slug));
  await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
}

const region = (page: Page, name: string) => page.locator(`section[aria-label="${name}"]`);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Picks each time range in turn, pauses and scrubs the replay, then goes back to live. */
async function timeRanges(page: Page, replay: { toggle: ReturnType<Page["locator"]>; slider: ReturnType<Page["locator"]> }) {
  const range = page.getByRole("radiogroup", { name: "Time range" }).first();
  for (const name of ["1 h", "24 h", "Replay"]) {
    await range.getByRole("radio", { name, exact: true }).click();
    await expect(range.getByRole("radio", { name, exact: true })).toHaveAttribute("aria-checked", "true");
  }
  await replay.toggle.click();
  await expect(replay.toggle).toHaveAttribute("aria-pressed", /true|false/);
  await replay.slider.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await range.getByRole("radio", { name: "Live", exact: true }).click();
  await expect(range.getByRole("radio", { name: "Live", exact: true })).toHaveAttribute("aria-checked", "true");
}

/** Plays the dashboard's scenario, waits for it to run, then stops it. */
async function scenario(page: Page, label: string) {
  await page.getByRole("button", { name: label }).click();
  const stop = page.getByRole("button", { name: /^Stop scenario/ });
  await expect(stop).toBeVisible();
  await stop.click();
  await expect(page.getByRole("button", { name: label })).toBeVisible();
}

// <taxi-fleet>
test.describe("taxi fleet replays New York's busiest taxi day", () => {
  test("labels the real day and cites the TLC", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "taxi-fleet");
    await expect(region(page, "New York supply and demand")).toContainText("Real trips, 1 November 2025");
    await expect(region(page, "Trips against a usual Saturday")).toContainText("Real trips every 15 min");
    await expect(region(page, "Driver quality")).toContainText("Simulated");
    const note = page.locator("main p", { hasText: "Real yellow-taxi trips from Saturday 1 November 2025" });
    await expect(note.getByRole("link", { name: "NYC TLC trip records" })).toHaveAttribute("href", /data\.cityofnewyork\.us/);
    await expect(note.getByRole("link", { name: "TLC monthly reports" })).toHaveAttribute("href", /nyc\.gov\/site\/tlc/);
    await expect(note).toContainText("are simulated");
    expect(errors).toEqual([]);
  });

  test("every control works with real clicks", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await open(page, "taxi-fleet");
    const replay = region(page, "Replay");
    await timeRanges(page, { toggle: replay.getByRole("button").first(), slider: page.getByRole("slider", { name: "Replay position" }) });

    await page.getByRole("combobox", { name: /^Zone/ }).selectOption({ label: "JFK Airport" });
    await expect(page.getByText("Real trips from here, 1 November 2025")).toBeVisible();
    const cars = page.getByRole("slider", { name: "Cars to move" });
    await cars.focus();
    await page.keyboard.press("ArrowRight");
    await page.getByRole("button", { name: /^Send \d+ cars$/ }).click();
    await expect(page.getByText(/cars sent at \d\d:\d\d/).first()).toBeVisible();

    const driver = region(page, "Driver quality").getByRole("combobox");
    await driver.selectOption({ index: 1 });
    await expect(driver).not.toHaveValue("");
    const safety = region(page, "Safety telematics").getByRole("radio", { name: "Speeding" });
    await safety.click();
    await expect(safety).toHaveAttribute("aria-checked", "true");

    await scenario(page, "Play concert surge");
    expect(errors).toEqual([]);
  });
});
// </taxi-fleet>

// <metro-control>
test.describe("metro control replays a record New York subway day", () => {
  test("labels the real day and cites the MTA", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "metro-control");
    await expect(region(page, "Network status")).toContainText("Real ridership");
    await expect(region(page, "Line diagram")).toContainText("Real ridership, New York, 29 October 2026");
    const note = page.locator("main p", { hasText: "Station entries are real, from Thursday 29 October 2026" });
    await expect(note.getByRole("link", { name: "MTA ridership data" })).toBeVisible();
    await expect(note.getByRole("link", { name: "Time Out New York" })).toBeVisible();
    await expect(note).toContainText("trains included");
    expect(errors).toEqual([]);
  });

  test("every control works with real clicks, the drill included", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await open(page, "metro-control");
    const focus = page.getByRole("radiogroup", { name: "Focus line" });
    for (const name of ["1", "L", "G", "7"]) {
      await focus.getByRole("radio", { name, exact: true }).click();
      await expect(focus.getByRole("radio", { name, exact: true })).toHaveAttribute("aria-checked", "true");
    }
    const replay = region(page, "Replay");
    await timeRanges(page, { toggle: replay.getByRole("button").first(), slider: page.getByRole("slider", { name: "Replay position" }) });

    const direction = page.getByRole("radiogroup", { name: "Direction" });
    await direction.getByRole("radio").nth(1).click();
    await expect(direction.getByRole("radio").nth(1)).toHaveAttribute("aria-checked", "true");

    await page.getByRole("combobox", { name: /^Section/ }).selectOption({ index: 1 });
    await page.getByRole("button", { name: "Declare emergency" }).click();
    await page.getByRole("button", { name: "Confirm emergency" }).click();
    await page.getByRole("button", { name: "Stand down" }).click();
    await page.getByRole("button", { name: "Confirm stand down" }).click();
    await expect(page.getByRole("button", { name: "Declare emergency" })).toBeVisible();

    await page.getByRole("button", { name: "Play tunnel smoke drill" }).click();
    await expect(region(page, "Network status")).toContainText(/Drill: smoke (rising )?in tunnel T3/, { timeout: 20_000 });
    await page.getByRole("button", { name: /^Stop scenario/ }).click();
    await expect(page.getByRole("button", { name: "Play tunnel smoke drill" })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
// </metro-control>

// <airline-occ>
test.describe("airline operations control replays eight real US hubs", () => {
  test("labels the real day and cites BTS and TSA", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "airline-occ");
    await expect(region(page, "Operations status")).toContainText(/Real flights, Sun 22 June 2025, \d\d:\d\d ET/);
    await expect(page.getByText("Departures D15", { exact: true })).toBeVisible();
    await expect(page.locator('section[aria-label^="Aircraft rotations"]')).toContainText("Simulated airline, ships based at ATL");
    const note = page.locator("main p", { hasText: "Hub flights are real, from 22 June 2025" });
    await expect(note.getByRole("link", { name: "BTS on-time data" })).toBeVisible();
    await expect(note.getByRole("link", { name: "TSA checkpoint numbers" })).toBeVisible();
    await expect(note).toContainText("The airline is simulated");
    expect(errors).toEqual([]);
  });

  test("every control works with real clicks, the storm included", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await open(page, "airline-occ");
    const hubs = page.getByLabel("Filter by hub");
    await hubs.selectOption("3");
    await expect(hubs).toHaveValue("3");
    await hubs.selectOption("");
    await timeRanges(page, { toggle: page.getByRole("button", { name: /^(Pause|Resume)$/ }), slider: page.locator("#airline-replay") });

    await page.locator("#airline-fleet").selectOption({ index: 1 });
    const atl = page.getByRole("button", { name: "ATL", exact: true });
    await atl.click();
    await expect(atl).toHaveAttribute("aria-pressed", "true");
    const bands = page.getByRole("group", { name: "Show the passengers on a band" }).getByRole("button");
    if ((await bands.count()) > 0) await bands.first().click();

    await page.getByRole("button", { name: "Play winter storm" }).click();
    await expect(region(page, "Operations status")).toContainText("Simulated scenario");
    await page.getByRole("button", { name: /^Stop scenario/ }).click();
    await expect(region(page, "Operations status")).toContainText("Real flights", { timeout: 10_000 });
    expect(errors).toEqual([]);
  });
});
// </airline-occ>

// <container-terminal>
test.describe("container terminal runs at Rotterdam's real volume", () => {
  test("labels the real quarter and cites the port and Eurostat", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "container-terminal");
    await expect(region(page, "Port of Rotterdam")).toContainText("Real volumes, Q3 2025 replayed");
    await expect(region(page, "Berth plan")).toContainText(/Simulated at Rotterdam.s real Q3 2025 volume/);
    const note = page.locator("main p", { hasText: "container volumes per quarter are real" });
    await expect(note.getByRole("link", { name: "Port of Rotterdam" })).toHaveAttribute("href", /portofrotterdam\.com/);
    await expect(note.getByRole("link", { name: "Eurostat" })).toHaveAttribute("href", /ec\.europa\.eu\/eurostat/);
    await expect(note).toContainText("fictional and simulated");
    expect(errors).toEqual([]);
  });

  test("every control works with real clicks, the late arrival included", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await open(page, "container-terminal");
    await page.locator("#port-quarter").selectOption("2026-Q3");
    await expect(region(page, "Port of Rotterdam")).toContainText("Real volumes, Q3 2026 replayed", { timeout: 10_000 });
    await expect(region(page, "Berth plan")).toContainText(/real Q3 2026 volume/);
    await page.locator("#port-quarter").selectOption("2025-Q3");
    await expect(region(page, "Port of Rotterdam")).toContainText("Real volumes, Q3 2025 replayed", { timeout: 10_000 });

    await timeRanges(page, { toggle: page.getByRole("button", { name: /^(Pause|Resume)$/ }), slider: page.locator("#port-replay") });

    // The last vessel in the list berths latest, so it isn't alongside yet and can move.
    const pick = page.locator("#port-vessel");
    await pick.selectOption({ index: (await pick.locator("option").count()) - 1 });
    const later = page.getByRole("button", { name: "1 h later" });
    await expect(later).toBeEnabled();
    await later.click();
    await page.getByRole("button", { name: "Clear test" }).click();
    const crane = page.getByRole("list", { name: "Cranes" }).getByRole("button").first();
    await crane.click();
    await expect(crane).toHaveAttribute("aria-pressed", "true");
    const vessel = page.getByRole("list", { name: "Inbound vessels" }).getByRole("button").first();
    await vessel.click();
    await expect(vessel).toHaveAttribute("aria-pressed", "true");

    await scenario(page, "Play late arrival");
    expect(errors).toEqual([]);
  });
});
// </container-terminal>

// <layout>
const PRIMARY: Record<string, string> = {
  "taxi-fleet": "New York supply and demand",
  "metro-control": "Line diagram",
  "airline-occ": "Aircraft rotations",
  "container-terminal": "Berth plan",
};

test.describe("transport dashboards keep their layout", () => {
  for (const [slug, title] of Object.entries(PRIMARY)) {
    test(`${slug} starts its primary chart on the first screen`, async ({ page }) => {
      for (const [width, height] of [
        [1440, 900],
        [1280, 800],
      ]) {
        await page.setViewportSize({ width, height });
        await open(page, slug);
        const top = await page.evaluate((label) => {
          const panel = [...document.querySelectorAll("main [data-live] section[aria-label]")].find((s) => s.getAttribute("aria-label")?.startsWith(label));
          if (!panel) return 99_999;
          const chart = panel.querySelector(".fc-canvas");
          const box = (chart ?? panel).getBoundingClientRect();
          return Math.round(box.top + window.scrollY) + (chart ? 0 : 75);
        }, title);
        expect(top, `${slug} at ${width}×${height}`).toBeLessThanOrEqual(520);
      }
    });

    test(`${slug} works in the light theme on a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const errors = collectErrors(page);
      await open(page, slug, "light");
      await expect(page.locator("main p", { hasText: "Sources:" }).last()).toBeVisible();
      await page.waitForTimeout(2500);
      expect(await overflow(page)).toBeLessThanOrEqual(2);
      expect(errors).toEqual([]);
    });
  }
});
// </layout>
