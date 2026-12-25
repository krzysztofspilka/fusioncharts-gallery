import { expect, test, type Page } from "@playwright/test";
import { dashboardHref } from "@/lib/dashboards";
import { collectErrors, ticked, visit } from "./helpers";

/**
 * Five science and operations dashboards use real open data: Mars Mission Control, Ski Resort Operations,
 * Security Operations Centre, Hospital Capacity Command and the Pharma R&D Pipeline. These checks cover the real-data labels, the sources
 * note and the replay controls. Run against the dev server: `PORT=4321 pnpm exec playwright test
 * tests/dashboards-real-science.spec.ts --project=chromium`.
 */

/** Opens a dashboard in the given site and chart themes, and waits for its first chart. */
async function open(page: Page, slug: string, site: "dark" | "light" = "dark", chart: "dark" | "light" = "dark") {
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

// <mars-mission>
test.describe("mars mission control replays Perseverance", () => {
  const jezero = (page: Page) => page.getByRole("region", { name: "Jezero crater, the landing site" });
  const slider = (page: Page) => jezero(page).getByRole("slider", { name: "Replay sol" });
  const sol = (page: Page) => slider(page).getAttribute("aria-valuetext");
  /** The Sol reading's note, the Earth date and the Mars hour, which moves a step each second. */
  const clock = (page: Page) => jezero(page).locator("dd").nth(1).textContent();

  test("labels what is real and what is simulated, and names its sources", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "mars-mission");
    await expect(jezero(page)).toContainText("Perseverance rover, sols 1880–1979");
    await expect(jezero(page)).not.toContainText("Simulated");
    for (const panel of ["Crew vitals", "Comms with Earth", "Radiation", "Mission timeline"]) {
      await expect(page.getByRole("region", { name: panel })).toContainText("Simulated");
    }
    await expect(page.getByText(/^Real data: Perseverance weather from the NASA PDS and drives from NASA JPL/)).toBeVisible();
    for (const name of ["NASA PDS", "NASA JPL"]) await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
    // It opens four sols before the rover passed marathon distance, on 14 June 2026.
    expect(await sol(page)).toBe("Sol 1886, 10 Jun 2026");
    await jezero(page).scrollIntoViewIfNeeded();
    await expect(jezero(page).locator(".fc-canvas svg")).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test("switches the reading, scrubs, pauses and resets with real clicks", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = collectErrors(page);
    await open(page, "mars-mission");
    await jezero(page).scrollIntoViewIfNeeded();
    await expect(jezero(page).locator(".fc-canvas svg")).toHaveCount(2);

    // Air and pressure share the stream.
    const reading = jezero(page).getByRole("radiogroup", { name: "Jezero reading" });
    await reading.getByRole("radio", { name: "Pressure" }).click();
    await expect(reading.getByRole("radio", { name: "Pressure" })).toBeChecked();
    await expect.poll(() => jezero(page).locator(".fc-canvas svg").first().textContent()).toContain("Pa");
    await reading.getByRole("radio", { name: "Air" }).click();
    await expect.poll(() => jezero(page).locator(".fc-canvas svg").first().textContent()).toContain("°C");

    // A click on the slider jumps to a later sol, past marathon distance.
    // A click on the element scrolls it into view first, which a phone needs.
    const box = (await slider(page).boundingBox())!;
    await slider(page).click({ position: { x: box.width * 0.8, y: box.height / 2 } });
    await expect.poll(async () => Number((await sol(page))?.match(/Sol (\d+)/)?.[1])).toBeGreaterThan(1950);
    await expect(jezero(page)).toContainText("Past a marathon");

    // Pause holds the replay still, Resume moves it on.
    const status = page.getByRole("region", { name: "Mission status" });
    await status.getByRole("button", { name: "Pause" }).click();
    const held = await clock(page);
    // The wait is what the test measures: running, the Mars hour would have moved on twice in this time.
    await page.waitForTimeout(2_500);
    expect(await clock(page)).toBe(held);
    await status.getByRole("button", { name: "Resume" }).click();
    await expect.poll(() => clock(page), { timeout: 5_000 }).not.toBe(held);

    // The simulated scenarios still run beside the replay.
    await status.getByRole("button", { name: "Solar flare" }).click();
    await expect(status.getByRole("button", { name: "Solar flare" })).toHaveAttribute("aria-pressed", "true");
    const flare = await clock(page);
    await expect.poll(() => clock(page), { timeout: 5_000 }).not.toBe(flare);

    // Reset goes back to the opening sol.
    await status.getByRole("button", { name: "Reset" }).click();
    await expect.poll(() => sol(page)).toBe("Sol 1886, 10 Jun 2026");
    await ticked(page);
    expect(errors).toEqual([]);
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`draws in both site and chart themes at ${size.width}×${size.height}`, async ({ browser }) => {
      test.setTimeout(120_000);
      for (const [site, chart] of [
        ["dark", "dark"],
        ["light", "light"],
        ["dark", "light"],
        ["light", "dark"],
      ] as const) {
        const context = await browser.newContext({ viewport: size });
        const page = await context.newPage();
        const errors = collectErrors(page);
        await open(page, "mars-mission", site, chart);
        await jezero(page).scrollIntoViewIfNeeded();
        await expect(jezero(page).locator(".fc-canvas svg")).toHaveCount(2);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${site} site, ${chart} charts`).toBeLessThanOrEqual(2);
        expect(errors, `${site} site, ${chart} charts`).toEqual([]);
        await context.close();
      }
    });
  }
});
// </mars-mission>

// <ski-resort>
test.describe("ski resort replays a real snow season", () => {
  const status = (page: Page) => page.getByRole("region", { name: "Resort status" });
  const snow = (page: Page) => page.getByRole("region", { name: "Snow and weather" });
  const day = (page: Page) => snow(page).getByRole("combobox", { name: "Day of the 2025–26 season" });
  const dayText = (page: Page) => day(page).evaluate((s: HTMLSelectElement) => s.selectedOptions[0]?.textContent ?? "");

  test("labels what is real and what is simulated, and names its sources", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "ski-resort");
    await expect(snow(page)).toContainText("Fremont Pass, 2025–26 season");
    // Only the avalanche level in the real snow panel is simulated, and it is tagged.
    await expect(snow(page)).toContainText("Avalanche dangerSimulated");
    await expect(page.getByRole("region", { name: "Resort lift map" })).toContainText("Simulated lifts, real wind");
    await expect(page.getByRole("region", { name: "Queue waits" })).toContainText("Simulated");
    await expect(page.getByText(/^Real data: snow from NRCS SNOTEL and the NWS observer at Climax, wind and air from NOAA HRRR via Open-Meteo/)).toBeVisible();
    for (const name of ["NRCS SNOTEL", "NWS observer at Climax", "NOAA HRRR via Open-Meteo"]) await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
    await expect(page.locator("main [data-live]").getByText(/föhn/i)).toHaveCount(0);
    // It opens on the storm day the two weather models agree on, and the status bar dates the replay.
    expect(await dayText(page)).toBe("Sat 14 Mar");
    await expect(status(page)).toContainText(/14 Mar, \d\d:\d\d/);
    await expect(snow(page).locator(".fc-canvas svg")).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("picks a day, plays the storm and works every control with real clicks", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await open(page, "ski-resort");

    // The day picker and a click on the season chart both change the replayed day.
    await day(page).selectOption({ label: "Sun 25 Jan" });
    await expect.poll(() => dayText(page)).toBe("Sun 25 Jan");
    await expect(status(page)).toContainText(/25 Jan, 1[12]:[0-5]\d/);
    await snow(page).scrollIntoViewIfNeeded();
    // The new day redraws the chart, so the click is retried until the redrawn chart takes it. It lands early in the
    // plot, past the axis labels and before late January.
    await expect(async () => {
      const chart = (await snow(page).locator(".fc-canvas svg").first().boundingBox())!;
      await page.mouse.click(chart.x + chart.width * 0.45, chart.y + chart.height * 0.6);
      await expect.poll(() => dayText(page), { timeout: 2_000 }).not.toBe("Sun 25 Jan");
    }).toPass({ timeout: 20_000 });
    expect(await dayText(page)).toMatch(/ (Dec|Jan)$/);

    // The storm replay jumps to the windy afternoon of 14 March and can be stopped.
    await status(page).getByRole("button", { name: "Play 14 Mar storm" }).click();
    await expect.poll(() => dayText(page)).toBe("Sat 14 Mar");
    await expect(status(page)).toContainText(/14 Mar, 1[45]:\d\d/);
    await expect(status(page).getByRole("button", { name: /Stop scenario/ })).toBeVisible();
    const stormAt = (await status(page).textContent())?.match(/14 Mar, \d\d:\d\d/)?.[0];
    await expect.poll(async () => (await status(page).textContent())?.match(/14 Mar, \d\d:\d\d/)?.[0], { timeout: 10_000 }).not.toBe(stormAt);
    await status(page).getByRole("button", { name: /Stop scenario/ }).click();
    await expect(status(page).getByRole("button", { name: "Play 14 Mar storm" })).toBeVisible();

    // Time ranges, the history replay and its scrubber.
    for (const range of ["1 h", "24 h"]) {
      await status(page).getByRole("radio", { name: range }).click();
      await expect(status(page).getByRole("radio", { name: range })).toBeChecked();
    }
    await status(page).getByRole("radio", { name: "Replay" }).click();
    const bar = page.getByRole("region", { name: "Replay" });
    await bar.getByRole("button", { name: "Play replay" }).click();
    await expect(bar.getByRole("button", { name: "Pause replay" })).toBeVisible();
    await bar.getByRole("button", { name: "Pause replay" }).click();
    const slider = (await bar.getByRole("slider", { name: "Replay position" }).boundingBox())!;
    await page.mouse.click(slider.x + slider.width * 0.2, slider.y + slider.height / 2);
    await status(page).getByRole("radio", { name: "Live" }).click();
    await expect(bar).toHaveCount(0);

    // Map filter, throughput tabs and the speed stage still work beside the real weather.
    await page.getByRole("radiogroup", { name: "Lift type on the map" }).getByRole("radio", { name: "Chairlifts" }).click();
    await page.getByRole("radiogroup", { name: "Lift type in the throughput list" }).getByRole("radio", { name: "T-bars" }).click();
    const card = page.getByRole("region", { name: "Lift card" });
    await card.getByRole("radiogroup").getByRole("radio", { name: "Reduced" }).click();
    await expect(card.getByRole("radiogroup").getByRole("radio", { name: "Reduced" })).toBeChecked();
    await ticked(page);
    expect(errors).toEqual([]);
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`draws in both site and chart themes at ${size.width}×${size.height}`, async ({ browser }) => {
      test.setTimeout(120_000);
      for (const [site, chart] of [
        ["dark", "dark"],
        ["light", "light"],
        ["dark", "light"],
        ["light", "dark"],
      ] as const) {
        const context = await browser.newContext({ viewport: size });
        const page = await context.newPage();
        const errors = collectErrors(page);
        await open(page, "ski-resort", site, chart);
        await expect(snow(page).locator(".fc-canvas svg")).toHaveCount(1);
        await expect(page.getByRole("region", { name: "Resort lift map" }).locator(".fc-canvas svg")).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${site} site, ${chart} charts`).toBeLessThanOrEqual(2);
        expect(errors, `${site} site, ${chart} charts`).toEqual([]);
        await context.close();
      }
    });
  }
});
// </ski-resort>

// <security-ops>
test.describe("security operations replays the KEV catalog", () => {
  const kev = (page: Page) => page.getByRole("region", { name: "Known exploited vulnerabilities" });
  const date = (page: Page) => page.getByRole("slider", { name: "Replay date" }).getAttribute("aria-valuetext");

  test("labels what is real and what is simulated, and names its sources", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "security-ops");
    await expect(kev(page)).toContainText("Real data, CISA KEV, 2025–26");
    await expect(page.getByRole("region", { name: "Exploited weaknesses" })).toContainText("Real data, KEV adds by CWE, 90 days");
    await expect(page.getByRole("region", { name: "ATT&CK techniques" })).toContainText("Simulated alerts today by technique");
    await expect(page.getByText(/^Sources: CISA KEV catalog and NIST NVD/)).toBeVisible();
    await expect(page.getByText("Added to KEV")).toBeVisible();
    await kev(page).scrollIntoViewIfNeeded();
    await expect(kev(page).locator(".fc-canvas svg")).toHaveCount(1);
    await expect(kev(page).getByRole("list", { name: "Latest additions, newest first" }).getByRole("listitem")).toHaveCount(5);
    expect(errors).toEqual([]);
  });

  test("plays, pauses, resumes and scrubs the replay with real clicks", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "security-ops");
    const first = await date(page);
    await expect.poll(() => date(page), { timeout: 5_000 }).not.toBe(first);

    await kev(page).getByRole("button", { name: "Pause" }).click();
    const paused = await date(page);
    // The wait is what the test measures: running, the replay date would have moved on in this time.
    await page.waitForTimeout(2_500);
    expect(await date(page)).toBe(paused);

    await kev(page).getByRole("button", { name: "Resume" }).click();
    await expect.poll(() => date(page), { timeout: 5_000 }).not.toBe(paused);

    // Clicking near the end of the slider jumps to late 2026 and holds the replay there.
    const slider = page.getByRole("slider", { name: "Replay date" });
    await slider.scrollIntoViewIfNeeded();
    const box = (await slider.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.95, box.y + box.height / 2);
    await expect.poll(() => date(page)).toMatch(/2026$/);
    await expect(kev(page).getByRole("button", { name: "Resume" })).toBeVisible();
    await expect(kev(page).getByRole("list", { name: "Latest additions, newest first" }).getByRole("listitem").first()).toContainText("CVE-");

    // The simulated controls still work beside the replay.
    await page.getByRole("radiogroup", { name: "Time range" }).getByRole("radio", { name: "Replay" }).click();
    await expect(page.getByRole("button", { name: "Back to live" })).toBeVisible();
    await kev(page).getByRole("button", { name: "Resume" }).click();
    const during = await date(page);
    await expect.poll(() => date(page), { timeout: 5_000 }).not.toBe(during);
    await page.getByRole("button", { name: "Back to live" }).click();
    await page.getByRole("radiogroup", { name: "Severity" }).getByRole("radio", { name: "High" }).click();
    await page.getByRole("button", { name: /Play scenario/ }).click();
    await ticked(page);
    expect(errors).toEqual([]);
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`draws in both site and chart themes at ${size.width}×${size.height}`, async ({ browser }) => {
      test.setTimeout(120_000);
      for (const [site, chart] of [
        ["dark", "dark"],
        ["light", "light"],
        ["dark", "light"],
        ["light", "dark"],
      ] as const) {
        const context = await browser.newContext({ viewport: size });
        const page = await context.newPage();
        const errors = collectErrors(page);
        await open(page, "security-ops", site, chart);
        await kev(page).scrollIntoViewIfNeeded();
        await expect(kev(page).locator(".fc-canvas svg")).toHaveCount(1);
        const weaknesses = page.getByRole("region", { name: "Exploited weaknesses" });
        await weaknesses.scrollIntoViewIfNeeded();
        await expect(weaknesses.locator(".fc-canvas svg")).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${site} site, ${chart} charts`).toBeLessThanOrEqual(2);
        expect(errors, `${site} site, ${chart} charts`).toEqual([]);
        await context.close();
      }
    });
  }
});
// </security-ops>

// <hospital-capacity>
test.describe("hospital capacity replays a real respiratory season", () => {
  const season = (page: Page) => page.getByRole("region", { name: "Respiratory season" });
  const slider = (page: Page) => page.getByRole("slider", { name: "Season week" });
  const week = (page: Page) => slider(page).getAttribute("aria-valuetext");
  // The replayed date shows beside the controls on wide screens and in the detail line on narrow ones; both are in the text.
  const clock = async (page: Page) => (await page.getByRole("region", { name: "Hospital status" }).textContent()) ?? "";

  test("labels the real season, the scaled hospital and the sources", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "hospital-capacity");
    await expect(season(page)).toContainText("Massachusetts, 2025–26");
    await expect(page.getByText(/^Real data: CDC NHSN and CDC NSSP weekly figures for Massachusetts\./)).toBeVisible();
    for (const name of ["CDC NHSN", "CDC NSSP"]) await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
    await expect(page.getByText(/is simulated at each week’s real load/)).toBeVisible();
    // The replay opens on the week before Christmas 2025, and the hospital runs on that week's Thursday.
    expect(await week(page)).toBe("Week to Dec 20, 2025");
    expect(await clock(page)).toContain("Thu, Dec 18, 2025");
    await season(page).scrollIntoViewIfNeeded();
    await expect(season(page).locator(".fc-canvas svg")).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("plays, pauses and scrubs the season with real clicks", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = collectErrors(page);
    await open(page, "hospital-capacity");
    await season(page).scrollIntoViewIfNeeded();

    // Playing, the season moves on a week every 15 s and the hospital moves to that week.
    await expect.poll(() => week(page), { timeout: 20_000 }).toBe("Week to Dec 27, 2025");
    await expect.poll(() => clock(page)).toContain("Thu, Dec 25, 2025");

    await season(page).getByRole("button", { name: "Pause season" }).click();
    await expect(season(page).getByRole("button", { name: "Play season" })).toHaveAttribute("aria-pressed", "false");

    // Clicking near the end of the scrubber jumps to May 2026 and keeps the season paused.
    const box = (await slider(page).boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.97, box.y + box.height / 2);
    await expect.poll(() => week(page)).toMatch(/^Week to May \d+, 2026$/);
    await expect.poll(() => clock(page)).toMatch(/Thu, May \d+, 2026/);
    await expect(season(page).getByRole("button", { name: "Play season" })).toBeVisible();

    // Arrow keys step one week at a time.
    await slider(page).focus();
    const before = Number(await slider(page).inputValue());
    await page.keyboard.press("ArrowLeft");
    await expect(slider(page)).toHaveValue(String(before - 1));

    await season(page).getByRole("button", { name: "Play season" }).click();
    await expect(season(page).getByRole("button", { name: "Pause season" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("the simulated controls still work beside the season", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "hospital-capacity");
    const status = page.getByRole("region", { name: "Hospital status" });

    await status.getByRole("radio", { name: "System" }).click();
    await expect(page.getByRole("region", { name: "Bed census by hospital" })).toBeVisible();
    await status.getByRole("radio", { name: "Campus" }).click();
    await page.getByRole("region", { name: "Unit beds" }).getByRole("combobox").selectOption({ index: 5 });

    // The 24 h replay and the surge scenario both hold the season still.
    await status.getByRole("radio", { name: "Replay" }).click();
    await expect(slider(page)).toBeDisabled();
    await page.getByRole("button", { name: "Pause replay" }).click();
    await expect(page.getByRole("button", { name: "Play replay" })).toBeVisible();
    await status.getByRole("radio", { name: "Live" }).click();
    await expect(slider(page)).toBeEnabled();

    await status.getByRole("button", { name: "Play surge" }).click();
    await expect(season(page).getByRole("button", { name: "Play season" })).toBeDisabled();
    await expect(slider(page)).toBeDisabled();
    await expect.poll(() => clock(page)).toContain("Mon,");
    await status.getByRole("button", { name: /Stop scenario/ }).click();
    await expect(season(page).getByRole("button", { name: "Pause season" })).toBeEnabled();
    expect(errors).toEqual([]);
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`draws in both site and chart themes at ${size.width}×${size.height}`, async ({ browser }) => {
      test.setTimeout(120_000);
      for (const [site, chart] of [
        ["dark", "dark"],
        ["light", "light"],
        ["dark", "light"],
        ["light", "dark"],
      ] as const) {
        const context = await browser.newContext({ viewport: size });
        const page = await context.newPage();
        const errors = collectErrors(page);
        await open(page, "hospital-capacity", site, chart);
        await season(page).scrollIntoViewIfNeeded();
        await expect(season(page).locator(".fc-canvas svg")).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${site} site, ${chart} charts`).toBeLessThanOrEqual(2);
        expect(errors, `${site} site, ${chart} charts`).toEqual([]);
        await context.close();
      }
    });
  }
});
// </hospital-capacity>

// <pharma-pipeline>
test.describe("pharma r&d pipeline runs on published success rates", () => {
  const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
  const total = (page: Page) => region(page, "Approvals by year").locator("header p").last().textContent();

  test("labels what is real and what is simulated, and names its sources", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "pharma-pipeline");
    for (const name of ["Approvals by year", "Deciding results", "Pipeline to 2036", "Expected spend by phase"]) await expect(region(page, name)).toContainText("Simulated");
    for (const name of ["How often each phase works", "Real phase 3 trials, size and length", "New medicines approved in the US"]) await expect(region(page, name).locator("header")).not.toContainText("Simulated");
    // ClinicalTrials.gov asks for its name and the date it processed the data.
    await expect(region(page, "Real phase 3 trials, size and length")).toContainText(/ClinicalTrials\.gov, processed \w+ \d+, \d{4}/);
    for (const name of ["ClinicalTrials.gov", "FDA approvals", "2005–2015 study", "2011–2020 study"]) await expect(page.locator("main").getByRole("link", { name, exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a called result, more sites and the other study each move the portfolio", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = collectErrors(page);
    await open(page, "pharma-pipeline");
    await region(page, "Portfolio status").getByRole("button", { name: "Pause" }).click();
    const before = await total(page);

    // Calling the heart trial a failure takes its approvals with it, and clearing the call brings them back.
    const curlew = region(page, "Curlew");
    await curlew.getByRole("radio", { name: "Failure" }).click();
    await expect.poll(() => total(page)).not.toBe(before);
    expect(parseFloat((await total(page))!)).toBeLessThan(parseFloat(before!));
    await region(page, "Deciding results").getByRole("button", { name: "Clear 1 call" }).click();
    await expect.poll(() => total(page)).toBe(before);

    // A click on a bar calls the result too: the longest bar on the right is the trial with the most to gain.
    const bars = region(page, "Deciding results").locator(".fc-canvas svg").first();
    await bars.scrollIntoViewIfNeeded();
    const zero = await bars.evaluate((svg) => {
      const boxes = [...svg.querySelectorAll("rect, path")].map((el) => el.getBoundingClientRect()).filter((b) => b.width > 12 && b.height > 8 && b.height < 30);
      const top = Math.min(...boxes.map((b) => b.top));
      const right = boxes.filter((b) => b.top < top + 4).reduce((a, b) => (b.left > a.left ? b : a));
      return { x: right.left + right.width / 2, y: right.top + right.height / 2 };
    });
    await page.mouse.click(zero.x, zero.y);
    await expect(curlew.getByRole("radio", { name: "Success" })).toBeChecked();
    await region(page, "Deciding results").getByRole("button", { name: "Clear 1 call" }).click();

    // More sites bring the result forward.
    const enrollment = region(page, "Enrollment, Curlew");
    await enrollment.getByRole("radio", { name: "40" }).click();
    await expect(enrollment).toContainText(/Won back\s*\d+ weeks?/);

    // The older study changes the odds of every candidate.
    await region(page, "How often each phase works").getByRole("radio", { name: "2005–2015" }).click();
    await expect.poll(() => total(page)).not.toBe(before);
    expect(errors).toEqual([]);
  });
});
// </pharma-pipeline>
