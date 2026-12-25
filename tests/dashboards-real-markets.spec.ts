import { expect, test, type Page } from "@playwright/test";
import { dashboardHref } from "@/lib/dashboards";
import { chartsDrawn, collectErrors, ticked, visit } from "./helpers";

/**
 * Four finance dashboards on real open data: Trading Desk, Hedge Fund Monitor, Retirement Odds and Crypto Trading. These
 * checks cover the real values on screen, the labels that say what is real and what is simulated, the sources note
 * and every control, clicked with a real mouse. Run against the dev server:
 * `PORT=4321 pnpm exec playwright test tests/dashboards-real-markets.spec.ts --project=chromium`.
 */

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

const live = (page: Page) => page.locator("main [data-live]");
const panel = (page: Page, title: string) => live(page).locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

test.describe("trading desk replays real market days", () => {
  test("opens on the Fed's 9 December 2026 decision with real closes", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "trading-desk");
    const status = live(page).getByRole("status", { name: "Desk status" }).or(live(page).locator('[aria-label="Desk status"]')).first();
    await expect(status).toContainText("Dec 9");
    await expect(status).toContainText("Fed decision due at 14:00");

    // The closes the Treasury, the Fed and the EIA published for 8 December 2026.
    const closes = panel(page, "Daily closes");
    await closes.scrollIntoViewIfNeeded();
    const dec8 = closes.getByRole("row").filter({ hasText: "Dec 8" });
    await expect(dec8).toContainText("4.83");
    await expect(dec8).toContainText("5.01");
    await expect(dec8).toContainText("1.0868");
    await expect(dec8).toContainText("101.36");

    const foot = live(page).locator("p", { hasText: "Real market data, December 2026" });
    await expect(foot).toContainText("simulated");
    await expect(foot.getByRole("link")).toHaveCount(4);
    await expect(live(page)).not.toContainText(/equity desk|Sector map|World indices/);
    expect(errors).toEqual([]);
  });

  test("every control answers a real click", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "trading-desk");
    const watch = panel(page, "Watchlist");

    // A yield is for watching: the chart follows it, the ticket stays on the last currency.
    await watch.getByRole("button", { name: /US 10Y/ }).click();
    await expect(live(page).locator('section[aria-label="Daily chart"] h3')).toContainText("US 10Y");
    await expect(panel(page, "Order ticket")).toContainText("EUR/USD");
    await watch.getByRole("button", { name: /Brent/ }).click();
    // Panels below the fold pause, and catch up as they scroll in.
    await panel(page, "Order book").scrollIntoViewIfNeeded();
    await expect(panel(page, "Order book")).toContainText("Brent");
    await expect(panel(page, "Order ticket")).toContainText("Brent");

    // Command bar: an instrument by its code, and an order for a yield, which the desk refuses.
    const command = live(page).getByRole("combobox", { name: "Command" });
    await command.click();
    await command.fill("GBPUSD");
    await command.press("Enter");
    await expect(live(page).locator('section[aria-label="Daily chart"] h3')).toContainText("GBP/USD");
    await command.click();
    await command.fill("BUY 5M UST10Y");
    await command.press("Enter");
    await expect(live(page).getByRole("status").filter({ hasText: "is for watching" })).toHaveCount(1);

    // The ticket fills against the simulated book.
    const ticket = panel(page, "Order ticket");
    await ticket.getByRole("button", { name: "5M", exact: true }).click();
    await ticket.getByRole("button", { name: /^Buy 5M GBP\/USD$/ }).click();
    await expect(ticket.getByRole("status")).toContainText("Bought 5,000,000 GBP/USD");

    // A market map tile opens its instrument. The live map redraws its tiles as prices move, so a tile found a moment
    // ago can be gone: find it, measure it and click it again until the click lands.
    const tile = live(page).locator("#td-map svg text", { hasText: /^WTI/ }).first();
    await expect(async () => {
      await tile.scrollIntoViewIfNeeded({ timeout: 2_000 });
      const box = await tile.boundingBox({ timeout: 2_000 });
      if (!box) throw new Error("No WTI tile on the market map");
      await page.mouse.click(box.x + box.width / 2, box.y + box.height + 8);
      await expect(live(page).locator('section[aria-label="Daily chart"] h3')).toContainText("WTI", { timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    // The command bar's functions jump to their panel.
    await command.click();
    await command.fill("CURVE");
    await command.press("Enter");
    await expect(live(page).getByRole("status").filter({ hasText: "Yield curve" })).toHaveCount(1);

    await live(page).getByRole("button", { name: "Pause the feed" }).click();
    await live(page).getByRole("button", { name: "Resume the feed" }).click();
    expect(errors).toEqual([]);
  });

  test("the decision replay lands the real hike at 14:00", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "trading-desk");
    // A click before the island has hydrated is lost, so click until the replay has started.
    await expect(async () => {
      const button = live(page).getByRole("button", { name: /Replay 14:00/ });
      if (await button.isVisible()) await button.click();
      await expect(live(page).getByRole("button", { name: /Stop scenario/ })).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });
    await expect(live(page)).toContainText("Fed raises rates to 4.00–4.25%", { timeout: 20_000 });
    await panel(page, "Alerts").scrollIntoViewIfNeeded();
    await expect(panel(page, "Alerts")).toContainText("Fed raises rates by a quarter point to 4.00–4.25%");
    await panel(page, "Fed decisions").scrollIntoViewIfNeeded();
    await expect(panel(page, "Fed decisions").getByRole("listitem").filter({ hasText: "Dec 9" })).toContainText("Raised 25 bp");
    expect(errors).toEqual([]);
  });
});

test.describe("hedge fund monitor on a real backdrop", () => {
  test("shows the replayed day's real markets and labels the rest as simulated", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "hedge-fund");
    await expect(live(page).locator('[aria-label="Fund status"]').first()).toContainText("Dec 2026");
    const backdrop = live(page).locator("div", { hasText: /^Real market today, replayed/ }).first();
    await expect(backdrop).toContainText("US 10-year");
    await expect(backdrop).toContainText("Euro in dollars");
    const foot = live(page).locator("p", { hasText: "Kestrel Multi-Strategy Fund is fictional" });
    await expect(foot).toContainText("Rates and dollar moves are real");
    await expect(foot.getByRole("link")).toHaveCount(3);
    await expect(live(page)).toContainText("Equities, simulated");

    await live(page).getByRole("radio", { name: "1Y" }).click();
    await expect(live(page)).toContainText("1Y, from");
    await live(page).getByRole("combobox", { name: "Stress test" }).selectOption("rates");
    await expect(live(page).locator('[aria-label="Fund status"]').first()).toContainText("Stress view");
    await live(page).getByRole("button", { name: /Pause/ }).first().click();
    expect(errors).toEqual([]);
  });
});

test.describe("retirement odds starts from real inputs", () => {
  test("shows Treasury yields, CPI, COLAs and survival, and labels the model", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "retirement-odds");
    const inputs = live(page).getByRole("complementary", { name: "Plan inputs" });
    await expect(inputs).toContainText("10-year Treasury");
    await expect(inputs).toContainText("5.02%");
    await expect(inputs).toContainText("2.86%");
    await expect(inputs).toContainText("COLA in 2027");
    await expect(inputs).toContainText("3.6%");
    await expect(inputs).toContainText("Of people aged 45, 7% of men and 13% of women live to 95");
    await expect(live(page)).toContainText("Model estimate");
    await expect(live(page).locator("p", { hasText: "Model estimate. Stock returns are assumed" }).getByRole("link")).toHaveCount(4);

    // The survival line follows the client's age.
    const age = inputs.getByRole("slider", { name: "Age today" });
    await age.click();
    await age.press("ArrowRight");
    const value = await age.inputValue();
    expect(value).not.toBe("45");
    await expect(inputs).toContainText(`Of people aged ${value},`);

    await live(page).getByRole("radio", { name: "Future dollars" }).click();
    await live(page).getByRole("button", { name: "Rerun markets" }).click();
    await live(page).getByRole("button", { name: "Auto rerun" }).click();
    await live(page).getByRole("button", { name: "Auto rerun" }).click();
    expect(errors).toEqual([]);
  });
});

test.describe("crypto trading replays a real day around a practice account", () => {
  const status = (page: Page) => live(page).locator('section[aria-label="Practice account status"]');
  const dollars = async (page: Page, tile: string) => Number((await live(page).locator("dl > div", { hasText: tile }).locator("dd").first().innerText()).replace(/[$,]/g, ""));

  test("labels the pretend account, and names its sources", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "crypto-trading");
    await expect(status(page)).toContainText(/Dec 22, \d\d:\d\d UTC, pretend money/);
    await expect(panel(page, "Buy or sell")).toContainText("Simulated");
    await expect(panel(page, "Bitcoin price")).toContainText("Wrapped bitcoin on Ethereum");
    const foot = live(page).locator("p", { hasText: "Prices and trades are real" });
    await expect(foot).toContainText("simulated");
    await expect(foot.getByRole("link")).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test("an order shows its costs first, then changes the account by exactly that", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, "crypto-trading");
    await status(page).getByRole("radio", { name: "Slow" }).click();
    const ticket = panel(page, "Buy or sell");
    const cash = await dollars(page, "Cash to spend");
    await ticket.getByRole("button", { name: "$1,000" }).click();
    await expect(ticket).toContainText(/Fee, 1%\s*\$10\.00/);
    await ticket.getByRole("button", { name: "Buy $1,000 of bitcoin" }).click();
    // It trades in the next block.
    await expect.poll(() => dollars(page, "Cash to spend")).toBeCloseTo(cash - 1000, 2);
    await expect(ticket.getByRole("list", { name: "Your orders" })).toContainText(/Bought 0\.02\d+ BTC/);

    // More than the cash there is gets refused, and a large sale asks once more.
    await ticket.getByRole("textbox", { name: "Amount in dollars" }).fill("50000");
    await ticket.getByRole("button", { name: /^Buy \$50,000/ }).click();
    await expect(ticket.getByRole("alert")).toHaveText("That is more than your cash to spend");
    await ticket.getByRole("radio", { name: "Sell" }).click();
    await ticket.getByRole("button", { name: "All", exact: true }).click();
    await ticket.getByRole("button", { name: /^Sell .* of bitcoin$/ }).click();
    await expect(ticket).toContainText(/This is \d+% of your account\./);
    await ticket.getByRole("button", { name: "Go back" }).click();

    // A click left of the price on the depth chart sets a waiting buy order there.
    await status(page).getByRole("radio", { name: "Pause" }).click();
    const depth = panel(page, "Room to trade");
    await depth.scrollIntoViewIfNeeded();
    const box = await depth.locator(".fc-canvas svg").first().boundingBox();
    if (!box) throw new Error("The depth chart isn't drawn");
    await page.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.6);
    await expect(ticket.getByRole("radio", { name: "At a price" })).toBeChecked();
    await expect(ticket.getByRole("radio", { name: "Buy" })).toBeChecked();
    expect(errors).toEqual([]);
  });

  test("play big move reaches the alert, and the live line keeps up with the price", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = collectErrors(page);
    await open(page, "crypto-trading");
    await expect(async () => {
      await status(page).getByRole("button", { name: "Play big move" }).click({ timeout: 2_000 });
      await expect(status(page).getByRole("button", { name: /Stop scenario/ })).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 20_000 });
    await expect(status(page)).toContainText("bitcoin reached $46,000", { timeout: 30_000 });
    await expect(panel(page, "Price alerts")).toContainText("Reached at 20:26");
    await status(page).getByRole("button", { name: /Stop scenario/ }).click();
    await status(page).getByRole("radio", { name: "Pause" }).click();
    const drawn = () =>
      page.evaluate(() => {
        const fc = (window as unknown as { FusionCharts: { items: Record<string, { chartType: () => string; getData: (n: number) => [string, number, number][] }> } }).FusionCharts;
        return Object.values(fc.items).find((chart) => chart.chartType() === "realtimeline")?.getData(1).at(-1)?.[1] ?? 0;
      });
    const shown = Number((await panel(page, "Bitcoin price").locator("header p span").first().innerText()).replace(/[$,]/g, ""));
    await expect.poll(async () => Math.abs((await drawn()) - shown)).toBeLessThan(1);
    expect(errors).toEqual([]);
  });
});

for (const slug of ["trading-desk", "hedge-fund", "retirement-odds", "crypto-trading"]) {
  test(`${slug} has no console errors in light themes on a phone`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, slug, "light", "light");
    await chartsDrawn(page);
    // The trading desk and the fund tick on their own; Retirement Odds reruns its markets only when asked.
    if (slug !== "retirement-odds") await ticked(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}
