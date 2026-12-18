import { Gallery } from "@/components/Gallery";
import { PageHeader } from "@/components/PageHeader";

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-10">
      <PageHeader title="Charts" subtitle="High-performance, beautiful charts for your app" />
      <div className="mt-10">
        <Gallery />
      </div>
    </div>
  );
}
