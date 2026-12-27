import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Link } from "@/components/Link";
import { ChevronDownIcon, HomeIcon, SearchIcon } from "@/components/Icon";

/**
 * The pieces every section's sidebar is built from, so each section's list looks alike. They draw static HTML that
 * goes in the slot of `Sidebar.astro`, whose script filters the rows, closes the phone menu and warms the next page,
 * so a list needs no React in the browser. The list of maps, an island, uses them as well.
 *
 * Every list has the same steps: what is inside a heading or a fold stands one step (`NAV_STEP`) further in than its
 * name. What folds has its arrow on the right, so an arrow never pushes a name out of line.
 */

/** How much further in the rows stand than the name they belong to. */
export const NAV_STEP = "ml-3";

/** Sidebar links fetch their page when pressed, not on hover: a pointer passing down a long list would fetch dozens. */
const PREFETCH = "tap";

/** The filter box above a list. The frame's script hides the rows whose `search` text doesn't hold the query. */
export function NavSearch({ placeholder, label }: { placeholder: string; label: string }) {
  return (
    <div className="px-3 pb-4">
      <div className="relative">
        <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
        <input
          type="search"
          data-nav-filter=""
          placeholder={placeholder}
          aria-label={label}
          className="pop-field h-11 w-full pl-9 pr-3 text-sm"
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
    <div className="mb-3 space-y-0.5" data-nav-overview="">
      <Link
        href={href}
        data-astro-prefetch={PREFETCH}
        aria-current={active ? "page" : undefined}
        className={cn(
          "pop-row flex items-center gap-2.5 px-3 py-1.5 text-sm font-semibold",
          !active && "text-muted hover:text-ink",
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
  return <h3 className="px-3 pb-1 pt-1.5 text-sm font-bold text-ink">{children}</h3>;
}

/** A heading and its rows, indented under it. The filter hides the whole group when none of its rows match. */
export function NavGroup({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="mb-4" data-nav-group="">
      <NavHeading>{label}</NavHeading>
      <ul className={cn(NAV_STEP, "space-y-0.5")}>{children}</ul>
    </div>
  );
}

/** A name that folds, and its rows. It goes among the rows of a heading. */
export function NavFold({ label, open, children }: { label: string; open: boolean; children: ReactNode }) {
  return (
    <details data-nav-group="" className="group/fold" open={open}>
      <summary className={FOLD}>
        {label}
        <ChevronDownIcon size={14} className="ml-auto shrink-0 text-dim transition group-open/fold:rotate-180" />
      </summary>
      <ul className={cn(NAV_STEP, "mb-2 mt-0.5 space-y-0.5")}>{children}</ul>
    </details>
  );
}

/** What a name that folds looks like. */
export const FOLD =
  "flex w-full cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm font-medium text-ink transition hover:bg-surface2 pointer-coarse:min-h-10 [&::-webkit-details-marker]:hidden";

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
          "pop-row flex items-start gap-2.5 px-3 py-1.5 text-sm",
          active ? "font-semibold" : "text-muted hover:text-ink",
        )}
      >
        {glyph}
        <span className="min-w-0 flex-1 break-words">{children}</span>
      </Link>
    </li>
  );
}

/** What a static list shows when its filter matches nothing. The frame's script shows it and fills in the query. */
export function NavNoMatch({ noun }: { noun: string }) {
  return (
    <p hidden data-nav-empty="" className="px-3 py-6 text-sm text-dim">
      No {noun} match “<span data-nav-query="" />”.
    </p>
  );
}
