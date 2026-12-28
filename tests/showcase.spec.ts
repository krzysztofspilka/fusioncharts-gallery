import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { BUILT_WITH, CHAPTERS, OPENING, QUOTES, STORY_TITLE } from "@/components/story/copy";
import { ROUTES } from "@/lib/routes";
import { collectErrors, visit, withBase } from "./helpers";

const PATH = ROUTES.showcase;
/** The story exposes its stage as `window.__story` only in development or with `?debug`, which the frame counts need. */
const DEBUG = `${ROUTES.showcase}?debug`;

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

/** A screen's line and the globe, as they stand at one place in the scroll. */
interface Drawn {
  y: number;
  /** The line's opacity, and how far below its place it sits, in pixels. */
  lit: number;
  rise: number;
  /** The globe's radius on screen, in pixels. */
  globe: number;
}

/**
 * The line and the globe once the stage has drawn the reader's place and nothing is still changing: the scroll, the
 * globe and the line's style all hold for three frames in a row. A line that fades on a timer is still changing, so it
 * is read only once it has finished.
 */
const settled = (page: Page, line: string) =>
  page.evaluate(
    (selector) =>
      new Promise<Drawn>((done) => {
        const line = document.querySelector<HTMLElement>(selector);
        const globe = document.querySelector<HTMLElement>(".story-globe");
        if (!line || !globe) throw new Error("No line or globe");
        let last = "";
        let same = 0;
        const read = () => {
          const style = getComputedStyle(line);
          const now = `${scrollY} ${globe.dataset.view} ${style.opacity} ${style.transform}`;
          same = now === last ? same + 1 : 0;
          last = now;
          if (same < 3) return void requestAnimationFrame(read);
          const rise = style.transform === "none" ? 0 : new DOMMatrixReadOnly(style.transform).m42;
          done({ y: scrollY, lit: Number(style.opacity), rise, globe: Number((globe.dataset.view ?? "").split(",")[2]) });
        };
        requestAnimationFrame(read);
      }),
    line,
  );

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
      await expect(section.locator('.story-chart [role="img"]').first()).toHaveAttribute("aria-label", /.{40,}/);
    } else {
      await expect(section.locator(".story-chart")).toHaveCount(0);
    }
  }

  // The story ends on the Pale Blue Dot: its quotation is the last one on the page, and only the sources follow.
  await expect(page.locator(".story blockquote").last()).toHaveText(QUOTES.paleblue.text);
  await expect(page.locator("#coda .story-quote")).toHaveCount(0);
  // The name closes the page: decorative, the last thing in the footer, at the page's bottom edge.
  const wordmark = page.locator("footer > :last-child");
  await expect(wordmark).toHaveClass("site-wordmark");
  await expect(wordmark).toHaveAttribute("aria-hidden", "true");
  const gap = await wordmark.evaluate((el) => document.documentElement.scrollHeight - (el.getBoundingClientRect().bottom + scrollY));
  expect(Math.abs(gap)).toBeLessThanOrEqual(2);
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

/** Whether the page shows the story's wide layout, where every line sits in the flow of the page. */
const isWide = (page: Page) => page.evaluate(() => matchMedia("(min-width: 1024px)").matches);

/**
 * Reads the Moon's screen in by thumb, on a narrow screen: a long camera move brings that screen in. It starts with
 * the chapter's opener at the top of the screen, where the scene rests on the opener's globe, and drags on in short
 * strokes until the Moon's screen is in the middle of the phone's. Each stroke is a real touch scroll, and each place
 * is read once the stage has drawn it. Returns the line and the globe at every place, and where the reading ended.
 *
 * Not every test browser delivers a synthesized touch: headless Chromium on Linux, which CI runs, takes the gesture
 * and scrolls nothing. Where the first stroke moves nothing, every stroke is made with the wheel instead: the same
 * distance, and still a scroll the browser makes itself, not a jump from a script.
 */
async function thumbToTheMoon(page: Page) {
  const step = '#reach [data-step="0"]';
  const line = `${step} .story-say`;
  await readTo(page, "#reach .story-opener");
  const end = await page.locator(step).evaluate((el) => {
    const box = el.getBoundingClientRect();
    return box.top + scrollY + box.height / 2 - innerHeight / 2;
  });
  const viewport = page.viewportSize() ?? { width: 0, height: 0 };
  expect(viewport.height).toBeGreaterThan(0);
  const touch = await page.context().newCDPSession(page);
  const stroke = Math.round(viewport.height * 0.07);
  const byThumb = () =>
    touch.send("Input.synthesizeScrollGesture", {
      x: Math.round(viewport.width / 2),
      y: Math.round(viewport.height * 0.7),
      yDistance: -stroke,
      speed: 800,
      gestureSourceType: "touch",
      preventFling: true,
    });
  // The wheel's scroll comes after the call returns, so wait for the page to have moved before it is read.
  const byWheel = async (from: number) => {
    await page.mouse.wheel(0, stroke);
    await page.waitForFunction((y) => scrollY !== y, from);
  };
  let wheel = false;
  const samples = [await settled(page, line)];
  for (let i = 0; i < 60 && samples[samples.length - 1].y < end; i++) {
    const from = samples[samples.length - 1].y;
    if (wheel) await byWheel(from);
    else await byThumb();
    let next = await settled(page, line);
    if (i === 0 && next.y === from) {
      wheel = true;
      await byWheel(from);
      next = await settled(page, line);
    }
    samples.push(next);
  }
  expect(samples[samples.length - 1].y).toBeGreaterThanOrEqual(end);
  return samples;
}

test("on a narrow screen a line comes in with the scroll, in step with the globe", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await visit(page, DEBUG);
  test.skip((await frames(page)) === null, "No WebGL here");
  const story = page.locator(".story");
  if (await isWide(page)) {
    // Wide screens keep every line in the flow of the page, lit, and it scrolls into place beside the picture.
    expect(await story.getAttribute("data-lines")).toBeNull();
    for (const line of await page.locator(".story-say").all()) await expect(line).toHaveCSS("opacity", "1");
    return;
  }
  await expect(story).toHaveAttribute("data-lines", "scroll");

  const samples = await thumbToTheMoon(page);
  const first = samples[0];
  const last = samples[samples.length - 1];
  // Before the move the line is not there; after it the line is lit and in its place, and the camera has pulled back.
  expect(first.lit).toBe(0);
  expect(last.lit).toBe(1);
  expect(last.rise).toBe(0);
  expect(first.globe).toBeGreaterThan(last.globe * 4);

  // How far the globe has come, 0 to 1. Its size changes in proportion, so the logarithm measures the way.
  const way = (s: Drawn) => Math.log(s.globe / first.globe) / Math.log(last.globe / first.globe);
  // They start together: while the globe rests, no line; once the line shows, the globe is moving.
  for (const s of samples.filter((s) => way(s) <= 0.001)) expect(s.lit).toBeLessThanOrEqual(0.05);
  for (const s of samples.filter((s) => s.lit > 0.05)) expect(way(s)).toBeGreaterThan(0);
  // While the globe is on its way, so is the line: showing, and still below its place.
  const moving = samples.filter((s) => way(s) > 0.02 && way(s) < 0.98);
  expect(moving.length).toBeGreaterThanOrEqual(4);
  for (const s of moving) {
    expect(s.lit).toBeGreaterThan(0);
    expect(s.rise).toBeGreaterThan(0);
  }
  // It follows the scroll, not a timer: at rest part of the way in, it stays part of the way in.
  const partly = new Set(samples.filter((s) => s.lit > 0.02 && s.lit < 0.98).map((s) => s.lit));
  expect(partly.size).toBeGreaterThanOrEqual(2);
  // It only ever comes in on the way down: brighter and higher at every place.
  for (let i = 1; i < samples.length; i++) {
    expect(samples[i].lit).toBeGreaterThanOrEqual(samples[i - 1].lit);
    expect(samples[i].rise).toBeLessThanOrEqual(samples[i - 1].rise);
  }
  // They finish together: the line settles as the globe arrives, not before and not after.
  const settledAt = samples.find((s) => s.rise <= 0.5);
  const arrivedAt = samples.find((s) => way(s) >= 0.999);
  expect(settledAt && way(settledAt)).toBeGreaterThanOrEqual(0.98);
  expect(arrivedAt?.rise).toBeLessThanOrEqual(1);
  expect(arrivedAt?.lit).toBe(1);
});

test("with reduced motion a narrow screen's lines still light with the scroll, and nothing rises", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page, DEBUG);
  test.skip((await frames(page)) === null, "No WebGL here");
  const story = page.locator(".story");
  await expect(story).toHaveAttribute("data-motion", "off");
  if (await isWide(page)) {
    expect(await story.getAttribute("data-lines")).toBeNull();
    for (const line of await page.locator(".story-say").all()) await expect(line).toHaveCSS("opacity", "1");
    return;
  }
  await expect(story).toHaveAttribute("data-lines", "scroll");

  const samples = await thumbToTheMoon(page);
  // The line is not swapped in at one stroke: it lights with the reader's own scroll, and at rest part of the way in
  // it stays part of the way in. That is a fade, not motion, so it stays under reduced motion.
  expect(samples[0].lit).toBe(0);
  expect(samples[samples.length - 1].lit).toBe(1);
  const partly = new Set(samples.filter((s) => s.lit > 0.02 && s.lit < 0.98).map((s) => s.lit));
  expect(partly.size).toBeGreaterThanOrEqual(2);
  for (let i = 1; i < samples.length; i++) expect(samples[i].lit).toBeGreaterThanOrEqual(samples[i - 1].lit);
  // Nothing moves the line: it never sits off its place.
  for (const s of samples) expect(s.rise).toBe(0);
});

test("on a phone a line is only ever seen at the foot of the screen, clear of the chart", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await visit(page, PATH);
  test.skip(await isWide(page), "Wide screens keep their lines in the flow of the page, beside the chart");
  // Three phones: a short one, a tall one and a narrow one, where the lines wrap onto more rows.
  for (const size of [
    { width: 390, height: 664 },
    { width: 390, height: 844 },
    { width: 360, height: 640 },
  ]) {
    await page.setViewportSize(size);
    await visit(page, PATH);
    // Both charts are drawn first, so each has a box to keep clear of.
    for (const chapter of ["earth", "reach"]) {
      await readTo(page, `#${chapter} [data-kind="chart"]`, true);
      await expect(page.locator(`#${chapter} .story-plot svg`).first()).toBeVisible({ timeout: 20_000 });
    }
    await readTo(page, "#opening");
    // Read the whole story a twelfth of a screen at a time. At every place, each line that can be seen is at its
    // resting place at the foot of the screen or still coming up to it from below, never above it, and it does not
    // touch the box of a chart that can be seen.
    const found = await page.evaluate(async () => {
      const frame = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      const end = (document.querySelector("#coda")?.getBoundingClientRect().top ?? 0) + scrollY;
      const lines = [...document.querySelectorAll<HTMLElement>(".story-say")];
      const wrong: string[] = [];
      let seen = 0;
      for (let y = 0; y < end; y += innerHeight / 12) {
        scrollTo(0, y);
        await frame();
        for (const line of lines) {
          const style = getComputedStyle(line);
          if (Number(style.opacity) <= 0.05) continue;
          seen++;
          const box = line.getBoundingClientRect();
          const rest = innerHeight - parseFloat(style.bottom) - box.height;
          const at = `${line.textContent?.slice(0, 24)} at ${Math.round(scrollY)}, opacity ${style.opacity}`;
          if (box.top < rest - 1) wrong.push(`${Math.round(rest - box.top)} px above the foot: ${at}`);
          const figure = line.closest(".story-scrolly")?.querySelector<HTMLElement>(".story-figure");
          const plot = figure?.querySelector(".story-plot")?.getBoundingClientRect();
          if (figure && plot && Number(getComputedStyle(figure).opacity) > 0.05 && box.top < plot.bottom && box.bottom > plot.top) wrong.push(`over the chart: ${at}`);
        }
      }
      return { wrong, seen };
    });
    expect(found.wrong, `${size.width} by ${size.height}`).toEqual([]);
    // Every line was seen on the way, many times over.
    expect(found.seen).toBeGreaterThan(20);
  }
});

test("a phone's address bar never moves the scene: the stage fills the large viewport, the scene keeps to the small one", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page, DEBUG);
  test.skip((await frames(page)) === null, "No WebGL here");
  // Where the globe's centre is drawn, in pixels from the top of the stage.
  const globeY = () => page.locator(".story-globe").evaluate((el) => Number((el.dataset.view ?? "").split(",")[1]));
  await expect.poll(globeY).toBeGreaterThan(0);
  const before = await globeY();
  const height = await page.evaluate(() => innerHeight);
  const covers = () => page.locator(".story-canvas").evaluate((el) => el.getBoundingClientRect().bottom >= innerHeight);
  expect(await covers()).toBe(true);
  // No test browser hides an address bar, so the small viewport is made 80 px shorter than the screen here, as it is on
  // a phone whose bar has slid away. The scene is placed in the small viewport: it moves up in proportion, as if the
  // screen were that much shorter, while the canvas still reaches the foot of the screen.
  const bar = 80;
  await page.addStyleTag({ content: `.story-marks { height: calc(100svh - ${bar}px) !important; }` });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  await expect.poll(async () => Math.abs((await globeY()) - (before * (height - bar)) / height)).toBeLessThanOrEqual(1);
  expect(await covers()).toBe(true);

  // The scene is painted all the way down, as the reader sees it. The canvas's own pixels cannot show this: a browser
  // drawing the page in software has left the canvas's last rows off the screen while the canvas itself was whole, a
  // dark strip with a hard edge under the line being read. So this looks at the screen: with the words and the chart
  // out of the way, on the screen whose scene has the Earth's bright horizon at the foot, the last rows are lit. It
  // takes a picture of the whole screen, since one cut to the strip alone is drawn another way and shows no fault.
  await readTo(page, '#earth [data-step="1"]', true);
  await page.addStyleTag({ content: ".story-say, .story-figure { visibility: hidden !important; }" });
  const footLight = async () => {
    const screen = await page.screenshot();
    return page.evaluate(
      async ([png, share]) => {
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }));
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("No 2D canvas");
        context.drawImage(bitmap, 0, 0);
        const rows = Math.max(1, Math.round(bitmap.height * share));
        const { data } = context.getImageData(0, bitmap.height - rows, bitmap.width, rows);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2];
        return sum / ((data.length / 4) * 3);
      },
      [screen.toString("base64"), 12 / height] as const,
    );
  };
  // Out of 255, over the last 12 px of the screen. The horizon reads about 95; the strip left unpainted reads 0 to 10.
  let light = 0;
  const lit = await expect
    .poll(async () => (light = await footLight()), { timeout: 15_000 })
    .toBeGreaterThan(40)
    .then(
      () => true,
      () => false,
    );
  if (lit) return;
  // A dark foot says little by itself, so the failure names what this browser draws with, whether the stage took it
  // for software, and what the foot reads when the top bar or the canvas is drawn another way. With the top bar gone
  // nothing covers the canvas: a lit foot there means the browser cuts a covered canvas at the wrong end, and a dark
  // one means the scene itself was not drawn. The other ways are cures that hold in some browsers and not in others.
  const drawnWith = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return { stage: document.querySelector<HTMLElement>(".story")?.dataset.gl ?? "not software", renderer: gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown" };
  });
  const ways: Record<string, string> = {
    "top bar gone": ".bar { display: none !important; }",
    "top bar hidden": ".bar { visibility: hidden !important; }",
    "top bar half clear": ".bar { opacity: 0.5 !important; }",
    "top bar solid": ".bar { opacity: 1 !important; }",
    "canvas masked": ".bar { opacity: 1 !important; } .story-canvas { mask-image: linear-gradient(#000, #000); }",
    "canvas with a shadow": ".bar { opacity: 1 !important; } .story-canvas { filter: drop-shadow(0 0 0 transparent); }",
  };
  const reads: Record<string, number> = { "as shipped": Math.round(light) };
  for (const [name, css] of Object.entries(ways)) {
    const tag = await page.addStyleTag({ content: css });
    // Read until two readings agree: a style that fades in is not read part of the way.
    let last = -1;
    for (let i = 0; i < 10 && last !== (reads[name] = Math.round(await footLight())); i++) last = reads[name];
    await tag.evaluate((el) => (el as Element).remove());
  }
  expect(light, `The foot of the screen is dark. Drawn with ${JSON.stringify(drawnWith)}; foot light, out of 255: ${JSON.stringify(reads)}`).toBeGreaterThan(40);
});

test("the Markdown twin carries the whole story, its data, its quotations and its licences", async ({ request }) => {
  const response = await request.get(withBase("/showcase.md"));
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
  expect(body).toContain("### Data licenses");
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

test("the day keeps its 24 hours on the screen while its last minute opens under it", async ({ page }) => {
  await visit(page, PATH);
  const charts = page.locator("#earth .story-chart");
  const steps = page.locator('#earth [data-kind="chart"]');
  await readTo(page, `#earth [data-step="${await steps.first().getAttribute("data-step")}"]`, true);
  await expect(charts.getByText("24:00", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(charts.getByText("23:59:00", { exact: true })).toHaveCount(0);
  await readTo(page, `#earth [data-step="${await steps.nth(1).getAttribute("data-step")}"]`, true);
  await expect(charts.getByText("23:59:00", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(charts.getByText("Midnight", { exact: true })).toBeVisible();
  await expect(charts.getByText("24:00", { exact: true })).toBeVisible();
});
