import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";
import type { Metadata } from "next";
import { MapExplorer } from "@/components/MapExplorer";

export const metadata: Metadata = {
  title: "Map Explorer",
  description: "Search and render any of the 2,000+ FusionCharts maps.",
};

export default function MapsPage() {
  return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <PageHeader title="Map Explorer" subtitle="Browse through every FusionMap" />
      <div className="mt-10">
        <MapExplorer />
      </div>
    </div>
  );
}
