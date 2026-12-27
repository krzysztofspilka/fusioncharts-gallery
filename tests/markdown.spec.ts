import { expect, test, type APIRequestContext } from "@playwright/test";
import { CHARTS, chartHref, groupsIn } from "@/lib/catalog";
import { DASHBOARDS, dashboardHref } from "@/lib/dashboards";
import { MAP_CHART_DEMOS, MAP_DEMOS, mapDemoHref } from "@/lib/map-demos";
import { dataSourceHref } from "@/lib/data-sources/pages";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { MARKDOWN_PAGES, markdownPathFor } from "@/lib/markdown/paths";
import { withBase } from "./helpers";

/**
 * The Markdown twins: one of each kind, served as Markdown, with front matter, an H1 and links to real pages. Runs in
 * Node, against the build or, with PORT=4321, the dev server.
 */

const BASE = (process.env.SITE_BASE ?? "").replace(/\/+$/, "");

/** One page of every kind, and the parts its twin must have. */
const SAMPLE: { path: string; table?: boolean }[] = [
  { path: ROUTES.showcase },
  ...WEBSITE_PAGES.map(({ path }) => ({ path, table: path === ROUTES.pricing })),
  { path: ROUTES.charts },
  { path: ROUTES.stock },
  { path: ROUTES.maps },
  { path: ROUTES.allMaps, table: true },
  { path: ROUTES.dashboards },
  { path: ROUTES.themeEditor, table: true },
  { path: ROUTES.solutions },
  { path: ROUTES.dataSources, table: true },
  { path: ROUTES.integrations, table: true },
  { path: dataSourceHref("json") },
  { path: chartHref(CHARTS[0]), table: true },
  { path: chartHref(groupsIn("stock")[0].items[0]), table: true },
  { path: mapDemoHref(MAP_DEMOS[0].slug) },
  { path: mapDemoHref(MAP_CHART_DEMOS[0].slug), table: true },
  { path: dashboardHref(DASHBOARDS[0].slug) },
];

/** A page path from an absolute link on this site, without its origin, base, query or fragment. */
function sitePath(url: URL): string {
  const path = BASE && url.pathname.startsWith(BASE) ? url.pathname.slice(BASE.length) : url.pathname;
  return path || "/";
}

const decode = (html: string) => html.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

async function twinOf(request: APIRequestContext, path: string) {
  const md = markdownPathFor(path);
  expect(md, path).not.toBeNull();
  const response = await request.get(withBase(md ?? ""));
  expect(response.status(), md ?? "").toBe(200);
  return { response, text: await response.text() };
}

test.describe("Markdown twins", () => {
  // The checks run in Node, so the phone project would only repeat them.
  test.skip(({ isMobile }) => isMobile, "runs in Node, once");

  for (const { path, table } of SAMPLE) {
    test(`${path} has a Markdown twin`, async ({ request }) => {
      const { response, text } = await twinOf(request, path);
      expect(response.headers()["content-type"]).toMatch(/^text\/markdown/);

      const front = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
      const field = (key: string) => JSON.parse(front.match(new RegExp(`^${key}: (.*)$`, "m"))?.[1] ?? '""') as string;
      for (const key of ["title", "description", "url", "type", "updated"]) expect(field(key), `${path}: ${key}`).not.toBe("");
      expect(sitePath(new URL(field("url")))).toBe(path);
      expect(text).toContain(`\n# ${field("title")}\n`);
      if (table) expect(text).toMatch(/^\| --- \|/m);

      // The twin opens as the page's own description does. The page may trim or add a sentence to suit search length.
      const html = await (await request.get(withBase(path))).text();
      const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
      const opening = (text: string) => text.split(/(?<=\.)\s/)[0].replace(/\.$/, "");
      expect(opening(description), path).toBe(opening(field("description")));
    });
  }

  test("links in the twins point at real pages", async ({ request }) => {
    test.setTimeout(180_000);
    const pages = new Set(MARKDOWN_PAGES);
    const linked = new Set<string>();
    for (const { path } of SAMPLE) {
      const { text } = await twinOf(request, path);
      const origin = new URL(text.match(/^url: "([^"]+)"$/m)?.[1] ?? "").origin;
      const links = [...text.matchAll(/\]\((https?:[^)\s]+)\)/g)].map((m) => new URL(m[1])).filter((url) => url.origin === origin);
      for (const url of links) {
        const target = sitePath(url);
        const page = target.endsWith(".md") ? MARKDOWN_PAGES.find((p) => markdownPathFor(p) === target) : target;
        // Every link on the site is a page with a twin, a twin, llms.txt, or a data file a demo loads.
        expect(page && (pages.has(page) || target === "/llms.txt" || target.startsWith("/data/")), `${path} links to ${target}`).toBeTruthy();
        linked.add(target);
      }
    }
    // Every twin linked from the sample, and one HTML page of each kind, really answer.
    const sample = [...linked].filter((target, i, all) => target.endsWith(".md") || all.findIndex((t) => t.split("/")[2] === target.split("/")[2]) === i);
    for (const target of sample) {
      const response = await request.get(withBase(target));
      expect(response.status(), target).toBe(200);
    }
  });

  test("demo pages link to their twin", async ({ request }) => {
    for (const path of [chartHref(CHARTS[0]), dashboardHref(DASHBOARDS[0].slug), mapDemoHref(MAP_DEMOS[0].slug)]) {
      const html = await (await request.get(withBase(path))).text();
      expect(html, path).toContain(`href="${withBase(markdownPathFor(path) ?? "")}"`);
    }
  });
});
