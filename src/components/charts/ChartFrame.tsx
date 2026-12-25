import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { apiUrl, categoryOf, chartHref, docsUrl, getChart, mapAlias } from "@/lib/catalog";
import { withBase } from "@/lib/base-path";
import { twinPath } from "@/lib/markdown/twin-path";
import { buildChart, buildDemo, buildersReady, dataSummary, ensureBuilders, type DataTable } from "@/lib/builders";
import type { ChartConfig } from "@/lib/builders/shared";
import { chartSource, codeFiles, installSteps, openInCodePen, openInStackBlitz, type Framework, type PkgManager } from "@/lib/chart-export";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/use-hydrated";
import { useCodeFramework } from "@/lib/code-framework";
import { DOCS_URL } from "@/lib/site";
import { FusionChart } from "@/components/charts/FusionChart";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { CodePanel, framePanel, framePanelId, FrameToolbar, InstallPanel, useFullscreen, type FrameTab } from "@/components/charts/FrameParts";
import { useScrollsSideways } from "@/lib/use-scrolls-sideways";
import type { ChartMode } from "@/lib/skins";
import { ExternalIcon } from "@/components/Icon";
import { ErrorBoundary, LoadFailed } from "@/components/ErrorBoundary";

/** Width over height of a proportion chart inside its card: the box is at most 560px tall, with 32px padding all round. */
const cardShape = (ratio: number) => Number(((560 * ratio - 64) / 496).toFixed(4));

/**
 * Charts that read best smaller than the card: their box inside the frame and, for the flat ones, a shorter frame on
 * phones.
 */
const COMPACT_FRAME: Record<string, { box: string; phone?: string }> = {
  angulargauge: { box: "h-full max-h-[360px] w-full max-w-2xl" },
  hlineargauge: { box: "h-full max-h-[210px] w-full max-w-3xl", phone: "16/10" },
  thermometer: { box: "h-full max-h-[380px] w-full max-w-[240px]" },
  hbullet: { box: "h-full max-h-[200px] w-full max-w-3xl", phone: "16/10" },
  vbullet: { box: "h-full max-h-[380px] w-full max-w-[220px]" },
  hled: { box: "h-full max-h-[180px] w-full max-w-3xl", phone: "16/10" },
  vled: { box: "h-full max-h-[380px] w-full max-w-[220px]" },
  bulb: { box: "h-full max-h-[300px] w-full max-w-[300px]" },
  cylinder: { box: "h-full max-h-[380px] w-full max-w-[260px]" },
  radialbar: { box: "h-full max-h-[440px] w-full max-w-2xl" },
  sparkline: { box: "h-full max-h-[200px] w-full max-w-3xl", phone: "16/10" },
  sparkcolumn: { box: "h-full max-h-[200px] w-full max-w-3xl", phone: "16/10" },
  sparkwinloss: { box: "h-full max-h-[180px] w-full max-w-3xl", phone: "16/10" },
};

/** Charts whose rows run down the page, by the height a phone gives each row; grouped bars get more for each series. */
const ROW_HEIGHT: Record<string, number> = {
  bar2d: 26,
  bar3d: 26,
  stackedbar2d: 26,
  stackedbar3d: 26,
  overlappedbar2d: 26,
  msbar2d: 12,
  msbar3d: 12,
  msstackedbar2d: 12,
  heatmap: 32,
  gantt: 30,
};

/** Charts that need more height than width on a phone, besides those with rows: flows and time series with a navigator. */
const TALL_ON_PHONES = new Set([...Object.keys(ROW_HEIGHT), "sankey", "timeseries"]);

/** Drawings keep their shape, but no wider than this on a phone, which leaves room for the caption above them and the trial notice below. */
const DRAWING_PHONE_RATIO = 1.1;

/**
 * The width a chart built from a FusionCharts type with fixed proportions is drawn at, unless it sets a `minWidth`. Its
 * shapes and labels keep their pixel sizes, so a narrower frame draws it at this width and zooms it out to fit.
 */
const RATIO_WIDTH = 440;

/**
 * The widths other charts need, unless they set a `minWidth`: a Gantt chart's task names and dates, which it then
 * scrolls sideways, and a Sankey diagram's node labels, which FusionCharts cuts to the room between its columns.
 */
const TYPE_WIDTH: Record<string, number> = { gantt: 640, sankey: 560 };

/** A frame narrower than this, in pixels of room for the chart, is a phone's. */
const PHONE_ROOM = 600;

/** The least zoom that fits a chart into a narrower frame; below it the chart keeps its width and scrolls sideways. */
const LEAST_ZOOM = 0.55;

/**
 * Spark charts print their title and source to the left of the plot and their values to its right. Below this width
 * that leaves the plot a sliver, so the title and source go above it instead.
 */
const SPARK_TITLE_WIDTH = 520;
const SPARKS = new Set(["sparkline", "sparkcolumn", "sparkwinloss"]);

/**
 * The least height of the frame on a phone for a chart whose rows run down the page, such as bars, heat-map rows and
 * Gantt tasks: room for every row, and for the title, axis, legend and the frame's padding. Zero for other charts.
 */
function phoneRowsHeight(config: ChartConfig | null): number {
  const each = config ? ROW_HEIGHT[config.type] : undefined;
  if (!config || !each) return 0;
  const source = config.dataSource as {
    categories?: { category?: unknown[] }[];
    data?: unknown[];
    dataset?: unknown[];
    rows?: { row?: unknown[] };
    processes?: { process?: unknown[] };
  };
  const rows =
    config.type === "heatmap"
      ? (source.rows?.row?.length ?? 0)
      : config.type === "gantt"
        ? (source.processes?.process?.length ?? 0)
        : (source.categories?.[0]?.category?.length ?? source.data?.length ?? 0);
  const grouped = config.type.startsWith("ms") ? Math.max(1, source.dataset?.length ?? 1) : 0;
  const row = grouped ? 8 + each * grouped : each;
  return rows ? Math.min(1000, 190 + rows * row) : 0;
}

export function ChartFrame({ slug }: { slug: string }) {
  // The chart, its code and its install steps follow the chart theme the user picked in the toolbar.
  const { choice, mode, site, choose } = useChartTheme();
  const meta = getChart(slug);
  const [tab, setTab] = useState<FrameTab>("preview");
  const [full, setFull] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const dataId = useId();
  // Every example shows seed 0. Charts demos draw real data, which no seed changes. Stock demos generate theirs, and
  // tests build them with other seeds to check that it is generated rather than fixed.
  const seed = 0;

  const exit = useCallback(() => setFull(false), []);
  const card = useRef<HTMLElement>(null);
  useFullscreen(full, exit, card);
  // Ties the toolbar's tabs to their panels.
  const cardId = useId();
  // A chart that keeps its width on a narrow screen scrolls sideways in its box, which the keyboard then has to reach.
  const [scroller, overflows] = useScrollsSideways<HTMLDivElement>();

  // Stock and creative demos load their builders when the page opens; everything built here waits for them.
  // A lazy family may be loaded in the build but not yet in the page, so it counts as ready only after hydration.
  const hydrated = useHydrated();
  // The Code tab's framework: StackBlitz opens the project in it, for example Svelte for Svelte.
  const [framework] = useCodeFramework();
  const [ready, setReady] = useState(() => !meta?.family || (hydrated && buildersReady(meta)));
  // The builders' chunk failed to load, as one an older deploy named does: the Code and Install tabs say so.
  const [failed, setFailed] = useState(false);
  // The chart itself failed to draw, and shows the notice with its Reload button instead.
  const [drawFailed, setDrawFailed] = useState(false);
  const chartFailed = useCallback(() => setDrawFailed(true), []);
  useEffect(() => {
    let active = true;
    ensureBuilders(meta).then(
      () => active && setReady(true),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [meta]);
  const table = useMemo(() => (ready ? dataSummary(slug, seed) : null), [ready, slug, seed]);
  // The light build is the one the data summary reads, so this costs nothing more.
  const built = useMemo(() => (ready ? buildChart(slug, "light", seed) : null), [ready, slug, seed]);
  // Where the data comes from, printed under the chart rather than under its title.
  const source = useMemo(() => (ready ? buildDemo(slug, "light", seed)?.source : undefined), [ready, slug, seed]);

  // The width the chart has in the frame, which decides whether a chart that needs more is zoomed out or scrolls.
  const [room, setRoom] = useState<number | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const measureRoom = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    // The preview has no width while the Code or Install tab hides it. That is not its room: the last width stands,
    // so the chart comes back as it was, not drawn for a phone first.
    observer.current = new ResizeObserver(([entry]) => {
      const width = Math.floor(entry.contentRect.width);
      if (width > 0) setRoom(width);
    });
    observer.current.observe(el);
  }, []);

  if (!meta) return null;
  // The example as Markdown, at the page's own address plus .md, written at build time by the twin endpoints.
  const markdown = twinPath(chartHref(meta));
  const compact = COMPACT_FRAME[meta.type];
  const frame = compact?.box;
  // A drawing scales to the frame's width on a phone: the chart moves it below its caption and keeps its text legible,
  // so it never needs a minimum width, and the frame is made taller to give it room.
  const drawn = meta.custom && !meta.builtFrom;
  // Other charts that need more width than the frame has are drawn at that width and zoomed out to fit it, or, when that
  // would make them too small to read, as with Gantt timelines, keep it and scroll sideways under their own title.
  const needs = drawn ? undefined : (meta.minWidth ?? TYPE_WIDTH[meta.type] ?? (meta.ratio && meta.builtFrom && !compact ? RATIO_WIDTH : undefined));
  const short = needs !== undefined && room !== null && room < needs;
  const fits = needs && room ? room / needs : 1;
  const zoom = short && meta.type !== "gantt" && fits >= LEAST_ZOOM ? fits : null;
  const scroll = needs !== undefined && !zoom && (room === null ? meta.minWidth !== undefined : short);
  const phone = room !== null && room < PHONE_ROOM;
  // The chart's title goes above it, in the page's type, where the chart's own would scroll out of view, where a zoom
  // would shrink it (charts with fixed proportions keep theirs, as the room it takes is part of their shape) and where it
  // would squeeze a spark chart's plot.
  const caption = built?.dataSource.chart as { caption?: string; subCaption?: string } | undefined;
  const title =
    caption?.caption && room !== null && (scroll || (zoom && !meta.ratio) || (SPARKS.has(meta.type) && room < SPARK_TITLE_WIDTH))
      ? { caption: caption.caption.replace(/\{br\}/g, " "), subtitle: caption.subCaption }
      : null;
  // A chart with fixed proportions keeps them on a phone, unless it names a phone shape of its own; a drawing, which
  // moves itself below its caption, gets a taller frame.
  const ratioOnPhone = meta.ratio && drawn ? Math.min(meta.ratio, DRAWING_PHONE_RATIO) : (meta.phoneAspect ?? meta.ratio);
  const phoneAspect =
    meta.phoneAspect ?? compact?.phone ?? (meta.tall ? "4/5" : mapAlias(meta) ? "16/10" : TALL_ON_PHONES.has(meta.type) ? "4/5" : "1/1");
  const rowsHeight = meta.ratio || meta.phoneAspect || compact ? 0 : phoneRowsHeight(built);
  // Stock charts stack a price panel over volume and indicator panels, with long axis names, so on desktop they get a
  // taller frame than other charts: 5:4, and at least 220 px a panel for a time series with several.
  const stock = categoryOf(slug) === "stock" && !meta.ratio && !meta.aspect && !compact;
  const panels = built?.type === "timeseries" ? ((built.dataSource as { yAxis?: unknown[] }).yAxis?.length ?? 1) : 1;
  const deskHeight = stock && panels > 1 ? Math.min(880, 240 + panels * 220) : 0;

  function codePen() {
    if (!ready) return;
    const src = chartSource(slug, mode, seed);
    if (src) openInCodePen(src);
  }

  function stackBlitz() {
    if (!ready) return;
    const src = chartSource(slug, mode, seed);
    if (src) openInStackBlitz(src, framework);
  }

  // What the chart is to a screen reader. A chart that failed loses the name, as the notice and its Reload button
  // inside an image would be out of reach.
  const chartLabel = meta.custom ? `${meta.title}, custom drawing` : meta.grid ? `${meta.title}, ${meta.type} charts` : `${meta.title}, interactive ${meta.type} chart`;
  // The box scrolls only where it is set to and the chart in it is wider than it is right now.
  const scrolls = scroll && overflows;
  // A box that scrolls takes the focus, and an image can't hold anything that does: the image is then the chart inside it.
  const imageInside = scrolls && !meta.grid && !drawFailed;

  return (
    <section
      ref={card}
      className={cn(
        full
          ? "fixed inset-0 z-50 flex flex-col bg-surface"
          : "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-raised)]",
      )}
    >
      <FrameToolbar id={cardId} label="Chart view" tab={tab} onTab={setTab} title={meta.title} full={full} onFull={() => setFull((f) => !f)} theme={{ choice, mode, choose }} liveSlot />

      {/*
       * The preview takes the chart theme's surface and colours, so a dark chart never sits on a light card's white. The
       * toolbar, the code, the install steps and the footer keep the site's.
       */}
      <div
        data-chart-area
        data-theme={tab === "preview" ? mode : site}
        className={cn("relative bg-surface", full ? "flex min-h-0 flex-1 flex-col" : null)}
        style={{ colorScheme: tab === "preview" ? mode : site }}
      >
        <div
          // The Preview tab's panel. The box stays while another tab covers it, as it gives the card its height.
          {...(tab === "preview" ? framePanel(cardId, "preview") : { id: framePanelId(cardId, "preview") })}
          className={cn(
            "relative w-full",
            full
              ? "flex-1"
              : meta.ratio
                ? "mx-auto aspect-[var(--phone-aspect)] sm:aspect-[var(--aspect)]"
                : cn(
                    "aspect-[var(--phone-aspect)]",
                    meta.aspect ? "sm:aspect-[var(--aspect)]" : stock ? "sm:aspect-[5/4]" : meta.tall ? "sm:aspect-[4/3]" : "sm:aspect-[16/9]",
                    rowsHeight ? "max-sm:min-h-[var(--phone-min-h)]" : null,
                    deskHeight ? "sm:min-h-[var(--desk-min-h)]" : null,
                  ),
          )}
          // Drawings that distort when stretched keep their own proportions, narrower than the frame where needed. With a
          // minimum width as well, a phone gets the height of that width and scrolls sideways. Other charts are taller than
          // wide on a phone where they need it, and long lists of bars or rows get the height of their rows.
          style={
            full
              ? undefined
              : meta.ratio
                ? ({
                    "--phone-aspect": String(ratioOnPhone),
                    "--aspect": String(meta.ratio),
                    maxWidth: `${Math.round(560 * meta.ratio)}px`,
                    minHeight: scroll && meta.minWidth ? `${Math.round(meta.minWidth / meta.ratio) + 40}px` : undefined,
                  } as CSSProperties)
                : ({
                    "--phone-aspect": phoneAspect,
                    "--aspect": meta.aspect,
                    "--phone-min-h": rowsHeight ? `${rowsHeight}px` : undefined,
                    "--desk-min-h": deskHeight ? `${deskHeight}px` : undefined,
                  } as CSSProperties)
          }
        >
          <div
            ref={measureRoom}
            // A grid of charts is a group, so the name of each chart in it reaches screen readers.
            role={meta.grid ? "group" : drawFailed || imageInside ? undefined : "img"}
            aria-label={meta.grid || !(drawFailed || imageInside) ? chartLabel : undefined}
            hidden={tab !== "preview"}
            className={cn("absolute inset-0 p-5 sm:p-8", drawn || needs ? "max-sm:px-2 max-sm:py-4" : null, tab === "preview" ? "flex flex-col" : null)}
          >
            {/* The chart keeps its place in the tree when a title comes or goes, so FusionCharts does not draw it twice. */}
            {tab === "preview" && title && <ChartTitle caption={title.caption} subtitle={title.subtitle} />}
            {tab === "preview" && (
              <div
                ref={scroller}
                // Only while the chart is wider than its box: the arrow keys then scroll it, as a swipe does.
                {...(scrolls ? { tabIndex: 0, role: "group", "aria-label": `${meta.title}, scrolls sideways` } : {})}
                className={cn("relative min-h-0 flex-1", scroll ? "overflow-x-auto" : null)}
                style={full && meta.ratio ? { containerType: "size" } : undefined}
              >
                {full && meta.ratio && !title ? (
                  // Fullscreen keeps the shape the chart has in the card (the box less its 32px padding): the largest that fits.
                  <div
                    className="mx-auto"
                    style={{ width: `min(100cqw, ${cardShape(meta.ratio)} * 100cqh)`, height: `min(100cqh, 100cqw / ${cardShape(meta.ratio)})` }}
                  >
                    <ChartBody slug={slug} mode={mode} seed={seed} phone={phone} width={needs} zoom={zoom} image={imageInside ? chartLabel : undefined} onFailed={chartFailed} />
                  </div>
                ) : (
                  <ChartBody
                    slug={slug}
                    mode={mode}
                    seed={seed}
                    bare={Boolean(title)}
                    phone={phone}
                    frame={frame}
                    width={zoom || scroll ? needs : undefined}
                    zoom={zoom}
                    image={imageInside ? chartLabel : undefined}
                    onFailed={chartFailed}
                  />
                )}
              </div>
            )}
          </div>
        </div>
        {source && <p className="px-4 pb-3 text-center text-xs text-muted">{source}</p>}
        {/* Code and Install cover the whole card width at the preview's height, even when a chart with fixed proportions
            draws narrower than the card. */}
        <div {...framePanel(cardId, "code")} hidden={tab !== "code"} className="absolute inset-0 bg-surface2">
          {tab === "code" && (ready ? <ChartCode slug={slug} mode={mode} seed={seed} /> : failed && <LoadFailed />)}
        </div>
        <div {...framePanel(cardId, "install")} hidden={tab !== "install"} className="absolute inset-0 bg-surface2">
          {tab === "install" && (ready ? <ChartInstall slug={slug} mode={mode} seed={seed} /> : failed && <LoadFailed />)}
        </div>
      </div>

      {!full && (
        <div className="border-t border-line px-4 py-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          {table ? <DataToggle open={dataOpen} controls={dataId} onToggle={() => setDataOpen((o) => !o)} /> : <span />}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <FooterButton onClick={codePen}>
              <ExternalIcon size={14} /> CodePen
            </FooterButton>
            <FooterButton onClick={stackBlitz}>
              <ExternalIcon size={14} /> StackBlitz
            </FooterButton>
            <FooterLink href={apiUrl(meta)}>
              API reference <ExternalIcon size={14} />
            </FooterLink>
            <FooterLink href={docsUrl(meta, DOCS_URL)} className="hidden sm:inline-flex">
              Docs <ExternalIcon size={14} />
            </FooterLink>
            <FooterLink href={withBase(markdown)} title="This example as Markdown, for AI agents and plain-text readers">
              Markdown
            </FooterLink>
          </div>
        </div>
        {table && <DataSummary id={dataId} table={table} open={dataOpen} />}
        </div>
      )}
    </section>
  );
}

/**
 * The chart inside the frame: in a compact box, or at `width`, either zoomed out by `zoom` to fit or scrolling sideways.
 * A `bare` chart leaves its title to `ChartTitle`; `phone` says the frame is a phone's. `image` names the chart as one
 * image here, where the frame can't: inside a box that scrolls and so takes the focus.
 */
function ChartBody(props: {
  slug: string;
  mode: ChartMode;
  seed: number;
  frame?: string;
  width?: number;
  zoom?: number | null;
  bare?: boolean;
  phone: boolean;
  image?: string;
  onFailed: () => void;
}) {
  const { slug, mode, seed, frame, width, zoom, bare = false, phone, image, onFailed } = props;
  const named = image ? ({ role: "img", "aria-label": image } as const) : {};
  const chart = (
    <ErrorBoundary onError={onFailed}>
      <FusionChart slug={slug} mode={mode} seed={seed} bare={bare} phone={phone} zoomed={Boolean(zoom)} onFailed={onFailed} />
    </ErrorBoundary>
  );
  if (frame) {
    return (
      <div {...named} className="flex h-full w-full items-center justify-center">
        <div className={cn("relative", frame)}>{chart}</div>
      </div>
    );
  }
  // A zoomed chart is laid out at its own width and height and scaled down with a transform, which FusionCharts undoes
  // when it reads the pointer (see `zoomed` in `FusionChart`). Under CSS `zoom` it misreads it, and scatter and bubble
  // charts, which find the point nearest the pointer, show no tooltips. A scrolling chart keeps its width.
  if (width && zoom) {
    return (
      <div {...named} className="relative h-full">
        <div className="absolute left-0 top-0 origin-top-left" style={{ width, height: `calc(100% / ${zoom})`, transform: `scale(${zoom})` }}>
          {chart}
        </div>
      </div>
    );
  }
  return (
    <div {...named} className="h-full" style={width ? { minWidth: width } : undefined}>
      {chart}
    </div>
  );
}

/** A chart's title and subtitle, above a chart whose own would scroll out of view or squeeze its plot. */
function ChartTitle({ caption, subtitle }: { caption: string; subtitle?: string }) {
  return (
    <div className="mb-2 shrink-0 text-center">
      <p className="text-[15px] font-bold leading-5 text-ink">{caption}</p>
      {subtitle && <p className="mt-0.5 text-xs leading-4 text-muted">{subtitle}</p>}
    </div>
  );
}

function ChartCode({ slug, mode, seed }: { slug: string; mode: ChartMode; seed: number }) {
  const files = useCallback((fw: Framework) => codeFiles(slug, mode, fw, seed), [slug, mode, seed]);
  return <CodePanel files={files} />;
}

function ChartInstall({ slug, mode, seed }: { slug: string; mode: ChartMode; seed: number }) {
  const steps = useCallback((pm: PkgManager) => installSteps(slug, pm, mode), [slug, mode]);
  const prompt = useCallback(() => codeFiles(slug, mode, "prompt", seed), [slug, mode, seed]);
  return <InstallPanel steps={steps} prompt={prompt} />;
}

/** Opens and closes the data table, which spans the card's full width under the footer row. */
function DataToggle({ open, controls, onToggle }: { open: boolean; controls: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className="inline-flex h-8 shrink-0 cursor-pointer select-none items-center gap-1.5 text-sm text-muted transition hover:text-ink"
    >
      <span className={cn("text-dim transition", open && "rotate-90")} aria-hidden="true">
        ›
      </span>
      Data summary
    </button>
  );
}

function DataSummary({ id, table, open }: { id: string; table: DataTable; open: boolean }) {
  return (
    <div id={id} hidden={!open} className="mt-3 max-h-80 overflow-auto">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{table.caption}</caption>
        <thead className="sticky top-0 bg-surface">
          <tr className="text-dim">
            {table.head.map((h, i) => (
              <th key={`${h}-${i}`} className={cn("border-b border-line px-3 py-2 font-medium", i > 0 && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-muted">
          {table.rows.map((row, i) => (
            <tr key={i} className="hover:bg-surface2/60">
              {row.map((cell, j) => (
                <td key={j} className={cn("border-b border-line/60 px-3 py-2 tabular-nums", j === 0 ? "text-ink" : "text-right")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const footerControl =
  "inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink";

function FooterButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={footerControl}>
      {children}
    </button>
  );
}

function FooterLink({ href, className, title, children }: { href: string; className?: string; title?: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" title={title} className={cn(footerControl, className)}>
      {children}
    </a>
  );
}
