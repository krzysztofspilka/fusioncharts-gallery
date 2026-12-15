import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";
import type { Metadata } from "next";
import { ChartBuilderLoader } from "@/components/builder/ChartBuilderLoader";

export const metadata: Metadata = {
  title: "Chart Builder",
  description: "Style a FusionCharts chart, edit its data and export a ready-to-use theme.",
};

export default function ChartBuilderPage() {
  return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <PageHeader title="Chart Builder" subtitle="Customize the charts to match your design system" />
      <div className="mt-10">
        <ChartBuilderLoader />
      </div>
    </div>
  );
}
