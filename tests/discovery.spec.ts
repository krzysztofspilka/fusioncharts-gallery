import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { SITE_PAGES } from "@/lib/discovery/pages";
import { robotsTxt } from "@/lib/discovery/robots";
import { MAP_CHART_DEMOS, MAP_DEMOS, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { withBase } from "./helpers";

/**
 * How agents and crawlers find their way around: llms.txt, robots.txt, the sitemap and each page's head. The checks
 * read files and static HTML, with JavaScript off, so they run once, on desktop.
 */
test.use({ javaScriptEnabled: false });

/** The address part of an absolute URL from the site, with the base path the test server runs under. */
const local = (url: string): string => {
  const { pathname, search } = new URL(url);
  return `${pathname}${search}`;
};

/** Fetches every address, a few at a time, and returns those that don't answer 200. */
async function failing(request: APIRequestContext, paths: string[], check?: (type: string) => boolean): Promise<string[]> {
  const bad: string[] = [];
  const queue = [...paths];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let path = queue.shift(); path; path = queue.shift()) {
        const response = await request.get(path);
        const type = response.headers()["content-type"] ?? "";
        if (response.status() !== 200 || (check && !check(type))) bad.push(`${path} (${response.status()}, ${type})`);
      }
    }),
  );
  return bad;
}

test.describe("llms.txt", () => {
  test("follows the llmstxt.org layout and lists every section", async ({ request }) => {
    const response = await request.get(withBase("/llms.txt"));
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^text\/plain/);
    const lines = (await response.text()).split("\n");
    expect(lines[0]).toMatch(/^# \S/);
    expect(lines[2]).toMatch(/^> \S/);
    expect(lines.filter((line) => line.startsWith("## ")).map((line) => line.slice(3))).toEqual(["Docs", "Charts", "Stock", "Maps", "Dashboards", "Tools", "Optional"]);
  });

  test("every link resolves, and every site link is a Markdown twin or a guide", async ({ request }) => {
    test.setTimeout(600_000);
    const body = await (await request.get(withBase("/llms.txt"))).text();
    const links = [...body.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm)].map((m) => m[1]);
    const site = new URL(links[0]).origin;
    const own = links.filter((link) => new URL(link).origin === site);
    expect(own.length).toBeGreaterThan(300);
    for (const link of own) expect(link).toMatch(/\.(md|txt)$/);
    expect(await failing(request, own.map(local), (type) => /^text\/(markdown|plain)/.test(type))).toEqual([]);
  });
});

test.describe("robots.txt", () => {
  test("is one of its two modes, and pages agree with it", async ({ request }) => {
    const body = await (await request.get(withBase("/robots.txt"))).text();
    const home = await (await request.get(withBase("/"))).text();
    const robotsMeta = home.match(/<meta name="robots" content="([^"]+)"/)?.[1];
    // Rebuild the file the server should send in each mode, from the addresses it lists itself.
    const sitemap = body.match(/^Sitemap: (\S+)$/m)?.[1];
    if (sitemap) {
      const origin = new URL(sitemap).origin;
      const at = (path: string) => `${origin}${withBase(path)}`;
      const open = robotsTxt({ indexing: true, sitemap, llms: at("/llms.txt"), llmsFull: at("/llms-full.txt"), markdownExample: at("/demos/charts/column-chart.md") });
      expect(body).toBe(open);
      expect(robotsMeta).toMatch(/^index, follow/);
    } else {
      expect(body).toBe(robotsTxt({ indexing: false, sitemap: "", llms: "", llmsFull: "", markdownExample: "" }));
      expect(robotsMeta).toBe("noindex, nofollow");
    }
  });

  test("closed, it turns every crawler away; open, it lets every crawler in and names the AI crawlers", () => {
    const closed = robotsTxt({ indexing: false, sitemap: "", llms: "", llmsFull: "", markdownExample: "" });
    expect(closed).toMatch(/^User-agent: \*\nDisallow: \/$/m);
    const open = robotsTxt({ indexing: true, sitemap: "https://x.example/sitemap.xml", llms: "https://x.example/llms.txt", llmsFull: "https://x.example/llms-full.txt", markdownExample: "https://x.example/a.md" });
    expect(open).not.toMatch(/^Disallow:/m);
    for (const name of ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"]) expect(open).toContain(`User-agent: ${name}\n`);
    expect(open).toContain("Sitemap: https://x.example/sitemap.xml");
  });
});

test.describe("sitemap.xml", () => {
  test("is valid XML that lists every page, and every page answers 200", async ({ page, request }) => {
    test.setTimeout(600_000);
    const response = await request.get(withBase("/sitemap.xml"));
    // Netlify serves application/xml through public/_headers; astro preview sends text/xml. Both are valid for a sitemap.
    expect(response.headers()["content-type"]).toMatch(/^(application|text)\/xml/);
    const xml = await response.text();
    const parsed = await page.evaluate((text) => {
      const doc = new DOMParser().parseFromString(text, "application/xml");
      return {
        error: doc.querySelector("parsererror")?.textContent ?? null,
        root: doc.documentElement.namespaceURI,
        locs: [...doc.getElementsByTagName("loc")].map((loc) => loc.textContent ?? ""),
        dates: [...doc.getElementsByTagName("lastmod")].map((d) => d.textContent ?? ""),
      };
    }, xml);
    expect(parsed.error).toBeNull();
    expect(parsed.root).toBe("http://www.sitemaps.org/schemas/sitemap/0.9");
    expect(parsed.locs.map(local)).toEqual(SITE_PAGES.map(withBase));
    // No lastmod: the build date on every page would claim they all changed on each deploy.
    expect(parsed.dates).toEqual([]);
    expect(await failing(request, parsed.locs.map(local), (type) => type.startsWith("text/html"))).toEqual([]);
  });
});

interface Head {
  canonical: string | null;
  markdown: string | null;
  ogUrl: string | null;
  ogType: string | null;
  jsonLd: unknown[];
  crumbs: { name: string; href: string | null }[];
}

async function headOf(page: Page, path: string): Promise<Head> {
  await page.goto(withBase(path));
  return page.evaluate(() => ({
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
    markdown: document.querySelector('link[rel="alternate"][type="text/markdown"]')?.getAttribute("href") ?? null,
    ogUrl: document.querySelector('meta[property="og:url"]')?.getAttribute("content") ?? null,
    ogType: document.querySelector('meta[property="og:type"]')?.getAttribute("content") ?? null,
    jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent ?? "null")),
    crumbs: [...document.querySelectorAll('nav[aria-label="Breadcrumb"] li')].map((li) => {
      const target = li.querySelector("a, [aria-current]");
      return { name: target?.textContent?.trim() ?? "", href: target?.getAttribute("href") ?? null };
    }),
  }));
}

type GraphNode = Record<string, unknown> & { "@type": string };
const graph = (head: Head): GraphNode[] => (head.jsonLd[0] as { "@graph": GraphNode[] })["@graph"];
const types = (head: Head) => graph(head).map((node) => node["@type"]);

/**
 * One page of each kind, and the JSON-LD types it carries. A chart demo adds a Dataset when its data is real, which
 * its Markdown twin shows with a Sources section; `realData` marks demos known to have it.
 */
const SAMPLES: { name: string; path: string; types: string[]; ogType: string; crumbs: boolean; realData?: boolean }[] = [
  { name: "home", path: ROUTES.home, types: ["WebSite", "WebPage"], ogType: "website", crumbs: false },
  { name: "showcase", path: ROUTES.showcase, types: ["WebSite", "WebPage"], ogType: "article", crumbs: false },
  { name: "docs home", path: ROUTES.docs, types: ["WebSite", "CollectionPage"], ogType: "website", crumbs: false },
  { name: "docs section", path: "/docs/charts", types: ["WebSite", "WebPage", "BreadcrumbList"], ogType: "article", crumbs: true },
  { name: "docs guide", path: "/docs/charts/column-and-bar", types: ["WebSite", "WebPage", "BreadcrumbList"], ogType: "article", crumbs: true },
  { name: "docs settings", path: "/docs/api/settings/column2d", types: ["WebSite", "WebPage", "BreadcrumbList"], ogType: "article", crumbs: true },
  { name: "website overview", path: ROUTES.enterprise, types: ["WebSite", "CollectionPage"], ogType: "website", crumbs: false },
  { name: "website page", path: ROUTES.security, types: ["WebSite", "WebPage", "BreadcrumbList"], ogType: "website", crumbs: false },
  { name: "gallery", path: ROUTES.charts, types: ["WebSite", "CollectionPage"], ogType: "website", crumbs: false },
  { name: "chart demo with real data", path: chartHref({ slug: "column-chart" }), types: ["WebSite", "WebPage", "BreadcrumbList", "SoftwareSourceCode"], ogType: "article", crumbs: true, realData: true },
  { name: "stock demo", path: chartHref({ slug: "candlestick" }), types: ["WebSite", "WebPage", "BreadcrumbList", "SoftwareSourceCode"], ogType: "article", crumbs: true },
  { name: "map chart example", path: mapDemoHref(MAP_CHART_DEMOS[0].slug), types: ["WebSite", "WebPage", "BreadcrumbList", "SoftwareSourceCode"], ogType: "article", crumbs: true },
  { name: "live map example", path: mapDemoHref(MAP_DEMOS[0].slug), types: ["WebSite", "WebPage", "BreadcrumbList"], ogType: "article", crumbs: true },
  { name: "dashboard", path: dashboardHref("trading-desk"), types: ["WebSite", "WebPage", "BreadcrumbList"], ogType: "article", crumbs: true },
  { name: "map explorer", path: ROUTES.allMaps, types: ["WebSite", "WebPage", "BreadcrumbList"], ogType: "website", crumbs: true },
  { name: "tool", path: ROUTES.themeEditor, types: ["WebSite", "WebPage", "WebApplication"], ogType: "website", crumbs: false },
];

test.describe("page heads", () => {
  for (const sample of SAMPLES) {
    test(`${sample.name}: canonical, Markdown twin and JSON-LD`, async ({ page, request }) => {
      const head = await headOf(page, sample.path);
      expect(head.canonical && local(head.canonical)).toBe(withBase(sample.path));
      expect(head.ogUrl).toBe(head.canonical);
      expect(head.ogType).toBe(sample.ogType);

      expect(head.markdown).not.toBeNull();
      const twin = await request.get(local(head.markdown!));
      expect(twin.status()).toBe(200);
      expect(twin.headers()["content-type"]).toMatch(/^text\/markdown/);
      const sourced = sample.types.includes("SoftwareSourceCode") && /^## Sources$/m.test(await twin.text());
      if (sample.realData) expect(sourced).toBe(true);

      expect(head.jsonLd).toHaveLength(1);
      expect((head.jsonLd[0] as { "@context": string })["@context"]).toBe("https://schema.org");
      expect(types(head)).toEqual([...sample.types, ...(sourced ? ["Dataset"] : [])]);

      if (sample.crumbs) {
        // The BreadcrumbList names and links the same pages as the trail on the page, in order.
        const list = graph(head).find((node) => node["@type"] === "BreadcrumbList")!;
        const items = list.itemListElement as { name: string; item: string }[];
        expect(items.map((i) => i.name)).toEqual(head.crumbs.map((c) => c.name));
        expect(items.slice(0, -1).map((i) => local(i.item) + new URL(i.item).hash)).toEqual(head.crumbs.slice(0, -1).map((c) => c.href));
        expect(local(items.at(-1)!.item)).toBe(withBase(sample.path));
      }
    });
  }

  test("the home page points to llms.txt", async ({ page }) => {
    await page.goto(withBase(ROUTES.home));
    await expect(page.locator('link[rel="alternate"][type="text/plain"][title="llms.txt"]')).toHaveAttribute("href", withBase("/llms.txt"));
  });

  test("the 404 page says so in its title, and has no canonical and no structured data", async ({ page }) => {
    await page.goto(withBase("/no-such-page"));
    await expect(page).toHaveTitle("FusionCharts | Page not found");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  });
});
