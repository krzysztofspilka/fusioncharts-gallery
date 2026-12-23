import { useMemo, useState } from "react";
import { DASHBOARD_CATEGORIES, DASHBOARD_ORDER, DASHBOARD_TINT, dashboardHref, matchesDashboard } from "@/lib/dashboards";
import { ROUTES } from "@/lib/routes";
import { prefetchDashboard } from "@/components/dashboards/registry";
import { Sidebar } from "@/components/site/Sidebar";
import { NavEmpty, NavHeading, NavOverview, NavRow, NavSearch } from "@/components/nav/parts";

/** A small screen of panels in the category's colour, beside each dashboard in the sidebar. */
function PanelsGlyph({ tint }: { tint: string }) {
  return (
    <svg viewBox="0 0 24 16" className="mt-0.5 h-4 w-6 shrink-0" aria-hidden="true">
      <rect x="1" y="1.5" width="22" height="5" rx="1.2" fill={tint} opacity="0.95" />
      <rect x="1" y="8.5" width="9" height="6" rx="1.2" fill={tint} opacity="0.55" />
      <rect x="12" y="8.5" width="11" height="6" rx="1.2" fill={tint} opacity="0.75" />
    </svg>
  );
}

/** The Dashboards sidebar, an island on every Dashboards page. `path` is the current page's address. */
export function DashboardSidebar({ path }: { path: string }) {
  return <Sidebar section="dashboards" nav={(onNavigate) => <DashboardNav path={path} onNavigate={onNavigate} />} />;
}

/** Every dashboard, grouped by category. */
function DashboardNav({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  const [query, setQuery] = useState("");

  const groups = useMemo(
    () =>
      DASHBOARD_CATEGORIES.map((category) => ({
        category,
        items: DASHBOARD_ORDER.filter((d) => d.category === category && matchesDashboard(d, query)),
      })).filter((g) => g.items.length > 0),
    [query],
  );

  return (
    <>
      <NavSearch value={query} onChange={setQuery} placeholder="Search dashboards" label="Find a dashboard" />
      <nav aria-label="Dashboard list" className="flex-1 overflow-y-auto px-2 pb-6">
        <NavOverview href={ROUTES.dashboards} active={path === ROUTES.dashboards} onClick={onNavigate} />
        {groups.length === 0 ? (
          <NavEmpty>No dashboards match “{query}”.</NavEmpty>
        ) : (
          groups.map((g) => (
            <div key={g.category} className="mb-3">
              <NavHeading>{g.category}</NavHeading>
              <ul className="space-y-0.5">
                {g.items.map((d) => (
                  <li key={d.slug}>
                    <NavRow
                      href={dashboardHref(d.slug)}
                      active={path === dashboardHref(d.slug)}
                      glyph={<PanelsGlyph tint={DASHBOARD_TINT[d.category]} />}
                      onClick={onNavigate}
                      onWarm={() => prefetchDashboard(d.slug)}
                    >
                      {d.title}
                    </NavRow>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </nav>
    </>
  );
}
