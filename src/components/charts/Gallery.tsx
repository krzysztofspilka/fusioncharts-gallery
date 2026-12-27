import type { CSSProperties } from "react";
import { chartHref, groupOf, groupsIn, mapAlias, type Category, type ChartMeta } from "@/lib/catalog";
import { loadFusion } from "@/lib/fusion";
import { thumbnailPath } from "@/lib/routes";
import { withBase } from "@/lib/base-path";
import { cn } from "@/lib/cn";
import { CustomBadge } from "@/components/CustomBadge";
import { Link } from "@/components/Link";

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

/** Every demo of a category, a grid of tiles for each group. A group's breadcrumb on a demo page opens it at that group. */
export function Gallery({ category = "charts" }: { category?: Category }) {
  return (
    <div className="space-y-14">
      {groupsIn(category).map((group) => (
        <section key={group.id} id={group.id} aria-labelledby={`gh-${group.id}`}>
          <div className="mb-5">
            <h2 id={`gh-${group.id}`} className="pop-heading">
              {group.label}
            </h2>
            {group.note && <p className="mt-1 text-sm text-muted">{group.note}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map((item) => (
              <Tile key={item.slug} item={item} tint={TINT[group.id]} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** The charts that start from one chart, on its page. Each keeps the color of its own section. */
export function ChartFamily({ items }: { items: readonly ChartMeta[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => (
        <Tile key={item.slug} item={item} tint={TINT[groupOf(item.slug)!.id]} small />
      ))}
    </div>
  );
}

const tileClass =
  "pop-tile group block overflow-hidden";

const thumbClass = "aspect-[16/9] overflow-hidden border-b border-line bg-surface";

/** A tile's picture: one image per theme from /thumbs (see `lib/thumbs`), loaded as the tile nears the screen. */
const thumbImage = "block h-full w-full ";

/** `small` ones leave out the line about the chart. */
function Tile({ item, tint, small }: { item: ChartMeta; tint?: string; small?: boolean }) {
  return (
    <Link href={chartHref(item)} className={tileClass} style={tint ? ({ "--pop": tint } as CSSProperties) : undefined} onPointerEnter={() => warmChart(item)} onFocus={() => warmChart(item)} onTouchStart={() => warmChart(item)}>
      <div className={thumbClass}>
        <img src={withBase(thumbnailPath("dark", item.slug))} alt="" width={160} height={90} loading="lazy" decoding="async" className={cn(thumbImage, "[[data-theme=light]_&]:hidden")} />
        <img src={withBase(thumbnailPath("light", item.slug))} alt="" width={160} height={90} loading="lazy" decoding="async" className={cn(thumbImage, "hidden [[data-theme=light]_&]:block")} />
      </div>
      <div className="px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-base leading-snug font-bold text-ink">{item.title}</h3>
          {item.custom && <CustomBadge />}
        </div>
        {!small && <p className="mt-0.5 line-clamp-2 min-h-10 text-note leading-5 text-muted">{item.blurb}</p>}
      </div>
    </Link>
  );
}
