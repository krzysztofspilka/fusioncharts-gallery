"use client";

/**
 * Catalog navigation for chart detail pages — styled like the Highcharts demo
 * rail: a detached, rounded panel (inset from the edge) with a title that
 * returns to the gallery, search, an Overview link and grouped chart links that
 * each carry a tiny glyph icon. Collapses to a slim strip via a control inside
 * the rail (not the top bar). Mobile uses an off-canvas drawer.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { GROUPS, type ChartMeta } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { ChevronLeftIcon, CloseIcon, HomeIcon, PanelLeftIcon, SearchIcon } from "@/components/Icon";
import { MiniGlyph } from "@/components/MiniGlyph";

export function Sidebar({
  collapsed,
  onToggleCollapse,
  drawerOpen,
  onCloseDrawer,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}) {
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseDrawer();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen, onCloseDrawer]);

  return (
    <>
      {/* desktop rail — detached, inset panel */}
      {collapsed ? (
        <div className="sticky top-16 hidden h-[calc(100vh-4rem)] w-12 shrink-0 p-2 lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-muted transition hover:text-ink"
          >
            <PanelLeftIcon size={18} />
          </button>
        </div>
      ) : (
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-72 shrink-0 p-3 lg:block">
          <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
            <SidebarNav onCollapse={onToggleCollapse} />
          </div>
        </aside>
      )}

      {/* mobile drawer */}
      <div className={cn("lg:hidden", !drawerOpen && "pointer-events-none")}>
        <div
          onClick={onCloseDrawer}
          className={cn(
            "fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-200",
            drawerOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chart catalog"
          inert={drawerOpen ? undefined : true}
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] border-r border-line bg-surface shadow-[var(--shadow-raised)] transition-transform duration-200 ease-out",
            drawerOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <SidebarNav onNavigate={onCloseDrawer} onClose={onCloseDrawer} />
        </div>
      </div>
    </>
  );
}

function SidebarNav({
  onNavigate,
  onCollapse,
  onClose,
}: {
  onNavigate?: () => void;
  onCollapse?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();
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
          c.type.toLowerCase().includes(q),
      );
      return { ...g, items };
    }).filter((g) => g.items.length > 0);
  }, [query]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
        <Link href="/" onClick={onNavigate} className="text-sm font-semibold text-ink transition hover:text-brand">
          FusionCharts Demos
        </Link>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="grid h-7 w-7 place-items-center rounded-lg text-muted transition hover:text-ink"
          >
            <ChevronLeftIcon size={17} />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid h-7 w-7 place-items-center rounded-lg text-muted transition hover:text-ink"
          >
            <CloseIcon size={16} />
          </button>
        )}
      </div>

      <div className="px-3 pb-2">
        <div className="relative">
          <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search demo or tag"
            aria-label="Search charts"
            className="h-9 w-full rounded-lg border border-line bg-surface2 pl-9 pr-3 text-sm text-ink placeholder:text-dim focus:border-line-strong"
          />
        </div>
      </div>

      <nav aria-label="Chart catalog" className="flex-1 overflow-y-auto px-2 pb-6">
        <Link
          href="/"
          onClick={onNavigate}
          className="mb-2 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface2/60 hover:text-ink"
        >
          <HomeIcon size={16} className="text-dim" />
          Overview
        </Link>

        {groups.length === 0 ? (
          <p className="px-3 py-6 text-sm text-dim">No charts match “{query}”.</p>
        ) : (
          groups.map((group) => (
            <div key={group.id} className="mb-3">
              <h3 className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-dim">
                {group.label}
              </h3>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.slug}>
                    <NavItem item={item} active={pathname === `/c/${item.slug}`} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </nav>
    </div>
  );
}

function NavItem({ item, active, onNavigate }: { item: ChartMeta; active: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={`/c/${item.slug}`}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition",
        active ? "bg-surface2 font-medium text-ink" : "text-muted hover:bg-surface2/60 hover:text-ink",
      )}
    >
      {active && (
        <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-brand" aria-hidden="true" />
      )}
      <MiniGlyph type={item.type} className="h-4 w-6 shrink-0" />
      <span className="truncate">{item.title}</span>
    </Link>
  );
}
