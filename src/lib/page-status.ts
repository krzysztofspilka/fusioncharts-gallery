import { isWithin, ROUTES } from "@/lib/routes";

/** How far a page is, for the team: a colored dot in the corner that tells the rest when it is pointed at. */
export type PageStatus = "red" | "yellow" | "green";

export const STATUS_TEXT: Record<PageStatus, string> = {
  red: "Not started yet",
  yellow: "This page is in progress",
  green: "Early version, ready for QA",
};

/** Sections and single pages by status. The longest address wins, and a page that no line covers is red. */
const STATUS: Readonly<Record<string, PageStatus>> = {
  // Home alone, not the pages under it.
  [ROUTES.home]: "yellow",
  // Every demo: charts, stock, maps and dashboards.
  "/demos": "green",
  [ROUTES.themeEditor]: "green",
  [ROUTES.trial]: "green",
  // The API reference is in the docs.
  [ROUTES.docs]: "yellow",
  [ROUTES.dataStories]: "yellow",
  [ROUTES.dataSources]: "yellow",
  [ROUTES.integrations]: "yellow",
};

export function pageStatus(path: string): PageStatus {
  const [place] = Object.keys(STATUS)
    .filter((root) => isWithin(path, root))
    .sort((a, b) => b.length - a.length);
  return place ? STATUS[place] : "red";
}
