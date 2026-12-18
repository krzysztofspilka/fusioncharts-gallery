"use client";

import { useState } from "react";
import { ArrowRightIcon } from "@/components/Icon";
import { cn } from "@/lib/cn";
import { EXAMPLES, FUNCTIONS, type ExampleEntry, type ExampleFunction } from "./library";
import { loadExample } from "./sdk";

const ALL = "all";

/** Every example decision, by business function. Opening one puts it on the stage above, live. */
export function ExampleBrowser({ activeId, onOpen }: { activeId: string; onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState<ExampleFunction | typeof ALL>(ALL);
  const items = filter === ALL ? EXAMPLES : EXAMPLES.filter((entry) => entry.fn === filter);
  const nameOf = (entry: ExampleEntry) => FUNCTIONS.find((f) => f.id === entry.fn)?.name ?? entry.fn;

  return (
    <div>
      <div role="group" aria-label="Filter by function" className="flex flex-wrap gap-1.5">
        <FilterChip active={filter === ALL} onClick={() => setFilter(ALL)}>
          All
        </FilterChip>
        {FUNCTIONS.map((f) => (
          <FilterChip key={f.id} active={filter === f.id} onClick={() => setFilter(filter === f.id ? ALL : f.id)}>
            {f.name}
          </FilterChip>
        ))}
      </div>

      <ul aria-label="Example decisions" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((entry) => {
          const open = entry.id === activeId;
          return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onOpen(entry.id)}
                onPointerEnter={() => void loadExample(entry).catch(() => undefined)}
                aria-current={open ? "true" : undefined}
                className={cn(
                  "group flex h-full w-full flex-col rounded-xl border bg-surface p-3.5 text-left transition sm:p-4",
                  open ? "border-brand/60" : "border-line hover:border-brand/50",
                )}
              >
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
                  <span>{nameOf(entry)}</span>
                  <span aria-hidden="true" className="h-2.5 w-px bg-line-strong" />
                  <span>{entry.industry}</span>
                </span>
                <span className="mt-1.5 flex items-start justify-between gap-3 sm:mt-2">
                  <span className="text-sm font-semibold leading-5 text-ink">{entry.title}</span>
                  {open ? (
                    <span className="mt-0.5 shrink-0 text-[11px] font-medium text-brand2 sm:hidden">On the stage</span>
                  ) : (
                    <ArrowRightIcon size={15} className="mt-0.5 shrink-0 text-dim sm:hidden" />
                  )}
                </span>
                <span className="mt-1 text-xs leading-5 text-muted">{entry.role}</span>
                <span className="mt-auto hidden items-center justify-between gap-2 pt-4 text-xs sm:flex">
                  <span className="rounded-full border border-line bg-surface2 px-2 py-0.5 text-[11px] text-muted">
                    {entry.source === "chart" ? "Lens on a chart" : "Lens on rows"}
                  </span>
                  <span className={cn("inline-flex items-center gap-1 font-medium", open ? "text-brand2" : "text-ink")}>
                    {open ? "On the stage" : "Open live"}
                    {!open && <ArrowRightIcon size={13} className="text-dim transition group-hover:translate-x-0.5 group-hover:text-brand2" />}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition",
        active ? "border-brand bg-brand text-white" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}
