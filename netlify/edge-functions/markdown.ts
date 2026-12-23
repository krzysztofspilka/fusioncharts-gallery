/**
 * Markdown twins on Netlify. A `.md` twin is served as `text/markdown; charset=utf-8`, with a canonical link to its
 * page. A request for a page whose `Accept` header asks for Markdown by name, as some AI agents send, gets the page's
 * twin at the same address, with `Vary: Accept`. Everything else passes through untouched, and so does any page
 * without a twin. The logic lives in src/lib/edge/markdown.ts, with its tests.
 *
 * Netlify's `_headers` can't match a file extension reliably: a rule like `/*.md` may apply to every path. So the
 * content type is set here, where the path is matched by `URLPattern`.
 *
 * Declared inline below. If it ever fails, Netlify skips it and serves
 * the request as if it weren't there.
 */
import { asMarkdown, markdownTwinPath, pageOfTwin, prefersMarkdown } from "../../src/lib/edge/markdown.ts";

interface Context {
  next(): Promise<Response>;
}

export default async function markdown(request: Request, context: Context): Promise<Response | undefined> {
  const url = new URL(request.url);

  if (url.pathname.endsWith(".md")) {
    const response = await context.next();
    return response.ok ? asMarkdown(response, new URL(pageOfTwin(url.pathname), url).href) : response;
  }

  if (request.method !== "GET" && request.method !== "HEAD") return undefined;
  if (!prefersMarkdown(request.headers.get("accept"))) return undefined;
  const twin = markdownTwinPath(url.pathname);
  if (!twin) return undefined;

  // A new request to the twin passes any password protection set on Netlify again, so it carries the same
  // credentials and cookies, then this function's
  // `.md` branch above, which sets the content type.
  const headers = new Headers({ accept: "text/markdown" });
  const authorization = request.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const response = await fetch(new URL(twin, url), { method: request.method, headers });
  if (!response.ok) return undefined;

  const negotiated = new Headers(response.headers);
  negotiated.set("Vary", "Accept");
  negotiated.set("Content-Location", twin);
  return new Response(response.body, { status: response.status, headers: negotiated });
}

export const config = {
  path: "/*",
  // Files that never have a twin and never ask for one: the bundles, tile pictures, data and other static files.
  excludedPath: ["/_astro/*", "/thumbs/*", "/data/*", "/*.js", "/*.css", "/*.svg", "/*.png", "/*.json", "/*.txt", "/*.xml", "/*.ico"],
  onError: "bypass",
};
