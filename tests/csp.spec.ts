import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test, type FrameLocator, type Page } from "@playwright/test";
import { CHARTS, categoryOf, chartHref } from "@/lib/catalog";
import { CDN, mapScriptUrl } from "@/lib/cdn";
import { DYNAMIC_PATH } from "@/lib/comparisons/paths";
import { dashboardHref } from "@/lib/dashboards";
import { mapDemoHref } from "@/lib/map-demos";
import { mapHref } from "@/lib/map-selection";
import { integrationHref } from "@/lib/integrations";
import { PLAYGROUNDS } from "@/lib/integrations/playgrounds";
import { sourceHref } from "@/lib/data-sources/cards";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { chartsDrawn, collectErrors, visit, withBase } from "./helpers";

/**
 * The site under its own security headers. Netlify sends the headers in `dist/_headers`, the content security policy
 * among them, but `astro preview` and the dev server send none, so no other spec would notice a page the policy
 * breaks. Here every answer from the test server gets those headers before the browser reads it, and one page of each
 * kind must then work with nothing blocked. It checks the build, so it runs once, on desktop.
 */

const NO_BUILD =
  "dist/_headers is missing, so there is no built policy to check. Run `pnpm test:e2e tests/csp.spec.ts --project=chromium` with no PORT set: it builds the site, then serves and tests that build.";
const NOT_THE_BUILD =
  "This server is not serving the build in dist/, so the script hashes in dist/_headers can't match its pages. The dev server never can. Run `pnpm test:e2e tests/csp.spec.ts --project=chromium` with no PORT set: it builds the site, then serves and tests that build.";

/** The headers of the rule for every address, `/*`, in a `_headers` file, with lower-case names. */
function siteHeaders(file: string): Record<string, string> {
  const lines = file.split("\n");
  const rule = lines.findIndex((line) => line.trim() === "/*");
  const headers: Record<string, string> = {};
  for (let i = rule + 1; rule !== -1 && i < lines.length && /^\s+\S/.test(lines[i]); i++) {
    const colon = lines[i].indexOf(":");
    headers[lines[i].slice(0, colon).trim().toLowerCase()] = lines[i].slice(colon + 1).trim();
  }
  return headers;
}

const sourcesOf = (policy: string, directive: string) => policy.split(";").map((part) => part.trim().split(/\s+/)).find(([name]) => name === directive)?.slice(1) ?? [];

/** The built headers, read once for each worker. */
let built: Record<string, string> | null = null;
/** Whether the test server serves the build those headers belong to. */
let servesBuild: boolean | null = null;

test.beforeEach(async ({ request }, testInfo) => {
  // The build is beside playwright.config.ts, whatever folder the tests were started from.
  const dist = join(testInfo.config.configFile ? dirname(testInfo.config.configFile) : process.cwd(), "dist");
  expect(existsSync(join(dist, "_headers")), NO_BUILD).toBe(true);
  built ??= siteHeaders(readFileSync(join(dist, "_headers"), "utf8"));
  servesBuild ??= (await (await request.get(withBase("/"))).text()) === readFileSync(join(dist, "index.html"), "utf8");
  // CI always tests the build, so a mismatch there is a failure. On a workstation it is the dev server: nothing to check.
  if (process.env.CI) expect(servesBuild, NOT_THE_BUILD).toBe(true);
  test.skip(!servesBuild, NOT_THE_BUILD);
});

interface Watch {
  /** What the policy refused, as "directive: address". */
  violations: string[];
  /** Requests the browser blocked for any other header, such as nosniff. */
  blocked: string[];
  errors: string[];
}

/** Sends the built headers with every answer the page gets from the site, and notes whatever they block. */
async function underBuiltHeaders(page: Page, baseURL: string): Promise<Watch> {
  const watch: Watch = { violations: [], blocked: [], errors: collectErrors(page) };
  const origin = new URL(baseURL).origin;
  await page.route(
    (url) => url.origin === origin,
    async (route) => {
      try {
        const response = await route.fetch();
        await route.fulfill({ response, headers: { ...response.headers(), ...built } });
      } catch {
        // The page moved on, or closed, before the answer came.
        await route.abort().catch(() => undefined);
      }
    },
  );
  await page.exposeFunction("policyRefused", (what: string) => void watch.violations.push(what));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { policyRefused: (what: string) => void }).policyRefused(`${event.effectiveDirective}: ${event.blockedURI || "inline"}`);
    });
  });
  page.on("requestfailed", (request) => {
    const reason = request.failure()?.errorText ?? "";
    if (/BLOCKED/i.test(reason)) watch.blocked.push(`${request.url()} (${reason})`);
  });
  return watch;
}

function expectNothingBlocked(watch: Watch) {
  expect(watch.violations, "refused by the content security policy").toEqual([]);
  expect(watch.blocked, "requests the browser blocked").toEqual([]);
  expect(watch.errors, "console errors").toEqual([]);
}

test("the built policy allows inline scripts by their hashes only, and no outside host to fetch from", () => {
  const policy = built!["content-security-policy"] ?? "";
  const scripts = sourcesOf(policy, "script-src");
  expect(scripts).not.toContain("'unsafe-inline'");
  expect(scripts.filter((source) => source.startsWith("'sha256-")).length).toBeGreaterThan(0);
  expect(sourcesOf(policy, "connect-src")).toEqual(["'self'"]);
  for (const name of ["x-content-type-options", "referrer-policy", "x-frame-options", "permissions-policy", "strict-transport-security"]) expect(built![name], name).toBeTruthy();
});

test("the policy is in force: an injected script, a script from elsewhere and an outside fetch are all refused", async ({ page, baseURL }) => {
  const watch = await underBuiltHeaders(page, baseURL!);
  await visit(page, ROUTES.comparisons);
  const outcome = await page.evaluate(async (cdn) => {
    const inline = document.createElement("script");
    inline.textContent = "document.documentElement.dataset.injected = 'yes'";
    document.head.append(inline);
    // The CDN's own host, but outside the folder the policy names.
    const elsewhere = document.createElement("script");
    elsewhere.src = `${cdn}/not-the-maps-folder.js`;
    const loaded = new Promise<string>((done) => {
      elsewhere.onload = () => done("loaded");
      elsewhere.onerror = () => done("refused");
    });
    document.head.append(elsewhere);
    const fetched = await fetch(`${cdn}/fusioncharts/latest/fusioncharts.js`, { mode: "no-cors" }).then(
      () => "fetched",
      () => "refused",
    );
    return { injected: document.documentElement.dataset.injected ?? "refused", elsewhere: await loaded, fetched };
  }, new URL(CDN).origin);
  expect(outcome).toEqual({ injected: "refused", elsewhere: "refused", fetched: "refused" });
  await expect.poll(() => watch.violations.map((what) => what.split(":")[0]).sort()).toEqual(["connect-src", "script-src-elem", "script-src-elem"]);
});

const STOCK = CHARTS.find((chart) => categoryOf(chart.slug) === "stock")!;

interface Checked {
  name: string;
  path: string;
  /** The page draws FusionCharts charts, which must all appear. */
  charts?: boolean;
  /** The page loads a map file from the FusionCharts CDN: this one, or any when it is true. */
  cdn?: string | true;
  /** The page starts a web worker from the site's own bundle. */
  worker?: boolean;
  /** The page runs an example project in a frame, or in the last of these frames when one holds the next. */
  frames?: string[];
}

/** One page of each kind the site has. */
const PAGES: Checked[] = [
  { name: "the Showcase", path: ROUTES.showcase },
  ...WEBSITE_PAGES.map(({ name, path }) => ({ name: `the ${name} page of the website`, path, charts: path === ROUTES.home })),
  { name: "a chart demo", path: chartHref({ slug: "column-chart" }), charts: true },
  { name: "a stock demo", path: chartHref(STOCK), charts: true },
  { name: "a map example whose map comes from the FusionCharts CDN", path: mapDemoHref("air-traffic"), charts: true, cdn: true },
  { name: "the map explorer, on a map from the FusionCharts CDN", path: mapHref("europe"), charts: true, cdn: mapScriptUrl("europe") },
  { name: "a dashboard that plans in a web worker", path: dashboardHref("retirement-odds"), charts: true, worker: true },
  { name: "the Theme Editor", path: ROUTES.themeEditor, charts: true },
  { name: "Comparisons", path: ROUTES.comparisons },
  { name: "Dynamic Comparison", path: DYNAMIC_PATH },
  { name: "Integrations", path: "/docs/integrations" },
  // The savings form checks its fields with Zod, which must not build code from text.
  { name: "the savings form", path: integrationHref("react-hook-form"), charts: true },
  // Each framework starts its pages in its own way, and Storybook shows its charts one frame further in.
  ...["ai-sdk", "angular", "nextjs", "nuxt", "sveltekit"].map((slug) => ({ name: `the ${slug} project`, path: integrationHref(slug), frames: ["iframe[data-live-project]"] })),
  { name: "the storybook project", path: integrationHref("storybook"), frames: ["iframe[data-live-project]", "#storybook-preview-iframe"] },
  { name: "a guide with live data sources", path: sourceHref("jsonp").split("#")[0], charts: true },
  // Its examples hold functions, which the build compiles because the policy lets no page build code from text.
  { name: "a docs page", path: "/docs/getting-started/quick-start", charts: true },
  { name: "a docs page with a grid", path: "/docs/fusiongrid/overview" },
  { name: "the docs' search of every setting", path: "/docs/api/settings" },
];

for (const { name, path, charts, cdn, worker, frames } of PAGES) {
  test(`${name} works under the built headers, with nothing blocked`, async ({ page, baseURL }) => {
    const watch = await underBuiltHeaders(page, baseURL!);
    const requested: string[] = [];
    page.on("request", (request) => requested.push(request.url()));
    const workers: string[] = [];
    page.on("worker", (started) => workers.push(started.url()));

    await visit(page, path);
    // On the website and in the docs a chart loads when the reader gets near it.
    const late = page.locator(':is(.web, .doc) astro-island[client="visible"] > *').first();
    if (charts && (await late.count())) await late.scrollIntoViewIfNeeded();
    // A guide has its example project near its end, and the browser loads a frame when the reader gets near it.
    if (frames) await page.locator(frames[0]).scrollIntoViewIfNeeded();
    if (charts) await chartsDrawn(page);
    else if (frames) await expect(frames.reduce<Page | FrameLocator>((outer, frame) => outer.frameLocator(frame), page).locator(".fusioncharts-container svg").first()).toBeVisible({ timeout: 30_000 });
    else await page.waitForLoadState("networkidle");

    // The page really used what the policy has a rule for, so the rule was put to the test.
    if (cdn) expect(requested.filter((url) => (cdn === true ? url.startsWith(`${CDN}/maps/`) : url === cdn)).length, "map files from the CDN").toBeGreaterThan(0);
    if (worker) await expect.poll(() => workers.length, { message: "web workers started" }).toBeGreaterThan(0);
    expectNothingBlocked(watch);
  });
}

test("the playgrounds' forms may go to their services under the built headers", async ({ page, context, baseURL }) => {
  const watch = await underBuiltHeaders(page, baseURL!);
  await visit(page, ROUTES.docs);
  for (const { id, opens } of PLAYGROUNDS) {
    if (!("action" in opens)) continue;
    const { origin } = new URL(opens.action);
    await context.route((url) => url.origin === origin, (route) => route.fulfill({ contentType: "text/html", body: `<title>${id}</title>` }));
    const opened = context.waitForEvent("page");
    await page.locator(`[data-playground="${id}"]`).getByRole("button").click();
    const other = await opened;
    await expect(other).toHaveTitle(id);
    await other.close();
  }
  expectNothingBlocked(watch);
});

test("a chart's own export menu saves a picture under the built headers", async ({ page, baseURL }) => {
  const watch = await underBuiltHeaders(page, baseURL!);
  await visit(page, dashboardHref("chart-art"));
  await chartsDrawn(page);
  // Chart Art keeps three charts in one box and shows one. Each has its export button in the same corner, so a click
  // there reaches the one on show. The menu's wording is `exportFormats` in ChartArt.art.ts.
  const button = await page.locator('main .fusioncharts-container g[class$="-button"]').first().boundingBox();
  expect(button).not.toBeNull();
  await page.mouse.click(button!.x + button!.width / 2, button!.y + button!.height / 2);
  const saved = page.waitForEvent("download");
  await page.getByText("Save as PNG", { exact: true }).filter({ visible: true }).click();
  expect((await saved).suggestedFilename()).toMatch(/^chart-art-.+\.png$/);
  expectNothingBlocked(watch);
});
