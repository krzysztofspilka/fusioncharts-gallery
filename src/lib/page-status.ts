import { pageStages, type Stage } from "@/lib/roadmap";
import { isWithin } from "@/lib/routes";

/** How far a page is, for the team: a colored dot in the corner that tells the rest when it is pointed at. */
export const STATUS_TEXT: Record<Stage, string> = {
  ideas: "An idea for later",
  backlog: "Not started yet",
  progress: "This page is in progress",
  qa: "Early version, ready for QA",
  done: "This page is done",
};

const PAGES = pageStages();

/** The stage of a page on the board. The longest address wins, and a page that no card covers is in the backlog. */
export function pageStatus(path: string, pages = PAGES): Stage {
  const [place] = [...pages.keys()].filter((root) => isWithin(path, root)).sort((a, b) => b.length - a.length);
  return place ? pages.get(place)! : "backlog";
}
