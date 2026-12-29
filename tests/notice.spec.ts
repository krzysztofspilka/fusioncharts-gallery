import { expect, test, type Page } from "@playwright/test";
import { NOTICE } from "@/components/site/notice";
import { ROUTES } from "@/lib/routes";
import { collectErrors, visit, withBase } from "./helpers";

/** For the team, on every page: the black line at the top, gone for good once it is closed, and the dot with the page's status. */
test.use({ storageState: { cookies: [], origins: [] } });

const notice = (page: Page) => page.locator(".bar-notice");
const close = (page: Page) => notice(page).getByRole("button", { name: "Close this notice" });
const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;

for (const [name, path] of Object.entries({ Home: ROUTES.home, docs: ROUTES.docs, demos: ROUTES.charts, showcase: ROUTES.showcase, trial: ROUTES.trial })) {
  test(`the notice stands over the bar on the ${name} page and covers nothing`, async ({ page }) => {
    const errors = collectErrors(page);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await visit(page, path);
      await expect(notice(page).getByText(NOTICE.text)).toBeVisible();
      const [line, row, bar, title] = [await box(page, ".bar-notice"), await box(page, ".bar-row"), await box(page, ".bar"), await box(page, "h1")];
      expect(line.y).toBe(0);
      expect(line.width).toBe(width);
      // The words fit in the line, and the button lies beside them.
      const words = await box(page, ".bar-notice p");
      expect(words.y).toBeGreaterThanOrEqual(0);
      expect(words.height).toBeLessThanOrEqual(line.height);
      expect((await box(page, ".bar-notice button")).x).toBeGreaterThanOrEqual(words.x + words.width);
      expect(row.y).toBeGreaterThanOrEqual(line.y + line.height - 1);
      expect(title.y).toBeGreaterThanOrEqual(bar.y + bar.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}

test("a closed notice gives its room back, and stays closed on other pages and visits", async ({ page, context }) => {
  await visit(page, ROUTES.home);
  await close(page).click();
  await expect(notice(page)).toBeHidden();
  expect((await box(page, ".bar-row")).y).toBe(0);
  await visit(page, ROUTES.docs);
  await expect(notice(page)).toBeHidden();
  const later = await context.newPage();
  await visit(later, ROUTES.pricing);
  await expect(notice(later)).toBeHidden();
});

test("a new version of the notice shows it again", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fc-notice", "0.0"));
  await page.goto(withBase(ROUTES.home));
  await expect(notice(page)).toBeVisible();
});

test("the notice closes from the keyboard, and the focus goes on to the bar", async ({ page }) => {
  await visit(page, ROUTES.home);
  await close(page).focus();
  await page.keyboard.press("Enter");
  await expect(notice(page)).toBeHidden();
  await expect(page.locator(".bar-row .bar-logo")).toBeFocused();
});

test("the dot in the corner opens into the page's status and closes again", async ({ page }) => {
  const dot = page.locator(".status-dot");
  for (const path of [ROUTES.charts, ROUTES.home, ROUTES.pricing]) {
    await visit(page, path);
    // Which stage it is changes with the board, so any of the five will do.
    await expect(dot).toHaveAttribute("data-status", /^(ideas|backlog|progress|qa|done)$/);
    const text = (await dot.textContent())!.trim();
    expect(text.length).toBeGreaterThan(5);
    const shut = (await dot.boundingBox())!;
    expect([shut.width, shut.height], path).toEqual([25, 25]);
    await dot.hover();
    await expect(dot.getByText(text)).toHaveCSS("opacity", "1");
    await expect.poll(async () => (await dot.boundingBox())!.width).toBeGreaterThan(80);
    const open = (await dot.boundingBox())!;
    expect(open.height, path).toBe(25);
    expect(open.x, path).toBeGreaterThanOrEqual(0);
    await page.mouse.move(5, 300);
    await expect.poll(async () => (await dot.boundingBox())!.width).toBe(25);
  }
});

test("a round button beside the dot opens the board, whose tasks filter by category and search", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.charts);
  const [link, dot] = [await box(page, ".roadmap-link"), await box(page, ".status-dot")];
  expect([link.width, link.height, link.y]).toEqual([25, 25, dot.y]);
  expect(link.x + link.width).toBeLessThan(dot.x);
  await page.getByRole("link", { name: "Roadmap" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Roadmap" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator(".status-dot")).toHaveCount(0);

  // The board is edited by hand, so the test reads what it holds.
  const tasks = page.locator(".board section > ul > li").filter({ visible: true });
  const held = await page.locator(".board section > ul > li > b").allTextContents();
  await expect(tasks).toHaveCount(held.length);
  await expect(page.locator(".board h2")).toHaveCount(5);

  for (const name of new Set(held)) {
    await page.getByRole("button", { name, exact: true }).click();
    const count = held.filter((other) => other === name).length;
    await expect(tasks).toHaveCount(count);
    await expect(page.locator("[data-board-total]")).toHaveText(count === 1 ? "1 task" : `${count} tasks`);
  }
  await page.getByRole("button", { name: "All", exact: true }).click();
  const title = (await tasks.last().locator("h3").innerText()).trim();
  await page.getByRole("searchbox", { name: "Search tasks" }).fill(title.toUpperCase());
  await expect(tasks.filter({ hasText: title })).not.toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search tasks" }).fill("no task says this");
  await expect(tasks).toHaveCount(0);
  await expect(page.locator("[data-board-total]")).toHaveText("0 tasks");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("a tile of the board opens its details, which have an address of their own", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.roadmap);
  const sheet = page.locator(".board-sheet");
  const column = page.locator(".board-column:has(li)").first();
  const tile = column.locator("section > ul > li").first();
  const title = (await tile.locator("h3").innerText()).trim();
  const stage = (await column.locator("h2").innerText()).trim();
  // The whole tile takes the click, down to its corner.
  const { width, height } = (await tile.boundingBox())!;
  await tile.click({ position: { x: width - 8, y: height - 8 } });
  await expect(sheet.getByRole("heading", { name: title })).toBeVisible();
  await expect(sheet.getByText(stage, { exact: true })).toBeVisible();
  await expect(sheet.getByText((await tile.locator("> b").textContent())!.trim(), { exact: true })).toHaveCount(1);
  const address = page.url();
  expect(address).toMatch(/#[a-z0-9-]+$/);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page).not.toHaveURL(/#/);
  await expect(tile.getByRole("button")).toBeFocused();

  // A tile that stands for a page leads there from its details.
  const leads = page.locator(".board li[data-page]").first();
  const target = (await leads.getAttribute("data-page"))!;
  await leads.getByRole("button").press("Enter");
  await expect(sheet.getByRole("link", { name: "Open the page" })).toHaveAttribute("href", target);
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();

  // The address opens the same task, here on a page that loads anew.
  await page.goto("about:blank");
  await page.goto(address);
  await expect(sheet.getByRole("heading", { name: title })).toBeVisible();
  await page.mouse.click(4, 300);
  await expect(sheet).toBeHidden();
  expect(errors).toEqual([]);
});

test("the board counts the days to the project's date", async ({ page }) => {
  await visit(page, ROUTES.roadmap);
  const date = page.locator(".board-project time");
  const words = page.locator(".board-project time + small");
  const target = Date.parse(`${await date.getAttribute("datetime")}T12:00:00`);
  for (const [before, text] of [[29, "29 days to go"], [1, "1 day to go"], [0, "Today"], [-3, ""]] as const) {
    await page.clock.setFixedTime(target - before * 24 * 60 * 60 * 1000);
    await page.reload();
    await expect(words).toHaveText(text);
  }
});
