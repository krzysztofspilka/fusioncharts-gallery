import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Link } from "@/components/Link";
import { HomeIcon, SearchIcon } from "@/components/Icon";

/** The pieces every section's sidebar is built from, so Charts, Stock, Maps and Dashboards look alike. */

export function NavSearch({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <div className="px-3 pb-2">
      <div className="relative">
        <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={label}
          className="h-9 w-full rounded-lg border border-line bg-surface2 pl-9 pr-3 text-sm text-ink placeholder:text-dim focus:border-line-strong"
        />
      </div>
    </div>
  );
}

export function NavOverview({ href, active, onClick }: { href: string; active: boolean; onClick?: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <div className="mb-3 space-y-0.5">
      <Link
        href={href}
        onClick={onClick}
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

export function NavHeading({ children }: { children: ReactNode }) {
  return <h3 className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-dim">{children}</h3>;
}

export function NavRow({
  href,
  active,
  glyph,
  onClick,
  onWarm,
  children,
}: {
  href: string;
  active: boolean;
  glyph?: ReactNode;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  /** Starts loading the page's code when the pointer or focus arrives. */
  onWarm?: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      onPointerEnter={onWarm}
      onFocus={onWarm}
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
  );
}

export function NavEmpty({ children }: { children: ReactNode }) {
  return <p className="px-3 py-6 text-sm text-dim">{children}</p>;
}
