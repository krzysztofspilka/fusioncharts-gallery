import { ROUTES } from "@/lib/routes";

/**
 * The address of a page's Markdown twin: /index.md for the home page, and the page's own path plus `.md` for the rest.
 * It imports nothing heavy, so islands such as the chart card can link to a twin without the catalogs `paths` reads.
 */
export function twinPath(path: string): string {
  return path === ROUTES.home ? "/index.md" : `${path}.md`;
}
