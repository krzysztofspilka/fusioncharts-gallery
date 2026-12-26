import { getApiPage } from "@/lib/docs/api";
import { docHref } from "@/lib/docs/outline";
import { getDocPage } from "@/lib/docs/pages";
import { settingsDescription } from "@/lib/docs/type-names";

export const SETTINGS_ABOUT = "Search every setting, or open a chart type to see all of its own.";

/** What a docs page is about, in one line, whether it is written or drawn from the reference data. */
export function describeDoc(path: string): string {
  const slug = path.split("/").at(-1)!;
  if (path === docHref("api", "settings")) return SETTINGS_ABOUT;
  return getDocPage(path)?.description ?? getApiPage(slug)?.description ?? settingsDescription(slug === "map-settings" ? "map" : slug);
}
