import { expect, test, type Locator, type Page } from "@playwright/test";
import { dashboardHref } from "@/lib/dashboards";
import { RESULTS } from "@/components/dashboards/ElectionNight.data";
import { CAMPAIGNS } from "@/components/dashboards/RankRace.real";
import { collectErrors, visit } from "./helpers";

/**
 * Election Night replays the certified 2024 presidential result, and Rank Race replays the 2024 campaigns' FEC
 * receipts. These checks cover the data, the real-data labels, the sources note and every control, with real clicks.
 * Run against the dev server: `PORT=4321 pnpm exec playwright test tests/dashboards-real-elections.spec.ts
 * --project=chromium`.
 */

async function open(page: Page, slug: string, site: "dark" | "light" = "dark") {
  await page.addInitScript((s) => {
    localStorage.setItem("fc-theme", s);
    localStorage.setItem("fc-chart-theme", s);
  }, site);
  await visit(page, dashboardHref(slug));
  await expect.poll(() => page.locator("main .fc-canvas svg").count(), { timeout: 30_000 }).toBeGreaterThan(0);
}

/** Clicks a range input at a fraction of its width, as a person would. */
async function clickSlider(slider: Locator, fraction: number) {
  const box = (await slider.boundingBox())!;
  await slider.page().mouse.click(box.x + 8 + (box.width - 16) * fraction, box.y + box.height / 2);
}

test.describe("election night data", () => {
  test("adds up to the certified 2024 result", () => {
    const ev = [0, 0];
    const votes = [0, 0];
    for (const [id, n, , harris, trump] of RESULTS) {
      ev[harris > trump ? 0 : 1] += n;
      // District rows are part of their state's vote, so only the states add to the popular vote.
      if (id.length === 2) {
        votes[0] += harris;
        votes[1] += trump;
      }
    }
    expect(RESULTS).toHaveLength(53);
    expect(ev).toEqual([226, 312]);
    expect(votes).toEqual([75_019_230, 77_303_568]);
  });
});

// <election-night>
test.describe("election night replays 5 November 2024", () => {
  const status = (page: Page) => page.getByRole("region", { name: "Election status" });
  const race = (page: Page) => page.getByRole("region", { name: "Race to 270" });
  const map = (page: Page) => page.getByRole("region", { name: /^Electoral map/ });

  test("labels the replay as real, names its sources and drops the fictional parties", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "election-night");
    await expect(map(page)).toContainText("Real data replay, 5 November 2024");
    await expect(page.getByText(/Certified results from the FEC and the Clerk of the House/)).toBeVisible();
    await expect(page.getByText(/Poll closing times from PBS NewsHour and CBS News/)).toBeVisible();
    await expect(race(page)).toContainText("Kamala Harris");
    await expect(race(page)).toContainText("Donald Trump");
    await expect(page.locator("main [data-live]").getByText(/Harbor|Summit|simulated|fictional/i)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("pauses, changes speed, scrubs the night and skips to the certified result", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "election-night");

    await status(page).getByRole("button", { name: "Pause" }).click();
    await expect(status(page).getByRole("button", { name: "Play" })).toHaveAttribute("aria-pressed", "true");
    await status(page).getByRole("radio", { name: "4×" }).click();
    await expect(status(page).getByRole("radio", { name: "4×" })).toHaveAttribute("aria-checked", "true");

    // About 9:30 PM: every 9:00 PM state is in, which takes Trump past 270.
    await clickSlider(race(page).getByRole("slider", { name: "Election night timeline" }), 0.42);
    await expect(status(page)).toContainText("Trump passes 270");
    await expect(status(page)).toContainText("With the 9:00 PM ET poll closings");

    await status(page).getByRole("button", { name: "Final result" }).click();
    await expect(status(page)).toContainText("Trump wins 312 to 226");
    await expect(status(page)).toContainText("Certified result, all 538 electoral votes");
    await expect(race(page).getByRole("img", { name: "Race to 270: Harris 226, Trump 312, 0 with no result yet" })).toBeVisible();
    const popular = page.getByRole("region", { name: /^Popular vote/ });
    await expect(popular).toContainText("49.3%");
    await expect(popular).toContainText("50.7%");
    await expect(popular).toContainText("Gap 2.28M");
    const closest = page.getByRole("region", { name: /^Closest results/ });
    await expect(closest.getByRole("listitem").first()).toContainText("Wisconsin");
    await expect(closest.getByRole("listitem").first()).toContainText("Trump +0.9");
    await expect(page.getByRole("region", { name: /^Latest results/ }).getByRole("listitem").first()).toContainText("Alaska");

    await status(page).getByRole("button", { name: "Replay" }).click();
    await expect(status(page).getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(status(page)).not.toContainText("Trump wins 312 to 226");
    expect(errors).toEqual([]);
  });

  test("flips a state on the map and resets to the result", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "election-night", "light");
    await status(page).getByRole("button", { name: "Final result" }).click();
    await expect(status(page)).toContainText("Trump wins 312 to 226");
    // Bring the whole map on screen and let it redraw with every result before clicking it.
    await page.getByRole("img", { name: /^Map of the United States/ }).evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(800);
    const point = await page.evaluate(() => {
      type Shape = SVGPathElement & { __entity?: { config?: { origId?: string } } };
      const box = document.querySelector('main [role="img"][aria-label^="Map of the United States"]');
      const paths = [...(box?.querySelectorAll<Shape>("svg path") ?? [])].filter((p) => p.__entity?.config?.origId === "TX");
      for (const p of paths) {
        const r = p.getBoundingClientRect();
        for (let i = 0; i < 81; i++) {
          const [x, y] = [r.left + (r.width * ((i % 9) + 0.5)) / 9, r.top + (r.height * (Math.floor(i / 9) + 0.5)) / 9];
          if (document.elementFromPoint(x, y) === p) return { x, y };
        }
      }
      return null;
    });
    expect(point, "Texas on the map").not.toBeNull();
    await page.mouse.click(point!.x, point!.y);
    await expect(map(page)).toContainText("What-if, 1 state changed");
    await expect(race(page).getByRole("img", { name: "Race to 270: Harris 266, Trump 272, 0 with no result yet" })).toBeVisible();
    await expect(status(page)).toContainText("Trump wins your scenario");
    await map(page).getByRole("button", { name: "Reset to results" }).click();
    await expect(map(page)).toContainText("Real data replay, 5 November 2024");
    await expect(status(page)).toContainText("Trump wins 312 to 226");
    expect(errors).toEqual([]);
  });
});
// </election-night>

test.describe("rank race data", () => {
  test("ends on the FEC's net receipts for the two largest campaigns", () => {
    const end = Object.fromEntries(CAMPAIGNS.map((c) => [c.name, c.thousands.at(-1)]));
    expect(end.Harris).toBe(1_139_423);
    expect(end.Trump).toBe(463_310);
    for (const c of CAMPAIGNS) expect(c.thousands).toHaveLength(25);
  });
});

// <rank-race>
test.describe("rank race replays the 2024 campaign money race", () => {
  const summary = (page: Page) => page.getByRole("region", { name: "Race summary" });
  const race = (page: Page) => page.getByRole("region", { name: /^Bar chart race/ });
  const moments = (page: Page) => page.getByRole("region", { name: /^Key moments/ });

  test("labels the data as real FEC filings and names the source", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "rank-race");
    await expect(race(page)).toContainText("Net receipts, real FEC data");
    await expect(page.getByText(/Net receipts of the 14 campaigns that took in over \$3 million, 99.4% of the total, from their FEC filings/)).toBeVisible();
    await expect(page.locator("main [data-live]").getByText(/phone|fictional|simulated/i)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("pauses, switches the measure, scrubs and jumps through the key moments", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "rank-race", "light");
    const slider = race(page).getByRole("slider", { name: "Month" });

    await race(page).getByRole("button", { name: "Pause" }).click();
    await expect(race(page).getByRole("button", { name: "Play" })).toHaveAttribute("aria-pressed", "true");
    await race(page).getByRole("radio", { name: "2×" }).click();
    await expect(race(page).getByRole("radio", { name: "2×" })).toHaveAttribute("aria-checked", "true");

    // Mid 2023: Trump leads, the lead change is still hidden.
    await clickSlider(slider, 0.3);
    await expect(summary(page)).toContainText("Trump");
    await expect(moments(page)).toContainText("Lead changes hands");

    await race(page).getByRole("radio", { name: "Share" }).click();
    await expect(race(page)).toContainText("Share of receipts, real FEC data");
    await race(page).getByRole("radio", { name: "Raised" }).click();
    await expect(race(page)).toContainText("Net receipts, real FEC data");

    await moments(page).getByRole("button", { name: /Biden withdraws, Harris takes over/ }).click();
    await expect(slider).toHaveAttribute("aria-valuetext", "Jul 2024");
    // The same committee leads under its new name from that day.
    await expect(summary(page)).toContainText("Harris");
    await expect(moments(page)).toContainText("Biden takes the lead");

    await slider.focus();
    await page.keyboard.press("End");
    await expect(slider).toHaveAttribute("aria-valuetext", "Dec 2024");
    await expect(summary(page)).toContainText("Harris");
    await expect(summary(page)).toContainText("$1.86B");
    await expect(summary(page)).toContainText("61.2% of receipts");

    await race(page).getByRole("button", { name: "Replay" }).click();
    await expect(race(page).getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(slider).not.toHaveAttribute("aria-valuetext", "Dec 2024");
    expect(errors).toEqual([]);
  });
});
// </rank-race>
