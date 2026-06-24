import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getChart, LIVE, related } from "@/lib/catalog";
import { Breadcrumbs, PrevNext } from "@/components/DetailNav";
import { ChartFrame } from "@/components/ChartFrame";
import { MiniGlyph } from "@/components/MiniGlyph";
import { ArrowRightIcon } from "@/components/Icon";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return LIVE.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const meta = getChart(slug);
  if (!meta || meta.status !== "live") return {};
  return {
    title: meta.title,
    description: meta.description,
  };
}

export default async function ChartPage({ params }: Params) {
  const { slug } = await params;
  const meta = getChart(slug);
  if (!meta || meta.status !== "live") notFound();

  const relations = related(slug);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs slug={slug} />
        <PrevNext slug={slug} />
      </div>

      <header className="mt-6 max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{meta.title}</h1>
        {meta.tags.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tags">
            {meta.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md border border-line bg-surface px-2 py-1 text-xs font-medium text-dim"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}
      </header>

      <div className="mt-6">
        <ChartFrame slug={slug} />
      </div>

      {/* description below the chart, like the Highcharts demo layout */}
      <section className="mt-8 max-w-3xl">
        <h2 className="text-sm font-semibold text-ink">About this chart</h2>
        <p className="mt-2 text-base leading-7 text-muted">{meta.description}</p>
      </section>

      {meta.useCases.length > 0 && (
        <section className="mt-8 max-w-3xl">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-dim">Common uses</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {meta.useCases.map((use) => (
              <li
                key={use}
                className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-muted"
              >
                {use}
              </li>
            ))}
          </ul>
        </section>
      )}

      {relations.length > 0 && (
        <section className="mt-10 border-t border-line pt-8">
          <h2 className="text-sm font-semibold text-ink">Related demos</h2>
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
                <ArrowRightIcon
                  size={15}
                  className="shrink-0 text-dim opacity-0 transition group-hover:opacity-100"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
