import { readableOn } from "@/lib/builder/palette";
import { useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { chartHref, groupsIn, mapAlias, matchesQuery, type Category, type ChartMeta } from "@/lib/catalog";
import { loadFusion } from "@/lib/fusion";
import { thumbnailPath } from "@/lib/routes";
import { withBase } from "@/lib/base-path";
import { cn } from "@/lib/cn";
import { SearchIcon } from "@/components/Icon";
import { CustomBadge } from "@/components/CustomBadge";
import { Link } from "@/components/Link";
import { GROUP_PARAM } from "@/components/DetailNav";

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
  stock: "#22c55e",
  market: "#0ea5e9",
  custom: "#94a3b8",
};

/** Fetches a chart's modules when a reader points at or focuses its tile, so its page draws sooner. Nothing loads before that. */
function warmChart(item: ChartMeta) {
  void loadFusion(item.packs, mapAlias(item)).catch(() => undefined);
}

export function Gallery({ category = "charts" }: { category?: Category }) {
  const sections = useMemo(() => groupsIn(category), [category]);
  const [query, setQuery] = useState("");
  // The address carries the group shown, so a group's breadcrumb on a demo page, or a shared link, opens the gallery on it.
  const asked = useSyncExternalStore(subscribeToAddress, groupInAddress, () => ALL);
  const group = sections.some((g) => g.id === asked) ? asked : ALL;

  const groups = useMemo(
    () =>
      sections
        .filter((g) => group === ALL || g.id === group)
        .map((g) => ({ ...g, items: g.items.filter((c) => matchesQuery(c, query)) }))
        .filter((g) => g.items.length > 0),
    [sections, query, group],
  );

  const matchCount = groups.reduce((n, g) => n + g.items.length, 0);
  const filtered = query.trim() !== "" || group !== ALL;

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 mb-8 bg-bg/90 px-4 py-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-ml-10 lg:-mr-3 lg:pl-10 lg:pr-3">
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
              className="pop-field h-13 w-full pl-11 pr-4 text-base"
            />
          </div>
          <p className="shrink-0 text-note text-dim" aria-live="polite">
            {filtered ? `${matchCount} chart${matchCount === 1 ? "" : "s"}` : ""}
          </p>
          </div>
          <div role="group" aria-label="Filter by category" className="-my-1 flex items-center gap-1.5 py-1 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none] sm:flex-wrap">
            <FilterChip active={group === ALL} onClick={() => setGroup(ALL)}>
              All
            </FilterChip>
            {sections.map((g) => (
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
        <div className="space-y-16">
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`gh-${g.id}`}>
              <div className="mb-5">
                <h2 id={`gh-${g.id}`} className="pop-heading">
                  {g.label}
                </h2>
                {g.note && <p className="mt-1 text-sm text-muted">{g.note}</p>}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {g.items.map((item) => (
                  <Tile key={item.slug} item={item} tint={TINT[g.id]} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

const addressListeners = new Set<() => void>();

function subscribeToAddress(listener: () => void): () => void {
  addressListeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    addressListeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function groupInAddress(): string {
  return new URLSearchParams(window.location.search).get(GROUP_PARAM) ?? ALL;
}

/** Shows one group, or all of them, and puts the choice in the address in place of the current entry. */
function setGroup(next: string) {
  const url = new URL(window.location.href);
  if (next === ALL) url.searchParams.delete(GROUP_PARAM);
  else url.searchParams.set(GROUP_PARAM, next);
  window.history.replaceState(window.history.state, "", url);
  addressListeners.forEach((listener) => listener());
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
      className="pop-chip inline-flex min-h-10 shrink-0 items-center px-3.5 text-sm font-semibold"
    >
      {children}
    </button>
  );
}

const tileClass =
  "pop-tile group block overflow-hidden";

const thumbClass = "aspect-[16/9] overflow-hidden border-b border-line bg-surface";

/** A tile's picture: one image per theme from /thumbs (see `lib/thumbs`), loaded as the tile nears the screen. */
const thumbImage = "block h-full w-full ";

function Tile({ item, tint }: { item: ChartMeta; tint?: string }) {
  return (
    <Link href={chartHref(item)} className={tileClass} style={tint ? ({ "--pop": tint } as CSSProperties) : undefined} onPointerEnter={() => warmChart(item)} onFocus={() => warmChart(item)} onTouchStart={() => warmChart(item)}>
      <div className={thumbClass}>
        <img src={withBase(thumbnailPath("dark", item.slug))} alt="" width={160} height={90} loading="lazy" decoding="async" className={cn(thumbImage, "[[data-theme=light]_&]:hidden")} />
        <img src={withBase(thumbnailPath("light", item.slug))} alt="" width={160} height={90} loading="lazy" decoding="async" className={cn(thumbImage, "hidden [[data-theme=light]_&]:block")} />
      </div>
      <div className="px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="truncate text-base font-bold text-ink">{item.title}</h3>
          {item.custom && <CustomBadge />}
        </div>
        <p className="mt-0.5 line-clamp-2 min-h-10 text-note leading-5 text-muted">{item.blurb}</p>
      </div>
    </Link>
  );
}
