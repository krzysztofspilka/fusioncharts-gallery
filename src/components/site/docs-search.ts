import { withBase } from "@/lib/base-path";
import { DOCS_ROOT } from "@/lib/docs/outline";
import type { DocEntry } from "@/lib/docs/search-index";
import type { PageResult } from "@/components/site/command-search";

const MOST = 24;
/** Many pages share a heading, such as "Tooltips". This many of them show, so they never fill the list. */
const MOST_ALIKE = 3;

/** How well an entry answers the words: its name first, then a page over one of its parts, then what it is about. 0 is no match. */
function score([title, path, place, words]: DocEntry, query: string, parts: string[]): number {
  const name = title.toLowerCase();
  const page = path.includes("#") || path.includes("?") ? 0 : 6;
  if (name === query || name.replace(/[\s-]/g, "") === parts.join("").replaceAll("-", "")) return 100 + page;
  if (name.startsWith(query)) return 80 + page - Math.min(20, name.length / 4);
  if (parts.every((part) => name.includes(part))) return 50 + page - Math.min(20, name.length / 4);
  const all = `${name} ${place} ${words}`.toLowerCase();
  return parts.every((part) => all.includes(part)) ? 20 + page : 0;
}

/** Searches the docs' pages, headings and reference. The list loads once, with the search box. */
export async function loadDocsSearch(): Promise<(query: string) => PageResult[]> {
  const entries = (await (await fetch(withBase(`${DOCS_ROOT}/search.json`))).json()) as DocEntry[];
  return (query) => {
    const asked = query.trim().toLowerCase();
    if (asked.length < 2) return [];
    const parts = asked.split(/\s+/);
    const alike = new Map<string, number>();
    return entries
      .map((entry) => ({ entry, at: score(entry, asked, parts) }))
      .filter(({ at }) => at > 0)
      .sort((a, b) => b.at - a.at)
      .filter(({ entry: [title] }) => {
        const seen = alike.get(title) ?? 0;
        alike.set(title, seen + 1);
        return seen < MOST_ALIKE;
      })
      .slice(0, MOST)
      .map(({ entry: [title, path, place] }) => ({ id: `docs-${path}`, label: title, hint: place, href: path }));
  };
}
