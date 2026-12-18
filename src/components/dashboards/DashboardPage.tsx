import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DASHBOARD_ORDER, dashboardHref, getDashboard } from "@/lib/dashboards";
import { DashboardArt } from "@/components/dashboards/DashboardArt";
import { ShowcasePage } from "@/components/showcase/ShowcasePage";

export function dashboardMetadata(slug: string): Metadata {
  const item = getDashboard(slug);
  return item ? { title: `${item.title} dashboard`, description: item.tagline } : {};
}

export function DashboardPage({ slug, children }: { slug: string; children: ReactNode }) {
  const item = getDashboard(slug);
  if (!item) return null;
  const index = DASHBOARD_ORDER.findIndex((d) => d.slug === slug);
  const next = DASHBOARD_ORDER[(index + 1) % DASHBOARD_ORDER.length];

  return (
    <ShowcasePage
      noun="dashboard"
      back={{ href: "/dashboards", label: "Dashboards" }}
      eyebrow={item.category}
      title={item.title}
      summary={item.summary}
      about={item.about}
      audience={item.audience}
      elements={item.elements}
      next={{ href: dashboardHref(next.slug), title: next.title, label: "Next dashboard", art: <DashboardArt slug={next.slug} className="h-full w-full" /> }}
    >
      {children}
    </ShowcasePage>
  );
}
