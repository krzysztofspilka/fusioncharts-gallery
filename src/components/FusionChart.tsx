"use client";

/**
 * Renders one live FusionCharts instance. Render packs load lazily per chart;
 * the colour mode flows in through `dataSource` and the chart remounts on theme
 * change so it fully re-skins. Time-series charts additionally need a FusionTime
 * DataStore, which is built from the schema/rows once the packs are registered.
 * A skeleton holds the space until the first paint.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { getChart } from "@/lib/catalog";
import { buildChart } from "@/lib/chart-build";
import { loadFusion, makeDataTable, type FusionRenderProps } from "@/lib/fusion";
import { cn } from "@/lib/cn";
import { useTheme } from "@/components/theme";

const SKELETON_BARS = ["h-12", "h-20", "h-16", "h-28", "h-20", "h-32", "h-16"];

export function FusionChart({ slug, seed = 0 }: { slug: string; seed?: number }) {
  const { mode } = useTheme();
  const meta = getChart(slug);
  const [ReactFC, setReactFC] = useState<ComponentType<FusionRenderProps> | null>(null);
  const [tsTable, setTsTable] = useState<unknown>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);

  const config = useMemo(() => buildChart(slug, mode, seed), [slug, mode, seed]);
  const events = useMemo(() => ({ rendered: () => setReady(true) }), []);

  useEffect(() => {
    if (!meta || meta.status !== "live") return;
    let active = true;
    loadFusion(meta.packs)
      .then((component) => active && setReactFC(() => component))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (fallback.current) clearTimeout(fallback.current);
    };
  }, [meta]);

  // Time series: build the DataStore once the packs are registered.
  useEffect(() => {
    if (!ReactFC || !config?.tsSchema) return;
    let active = true;
    makeDataTable(config.tsData ?? [], config.tsSchema).then((t) => active && setTsTable(t));
    return () => {
      active = false;
    };
  }, [ReactFC, config]);

  useEffect(() => {
    if (!ReactFC || ready) return;
    fallback.current = setTimeout(() => setReady(true), 2500);
    return () => {
      if (fallback.current) clearTimeout(fallback.current);
    };
  }, [ReactFC, ready]);

  if (!meta || !config) return <Diagnostic>This demo isn’t available yet.</Diagnostic>;
  if (failed) {
    return <Diagnostic>The “{meta.packs.join(", ")}” pack failed to load. Try a refresh.</Diagnostic>;
  }

  const dataSource = config.tsSchema
    ? tsTable
      ? { ...config.dataSource, data: tsTable }
      : null
    : config.dataSource;

  return (
    <div className="relative h-full w-full">
      {!ready && <ChartSkeleton />}
      <div
        className={cn("fc-canvas h-full w-full transition-opacity duration-300", ready ? "opacity-100" : "opacity-0")}
        data-testid="fc-canvas"
      >
        {ReactFC && dataSource && (
          <ReactFC
            // Remount on theme change so the chart fully re-skins (an in-place
            // update can leave the plot canvas at its creation-time colour).
            key={`${slug}-${mode}`}
            type={config.type}
            width="100%"
            height="100%"
            dataFormat="json"
            dataSource={dataSource}
            events={events}
          />
        )}
      </div>
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
      <div className="flex w-full max-w-md items-end justify-center gap-2 px-8 opacity-40">
        {SKELETON_BARS.map((h, i) => (
          <div key={i} className={cn("w-full animate-pulse rounded-sm bg-line-strong", h)} />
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
