import type { ReactNode } from "react";
import { DASHBOARD_ORDER, dashboardCategoryHref, dashboardHref, getDashboard } from "@/lib/dashboards";
import { DashboardArt } from "@/components/dashboards/DashboardArt";
import { ShowcasePage } from "@/components/showcase/ShowcasePage";
import { demoHome } from "@/lib/sections";

/** The browser tab title and search description of a dashboard's page. */
export function dashboardMetadata(slug: string): { title: string; description: string } | undefined {
  const item = getDashboard(slug);
  return item && { title: `${item.title} dashboard`, description: item.tagline };
}

/** One dashboard's page around its live screen, which the route passes as `children`. */
export function DashboardPage({ slug, children }: { slug: string; children: ReactNode }) {
  const item = getDashboard(slug);
  if (!item) return null;
  const index = DASHBOARD_ORDER.findIndex((d) => d.slug === slug);
  const next = DASHBOARD_ORDER[(index + 1) % DASHBOARD_ORDER.length];

  return (
    <ShowcasePage
      noun="dashboard"
      trail={[
        demoHome("dashboards"),
        { label: item.category, href: dashboardCategoryHref(item.category) },
      ]}
      title={item.title}
      summary={item.summary}
      compact
      about={item.about}
      audience={item.audience}
      fit={item.fit}
      elements={item.elements}
      next={{ href: dashboardHref(next.slug), title: next.title, label: "Next dashboard", art: <span className="grid h-full w-full place-items-center art-panel p-1.5"><DashboardArt slug={next.slug} className="h-full w-full" /></span> }}
      path={dashboardHref(slug)}
    >
      {children}
    </ShowcasePage>
  );
}
