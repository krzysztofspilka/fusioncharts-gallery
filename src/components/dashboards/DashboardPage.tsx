import type { ReactNode } from "react";
import { DASHBOARD_ORDER, dashboardHref, getDashboard } from "@/lib/dashboards";
import { DashboardArt } from "@/components/dashboards/DashboardArt";
import { dashboardCategoryHref } from "@/components/dashboards/DashboardGallery";
import { ShowcasePage } from "@/components/showcase/ShowcasePage";
import { neighboursIn } from "@/lib/neighbours";
import { ROUTES } from "@/lib/routes";
import { twinPath } from "@/lib/markdown/twin-path";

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
  const link = (d: { slug: string; title: string }) => ({ href: dashboardHref(d.slug), title: d.title });

  return (
    <ShowcasePage
      noun="dashboard"
      trail={[
        { label: "Dashboards", href: ROUTES.dashboards },
        { label: item.category, href: dashboardCategoryHref(item.category) },
      ]}
      neighbours={neighboursIn(DASHBOARD_ORDER, index, link)}
      wide
      title={item.title}
      summary={item.summary}
      tagline={item.tagline}
      about={item.about}
      audience={item.audience}
      elements={item.elements}
      next={{ href: dashboardHref(next.slug), title: next.title, label: "Next dashboard", art: <DashboardArt slug={next.slug} className="h-full w-full" /> }}
      markdown={twinPath(dashboardHref(slug))}
    >
      {children}
    </ShowcasePage>
  );
}
