import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { collectErrors, linkTo, visit } from "./helpers";

/** The website: its header, the glass shapes that follow the scroll, the parts that take a click, and its two ways out: no motion and no WebGL. */
// The test browser draws in software, which the page takes for a slow device: it may hand over to its still pictures.

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
/** A fingerprint of what the stage shows, as a small picture of it. */
const picture = (page: Page) => page.screenshot({ scale: "css", type: "jpeg", quality: 30 }).then((shot) => shot.toString("base64"));

for (const { path, name } of WEBSITE_PAGES) {
  test(`${name} draws its picture, fits a small phone and logs no errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, path);
    await expect(page.locator("h1")).toHaveCount(1);
    // Pricing and the free trial have no glass shape: their plans and their chart are the picture.
    if (path !== ROUTES.pricing && path !== ROUTES.trial) await expect(page.locator(".web[data-still], canvas[data-strips][data-drawn]").first()).toBeAttached();
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("the header marks the section a page belongs to", async ({ page }) => {
  test.skip(isPhone(page), "desktop menu");
  await visit(page, ROUTES.security);
  const menu = page.getByRole("navigation", { name: "Primary" });
  await expect(menu.locator("[data-here]")).toHaveText(["Enterprise"]);
  await menu.getByRole("button", { name: "Enterprise" }).click();
  await expect(menu.locator('[aria-current="page"] strong')).toHaveText(["Security"]);
});

test("on a phone the menu opens, keeps the focus and closes", async ({ page }) => {
  test.skip(!isPhone(page), "phone menu");
  await visit(page, ROUTES.home);
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await menu.getByRole("link", { name: "Pricing" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Every chart in every plan" })).toBeVisible();
});

test("the opening's shape stays in the opening, and never follows the scroll", async ({ page }) => {
  await visit(page, ROUTES.home);
  const shape = page.locator("canvas[data-strips]");
  await expect(shape).toBeAttached();
  const top = () => shape.evaluate((el) => Math.round(el.getBoundingClientRect().top));
  const start = await top();
  await page.evaluate(() => scrollTo({ top: 1500, behavior: "instant" }));
  expect(await top()).toBe(start - 1500);
});

test("each feature stands on a sheet of its own, and its link works", async ({ page }) => {
  await visit(page, ROUTES.home);
  const tones = await page.locator(".web-feature").evaluateAll((all) => all.map((el) => el.getAttribute("data-tone")));
  expect(new Set(tones).size).toBe(tones.length);
  await page.locator("#maps").locator(linkTo(ROUTES.allMaps)).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTES.allMaps}$`));
});

test("the trading chart says its news in words, and keeps its flags on a phone", async ({ page }) => {
  await visit(page, ROUTES.home);
  const card = page.locator(".web-live");
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('g[class*="markerGroup"] text').first()).toBeAttached({ timeout: 60_000 });
  const notes = card.locator(".web-notes b");
  if (isPhone(page)) await expect(notes).toHaveCount(0);
  else await expect(notes).toHaveText(["US tariffs", "Japan votes", "Japan buys yen", "Record day", "Rate rise"]);
});

test("every button lifts onto a block of color when it is pointed at", async ({ page }) => {
  test.skip(isPhone(page), "a mouse");
  await visit(page, ROUTES.pricing);
  for (const button of [page.locator(".bar-button-quiet"), page.locator(".bar-button:not(.bar-button-quiet)"), page.locator(".web-plan .web-button")]) {
    const one = button.filter({ visible: true }).first();
    await one.hover();
    await expect(one).not.toHaveCSS("translate", "none");
    await expect(one).toHaveCSS("box-shadow", /[45]px [45]px 0px/);
  }
});

test("a request on the AI page opens the AI Builder with its chart", async ({ page }) => {
  await visit(page, ROUTES.ai);
  await page.getByRole("link", { name: /Compare sales by region/ }).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTES.aiBuilder}$`), { timeout: 30_000 });
  await expect(page.getByRole("img", { name: "Sales by region" })).toBeVisible({ timeout: 30_000 });
});

test("the chart beside a model's reply is drawn from that reply", async ({ page }) => {
  await visit(page, ROUTES.ai);
  const part = page.locator("#products");
  await part.scrollIntoViewIfNeeded();
  await expect(part.locator(".fusioncharts-container svg")).toBeVisible({ timeout: 30_000 });
  const reply = JSON.parse(await part.locator("pre").innerText()) as { dataSource: { data: { label: string }[] } };
  for (const { label } of reply.dataSource.data) await expect(part.locator(".fusioncharts-container")).toContainText(label);
});

test("each setup tab shows its own code, and Copy copies it", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await visit(page, ROUTES.aiMcp);
  const setup = page.locator("#setup");
  await expect(setup.locator("pre:visible")).toHaveCount(1);
  await setup.getByText("Cursor", { exact: true }).click();
  await expect(setup.locator("pre:visible")).toHaveCount(1);
  const code = await setup.locator("pre:visible").innerText();
  expect(code).toContain("mcpServers");
  await setup.locator("button:visible").click();
  await expect(setup.locator("button:visible")).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
});

test("the chart on the Accessibility page works from the keyboard and says what a screen reader gets", async ({ page }) => {
  test.skip(isPhone(page), "a keyboard");
  await visit(page, ROUTES.accessibility);
  const part = page.locator("#try");
  await part.scrollIntoViewIfNeeded();
  await expect(part.locator('[role="img"]').first()).toBeVisible({ timeout: 30_000 });
  const heard = part.locator(".web-heard p");
  await part.locator("svg[tabindex]").first().focus();
  await expect(heard).toContainText("World records in the four jumps");
  const top = await page.evaluate(() => scrollY);
  await page.keyboard.press("Tab");
  await expect(heard).toContainText("Men for Event High jump is 2.45 m");
  await page.keyboard.press("ArrowRight");
  await expect(heard).toContainText("Men for Event Pole vault");
  await page.keyboard.press("ArrowDown");
  await expect(heard).toContainText("Women for Event Pole vault");
  await page.keyboard.press("Tab");
  await expect(heard).toContainText("Men");
  await page.keyboard.press("Space");
  await expect(part.locator('[role="img"]:visible')).toHaveCount(4);
  expect(await page.evaluate(() => scrollY)).toBe(top);
  // Tab leaves the chart for the next link on the page.
  await page.keyboard.press("Tab");
  await expect(page.locator("#features a").first()).toBeFocused();
});

test("the reseller search narrows the list, and never leaves it empty", async ({ page }) => {
  await visit(page, ROUTES.resellers);
  const list = page.locator("#resellers");
  const all = await list.getByRole("listitem").count();
  const search = list.getByRole("searchbox");
  await search.fill("sao paulo");
  await expect(list.getByRole("heading", { level: 4 })).toHaveText(["Brazil"]);
  await expect(list.getByRole("status")).toHaveText("3 resellers");
  await search.fill("atlantis");
  await expect(list.getByRole("status")).toContainText("these sell worldwide");
  await expect(list.getByRole("listitem").filter({ hasText: "ComponentSource" }).first()).toBeVisible();
  await search.fill("");
  await expect(list.getByRole("listitem")).toHaveCount(all);
});

test("the billing switch changes the prices and where the buttons lead", async ({ page }) => {
  await visit(page, ROUTES.pricing);
  const pro = page.locator(".web-plan").filter({ has: page.getByRole("heading", { name: "Pro", exact: true }) });
  await expect(pro.locator(".web-plan-price:visible")).toContainText("$1,899");
  const annual = await pro.getByRole("link").getAttribute("href");
  await page.getByText("Perpetual", { exact: true }).first().click();
  await expect(pro.locator(".web-plan-price:visible")).toContainText("$4,799");
  expect(await pro.getByRole("link").getAttribute("href")).not.toBe(annual);
});

test("the pause button stops the motion, and starts it again", async ({ page }) => {
  await visit(page, ROUTES.home);
  const pause = page.getByRole("button", { name: "Pause motion" });
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await picture(page)) === (await picture(page))).toBe(true);
  await pause.click();
  await expect(page.locator(".web")).toHaveAttribute("data-motion", "on");
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("nothing moves by itself", async ({ page }) => {
    await visit(page, ROUTES.home);
    await expect(page.locator(".web")).toHaveAttribute("data-motion", "off");
    // The still picture fades out once.
    await page.waitForTimeout(1200);
    expect(await picture(page)).toBe(await picture(page));
  });
});

test("without WebGL the opening keeps its still picture", async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith("webgl") ? null : (real as (...args: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  await visit(page, ROUTES.home);
  const still = page.locator(".web-hero img.web-still");
  await expect(still).toHaveCSS("opacity", "1");
  await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test("a device too slow for the shapes gets the still pictures", async ({ page }) => {
  test.slow();
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => window.setTimeout(() => frame(run), 90);
  });
  await visit(page, ROUTES.home);
  await expect(page.locator(".web")).toHaveAttribute("data-still", "", { timeout: 60_000 });
  await expect(page.locator(".web-hero img.web-still")).toHaveCSS("opacity", "1");
});
