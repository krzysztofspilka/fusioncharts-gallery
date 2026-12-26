import { Link } from "@/components/Link";
import type { ReactNode } from "react";
import { PageHeader, SIDEBAR_PAGE } from "@/components/PageHeader";
import { ArrowRightIcon } from "@/components/Icon";
import { chartHref, getChart } from "@/lib/catalog";
import { Crumbs, PrevNextLinks, type Crumb } from "@/components/DetailNav";
import type { Neighbour } from "@/lib/neighbours";

export interface ShowcaseElement {
  name: string;
  text: string;
  /** The demo of the chart that draws it, by its slug. */
  chart?: string;
}

/**
 * The page around one live showcase, shared by dashboards and map examples, laid out like a chart page:
 * breadcrumbs with Prev and Next, the heading, the live piece, then whose job it is, the charts behind it and the next item.
 * A `compact` header is just the title, so the live piece starts higher: see docs/dashboards/DESIGN.md.
 */
export function ShowcasePage({
  noun,
  trail,
  neighbours,
  title,
  summary,
  compact = false,
  about,
  audience,
  fit,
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
  title: string;
  summary: string;
  /** The compact header dashboards use: a title on its own and less room above the live piece. */
  compact?: boolean;
  about: string[];
  audience?: string;
  /** Why FusionCharts fits this screen, over the list of its charts. */
  fit?: string;
  elements: ShowcaseElement[];
  next: { href: string; title: string; label: string; art: ReactNode };
  /** The address of the page's Markdown twin, linked beside the About heading. */
  markdown?: string;
  children: ReactNode;
}) {
  return (
    <div className={compact ? "pb-20 pt-8" : "page-room"}>
      <div className={SIDEBAR_PAGE}>
        {compact ? (
          <>
            <Crumbs trail={trail} current={title} />
            <div className="mt-3 flex items-center justify-between gap-x-8">
              <h1 className="pop-title pop-title-compact min-w-0 text-ink">{title}</h1>
              <PrevNextLinks prev={neighbours.prev} next={neighbours.next} tight />
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Crumbs trail={trail} current={title} />
              <PrevNextLinks prev={neighbours.prev} next={neighbours.next} />
            </div>
            <div className="mt-9">
              <PageHeader title={title} subtitle={summary} />
            </div>
          </>
        )}
      </div>

      <h2 className="sr-only">Live demo</h2>
      <div className={`${SIDEBAR_PAGE} ${compact ? "mt-7" : "mt-9"}`} data-dense="">{children}</div>

      <div className={SIDEBAR_PAGE}>
        <section className="mt-20 grid gap-12 border-t border-line pt-14 lg:grid-cols-2 lg:gap-20" aria-labelledby="showcase-about">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 id="showcase-about" className="pop-heading">
                About this {noun}
              </h2>
              {markdown && (
                <Link
                  href={markdown}
                  target="_blank"
                  rel="noopener"
                  title={`This ${noun} as Markdown, for AI agents and plain-text readers`}
                  className="pop-button"
                >
                  Markdown
                </Link>
              )}
            </div>
            <div className="mt-5 space-y-5 text-base leading-7 text-muted">
              {about.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {audience && (
              <dl className="mt-6">
                <dt className="text-note font-medium text-muted">Designed for</dt>
                <dd className="mt-1 text-base font-medium text-ink">{audience}</dd>
              </dl>
            )}
          </div>
          <div>
            <h2 className="pop-heading">The charts behind it</h2>
            {fit && <p className="mt-3 text-base leading-7 text-muted">{fit}</p>}
            <ul className="mt-4 divide-y divide-line border-y border-line text-base leading-7 text-muted">
              {elements.map(({ name, text, chart }) => {
                const meta = chart ? getChart(chart) : undefined;
                return (
                  <li key={name} className="py-3">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="font-semibold text-ink">{name}</span>
                      {meta && (
                        <Link href={chartHref(meta)} className="text-sm font-semibold text-brand hover:underline">
                          {meta.title}
                        </Link>
                      )}
                    </p>
                    <p>{text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <div className="mt-16 flex justify-end">
          <Link
            href={next.href}
            className="pop-tile dash-tile group flex w-full items-center gap-4 p-3 md:w-96"
          >
            <span className="grid h-14 w-24 shrink-0 place-items-center rounded-lg art-panel p-1.5">{next.art}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-note font-medium text-muted">{next.label}</span>
              <span className="block text-base font-bold leading-6 text-ink">{next.title}</span>
            </span>
            <ArrowRightIcon size={16} className="shrink-0 text-dim transition group-hover:translate-x-0.5 group-hover:text-ink" />
          </Link>
        </div>
      </div>
    </div>
  );
}
