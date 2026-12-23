import { expect, type Page } from "@playwright/test";

export const CHART_SVG = '[data-testid="fc-canvas"] svg';

export const CHART_SHAPES = `${CHART_SVG} :is(rect, path, circle, polygon)`;

const BENIGN = /favicon|ResizeObserver|Download the React DevTools/i;

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && !BENIGN.test(message.text())) errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

/** The sub-path the site is built under, as in playwright.config.ts. */
const BASE = (process.env.SITE_BASE ?? "").replace(/\/+$/, "");

/**
 * A site address as the browser sees it, for `page.goto`, `request.get` and `href` selectors. It does what `withBase`
 * in `lib/base-path` does for the site; specs can't import that module, because it reads `import.meta.env`. Playwright
 * resolves an address that starts with "/" against the origin and drops the base path, so every address goes through here.
 */
export function withBase(path: string): string {
  return path === "/" ? BASE || "/" : `${BASE}${path}`;
}

/** A CSS selector for links to a page of the site. */
export function linkTo(path: string): string {
  return `a[href="${withBase(path)}"]`;
}

/**
 * Waits until the page's islands that hydrate at once have hydrated, so a click or a key reaches React. The `load`
 * event can come first, since islands load their code with `import()`. Every link loads a full page, so call this
 * again after a click that opens one.
 *
 * Three steps, in order. The new page loads: its address shows before it has even read its islands. Astro drops each
 * island's `ssr` attribute as React starts to hydrate it. React then finishes in later tasks, and only then do effects
 * add listeners, such as the command menu's Ctrl+K, so the last step waits for the browser to have nothing left to run.
 */
export async function hydrated(page: Page) {
  await page.waitForLoadState();
  await expect(page.locator('astro-island[ssr]:is([client="load"], [client="only"])')).toHaveCount(0, { timeout: 30_000 });
  await page.evaluate(() => new Promise((done) => requestIdleCallback(done, { timeout: 5_000 })));
}

/** Opens a page of the site, by its address in `lib/routes` or an href helper, and waits for it to hydrate. */
export async function visit(page: Page, path: string) {
  await page.goto(withBase(path));
  await hydrated(page);
}
