"use client";

/**
 * Renders one live FusionCharts instance. Render packs load lazily per chart and
 * are cached as module singletons, so after the first chart `peekFusion` returns
 * the component synchronously — the chart renders on its first render with no
 * skeleton, making chart switching instant. The skeleton only appears while a
 * pack is genuinely still downloading (or a time-series DataStore is building).
 * The chart remounts on theme change so it fully re-skins.
 */
import { useEffect, useMemo, useState, type ComponentType } from "react";
import { getChart } from "@/lib/catalog";
import { buildChart } from "@/lib/chart-build";
import { loadFusion, makeDataTable, peekFusion, type FusionRenderProps } from "@/lib/fusion";
import { useTheme } from "@/components/theme";

const SKELETON_BARS = ["h-12", "h-20", "h-16", "h-28", "h-20", "h-32", "h-16"];

export function FusionChart({ slug, seed = 0 }: { slug: string; seed?: number }) {
  const { mode } = useTheme();
  const meta = getChart(slug);
  const live = !!meta && meta.status === "live";

  // Synchronous cache hit → render immediately, no skeleton, no async wait.
  const [ReactFC, setReactFC] = useState<ComponentType<FusionRenderProps> | null>(() =>
    live ? peekFusion(meta!.packs) : null,
  );
  const [tsTable, setTsTable] = useState<unknown>(null);
  const [failed, setFailed] = useState(false);

  const config = useMemo(() => buildChart(slug, mode, seed), [slug, mode, seed]);

  // Ensure the packs are registered (no-op/fast once cached).
  useEffect(() => {
    if (!live) return;
    let active = true;
    loadFusion(meta!.packs)
      .then((component) => active && setReactFC(() => component))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [meta, live]);

  // Time series needs a FusionTime DataStore built from the schema/rows.
  useEffect(() => {
    if (!ReactFC || !config?.tsSchema) return;
    let active = true;
    makeDataTable(config.tsData ?? [], config.tsSchema).then((t) => active && setTsTable(t));
    return () => {
      active = false;
    };
  }, [ReactFC, config]);

  if (!meta || !config) return <Diagnostic>This demo isn’t available yet.</Diagnostic>;
  if (failed) {
    return <Diagnostic>The “{meta.packs.join(", ")}” pack failed to load. Try a refresh.</Diagnostic>;
  }

  const dataSource = config.tsSchema
    ? tsTable
      ? { ...config.dataSource, data: tsTable }
      : null
    : config.dataSource;

  // Skeleton only while genuinely loading (cold bundle / building DataStore).
  if (!ReactFC || !dataSource) {
    return <ChartSkeleton />;
  }

  return (
    <div className="fc-canvas h-full w-full" data-testid="fc-canvas">
      <ReactFC
        // Remount on theme change so the chart fully re-skins (an in-place
        // update can leave the plot canvas at its creation-time colour).
        key={`${slug}-${mode}`}
        type={config.type}
        width="100%"
        height="100%"
        dataFormat="json"
        dataSource={dataSource}
      />
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
      <div className="flex w-full max-w-md items-end justify-center gap-2 px-8 opacity-40">
        {SKELETON_BARS.map((h, i) => (
          <div key={i} className={`w-full animate-pulse rounded-sm bg-line-strong ${h}`} />
        ))}
      </div>
    </div>
  );
}

function Diagnostic({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid h-full w-full place-items-center p-8 text-center text-sm text-muted">
      <p className="max-w-sm">{children}</p>
    </div>
  );
}
