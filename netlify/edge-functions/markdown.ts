/**
 * Markdown twins on Netlify. A `.md` twin is served as `text/markdown; charset=utf-8`, with a canonical link to its
 * page and `X-Robots-Tag: noindex`, so search results show the page instead. A request for a page whose `Accept`
 * header asks for Markdown by name, as some AI agents send, gets the page's twin at the same address, with
 * `Vary: Accept`. Everything else passes through untouched, and so does any page without a twin. The logic lives in
 * src/lib/edge/markdown.ts, with its tests.
 *
 * Netlify's `_headers` can't match a file extension reliably: a rule like `/*.md` may apply to every path. So the
 * content type is set here, where the path is matched by `URLPattern`.
 *
 * Declared inline below. If it ever fails, Netlify skips it and serves
 * the request as if it weren't there.
 */
import { asMarkdown, asNegotiated, markdownTwinPath, pageOfTwin, prefersMarkdown, sameOriginUrl } from "../../src/lib/edge/markdown.ts";

interface Context {
  next(): Promise<Response>;
}

export default async function markdown(request: Request, context: Context): Promise<Response | undefined> {
  // It assumes the site is served from the root of its domain: under a sub-path (SITE_BASE), `pageOfTwin` and `markdownTwinPath` would need that base.
  const url = new URL(request.url);

  if (url.pathname.endsWith(".md")) {
    const response = await context.next();
    const page = sameOriginUrl(pageOfTwin(url.pathname), url);
    return response.ok && page ? asMarkdown(response, page.href) : response;
  }

  if (request.method !== "GET" && request.method !== "HEAD") return undefined;
  if (!prefersMarkdown(request.headers.get("accept"))) return undefined;
  const twin = markdownTwinPath(url.pathname);
  // A path such as //evil.example/x would make the twin's address another site's. Only this site's own address
  // ever gets the request, and with it the visitor's credentials.
  const target = twin ? sameOriginUrl(twin, url) : null;
  if (!twin || !target) return undefined;

  // A new request to the twin passes any password protection set on Netlify again, so it carries the same
  // credentials and cookies, then this function's `.md` branch above, which sets the content type. It never follows
  // a redirect, so the credentials can't be carried anywhere else.
  const headers = new Headers({ accept: "text/markdown" });
  const authorization = request.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const response = await fetch(target, { method: request.method, headers, redirect: "manual" });
  if (!response.ok) return undefined;

  // The answer is at the page's own address, so the twin's noindex goes. A build that isn't indexable keeps its own.
  return asNegotiated(response, twin);
}

export const config = {
  path: "/*",
  // Where the function never runs: files that have no twin and never ask for one. A page's address has no extension,
  // and a twin's ends in .md, so every other extension is a static file. A new kind of file in public/ needs a pattern
  // here, and tests/unit/edge.test.ts says so.
  excludedPath: [
    // Folders of bundles, fonts, tile pictures, data, share pictures and logos.
    "/_astro/*",
    "/thumbs/*",
    "/data/*",
    "/og/*",
    "/brand/*",
    // The example projects that run on the Integrations pages.
    "/integrations/live/*",
    // Code and styles.
    "/*.js",
    "/*.css",
    // Pictures and fonts.
    "/*.svg",
    "/*.png",
    "/*.jpg",
    "/*.jpeg",
    "/*.gif",
    "/*.webp",
    "/*.avif",
    "/*.ico",
    "/*.woff",
    "/*.woff2",
    // Data and text files, the sample feed included.
    "/*.json",
    "/*.txt",
    "/*.xml",
    "/*.webmanifest",
    "/*.gz",
    // A page asked for by its file name: it has no twin under that name.
    "/*.html",
  ],
  onError: "bypass",
};
