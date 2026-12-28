import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { getChart, mapAlias } from "@/lib/catalog";
import { buildChart, buildersReady, ensureBuilders } from "@/lib/builders";
import { recolor, type ChartColors } from "@/lib/builders/recolor";
import { clearCaption, isDrawing, isNarrow } from "@/lib/builders/drawing";
import { loadTheme, makeDataTable, themeOf, useFusion, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import { prefersReducedMotion, startFeed, type FeedControl, type FeedMessage } from "@/lib/realtime";
import { useHydrated } from "@/lib/use-hydrated";
import { keepWheelForPage, wheelScrollsChart } from "@/lib/wheel";
import { LiveControls, startValue } from "@/components/charts/LiveControls";
import { FeedToggle } from "@/components/charts/FeedToggle";
import { LoadFailed } from "@/components/ErrorBoundary";
import type { ChartGrid as Grid, LiveHandle } from "@/lib/builders/shared";
import type { ChartMode } from "@/lib/skins";

const SKELETON_BARS = ["h-12", "h-20", "h-16", "h-28", "h-20", "h-32", "h-16"];

/**
 * A chart for the page, in the chart theme's `mode`. A `bare` one leaves out its caption and source line, which the
 * frame shows above it instead. On a `phone`, and when the frame `zoomed` it out to fit, it changes a few settings for
 * the small screen (see `onPhone`). `colors` take the place of the palette, color by color,
 * and `changes` replace parts of the demo's dataSource, settings of `chart` one by one. `onChart` hands out the chart itself.
 */
export function FusionChart(props: { slug: string; mode: ChartMode; seed?: number; bare?: boolean; phone?: boolean; zoomed?: boolean; colors?: ChartColors; changes?: Record<string, Record<string, unknown> | readonly unknown[]>; onFailed?: () => void; onChart?: (chart: FusionChartInstance) => void }) {
  const { slug, mode, seed = 0, bare = false, phone = false, zoomed = false, colors, changes, onFailed, onChart } = props;
  const meta = getChart(slug);
  const map = meta ? mapAlias(meta) : null;

  const fusion = useFusion(meta?.packs ?? [], map);
  const ReactFC = meta ? fusion.Chart : null;
  const [tsTable, setTsTable] = useState<{ key: unknown; table: unknown } | null>(null);
  // Something the chart needs failed to load: its builders, FusionCharts or its data table.
  const [failed, setFailed] = useState(false);
  const feedControl = useRef<FeedControl | null>(null);
  const liveHandle = useRef<LiveHandle | null>(null);
  const liveChart = useRef<FusionChartInstance | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  // The card's toolbar slot for live controls, found once the chart's box is in the page.
  const [controlSlot, setControlSlot] = useState<HTMLElement | null>(null);
  const [liveValues, setLiveValues] = useState<Record<string, boolean | string | number>>({});

  // A lazy family may be loaded in the build but not yet in the page, so it counts as ready only after hydration.
  const hydrated = useHydrated();
  // A streaming chart plays until the reader pauses it, or starts paused on its first frame for readers who ask for less
  // motion. The feed also waits while the tab is hidden or the chart is off screen.
  const [feedPaused, setFeedPaused] = useState<boolean | null>(null);
  const paused = feedPaused ?? (hydrated && prefersReducedMotion());
  const pausedNow = useRef(paused);
  useEffect(() => {
    pausedNow.current = paused;
    feedControl.current?.setPaused(paused);
  }, [paused]);
  // A new object each time the builders had to load, so the chart is built again when an open page loads them twice, as
  // it does when their code changes under it.
  const [ready, setReady] = useState<object | null>(() => (!meta?.family || (hydrated && buildersReady(meta)) ? {} : null));
  const had = buildersReady(meta);
  useEffect(() => {
    let active = true;
    ensureBuilders(meta).then(
      () => active && setReady((now) => (had && now ? now : {})),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [meta, had]);
  const config = useMemo(() => {
    const built = ready ? buildChart(slug, mode, seed) : null;
    return built && colors ? recolor(built, mode, colors) : built;
  }, [ready, slug, mode, seed, colors]);
  const plain = useMemo(() => {
    if (!config || (!bare && !phone && !zoomed && !changes)) return config?.dataSource;
    // The frame scales a zoomed chart with a CSS transform, which FusionCharts undoes on the pointer's position when told.
    const chart = {
      ...(config.dataSource.chart as Record<string, unknown>),
      ...(bare ? { caption: "", subCaption: "" } : {}),
      ...(zoomed ? { applyCSSTransform: "1" } : {}),
      ...changes?.chart,
    };
    return { ...config.dataSource, ...changes, chart: phone && !isDrawing(config.dataSource) ? onPhone(chart, config.type, zoomed) : chart };
  }, [bare, phone, zoomed, changes, config]);

  // The chart's theme loads beside FusionCharts rather than after it.
  const theme = themeOf(plain);
  useEffect(() => {
    if (theme) loadTheme(theme).catch(() => undefined);
  }, [theme]);

  useEffect(() => {
    const ts = config?.timeseries;
    if (!ReactFC || !ts) return;
    let active = true;
    makeDataTable(ts.rows, ts.schema).then(
      (table) => active && setTsTable({ key: ts, table }),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [ReactFC, config]);

  useEffect(
    () => () => {
      feedControl.current?.stop();
      liveHandle.current?.stop();
    },
    [],
  );

  const live = config?.live;
  // Controls start from the builder's values each time the chart is built again (such as a new theme).
  const [liveFor, setLiveFor] = useState<typeof live>(undefined);
  if (live !== liveFor) {
    setLiveFor(live);
    setLiveValues(Object.fromEntries((live?.controls ?? []).map((c) => [c.id, startValue(c)])));
  }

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
      // The width before any scaling, which is also what the observer reports.
      setBoxWidth(el.offsetWidth);
      observer.current = new ResizeObserver(([entry]) => {
        if (settle.current) clearTimeout(settle.current);
        settle.current = setTimeout(() => setBoxWidth(Math.round(entry.contentRect.width)), 150);
      });
      observer.current.observe(el);
    },
    [pixelWidth],
  );

  const feed = config?.feed;
  const chartType = config?.type;
  const link = config?.link;
  const drawing = isDrawing(config?.dataSource);
  const onRender = useCallback(
    (chart: FusionChartInstance) => {
      // A drawing is placed clear of its caption after every draw, and FusionCharts draws again whenever its box resizes.
      if (drawing) {
        const place = () => box.current && placeDrawing(box.current);
        chart.addEventListener?.("drawcomplete", place);
        chart.addEventListener?.("rendercomplete", place);
      }
      // A bubble chart can still have label jobs queued when React removes it. A job that runs after dispose throws and
      // stops the queue, so the next chart never draws; disposing a moment later lets those jobs finish first. Only
      // bubble charts wait: bar charts break when an old one outlives its box.
      const dispose = chart.dispose?.bind(chart);
      if (dispose && chartType === "bubble") chart.dispose = () => void window.setTimeout(dispose, 400);
      if (link) chart.configureLink?.(link);
      onChart?.(chart);
      feedControl.current?.stop();
      // A chart replaced by a new one, as on a change of theme, is disposed before the new one draws and takes over the
      // feed. A tick in between has no chart to go to.
      const send = (message: FeedMessage) => {
        if (!chart.disposed && typeof chart.feedData === "function") chart.feedData(message);
      };
      feedControl.current = feed ? startFeed(feed, send, { paused: pausedNow.current, box: () => box.current }) : null;
      liveHandle.current?.stop();
      liveHandle.current = null;
      liveChart.current = chart;
      if (!live) return;
      // react-fusioncharts calls onRender while it mounts, before React has set this component's box ref.
      queueMicrotask(() => {
        if (liveChart.current !== chart || !box.current || chart.disposed) return;
        const handle = live.attach(chart, box.current, plain);
        handle.watch?.((id, value) => setLiveValues((v) => ({ ...v, [id]: value })));
        liveHandle.current = handle;
      });
    },
    [feed, link, live, plain, chartType, drawing, onChart],
  );

  const changeLive = useCallback((id: string, value: boolean | string | number) => {
    setLiveValues((v) => ({ ...v, [id]: value }));
    liveHandle.current?.set?.(id, value);
  }, []);

  // The frame names the chart as one image; a chart that failed tells it, so the notice's Reload button stays reachable.
  const broken = failed || fusion.failed;
  useEffect(() => {
    if (broken) onFailed?.();
  }, [broken, onFailed]);

  if (broken) return <LoadFailed />;
  if (meta && (!ready || (!config && !buildersReady(meta)))) return <ChartSkeleton />;
  if (!meta || !config) return <Diagnostic>This chart isn’t available.</Diagnostic>;

  const dataSource = config.timeseries
    ? tsTable && tsTable.key === config.timeseries
      ? { ...plain, data: tsTable.table }
      : null
    : plain;

  if (!ReactFC || !dataSource) return <ChartSkeleton />;
  if (config.grid) return <ChartGrid ReactFC={ReactFC} type={config.type} grid={config.grid} id={`${slug}-${mode}`} />;

  return (
    <div
      ref={(el) => {
        box.current = el;
        measure(el);
        keepWheelForPage(el);
        if (/^(scroll|gantt)/.test(config.type)) wheelScrollsChart(el, () => liveChart.current);
        // React calls this with null before each new render's box, so only a box decides the slot. Losing the slot for
        // one render would remount the controls, and the button the reader just pressed would drop its focus.
        if (!el) return;
        const slot = el.closest("section")?.querySelector<HTMLElement>("[data-live-controls]") ?? null;
        if (slot !== controlSlot) setControlSlot(slot);
      }}
      className="fc-canvas relative h-full w-full"
      data-testid="fc-canvas"
    >
      {pixelWidth && !boxWidth ? null : (
      <ReactFC
        // A new seed remounts the chart rather than updating it in place. In-place updates compare the old and new data in
        // depth, which freezes on a large data table, and they throw inside bar charts once the Code tab has been opened.
        key={`${slug}-${mode}-${seed}-${colors?.palette[0] ?? ""}${pixelWidth ? `-${boxWidth}` : ""}`}
        type={config.type}
        width={pixelWidth && boxWidth ? String(boxWidth) : "100%"}
        height="100%"
        dataFormat="json"
        dataSource={dataSource}
        onRender={onRender}
      />
      )}
      {/* After the chart, so the chart's own box stays the first child that the stylesheet sizes. */}
      {config.alt && <p className="sr-only">{config.alt}</p>}
      {live?.controls &&
        (controlSlot ? (
          createPortal(<LiveControls inline controls={live.controls} values={liveValues} onChange={changeLive} />, controlSlot)
        ) : (
          <LiveControls controls={live.controls} values={liveValues} onChange={changeLive} />
        ))}
      {feed &&
        (controlSlot ? (
          createPortal(<FeedToggle inline paused={paused} onToggle={() => setFeedPaused(!paused)} />, controlSlot)
        ) : (
          <FeedToggle paused={paused} onToggle={() => setFeedPaused(!paused)} />
        ))}
    </div>
  );
}

/** Room, in pixels, under a chart on a phone for the trial notice FusionCharts prints in its bottom-left corner. */
const NOTICE_ROOM = 24;

const PIES = new Set(["pie2d", "pie3d", "doughnut2d", "doughnut3d"]);

/**
 * Chart settings on a phone. A chart's bottom row, such as a legend that wraps or axis labels, would run into the trial
 * notice, so the chart keeps a margin over it. A Sankey diagram zoomed out to fit gets a larger legend and, when its
 * nodes stand in columns with room between them, larger node labels, so they stay legible once the frame shrinks them.
 * A vertical one prints its labels inside its nodes, which have no more room. The labels beside a pie would leave it a
 * third of the width, so a pie with a legend, which names every slice and its share, goes without them. The names beside
 * the markers of a map keep their size while the map shrinks, so they would cover each other; the tooltips name them.
 */
function onPhone(chart: Record<string, unknown>, type: string, zoomed: boolean): Record<string, unknown> {
  const own = Number(chart.chartBottomMargin ?? 0);
  // A half ring sets a margin below zero to hide its empty half, which leaves the notice its room.
  const margin = own < 0 ? own : Math.max(own, NOTICE_ROOM);
  const sankey = zoomed && type === "sankey";
  return {
    ...chart,
    chartBottomMargin: String(margin),
    ...(PIES.has(type) && chart.showLegend !== "0" ? { showLabels: "0", showValues: "0" } : {}),
    ...(chart.showMarkerLabels === "1" ? { showMarkerLabels: "0" } : {}),
    ...(sankey ? { legendItemFontSize: "14" } : {}),
    ...(sankey && chart.orientation !== "vertical" ? { nodeLabelFontSize: "13" } : {}),
  };
}

/** The smallest text, in pixels, a narrow drawing shows where it has room. */
const LEGIBLE_TEXT = 8;
/** Text a narrow drawing would print smaller than this, in pixels, and that has no room to grow, is a speck: it is hidden. */
const SPECK_TEXT = 4.5;

/**
 * Lays out a drawing on a narrow chart, such as a phone's. Its caption keeps its pixel size and wraps while the drawing
 * scales down, so the drawing moves below the caption and clear of the trial notice (see `clearCaption`), and its text
 * grows back towards a legible size where it has room. FusionCharts draws annotations in two layers and leaves the
 * layers themselves untransformed, so the move goes on them. A wide drawing is left as FusionCharts drew it.
 */
function placeDrawing(box: HTMLElement) {
  const svg = box.querySelector("svg");
  if (!svg) return;
  const area = svg.getBoundingClientRect();
  const narrow = isNarrow(area.width, area.height);
  const caption = svg.querySelector('g[class$="-caption"]');
  const lines = caption ? [...caption.querySelectorAll("text")].filter((line) => line.textContent?.trim()) : [];
  const bottom = lines.length ? Math.max(...lines.map((line) => line.getBoundingClientRect().bottom)) - area.top : 0;
  const place = clearCaption(area.width, area.height, bottom, narrow ? area.height - NOTICE_ROOM : area.height);
  const transform = place && `translate(${place.x.toFixed(1)} ${place.y.toFixed(1)}) scale(${place.scale.toFixed(4)})`;
  const layers = svg.querySelectorAll('g[class$="-lowerannotations"], g[class$="-upperannotations"]');
  for (const layer of layers) {
    if (transform) layer.setAttribute("transform", transform);
    else layer.removeAttribute("transform");
  }
  const texts = [...layers].flatMap((layer) => [...layer.querySelectorAll("text")]);
  sizeText(texts, narrow ? (place?.scale ?? 1) : null, area);
}

/**
 * On a narrow drawing (`scale` is the move's scale), text FusionCharts shrank below LEGIBLE_TEXT grows back towards it,
 * one label at a time, as far as it stays inside the chart and clear of the other text. Text with no room, such as the
 * small words packed between big ones in a word cloud, keeps the size FusionCharts drew, or is hidden if that is a
 * speck. FusionCharts' own size stays on the element, so laying the drawing out again, or wide (`scale` null), starts
 * from it.
 */
function sizeText(texts: SVGTextElement[], scale: number | null, area: DOMRect) {
  const setSize = (text: SVGTextElement, px: number) => {
    text.style.fontSize = `${px}px`;
    text.setAttribute("font-size", `${px}px`);
    text.dataset.set = String(px);
  };
  for (const text of texts) {
    if (scale === null && text.dataset.set === undefined) continue;
    const now = parseFloat(text.style.fontSize || text.getAttribute("font-size") || "0");
    // A size this function did not set is FusionCharts' own, from a new draw.
    const drawn = text.dataset.set === String(now) ? Number(text.dataset.drawn) : now;
    text.dataset.drawn = String(drawn);
    setSize(text, drawn);
    text.style.visibility = "";
  }
  if (scale === null) return;
  const boxes = new Map(texts.map((text) => [text, text.getBoundingClientRect()]));
  const fits = (text: SVGTextElement, box: DOMRect) =>
    box.left >= area.left &&
    box.right <= area.right &&
    box.top >= area.top &&
    box.bottom <= area.bottom &&
    ![...boxes].some(([other, b]) => other !== text && b.width > 0 && box.left < b.right && b.left < box.right && box.top < b.bottom && b.top < box.bottom);
  for (const text of texts) {
    const drawn = Number(text.dataset.drawn);
    if (drawn * scale >= LEGIBLE_TEXT || !boxes.get(text)?.width) continue;
    let grown = false;
    for (let px = LEGIBLE_TEXT / scale; px > drawn && !grown; px -= 0.5) {
      setSize(text, px);
      const box = text.getBoundingClientRect();
      grown = fits(text, box);
      if (grown) boxes.set(text, box);
    }
    if (grown) continue;
    setSize(text, drawn);
    if (drawn * scale < SPECK_TEXT) {
      text.style.visibility = "hidden";
      boxes.delete(text);
    }
  }
}

/** A moment's delay before a chart is disposed, for the same reason as in `onRender`. */
function disposeLater(chart: FusionChartInstance) {
  const dispose = chart.dispose?.bind(chart);
  if (dispose) chart.dispose = () => void window.setTimeout(dispose, 400);
}

/**
 * Several small charts in a grid, as many columns as fit up to `columns`, each named for screen readers. The rows
 * share the frame's height. React disposes every chart when the grid goes, as it does a single chart.
 */
function ChartGrid({ ReactFC, type, grid, id }: { ReactFC: ComponentType<FusionRenderProps>; type: string; grid: Grid; id: string }) {
  const columns = `repeat(auto-fit, minmax(max(${grid.minWidth}px, calc((100% - ${(grid.columns - 1) * 12}px) / ${grid.columns})), 1fr))`;
  return (
    <div className="fc-canvas relative h-full w-full" data-testid="fc-canvas">
      <div role="list" className="grid h-full w-full auto-rows-[minmax(0,1fr)] gap-3" style={{ gridTemplateColumns: columns }}>
        {grid.charts.map((item, i) => (
          <div key={`${id}-${i}`} role="listitem" className="relative min-h-0 min-w-0">
            <div role="img" aria-label={item.name} className="absolute inset-0 [&>div]:h-full [&>div]:w-full">
              <ReactFC type={type} width="100%" height="100%" dataFormat="json" dataSource={item.dataSource} onRender={disposeLater} />
            </div>
          </div>
        ))}
      </div>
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
