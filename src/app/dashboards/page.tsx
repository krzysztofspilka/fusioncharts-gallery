import type { Metadata } from "next";
import { DashboardGallery } from "@/components/dashboards/DashboardGallery";
import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Dashboards",
  description: "Live dashboards built with FusionCharts, each running on simulated data in your browser.",
};

export default function DashboardsPage() {
  return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <PageHeader title="Dashboards" subtitle="Complete screens built with FusionCharts, running live in your browser" />
      <div className="mt-10">
        <DashboardGallery />
      </div>
    </div>
  );
}
