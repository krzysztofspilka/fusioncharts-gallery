import { siteSummary } from "@/lib/discovery/llms";
import { SITE_NAME } from "@/lib/site";

/**
 * /llms-full.txt: the Markdown twins of the site's key pages in one file, for a model that wants the whole catalog in
 * one fetch. Each twin keeps what a reader learns from the page: the overview, what the demo is, where it works best,
 * its data table and the names of its sources. What the twin itself holds in full is left out here: configurations,
 * code, AI prompts, the rows of long tables, source links and lists of related links. Each page links to its own twin
 * for the rest, so the file stays small enough for one model context.
 */

/** Sections that carry code, configuration or more links, which the twins hold in full. */
const DROPPED = new Set(["FusionCharts configuration", "JavaScript", "AI prompt", "Links", "Related demos"]);

/** Rows of a data table kept here; longer tables end with a pointer to the twin. */
export const TABLE_ROWS = 12;

/** One page for the file: its twin's text, and the twin's own address for what the file leaves out. */
export interface FullPage {
  markdown: string;
  twinUrl: string;
}

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;

/** The twin without its YAML front matter. */
export function stripFrontMatter(markdown: string): string {
  return markdown.replace(/^---\n[\s\S]*?\n---\n+/, "");
}

/**
 * Splits Markdown into blocks at its H2 headings, skipping anything inside a fenced block, where an AI prompt may hold
 * headings of its own. The first block is everything before the first H2.
 */
export function splitSections(markdown: string): string[][] {
  const blocks: string[][] = [[]];
  let fence: string | null = null;
  for (const line of markdown.split("\n")) {
    const mark = line.match(FENCE)?.[1];
    if (fence) {
      if (mark && mark[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) fence = null;
    } else if (mark) {
      fence = mark;
    } else if (line.startsWith("## ")) {
      blocks.push([]);
    }
    blocks[blocks.length - 1].push(line);
  }
  return blocks;
}

/** Moves every heading outside fenced blocks one level down, so each page's title sits under the file's one H1. */
export function demote(lines: string[]): string[] {
  let fence: string | null = null;
  return lines.map((line) => {
    const mark = line.match(FENCE)?.[1];
    if (fence) {
      if (mark && mark[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) fence = null;
      return line;
    }
    if (mark) {
      fence = mark;
      return line;
    }
    return /^#{1,5} /.test(line) ? `#${line}` : line;
  });
}

/** Leaves out fenced blocks, each with the line above it that leads to it, such as "`App.tsx`:". */
export function dropCode(lines: string[]): string[] {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of lines) {
    const mark = line.match(FENCE)?.[1];
    if (fence) {
      if (mark && mark[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) fence = null;
      continue;
    }
    if (!mark) {
      if (line !== "" || out.at(-1) !== "") out.push(line);
      continue;
    }
    fence = mark;
    while (out.at(-1) === "") out.pop();
    if (/^[^|#>-].{0,80}:$/.test(out.at(-1) ?? "")) out.pop();
    if (out.at(-1) !== "") out.push("");
  }
  return out;
}

/** Cuts each GitHub table to its first rows, and says how many more the twin has. */
export function capTables(lines: string[], rows: number, twinUrl: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const isTable = lines[i].startsWith("|") && /^\|[\s:|-]+\|$/.test(lines[i + 1] ?? "");
    if (!isTable) {
      out.push(lines[i++]);
      continue;
    }
    let end = i + 2;
    while (end < lines.length && lines[end].startsWith("|")) end++;
    const body = end - (i + 2);
    out.push(...lines.slice(i, i + 2 + Math.min(body, rows)));
    if (body > rows) out.push("", `The table has ${body - rows} more rows, in full at ${twinUrl}`);
    i = end;
  }
  return out;
}

const SOURCE_LINK = /^- \[(.+)\]\((https?:\/\/[^)\s]+)\)$/;

/**
 * A Sources section with its links folded into one line of names, such as "Sources: USGS: Denali's new elevation;
 * Britannica: Mount Everest." Its notes stay. The twin keeps every link. A section in another shape is left as it is.
 */
export function foldSources(block: string[]): string[] {
  const names = block.map((line) => line.match(SOURCE_LINK)?.[1]).filter((name): name is string => Boolean(name));
  if (names.length === 0) return block;
  const notes = block.slice(1).filter((line) => !SOURCE_LINK.test(line) && !line.startsWith("The chart's source line reads"));
  return [block[0], ...notes, "", `Sources: ${names.join("; ")}.`];
}

/** One twin as the full file holds it: no front matter or code, the dropped sections out, tables capped, headings one level down. */
export function condenseTwin(page: FullPage): string {
  const sections = splitSections(stripFrontMatter(page.markdown).trim());
  const kept = sections
    .filter((block, i) => {
      if (i === 0) return true;
      const title = block[0].slice(3).trim();
      return !DROPPED.has(title) && !title.startsWith("More ");
    })
    .map((block, i) => (i > 0 && block[0].trim() === "## Sources" ? foldSources(block) : block));
  const [lead, ...rest] = kept;
  // The page's own title, then where its twin is, then the rest of its lead.
  const [title, ...afterTitle] = lead;
  const body = [title, "", `Full Markdown of this page: ${page.twinUrl}`, ...afterTitle, ...rest.flat()];
  return demote(capTables(dropCode(body), TABLE_ROWS, page.twinUrl)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** The whole file: the site's summary as in llms.txt, then each page in turn. */
export function llmsFullTxt(pages: readonly FullPage[], llmsUrl: string): string {
  const { summary, about, notes } = siteSummary();
  const intro = [
    `# ${SITE_NAME}`,
    "",
    `> ${summary}`,
    "",
    about,
    "",
    ...notes.map((note) => `- ${note}`),
    "",
    `This file holds the key pages of the site in Markdown, one after another. Code, configurations and long data tables are left out: each page links to its own Markdown copy, which has them in full. The API reference has pages of its own. The index of every page is ${llmsUrl}.`,
  ].join("\n");
  return [intro, ...pages.map(condenseTwin)].join("\n\n").concat("\n");
}
