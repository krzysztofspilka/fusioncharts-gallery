"use client";

import { readableOn } from "@/lib/builder/palette";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { GROUPS, mapAlias, matchesQuery, type ChartMeta } from "@/lib/catalog";
import { loadFusion } from "@/lib/fusion";
import { cn } from "@/lib/cn";
import { SearchIcon } from "@/components/Icon";

const ALL = "all";

const TINT: Record<string, string> = {
  "column-bar": "#6d4bff",
  "line-area": "#28d9c5",
  combination: "#5b8def",
  scroll: "#38bdf8",
  "pie-donut": "#ff6b9d",
  xy: "#f5a623",
  relationship: "#3dd68c",
  kpi: "#ff7a59",
  realtime: "#a3e635",
  interactive: "#d946ef",
  maps: "#10b981",
  "time-finance": "#eab308",
  project: "#818cf8",
};

function warmChart(item: ChartMeta) {
  void loadFusion(item.packs, mapAlias(item)).catch(() => undefined);
}

/** Thumbnail markup per slug, drawn on the server from each demo's data (see `lib/thumbs`). */
export function Gallery({ thumbs }: { thumbs: Record<string, string> }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(ALL);

  useEffect(() => {
    const warm = () => void loadFusion(["charts"]).catch(() => undefined);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warm, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const groups = useMemo(
    () =>
      GROUPS.filter((g) => group === ALL || g.id === group)
        .map((g) => ({ ...g, items: g.items.filter((c) => matchesQuery(c, query)) }))
        .filter((g) => g.items.length > 0),
    [query, group],
  );

  const matchCount = groups.reduce((n, g) => n + g.items.length, 0);
  const filtered = query.trim() !== "" || group !== ALL;

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 mb-8 bg-bg/90 px-4 py-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
          <div className="relative w-full max-w-xl">
            <SearchIcon size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search charts or tags"
              aria-label="Search the chart gallery"
              className="h-13 w-full rounded-xl border border-line bg-surface pl-11 pr-4 text-base text-ink placeholder:text-dim focus:border-line-strong"
            />
          </div>
          <p className="shrink-0 text-xs text-dim" aria-live="polite">
            {filtered ? `${matchCount} chart${matchCount === 1 ? "" : "s"}` : ""}
          </p>
          </div>
          <div role="group" aria-label="Filter by category" className="flex flex-wrap items-center gap-1.5">
            <FilterChip active={group === ALL} onClick={() => setGroup(ALL)}>
              All
            </FilterChip>
            {GROUPS.map((g) => (
              <FilterChip key={g.id} tint={TINT[g.id]} active={group === g.id} onClick={() => setGroup(group === g.id ? ALL : g.id)}>
                {g.label}
              </FilterChip>
            ))}
          </div>
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="py-16 text-center text-muted">No charts match “{query}”. Try another keyword.</p>
      ) : (
        <div className="space-y-12">
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`gh-${g.id}`}>
              <div className="mb-4 border-b border-line pb-2.5">
                <h2 id={`gh-${g.id}`} className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">
                  {g.label}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {g.items.map((item) => (
                  <Tile key={item.slug} item={item} thumb={thumbs[item.slug] ?? ""} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({ active, onClick, tint, children }: { active: boolean; onClick: () => void; tint?: string; children: React.ReactNode }) {
  const color = tint ?? "#6d4bff";
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      style={
        active
          ? { backgroundColor: color, borderColor: color, color: readableOn(color) }
          : {
              borderColor: `color-mix(in srgb, ${color} 70%, var(--border))`,
              backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`,
              color: `color-mix(in srgb, ${color} 45%, var(--text))`,
            }
      }
      className={cn("inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition", !active && "hover:brightness-125")}
    >
      {children}
    </button>
  );
}

const tileClass =
  "group block overflow-hidden rounded-xl border border-line bg-surface transition duration-200 ease-out hover:-translate-y-1 hover:border-brand/50 hover:shadow-[0_24px_48px_-24px_rgba(109,75,255,0.5)]";

const thumbClass = "aspect-[16/9] overflow-hidden border-b border-line bg-surface";

/** Text in the markup is tiny on purpose: about 7 px at a typical tile width. */
const thumbStyle = { fill: "var(--text-dim)", fontSize: 4 };

function Tile({ item, thumb }: { item: ChartMeta; thumb: string }) {
  return (
    <Link href={`/c/${item.slug}`} className={tileClass} onPointerEnter={() => warmChart(item)} onFocus={() => warmChart(item)} onTouchStart={() => warmChart(item)}>
      <div className={thumbClass}>
        <svg
          viewBox="0 0 160 90"
          aria-hidden="true"
          focusable="false"
          className="block h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          style={thumbStyle}
          dangerouslySetInnerHTML={{ __html: thumb }}
        />
      </div>
      <div className="px-4 py-3">
        <h3 className="truncate text-sm font-semibold text-ink">{item.title}</h3>
        <p className="mt-0.5 line-clamp-2 min-h-9 text-xs leading-[1.125rem] text-muted">{item.blurb}</p>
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
