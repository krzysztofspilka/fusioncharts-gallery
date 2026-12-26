import { CATEGORY_HOME, categoryOf, chartHref, getChart, groupOf, neighbors } from "@/lib/catalog";
import { Link } from "@/components/Link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icon";
import type { Neighbour } from "@/lib/neighbours";

/** A page above the current one in the breadcrumb trail, which links to it. A crumb without a link is a plain label. */
export interface Crumb {
  label: string;
  href?: string;
}

/** The query parameter that opens the Charts or Stock gallery on one group, as the group's breadcrumb does. */
export const GROUP_PARAM = "group";

/**
 * Links read as links, underlined, and calm: in the muted text colour until hovered. Under a finger they are as tall as
 * the site's other small links, 40 px; with a mouse they keep the height of their line.
 */
const CRUMB_LINK =
  "rounded-sm text-muted underline decoration-line-strong decoration-1 underline-offset-4 transition hover:text-ink hover:decoration-current pointer-coarse:inline-flex pointer-coarse:min-h-10 pointer-coarse:items-center";

/** The trail above a detail page's heading, ending with the page itself. */
export function Crumbs({ trail, current }: { trail: Crumb[]; current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-dim">
      <ol className="flex flex-wrap items-center gap-1.5">
        {trail.map((c, i) => (
          <li key={c.label} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true">/</span>}
            {c.href ? (
              <Link href={c.href} className={CRUMB_LINK}>
                {c.label}
              </Link>
            ) : (
              <span className="text-muted">{c.label}</span>
            )}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true">/</span>
          <span className="font-medium text-ink" aria-current="page">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}

const STEP = "pop-button";

/** `tight` is for a row shared with a page's heading: arrows alone, whose names show on hover. */
export function PrevNextLinks({ prev, next, tight = false }: { prev?: Neighbour; next?: Neighbour; tight?: boolean }) {
  const name = tight ? "sr-only" : "hidden max-w-[15rem] truncate sm:inline";
  return (
    <div className="flex items-center gap-2">
      {prev ? (
        <Link href={prev.href} rel="prev" title={tight ? prev.title : undefined} className={STEP}>
          <ChevronLeftIcon size={15} />
          <span className={name}>{prev.title}</span>
          {!tight && <span className="sm:hidden">Prev</span>}
        </Link>
      ) : null}
      {next ? (
        <Link href={next.href} rel="next" title={tight ? next.title : undefined} className={STEP}>
          <span className={name}>{next.title}</span>
          {!tight && <span className="sm:hidden">Next</span>}
          <ChevronRightIcon size={15} />
        </Link>
      ) : null}
    </div>
  );
}

export function Breadcrumbs({ slug }: { slug: string }) {
  const meta = getChart(slug);
  const group = groupOf(slug);
  if (!meta) return null;
  const home = CATEGORY_HOME[categoryOf(slug)];
  // A group, such as Interactive, opens its gallery showing that group only.
  const trail = [{ label: home.label, href: home.href }, ...(group ? [{ label: group.label, href: `${home.href}?${GROUP_PARAM}=${group.id}` }] : [])];
  return <Crumbs trail={trail} current={meta.title} />;
}

export function PrevNext({ slug }: { slug: string }) {
  const { prev, next } = neighbors(slug);
  const link = (c: { slug: string; title: string }) => ({ href: chartHref(c), title: c.title });
  return <PrevNextLinks prev={prev && link(prev)} next={next && link(next)} />;
}
