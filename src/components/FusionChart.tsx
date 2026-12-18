"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { getChart, mapAlias } from "@/lib/catalog";
import { buildChart } from "@/lib/builders";
import { loadFusion, makeDataTable, peekFusion, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import { startFeed } from "@/lib/realtime";
import { useTheme } from "@/components/theme";

const SKELETON_BARS = ["h-12", "h-20", "h-16", "h-28", "h-20", "h-32", "h-16"];

export function FusionChart({ slug, seed = 0 }: { slug: string; seed?: number }) {
  const { mode } = useTheme();
  const meta = getChart(slug);
  const map = meta ? mapAlias(meta) : null;

  const [ReactFC, setReactFC] = useState<ComponentType<FusionRenderProps> | null>(() =>
    meta ? peekFusion(meta.packs, map) : null,
  );
  const [tsTable, setTsTable] = useState<{ key: unknown; table: unknown } | null>(null);
  const [failed, setFailed] = useState(false);
  const stopFeed = useRef<(() => void) | null>(null);

  const config = useMemo(() => buildChart(slug, mode, seed), [slug, mode, seed]);

  useEffect(() => {
    if (!meta) return;
    let active = true;
    loadFusion(meta.packs, map)
      .then((component) => active && setReactFC(() => component))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [meta, map]);

  useEffect(() => {
    const ts = config?.timeseries;
    if (!ReactFC || !ts) return;
    let active = true;
    makeDataTable(ts.rows, ts.schema).then((table) => active && setTsTable({ key: ts, table }));
    return () => {
      active = false;
    };
  }, [ReactFC, config]);

  useEffect(() => () => stopFeed.current?.(), []);

  // A Gantt sized in percent leaves a window resize listener behind when it is disposed, which throws
  // on the next resize. Gantts get a measured pixel width instead and redraw when their box changes.
  const pixelWidth = config?.type === "gantt";
  const [boxWidth, setBoxWidth] = useState<number | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const measure = useCallback(
    (el: HTMLDivElement | null) => {
      observer.current?.disconnect();
      if (settle.current) clearTimeout(settle.current);
      if (!el || !pixelWidth) return;
      setBoxWidth(Math.round(el.getBoundingClientRect().width));
      observer.current = new ResizeObserver(([entry]) => {
        if (settle.current) clearTimeout(settle.current);
        settle.current = setTimeout(() => setBoxWidth(Math.round(entry.contentRect.width)), 150);
      });
      observer.current.observe(el);
    },
    [pixelWidth],
  );

  const feed = config?.feed;
  const onRender = useCallback(
    (chart: FusionChartInstance) => {
      stopFeed.current?.();
      stopFeed.current = feed ? startFeed(feed, (message) => chart.feedData(message)) : null;
    },
    [feed],
  );

  if (!meta || !config) return <Diagnostic>This chart isn’t available.</Diagnostic>;
  if (failed) return <Diagnostic>The chart modules failed to load. Check your connection and refresh.</Diagnostic>;

  const dataSource = config.timeseries
    ? tsTable && tsTable.key === config.timeseries
      ? { ...config.dataSource, data: tsTable.table }
      : null
    : config.dataSource;

  if (!ReactFC || !dataSource) return <ChartSkeleton />;

  return (
    <div ref={measure} className="fc-canvas h-full w-full" data-testid="fc-canvas">
      {pixelWidth && !boxWidth ? null : (
      <ReactFC
        key={`${slug}-${mode}-${feed ? seed : "static"}${pixelWidth ? `-${boxWidth}` : ""}`}
        type={config.type}
        width={pixelWidth && boxWidth ? String(boxWidth) : "100%"}
        height="100%"
        dataFormat="json"
        dataSource={dataSource}
        onRender={onRender}
      />
      )}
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
