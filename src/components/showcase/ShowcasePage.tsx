import Link from "next/link";
import type { ReactNode } from "react";
import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";
import { ArrowRightIcon, ChevronLeftIcon } from "@/components/Icon";

export interface ShowcaseElement {
  name: string;
  text: string;
}

/**
 * The page around one live showcase, shared by dashboards and map examples:
 * back link and heading, the live piece, then the plain-English notes and the next item.
 */
export function ShowcasePage({
  noun,
  back,
  eyebrow,
  title,
  summary,
  about,
  audience,
  elements,
  next,
  children,
}: {
  /** What one item is called in the notes heading, such as "dashboard". */
  noun: string;
  back: { href: string; label: string };
  /** Small label above the heading, such as the category. Leave out for none. */
  eyebrow?: string;
  title: string;
  summary: string;
  about: string[];
  audience?: string;
  elements: ShowcaseElement[];
  next: { href: string; title: string; label: string; art: ReactNode };
  children: ReactNode;
}) {
  return (
    <div className="py-10">
      <div className={PAGE_CONTAINER}>
        <Link href={back.href} className="inline-flex items-center gap-1 text-sm text-dim transition hover:text-ink">
          <ChevronLeftIcon size={15} /> {back.label}
        </Link>
        <div className="mt-4">
          <PageHeader
            eyebrow={eyebrow ? <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand [[data-theme=dark]_&]:text-[#a08bff]">{eyebrow}</span> : undefined}
            title={title}
            subtitle={summary}
          />
        </div>
      </div>

      <h2 className="sr-only">Live demo</h2>
      <div className={`${PAGE_CONTAINER} mt-10`}>{children}</div>

      <div className={PAGE_CONTAINER}>
        <section className="mt-12 grid gap-10 border-t border-line pt-8 lg:grid-cols-2 lg:gap-14" aria-labelledby="showcase-about">
          <div>
            <h2 id="showcase-about" className="text-sm font-semibold text-ink">
              About this {noun}
            </h2>
            <div className="mt-3 space-y-4 text-base leading-7 text-muted">
              {about.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {audience && (
              <dl className="mt-6">
                <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Designed for</dt>
                <dd className="mt-1 text-sm font-medium text-ink">{audience}</dd>
              </dl>
            )}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink">What matters most</h2>
            <ul className="mt-3 list-disc space-y-3 pl-5 text-base leading-7 text-muted marker:text-brand">
              {elements.map((e) => (
                <li key={e.name}>
                  <span className="font-medium text-ink">{e.name}.</span> {e.text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="mt-10 flex justify-end">
          <Link
            href={next.href}
            className="dash-tile group flex w-full items-center gap-4 overflow-hidden rounded-xl border border-line bg-surface p-3 transition hover:border-brand/50 md:w-80"
          >
            <span className="grid h-14 w-24 shrink-0 place-items-center rounded-lg bg-[#0c0b14] p-1.5">{next.art}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{next.label}</span>
              <span className="block truncate text-sm font-semibold text-ink">{next.title}</span>
            </span>
            <ArrowRightIcon size={16} className="shrink-0 text-dim transition group-hover:translate-x-0.5 group-hover:text-ink" />
          </Link>
        </div>
      </div>
    </div>
  );
}
