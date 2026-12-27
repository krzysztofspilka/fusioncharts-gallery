import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A page on its own, as wide as the site's frame (`shell` in global.css). Its edges line up with the logo and the header's last button. */
export const PAGE_CONTAINER = "w-full px-4 sm:px-6 lg:px-3";

/** A page beside its section's list. */
export const SIDEBAR_PAGE = "mx-auto w-full max-w-[82rem] px-4 sm:px-6 lg:px-8 xl:px-12";

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  inverted = false,
  id,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  inverted?: boolean;
  id?: string;
  /** A small button at the right end of the title's line. */
  action?: ReactNode;
}) {
  const words = (
    <header className={cn("min-w-0 max-w-3xl", !!action && "max-sm:contents")}>
      {eyebrow && <div className="mb-3">{eyebrow}</div>}
      <h1 id={id} className={cn("pop-title", inverted ? "text-white" : "text-ink")}>
        {title}
      </h1>
      {subtitle && <p className={cn("mt-3 text-lg leading-7 max-sm:col-span-full", inverted ? "text-white/65" : "text-muted")}>{subtitle}</p>}
    </header>
  );
  return action ? (
    // On a phone the button shares the title's line only, so the subtitle keeps the full width.
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4">
      {words}
      <div className="col-start-2 row-start-1 pt-1">{action}</div>
    </div>
  ) : (
    words
  );
}
