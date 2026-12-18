import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DASHBOARDS, getDashboard } from "@/lib/dashboards";
import { DashboardPage, dashboardMetadata } from "@/components/dashboards/DashboardPage";
import { DashboardView } from "@/components/dashboards/registry";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return DASHBOARDS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  return dashboardMetadata(slug);
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  if (!getDashboard(slug)) notFound();
  return (
    <DashboardPage slug={slug}>
      <DashboardView slug={slug} />
    </DashboardPage>
  );
}
