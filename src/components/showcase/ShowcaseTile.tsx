import { Link } from "@/components/Link";
import type { CSSProperties, ReactNode } from "react";

/** A gallery tile whose art fills its top from edge to edge, still until hovered. `tone` colors its art, and the block it lifts onto. */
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
      <div className="aspect-[16/9] overflow-hidden">
        <div className="h-full w-full transition duration-1000 ease-out group-hover:scale-[1.04]">{art}</div>
      </div>
      <div className="px-4 py-3">
        <h3 className="truncate text-base font-bold text-ink">{title}</h3>
      </div>
    </Link>
  );
}
