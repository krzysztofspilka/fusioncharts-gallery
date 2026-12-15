"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LAB, LAB_NAME, matchesLab } from "@/lib/lab";
import { CHARTS, matchesQuery } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { useTheme } from "@/components/theme";
import { ArrowRightIcon, CommandIcon, SearchIcon } from "@/components/Icon";

type Item =
  | { kind: "chart"; id: string; label: string; hint: string; href: string }
  | { kind: "action"; id: string; label: string; hint: string; run: () => void };

export function CommandMenu() {
  const router = useRouter();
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
      href: `/c/${c.slug}`,
    }));
    const advanced: Item[] = LAB.filter((l) => matchesLab(l, q)).map((l) => ({
      kind: "chart",
      id: `advanced-${l.slug}`,
      label: l.title,
      hint: LAB_NAME,
      href: `/advanced/${l.slug}`,
    }));
    const allActions: Item[] = [
      { kind: "action", id: "theme", label: `Switch to ${mode === "dark" ? "light" : "dark"} theme`, hint: "Action", run: toggle },
      { kind: "action", id: "gallery", label: "Go to gallery", hint: "Page", run: () => router.push("/") },
      { kind: "action", id: "maps", label: "Open Map Explorer", hint: "Page", run: () => router.push("/maps") },
      { kind: "action", id: "builder", label: "Open Chart Builder", hint: "Page", run: () => router.push("/chart-builder") },
    ];
    const ql = q.toLowerCase();
    const actions = ql ? allActions.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(ql)) : allActions;
    return [...advanced, ...charts, ...actions];
  }, [query, mode, toggle, router]);

  if (!open) return null;

  const activeIndex = items.length ? Math.min(active, items.length - 1) : 0;

  const choose = (item: Item) => {
    setOpen(false);
    if (item.kind === "chart") router.push(item.href);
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
