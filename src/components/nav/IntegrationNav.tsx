import { NavGroup, NavList, NavNoMatch, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";
import { INTEGRATION_GROUPS, integrationHref } from "@/lib/integrations";
import { ROUTES } from "@/lib/routes";

/** The Integrations sidebar's list, for the frame in `Sidebar.astro`. `path` is the current page's address, which marks its row. */
export function IntegrationNav({ path }: { path: string }) {
  return (
    <>
      <NavSearch placeholder="Search integrations" label="Find an integration" />
      <NavList label="Integration list">
        <NavOverview href={ROUTES.integrations} active={path === ROUTES.integrations} />
        {INTEGRATION_GROUPS.map((group) => (
          <NavGroup key={group.id} label={group.title}>
            {group.items.map((integration) => (
              <NavRow key={integration.slug} href={integrationHref(integration.slug)} active={path === integrationHref(integration.slug)} search={`${integration.name}\n${integration.line}\n${group.title}`.toLowerCase()}>
                {integration.name}
              </NavRow>
            ))}
          </NavGroup>
        ))}
        <NavNoMatch noun="integrations" />
      </NavList>
    </>
  );
}
