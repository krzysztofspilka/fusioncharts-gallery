"use client";

/**
 * Demo gallery: a searchable, category-grouped grid of preview tiles. Previews
 * are lightweight static glyphs (not live charts) so the gallery stays fast; the
 * real FusionCharts render lives on each detail page. Search matches title,
 * blurb, type alias, tags and use cases.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { GROUPS, type ChartMeta } from "@/lib/catalog";
import { MiniGlyph } from "@/components/MiniGlyph";
import { ArrowRightIcon, LockIcon, SearchIcon } from "@/components/Icon";

const LIVE_GROUPS = GROUPS.filter((g) => g.items.some((c) => c.status === "live"));

export function Gallery() {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GROUPS;
    return GROUPS.map((g) => {
      const groupHit = g.label.toLowerCase().includes(q);
      const items = g.items.filter(
        (c) =>
          groupHit ||
          c.title.toLowerCase().includes(q) ||
          c.blurb.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q)) ||
          c.useCases.some((u) => u.toLowerCase().includes(q)),
      );
      return { ...g, items };
    }).filter((g) => g.items.length > 0);
  }, [query]);

  const matchCount = groups.reduce((n, g) => n + g.items.filter((c) => c.status === "live").length, 0);

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 mb-8 border-b border-line bg-bg/85 px-4 py-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <SearchIcon size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search charts, tags or use cases"
              aria-label="Search the demo gallery"
              className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm text-ink placeholder:text-dim focus:border-line-strong"
            />
          </div>
          <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
            {LIVE_GROUPS.map((g) => (
              <a
                key={g.id}
                href={`#group-${g.id}`}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
              >
                {g.label}
              </a>
            ))}
          </div>
        </div>
        {query && (
          <p className="mt-3 text-xs text-dim">
            {matchCount} chart{matchCount === 1 ? "" : "s"} match “{query}”
          </p>
        )}
      </div>

      {groups.length === 0 ? (
        <p className="py-16 text-center text-muted">No charts match “{query}”. Try another keyword.</p>
      ) : (
        <div className="space-y-12">
          {groups.map((group) => (
            <section key={group.id} id={`group-${group.id}`} aria-labelledby={`gh-${group.id}`} className="scroll-mt-36">
              <div className="mb-4 border-b border-line pb-2.5">
                <h2 id={`gh-${group.id}`} className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">
                  {group.label}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {group.items.map((item) => (
                  <Tile key={item.slug} item={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Tile({ item }: { item: ChartMeta }) {
  const live = item.status === "live";
  const preview = (
    <div className="relative grid aspect-[16/9] place-items-center overflow-hidden border-b border-line bg-gradient-to-br from-surface2 to-bg">
      {/* brand glow that fades in on hover */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_0%,rgba(109,75,255,0.18),transparent_60%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="relative transition-transform duration-300 ease-out group-hover:scale-110">
        <MiniGlyph type={item.type} className="h-20 w-36" muted={!live} />
      </div>
      {!live && (
        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-bg/80 px-2 py-0.5 text-[11px] font-medium text-muted">
          <LockIcon size={11} />
          {item.status === "soon" ? "Soon" : "N/A"}
        </span>
      )}
    </div>
  );

  if (!live) {
    return (
      <div
        title={item.status === "soon" ? "Coming soon" : "Not available in FusionCharts"}
        className="overflow-hidden rounded-xl border border-dashed border-line bg-surface/40"
      >
        {preview}
        <div className="px-4 py-3">
          <h3 className="truncate text-sm font-semibold text-dim">{item.title}</h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-dim">{item.blurb}</p>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={`/c/${item.slug}`}
      className="group block overflow-hidden rounded-xl border border-line bg-surface transition duration-200 ease-out hover:-translate-y-1 hover:border-brand/50 hover:shadow-[0_24px_48px_-24px_rgba(109,75,255,0.5)]"
    >
      {preview}
      <div className="px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-sm font-semibold text-ink">{item.title}</h3>
          <ArrowRightIcon
            size={15}
            className="shrink-0 -translate-x-1 text-dim opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
          />
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted">{item.blurb}</p>
        <div className="mt-2.5 flex flex-wrap gap-1">
          {item.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-md bg-surface2 px-1.5 py-0.5 text-[11px] font-medium text-muted">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
