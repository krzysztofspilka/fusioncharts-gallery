import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Link } from "@/components/Link";
import { HomeIcon, SearchIcon } from "@/components/Icon";

/**
 * The pieces every section's sidebar is built from, so each section's list looks alike. They draw static HTML that
 * goes in the slot of `Sidebar.astro`, whose script filters the rows, closes the phone menu and warms the next page,
 * so a list needs no React in the browser. The Maps list, an island, uses them as well.
 */

/** Sidebar links fetch their page when pressed, not on hover: a pointer passing down a long list would fetch dozens. */
const PREFETCH = "tap";

/**
 * The filter box above a list. Without `onChange` it is static: the frame's script hides the rows whose `search`
 * text doesn't hold the query. An island passes `value` and `onChange` to filter on its own.
 */
export function NavSearch({ placeholder, label, value, onChange }: { placeholder: string; label: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <div className="px-3 pb-2">
      <div className="relative">
        <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
        <input
          type="search"
          {...(onChange ? { value, onChange: (e) => onChange(e.target.value) } : { "data-nav-filter": "" })}
          placeholder={placeholder}
          aria-label={label}
          className="h-9 w-full rounded-lg border border-line bg-surface2 pl-9 pr-3 text-sm text-ink placeholder:text-dim focus:border-line-strong"
        />
      </div>
    </div>
  );
}

/** The scrolling list, under the filter box if there is one. */
export function NavList({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <nav aria-label={label} className={cn("flex-1 overflow-y-auto px-2 pb-6", className)}>
      {children}
    </nav>
  );
}

export function NavOverview({ href, active }: { href: string; active: boolean }) {
  return (
    <div className="mb-3 space-y-0.5">
      <Link
        href={href}
        data-astro-prefetch={PREFETCH}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm font-medium transition",
          active ? "bg-surface2 text-ink" : "text-muted hover:bg-surface2/60 hover:text-ink",
        )}
      >
        <HomeIcon size={16} className="text-dim" />
        Overview
      </Link>
    </div>
  );
}

/** A category's name, in the text color and heavier than the rows under it, which are quieter and indented. */
export function NavHeading({ children }: { children: ReactNode }) {
  return <h3 className="px-3 pb-1 pt-1.5 text-[13px] font-semibold text-ink">{children}</h3>;
}

/** A heading and its rows, indented under it. The filter hides the whole group when none of its rows match. */
export function NavGroup({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="mb-4" data-nav-group="">
      <NavHeading>{label}</NavHeading>
      <ul className="ml-3 space-y-0.5">{children}</ul>
    </div>
  );
}

/**
 * One link in a list, in its own list item. `search` is the lower-case text the filter box looks in; `warm` is the
 * slug whose code starts loading when the pointer or focus reaches the row.
 */
export function NavRow({
  href,
  active,
  glyph,
  search,
  warm,
  children,
}: {
  href: string;
  active: boolean;
  glyph?: ReactNode;
  search?: string;
  warm?: string;
  children: ReactNode;
}) {
  return (
    <li data-q={search}>
      <Link
        href={href}
        data-astro-prefetch={PREFETCH}
        data-warm={warm}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex items-start gap-2.5 rounded-lg px-3 py-1.5 text-sm transition",
          active ? "bg-surface2 font-medium text-ink" : "text-muted hover:bg-surface2/60 hover:text-ink",
        )}
      >
        {active && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-brand" aria-hidden="true" />}
        {glyph}
        <span className="min-w-0 flex-1 break-words">{children}</span>
      </Link>
    </li>
  );
}

export function NavEmpty({ children }: { children: ReactNode }) {
  return <p className="px-3 py-6 text-sm text-dim">{children}</p>;
}

/** What a static list shows when its filter matches nothing. The frame's script shows it and fills in the query. */
export function NavNoMatch({ noun }: { noun: string }) {
  return (
    <p hidden data-nav-empty="" className="px-3 py-6 text-sm text-dim">
      No {noun} match “<span data-nav-query="" />”.
    </p>
  );
}
