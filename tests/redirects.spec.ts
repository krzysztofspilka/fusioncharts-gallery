import { expect, test, type Page } from "@playwright/test";
import { defaultState, encodeState } from "@/lib/builder/share";
import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { mapDemoHref } from "@/lib/map-demos";
import { OWN_REDIRECTS } from "@/lib/redirects";
import { ROUTES } from "@/lib/routes";
import { withBase } from "./helpers";

/**
 * Old addresses land on their new pages. `tests/unit/redirects.test.ts` checks the list itself; these check the pages
 * `pages/[...legacy].astro` writes from it, in a browser, with the query and the #fragment kept.
 */

test("every address this site used to have still has a page that sends the reader to its new address", async ({ request }) => {
  test.setTimeout(120_000);
  for (const { from, to } of OWN_REDIRECTS) {
    const response = await request.get(withBase(from));
    expect(response.status(), from).toBe(200);
    expect(await response.text(), from).toContain(`<a href="${withBase(to)}">`);
  }
});

/** One old address of each kind and where it lands. */
const MOVES: { from: string; to: string }[] = [
  { from: "/c/column-chart?from=old#code", to: `${chartHref({ slug: "column-chart" })}?from=old#code` },
  { from: "/c/candlestick", to: chartHref({ slug: "candlestick" }) },
  { from: "/stock#gallery", to: `${ROUTES.stock}#gallery` },
  { from: "/c/asia-map", to: `${ROUTES.allMaps}?map=asia` },
  { from: "/c/world-choropleth", to: ROUTES.allMaps },
  { from: "/maps", to: ROUTES.maps },
  { from: "/maps?map=france", to: `${ROUTES.allMaps}?map=france` },
  { from: "/maps/browse?map=japan", to: `${ROUTES.allMaps}?map=japan` },
  { from: "/maps/examples", to: ROUTES.maps },
  { from: ROUTES.mapExamples, to: ROUTES.maps },
  { from: "/maps/examples/air-traffic", to: mapDemoHref("air-traffic") },
  { from: "/maps/examples/route-map", to: mapDemoHref("route-map") },
  { from: "/maps/examples/honeycomb-tile-map", to: chartHref({ slug: "honeycomb-tile-map" }) },
  { from: "/dashboards", to: ROUTES.dashboards },
  { from: "/dashboards/trading-desk?from=old#about", to: `${dashboardHref("trading-desk")}?from=old#about` },
  { from: "/off-the-charts/match-day", to: dashboardHref("match-day") },
  { from: "/advanced", to: ROUTES.dashboards },
  { from: "/dashboards/social-command", to: dashboardHref("social-monitoring") },
  { from: "/advanced/offshore-platform", to: dashboardHref("offshore-wind") },
  { from: "/theme-editor", to: ROUTES.themeEditor },
  { from: "/chart-builder", to: ROUTES.themeEditor },
  { from: "/home", to: ROUTES.home },
  { from: "/lens", to: ROUTES.products },
  { from: "/tools/lens", to: ROUTES.products },
];

/** The address in the tab. A #fragment counts only when the old address had one: the Theme Editor writes its own. */
function address(page: Page, withHash: boolean): string {
  const url = new URL(page.url());
  return `${url.pathname}${url.search}${withHash ? url.hash : ""}`;
}

/** The status of every page the tab loads, in order. A change of #fragment alone loads nothing. */
function pageLoads(page: Page): number[] {
  const statuses: number[] = [];
  page.on("response", (response) => {
    if (response.request().isNavigationRequest() && response.frame() === page.mainFrame()) statuses.push(response.status());
  });
  return statuses;
}

for (const { from, to } of MOVES) {
  test(`${from} lands on ${to}`, async ({ page }) => {
    const loads = pageLoads(page);
    await page.goto(withBase(from));
    await expect.poll(() => address(page, from.includes("#"))).toBe(withBase(to));
    await page.waitForLoadState();
    // The redirect page, then the new page, found: one step.
    expect(loads).toEqual([200, 200]);
  });
}

test("a Theme Editor share link keeps its state through the redirect", async ({ page }) => {
  const title = "Moved with its share link";
  const share = `#s=${encodeState({ ...defaultState("light"), title })}`;
  await page.goto(withBase(`/theme-editor${share}`));
  await expect(page).toHaveURL(new RegExp(`${ROUTES.themeEditor}#s=`));
  await expect(page.locator("main .fc-canvas svg").first()).toContainText(title, { timeout: 30_000 });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("an old address still moves to its new page", async ({ page }) => {
    await page.goto(withBase("/dashboards/match-day"));
    await expect(page).toHaveURL(withBase(dashboardHref("match-day")));
  });
});
