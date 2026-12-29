import { markdownToHtml } from "satteri";
import { DOC_FRAMEWORKS } from "@/lib/docs/frameworks";
import { exampleFiles, type ExampleSource } from "@/lib/docs/snippet";
import { tokenize } from "@/lib/highlight";

/**
 * Turns a docs page's Markdown into the blocks its page draws. Text becomes HTML here; code, live examples and settings
 * tables stay data, for the components that draw them. Besides plain Markdown it knows, all covered in
 * `docs/writing-docs.md`:
 *
 * - code fences with `title="…"`, and `tab="…"` on fences that follow each other, which share one box;
 * - ` ```js parts ` for a chart with a number on each of its parts and the parts' names under it;
 * - ` ```js example ` for a live chart, ` ```js example grid ` for a live grid,
 *   ` ```js program ` for the same options as a whole program in each framework,
 *   ` ```settings <type> ` for a table of chart settings and ` ```tiles ` for links;
 * - ` ```source <slug> ` for a live card on a way to get data in, and ` ```integration <slug> ` for a tool's running demo;
 * - `> [!NOTE]`, `> [!TIP]` and `> [!WARNING]` callouts;
 * - `::: react vue` … `:::` for text about those frameworks. Several in a row share a row of tabs, a tab for each framework.
 */
export type DocBlock =
  | { kind: "html"; html: string }
  | { kind: "code"; tabs: CodeTab[] }
  | { kind: "example"; id: string; source: string; meta: ExampleMeta }
  | { kind: "parts"; title: string; height: number; source: string; parts: ChartPart[] }
  | { kind: "settings"; type: string; object: string | null; names: string[] }
  | { kind: "tiles"; tiles: { href: string; title: string; text: string }[] }
  | { kind: "source"; slug: string }
  | { kind: "integration"; slug: string }
  | { kind: "ways"; ways: FrameworkWay[] };

/** What one framework, or several that work alike, need to know. */
interface FrameworkWay {
  frameworks: string[];
  blocks: DocBlock[];
}

export interface CodeTab {
  label: string;
  title: string | null;
  lang: string;
  code: string;
}

/** One part of a chart: where its number stands, in pixels of the picture, and what the part is. */
export interface ChartPart {
  x: number;
  y: number;
  name: string;
  href: string | null;
  text: string;
}

/** One control under a live example: a setting and the values it can take. */
export interface TryControl {
  path: string;
  label: string;
  values: string[];
}

export interface ExampleMeta {
  title: string;
  /** Draws a FusionGrid rather than a chart. */
  grid?: true;
  height: number;
  tries: TryControl[];
}

export interface Heading {
  depth: number;
  id: string;
  text: string;
}

export interface Doc {
  blocks: DocBlock[];
  headings: Heading[];
}

interface Fence {
  kind: "fence";
  info: string;
  code: string;
}
export type Part = { kind: "text"; text: string } | Fence | { kind: "only"; frameworks: string[]; parts: Part[] };

/** Splits a page into its text, its code fences and its framework sections. Fences inside lists stay with the list's text. */
export function partsOf(lines: string[]): Part[] {
  const parts: Part[] = [];
  let text: string[] = [];
  const flush = () => {
    if (text.join("").trim()) parts.push({ kind: "text", text: text.join("\n") });
    text = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const open = /^(`{3,})(.*)$/.exec(lines[i]);
    const only = /^:::\s+(\S.*)$/.exec(lines[i]);
    if (open) {
      const end = lines.findIndex((line, at) => at > i && line.startsWith(open[1]) && line.trim() === open[1]);
      if (end < 0) throw new Error(`A code block never ends: ${lines[i]}`);
      flush();
      parts.push({ kind: "fence", info: open[2].trim(), code: lines.slice(i + 1, end).join("\n") });
      i = end;
    } else if (only) {
      const end = lines.findIndex((line, at) => at > i && line.trim() === ":::");
      if (end < 0) throw new Error(`A framework section never ends: ${lines[i]}`);
      flush();
      parts.push({ kind: "only", frameworks: only[1].trim().split(/\s+/), parts: partsOf(lines.slice(i + 1, end)) });
      i = end;
    } else text.push(lines[i]);
  }
  flush();
  return parts;
}

/** The words after a fence's language: flags, and `name=value` pairs whose value may be quoted. */
export function infoOf(info: string): { lang: string; flags: Set<string>; values: Map<string, string>; tries: string[] } {
  const [lang = "", ...rest] = info.match(/(?:[\w.-]+=)?"[^"]*"|\S+/g) ?? [];
  const values = new Map<string, string>();
  const flags = new Set<string>();
  const tries: string[] = [];
  for (const word of rest) {
    const pair = /^([\w-]+)=(?:"([^"]*)"|(.*))$/.exec(word);
    if (!pair) flags.add(word);
    else if (pair[1] === "try") tries.push(pair[2] ?? pair[3]);
    else values.set(pair[1], pair[2] ?? pair[3]);
  }
  return { lang, flags, values, tries };
}

/** `numDivLines: 2|5|9`, or with a name for the control: `Grid lines = numDivLines: 2|5|9`. A bare name is a chart setting, or an option of the grid. */
function tryControl(text: string, grid: boolean): TryControl {
  const match = /^(?:(.+?)\s*=\s*)?([\w.]+)\s*:\s*(.+)$/.exec(text);
  if (!match) throw new Error(`Can't read the control “${text}”. Write it as try="numDivLines: 2|5|9"`);
  const [, label, name, values] = match;
  return { path: grid || name.includes(".") || name === "type" ? name : `dataSource.chart.${name}`, label: label ?? name.split(".").at(-1)!, values: values.split("|").map((value) => value.trim()) };
}

export const slugOf = (text: string) => text.toLowerCase().replace(/&\w+;/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

const CALLOUT = /<blockquote>\s*<p>\[!(NOTE|TIP|WARNING)\]\s*([\s\S]*?)<\/blockquote>/g;
const CALLOUT_NAME = { NOTE: "Good to know", TIP: "Tip", WARNING: "Watch out" } as const;

const unescape = (html: string) => html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Code in colors. Plain text, such as a folder tree, has none. */
export const highlighted = (code: string, lang?: string) => tokenize(code, lang || undefined).map(({ type, value }) => (type === "text" ? escape(value) : `<span class="tok-${type}">${escape(value)}</span>`)).join("");

export interface RenderOptions {
  /** Turns a site address into the one links use, which adds the base path. */
  link?: (href: string) => string;
}

export function renderMarkdown(markdown: string, { link = (href) => href }: RenderOptions = {}, headings: Heading[] = [], used = new Set<string>()): string {
  return markdownToHtml(markdown)
    .html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_, depth: string, inner: string) => {
      const text = unescape(inner.replace(/<[^>]+>/g, "")).trim();
      const base = slugOf(text) || "section";
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      headings.push({ depth: Number(depth), id, text });
      return `<h${depth} id="${id}"><a href="#${id}">${inner}</a></h${depth}>`;
    })
    .replace(CALLOUT, (_, kind: keyof typeof CALLOUT_NAME, body: string) => `<aside class="doc-note" data-kind="${kind.toLowerCase()}"><p class="doc-note-name">${CALLOUT_NAME[kind]}</p><p>${body}</aside>`)
    .replace(/<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g, (_, lang: string | undefined, code: string) => `<pre class="doc-pre" tabindex="0"><code data-lang="${lang ?? ""}">${highlighted(unescape(code).trimEnd(), lang)}</code></pre>`)
    .replace(/<table>/g, '<div class="doc-table" tabindex="0"><table>')
    .replace(/<\/table>/g, "</table></div>")
    .replace(/href="(\/[^"]*)"/g, (_, href: string) => `href="${link(href)}"`)
    .replace(/<a href="(https?:\/\/[^"]*)"/g, (_, href: string) => `<a href="${href}" target="_blank" rel="noopener${/\/\/(?:[\w-]+\.)?fusioncharts\.com/.test(href) ? "" : " nofollow"}"`)
    .trim();
}

function tilesOf(code: string): { href: string; title: string; text: string }[] {
  return code.split("\n").filter((line) => line.trim()).map((line) => {
    const match = /^\s*[-*]\s*\[([^\]]+)\]\(([^)]+)\)\s*(.*)$/.exec(line);
    if (!match) throw new Error(`A tile is written as - [Title](/docs/page) One line of text. This isn't: ${line}`);
    return { title: match[1], href: match[2], text: match[3] };
  });
}

/** Reads a chart with numbered parts: its options, a line of three dashes, and a line for each part. */
export function chartParts(code: string): { source: string; parts: ChartPart[] } {
  const [source, list = ""] = code.split(/\n---\n/);
  const parts = list.split("\n").filter((line) => line.trim()).map((line) => {
    const match = /^- (\d+),(\d+) (?:\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*) (.+)$/.exec(line);
    if (!match) throw new Error(`A part is written as - 380,24 [Caption](/docs/page) One line of text. This isn't: ${line}`);
    const [, x, y, linked, href, plain, text] = match;
    return { x: Number(x), y: Number(y), name: linked ?? plain, href: href ?? null, text };
  });
  return { source, parts };
}

/** A chart's options as a whole program in each framework, a tab for each. */
export const programTabs = (example: ExampleSource): CodeTab[] =>
  DOC_FRAMEWORKS.flatMap(({ id, label }) => exampleFiles(example, id).map(({ name, code }) => ({ label, title: name, lang: name.split(".").at(-1)!, code })));

/** What a page of the docs holds, block by block. `name` starts the ids of its examples. */
export function renderDoc(markdown: string, options: RenderOptions = {}): Doc {
  const headings: Heading[] = [];
  const used = new Set<string>();
  let examples = 0;
  const draw = (parts: Part[]): DocBlock[] => {
    const blocks: DocBlock[] = [];
    let joins = false;
    for (const part of parts) {
      const joined = joins;
      joins = false;
      if (part.kind === "text") blocks.push({ kind: "html", html: renderMarkdown(part.text, options, headings, used) });
      else if (part.kind === "only") {
        const way = { frameworks: part.frameworks, blocks: draw(part.parts) };
        const last = blocks.at(-1);
        // A framework named again starts a new row of tabs.
        if (last?.kind === "ways" && !last.ways.some(({ frameworks }) => frameworks.some((id) => way.frameworks.includes(id)))) last.ways.push(way);
        else blocks.push({ kind: "ways", ways: [way] });
      }
      else {
        const { lang, flags, values, tries } = infoOf(part.info);
        if (flags.has("example")) {
          blocks.push({
            kind: "example",
            id: `example-${++examples}`,
            source: part.code,
            meta: { ...(flags.has("grid") && { grid: true }), title: values.get("title") ?? "Example", height: Number(values.get("height") ?? 400), tries: tries.map((text) => tryControl(text, flags.has("grid"))) },
          });
        } else if (flags.has("parts")) {
          blocks.push({ kind: "parts", title: values.get("title") ?? "The parts of the chart", height: Number(values.get("height") ?? 440), ...chartParts(part.code) });
        } else if (flags.has("program")) {
          const example = { title: values.get("title") ?? "", source: part.code, height: Number(values.get("height") ?? 400) };
          blocks.push({ kind: "code", tabs: programTabs(example) });
        } else if (lang === "settings") {
          const [type = "", object = null] = [...flags];
          blocks.push({ kind: "settings", type, object, names: part.code.split(/\s+/).filter(Boolean) });
        } else if (lang === "tiles") blocks.push({ kind: "tiles", tiles: tilesOf(part.code) });
        else if (lang === "source" || lang === "integration") {
          const [slug] = flags;
          if (!slug) throw new Error(`A live card is written as \`\`\`${lang} <slug>`);
          blocks.push({ kind: lang, slug });
        }
        else {
          const label = values.get("tab");
          const tab = { label: label ?? "", title: values.get("title") ?? null, lang, code: part.code };
          const last = blocks.at(-1);
          // Tabs that follow each other share a box. A title twice under one name, such as two files for React, too.
          if (joined && label && last?.kind === "code") last.tabs.push(tab);
          else blocks.push({ kind: "code", tabs: [tab] });
          joins = label !== undefined;
        }
      }
    }
    return blocks;
  };
  return { blocks: draw(partsOf(markdown.split("\n"))), headings };
}

/** Every live example of a page, those inside framework sections included. */
export function examplesOf(blocks: DocBlock[]): Extract<DocBlock, { kind: "example" }>[] {
  return blocks.flatMap((block) => (block.kind === "example" ? [block] : block.kind === "ways" ? block.ways.flatMap((way) => examplesOf(way.blocks)) : []));
}

/** Markdown as one plain line, cut at the end of a sentence near `limit`, for search results. */
export function plainText(markdown: string, limit = 160): string {
  const text = markdown.split(/\n\n/)[0].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[`*>]/g, "").replace(/\s+/g, " ").trim();
  if (text.length <= limit) return text;
  const sentence = text.slice(0, limit).lastIndexOf(". ");
  return sentence > 40 ? text.slice(0, sentence + 1) : `${text.slice(0, text.lastIndexOf(" ", limit))}…`;
}
