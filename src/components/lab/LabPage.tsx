import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getLab, LAB, LAB_NAME } from "@/lib/lab";
import { LabArt } from "@/components/LabArt";
import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";
import { ArrowRightIcon, ChevronLeftIcon } from "@/components/Icon";

export function labMetadata(slug: string): Metadata {
  const item = getLab(slug);
  return item ? { title: `${item.title} | ${LAB_NAME} chart`, description: item.tagline } : {};
}

export function LabPage({ slug, children }: { slug: string; children: ReactNode }) {
  const item = getLab(slug);
  if (!item) return null;
  const index = LAB.findIndex((l) => l.slug === slug);
  const next = LAB[(index + 1) % LAB.length];

  return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-dim transition hover:text-ink">
        <ChevronLeftIcon size={15} /> Charts
      </Link>

      <div className="mt-4">
        <PageHeader
          eyebrow={<span className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">{LAB_NAME}</span>}
          title={item.title}
          subtitle={item.summary}
        />
      </div>

      <div className="mt-10">
        {children}
      </div>

      <section className="mt-10 grid gap-8 border-t border-line pt-8 md:grid-cols-[1fr_auto]" aria-labelledby="how-built">
        <div>
          <h2 id="how-built" className="text-sm font-semibold text-ink">
            How it’s built
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-base leading-7 text-muted marker:text-brand">
            {item.built.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
        <Link
          href={`/advanced/${next.slug}`}
          className="group flex w-full items-center gap-4 self-start overflow-hidden rounded-xl border border-line bg-surface p-3 transition hover:border-brand/50 md:w-80"
        >
          <span className="grid h-14 w-24 shrink-0 place-items-center rounded-lg bg-[#0c0b14] p-1.5">
            <LabArt slug={next.slug} className="h-full w-full" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Next advanced chart</span>
            <span className="block truncate text-sm font-semibold text-ink">{next.title}</span>
          </span>
          <ArrowRightIcon size={16} className="shrink-0 text-dim transition group-hover:translate-x-0.5 group-hover:text-ink" />
        </Link>
      </section>
    </div>
  );
}
