import { useMemo, useState, useSyncExternalStore } from "react";
import { DASHBOARD_CATEGORIES, DASHBOARD_ORDER, DASHBOARD_TINT, dashboardHref, matchesDashboard, type DashboardCategory } from "@/lib/dashboards";
import { readableOn } from "@/lib/builder/palette";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import { SearchIcon } from "@/components/Icon";
import { DashboardTile } from "./DashboardTile";
import { prefetchDashboard } from "./registry";

const ALL = "all";

/** A category as it appears in the gallery's address, such as "science-health". */
function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The gallery showing one category, such as /demos/dashboards?category=finance. The category crumb on a dashboard links here. */
export function dashboardCategoryHref(category: DashboardCategory): string {
  return `${ROUTES.dashboards}?category=${categorySlug(category)}`;
}

/*
 * The chosen category lives in the address, so a crumb can open the gallery filtered and a filtered gallery can be
 * shared. A chip click replaces the address rather than adding a history entry, then tells the gallery to re-read it.
 */
const CATEGORY_EVENT = "dashboards:category";

function subscribeToCategory(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CATEGORY_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CATEGORY_EVENT, onChange);
  };
}

function categoryInAddress(): string {
  const slug = new URLSearchParams(window.location.search).get("category");
  return DASHBOARD_CATEGORIES.find((c) => categorySlug(c) === slug) ?? ALL;
}

function chooseCategory(category: string): void {
  const url = new URL(window.location.href);
  if (category === ALL) url.searchParams.delete("category");
  else url.searchParams.set("category", categorySlug(category));
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(CATEGORY_EVENT));
}

export function DashboardGallery() {
  const [query, setQuery] = useState("");
  // The server renders every category; the browser then shows the one in the address.
  const category = useSyncExternalStore(subscribeToCategory, categoryInAddress, () => ALL);

  const items = useMemo(
    () => DASHBOARD_ORDER.filter((d) => (category === ALL || d.category === category) && matchesDashboard(d, query)),
    [query, category],
  );

  const count = items.length;
  const filtered = query.trim() !== "" || category !== ALL;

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
                placeholder="Search dashboards"
                aria-label="Search dashboards"
                className="h-13 w-full rounded-xl border border-line bg-surface pl-11 pr-4 text-base text-ink placeholder:text-dim focus:border-line-strong"
              />
            </div>
            <p className="shrink-0 text-xs text-dim" aria-live="polite">
              {filtered ? `${count} dashboard${count === 1 ? "" : "s"}` : ""}
            </p>
          </div>
          <div role="group" aria-label="Filter by category" className="flex flex-wrap items-center gap-1.5">
            <Chip active={category === ALL} onClick={() => chooseCategory(ALL)}>
              All
            </Chip>
            {DASHBOARD_CATEGORIES.map((c) => (
              <Chip key={c} tint={DASHBOARD_TINT[c]} active={category === c} onClick={() => chooseCategory(category === c ? ALL : c)}>
                {c}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-16 text-center text-muted">No dashboards match “{query}”. Try another keyword.</p>
      ) : (
        <>
          {/* The tiles' titles are h3s; this names their group for screen readers and keeps the outline in order. */}
          <h2 className="sr-only">Dashboards</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <DashboardTile
                key={item.slug}
                slug={item.slug}
                href={dashboardHref(item.slug)}
                title={item.title}
                tagline={item.tagline}
                tint={DASHBOARD_TINT[item.category]}
                onWarm={() => prefetchDashboard(item.slug)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}


function Chip({ active, onClick, tint, children }: { active: boolean; onClick: () => void; tint?: string; children: React.ReactNode }) {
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
