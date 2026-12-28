import { useEffect, useState, type Component, type ComponentType } from "react";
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
  /** The element the chart draws in. */
  ref?: HTMLElement;
  /** The chart's data as JSON, as the Code tab of a live example prints it. */
  getJSONData?: () => unknown;
  addEventListener?: (type: string, listener: () => void) => void;
  /** Moves the window of a time chart, by dates or milliseconds. */
  setTimeSelection?: (window: { start: number; end: number }) => void;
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
/** react-fusioncharts' component, with the parts of it the site's chart class builds on. */
type ReactFCInstance = Component<FusionRenderProps> & {
  chartObj?: FusionChartInstance;
  componentDidMount(): void;
  componentDidUpdate(prevProps: FusionRenderProps): void;
  componentWillUnmount(): void;
  detectChanges(props: FusionRenderProps): void;
  resolveChartOptions(props: FusionRenderProps): { dataSource?: unknown };
};
type ReactFCComponent = (new (props: FusionRenderProps) => ReactFCInstance) & {
  fcRoot: (core: unknown, ...modules: unknown[]) => void;
  fusionChartsCore?: unknown;
};
type FusionChartsCore = {
  addDep: (dependency: unknown) => void;
  options?: { license?: (options: { key: string; creditLabel: boolean }) => void };
};
/** The chart component the loader hands out. `fusionChartsCore` is the FusionCharts it draws with. */
type ChartComponent = ComponentType<FusionRenderProps> & { fusionChartsCore?: unknown };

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

/**
 * Themes load the first time a chart names one. Nova ("Modern Light" and "Modern Dark", FusionCharts 4.3) is the
 * gallery's theme; dashboards and maps keep fusion and candy.
 */
const THEME_LOADERS: Record<string, () => Promise<FusionModule>> = {
  fusion: () => import("fusioncharts/themes/fusioncharts.theme.fusion"),
  candy: () => import("fusioncharts/themes/fusioncharts.theme.candy"),
  "nova-light": () => import("fusioncharts/themes/fusioncharts.theme.nova-light"),
  "nova-dark": () => import("fusioncharts/themes/fusioncharts.theme.nova-dark"),
};

/** The site's own type, which is self-hosted. It stands in for the fonts the FusionCharts themes ask for: Arial, or one from Google. */
const SITE_FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

interface Core {
  ReactFC: ReactFCComponent;
  FusionCharts: FusionChartsCore;
  /** The component every chart is drawn with: see `themedChart`. */
  Chart: ChartComponent;
}

let core: Core | null = null;
let coreLoad: Promise<Core> | null = null;
/** What has registered: `pack:…`, `map:…`, `theme:…` and `excel`. */
const registered = new Set<string>();
const loading = new Map<string, Promise<void>>();

/**
 * FusionCharts and its React wrapper, fetched side by side with the licence key. A failed fetch, such as a chunk an
 * older deploy named, is forgotten, so a later call tries again.
 */
function ensureCore(): Promise<Core> {
  coreLoad ??= Promise.all([import("react-fusioncharts"), import("fusioncharts"), import("@/lib/fusion-license")])
    .then(([wrapper, fc, { LICENSE_KEY }]) => {
      const ReactFC = wrapper.default as unknown as ReactFCComponent;
      const FusionCharts = fc.default as unknown as FusionChartsCore;
      // Before the first chart draws, as FusionCharts asks. Without a key, charts keep the trial mark.
      if (LICENSE_KEY) FusionCharts.options?.license?.({ key: LICENSE_KEY, creditLabel: false });
      ReactFC.fcRoot(FusionCharts);
      guardChartData(FusionCharts);
      core = { ReactFC, FusionCharts, Chart: themedChart(ReactFC) };
      return core;
    })
    .catch((error: unknown) => {
      coreLoad = null;
      throw error;
    });
  return coreLoad;
}

/**
 * FusionCharts fetches Excel export by itself for any chart that names `exportEnabled`, even as "0", from a file name
 * the bundle doesn't have, which fails. Every chart's data passes through `setChartData`, from the constructor,
 * `setJSONData` and `setChartAttribute` alike, so that is where a setting that turns export off is left out. A chart
 * with an export menu gets Excel export loaded before it draws (see `needsOf`).
 *
 * FusionCharts also calls it again 100 ms later while a map is still loading, without looking at whether the chart was
 * replaced in the meantime, which throws. A chart that is gone takes no more data.
 */
function guardChartData(FusionCharts: FusionChartsCore) {
  const proto = (FusionCharts as unknown as { prototype: { setChartData: (data: unknown, ...rest: unknown[]) => unknown } }).prototype;
  const setChartData = proto.setChartData;
  proto.setChartData = function (this: { disposed?: boolean }, data: unknown, ...rest: unknown[]) {
    if (this.disposed) return this;
    const root = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
    const name = root && ["chart", "graph", "map"].find((key) => root[key] && typeof root[key] === "object");
    if (root && name) {
      const attrs = root[name] as ChartAttrs;
      const setting = exportSetting(attrs);
      if (setting.key && !setting.on) {
        const kept = { ...attrs };
        delete kept[setting.key];
        data = { ...root, [name]: kept };
      }
    }
    return setChartData.call(this, data, ...rest);
  };
}

/** Runs `load` once for `key`. Calls made while it runs share it; a failure is forgotten so the next call retries. */
function once(key: string, load: () => Promise<void>): Promise<void> {
  let pending = loading.get(key);
  if (!pending) {
    pending = load().then(
      () => void registered.add(key),
      (error: unknown) => {
        loading.delete(key);
        throw error;
      },
    );
    loading.set(key, pending);
  }
  return pending;
}

function loadPack(pack: Pack): Promise<void> {
  return once(`pack:${pack}`, async () => {
    const [{ ReactFC, FusionCharts }, module] = await Promise.all([ensureCore(), PACK_LOADERS[pack]()]);
    ReactFC.fcRoot(FusionCharts, module.default);
  });
}

/** A map definition, registered after `after`, the chart packs loading alongside it. */
function loadMap(alias: string, after: Promise<unknown>): Promise<void> {
  return once(`map:${alias}`, async () => {
    if (isBundledMap(alias)) {
      const [module] = await Promise.all([BUNDLED_MAP_LOADERS[alias](), after]);
      const { ReactFC, FusionCharts } = await ensureCore();
      ReactFC.fcRoot(FusionCharts, module.default);
    } else {
      await after;
      await injectCdnMap(alias, (await ensureCore()).FusionCharts);
    }
  });
}

/** Loads a chart theme by its FusionCharts name, such as `nova-dark`. A name the site doesn't ship resolves at once. */
export function loadTheme(name: string): Promise<void> {
  const load = THEME_LOADERS[name];
  if (!load) return Promise.resolve();
  return once(`theme:${name}`, async () => {
    const [{ FusionCharts }, module] = await Promise.all([ensureCore(), load()]);
    registerTheme(FusionCharts, module.default as (fc: unknown) => void);
  });
}

/**
 * Excel export, for a chart with an export menu. The module only hands its code to FusionCharts, which registers it
 * when such a chart draws; without it, FusionCharts would fetch it from a file name the bundle doesn't have.
 */
function loadExcelExport(): Promise<void> {
  return once("excel", async () => {
    const [{ ReactFC, FusionCharts }, module] = await Promise.all([ensureCore(), import("fusioncharts/fusioncharts.excelexport")]);
    ReactFC.fcRoot(FusionCharts, module.default);
  });
}

/**
 * Registers a theme without the Google fonts it asks for. The fusion and candy themes add `@font-face` rules that
 * fetch their type from fonts.gstatic.com: the site's content security policy blocks that host, and the request would
 * send visitors' addresses to Google. The rules go before the browser reads them. The families they named, and the
 * Arial of the Nova themes, become the site's own Inter, in the theme's settings and in the rest of its stylesheet.
 * Nothing on the site is heavier than 700, so a theme's heavier titles come down to that.
 */
function registerTheme(FusionCharts: FusionChartsCore, factory: (fc: unknown) => void) {
  const before = new Set(document.querySelectorAll("style"));
  const themes: unknown[] = [];
  // The theme registers itself with addDep; it is held back until its fonts are known.
  factory(Object.create(FusionCharts as object, { addDep: { value: (theme: unknown) => void themes.push(theme) } }));
  const families = new Set(["Arial"]);
  for (const style of document.querySelectorAll("style")) {
    const css = style.textContent ?? "";
    if (before.has(style) || !css.includes("fonts.gstatic.com")) continue;
    const kept = css.replace(/@font-face\s*\{[^}]*\}/g, (rule) => {
      if (!rule.includes("fonts.gstatic.com")) return rule;
      const family = /font-family:\s*["']?([^"';]+)/.exec(rule)?.[1]?.trim();
      if (family) families.add(family);
      return "";
    });
    style.textContent = kept.replace(/font-family:\s*([^;}]+)/g, (_, list: string) => `font-family: ${swapFamilies(list, families)}`);
  }
  for (const theme of themes) FusionCharts.addDep(withSiteFont(theme, families));
}

/** A font list with the site's font in place of any of `families`, or the list as it was. */
function swapFamilies(list: string, families: Set<string>): string {
  const names = list.split(",").map((name) => name.trim().replace(/^["']|["']$/g, ""));
  return names.some((name) => families.has(name)) ? SITE_FONT : list;
}

/** A copy of a theme with every setting that names one of `families` set to the site's font, and no weight above 700. */
function withSiteFont(value: unknown, families: Set<string>, setting = ""): unknown {
  if (/weight$/i.test(setting) && Number(value) > 700) return "700";
  if (typeof value === "string") return swapFamilies(value, families);
  // Nova works out the settings of most chart types in a function, from the settings of the chart itself.
  if (typeof value === "function")
    return function (this: unknown, ...args: unknown[]) {
      return withSiteFont((value as (...args: unknown[]) => unknown).apply(this, args), families, setting);
    };
  if (Array.isArray(value)) return value.map((item) => withSiteFont(item, families));
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withSiteFont(item, families, key)]));
  }
  return value;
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
  return keysFor(packs, map).every((k) => registered.has(k)) ? core.Chart : null;
}

/** FusionCharts itself, for code that calls its own functions, such as an example's in the docs. */
export const fusionCore = async (): Promise<unknown> => (await ensureCore()).FusionCharts;

/**
 * Loads FusionCharts with `packs` and, if given, the map definition `map`. Every part is fetched side by side, then
 * registered in order: the core, the packs, the map. Rejects when a part fails to load.
 */
export async function loadFusion(packs: Pack[], map?: string | null): Promise<ChartComponent> {
  const ready = Promise.all(packs.map(loadPack));
  await Promise.all([ready, map ? loadMap(map, ready) : ready]);
  return (await ensureCore()).Chart;
}

/**
 * Starts loading FusionCharts with `packs` and, if given, the map `map`, before any chart asks. A page that will draw
 * charts calls it as it opens (see `components/charts/ChartsOnPage.astro`), so the files travel while the islands that
 * draw with them are still on their way. It is `loadFusion`'s own work, so the islands share it and nothing loads
 * twice. A part that fails is left to the chart that needs it, which tries again and says so.
 */
export function warm(packs: Pack[], map?: string | null): void {
  void loadFusion(packs, map).catch(() => undefined);
}

/**
 * The chart component for `packs` and `map`, loaded on mount and shared by every chart. `failed` holds the error when a
 * part could not load, such as a chunk an older deploy named, so the caller can say so rather than wait forever. A new
 * `attempt` number forgets the failure and loads again, for a caller that offers another try.
 */
export function useFusion(packs: Pack[], map: string | null = null, attempt = 0): { Chart: ComponentType<FusionRenderProps> | null; failed: unknown } {
  const key = `${packs.join(",")}|${map ?? ""}|${attempt}`;
  const loaded = useLoadedFusion(packs, map);
  const [state, setState] = useState<{ key: string; Chart: ComponentType<FusionRenderProps> | null; failed: unknown }>({ key: "", Chart: null, failed: null });
  useEffect(() => {
    let active = true;
    const [list, alias] = key.split("|");
    loadFusion(list.split(",").filter(Boolean) as Pack[], alias || null).then(
      (Chart) => active && setState({ key, Chart, failed: null }),
      (error: unknown) => active && setState({ key, Chart: null, failed: error ?? new Error("FusionCharts failed to load") }),
    );
    return () => {
      active = false;
    };
  }, [key]);
  const current = state.key === key ? state : null;
  return { Chart: loaded ?? current?.Chart ?? null, failed: current?.failed ?? null };
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type ChartAttrs = Record<string, unknown>;

function chartAttrs(dataSource: unknown): ChartAttrs | null {
  const chart = (dataSource as { chart?: unknown } | null | undefined)?.chart;
  return chart && typeof chart === "object" ? (chart as ChartAttrs) : null;
}

/** The theme a chart's data source names, when it is one the site loads on demand. */
export function themeOf(dataSource: unknown): string | null {
  const name = chartAttrs(dataSource)?.theme;
  const theme = typeof name === "string" ? name.trim().toLowerCase() : "";
  return THEME_LOADERS[theme] ? theme : null;
}

/** The key of a chart's `exportEnabled` setting, which FusionCharts reads in any case, and whether it turns export on. */
function exportSetting(chart: ChartAttrs): { key: string | null; on: boolean } {
  const key = Object.keys(chart).find((name) => name.toLowerCase() === "exportenabled") ?? null;
  const value = key ? chart[key] : undefined;
  return { key, on: value !== undefined && value !== null && value !== "" && Number(value) !== 0 && value !== false };
}

/**
 * What a chart needs registered before it draws: its theme, and Excel export when it has an export menu. Each is a key
 * of `registered` with the loader that registers it.
 */
function needsOf(dataSource: unknown): { key: string; load: () => Promise<void> }[] {
  const chart = chartAttrs(dataSource);
  const theme = themeOf(dataSource);
  const needs = [];
  if (theme) needs.push({ key: `theme:${theme}`, load: () => loadTheme(theme) });
  if (chart && exportSetting(chart).on) needs.push({ key: "excel", load: loadExcelExport });
  return needs.filter((need) => !registered.has(need.key));
}

/**
 * The component every chart is drawn with: react-fusioncharts' own, which draws a chart once its theme, and Excel
 * export for a chart with an export menu, have registered. A chart on screen whose theme changes, as when the site
 * turns dark, keeps the theme it has until the new one arrives, then updates in place. When the visitor prefers reduced
 * motion, charts appear without animating. A part that fails to load throws, for the nearest error boundary. It stays a
 * class, so a dashboard can extend it.
 */
function themedChart(ReactFC: ReactFCComponent): ChartComponent {
  return class FusionChartsChart extends ReactFC {
    /** True while the first draw waits for what the chart needs. */
    private waiting = false;
    private gone = false;
    /** The theme the chart was last drawn with, null for none. */
    private drawnWith: string | null = null;

    override componentDidMount() {
      const needs = needsOf(this.props.dataSource);
      if (!needs.length) return super.componentDidMount();
      this.waiting = true;
      this.whenLoaded(needs, () => {
        this.waiting = false;
        super.componentDidMount();
      });
    }

    override componentDidUpdate(prevProps: FusionRenderProps) {
      if (!this.waiting) super.componentDidUpdate(prevProps);
    }

    override componentWillUnmount() {
      this.gone = true;
      // A chart still waiting was never drawn, so there is nothing to dispose.
      if (!this.waiting) super.componentWillUnmount();
    }

    override resolveChartOptions(props: FusionRenderProps) {
      const options = super.resolveChartOptions(props);
      const chart = chartAttrs(options.dataSource);
      if (!chart) return options;
      const next: ChartAttrs = { ...chart };
      const needs = needsOf(props.dataSource);
      const theme = themeOf(props.dataSource);
      // An empty name draws no theme, so a new one still counts as a change when it arrives.
      if (needs.some((need) => need.key === `theme:${theme}`)) next.theme = this.drawnWith ?? "";
      else this.drawnWith = theme;
      // A chart whose export menu waits for Excel export draws without the menu until it arrives (see `guardChartData`).
      const exporting = exportSetting(chart);
      if (exporting.key && needs.some((need) => need.key === "excel")) delete next[exporting.key];
      if (needs.length) this.whenLoaded(needs, () => this.chartObj && this.detectChanges(this.props));
      if (reducedMotion()) next.animation = "0";
      options.dataSource = { ...(options.dataSource as object), chart: next };
      return options;
    }

    private whenLoaded(needs: { key: string; load: () => Promise<void> }[], then: () => void) {
      Promise.all(needs.map((need) => need.load())).then(
        () => {
          if (!this.gone) then();
        },
        (error: unknown) => {
          if (this.gone) return;
          this.setState(() => {
            throw error ?? new Error("A chart module failed to load");
          });
        },
      );
    }
  };
}

/** The FusionCharts charts drawn inside `root`, in page order, with their types as given, such as `maps/europe`. */
export async function chartsIn(root: Element): Promise<{ type: string; chart: FusionChartInstance; box: DOMRect }[]> {
  const FC = (await ensureCore()).FusionCharts as unknown as { items: Record<string, (FusionChartInstance & { args?: { type?: string } }) | undefined> };
  return [...root.querySelectorAll(".fusioncharts-container")].flatMap((el) => {
    const chart = FC.items[el.id];
    return chart && !chart.disposed ? [{ type: String(chart.args?.type ?? "").toLowerCase(), chart, box: el.getBoundingClientRect() }] : [];
  });
}

export async function makeDataTable(data: unknown[][], schema: unknown[]): Promise<unknown> {
  const FC = (await ensureCore()).FusionCharts as unknown as {
    DataStore: new () => { createDataTable: (d: unknown[][], s: unknown[]) => unknown };
  };
  // The DataStore writes its own keys, such as `index`, into the schema it gets: a copy keeps the demo's schema, which
  // the Code tab prints, as the builder wrote it.
  return new FC.DataStore().createDataTable(data, schema.map((column) => ({ ...(column as object) })));
}
