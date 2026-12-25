import { ROUTE_INFO, type DataSource } from "@/lib/data-sources/types";

/** The section's words, shared by its overview, its Markdown twin and the files for AI. */
export const DATA_SOURCES_TITLE = "Data sources";
export const DATA_SOURCES_TAGLINE = "Create charts from data, whatever the source";
export const DATA_SOURCES_DESCRIPTION = `${DATA_SOURCES_TAGLINE}.`;

/** The lower-case words the sidebar's search box matches for a data source: its own, its route's, then its group's. */
export function searchText(item: DataSource, group: string): string {
  return [item.name, item.via, item.how, ROUTE_INFO[item.route].label, group].join("\n").toLowerCase();
}
