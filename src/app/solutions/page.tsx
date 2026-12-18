import type { Metadata } from "next";
import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";
import { SolutionsGallery } from "@/components/solutions/SolutionsGallery";

export const metadata: Metadata = {
  title: "Solutions",
  description: "How teams in twelve industries use FusionCharts, with live dashboards to try.",
};

export default function SolutionsPage() {
  return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <PageHeader title="Solutions" subtitle="How teams in each industry put FusionCharts to work" />
      <div className="mt-10">
        <SolutionsGallery />
      </div>
    </div>
  );
}
