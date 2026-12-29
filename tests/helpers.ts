import { expect, type Page } from "@playwright/test";
import { linksOf, MENU } from "@/lib/menu";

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
 * Waits until the page's islands have hydrated, so a click or a key reaches React: those that hydrate at once, and
 * those that wait for the browser to be idle, such as the command menu and the keyboard shortcuts. The `load` event
 * can come first, since islands load their code with `import()`. Every link loads a full page, so call this again
 * after a click that opens one. Islands that wait to be scrolled into view are not waited for, nor those inside them.
 *
 * Three steps, in order. The new page loads: its address shows before it has even read its islands. Astro drops each
 * island's `ssr` attribute as React starts to hydrate it; an idle island's code is only fetched once the browser is
 * idle, so on a slow machine that comes well after the rest. React then finishes in later tasks, and only then do
 * effects add listeners, such as the command menu's Ctrl+K, so the last step waits for the browser to have nothing
 * left to run.
 */
export async function hydrated(page: Page) {
  await page.waitForLoadState();
  await expect(page.locator('astro-island[ssr]:is([client="load"], [client="only"], [client="idle"]):not(astro-island[ssr] astro-island)')).toHaveCount(0, { timeout: 30_000 });
  await page.evaluate(() => new Promise((done) => requestIdleCallback(done, { timeout: 5_000 })));
}

/** Opens the command menu with its shortcut, on a page that has hydrated, and waits for its search box. */
export async function openCommandMenu(page: Page) {
  await expect(page.locator('astro-island[component-export="CommandMenu"]:not([ssr])')).toHaveCount(1, { timeout: 30_000 });
  await page.keyboard.press("Control+k");
  await expect(page.getByLabel("Command menu search")).toBeVisible();
}

/** Opens a page of the site, by its address in `lib/routes` or an href helper, and waits for it to hydrate. */
export async function visit(page: Page, path: string) {
  await page.goto(withBase(path));
  await hydrated(page);
}

/**
 * Waits until every chart in the page has loaded and drawn, so the layout is final. Charts mount as their FusionCharts
 * modules arrive, so first no request may be open, then FusionCharts must report every chart it made drawn, and every
 * chart box in the page must hold its drawing.
 */
export async function chartsDrawn(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(
    () => {
      const fc = (window as unknown as { FusionCharts?: { items: Record<string, { hasRendered?: () => boolean }> } }).FusionCharts;
      const charts = Object.values(fc?.items ?? {});
      return charts.length > 0 && charts.every((chart) => chart.hasRendered?.() !== false) && [...document.querySelectorAll("main .fc-canvas")].every((box) => box.querySelector("svg"));
    },
    null,
    { timeout: 30_000 },
  );
}

/**
 * Waits for a live dashboard or map to move on: text in it changes, as each tick of its simulation or replay rewrites
 * its readouts. Charts, which also change as they draw, are left out.
 */
export async function ticked(page: Page) {
  await page
    .locator("main [data-live]")
    .first()
    .evaluate(
      (live) =>
        new Promise<void>((done, fail) => {
          const outside = (node: Node) => {
            const el = node instanceof Element ? node : node.parentElement;
            return !!el && !el.closest("svg, .fc-canvas");
          };
          const observer = new MutationObserver((records) => {
            if (!records.some((record) => outside(record.target))) return;
            observer.disconnect();
            done();
          });
          observer.observe(live, { subtree: true, childList: true, characterData: true });
          setTimeout(() => {
            observer.disconnect();
            fail(new Error("Nothing in the dashboard moved on within 15 s"));
          }, 15_000);
        }),
    );
}

/** Opens a page from the header, as a reader does: through its group's panel, or through the menu on a phone. */
export async function openFromMenu(page: Page, label: string) {
  const { label: group } = MENU.find((item) => linksOf(item).some((link) => link.label === label))!;
  const link = new RegExp(`^${label}`);
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    const menu = page.getByRole("navigation", { name: "Primary" });
    await menu.getByRole("button", { name: group, exact: true }).click();
    await menu.getByRole("link", { name: link }).click();
    return;
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  const summary = menu.locator("summary", { hasText: group });
  if (!(await summary.evaluate((el) => (el.parentElement as HTMLDetailsElement).open))) await summary.click();
  await menu.getByRole("link", { name: link }).click();
}

/**
 * Opens the page of the docs that holds a live card, and leaves only that card on it. A guide has other charts too, and
 * a card's own test looks at its charts and buttons alone. The other blocks are hidden from the start, so that their
 * demos never load, and then taken out.
 */
export async function openCard(page: Page, href: string, card: string) {
  await page.addInitScript((kept) => {
    if (window !== window.top) return;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`.doc > :not(${kept}):not(:has(${kept})) { display: none !important }`);
    document.adoptedStyleSheets = [sheet];
  }, card);
  await visit(page, href.split("#")[0]);
  await page.locator(card).evaluate((kept) => {
    for (const block of [...document.querySelector(".doc")!.children]) if (block !== kept && !block.contains(kept)) block.remove();
  });
  await expect(page.locator(`${card} astro-island[ssr]`)).toHaveCount(0, { timeout: 30_000 });
}
