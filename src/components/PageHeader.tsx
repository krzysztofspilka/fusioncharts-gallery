import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const PAGE_CONTAINER = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10";

/** Pages beside the section sidebar: the Charts, Stock, Maps and Dashboards overviews and every chart page. */
export const SIDEBAR_PAGE = "mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-10";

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
      <h1 id={id} className={cn("text-3xl font-semibold tracking-tight sm:text-[2.4rem] sm:leading-[1.1]", inverted ? "text-white" : "text-ink")}>
        {title}
      </h1>
      {subtitle && <p className={cn("mt-3 text-lg", inverted ? "text-white/65" : "text-muted")}>{subtitle}</p>}
    </header>
  );
}
