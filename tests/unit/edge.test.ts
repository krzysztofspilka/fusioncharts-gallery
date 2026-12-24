import { afterEach, describe, expect, it, vi } from "vitest";
import { asMarkdown, markdownTwinPath, MARKDOWN_CONTENT_TYPE, pageOfTwin, prefersMarkdown, sameOriginUrl } from "@/lib/edge/markdown";
import markdown from "../../netlify/edge-functions/markdown";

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
