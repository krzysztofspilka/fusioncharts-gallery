import { Link } from "@/components/Link";
import type { ReactNode } from "react";
import { PAGE_CONTAINER, PageHeader, SIDEBAR_PAGE } from "@/components/PageHeader";
import { ArrowRightIcon } from "@/components/Icon";
import { Crumbs, PrevNextLinks, type Crumb } from "@/components/DetailNav";
import type { Neighbour } from "@/lib/neighbours";

export interface ShowcaseElement {
  name: string;
  text: string;
}

/**
 * The page around one live showcase, shared by dashboards and map examples, laid out like a chart page:
 * breadcrumbs with Prev and Next, the heading, the live piece, then the plain-English notes and the next item.
 * With a `tagline` the header is compact, so the live piece starts higher: see docs/dashboards/DESIGN.md.
 */
export function ShowcasePage({
  noun,
  trail,
  neighbours,
  wide = false,
  title,
  summary,
  tagline,
  about,
  audience,
  elements,
  next,
  markdown,
  children,
}: {
  /** What one item is called in the notes heading, such as "dashboard". */
  noun: string;
  /** The breadcrumbs above the page, such as Dashboards / Finance. */
  trail: Crumb[];
  neighbours: { prev?: Neighbour; next?: Neighbour };
  /** Dashboards and large map examples get more room than a chart on wide screens. */
  wide?: boolean;
  title: string;
  summary: string;
  /**
   * The compact header dashboards use: a smaller title with this one line beside it, and less room above the live
   * piece. The summary then opens the About section instead of sitting under the title.
   */
  tagline?: string;
  about: string[];
  audience?: string;
  elements: ShowcaseElement[];
  next: { href: string; title: string; label: string; art: ReactNode };
  /** The address of the page's Markdown twin, linked beside the About heading. */
  markdown?: string;
  children: ReactNode;
}) {
  const container = wide ? PAGE_CONTAINER : SIDEBAR_PAGE;
  const compact = tagline !== undefined;
  const lead = compact ? [summary, ...about] : about;
  return (
    <div className={compact ? "pb-10 pt-5" : "py-10"}>
      <div className={container}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Crumbs trail={trail} current={title} />
          <PrevNextLinks prev={neighbours.prev} next={neighbours.next} />
        </div>
        {compact ? (
          <header className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-muted sm:text-base">{tagline}</p>
          </header>
        ) : (
          <div className="mt-6">
            <PageHeader title={title} subtitle={summary} />
          </div>
        )}
      </div>

      <h2 className="sr-only">Live demo</h2>
      <div className={`${container} ${compact ? "mt-5" : "mt-6"}`}>{children}</div>

      <div className={container}>
        <section className="mt-12 grid gap-10 border-t border-line pt-8 lg:grid-cols-2 lg:gap-14" aria-labelledby="showcase-about">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 id="showcase-about" className="text-sm font-semibold text-ink">
                About this {noun}
              </h2>
              {markdown && (
                <Link
                  href={markdown}
                  target="_blank"
                  rel="noopener"
                  title={`This ${noun} as Markdown, for AI agents and plain-text readers`}
                  className="inline-flex items-center rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
                >
                  Markdown
                </Link>
              )}
            </div>
            <div className="mt-3 space-y-4 text-base leading-7 text-muted">
              {lead.map((p) => (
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
