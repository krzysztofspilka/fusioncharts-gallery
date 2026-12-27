import { CATEGORY_HOME, categoryOf, chartHref, getChart, groupOf } from "@/lib/catalog";
import { Link } from "@/components/Link";
import { MarkdownLink, type Twin } from "@/components/MarkdownLink";

/** A page above the current one in the breadcrumb trail, which links to it. A crumb without a link is a plain label. */
export interface Crumb {
  label: string;
  href?: string;
}

/**
 * Links are calm: in the muted text color, and underlined only when pointed at or reached with the keyboard. Under a finger they are as tall as
 * the site's other small links, 40 px; with a mouse they keep the height of their line.
 */
const CRUMB_LINK =
  "rounded-sm text-muted decoration-1 underline-offset-4 transition hover:text-ink hover:underline focus-visible:underline pointer-coarse:inline-flex pointer-coarse:min-h-10 pointer-coarse:items-center";

/** The trail above a detail page's heading, ending with the page itself. The link to the page's Markdown `twin` stands at the right end of its line. */
export function Crumbs({ trail, current, twin }: { trail: Crumb[]; current: string; twin?: Twin }) {
  const nav = (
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
        {/* A phone has no room for the page's own name, which its title repeats right below. */}
        <li className="flex items-center gap-1.5 max-sm:sr-only">
          <span aria-hidden="true">/</span>
          <span className="font-medium text-ink" aria-current="page">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
  return twin ? (
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
      {nav}
      <span className="ml-auto flex">
        <MarkdownLink {...twin} />
      </span>
    </div>
  ) : (
    nav
  );
}

export function Breadcrumbs({ slug }: { slug: string }) {
  const meta = getChart(slug);
  const group = groupOf(slug);
  if (!meta) return null;
  const home = CATEGORY_HOME[categoryOf(slug)];
  // A group, such as Interactive, opens its gallery at that group.
  const trail = [{ label: home.label, href: home.href }, ...(group ? [{ label: group.label, href: `${home.href}#${group.id}` }] : [])];
  return <Crumbs trail={trail} current={meta.title} twin={{ path: chartHref(meta), what: "This example" }} />;
}
