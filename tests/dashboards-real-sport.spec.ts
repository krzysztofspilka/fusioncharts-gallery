import { expect, test, type Page } from "@playwright/test";
import { dashboardHref } from "@/lib/dashboards";
import { collectErrors, visit } from "./helpers";

/**
 * Match Day replays a real event, the 2026 World Cup final. These checks cover the real-data labels, the sources note, the official figures and every control,
 * clicked with a real mouse. Run against the dev server:
 * `PORT=4321 pnpm exec playwright test tests/dashboards-real-sport.spec.ts --project=chromium`.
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

test.describe("match day replays the 2026 World Cup final", () => {
  test("follows the real events to the official full-time figures", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "match-day");
    const live = page.locator("main [data-live]");
    const board = live.getByRole("region", { name: "Scoreboard" });
    await expect(board).toContainText("Spain");
    await expect(board).toContainText("Argentina");
    const note = live.locator("p", { hasText: "Player detail and shot positions are simulated" });
    for (const name of ["FIFA", "ESPN", "Sky Sports"]) await expect(note.getByRole("link", { name })).toBeVisible();
    await expect(live.getByText("Simulated match between fictional clubs")).toHaveCount(0);

    // Pause, speed, then the slider and the moment picker.
    await board.getByRole("button", { name: "Pause" }).click();
    await expect(board.getByRole("button", { name: "Play" })).toBeVisible();
    await board.getByRole("radio", { name: "2×" }).click();
    await expect(board.getByRole("radio", { name: "2×" })).toHaveAttribute("aria-checked", "true");
    await board.getByRole("slider", { name: "Match minute" }).fill("98");
    await expect(board).toContainText("90+3'");
    await expect(live.getByText("Red card: Enzo Fernández")).toBeVisible();
    // The pitch labels show from the small breakpoint up; on a phone the label is there but hidden.
    await expect(live.getByText("ARG, 10 men")).toBeAttached();

    await board.getByLabel("Jump to a moment").selectOption({ label: "Goal, 106'" });
    await expect(board.locator("p[aria-live]")).toHaveText(/1\s*–\s*0/);
    await expect(live.getByText("Goal 1–0: Ferran Torres")).toBeVisible();

    // At full time the team figures are the official ones.
    await board.getByLabel("Jump to a moment").selectOption({ label: "Full time" });
    await expect(board).toContainText("Full time, after extra time");
    const stats = live.getByRole("region", { name: /Top stats/ });
    const row = (label: string) => stats.locator("li", { has: page.getByText(label, { exact: true }) });
    await expect(row("Possession")).toContainText("65%");
    await expect(row("Possession")).toContainText("35%");
    await expect(row("Shots")).toContainText("20");
    await expect(row("On target")).toContainText("12");
    await expect(row("Corners")).toContainText("9");
    await expect(row("Passes completed")).toContainText("763");
    await expect(row("Passes completed")).toContainText("357");
    await expect(row("Pass accuracy")).toContainText("89.4%");
    await expect(row("Red cards")).toContainText("1");

    // Spotlight a player from the pitch, and switch the team shape.
    await live.getByRole("button", { name: /Torres.*Spain/ }).click();
    await expect(live.getByRole("region", { name: /Player spotlight/ })).toContainText("Ferran Torres");
    await expect(live.getByRole("region", { name: /Player spotlight/ })).toContainText("58' played");
    await live.getByRole("radio", { name: "Argentina" }).click();
    await expect(live.getByText("Argentina, simulated from the real line-ups")).toBeVisible();
    await board.getByRole("button", { name: "Replay" }).click();
    await expect(board.getByRole("button", { name: "Pause" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const [site, width, height] of [
    ["light", 1440, 900],
    ["dark", 390, 844],
  ] as const) {
    test(`renders without errors in the ${site} theme at ${width} px`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.setViewportSize({ width, height });
      await open(page, "match-day", site, site === "dark" ? "light" : "dark");
      await expect(page.locator("main [data-live]").getByText("Real line-ups, simulated ratings")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    });
  }
});
