import { expect, test, type Locator, type Page } from "@playwright/test";
import { COLUMN_BAR } from "@/lib/real-data/column-bar";
import { ROUTES } from "@/lib/routes";
import { HOME } from "@/lib/website/home";
import { INDUSTRIES } from "@/lib/website/industries";
import { LINKS } from "@/lib/website/links";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { LEADING_BRANDS, RATINGS } from "@/lib/website/proof";
import { ABILITIES } from "@/lib/website/workbench";
import { collectErrors, linkTo, visit } from "./helpers";

/** The website: its header, the glass shapes that follow the scroll, the parts that take a click, and its two ways out: no motion and no WebGL. */
// The test browser draws in software, which the page takes for a slow device: it may hand over to its still pictures.

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
/** A fingerprint of what the stage shows, as a small picture of it. */
const picture = (page: Page) => page.screenshot({ scale: "css", type: "jpeg", quality: 30 }).then((shot) => shot.toString("base64"));

/** Clicks one of a row's buttons until it counts as pressed. A part loads as it comes into view, so the first click may come too early. */
const press = (button: Locator) =>
  expect(async () => {
    await button.click({ timeout: 2000 });
    await expect(button).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass({ timeout: 30_000 });

for (const { path, name } of WEBSITE_PAGES) {
  test(`${name} draws its picture, fits a small phone and logs no errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, path);
    await expect(page.locator("h1")).toHaveCount(1);
    // Pricing and the free trial have no glass shape: their plans and their wall of charts are the picture.
    if (!new Set<string>([ROUTES.pricing, ROUTES.trial, ROUTES.download]).has(path)) await expect(page.locator(".web[data-still], canvas[data-strips][data-drawn]").first()).toBeAttached();
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("the header names the open section for screen readers, in the same color as the rest", async ({ page }) => {
  test.skip(isPhone(page), "desktop menu");
  await visit(page, ROUTES.docsApi);
  const menu = page.getByRole("navigation", { name: "Primary" });
  const docs = menu.getByRole("link", { name: "Documentation", exact: true });
  await expect(docs).toHaveAttribute("aria-current", "true");
  const colorOf = (item: typeof docs) => item.evaluate((el) => getComputedStyle(el).color);
  expect(await colorOf(docs)).toBe(await colorOf(menu.getByRole("link", { name: "Pricing", exact: true })));
  await visit(page, ROUTES.stock);
  const demos = menu.getByRole("button", { name: "Demos", exact: true });
  await page.mouse.move(0, 400);
  expect(await colorOf(demos)).toBe(await colorOf(menu.getByRole("link", { name: "Pricing", exact: true })));
  await demos.click();
  await expect(menu.locator('.bar-panel [aria-current="page"] strong')).toHaveText(["Stock"]);
});

test("every entry of the Enterprise page's map leads to its section, and each section to its own page", async ({ page }) => {
  await visit(page, ROUTES.enterprise);
  const map = page.locator(".web-map a");
  const targets = await map.evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  expect(targets.length).toBeGreaterThanOrEqual(6);
  for (const href of targets) {
    expect(href).toMatch(/^#/);
    await expect(page.locator(href).getByRole("link").first()).toBeAttached();
  }
  await map.filter({ hasText: "Licensing" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Terms you can read today" })).toBeInViewport();
  await page.locator("#security").getByRole("link", { name: "Read about security" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTES.security}$`));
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

test("each industry shows a dashboard of its own, with a button that opens it", async ({ page }) => {
  test.slow();
  await visit(page, ROUTES.home);
  const part = page.locator("#industries");
  await part.scrollIntoViewIfNeeded();
  const list = part.getByRole("group", { name: "Industry" }).getByRole("button");
  const targets = new Set<string>();
  for (const industry of INDUSTRIES) {
    await press(list.filter({ hasText: industry.name }));
    const layer = part.locator(".web-live-layer[data-on]");
    await expect(layer).toHaveAttribute("data-dashboard", industry.dashboard, { timeout: 60_000 });
    await expect(layer.locator("svg").first()).toBeVisible();
    const see = part.getByRole("link", { name: industry.see });
    await expect(see).toBeVisible();
    targets.add((await see.getAttribute("href"))!);
  }
  expect(targets.size).toBe(INDUSTRIES.length);
});

test("each developer feature shows its chart, lights its own lines of code and answers a choice", async ({ page }) => {
  test.slow();
  const errors = collectErrors(page);
  await visit(page, ROUTES.home);
  const part = page.locator("#developers");
  await part.scrollIntoViewIfNeeded();
  const tabs = part.getByRole("group", { name: "What the library does" }).getByRole("button");
  await expect(tabs).toHaveText(ABILITIES.map(({ name }) => name));
  const code = part.locator(".web-lines");
  const chart = part.locator(".web-workbench-chart[data-on]");
  const seen = new Set<string>();
  const width = async () => (await chart.locator("svg").first().boundingBox())!.width;
  for (const [i, { key, heading, choices, about }] of ABILITIES.entries()) {
    await press(tabs.nth(i));
    await expect(part.getByRole("heading", { level: 3 })).toHaveText(heading);
    await expect(chart.locator("svg").first()).toBeVisible({ timeout: 60_000 });
    const before = await code.innerText();
    // Some features share a sample, and each lights the lines it is about.
    seen.add((await code.locator("[data-lit]").allInnerTexts()).join(""));
    if (choices.length < 2) continue;
    const wide = await width();
    await part.getByRole("group", { name: about }).getByRole("button").filter({ hasText: choices.at(-1)! }).click();
    // The same code fits every screen, so there the chart changes alone.
    if (key === "size") await expect.poll(width).not.toBe(wide);
    else await expect(code).not.toHaveText(before, { useInnerText: true });
  }
  expect(seen.size).toBe(ABILITIES.length);
  expect(errors).toEqual([]);
});

test("the chart of the accessible feature is read out and moved through with the keyboard", async ({ page }) => {
  test.skip(isPhone(page), "a keyboard");
  await visit(page, ROUTES.home);
  const part = page.locator("#developers");
  await part.scrollIntoViewIfNeeded();
  await press(part.getByRole("button", { name: ABILITIES.find(({ key }) => key === "accessibility")!.name }));
  const chart = part.locator(".web-workbench-chart[data-on] svg[tabindex]").first();
  await chart.focus({ timeout: 60_000 });
  const top = await page.evaluate(() => scrollY);
  const label = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  await page.keyboard.press("Tab");
  await expect.poll(label).not.toBe("");
  const first = await label();
  await page.keyboard.press("ArrowRight");
  await expect.poll(label).not.toBe(first);
  expect(await page.evaluate(() => scrollY)).toBe(top);
});

test("a question to FusionDev AI is typed, answered with a chart, and handed over as code", async ({ page }) => {
  test.slow();
  await visit(page, ROUTES.home);
  const part = page.locator("#ai");
  await part.scrollIntoViewIfNeeded();
  const ask = HOME.parts.flatMap((one) => (one.kind === "assistant" ? one.asks : []))[2].ask;
  const button = part.getByRole("group", { name: "Questions to try" }).getByRole("button", { name: ask });
  // The button gives way to the question it asked, so it is gone once the click counts.
  await expect(async () => {
    await button.click({ timeout: 2000 });
    await expect(button).toHaveCount(0, { timeout: 500 });
  }).toPass();
  await expect(part.locator(".web-chat-ask .sr-only")).toHaveText(ask);
  await expect(part.locator(".web-chat-ask")).toBeFocused();
  await expect(part.locator(".web-chat-chart svg").first()).toBeVisible({ timeout: 60_000 });
  await part.getByRole("button", { name: "Angular" }).click();
  await expect(part.locator(".web-chat-code pre")).toContainText("@angular/core");
  await part.getByRole("button", { name: "Chart", exact: true }).click();
  await expect(part.locator(".web-chat-chart svg").first()).toBeVisible();
  await expect(part.getByRole("link", { name: /Open FusionDev AI/ })).toHaveAttribute("href", LINKS.fusionDev);
});

test("each tab of the live charts takes a color of its own while it is on, and the project plan scrolls through its weeks", async ({ page }) => {
  await visit(page, ROUTES.home);
  const tabs = page.getByRole("group", { name: "Chart to show" }).getByRole("button");
  const clear = "rgba(0, 0, 0, 0)";
  const colors = new Set<string>();
  // The project plan comes last, and stays.
  for (const tab of await tabs.all()) {
    await press(tab);
    await page.mouse.move(2, 2);
    await expect.poll(async () => (await tabs.evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundColor))).filter((color) => color === clear).length).toBe(3);
    colors.add(await tab.evaluate((el) => getComputedStyle(el).backgroundColor));
  }
  expect(colors.size).toBe(4);
  const plan = page.locator(".web-live-layer[data-on]");
  for (const words of ["Second fuel test", "Around the Moon", "Repair and flight", "Jan 17", "Feb 19"]) await expect(plan.locator("svg text", { hasText: words }).first()).toBeVisible({ timeout: 30_000 });
  // A step stands further in than the phase over it.
  const indent = async (words: string) => (await plan.locator("svg text", { hasText: words }).first().evaluate((el) => el.textContent!.search(/\S/)));
  expect(await indent("Helium repair")).toBeGreaterThan(await indent("Repair and flight"));
  // Dragging the bar under the weeks brings the last one into view.
  if (isPhone(page)) return;
  const last = plan.locator("svg text").filter({ hasText: /^\s*13\s*$/ });
  const before = (await last.boundingBox())!.x;
  const thumb = (await plan.locator('svg rect[fill="#b08cff"]').last().boundingBox())!;
  await page.mouse.move(thumb.x + 30, thumb.y + thumb.height / 2);
  await page.mouse.down();
  await page.mouse.move(thumb.x + 230, thumb.y + thumb.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await last.boundingBox())!.x).toBeLessThan(before - 60);
});

test("the ratings under the live charts are centered where the page has one column", async ({ page }) => {
  for (const width of [390, 1030]) {
    await page.setViewportSize({ width, height: 900 });
    await visit(page, ROUTES.home);
    const facts = await page.locator(".web-hero-home .web-proof li").evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map(({ left, right, top }) => ({ left, right, top })));
    expect(new Set(facts.map(({ top }) => Math.round(top))).size, "one row").toBe(1);
    expect(Math.abs(facts[0].left - (width - facts[2].right))).toBeLessThanOrEqual(2);
  }
});

test("the enterprise answers each lead to a page of their own", async ({ page }) => {
  await visit(page, ROUTES.home);
  const tiles = page.locator("#enterprise li h3 a");
  const targets = await tiles.evaluateAll((all) => all.map((el) => el.getAttribute("href")));
  expect(new Set(targets).size).toBe(5);
  await tiles.filter({ hasText: "Your data stays with you" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTES.security}$`));
});

test("the data stories stand side by side on a desktop, and below each other on a phone", async ({ page }) => {
  await visit(page, ROUTES.home);
  const cards = page.locator("#stories li");
  await expect(cards).toHaveCount(3);
  await expect(cards.first().getByRole("heading")).toHaveCSS("font-weight", "700");
  const tops = await cards.evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(isPhone(page) ? 3 : 1);
});

test("the Pricing page shows who trusts the product: companies, ratings and customers with their stories", async ({ page }) => {
  await visit(page, ROUTES.pricing);
  await expect(page.getByRole("region", { name: "Customers", exact: true }).getByRole("img")).toHaveCount(LEADING_BRANDS.length);
  const says = page.locator("#customers");
  for (const { value, name, detail, href } of RATINGS) {
    const rating = says.getByRole("link", { name: new RegExp(`^${value}.*${name} ${detail}`) });
    await expect(rating).toHaveAttribute("href", href);
    await expect(rating).toHaveAttribute("rel", /noopener/);
  }
  const quotes = says.locator(".web-quotes li");
  await expect(quotes).toHaveCount(3);
  // Three in a row where there is room, and none of them wider than the page.
  const tops = await quotes.evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(isPhone(page) ? 3 : 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const words = await quotes.first().locator("blockquote").innerText();
  await quotes.first().getByRole("link", { name: "Read the story" }).click();
  await expect(page.locator("main")).toContainText(words);
});

test("the footer names the current year, however old the build is", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2031-06-15"));
  await visit(page, ROUTES.pricing);
  await expect(page.locator("footer")).toContainText("© 2031 FusionCharts – An Idera, Inc. Company. All Rights Reserved.");
});

test("the trading chart plays one week after another, and says its news in words", async ({ page }) => {
  test.setTimeout(150_000);
  await visit(page, ROUTES.home);
  const card = page.locator(".web-live");
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('g[class*="markerGroup"] text').first()).toBeAttached({ timeout: 60_000 });
  // The end of the weeks on screen, which the card names under the chart.
  const week = async () => Date.parse((await card.locator("[data-replay-end]").textContent())!);
  const first = await week();
  // A machine without a graphics card draws a week in several seconds.
  await expect.poll(week, { timeout: 45_000 }).toBeGreaterThan(first);
  const notes = card.locator(".chart-notes b");
  if (isPhone(page)) await expect(notes).toHaveCount(0);
  else {
    await expect(notes.first()).toBeVisible();
    // The latest news joins once its week has come. A click on the chart's name keeps the card from turning until then.
    await card.getByRole("button", { name: "Trading" }).click();
    await expect(notes.filter({ hasText: "Rate rise" })).toBeVisible({ timeout: 90_000 });
  }
});

test("every button lifts onto a block of color when it is pointed at", async ({ page }) => {
  test.skip(isPhone(page), "a mouse");
  // Contact us joins the bar on a window this wide.
  await page.setViewportSize({ width: 1440, height: 800 });
  await visit(page, ROUTES.pricing);
  for (const button of [page.locator(".bar-button-quiet"), page.locator(".bar-button:not(.bar-button-quiet)"), page.locator(".web-plan .web-button")]) {
    const one = button.filter({ visible: true }).first();
    await one.hover();
    await expect(one).not.toHaveCSS("translate", "none");
    await expect(one).toHaveCSS("box-shadow", /[45]px [45]px 0px/);
  }
});

test("each setup tab shows its own code, and Copy copies it", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await visit(page, ROUTES.accessibility);
  const setup = page.locator("#setup");
  await expect(setup.locator("pre:visible")).toHaveCount(1);
  await setup.getByText("npm", { exact: true }).click();
  await expect(setup.locator("pre:visible")).toHaveCount(1);
  const code = await setup.locator("pre:visible").innerText();
  expect(code).toContain("fusioncharts.accessibility");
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
  await expect(heard).toContainText("World records in five field events");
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
  // One series is hidden, so a column for each event is left.
  await expect(part.locator('[role="img"]:visible')).toHaveCount(COLUMN_BAR["multi-series-column"].data.categories.length);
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

test("the live charts of the opening stay inside the screen, with all of their outline", async ({ page }) => {
  for (const width of [320, 390, 1117, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await visit(page, ROUTES.home);
    const card = (await page.locator(".web-live").boundingBox())!;
    // The block behind the card reaches 8px further.
    expect(card.x, `at ${width}px`).toBeGreaterThanOrEqual(8);
    expect(card.x + card.width + 8, `at ${width}px`).toBeLessThanOrEqual(width);
  }
});
