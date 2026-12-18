"use client";

import { lazy, Suspense, useSyncExternalStore, type ComponentType } from "react";
import type { Pack } from "@/lib/catalog";
import { loadFusion } from "@/lib/fusion";
import { LiveProvider } from "@/components/dashboards/kit";

export type ShowcaseLoader = () => Promise<{ default: ComponentType }>;

const subscribe = () => () => {};

function Placeholder() {
  return <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-surface" aria-hidden="true" />;
}

/**
 * One lazy chunk per showcase. Only the one on screen is downloaded, `prefetch` fetches the next one
 * (code and chart modules) when a reader points at its tile, and `View` renders on the client only
 * inside the shared live-visibility context.
 */
export function createShowcaseRegistry(loaders: Record<string, ShowcaseLoader>, packsOf: (slug: string) => Pack[] | undefined) {
  const views = Object.fromEntries(Object.entries(loaders).map(([slug, load]) => [slug, lazy(load)]));
  const prefetched = new Set<string>();

  function prefetch(slug: string): void {
    if (prefetched.has(slug)) return;
    prefetched.add(slug);
    void loaders[slug]?.().catch(() => prefetched.delete(slug));
    const packs = packsOf(slug);
    if (packs?.length) void loadFusion(packs).catch(() => undefined);
  }

  function View({ slug }: { slug: string }) {
    const mounted = useSyncExternalStore(subscribe, () => true, () => false);
    const Showcase = views[slug];
    if (!Showcase || !mounted) return <Placeholder />;
    return (
      <LiveProvider>
        <Suspense fallback={<Placeholder />}>
          <Showcase />
        </Suspense>
      </LiveProvider>
    );
  }

  return { View, prefetch };
}
