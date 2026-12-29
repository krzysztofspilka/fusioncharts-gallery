import { expect, test, type APIRequestContext } from "@playwright/test";
import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { MAP_CHART_DEMOS, MAP_DEMOS, mapDemoHref } from "@/lib/map-demos";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_PAGES } from "@/lib/website/pages";
import { withBase } from "./helpers";

/**
 * What search engines and link previews read: each page's title, description, canonical address, icons, Open Graph and
 * X tags, share picture and headings. The checks read the HTML as a crawler gets it, with JavaScript off. They don't
 * depend on the window's size, so they run on desktop only, apart from the skip link.
 */
test.use({ javaScriptEnabled: false });

/** One page of each kind. */
const SAMPLES: { name: string; path: string }[] = [
  { name: "showcase", path: ROUTES.showcase },
  ...WEBSITE_PAGES,
  { name: "charts gallery", path: ROUTES.charts },
  { name: "chart demo", path: chartHref({ slug: "column-chart" }) },
  { name: "stock gallery", path: ROUTES.stock },
  { name: "stock demo", path: chartHref({ slug: "candlestick" }) },
  { name: "maps", path: ROUTES.maps },
  { name: "map explorer", path: ROUTES.allMaps },
  { name: "live map example", path: mapDemoHref(MAP_DEMOS[0].slug) },
  { name: "map chart example", path: mapDemoHref(MAP_CHART_DEMOS[0].slug) },
  { name: "dashboards", path: ROUTES.dashboards },
  { name: "dashboard", path: dashboardHref("trading-desk") },
  { name: "Theme Editor", path: ROUTES.themeEditor },
  { name: "Solutions", path: ROUTES.solutions },
  { name: "Integrations in the docs", path: "/docs/integrations" },
  { name: "an integration", path: "/docs/integrations/prisma" },
  { name: "docs", path: ROUTES.docs },
  { name: "docs section", path: "/docs/charts" },
  { name: "docs guide", path: "/docs/charts/column-and-bar" },
  { name: "docs settings", path: "/docs/api/settings/column2d" },
  { name: "docs methods", path: "/docs/api/methods" },
];

const decode = (text: string): string =>
  text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** A page's `<head>` tags as a crawler reads them, from its HTML alone. */
function readHead(html: string) {
  const head = html.split("</head>")[0];
  const meta = (attr: "name" | "property", key: string) => {
    const tag = head.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`));
    return tag ? decode(tag[1]) : null;
  };
  const link = (rel: string) => {
    const tag = head.match(new RegExp(`<link rel="${rel}"[^>]* href="([^"]*)"`));
    return tag ? decode(tag[1]) : null;
  };
  return {
    lang: html.match(/<html lang="([^"]+)"/)?.[1] ?? null,
    title: decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
    description: meta("name", "description"),
    viewport: meta("name", "viewport"),
    themeColor: meta("name", "theme-color"),
    canonical: link("canonical"),
    icon: head.match(/<link rel="icon" href="([^"]*)" type="image\/svg\+xml"/)?.[1] ?? null,
    appleTouchIcon: link("apple-touch-icon"),
    manifest: link("manifest"),
    og: Object.fromEntries(
      ["og:type", "og:site_name", "og:title", "og:description", "og:url", "og:image", "og:image:width", "og:image:height", "og:image:alt", "og:image:type"].map((k) => [k, meta("property", k)]),
    ),
    twitter: Object.fromEntries(["twitter:card", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"].map((k) => [k, meta("name", k)])),
  };
}

/** The address part of an absolute URL from the site, so a request reaches the server under test. */
const local = (url: string): string => {
  const { pathname, search } = new URL(url);
  return `${pathname}${search}`;
};

/** Width and height read from a PNG's or a JPEG's own header. */
function imageSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.subarray(1, 4).toString("latin1") === "PNG") return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let i = 2; i < bytes.length - 9; ) {
      if (bytes[i] !== 0xff) return null;
      const marker = bytes[i + 1];
      // A start-of-frame marker holds the size: height first, then width.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) };
      i += 2 + bytes.readUInt16BE(i + 2);
    }
  }
  return null;
}

async function fetchPage(request: APIRequestContext, path: string): Promise<string> {
  const response = await request.get(withBase(path));
  expect(response.status(), path).toBe(200);
  return response.text();
}

test.describe("page heads", () => {
  test.skip(({ isMobile }) => isMobile, "The HTML is the same at every width");

  for (const sample of SAMPLES) {
    test(`${sample.name}: title, description, canonical, icons, Open Graph and X card`, async ({ request }) => {
      const head = readHead(await fetchPage(request, sample.path));
      expect(head.lang).toBe("en");
      expect(head.viewport).toBe("width=device-width, initial-scale=1");
      expect(head.themeColor).toMatch(/^#[0-9a-f]{6}$/i);

      // Sized to show whole in search results: a title of 50 to 60 characters and a description of 100 to 160.
      expect(head.title.length, head.title).toBeGreaterThanOrEqual(50);
      expect(head.title.length, head.title).toBeLessThanOrEqual(60);
      expect(head.description?.length ?? 0, head.description ?? "").toBeGreaterThanOrEqual(100);
      expect(head.description?.length ?? 0, head.description ?? "").toBeLessThanOrEqual(160);

      // One absolute address, the page's own, without a trailing slash.
      expect(head.canonical).toMatch(/^https?:\/\//);
      expect(local(head.canonical!)).toBe(withBase(sample.path));
      if (sample.path !== ROUTES.home) expect(head.canonical).not.toMatch(/\/$/);

      expect(head.icon).toBe(withBase("/favicon.svg"));
      expect(head.appleTouchIcon).toBe(withBase("/apple-touch-icon.png"));
      expect(head.manifest).toBe(withBase("/manifest.webmanifest"));

      expect(head.og["og:title"]).toBe(head.title);
      expect(head.og["og:description"]).toBe(head.description);
      expect(head.og["og:url"]).toBe(head.canonical);
      expect(head.og["og:type"]).toMatch(/^(website|article)$/);
      expect(head.og["og:site_name"]).toBeTruthy();
      expect(head.og["og:image"]).toMatch(/^https?:\/\/.+\.(png|jpg)$/);
      expect(head.og["og:image:width"]).toBe("1200");
      expect(head.og["og:image:height"]).toBe("630");
      expect(head.og["og:image:alt"]?.length ?? 0).toBeGreaterThan(10);
      expect(head.twitter["twitter:card"]).toBe("summary_large_image");
      expect(head.twitter["twitter:image"]).toBe(head.og["og:image"]);
      expect(head.twitter["twitter:image:alt"]).toBe(head.og["og:image:alt"]);
    });
  }

  test("each share picture exists, as 1200 × 630 in the type the page names", async ({ request }) => {
    const seen = new Set<string>();
    for (const sample of SAMPLES) {
      const head = readHead(await fetchPage(request, sample.path));
      const image = head.og["og:image"]!;
      if (seen.has(image)) continue;
      seen.add(image);
      const response = await request.get(local(image));
      expect(response.status(), image).toBe(200);
      expect(response.headers()["content-type"], image).toBe(head.og["og:image:type"]);
      expect(imageSize(await response.body()), image).toEqual({ width: 1200, height: 630 });
    }
    // A demo has its own picture; the other pages share their section's.
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });

  test("the web manifest parses, and its icons load", async ({ request }) => {
    const response = await request.get(withBase("/manifest.webmanifest"));
    expect(response.status()).toBe(200);
    const manifest = (await response.json()) as { name: string; short_name: string; icons: { src: string; sizes: string; purpose?: string }[] };
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    for (const icon of [...manifest.icons.map((i) => i.src), "apple-touch-icon.png", "favicon.ico"]) {
      expect((await request.get(withBase(`/${icon}`))).status(), icon).toBe(200);
    }
  });

  test("every page in the sitemap answers 200 and names itself as canonical, with its own title and description", async ({ request }) => {
    test.setTimeout(600_000);
    const xml = await (await request.get(withBase("/sitemap.xml"))).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
    expect(locs.length).toBeGreaterThan(300);
    expect(new Set(locs).size).toBe(locs.length);
    const problems: string[] = [];
    const titles = new Map<string, string>();
    const descriptions = new Map<string, string>();
    const queue = [...locs];
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let loc = queue.shift(); loc; loc = queue.shift()) {
          const response = await request.get(local(loc));
          if (response.status() !== 200) {
            problems.push(`${loc}: ${response.status()}`);
            continue;
          }
          const html = await response.text();
          const head = readHead(html);
          if (head.canonical !== loc) problems.push(`${loc}: canonical ${head.canonical}`);
          if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) problems.push(`${loc}: ${(html.match(/<h1[\s>]/g) ?? []).length} h1`);
          // A few chart types have long names, which their settings pages carry.
          if (head.title.length < 45 || head.title.length > 70) problems.push(`${loc}: title of ${head.title.length} characters`);
          // A stop too many, or the same words said twice, reads as if nobody wrote it.
          const sentences = (head.description ?? "").split(/(?<=[.?!])\s+/);
          if (/\.\./.test(head.description ?? "") || new Set(sentences).size < sentences.length) problems.push(`${loc}: ${head.description}`);
          const length = head.description?.length ?? 0;
          if (length < 100 || length > 160) problems.push(`${loc}: description of ${length} characters`);
          if (titles.has(head.title)) problems.push(`${loc}: same title as ${titles.get(head.title)}`);
          if (head.description && descriptions.has(head.description)) problems.push(`${loc}: same description as ${descriptions.get(head.description)}`);
          titles.set(head.title, loc);
          if (head.description) descriptions.set(head.description, loc);
        }
      }),
    );
    expect(problems).toEqual([]);
  });
});

test.describe("headings and content without JavaScript", () => {
  test.skip(({ isMobile }) => isMobile, "The HTML is the same at every width");

  for (const sample of SAMPLES) {
    test(`${sample.name}: one h1, headings in order, and images and links with names`, async ({ page }) => {
      await page.goto(withBase(sample.path));
      const outline = await page.evaluate(() => {
        // The main content's outline. A section's sidebar comes before it, with headings of its own for its groups.
        const levels = [...document.querySelectorAll("main :is(h1, h2, h3, h4, h5, h6)")].map((h) => Number(h.tagName[1]));
        const skips = levels.filter((level, i) => i > 0 && level > levels[i - 1] + 1).length;
        const unnamedImages = [...document.querySelectorAll("img:not([alt])")].map((img) => img.getAttribute("src"));
        const unnamedLinks = [...document.querySelectorAll("a[href]")]
          .filter((a) => !(a.textContent ?? "").trim() && !a.getAttribute("aria-label") && !a.querySelector("img[alt]:not([alt=''])"))
          .map((a) => a.getAttribute("href"));
        return { h1: document.querySelectorAll("h1").length, first: levels[0], skips, unnamedImages, unnamedLinks };
      });
      expect(outline.h1).toBe(1);
      expect(outline.first).toBe(1);
      expect(outline.skips).toBe(0);
      expect(outline.unnamedImages).toEqual([]);
      expect(outline.unnamedLinks).toEqual([]);
    });
  }

  test("the home page's story is in its HTML: chapters, copy and quotations", async ({ page }) => {
    await page.goto(withBase(ROUTES.showcase));
    const story = await page.evaluate(() => ({
      h1: document.querySelector("h1")?.textContent?.trim() ?? "",
      h2: [...document.querySelectorAll("main h2")].map((h) => h.textContent?.trim() ?? ""),
      quotes: [...document.querySelectorAll("main blockquote")].map((q) => q.textContent?.trim() ?? ""),
      text: document.querySelector("main")?.textContent?.replace(/\s+/g, " ").length ?? 0,
    }));
    expect(story.h1.length).toBeGreaterThan(5);
    expect(story.h2.length).toBeGreaterThanOrEqual(2);
    for (const heading of story.h2) expect(heading.length).toBeGreaterThan(3);
    expect(story.quotes.length).toBeGreaterThanOrEqual(1);
    for (const quote of story.quotes) expect(quote.length).toBeGreaterThan(10);
    expect(story.text).toBeGreaterThan(3000);
  });
});

test.describe("skip link", () => {
  test.use({ javaScriptEnabled: true });

  test("is the first stop for the keyboard, and moves focus to the main content", async ({ page, isMobile }) => {
    test.skip(isMobile, "Phones have no Tab key");
    await page.goto(withBase(chartHref({ slug: "column-chart" })));
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });
});
