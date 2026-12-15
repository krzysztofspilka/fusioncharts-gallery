"use client";

import { readableOn } from "@/lib/builder/palette";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { GROUPS, mapAlias, matchesQuery, type ChartMeta } from "@/lib/catalog";
import { loadFusion } from "@/lib/fusion";
import { LAB, LAB_NAME, matchesLab, type LabItem } from "@/lib/lab";
import { LabArt } from "@/components/LabArt";
import { cn } from "@/lib/cn";
import { MiniGlyph } from "@/components/MiniGlyph";
import { GlobeIcon, SearchIcon } from "@/components/Icon";

const ALL = "all";
const ADVANCED = "advanced";

const TINT: Record<string, string> = {
  advanced: "#ef4444",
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

const tintStyle = (group: string) => {
  const c = TINT[group] ?? "#6d4bff";
  return { backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${c} 28%, var(--surface-2)) 0%, color-mix(in srgb, ${c} 9%, var(--bg)) 100%)` };
};

function warmChart(item: ChartMeta) {
  void loadFusion(item.packs, mapAlias(item)).catch(() => undefined);
}

export function Gallery() {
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

  const advanced = useMemo(() => (group === ALL || group === ADVANCED ? LAB.filter((item) => matchesLab(item, query)) : []), [query, group]);

  const matchCount = advanced.length + groups.reduce((n, g) => n + g.items.length, 0);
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
              aria-label="Search the demo gallery"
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
            <FilterChip tint={TINT[ADVANCED]} active={group === ADVANCED} onClick={() => setGroup(group === ADVANCED ? ALL : ADVANCED)}>
              {LAB_NAME}
            </FilterChip>
            {GROUPS.map((g) => (
              <FilterChip key={g.id} tint={TINT[g.id]} active={group === g.id} onClick={() => setGroup(group === g.id ? ALL : g.id)}>
                {g.label}
              </FilterChip>
            ))}
          </div>
        </div>
      </div>

      {groups.length === 0 && advanced.length === 0 ? (
        <p className="py-16 text-center text-muted">No charts match “{query}”. Try another keyword.</p>
      ) : (
        <div className="space-y-12">
          {advanced.length > 0 && (
            <section aria-labelledby={`gh-${ADVANCED}`}>
              <div className="mb-4 border-b border-line pb-2.5">
                <h2 id={`gh-${ADVANCED}`} className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">
                  {LAB_NAME}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {advanced.map((item) => (
                  <AdvancedTile key={item.slug} item={item} />
                ))}
              </div>
            </section>
          )}
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`gh-${g.id}`}>
              <div className="mb-4 border-b border-line pb-2.5">
                <h2 id={`gh-${g.id}`} className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">
                  {g.label}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {g.items.map((item) => (
                  <Tile key={item.slug} item={item} group={g.id} />
                ))}
                {g.id === "maps" && !query.trim() && <ExplorerTile />}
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

function Tile({ item, group }: { item: ChartMeta; group: string }) {
  return (
    <Link href={`/c/${item.slug}`} className={tileClass} onPointerEnter={() => warmChart(item)} onFocus={() => warmChart(item)} onTouchStart={() => warmChart(item)}>
      <div className="relative grid aspect-[16/9] place-items-center overflow-hidden border-b border-line" style={tintStyle(group)}>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_0%,rgba(109,75,255,0.18),transparent_60%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="relative transition-transform duration-300 ease-out group-hover:scale-110">
          <MiniGlyph type={item.type} className="h-20 w-36" />
        </div>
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

function AdvancedTile({ item }: { item: LabItem }) {
  return (
    <Link href={`/advanced/${item.slug}`} className={tileClass}>
      <div className="relative grid aspect-[16/9] place-items-center overflow-hidden bg-[#0c0b14] p-4">
        <LabArt slug={item.slug} className="h-full w-full opacity-85 transition duration-300 group-hover:opacity-100" />
      </div>
      <div className="px-4 py-3">
        <h3 className="truncate text-sm font-semibold text-ink">{item.title}</h3>
        <p className="mt-0.5 line-clamp-2 min-h-9 text-xs leading-[1.125rem] text-muted">{item.tagline}</p>
      </div>
    </Link>
  );
}

function ExplorerTile() {
  return (
    <Link href="/maps" className={cn(tileClass, "border-dashed")}>
      <div className="grid aspect-[16/9] place-items-center border-b border-line text-brand" style={tintStyle("maps")}>
        <GlobeIcon size={44} />
      </div>
      <div className="px-4 py-3">
        <h3 className="text-sm font-semibold text-ink">Map Explorer</h3>
        <p className="mt-0.5 line-clamp-2 min-h-9 text-xs leading-[1.125rem] text-muted">Browse and render any of the 2,000+ FusionCharts maps.</p>
        <div className="mt-2.5 flex flex-wrap gap-1">
          <span className="rounded-md bg-surface2 px-1.5 py-0.5 text-[11px] font-medium text-muted">all maps</span>
        </div>
      </div>
    </Link>
  );
}
