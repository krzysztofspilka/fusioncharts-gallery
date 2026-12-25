import type { ReactNode } from "react";

export function Tiles({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 text-foreground md:grid-cols-2">{children}</div>;
}

export function Tile({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-5">
      <h3 className="font-semibold">{title}</h3>
      <p className="mb-3 text-sm text-muted-foreground">{hint}</p>
      {children}
    </section>
  );
}
