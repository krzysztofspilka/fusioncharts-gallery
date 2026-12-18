"use client";

import { useMemo, useState } from "react";
import { DASHBOARD_CATEGORIES, DASHBOARD_ORDER, dashboardHref, matchesDashboard, type DashboardCategory } from "@/lib/dashboards";
import { readableOn } from "@/lib/builder/palette";
import { cn } from "@/lib/cn";
import { SearchIcon } from "@/components/Icon";
import { ShowcaseTile } from "@/components/showcase/ShowcaseTile";
import { DashboardArt } from "./DashboardArt";
import { prefetchDashboard } from "./registry";

const ALL = "all";

const TINT: Record<DashboardCategory, string> = {
  Finance: "#eab308",
  Technology: "#5b8def",
  Transport: "#28d9c5",
  Industry: "#ff7a59",
  "Science & health": "#3dd68c",
  "Sport & media": "#d946ef",
};


export function DashboardGallery() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(ALL);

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
            <Chip active={category === ALL} onClick={() => setCategory(ALL)}>
              All
            </Chip>
            {DASHBOARD_CATEGORIES.map((c) => (
              <Chip key={c} tint={TINT[c]} active={category === c} onClick={() => setCategory(category === c ? ALL : c)}>
                {c}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-16 text-center text-muted">No dashboards match “{query}”. Try another keyword.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item, i) => (
            <ShowcaseTile
              key={item.slug}
              href={dashboardHref(item.slug)}
              title={item.title}
              tagline={item.tagline}
              order={i}
              onWarm={() => prefetchDashboard(item.slug)}
              art={<DashboardArt slug={item.slug} className="h-full w-full" />}
            />
          ))}
        </div>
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
