import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A page on its own, as wide as the site's frame (`shell` in global.css). Its edges line up with the logo and the header's last button. */
export const PAGE_CONTAINER = "w-full px-4 sm:px-6 lg:px-3";

/** A page beside its section's list. Its right edge lines up with the header's last button. */
export const SIDEBAR_PAGE = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:pl-8 lg:pr-3 xl:pl-12";

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  inverted = false,
  id,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  inverted?: boolean;
  id?: string;
}) {
  return (
    <header className="max-w-3xl">
      {eyebrow && <div className="mb-3">{eyebrow}</div>}
      <h1 id={id} className={cn("pop-title", inverted ? "text-white" : "text-ink")}>
        {title}
      </h1>
      {subtitle && <p className={cn("mt-4 text-lg leading-8", inverted ? "text-white/65" : "text-muted")}>{subtitle}</p>}
    </header>
  );
}
