import Link from "next/link";
import { LIVE, DEFAULT_SLUG } from "@/lib/catalog";
import { Gallery } from "@/components/Gallery";
import { ArrowRightIcon } from "@/components/Icon";

export default function GalleryPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
      <header className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {LIVE.length} newly added demos for React and Next.js
        </span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-[2.4rem] sm:leading-[1.1]">
          FusionCharts chart demos
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Browse the FusionCharts library the way you&apos;d actually use it. Every tile opens a real,
          interactive render — switch theme, read the underlying data and copy the exact code. Search
          by chart name, tag or use case.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/c/${DEFAULT_SLUG}`}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand2"
          >
            Open a chart <ArrowRightIcon size={16} />
          </Link>
        </div>
      </header>

      <div className="mt-10">
        <Gallery />
      </div>
    </div>
  );
}
