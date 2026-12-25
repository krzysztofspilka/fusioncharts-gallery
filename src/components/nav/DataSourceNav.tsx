import { searchText } from "@/lib/data-sources";
import { DATA_SOURCE_GROUPS } from "@/lib/data-sources/groups";
import { dataSourceHref } from "@/lib/data-sources/pages";
import { ROUTES } from "@/lib/routes";
import { NavGroup, NavList, NavNoMatch, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";

/**
 * The Data sources sidebar's list, for the frame in `Sidebar.astro`: the overview, then every data source in the
 * overview's groups. It is the same on every page of the section. `path` is the current page's address, which marks its
 * row. Static HTML: the frame's script runs the filter.
 */
export function DataSourceNav({ path }: { path: string }) {
  return (
    <>
      <NavSearch placeholder="Search data sources" label="Find a data source" />
      <NavList label="Data source list">
        <NavOverview href={ROUTES.dataSources} active={path === ROUTES.dataSources} />
        {DATA_SOURCE_GROUPS.map((group) => (
          <NavGroup key={group.title} label={group.title}>
            {group.items.map((item) => {
              const href = dataSourceHref(item.page);
              return (
                <NavRow key={item.page} href={href} active={path === href} search={searchText(item, group.title)}>
                  {item.name}
                </NavRow>
              );
            })}
          </NavGroup>
        ))}
        <NavNoMatch noun="data sources" />
      </NavList>
    </>
  );
}
