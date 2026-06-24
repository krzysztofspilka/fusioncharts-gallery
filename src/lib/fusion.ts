/**
 * Client-only FusionCharts loader. Every import happens lazily inside
 * `loadFusion`, so this module is safe to pull into a client component without
 * touching `window` during SSR. Core + theme register once; each render pack is
 * fetched and registered on first use, so a route only ships the packs it needs.
 */
import type { ComponentType } from "react";
import type { Pack } from "@/lib/catalog";

export interface FusionRenderProps {
  type: string;
  width: string | number;
  height: string | number;
  dataFormat: string;
  dataSource: Record<string, unknown>;
  events?: Record<string, (...args: unknown[]) => void>;
}

type FusionModule = { default: unknown };
type ReactFCComponent = ComponentType<FusionRenderProps> & {
  fcRoot: (core: unknown, ...modules: unknown[]) => void;
};

const PACK_LOADERS: Partial<Record<Pack, () => Promise<FusionModule>>> = {
  charts: () => import("fusioncharts/fusioncharts.charts"),
  powercharts: () => import("fusioncharts/fusioncharts.powercharts"),
  widgets: () => import("fusioncharts/fusioncharts.widgets"),
  treemap: () => import("fusioncharts/fusioncharts.treemap"),
  zoomline: () => import("fusioncharts/fusioncharts.zoomline"),
  zoomscatter: () => import("fusioncharts/fusioncharts.zoomscatter"),
  gantt: () => import("fusioncharts/fusioncharts.gantt"),
  timeseries: () => import("fusioncharts/fusioncharts.timeseries"),
  maps: () => import("fusioncharts/fusioncharts.maps"),
  "map-world": () => import("fusioncharts/maps/fusioncharts.world"),
  "map-usa": () => import("fusioncharts/maps/fusioncharts.usa"),
};

const registered = new Set<Pack>();
let core: ReactFCComponent | null = null;
let inflight: Promise<void> | null = null;

async function ensureCore(): Promise<ReactFCComponent> {
  const ReactFC = (await import("react-fusioncharts")).default as unknown as ReactFCComponent;
  if (!core) {
    const FusionCharts = (await import("fusioncharts")).default;
    // ExcelExport is registered eagerly: FusionCharts otherwise tries to
    // lazy-fetch it at runtime relative to the current URL, which 404s.
    const ExcelExport = (await import("fusioncharts/fusioncharts.excelexport")).default;
    const FusionTheme = (await import("fusioncharts/themes/fusioncharts.theme.fusion")).default;
    // candy = darker theme, used by the dark time-series demo.
    const Candy = (await import("fusioncharts/themes/fusioncharts.theme.candy")).default;
    ReactFC.fcRoot(FusionCharts, ExcelExport, FusionTheme, Candy);
    core = ReactFC;
  }
  return core;
}

/**
 * Synchronous cache check: if core and every requested pack are already
 * registered, return the ReactFC component immediately (no async round-trip).
 * Lets a chart render on its first render with no loading skeleton once the
 * FusionCharts bundle is warm — which is what makes switching charts instant.
 */
export function peekFusion(packs: Pack[]): ComponentType<FusionRenderProps> | null {
  if (!core) return null;
  for (const p of packs) {
    if (PACK_LOADERS[p] && !registered.has(p)) return null;
  }
  return core;
}

/** Build a FusionTime DataTable from rows + schema (time-series charts only). */
export async function makeDataTable(data: unknown[][], schema: unknown[]): Promise<unknown> {
  const FC = (await import("fusioncharts")).default as unknown as {
    DataStore: new () => { createDataTable: (d: unknown[][], s: unknown[]) => unknown };
  };
  return new FC.DataStore().createDataTable(data, schema);
}

/** Register the requested packs (once each) and resolve the ReactFC component. */
export async function loadFusion(packs: Pack[]): Promise<ReactFCComponent> {
  // Serialise registration so concurrent charts don't double-register a pack.
  while (inflight) await inflight;

  const ReactFC = await ensureCore();
  const missing = packs.filter((p) => !registered.has(p) && PACK_LOADERS[p]);
  if (missing.length === 0) return ReactFC;

  inflight = (async () => {
    const FusionCharts = (await import("fusioncharts")).default;
    for (const pack of missing) {
      if (registered.has(pack)) continue;
      const mod = await PACK_LOADERS[pack]!();
      ReactFC.fcRoot(FusionCharts, mod.default);
      registered.add(pack);
    }
  })();

  try {
    await inflight;
  } finally {
    inflight = null;
  }
  return ReactFC;
}
