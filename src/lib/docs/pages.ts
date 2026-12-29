import { docHref, OUTLINE, type OutlinePage, type OutlineSection } from "@/lib/docs/outline";

/** The written pages of the docs. Each file starts with a small header: `title`, `line`, `search` and `description`. */
export interface DocPage {
  path: string;
  section: OutlineSection;
  slug: string;
  label: string;
  title: string;
  /** The few words under the title, and on the page's tile. */
  line: string;
  /** The title in search results, without the brand: what someone who needs this page would type. */
  search: string;
  /** A sentence or two for search engines. */
  description: string;
  markdown: string;
}

const FILES = import.meta.glob<string>("/src/content/docs/*/*.md", { query: "?raw", import: "default", eager: true });

function read(file: string): { fields: Record<string, string>; markdown: string } {
  const [, header, markdown] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(file) ?? [];
  if (header === undefined) throw new Error("A docs page starts with --- title, line, search and description ---");
  const fields = Object.fromEntries(header.split("\n").map((line) => [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim().replace(/^"(.*)"$/, "$1")]));
  return { fields, markdown: markdown.trim() };
}

export const DOC_PAGES: DocPage[] = OUTLINE.flatMap((section) =>
  section.pages.flatMap(({ slug, label, made }) => {
    const file = FILES[`/src/content/docs/${section.slug}/${slug}.md`];
    if (made) return [];
    if (file === undefined) throw new Error(`The docs outline names ${section.slug}/${slug}, but src/content/docs has no such page`);
    const { fields, markdown } = read(file);
    return [{ path: docHref(section.slug, slug), section, slug, label, title: fields.title || label, line: fields.line ?? "", search: fields.search ?? "", description: fields.description ?? "", markdown }];
  }),
);

const BY_PATH = new Map(DOC_PAGES.map((page) => [page.path, page]));

export const getDocPage = (path: string) => BY_PATH.get(path);

/** The sections with their pages, in order. */
export const DOC_SECTIONS: { section: OutlineSection; pages: (OutlinePage & { path: string })[] }[] = OUTLINE.map((section) => ({
  section,
  pages: section.pages.map((page) => ({ ...page, path: docHref(section.slug, page.slug) })),
}));
