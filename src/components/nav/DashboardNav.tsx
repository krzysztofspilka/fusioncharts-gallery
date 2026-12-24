import { DASHBOARD_CATEGORIES, DASHBOARD_ORDER, DASHBOARD_TINT, dashboardHref, type Dashboard } from "@/lib/dashboards";
import { ROUTES } from "@/lib/routes";
import { NavGroup, NavList, NavNoMatch, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";
import { iconSprite } from "@/components/nav/sprite";

/** A small screen of panels in the category's colour, beside each dashboard in the sidebar. */
function PanelsGlyph({ tint }: { tint: string }) {
  return (
    <svg viewBox="0 0 24 16">
      <rect x="1" y="1.5" width="22" height="5" rx="1.2" fill={tint} opacity="0.95" />
      <rect x="1" y="8.5" width="9" height="6" rx="1.2" fill={tint} opacity="0.55" />
      <rect x="12" y="8.5" width="11" height="6" rx="1.2" fill={tint} opacity="0.75" />
    </svg>
  );
}

/** What the filter box looks in, the same fields as `matchesDashboard`. */
const searchText = (d: Dashboard) => [d.title, d.tagline, d.category, d.summary, d.audience].join("\n").toLowerCase();

/** Every dashboard, grouped by category, for the frame in `Sidebar.astro`. Static HTML: `path` is the current page's address. */
export function DashboardNav({ path }: { path: string }) {
  const sprite = iconSprite("nav-panels", "0 0 24 16");
  const groups = DASHBOARD_CATEGORIES.map((category) => ({
    category,
    glyph: sprite.icon(<PanelsGlyph tint={DASHBOARD_TINT[category]} />, "mt-0.5 h-4 w-6 shrink-0"),
    items: DASHBOARD_ORDER.filter((d) => d.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <>
      <NavSearch placeholder="Search dashboards" label="Find a dashboard" />
      <NavList label="Dashboard list">
        {sprite.symbols()}
        <NavOverview href={ROUTES.dashboards} active={path === ROUTES.dashboards} />
        {groups.map((g) => (
          <NavGroup key={g.category} label={g.category}>
            {g.items.map((d) => (
              <NavRow key={d.slug} href={dashboardHref(d.slug)} active={path === dashboardHref(d.slug)} glyph={g.glyph} search={searchText(d)} warm={d.slug}>
                {d.title}
              </NavRow>
            ))}
          </NavGroup>
        ))}
        <NavNoMatch noun="dashboards" />
      </NavList>
    </>
  );
}
