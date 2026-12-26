import { DOCS_ROOT, docHref, OUTLINE, sectionHref, settingsHref } from "@/lib/docs/outline";
import { SETTING_TYPES } from "@/lib/docs/reference";

/** Every address of the docs, for the page list the sitemap and the canonical links read. It works in plain Node too. */
export const DOC_PATHS: readonly string[] = [
  DOCS_ROOT,
  ...OUTLINE.map(({ slug }) => sectionHref(slug)),
  ...OUTLINE.flatMap((section) => section.pages.map((page) => docHref(section.slug, page.slug))),
  ...SETTING_TYPES.map((type) => settingsHref(type)),
];

const PATHS = new Set(DOC_PATHS);

export const isDocPath = (path: string) => PATHS.has(path);
