import { Link } from "@/components/Link";
import type { ReactNode } from "react";

/** A gallery tile with animated art (still until hovered), shared by dashboards and map examples. The Maps page shows titles alone. */
export function ShowcaseTile({ href, title, tagline, art, order, onWarm }: { href: string; title: string; tagline?: string; art: ReactNode; order: number; onWarm?: () => void }) {
  return (
    <Link
      href={href}
      onPointerEnter={onWarm}
      onFocus={onWarm}
      onTouchStart={onWarm}
      style={{ animationDelay: `${Math.min(order, 12) * 90}ms` }}
      className="dash-tile dash-enter group block overflow-hidden rounded-xl border border-line bg-surface transition duration-500 ease-out hover:-translate-y-1 hover:border-brand/50 hover:shadow-[0_28px_56px_-28px_rgba(109,75,255,0.55)]"
    >
      <div className="relative grid aspect-[16/9] place-items-center overflow-hidden bg-[#0c0b14] p-4">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(109,75,255,0.22),transparent_65%)] opacity-40 transition-opacity duration-1000 group-hover:opacity-100" />
        <div className="relative h-full w-full opacity-85 transition duration-1000 ease-out group-hover:scale-[1.04] group-hover:opacity-100">{art}</div>
      </div>
      <div className="px-4 py-3">
        <h3 className="truncate text-sm font-semibold text-ink">{title}</h3>
        {tagline && <p className="mt-0.5 line-clamp-2 min-h-9 text-xs leading-[1.125rem] text-muted">{tagline}</p>}
      </div>
    </Link>
  );
}
