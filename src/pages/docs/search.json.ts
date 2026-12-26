import type { APIRoute } from "astro";
import { API_PAGES } from "@/lib/docs/api";
import { docHref, OUTLINE, sectionHref } from "@/lib/docs/outline";
import { DOC_PAGES, DOC_SECTIONS } from "@/lib/docs/pages";
import { settingIndex } from "@/lib/docs/reference";
import { plainText, renderDoc } from "@/lib/docs/render";
import type { DocEntry } from "@/lib/docs/search-index";

/** What the site's search knows of the docs: its pages and their headings, then methods, events and settings. */
export const GET: APIRoute = () => {
  const entries: DocEntry[] = [
    ...OUTLINE.map(({ slug, label, about }): DocEntry => [label, sectionHref(slug), "Docs", about]),
    ...DOC_PAGES.flatMap(({ path, title, label, description, section, markdown }): DocEntry[] => [
      [title, path, section.label, `${label} ${description}`],
      ...renderDoc(markdown).headings.map(({ id, text }): DocEntry => [text, `${path}#${id}`, title, ""]),
    ]),
    ...DOC_SECTIONS.flatMap(({ section, pages }) => pages.filter((page) => page.made).map((page): DocEntry => [page.label, page.path, section.label, "api reference attributes options"])),
    ...API_PAGES.flatMap(({ slug, title, items }) => items.map(({ id, name, text }): DocEntry => [name, `${docHref("api", slug)}#${id}`, title, plainText(text, 90)])),
    ...settingIndex().map(({ name }): DocEntry => [name, `${docHref("api", "settings")}?q=${encodeURIComponent(name)}`, "Chart setting", ""]),
  ];
  return new Response(JSON.stringify(entries), { headers: { "Content-Type": "application/json; charset=utf-8" } });
};
