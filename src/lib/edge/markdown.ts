/**
 * Markdown twins at the edge, behind `netlify/edge-functions/markdown.ts`. Plain TypeScript with no imports, so the
 * edge function and Vitest share it.
 *
 * Two jobs. A `.md` twin is served as `text/markdown; charset=utf-8`, with a canonical link to its page. And a client
 * that asks for Markdown in its `Accept` header, as some AI agents do, gets the twin at the page's own address.
 * Everything else passes through untouched: browsers never ask for Markdown.
 */

export const MARKDOWN_CONTENT_TYPE = "text/markdown; charset=utf-8";

/** Twins change only when the site is rebuilt. Five minutes keeps repeat fetches cheap and a new deploy quick to show. */
const TEXT_CACHE_CONTROL = "public, max-age=300, must-revalidate";

const MARKDOWN_TYPES = new Set(["text/markdown", "text/x-markdown"]);

/** What a twin tells search engines: leave the `.md` address out, since its page is the one to show. */
export const TWIN_ROBOTS = "noindex";

/**
 * What every file of a build that isn't indexable tells them. The build writes it into `_headers` for all addresses
 * (`netlify-build.ts`). It differs from the twin's own value on purpose, so the two can be told apart.
 */
export const CLOSED_ROBOTS = "noindex, nofollow";

interface Range {
  type: string;
  q: number;
}

function ranges(accept: string): Range[] {
  return accept
    .split(",")
    .map((part) => {
      const [type, ...params] = part.trim().toLowerCase().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const value = q ? Number(q.slice(2)) : 1;
      return { type: type.trim(), q: Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0 };
    })
    .filter((range) => range.type.includes("/"));
}

/** The quality a list of ranges gives a media type, from the most specific range that matches it, as RFC 9110 says. */
function qualityOf(list: Range[], type: string): number {
  const [major] = type.split("/");
  const exact = list.find((r) => r.type === type);
  if (exact) return exact.q;
  const family = list.find((r) => r.type === `${major}/*`);
  if (family) return family.q;
  return list.find((r) => r.type === "*/*")?.q ?? 0;
}

/**
 * True when an `Accept` header asks for Markdown by name, at least as strongly as for HTML. Wildcards alone never
 * count, so "any type" and every browser's header get HTML. `text/markdown, text/html` gets Markdown, the client's
 * first choice; `text/html, text/markdown;q=0.9` gets HTML.
 */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const list = ranges(accept);
  const markdown = Math.max(0, ...list.filter((r) => MARKDOWN_TYPES.has(r.type)).map((r) => r.q));
  return markdown > 0 && markdown >= qualityOf(list, "text/html");
}

const trim = (path: string) => path.replace(/\/+$/, "") || "/";

/**
 * True for a path that could be read as another host: `//evil.example/x` is protocol-relative, a backslash counts as a
 * slash in web addresses, and some servers decode `%5C` into one. No page of the site has an address like that.
 */
const leavesSite = (path: string) => path.startsWith("//") || /\\|%5c/i.test(path);

/**
 * The full address of `path` on the request's own site, or null when the path would lead to any other origin. Only an
 * address from here may receive the visitor's cookies or credentials.
 */
export function sameOriginUrl(path: string, requestUrl: URL): URL | null {
  if (!path.startsWith("/") || leavesSite(path)) return null;
  let target: URL;
  try {
    target = new URL(path, requestUrl);
  } catch {
    return null;
  }
  return target.origin === requestUrl.origin ? target : null;
}

/**
 * The twin a page address would have: /index.md for the home page, the address plus `.md` for the rest. Addresses
 * whose last part has a dot, such as files and twins themselves, have none, and neither has a path that could lead
 * off the site. `base` is the sub-path the site is built under, such as /fusion.
 */
export function markdownTwinPath(pathname: string, base = "/"): string | null {
  if (leavesSite(pathname)) return null;
  const root = trim(base);
  const path = trim(pathname);
  if (path === root) return root === "/" ? "/index.md" : `${root}/index.md`;
  const last = path.slice(path.lastIndexOf("/") + 1);
  return last.includes(".") ? null : `${path}.md`;
}

/** The page a twin belongs to, for its canonical link: /index.md gives the home page, /x.md gives /x. */
export function pageOfTwin(pathname: string, base = "/"): string {
  const root = trim(base);
  const home = root === "/" ? "/index.md" : `${root}/index.md`;
  if (pathname === home) return root;
  return pathname.replace(/\.md$/, "");
}

/**
 * A twin's response with its content type, caching and canonical page set. The body is left as it is. Search engines
 * are asked to leave the twin itself out of their results: its page is the one to show, as the canonical link says.
 * When the host already says noindex for the whole site, as a build that isn't indexable does, its value stays.
 */
export function asMarkdown(response: Response, pageUrl: string): Response {
  const headers = new Headers(response.headers);
  headers.set("Content-Type", MARKDOWN_CONTENT_TYPE);
  headers.set("Cache-Control", TEXT_CACHE_CONTROL);
  headers.set("Link", `<${pageUrl}>; rel="canonical"`);
  if (!/\bnoindex\b/i.test(headers.get("X-Robots-Tag") ?? "")) headers.set("X-Robots-Tag", TWIN_ROBOTS);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/**
 * A twin's response as the answer at its page's own address, for a client that asked for Markdown there. The twin's
 * own noindex goes, since it is for the `.md` address and the page stays indexable. Any other `X-Robots-Tag` is the
 * site's own, sent with every file of a build that isn't indexable, so it stays and the answer is kept out too.
 */
export function asNegotiated(response: Response, twinPath: string): Response {
  const headers = new Headers(response.headers);
  headers.set("Vary", "Accept");
  headers.set("Content-Location", twinPath);
  if (headers.get("X-Robots-Tag")?.trim().toLowerCase() === TWIN_ROBOTS) headers.delete("X-Robots-Tag");
  return new Response(response.body, { status: response.status, headers });
}
