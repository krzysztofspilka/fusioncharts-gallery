import type { ComponentType } from "react";
import type { Pack } from "@/lib/catalog";
import { isBundledMap, mapScriptUrl } from "@/lib/cdn";

export interface FusionChartInstance {
  feedData: (message: string) => void;
  setJSONData: (data: unknown) => void;
  setChartData: (data: unknown, format?: string) => void;
  getEntityList?: () => { id: string; label?: string; originalId?: string }[];
  configureLink?: (config: unknown, level?: number) => void;
  dispose?: () => void;
  /** Set by FusionCharts once the chart has been disposed. */
  disposed?: boolean;
  hasRendered?: () => boolean;
  addEventListener?: (type: string, listener: () => void) => void;
}

export interface FusionRenderProps {
  type: string;
  width: string | number;
  height: string | number;
  dataFormat: string;
  dataSource: unknown;
  onRender?: (chart: FusionChartInstance) => void;
  events?: Record<string, (event: { sender: FusionChartInstance; data?: unknown }, args?: unknown) => void>;
}

type FusionModule = { default: unknown };
type ReactFCComponent = ComponentType<FusionRenderProps> & {
  fcRoot: (core: unknown, ...modules: unknown[]) => void;
};

const PACK_LOADERS: Record<Pack, () => Promise<FusionModule>> = {
  charts: () => import("fusioncharts/fusioncharts.charts"),
  powercharts: () => import("fusioncharts/fusioncharts.powercharts"),
  widgets: () => import("fusioncharts/fusioncharts.widgets"),
  treemap: () => import("fusioncharts/fusioncharts.treemap"),
  zoomline: () => import("fusioncharts/fusioncharts.zoomline"),
  zoomscatter: () => import("fusioncharts/fusioncharts.zoomscatter"),
  gantt: () => import("fusioncharts/fusioncharts.gantt"),
  timeseries: () => import("fusioncharts/fusioncharts.timeseries"),
  maps: () => import("fusioncharts/fusioncharts.maps"),
  overlappedbar2d: () => import("fusioncharts/fusioncharts.overlappedbar2d"),
  overlappedcolumn2d: () => import("fusioncharts/fusioncharts.overlappedcolumn2d"),
  msstackedcolumn2dsplinedy: () => import("fusioncharts/fusioncharts.msstackedcolumn2dsplinedy"),
};

const BUNDLED_MAP_LOADERS: Record<string, () => Promise<FusionModule>> = {
  world: () => import("fusioncharts/maps/fusioncharts.world"),
  usa: () => import("fusioncharts/maps/fusioncharts.usa"),
};

const registered = new Set<string>();
let core: ReactFCComponent | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function fusionCore(): Promise<unknown> {
  return (await import("fusioncharts")).default;
}

async function ensureCore(): Promise<ReactFCComponent> {
  if (core) return core;
  const ReactFC = (await import("react-fusioncharts")).default as unknown as ReactFCComponent;
  const FusionCharts = await fusionCore();
  const ExcelExport = (await import("fusioncharts/fusioncharts.excelexport")).default;
  const FusionTheme = (await import("fusioncharts/themes/fusioncharts.theme.fusion")).default;
  const Candy = (await import("fusioncharts/themes/fusioncharts.theme.candy")).default;
  ReactFC.fcRoot(FusionCharts, ExcelExport, FusionTheme, Candy);
  core = ReactFC;
  return core;
}

function injectCdnMap(alias: string, FusionCharts: unknown): Promise<void> {
  (window as unknown as { FusionCharts: unknown }).FusionCharts = FusionCharts;
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = mapScriptUrl(alias);
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Map definition "${alias}" failed to load`));
    document.head.appendChild(script);
  });
}

async function register(key: string, load: (ReactFC: ReactFCComponent, FusionCharts: unknown) => Promise<void>) {
  if (registered.has(key)) return;
  const ReactFC = await ensureCore();
  await load(ReactFC, await fusionCore());
  registered.add(key);
}

function keysFor(packs: Pack[], map?: string | null): string[] {
  return [...packs.map((p) => `pack:${p}`), ...(map ? [`map:${map}`] : [])];
}

let hydrated = false;

export function markHydrated(): void {
  hydrated = true;
}

export function peekFusion(packs: Pack[], map?: string | null): ComponentType<FusionRenderProps> | null {
  if (!hydrated || !core) return null;
  return keysFor(packs, map).every((k) => registered.has(k)) ? core : null;
}

export function loadFusion(packs: Pack[], map?: string | null): Promise<ReactFCComponent> {
  const run = async () => {
    for (const pack of packs) {
      await register(`pack:${pack}`, async (ReactFC, FusionCharts) => {
        ReactFC.fcRoot(FusionCharts, (await PACK_LOADERS[pack]()).default);
      });
    }
    if (map) {
      await register(`map:${map}`, async (ReactFC, FusionCharts) => {
        if (isBundledMap(map)) ReactFC.fcRoot(FusionCharts, (await BUNDLED_MAP_LOADERS[map]()).default);
        else await injectCdnMap(map, FusionCharts);
      });
    }
    return ensureCore();
  };
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

export async function makeDataTable(data: unknown[][], schema: unknown[]): Promise<unknown> {
  const FC = (await fusionCore()) as {
    DataStore: new () => { createDataTable: (d: unknown[][], s: unknown[]) => unknown };
  };
  return new FC.DataStore().createDataTable(data, schema);
}
