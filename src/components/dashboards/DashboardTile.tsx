import type { CSSProperties } from "react";
import { Link } from "@/components/Link";
import { DashboardIcon } from "@/components/dashboards/DashboardIcon";

/**
 * A calm gallery tile for one dashboard: its icon in the category's colour, then the title and the tagline, centred. No
 * animation and no preview art, so a page of thirty stays quiet to scan.
 */
export function DashboardTile({ slug, href, title, tagline, tint, onWarm }: { slug: string; href: string; title: string; tagline: string; tint: string; onWarm?: () => void }) {
  return (
    <Link
      href={href}
      onPointerEnter={onWarm}
      onFocus={onWarm}
      onTouchStart={onWarm}
      data-dashboard-tile=""
      style={{ "--tint": tint } as CSSProperties}
      className="group flex flex-col items-center rounded-xl border border-line bg-surface px-5 py-7 text-center transition-colors hover:border-line-strong hover:bg-surface2/60"
    >
      {/* The category colour as is on dark, and a deeper shade of it on light, where the pale yellows would fade. */}
      <span className="grid size-12 place-items-center rounded-full bg-[color-mix(in_oklab,var(--tint)_14%,transparent)] text-[color-mix(in_oklab,var(--tint)_62%,black)] dark:text-[var(--tint)]">
        <DashboardIcon slug={slug} className="size-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-sm leading-5 text-muted">{tagline}</p>
    </Link>
  );
}
