import { Gallery } from "@/components/Gallery";
import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";

export default function HomePage() {
  return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <PageHeader title="Explore demos" subtitle="High-performance, beautiful charts for your app" />
      <div className="mt-10">
        <Gallery />
      </div>
    </div>
  );
}
