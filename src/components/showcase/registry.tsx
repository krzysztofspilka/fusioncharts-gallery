import { lazy, Suspense, type ComponentType, type CSSProperties } from "react";
import type { Pack } from "@/lib/catalog";
import { loadFusion } from "@/lib/fusion";
import { useHydrated } from "@/lib/use-hydrated";
import { LiveProvider } from "@/components/dashboards/kit";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SHOWCASE_HEIGHTS } from "./heights";

export type ShowcaseLoader = () => Promise<{ default: ComponentType }>;

/** Where a showcase is still loading: a box as tall as the showcase will be, on a phone and wider, so nothing below it moves. */
function Placeholder({ slug }: { slug: string }) {
  const [phone, desktop] = SHOWCASE_HEIGHTS[slug] ?? [560, 560];
  return (
    <div
      className="h-[var(--desktop-h)] animate-pulse rounded-2xl border border-line bg-surface max-sm:h-[var(--phone-h)]"
      style={{ "--phone-h": `${phone}px`, "--desktop-h": `${desktop}px` } as CSSProperties}
      aria-hidden="true"
    />
  );
}

/**
 * One lazy chunk per showcase. Only the one on screen is downloaded, `prefetch` fetches the next one
 * (code and chart modules) when a reader points at its tile, and `View` renders on the client only
 * inside the shared live-visibility context. A showcase whose code fails to load, such as a chunk an
 * older deploy named, says so in its place and offers a reload; `what` names it there.
 */
export function createShowcaseRegistry(loaders: Record<string, ShowcaseLoader>, packsOf: (slug: string) => Pack[] | undefined, what: "dashboard" | "map" | "chart" = "chart") {
  const views = Object.fromEntries(Object.entries(loaders).map(([slug, load]) => [slug, lazy(load)]));
  const prefetched = new Set<string>();

  function prefetch(slug: string): void {
    if (prefetched.has(slug)) return;
    prefetched.add(slug);
    void loaders[slug]?.().catch(() => prefetched.delete(slug));
    const packs = packsOf(slug);
    if (packs?.length) void loadFusion(packs).catch(() => undefined);
  }

  /** `on` can hold a showcase still while it is on the page but out of sight. */
  function View({ slug, on }: { slug: string; on?: boolean }) {
    const mounted = useHydrated();
    const Showcase = views[slug];
    if (!Showcase || !mounted) return <Placeholder slug={slug} />;
    return (
      <ErrorBoundary what={what} className="min-h-80 rounded-2xl border border-line bg-surface">
        <LiveProvider on={on}>
          <Suspense fallback={<Placeholder slug={slug} />}>
            <Showcase />
          </Suspense>
        </LiveProvider>
      </ErrorBoundary>
    );
  }

  return { View, prefetch };
}
