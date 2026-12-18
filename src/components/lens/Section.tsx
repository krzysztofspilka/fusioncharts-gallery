import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** One section of the Lens page: a heading, a short lead and its content. `first` sits closer to the page header. */
export function Section({ id, title, lead, first = false, children }: { id: string; title: string; lead?: ReactNode; first?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-20", first ? "mt-10" : "mt-14 sm:mt-16")}>
      <h2 id={`${id}-title`} className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
        {title}
      </h2>
      {lead && <p className="mt-2 max-w-3xl text-pretty text-base leading-7 text-muted">{lead}</p>}
      <div className={first ? "mt-5" : "mt-6"}>{children}</div>
    </section>
  );
}
