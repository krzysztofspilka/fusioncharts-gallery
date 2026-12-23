import { afterEach, describe, expect, it, vi } from "vitest";
import { asMarkdown, markdownTwinPath, MARKDOWN_CONTENT_TYPE, pageOfTwin, prefersMarkdown } from "@/lib/edge/markdown";
import { basicPassword, constantTimeEqual, GATE_REALM, isAuthorised, sha256Hex, unauthorised } from "@/lib/edge/site-gate";
import siteGate from "../../netlify/edge-functions/site-gate";
import markdown from "../../netlify/edge-functions/markdown";

/** A stand-in password and its SHA-256. The site's real password never appears in tests. */
const DUMMY = "correct horse battery staple";
const DUMMY_SHA256 = "c4bbcb1fbec99d65bf59d85c8cb62ee2db963f0fe106f483d9afa73bd4e39a8a";

const basic = (user: string, password: string) => {
  const bytes = new TextEncoder().encode(`${user}:${password}`);
  return `Basic ${btoa(String.fromCharCode(...bytes))}`;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("site gate: the check", () => {
  it("hashes with SHA-256", async () => {
    expect(await sha256Hex(DUMMY)).toBe(DUMMY_SHA256);
  });

  it("reads the password from Basic credentials, whatever the user name", () => {
    expect(basicPassword(basic("anyone", DUMMY))).toBe(DUMMY);
    expect(basicPassword(basic("", DUMMY))).toBe(DUMMY);
    expect(basicPassword(basic("me", "a:b:c"))).toBe("a:b:c");
    expect(basicPassword(basic("me", "zażółć"))).toBe("zażółć");
    expect(basicPassword(`basic ${btoa(`x:${DUMMY}`)}`)).toBe(DUMMY);
  });

  it("refuses missing or malformed credentials", () => {
    for (const header of [null, "", "Bearer abc", "Basic", "Basic !!!", `Basic ${btoa("no-colon")}`, "Basic //8="]) {
      expect(basicPassword(header)).toBeNull();
    }
  });

  it("lets in the right password, and nothing else", async () => {
    expect(await isAuthorised(basic("x", DUMMY), DUMMY)).toBe(true);
    expect(await isAuthorised(basic("someone else", DUMMY), DUMMY)).toBe(true);
    expect(await isAuthorised(basic("x", `${DUMMY} `), DUMMY)).toBe(false);
    expect(await isAuthorised(basic("x", ""), DUMMY)).toBe(false);
    expect(await isAuthorised(null, DUMMY)).toBe(false);
  });

  it("lets nobody in without SITE_PASSWORD", async () => {
    expect(await isAuthorised(basic("x", DUMMY), undefined)).toBe(false);
    expect(await isAuthorised(basic("x", ""), "")).toBe(false);
  });

  it("compares digests in full", () => {
    expect(constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true);
    expect(constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false);
    expect(constantTimeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3]))).toBe(false);
  });

  it("answers 401 with the Basic challenge and a short plain page", async () => {
    const response = unauthorised();
    expect(response.status).toBe(401);
    expect(response.headers.get("WWW-Authenticate")).toBe(`Basic realm="${GATE_REALM}", charset="UTF-8"`);
    expect(GATE_REALM).toBe("FusionCharts demo");
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.text()).length).toBeLessThan(200);
  });
});

describe("site gate: the edge function", () => {
  const request = (authorization?: string) => new Request("https://demo.example.com/demos/charts", { headers: authorization ? { authorization } : {} });

  it("passes the right password through untouched, and stops the rest", async () => {
    vi.stubGlobal("Netlify", { env: { get: (name: string) => (name === "SITE_PASSWORD" ? DUMMY : undefined) } });
    expect(await siteGate(request(basic("anyone", DUMMY)))).toBeUndefined();
    expect((await siteGate(request(basic("anyone", "wrong"))))?.status).toBe(401);
    expect((await siteGate(request()))?.status).toBe(401);
  });

  it("lets nobody in when SITE_PASSWORD is missing or empty", async () => {
    vi.stubGlobal("Netlify", { env: { get: () => "" } });
    expect((await siteGate(request(basic("anyone", DUMMY))))?.status).toBe(401);
    vi.stubGlobal("Netlify", { env: { get: () => undefined } });
    expect((await siteGate(request(basic("anyone", DUMMY))))?.status).toBe(401);
  });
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
    expect(await response?.text()).toBe("# Column Chart");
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

  it("answers a request for Markdown with the twin, carrying the credentials", async () => {
    const fetcher = vi.fn(async () => new Response("# Charts", { headers: { "Content-Type": MARKDOWN_CONTENT_TYPE } }));
    vi.stubGlobal("fetch", fetcher);
    const request = new Request("https://demo.example.com/demos/charts", { headers: { accept: "text/markdown", authorization: basic("x", DUMMY) } });
    const response = await markdown(request, context());
    expect(await response?.text()).toBe("# Charts");
    expect(response?.headers.get("Vary")).toBe("Accept");
    expect(response?.headers.get("Content-Location")).toBe("/demos/charts.md");
    const [target, init] = fetcher.mock.calls[0] as unknown as [URL, RequestInit];
    expect(target.href).toBe("https://demo.example.com/demos/charts.md");
    expect(new Headers(init.headers).get("authorization")).toBe(basic("x", DUMMY));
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
