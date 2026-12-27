import { DASHBOARD_CATEGORIES, DASHBOARD_ORDER, DASHBOARD_TINT, dashboardCategoryId, dashboardHref } from "@/lib/dashboards";
import { DashboardTile } from "./DashboardTile";
import { prefetchDashboard } from "./registry";

/** Every dashboard, a grid of tiles for each category. The category crumb on a dashboard opens it at that category. */
export function DashboardGallery() {
  return (
    <div className="space-y-14">
      {DASHBOARD_CATEGORIES.map((category) => (
        <section key={category} id={dashboardCategoryId(category)} aria-labelledby={`dh-${dashboardCategoryId(category)}`}>
          <h2 id={`dh-${dashboardCategoryId(category)}`} className="pop-heading mb-5">
            {category}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {DASHBOARD_ORDER.filter((item) => item.category === category).map((item) => (
              <DashboardTile key={item.slug} slug={item.slug} href={dashboardHref(item.slug)} title={item.title} tagline={item.tagline} tint={DASHBOARD_TINT[category]} onWarm={() => prefetchDashboard(item.slug)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
