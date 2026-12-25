import { CONNECTOR_SECTIONS, connectorId, searchText } from "@/lib/connectors";
import { connectorHref } from "@/lib/connectors/pages";
import { ROUTES } from "@/lib/routes";
import { NavGroup, NavList, NavNoMatch, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";

/**
 * The Connectors sidebar's list: the catalog, then every connector by section, for the frame in `Sidebar.astro`. A
 * connector with a live page of its own links to that page; every other row jumps to its tile in the catalog. `path`
 * is the current page's address, which marks its row. Static HTML: the frame's script runs the filter box.
 */
export function ConnectorNav({ path }: { path: string }) {
  return (
    <>
      <NavSearch placeholder="Search connectors" label="Find a connector" />
      <NavList label="Connector list">
        <NavOverview href={ROUTES.connectors} active={path === ROUTES.connectors} />
        {CONNECTOR_SECTIONS.map((section) => (
          <NavGroup key={section.id} label={section.title}>
            {section.groups.flatMap((group) =>
              group.items.map((item) => {
                const id = connectorId(section, item);
                const href = item.page ? connectorHref(item.page) : `${ROUTES.connectors}#${id}`;
                return (
                  <NavRow key={id} href={href} active={path === href} search={searchText(item, group, section)}>
                    {item.name}
                  </NavRow>
                );
              }),
            )}
          </NavGroup>
        ))}
        <NavNoMatch noun="connectors" />
      </NavList>
    </>
  );
}
