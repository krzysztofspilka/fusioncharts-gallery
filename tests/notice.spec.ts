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
  for (const [path, status, text] of [[ROUTES.charts, "green", "Early version, ready for QA"], [ROUTES.home, "yellow", "This page is in progress"], [ROUTES.pricing, "red", "Not started yet"]]) {
    await visit(page, path);
    await expect(dot).toHaveAttribute("data-status", status);
    const shut = (await dot.boundingBox())!;
    expect([shut.width, shut.height], path).toEqual([50, 50]);
    await dot.hover();
    await expect(dot.getByText(text)).toHaveCSS("opacity", "1");
    await expect.poll(async () => (await dot.boundingBox())!.width).toBeGreaterThan(120);
    const open = (await dot.boundingBox())!;
    expect(open.height, path).toBe(50);
    expect(open.x, path).toBeGreaterThanOrEqual(0);
    await page.mouse.move(5, 300);
    await expect.poll(async () => (await dot.boundingBox())!.width).toBe(50);
  }
});

test("the dot leaves the pause button of the website's pages free", async ({ page }) => {
  await visit(page, ROUTES.pricing);
  const [dot, pause] = [await box(page, ".status-dot"), await page.locator(".web-pause").boundingBox()];
  if (pause) expect(pause.y + pause.height).toBeLessThanOrEqual(dot.y);
});
