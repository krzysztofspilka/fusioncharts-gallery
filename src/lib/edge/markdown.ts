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
 * The twin a page address would have: /index.md for the home page, the address plus `.md` for the rest. Addresses
 * whose last part has a dot, such as files and twins themselves, have none. `base` is the sub-path the site is built
 * under, such as /fusion.
 */
export function markdownTwinPath(pathname: string, base = "/"): string | null {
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

/** A twin's response with its content type, caching and canonical page set. The body is left as it is. */
export function asMarkdown(response: Response, pageUrl: string): Response {
  const headers = new Headers(response.headers);
  headers.set("Content-Type", MARKDOWN_CONTENT_TYPE);
  headers.set("Cache-Control", TEXT_CACHE_CONTROL);
  headers.set("Link", `<${pageUrl}>; rel="canonical"`);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
