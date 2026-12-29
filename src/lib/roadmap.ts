import source from "@/content/roadmap.html?raw";

/**
 * The team's board, read from `content/roadmap.html`, which is written by hand. Temporary, like the page at /roadmap and
 * the dots in the corner: `pages/roadmap.astro` says how to remove them.
 */
export const STAGES = ["ideas", "backlog", "progress", "qa", "done"] as const;
export type Stage = (typeof STAGES)[number];

/** A list as it is written: its stage and the HTML up to the next one. */
interface Column {
  stage: Stage;
  html: string;
}

const isStage = (id: string): id is Stage => (STAGES as readonly string[]).includes(id);

/** The board without its comments, which hold examples of a task. */
export const boardHtml = (html = source): string => html.replace(/<!--[\s\S]*?-->/g, "").trim();

/** The project's own facts, which stand over the board. */
export const projectHtml = (html = source): string => boardHtml(html).match(/<section id="project">[\s\S]*?<\/section>/)?.[0] ?? "";

/** The lists of the board. A tag left open in one of them doesn't reach into the next. */
export const columns = (html = source): Column[] =>
  boardHtml(html)
    .split(/(?=<section id=")/)
    .flatMap((part) => {
      const id = part.match(/^<section id="([^"]+)"/)?.[1] ?? "";
      return isStage(id) ? [{ stage: id, html: part }] : [];
    });

/** Every task has one title. Its details may hold lists of their own. */
export const countTasks = (html: string): number => (html.match(/<h3[\s>]/g) ?? []).length;

/** Every category in use, such as "#content", in the order of the alphabet. */
export const categories = (html = source): string[] => [...new Set([...boardHtml(html).matchAll(/<b>\s*(#[^<\s]+)\s*<\/b>/g)].map(([, name]) => name))].sort();

/** The stage of each page that has a card: the ones whose title is a link to a page of this site. */
export const pageStages = (html = source): ReadonlyMap<string, Stage> =>
  new Map(columns(html).flatMap(({ stage, html: list }) => [...list.matchAll(/<h3>\s*<a href="(\/[^"#?]*)"/g)].map(([, path]) => [path.replace(/(.)\/$/, "$1"), stage] as const)));
