import { useEffect, useMemo, useRef, useState } from "react";
import { DASHBOARD_ORDER, dashboardHref, matchesDashboard } from "@/lib/dashboards";
import { CHARTS, chartHref, matchesQuery } from "@/lib/catalog";
import { goTo } from "@/lib/base-path";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/cn";
import { useTheme } from "@/components/theme";
import { ArrowRightIcon, CommandIcon, SearchIcon } from "@/components/Icon";
import { CustomBadge } from "@/components/CustomBadge";

type Item =
  | { kind: "chart"; id: string; label: string; hint: string; href: string; custom?: boolean }
  | { kind: "action"; id: string; label: string; hint: string; run: () => void };

export function CommandMenu() {
  const { mode, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuery("");
        setActive(0);
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const q = query.trim();
    const charts: Item[] = CHARTS.filter((c) => matchesQuery(c, q)).map((c) => ({
      kind: "chart",
      id: c.slug,
      label: c.title,
      hint: c.tags.slice(0, 3).join(", "),
      href: chartHref(c),
      custom: c.custom,
    }));
    const dashboards: Item[] = DASHBOARD_ORDER.filter((d) => matchesDashboard(d, q)).map((d) => ({
      kind: "chart",
      id: `dashboard-${d.slug}`,
      label: d.title,
      hint: "Dashboard",
      href: dashboardHref(d.slug),
    }));
    const allActions: Item[] = [
      { kind: "action", id: "theme", label: `Switch to ${mode === "dark" ? "light" : "dark"} theme`, hint: "Action", run: toggle },
      { kind: "action", id: "gallery", label: "Go to gallery", hint: "Page", run: () => goTo(ROUTES.charts) },
      { kind: "action", id: "dashboards", label: "Open Dashboards", hint: "Page", run: () => goTo(ROUTES.dashboards) },
      { kind: "action", id: "lens", label: "Open Lens", hint: "Page", run: () => goTo(ROUTES.lens) },
      { kind: "action", id: "maps", label: "Open Maps", hint: "Page", run: () => goTo(ROUTES.maps) },
      { kind: "action", id: "stock", label: "Open Stock", hint: "Page", run: () => goTo(ROUTES.stock) },
      { kind: "action", id: "builder", label: "Open Editor", hint: "Page", run: () => goTo(ROUTES.themeEditor) },
      { kind: "action", id: "solutions", label: "Open Solutions", hint: "Page", run: () => goTo(ROUTES.solutions) },
    ];
    const ql = q.toLowerCase();
    const actions = ql ? allActions.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(ql)) : allActions;
    return [...dashboards, ...charts, ...actions];
  }, [query, mode, toggle]);

  if (!open) return null;

  const activeIndex = items.length ? Math.min(active, items.length - 1) : 0;

  const choose = (item: Item) => {
    setOpen(false);
    if (item.kind === "chart") goTo(item.href);
    else item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive(Math.min(activeIndex + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      choose(items[activeIndex]);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-raised)]"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <SearchIcon size={18} className="text-dim" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search charts or run a command…"
            aria-label="Command menu search"
            className="h-12 w-full bg-transparent text-sm text-ink placeholder:text-dim focus:outline-none"
          />
        </div>
        <ul role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-dim">No results</li>
          ) : (
            items.map((item, i) => (
              <li key={`${item.kind}-${item.id}`} role="option" aria-selected={i === activeIndex}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(item)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition",
                    i === activeIndex ? "bg-surface2 text-ink" : "text-muted",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    {item.kind === "action" ? <CommandIcon size={15} /> : <ArrowRightIcon size={15} />}
                    {item.label}
                    {item.kind === "chart" && item.custom && <CustomBadge />}
                  </span>
                  <span className="shrink-0 truncate text-xs text-dim">{item.hint}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
