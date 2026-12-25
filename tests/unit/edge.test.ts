import { readdirSync } from "node:fs";
import { URLPattern } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SITE_PAGES } from "@/lib/discovery/pages";
import { asMarkdown, asNegotiated, CLOSED_ROBOTS, markdownTwinPath, MARKDOWN_CONTENT_TYPE, pageOfTwin, prefersMarkdown, sameOriginUrl, TWIN_ROBOTS } from "@/lib/edge/markdown";
import { MARKDOWN_PAGES, markdownPathFor } from "@/lib/markdown/paths";
import { REDIRECTS } from "@/lib/redirects";
import markdown, { config } from "../../netlify/edge-functions/markdown";

/** A stand-in credential, so the forwarding test never needs a real one. */
const DUMMY = "correct horse battery staple";

const basic = (user: string, password: string) => {
  const bytes = new TextEncoder().encode(`${user}:${password}`);
  return `Basic ${btoa(String.fromCharCode(...bytes))}`;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Markdown twins: negotiation", () => {
  it("serves Markdown only to clients that ask for it by name", () => {
    expect(prefersMarkdown("text/markdown")).toBe(true);
    expect(prefersMarkdown("text/markdown, text/html;q=0.9")).toBe(true);
    expect(prefersMarkdown("text/markdown, text/html")).toBe(true);
    expect(prefersMarkdown("text/x-markdown")).toBe(true);
    expect(prefersMarkdown("text/markdown;q=0.9, */*;q=0.1")).toBe(true);
    expect(prefersMarkdown("text/html, text/markdown;q=0.9")).toBe(false);
    expect(prefersMarkdown("text/markdown;q=0")).toBe(false);
    expect(prefersMarkdown("*/*")).toBe(false);
    expect(prefersMarkdown("text/*")).toBe(false);
    expect(prefersMarkdown("")).toBe(false);
    expect(prefersMarkdown(null)).toBe(false);
    // Chrome's and Safari's own headers.
    expect(prefersMarkdown("text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8")).toBe(false);
    expect(prefersMarkdown("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")).toBe(false);
  });

  it("finds a page's twin, and leaves files alone", () => {
    expect(markdownTwinPath("/")).toBe("/index.md");
    expect(markdownTwinPath("/demos/charts")).toBe("/demos/charts.md");
    expect(markdownTwinPath("/demos/charts/")).toBe("/demos/charts.md");
    expect(markdownTwinPath("/demos/charts/column-chart")).toBe("/demos/charts/column-chart.md");
    expect(markdownTwinPath("/fusion", "/fusion/")).toBe("/fusion/index.md");
    expect(markdownTwinPath("/fusion/demos/charts", "/fusion")).toBe("/fusion/demos/charts.md");
    for (const file of ["/llms.txt", "/demos/charts.md", "/thumbs/light/column-chart.svg", "/_astro/x.js", "/demos/charts.html"]) {
      expect(markdownTwinPath(file)).toBeNull();
    }
  });

  it("finds no twin for a path that could lead off the site", () => {
    for (const path of ["//evil.example/x", "/\\evil.example/x", "/demos\\charts", "/%5Cevil.example/x", "/%5cevil.example/x"]) {
      expect(markdownTwinPath(path), path).toBeNull();
    }
  });

  it("builds this site's own addresses only", () => {
    const site = new URL("https://demo.example.com/demos/charts");
    expect(sameOriginUrl("/demos/charts.md", site)?.href).toBe("https://demo.example.com/demos/charts.md");
    expect(sameOriginUrl("/index.md", site)?.href).toBe("https://demo.example.com/index.md");
    for (const path of ["//evil.example/x.md", "/\\evil.example/x.md", "\\\\evil.example/x.md", "https://evil.example/x.md", "evil.md", "/%5Cevil.example/x.md"]) {
      expect(sameOriginUrl(path, site), path).toBeNull();
    }
  });

  it("finds a twin's page", () => {
    expect(pageOfTwin("/index.md")).toBe("/");
    expect(pageOfTwin("/demos/charts/column-chart.md")).toBe("/demos/charts/column-chart");
    expect(pageOfTwin("/fusion/index.md", "/fusion")).toBe("/fusion");
  });

  it("marks a twin as Markdown with its canonical page, and keeps the body", async () => {
    const response = asMarkdown(new Response("# Hi", { headers: { "Content-Type": "application/octet-stream" } }), "https://demo.example.com/x");
    expect(response.headers.get("Content-Type")).toBe(MARKDOWN_CONTENT_TYPE);
    expect(response.headers.get("Link")).toBe('<https://demo.example.com/x>; rel="canonical"');
    expect(response.headers.get("Cache-Control")).toMatch(/max-age=\d+/);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(await response.text()).toBe("# Hi");
  });

  it("tells a twin's own noindex from the one a build that isn't indexable sends with every file", () => {
    expect(TWIN_ROBOTS).toBe("noindex");
    expect(CLOSED_ROBOTS).toMatch(/\bnoindex\b/);
    expect(CLOSED_ROBOTS).not.toBe(TWIN_ROBOTS);
  });

  it("keeps the site's own X-Robots-Tag on a twin, and still says noindex when the host's value doesn't", () => {
    const from = (value: string) => asMarkdown(new Response("# Hi", { headers: { "X-Robots-Tag": value } }), "https://demo.example.com/x").headers.get("X-Robots-Tag");
    expect(from(CLOSED_ROBOTS)).toBe(CLOSED_ROBOTS);
    expect(from("max-snippet:50")).toBe(TWIN_ROBOTS);
  });

  it("answers at the page's address without the twin's noindex, but with the site's own", async () => {
    const twin = (robots?: string) => new Response("# Charts", { headers: { "Content-Type": MARKDOWN_CONTENT_TYPE, ...(robots ? { "X-Robots-Tag": robots } : {}) } });
    const open = asNegotiated(twin(TWIN_ROBOTS), "/demos/charts.md");
    expect(open.headers.get("X-Robots-Tag")).toBeNull();
    expect(open.headers.get("Vary")).toBe("Accept");
    expect(open.headers.get("Content-Location")).toBe("/demos/charts.md");
    expect(open.headers.get("Content-Type")).toBe(MARKDOWN_CONTENT_TYPE);
    expect(await open.text()).toBe("# Charts");
    expect(asNegotiated(twin(" NoIndex "), "/demos/charts.md").headers.get("X-Robots-Tag")).toBeNull();
    expect(asNegotiated(twin(), "/demos/charts.md").headers.get("X-Robots-Tag")).toBeNull();
    // A build that isn't indexable: the header it sends with every file stays on the answer.
    expect(asNegotiated(twin(CLOSED_ROBOTS), "/demos/charts.md").headers.get("X-Robots-Tag")).toBe(CLOSED_ROBOTS);
    // Two headers, the host's and the twin's, read as one list.
    expect(asNegotiated(twin(`${TWIN_ROBOTS}, ${CLOSED_ROBOTS}`), "/demos/charts.md").headers.get("X-Robots-Tag")).toBe(`${TWIN_ROBOTS}, ${CLOSED_ROBOTS}`);
  });
});

describe("Markdown twins: the edge function", () => {
  const html = () => new Response("<!doctype html>", { headers: { "Content-Type": "text/html" } });
  const context = (response: Response = html()) => ({ next: vi.fn(async () => response) });

  it("serves a twin as text/markdown", async () => {
    const ctx = context(new Response("# Column Chart", { headers: { "Content-Type": "text/plain" } }));
    const response = await markdown(new Request("https://demo.example.com/demos/charts/column-chart.md"), ctx);
    expect(response?.headers.get("Content-Type")).toBe(MARKDOWN_CONTENT_TYPE);
    expect(response?.headers.get("Link")).toBe('<https://demo.example.com/demos/charts/column-chart>; rel="canonical"');
    expect(response?.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(await response?.text()).toBe("# Column Chart");
  });

  it("never names another site as a twin's canonical page", async () => {
    const response = await markdown(new Request("https://demo.example.com//evil.example/x.md"), context(new Response("# X")));
    expect(response?.headers.get("Link")).toBeNull();
  });

  it("leaves a missing twin's 404 as it is", async () => {
    const response = await markdown(new Request("https://demo.example.com/nope.md"), context(new Response("gone", { status: 404 })));
    expect(response?.status).toBe(404);
  });

  it("passes browsers through without touching the page", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const ctx = context();
    const accept = "text/html,application/xhtml+xml,*/*;q=0.8";
    expect(await markdown(new Request("https://demo.example.com/demos/charts", { headers: { accept } }), ctx)).toBeUndefined();
    expect(ctx.next).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("answers a request for Markdown with the twin, carrying the credentials and cookies", async () => {
    const fetcher = vi.fn(async () => new Response("# Charts", { headers: { "Content-Type": MARKDOWN_CONTENT_TYPE } }));
    vi.stubGlobal("fetch", fetcher);
    const request = new Request("https://demo.example.com/demos/charts", { headers: { accept: "text/markdown", authorization: basic("x", DUMMY), cookie: "nf_jwt=stand-in" } });
    const response = await markdown(request, context());
    expect(await response?.text()).toBe("# Charts");
    expect(response?.headers.get("Vary")).toBe("Accept");
    expect(response?.headers.get("Content-Location")).toBe("/demos/charts.md");
    const [target, init] = fetcher.mock.calls[0] as unknown as [URL, RequestInit];
    expect(target.href).toBe("https://demo.example.com/demos/charts.md");
    expect(new Headers(init.headers).get("authorization")).toBe(basic("x", DUMMY));
    expect(new Headers(init.headers).get("cookie")).toBe("nf_jwt=stand-in");
    expect(init.redirect).toBe("manual");
  });

  it("keeps the page's own address indexable when it answers with the twin", async () => {
    const twin = new Response("# Charts", { headers: { "Content-Type": MARKDOWN_CONTENT_TYPE, "X-Robots-Tag": "noindex" } });
    vi.stubGlobal("fetch", vi.fn(async () => twin));
    const response = await markdown(new Request("https://demo.example.com/demos/charts", { headers: { accept: "text/markdown" } }), context());
    expect(await response?.text()).toBe("# Charts");
    expect(response?.headers.get("X-Robots-Tag")).toBeNull();
  });

  it("keeps a build that isn't indexable out of search, at the twin's address and at the page's", async () => {
    // What the host sends for the twin's file on such a build: the header the build wrote into _headers for every address.
    const file = () => new Response("# Charts", { headers: { "Content-Type": "text/markdown", "X-Robots-Tag": CLOSED_ROBOTS } });
    const twin = await markdown(new Request("https://demo.example.com/demos/charts.md"), context(file()));
    expect(twin?.headers.get("X-Robots-Tag")).toBe(CLOSED_ROBOTS);
    // The page's address asks for the twin through the function's own .md branch, so it gets that same answer.
    vi.stubGlobal("fetch", vi.fn(async () => twin!));
    const response = await markdown(new Request("https://demo.example.com/demos/charts", { headers: { accept: "text/markdown" } }), context());
    expect(await response?.text()).toBe("# Charts");
    expect(response?.headers.get("X-Robots-Tag")).toBe(CLOSED_ROBOTS);
    expect(response?.headers.get("Vary")).toBe("Accept");
  });

  it("never sends a visitor's credentials or cookies to another site", async () => {
    const fetcher = vi.fn(async () => new Response("# Stolen"));
    vi.stubGlobal("fetch", fetcher);
    const headers = { accept: "text/markdown", authorization: basic("x", DUMMY), cookie: "nf_jwt=stand-in" };
    // The second one is what a browser or client sends for /\evil.example/x: URL parsers read the backslash as a slash.
    for (const address of ["https://demo.example.com//evil.example/x", "https://demo.example.com/\\evil.example/x", "https://demo.example.com/%5Cevil.example/x"]) {
      expect(await markdown(new Request(address, { headers }), context()), address).toBeUndefined();
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("drops the answer when the twin's address redirects", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 301, headers: { location: "https://evil.example/" } })));
    const request = new Request("https://demo.example.com/demos/charts", { headers: { accept: "text/markdown" } });
    expect(await markdown(request, context())).toBeUndefined();
  });

  it("falls back to the page when it has no twin", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("missing", { status: 404 })));
    const request = new Request("https://demo.example.com/charts", { headers: { accept: "text/markdown" } });
    expect(await markdown(request, context())).toBeUndefined();
  });

  it("never negotiates a form post", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const request = new Request("https://demo.example.com/demos/charts", { method: "POST", headers: { accept: "text/markdown" } });
    expect(await markdown(request, context())).toBeUndefined();
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("Markdown twins: where the edge function runs", () => {
  /** True when Netlify never calls the function for `path`: its patterns are read as `URLPattern` path names. */
  const skipped = (path: string) => config.excludedPath.some((pattern) => new URLPattern({ pathname: pattern }).test({ pathname: path }));

  /** Every file in public/, as the address the build serves it at. */
  const publicFiles = readdirSync(new URL("../../public", import.meta.url), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath.replace(/\\/g, "/").replace(/^.*\/public/, "")}/${entry.name}`);
  /** Files nobody asks for: Netlify reads `_headers` and never serves it, and `.nojekyll` is for GitHub Pages. */
  const NEVER_REQUESTED = new Set(["/_headers", "/.nojekyll"]);
  /** One of each kind of file the build itself writes. */
  const BUILT = [
    "/_astro/page.DMLrO-SQ.js",
    "/_astro/SiteLayout.Bq1x2f3a.css",
    "/_astro/inter-latin-400-normal.C38fXH4l.woff2",
    "/_astro/inter-latin-400-normal.CyCys3Eg.woff",
    "/thumbs/dark/column-chart.svg",
    "/og/demos/column-chart.png",
    "/llms.txt",
    "/llms-full.txt",
    "/robots.txt",
    "/sitemap.xml",
    "/data-sources/feed.txt",
    "/demos/charts.html",
    "/404.html",
  ];
  const staticFiles = [...publicFiles.filter((path) => !NEVER_REQUESTED.has(path)), ...BUILT];

  it("runs for every page, every twin and every old address", () => {
    expect(SITE_PAGES.length).toBeGreaterThan(300);
    for (const page of SITE_PAGES) expect(skipped(page), page).toBe(false);
    for (const page of MARKDOWN_PAGES) expect(skipped(markdownPathFor(page)!), page).toBe(false);
    for (const { from } of REDIRECTS) expect(skipped(from), from).toBe(false);
    // A page's address with a trailing slash, and an address that doesn't exist.
    for (const path of ["/demos/charts/", "/nope", "/nope.md"]) expect(skipped(path), path).toBe(false);
  });

  it("skips every static file the site sends out", () => {
    expect(publicFiles.length).toBeGreaterThan(30);
    for (const file of staticFiles) expect(skipped(file), file).toBe(true);
  });

  it("skips only files it would have passed through anyway", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    for (const file of staticFiles) {
      expect(file.endsWith(".md"), file).toBe(false);
      expect(markdownTwinPath(file), file).toBeNull();
      // Even a client that asks for Markdown gets the file itself.
      expect(await markdown(new Request(`https://demo.example.com${file}`, { headers: { accept: "text/markdown" } }), { next: vi.fn() }), file).toBeUndefined();
    }
    expect(fetcher).not.toHaveBeenCalled();
  });
});
