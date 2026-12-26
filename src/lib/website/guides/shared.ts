import { ROUTES } from "@/lib/routes";
import { GUIDE_PAGES, type GuideGroup } from "@/lib/website/guide-pages";
import { DEMOS, TRIAL } from "@/lib/website/links";
import type { Part, WebsitePage } from "@/lib/website/types";

/** The words of one guide. Its name and address are in `guide-pages.ts`. */
export interface Guide {
  slug: string;
  description: string;
  hero: WebsitePage["hero"];
  parts: readonly Part[];
  closing: WebsitePage["closing"];
}

/** The address of a guide, such as /resources/chart-primers/area-chart. */
export const guideHref = (group: GuideGroup, slug: string): string => `${ROUTES.resources}/${group}/${slug}`;

export const CLOSING: WebsitePage["closing"] = { heading: { first: "Now try it", second: "with your data" }, line: "Use every chart free for 14 days.", actions: [TRIAL, DEMOS] };

/** The website pages of one group of guides. */
export const guidePages = (group: GuideGroup, guides: readonly Guide[]): WebsitePage[] =>
  guides.map(({ slug, ...page }) => {
    const path = guideHref(group, slug);
    const entry = GUIDE_PAGES.find((guide) => guide.path === path);
    if (!entry) throw new Error(`${path} has no entry in guide-pages.ts`);
    return { ...page, path, title: entry.name };
  });
