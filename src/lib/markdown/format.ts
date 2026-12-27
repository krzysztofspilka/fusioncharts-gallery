import { aboutTitle, type About, type AboutKind } from "@/lib/about";
import { markdownPathFor } from "@/lib/markdown/paths";

/**
 * The building blocks every Markdown twin shares: front matter, links, tables and fenced blocks. Twins are plain
 * CommonMark with GitHub tables, with no HTML, so they read cleanly in any viewer and in an AI agent's context.
 */

/** What a twin needs from the site it is written for: absolute addresses, and the date it was built. */
export interface MarkdownSite {
  /** The absolute address of a page or file of this site, from its path without the base. */
  url: (path: string) => string;
  /** The build date, as YYYY-MM-DD. */
  updated: string;
}

/** The kind of page a twin stands for, named in its front matter. */
type TwinType = "home" | "chart-demo" | "stock-demo" | "map-example" | "dashboard" | "gallery" | "map-explorer" | "tool" | "landing" | "docs";

export interface TwinHead {
  title: string;
  description: string;
  /** The page's own path, without the base: the twin's `url` is its canonical HTML page. */
  path: string;
  type: TwinType;
}

/** Twins go out as Markdown in UTF-8, in dev and from every static host that reads `public/_headers`. */
const MARKDOWN_CONTENT_TYPE = "text/markdown; charset=utf-8";

export function markdownResponse(body: string): Response {
  return new Response(body, { headers: { "Content-Type": MARKDOWN_CONTENT_TYPE } });
}

/** YAML front matter. Every value is a double-quoted string, so a colon or a quote in a title stays valid YAML. */
function frontMatter(head: TwinHead, site: MarkdownSite): string {
  const field = (key: string, value: string) => `${key}: ${JSON.stringify(value)}`;
  return [
    "---",
    field("title", head.title),
    field("description", head.description),
    field("url", site.url(head.path)),
    field("type", head.type),
    field("updated", site.updated),
    "---",
  ].join("\n");
}

/**
 * A whole twin: front matter, the H1 and a link to its HTML page, then its sections. Each section is a list of lines;
 * empty sections drop out, and sections are separated by one blank line.
 */
export function twin(head: TwinHead, site: MarkdownSite, lead: string[], sections: string[][]): string {
  const top = [`# ${head.title}`, "", ...lead];
  return [frontMatter(head, site), top, ...sections]
    .filter((s) => (Array.isArray(s) ? s.length > 0 : true))
    .map((s) => (Array.isArray(s) ? s.join("\n") : s))
    .join("\n\n")
    .concat("\n");
}

/** Text that sits inside a link's square brackets or a table cell, with the characters that would end it escaped. */
export function inline(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/([[\]|*_`<>])/g, "\\$1").replace(/\s*\n\s*/g, " ");
}

export function link(text: string, url: string): string {
  return `[${inline(text)}](${url.replace(/ /g, "%20").replace(/\)/g, "%29")})`;
}

/** A link to a page's twin, falling back to the page itself for a page without one. */
export function twinLink(text: string, path: string, site: MarkdownSite): string {
  return link(text, site.url(markdownPathFor(path) ?? path));
}

/** One list item for an item on an overview: its twin, its blurb and its HTML page. */
export function itemLine(title: string, blurb: string, path: string, site: MarkdownSite): string {
  return `- ${twinLink(title, path, site)}: ${inline(blurb)} (${link("page", site.url(path))})`;
}

export function heading(level: 2 | 3, text: string): string {
  return `${"#".repeat(level)} ${text}`;
}

export function section(title: string, ...lines: string[]): string[] {
  return [heading(2, title), "", ...lines];
}

/** The text under a data source's or an integration's demo, as `ExampleText.astro` lays it out. */
export function aboutSection(kind: AboutKind, about: About): string[] {
  return [...section(aboutTitle(kind), about.what, "", about.gain, ""), ...section("Where it works best", ...points(about.bestFor))];
}

/** Points written as "Name: what it is", with the name in bold. */
export const points = (list: readonly string[]): string[] => list.map((point) => `- ${point.replace(/^([^:]+): /, "**$1:** ")}`);

/** A fenced block whose fence is longer than any run of backticks inside it, so nested fences stay inside. */
export function fence(lang: string, code: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const marks = "`".repeat(longest + 1);
  return [`${marks}${lang}`, code.replace(/\s+$/, ""), marks].join("\n");
}

/**
 * A GitHub table of Markdown cells. A pipe or a newline can't break a row; anything else in a cell is Markdown, so plain
 * text from data goes through `inline` first.
 */
export function table(head: string[], rows: string[][]): string {
  const cells = (row: string[]) => `| ${row.map((c) => c.replace(/(?<!\\)\|/g, "\\|").replace(/\s*\n\s*/g, " ") || " ").join(" | ")} |`;
  return [cells(head), `| ${head.map(() => "---").join(" | ")} |`, ...rows.map(cells)].join("\n");
}

const LONG_LIST = 8;
const KEPT_ITEMS = 3;
const LONG_TEXT = 200;
const KEPT_TEXT = 80;

/** A copy of `value` with long lists cut to their first items and long strings to their start; `cut` collects the lists that were cut. */
function shapeOf(value: unknown, path: string, cut: { path: string; count: number }[]): unknown {
  if (Array.isArray(value)) {
    if (value.length > LONG_LIST) cut.push({ path, count: value.length });
    const kept = value.length > LONG_LIST ? value.slice(0, KEPT_ITEMS) : value;
    return kept.map((item, i) => shapeOf(item, `${path}[${i}]`, cut));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shapeOf(v, path ? `${path}.${k}` : k, cut)]));
  }
  if (typeof value === "string" && value.length > LONG_TEXT) return `${value.slice(0, KEPT_TEXT)}… (${value.length} characters)`;
  return value;
}

/** Widest line, in characters, that an object or list with nothing nested inside it is kept on. */
const ONE_LINE = 160;

/** JSON with each small object or list on one line, such as one data item, and everything larger set out over several. */
export function prettyJson(value: unknown, depth = 0): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  const list = Array.isArray(value);
  const entries: [string, unknown][] = list ? value.map((v, i) => [String(i), v]) : Object.entries(value);
  if (!entries.length) return list ? "[]" : "{}";
  const pad = "  ".repeat(depth + 1);
  const flat = entries.every(([, v]) => v === null || typeof v !== "object");
  if (flat) {
    const items = entries.map(([k, v]) => (list ? JSON.stringify(v) : `${JSON.stringify(k)}: ${JSON.stringify(v)}`));
    const line = list ? `[${items.join(", ")}]` : `{ ${items.join(", ")} }`;
    if (pad.length + line.length <= ONE_LINE) return line;
  }
  const lines = entries.map(([k, v]) => `${pad}${list ? "" : `${JSON.stringify(k)}: `}${prettyJson(v, depth + 1)}`);
  return [list ? "[" : "{", lines.join(",\n"), `${"  ".repeat(depth)}${list ? "]" : "}"}`].join("\n");
}

interface Compacted {
  json: string;
  /** True when the JSON is a shape, not the whole value. */
  shortened: boolean;
  /** The lists that were cut, with their full length: those on the first item's path only, such as `dataset[0].data`. */
  cut: { path: string; count: number }[];
  /** True when other lists, such as the second series' data, were cut the same way. */
  more: boolean;
}

/**
 * JSON in full when it is shorter than `limit` characters, or else its shape: long lists keep their first items and
 * long strings their start.
 */
export function compactJson(value: unknown, limit: number): Compacted {
  const full = prettyJson(value);
  if (full.length <= limit) return { json: full, shortened: false, cut: [], more: false };
  const all: { path: string; count: number }[] = [];
  const json = prettyJson(shapeOf(value, "", all));
  const cut = all.filter((c) => !/\[[1-9]\d*\]/.test(c.path));
  return { json, shortened: true, cut, more: cut.length < all.length };
}

/** Text that ends as a sentence: a full stop is added unless it already ends with one, or with ? or !. */
export function sentence(text: string): string {
  return /[.?!]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;
}

/** A count with its noun: "1 row", "2,000 rows". */
export function count(n: number, noun: string, plural = `${noun}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? noun : plural}`;
}

/** The build date, which every twin's `updated` field carries. */
export const BUILD_DATE = new Date().toISOString().slice(0, 10);
