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
import { asMarkdown, markdownTwinPath, pageOfTwin, prefersMarkdown, sameOriginUrl } from "../../src/lib/edge/markdown.ts";

interface Context {
  next(): Promise<Response>;
}

export default async function markdown(request: Request, context: Context): Promise<Response | undefined> {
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

  const negotiated = new Headers(response.headers);
  negotiated.set("Vary", "Accept");
  negotiated.set("Content-Location", twin);
  // The twin's noindex is for the .md address. This answer is at the page's own address, which stays indexable.
  negotiated.delete("X-Robots-Tag");
  return new Response(response.body, { status: response.status, headers: negotiated });
}

export const config = {
  path: "/*",
  // Files that never have a twin and never ask for one: the bundles, tile pictures, data and other static files.
  excludedPath: ["/_astro/*", "/thumbs/*", "/data/*", "/*.js", "/*.css", "/*.svg", "/*.png", "/*.json", "/*.txt", "/*.xml", "/*.ico"],
  onError: "bypass",
};
