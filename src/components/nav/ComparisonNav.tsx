import { RIVALS } from "@/lib/comparisons";
import { comparisonHref } from "@/lib/comparisons/paths";
import { ROUTES } from "@/lib/routes";
import { NavGroup, NavList, NavOverview, NavRow } from "@/components/nav/parts";

/**
 * The Comparisons sidebar's list: the overview, then each library FusionCharts is compared with. Static HTML, drawn
 * inside the section's sidebar frame; `path` is the current page's address, which marks its row.
 */
export function ComparisonNav({ path }: { path: string }) {
  return (
    <NavList label="Library comparisons">
      <NavOverview href={ROUTES.comparisons} active={path === ROUTES.comparisons} />
      <NavGroup label="Compared with">
        {RIVALS.map((library) => {
          const href = comparisonHref(library.slug);
          return (
            <NavRow key={library.slug} href={href} active={path === href}>
              {library.name}
            </NavRow>
          );
        })}
      </NavGroup>
    </NavList>
  );
}
