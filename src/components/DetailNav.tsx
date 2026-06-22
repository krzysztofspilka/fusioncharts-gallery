/**
 * Server-rendered navigation for a chart detail page: breadcrumb trail and
 * previous/next links across the flattened live order. Both derive from the
 * catalog so they stay in sync automatically.
 */
import Link from "next/link";
import { getChart, groupOf, neighbors } from "@/lib/catalog";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icon";

export function Breadcrumbs({ slug }: { slug: string }) {
  const meta = getChart(slug);
  const group = groupOf(slug);
  if (!meta) return null;

  return (
    <nav aria-label="Breadcrumb" className="text-sm text-dim">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/" className="transition hover:text-ink">
            Charts
          </Link>
        </li>
        {group && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            <span className="text-muted">{group.label}</span>
          </li>
        )}
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true">/</span>
          <span className="text-ink" aria-current="page">
            {meta.title}
          </span>
        </li>
      </ol>
    </nav>
  );
}

export function PrevNext({ slug }: { slug: string }) {
  const { prev, next } = neighbors(slug);

  return (
    <div className="flex items-center gap-2">
      {prev ? (
        <Link
          href={`/c/${prev.slug}`}
          rel="prev"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-sm text-muted transition hover:border-line-strong hover:text-ink"
        >
          <ChevronLeftIcon size={15} />
          <span className="hidden max-w-[10rem] truncate sm:inline">{prev.title}</span>
          <span className="sm:hidden">Prev</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          href={`/c/${next.slug}`}
          rel="next"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-sm text-muted transition hover:border-line-strong hover:text-ink"
        >
          <span className="hidden max-w-[10rem] truncate sm:inline">{next.title}</span>
          <span className="sm:hidden">Next</span>
          <ChevronRightIcon size={15} />
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
