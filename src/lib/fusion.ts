import type { ComponentType } from "react";
import type { Pack } from "@/lib/catalog";
import { isBundledMap, mapScriptUrl } from "@/lib/cdn";
import { useHydrated } from "@/lib/use-hydrated";

export interface FusionChartInstance {
  feedData: (message: string | unknown[][]) => void;
  setJSONData: (data: unknown) => void;
  setChartData: (data: unknown, format?: string) => void;
  getEntityList?: () => { id: string; label?: string; originalId?: string }[];
  configureLink?: (config: unknown, level?: number) => void;
  dispose?: () => void;
  /** Set by FusionCharts once the chart has been disposed. */
  disposed?: boolean;
  hasRendered?: () => boolean;
  /** The chart's data as JSON, as the Code tab of a live example prints it. */
  getJSONData?: () => unknown;
  addEventListener?: (type: string, listener: () => void) => void;
  /** Annotations of a chart that has them, which live demos redraw by id. */
  annotations?: { update: (id: string, attrs: Record<string, string>) => void };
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
  // Nova ("Modern Light" and "Modern Dark", FusionCharts 4.3) is the gallery's theme; dashboards and maps keep fusion and candy.
  const NovaLight = (await import("fusioncharts/themes/fusioncharts.theme.nova-light")).default;
  const NovaDark = (await import("fusioncharts/themes/fusioncharts.theme.nova-dark")).default;
  ReactFC.fcRoot(FusionCharts, ExcelExport, FusionTheme, Candy, NovaLight, NovaDark);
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

/**
 * The chart component when `packs` and `map` have loaded already, so a chart that mounts again draws at once. It is
 * null while an island hydrates, to match the page's static HTML, which never holds a chart.
 */
export function useLoadedFusion(packs: Pack[], map?: string | null): ComponentType<FusionRenderProps> | null {
  const hydrated = useHydrated();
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

/** The FusionCharts charts drawn inside `root`, in page order, with their types as given, such as `maps/europe`. */
export async function chartsIn(root: Element): Promise<{ type: string; chart: FusionChartInstance; box: DOMRect }[]> {
  const FC = (await fusionCore()) as { items: Record<string, (FusionChartInstance & { args?: { type?: string } }) | undefined> };
  return [...root.querySelectorAll(".fusioncharts-container")].flatMap((el) => {
    const chart = FC.items[el.id];
    return chart && !chart.disposed ? [{ type: String(chart.args?.type ?? "").toLowerCase(), chart, box: el.getBoundingClientRect() }] : [];
  });
}

export async function makeDataTable(data: unknown[][], schema: unknown[]): Promise<unknown> {
  const FC = (await fusionCore()) as {
    DataStore: new () => { createDataTable: (d: unknown[][], s: unknown[]) => unknown };
  };
  // The DataStore writes its own keys, such as `index`, into the schema it gets: a copy keeps the demo's schema, which
  // the Code tab prints, as the builder wrote it.
  return new FC.DataStore().createDataTable(data, schema.map((column) => ({ ...(column as object) })));
}
