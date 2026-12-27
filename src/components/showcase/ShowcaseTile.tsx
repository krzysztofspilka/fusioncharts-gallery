import { Link } from "@/components/Link";
import type { CSSProperties, ReactNode } from "react";

/** A gallery tile with animated art, still until hovered. `tone` colors its art, and the block it lifts onto. */
export function ShowcaseTile({ href, title, art, tone, order, onWarm }: { href: string; title: string; art: ReactNode; tone: CSSProperties; order: number; onWarm?: () => void }) {
  return (
    <Link
      href={href}
      onPointerEnter={onWarm}
      onFocus={onWarm}
      onTouchStart={onWarm}
      style={{ ...tone, animationDelay: `${Math.min(order, 12) * 90}ms` }}
      className="pop-tile dash-tile dash-enter group block overflow-hidden"
    >
      <div className="relative grid aspect-[16/9] place-items-center overflow-hidden art-panel p-4">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,color-mix(in_srgb,var(--pop)_22%,transparent),transparent_65%)] opacity-40 transition-opacity duration-1000 group-hover:opacity-100" />
        <div className="relative h-full w-full opacity-85 transition duration-1000 ease-out group-hover:scale-[1.04] group-hover:opacity-100">{art}</div>
      </div>
      <div className="px-4 py-3">
        <h3 className="truncate text-base font-bold text-ink">{title}</h3>
      </div>
    </Link>
  );
}
