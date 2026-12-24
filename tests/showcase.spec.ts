import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { BUILT_WITH, CHAPTERS, OPENING, QUOTES, STORY_TITLE } from "@/components/story/copy";
import { collectErrors, visit, withBase } from "./helpers";

const PATH = "/";
/** The story exposes its stage as `window.__story` only in development or with `?debug`, which the frame counts need. */
const DEBUG = "/?debug";

/** The frames the story's stage has drawn so far, or null where it has no WebGL. */
const frames = (page: Page) => page.evaluate(() => (window as unknown as { __story?: { frames: number } }).__story?.frames ?? null);

/** Whether the stage draws no frame for the next `ms` milliseconds, timed in the page: it has settled. */
const stillFor = (page: Page, ms: number) =>
  page.evaluate(
    (ms) =>
      new Promise<boolean>((done) => {
        const story = (window as unknown as { __story?: { frames: number } }).__story;
        const start = story?.frames;
        setTimeout(() => done(story?.frames === start), ms);
      }),
    ms,
  );

/**
 * Scrolls one screen at a time to the element, as a reader would, so charts and screens load in order. With `middle`, it
 * reads on until the middle of the element is in the middle of the screen, where a pinned chart holds.
 */
async function readTo(page: Page, selector: string, middle = false) {
  const target = await page
    .locator(selector)
    .first()
    .evaluate((el, mid) => {
      const r = el.getBoundingClientRect();
      return r.top + scrollY + (mid ? Math.max(0, r.height / 2 - innerHeight / 2) : 0);
    }, middle);
  const from = await page.evaluate(() => scrollY);
  const steps = Math.max(1, Math.ceil(Math.abs(target - from) / 600));
  for (let i = 1; i <= steps; i++) {
    // Each screen is painted, and the story's scroll and intersection observers have seen it, before the next.
    await page.evaluate(
      (y) =>
        new Promise<void>((done) => {
          scrollTo(0, y);
          requestAnimationFrame(() => requestAnimationFrame(() => done()));
        }),
      from + ((target - from) * i) / steps,
    );
  }
}

test("the story opens on a quotation and draws every chapter's chart without errors", async ({ page }) => {
  test.slow();
  const errors = collectErrors(page);
  await visit(page, PATH);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(OPENING.heading);
  await expect(page.locator("h1")).toHaveCount(1);
  const opening = page.locator("#opening blockquote");
  await expect(opening).toContainText(QUOTES[OPENING.quote].text);
  await expect(opening).toHaveAttribute("cite", /^https:\/\//);
  await expect(page.locator(".story")).toHaveAttribute("data-stage", /webgl|none/);

  for (const chapter of CHAPTERS) {
    const section = page.locator(`section#${chapter.id}`);
    await expect(section.getByRole("heading", { level: 2, name: chapter.headline })).toHaveCount(1);
    if (chapter.line) await expect(section.getByText(chapter.line)).toHaveCount(1);
    for (const screen of chapter.screens) {
      const text = screen.quote ? QUOTES[screen.quote].text : screen.line;
      if (text) await expect(section.getByText(text, { exact: false })).toHaveCount(1);
    }
    // Every chapter's data is in the page's HTML as tables.
    await expect(section.locator(`#${chapter.id}-data table`).first()).toBeAttached();
    // Read each screen to its middle. On a chart screen, the chart is there, drawn, with marks in its plot.
    for (const step of await section.locator("[data-step]").all()) {
      const index = await step.getAttribute("data-step");
      await readTo(page, `#${chapter.id} [data-step="${index}"]`, true);
      await expect(step).toHaveAttribute("data-active", "true");
      if ((await step.getAttribute("data-kind")) === "chart") {
        await expect(section.locator(".story-chart svg").first()).toBeVisible({ timeout: 20_000 });
        await expect.poll(() => section.locator(".story-chart svg path, .story-chart svg rect").count()).toBeGreaterThan(4);
      }
    }
    // The big number, read once the chapter has been read; a number that counts has reached today's.
    await expect(section.locator(".story-stat-value")).toHaveText(chapter.number);
    if (chapter.screens.some((screen) => screen.chart)) {
      await expect(section.locator('.story-chart [role="img"]')).toHaveAttribute("aria-label", /.{40,}/);
    } else {
      await expect(section.locator(".story-chart")).toHaveCount(0);
    }
  }

  // The story ends on the Pale Blue Dot: its quotation is the last one on the page, and only the sources follow.
  await expect(page.locator(".story blockquote").last()).toHaveText(QUOTES.paleblue.text);
  await expect(page.locator("#coda .story-quote")).toHaveCount(0);
  // The name closes the page: decorative, the last thing in it, below the footer, and cut by the page's bottom edge.
  const wordmark = page.locator(".story-wordmark");
  await expect(wordmark).toHaveAttribute("aria-hidden", "true");
  const end = await wordmark.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const footer = document.querySelector("footer")?.getBoundingClientRect();
    const text = (el.firstElementChild as HTMLElement).getBoundingClientRect();
    return { bottom: box.bottom + scrollY, page: document.documentElement.scrollHeight, belowFooter: !!footer && box.top >= footer.bottom - 1, cut: text.bottom > box.bottom };
  });
  expect(Math.abs(end.page - end.bottom)).toBeLessThanOrEqual(2);
  expect(end.belowFooter).toBe(true);
  expect(end.cut).toBe(true);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("the sources fold away at the end, with every library, font and dataset licence", async ({ page }) => {
  await visit(page, PATH);
  const sources = page.locator("details#sources");
  await expect(sources).not.toHaveAttribute("open", "");
  await expect(sources.locator("summary")).toHaveText(/^Sources \(\d+\)$/);
  await sources.locator("summary").click();
  await expect(sources.getByRole("heading", { name: "Built with" })).toBeVisible();
  for (const credit of [...BUILT_WITH.software, ...BUILT_WITH.data]) {
    const line = sources.locator("li").filter({ hasText: new RegExp(`^${credit.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")},`) });
    await expect(line).toHaveCount(1);
    await expect(line).toContainText(credit.licence);
  }
});

test("the story stays dark under the light site theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fc-theme", "light"));
  await visit(page, PATH);
  await expect(page.locator(".story")).toHaveAttribute("data-theme", "dark");
  const lightness = await page.evaluate(() => {
    const rgb = (el: Element) => (getComputedStyle(el).backgroundColor.match(/\d+/g) ?? ["255", "255", "255"]).slice(0, 3).map(Number);
    return [rgb(document.documentElement), rgb(document.querySelector(".story") as Element)].map((c) => Math.max(...c));
  });
  for (const value of lightness) expect(value).toBeLessThan(24);
});

test("the wheel scrolls the page over a chart", async ({ page }) => {
  await visit(page, PATH);
  await readTo(page, '#reach [data-kind="chart"]', true);
  const plot = page.locator("#reach .story-plot");
  await expect(plot.locator("svg").first()).toBeVisible({ timeout: 20_000 });
  const box = await plot.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.45);
  const before = await page.evaluate(() => scrollY);
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 120);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
});

test("a chart that fails to load offers a Reload button that keyboards and screen readers reach", async ({ page }) => {
  // FusionCharts loads on demand. Refused, every chart fails, as one from an older deploy would.
  await page.route(/fusioncharts/i, (route) => route.abort());
  await visit(page, PATH);
  await readTo(page, '#reach [data-kind="chart"]', true);
  const figure = page.locator("#reach .story-figure");
  await expect(figure.getByRole("alert")).toContainText("couldn’t load", { timeout: 20_000 });
  // Found by its role, the button is in the accessibility tree; nothing around it is hidden or read as one image.
  const reload = figure.getByRole("button", { name: "Reload" });
  await expect(reload).toBeVisible();
  expect(await reload.evaluate((el) => el.closest('[aria-hidden="true"], [role="img"]') === null)).toBe(true);
  await reload.focus();
  await expect(reload).toBeFocused();
  await Promise.all([page.waitForEvent("load"), page.keyboard.press("Enter")]);
});

test("the stage goes quiet when the reader is still", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await visit(page, DEBUG);
  const first = await frames(page);
  test.skip(first === null, "No WebGL here");
  // Idle at the top for eight seconds: ambient motion falls to a dozen frames a second. Both waits are what the test
  // measures: the stage slows down after six still seconds, and its rate is counted over the next two.
  await page.waitForTimeout(8000);
  const start = (await frames(page)) ?? 0;
  await page.waitForTimeout(2000);
  const perSecond = (((await frames(page)) ?? 0) - start) / 2;
  expect(perSecond).toBeLessThanOrEqual(16);
});

test("reduced motion shows still frames, and the scene still follows the scroll", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = collectErrors(page);
  await visit(page, DEBUG);
  await expect(page.locator(".story")).toHaveAttribute("data-motion", "off");
  const animation = await page.locator(".story-cue").evaluate((el) => getComputedStyle(el).animationName);
  expect(animation).toBe("none");
  await expect(page.locator(".story-stat-value").first()).toHaveCSS("opacity", "1");

  // Once the page has settled, nothing redraws the scene until the reader scrolls. The wait is what the test measures:
  // a second and a half with no new frame.
  await expect.poll(() => stillFor(page, 1000), { timeout: 20_000 }).toBe(true);
  const before = await frames(page);
  await page.waitForTimeout(1500);
  expect(await frames(page)).toBe(before);
  await page.mouse.wheel(0, 1200);
  if (before !== null) await expect.poll(() => frames(page)).toBeGreaterThan(before);
  expect(errors).toEqual([]);
});

test("the pause control is hidden until a keyboard reaches it, and stops all motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await visit(page, DEBUG);
  const pause = page.getByRole("button", { name: "Pause motion" });
  await expect(pause).toHaveAttribute("aria-pressed", "false");
  expect((await pause.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);

  // It is among the page's first two stops.
  let reached = false;
  for (let i = 0; i < 2 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await pause.evaluate((el) => el === document.activeElement);
  }
  expect(reached).toBe(true);
  expect((await pause.boundingBox())?.width ?? 0).toBeGreaterThan(40);

  await page.keyboard.press("Enter");
  await expect(page.locator(".story")).toHaveAttribute("data-motion", "off");
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  // The frame that pausing draws has been drawn; then the wait is what the test measures: over a second with no new one.
  await expect.poll(() => stillFor(page, 300)).toBe(true);
  const paused = await frames(page);
  await page.waitForTimeout(1200);
  expect(await frames(page)).toBe(paused);
  await page.keyboard.press("Enter");
  await expect(page.locator(".story")).toHaveAttribute("data-motion", "on");
});

test("the Markdown twin carries the whole story, its data, its quotations and its licences", async ({ request }) => {
  const response = await request.get(withBase("/index.md"));
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/markdown");
  const body = await response.text();
  expect(body).toContain(`# ${STORY_TITLE}`);
  expect(body).toContain(OPENING.heading);
  expect(body).toContain(QUOTES[OPENING.quote].text);
  for (const chapter of CHAPTERS) {
    expect(body).toContain(chapter.headline);
    if (chapter.line) expect(body).toContain(chapter.line);
  }
  expect(body).toContain(QUOTES.paleblue.text);
  expect(body).toContain("### Built with");
  expect(body).toContain("### Data licences");
  expect(body).not.toContain("Machines learn");
});

for (const theme of ["dark", "light"] as const) {
  test(`no serious accessibility violations under the ${theme} site theme`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("fc-theme", t), theme);
    await visit(page, PATH);
    const results = await new AxeBuilder({ page }).include(".story").disableRules(["svg-img-alt"]).analyze();
    const serious = results.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? ""));
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
  });
}
