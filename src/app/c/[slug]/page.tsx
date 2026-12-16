import { PageHeader } from "@/components/PageHeader";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CHARTS, getChart, related } from "@/lib/catalog";
import { getContent } from "@/lib/catalog/content";
import { Breadcrumbs, PrevNext } from "@/components/DetailNav";
import { ChartFrame } from "@/components/ChartFrame";
import { MiniGlyph } from "@/components/MiniGlyph";
import { ArrowRightIcon } from "@/components/Icon";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CHARTS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const meta = getChart(slug);
  if (!meta) return {};
  return { title: meta.title, description: meta.blurb };
}

function splitPoint(point: string): [string, string] {
  const i = point.indexOf(": ");
  return i > 0 ? [point.slice(0, i), point.slice(i + 2)] : ["", point];
}

export default async function ChartPage({ params }: Params) {
  const { slug } = await params;
  const meta = getChart(slug);
  const content = getContent(slug);
  if (!meta || !content) notFound();

  const relations = related(slug);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs slug={slug} />
        <PrevNext slug={slug} />
      </div>

      <div className="mt-6 max-w-3xl">
        <PageHeader title={meta.title} subtitle={meta.blurb} />
        {meta.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tags">
            {meta.tags.map((tag) => (
              <li key={tag} className="rounded-md border border-line bg-surface px-2 py-1 text-xs font-medium text-dim">
                {tag}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6">
        <ChartFrame slug={slug} />
      </div>

      <section className="mt-8 max-w-3xl" aria-labelledby="about-chart">
        <h2 id="about-chart" className="text-sm font-semibold text-ink">
          About this chart
        </h2>
        <p className="mt-2 text-base leading-7 text-muted">{content.description}</p>
      </section>

      <section className="mt-8 max-w-3xl" aria-labelledby="best-for">
        <h2 id="best-for" className="text-sm font-semibold text-ink">
          Where it works best
        </h2>
        <p className="mt-2 text-base leading-7 text-muted">{content.bestFor.intro}</p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-base leading-7 text-muted marker:text-brand">
          {content.bestFor.points.map((point) => {
            const [label, text] = splitPoint(point);
            return (
              <li key={point}>
                {label && <strong className="font-semibold text-ink">{label}: </strong>}
                {text}
              </li>
            );
          })}
        </ul>
      </section>

      {relations.length > 0 && (
        <section className="mt-10 border-t border-line pt-8" aria-labelledby="related-charts">
          <h2 id="related-charts" className="text-sm font-semibold text-ink">
            Related charts
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relations.map((item) => (
              <Link
                key={item.slug}
                href={`/c/${item.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition hover:border-line-strong hover:bg-surface2"
              >
                <div className="grid h-10 w-14 shrink-0 place-items-center rounded-lg bg-surface2 transition group-hover:bg-bg">
                  <MiniGlyph type={item.type} />
                </div>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{item.title}</span>
                <ArrowRightIcon size={15} className="shrink-0 text-dim opacity-0 transition group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
