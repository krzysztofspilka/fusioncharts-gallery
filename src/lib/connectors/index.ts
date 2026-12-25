import { APIS } from "@/lib/connectors/data/apis";
import { APPS } from "@/lib/connectors/data/apps";
import { DATABASES } from "@/lib/connectors/data/databases";
import { EXPORTS } from "@/lib/connectors/data/exports";
import { FILES } from "@/lib/connectors/data/files";
import { FORMATS } from "@/lib/connectors/data/formats";
import { FRAMEWORKS } from "@/lib/connectors/data/frameworks";
import { PLATFORMS } from "@/lib/connectors/data/platforms";
import { ROUTE_INFO, type Connector, type ConnectorGroup, type ConnectorSection } from "@/lib/connectors/types";

/** The page's words, shared by the page, its Markdown twin and the files for AI. */
export const CONNECTORS_TITLE = "Connectors";
export const CONNECTORS_TAGLINE = "Create charts from data, whatever the source";
export const CONNECTORS_DESCRIPTION = `${CONNECTORS_TAGLINE}.`;

/** Every section in page order: data in, data out, business apps, then where charts run. */
export const CONNECTOR_SECTIONS: readonly ConnectorSection[] = [FORMATS, FILES, DATABASES, APIS, EXPORTS, APPS, FRAMEWORKS, PLATFORMS];

export const countIn = (section: ConnectorSection): number => section.groups.reduce((n, group) => n + group.items.length, 0);

export const CONNECTOR_COUNT = CONNECTOR_SECTIONS.reduce((n, section) => n + countIn(section), 0);

/** A tile's anchor on the page: its section, then its name in lower case with every other character as a hyphen. */
export function connectorId(section: ConnectorSection, item: Connector): string {
  const slug = item.name
    .toLowerCase()
    .replace(/#/g, "-sharp")
    .replace(/\+/g, "-plus")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${section.id}-${slug}`;
}

/** The small line under a tile: its route, then what a developer reaches for. */
export function routeLine(item: Connector): string {
  const label = ROUTE_INFO[item.route].label;
  return item.via ? `${label}, with ${item.via}` : label;
}

/** The lower-case words the sidebar's filter box matches for a connector: its own, then its group's, section's and route's. */
export function searchText(item: Connector, group: ConnectorGroup, section: ConnectorSection): string {
  return [item.name, item.via ?? "", item.how, group.title, section.title, ROUTE_INFO[item.route].label].join("\n").toLowerCase();
}
