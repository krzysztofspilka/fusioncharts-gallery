import { memo, useCallback, useEffect, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { alive } from "./maps";
import type { Status } from "./status";
import { toneInk, type Tone } from "./ui";

const PACKS: Pack[] = ["widgets"];
/** The most points a sparkline draws. Longer series are thinned evenly, keeping the first and last value. */
const MAX_POINTS = 30;
/**
 * Heights in px. FusionCharts prints its trial notice, 16 px tall, from 27 px to 11 px above the bottom of every chart,
 * and under 40 px tall it writes an invalid SVG transform for it, a console error. So the line takes the top 22 px, the
 * notice the band below it, and the box shows the chart down to the notice's bottom edge, leaving out only the empty
 * strip under it. A licensed build, without the notice, could give the line that band instead.
 */
const LINE = 22;
const HEIGHT = LINE + 28;
const BOX = HEIGHT - 11;
/**
 * The shortest time between two redraws of one sparkline. A redraw costs about 3 ms of main thread, so a series that
 * changes on every tick redraws every three seconds, not on every tick.
 */
const MIN_GAP_MS = 3000;
/** A new width waits this long, so dragging the window edge resizes each sparkline once, not on every frame. */
const RESIZE_SETTLE_MS = 200;

const STATUS_TONE: Record<Status, Tone | null> = { normal: "ok", watch: "warn", critical: "bad", offline: null };
const BRAND: Record<ChartMode, string> = { light: "#6d4bff", dark: "#8a6cff" };
const OFFLINE: Record<ChartMode, string> = { light: "#646b7f", dark: "#868ea1" };

function lineColor(mode: ChartMode, status?: Status): string {
  if (!status) return BRAND[mode];
  const tone = STATUS_TONE[status];
  return tone ? toneInk(tone, mode) : OFFLINE[mode];
}

/**
 * The line as heights from 0 to 100 in whole numbers: at most `MAX_POINTS` of them, scaled from the lowest value to
 * the highest. A step of 1 is a fifth of a pixel at this size, so values that differ by less draw the same line.
 */
function shape(values: number[]): number[] {
  const finite = values.filter(Number.isFinite);
  const n = finite.length;
  if (n < 2) return [];
  const count = Math.min(n, MAX_POINTS);
  const picked = Array.from({ length: count }, (_, i) => finite[Math.round((i * (n - 1)) / (count - 1))]);
  let min = Infinity;
  let max = -Infinity;
  for (const v of picked) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min;
  return picked.map((v) => (span ? Math.round(((v - min) / span) * 100) : 50));
}

/** FusionCharts' `sparkline`: a thin line in the status colour with a dot on the last value, and nothing else. */
function sparkSource(points: number[], color: string) {
  return {
    chart: {
      theme: "fusion",
      bgAlpha: "0",
      canvasBgAlpha: "0",
      showBorder: "0",
      showCanvasBorder: "0",
      chartTopMargin: "3",
      chartBottomMargin: "0",
      // The chart margins may take at most half the height, so the band for the notice is a canvas margin.
      canvasBottomMargin: String(HEIGHT - LINE),
      chartLeftMargin: "1",
      chartRightMargin: "4",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      showOpenValue: "0",
      showCloseValue: "0",
      showHighLowValue: "0",
      showOpenAnchor: "0",
      showHighAnchor: "0",
      showLowAnchor: "0",
      showCloseAnchor: "1",
      closeColor: color,
      anchorRadius: "2.5",
      lineColor: color,
      lineThickness: "1.5",
      periodLength: "0",
      showToolTip: "0",
      showHoverEffect: "0",
      plotHoverEffect: "0",
      animation: "0",
      exportEnabled: "0",
      showPrintMenuItem: "0",
    },
    dataset: [{ data: points.map((v) => ({ value: String(v) })) }],
  };
}

type BoxUpdate = { visible?: boolean; width?: number };

/**
 * One IntersectionObserver and one ResizeObserver for every sparkline on the page: a dashboard with twenty tiles
 * should not run forty observers.
 */
const boxes = new Map<Element, { notify: (u: BoxUpdate) => void; settle?: ReturnType<typeof setTimeout>; measured: boolean }>();
let seenObserver: IntersectionObserver | null = null;
let sizeObserver: ResizeObserver | null = null;

function observeBox(el: Element, notify: (u: BoxUpdate) => void): () => void {
  seenObserver ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) boxes.get(e.target)?.notify({ visible: e.isIntersecting });
    },
    { rootMargin: "120px" },
  );
  sizeObserver ??= new ResizeObserver((entries) => {
    for (const e of entries) {
      const box = boxes.get(e.target);
      if (!box) continue;
      const width = Math.round(e.contentRect.width);
      if (!box.measured) {
        box.measured = true;
        box.notify({ width });
        continue;
      }
      if (box.settle) clearTimeout(box.settle);
      box.settle = setTimeout(() => box.notify({ width }), RESIZE_SETTLE_MS);
    }
  });
  boxes.set(el, { notify, measured: false });
  seenObserver.observe(el);
  sizeObserver.observe(el);
  return () => {
    const box = boxes.get(el);
    if (box?.settle) clearTimeout(box.settle);
    boxes.delete(el);
    seenObserver?.unobserve(el);
    sizeObserver?.unobserve(el);
  };
}

type Shown = { key: string; color: string };

/**
 * A tiny line for KPI tiles, drawn by FusionCharts' own `sparkline` chart from the widgets pack.
 *
 * It is cheap to keep on screen: the chart is created only once the tile scrolls into view, at a fixed pixel size,
 * so FusionCharts never polls its container. It is redrawn through `setJSONData` only when the drawn line would
 * change, at most every three seconds, and never while it is off screen. Until the pack loads the box stays empty, at
 * its final size.
 */
export const Sparkline = memo(function Sparkline({ values, className, status }: { values: number[]; className?: string; status?: Status }) {
  const { mode } = useTheme();
  const color = lineColor(mode, status);
  const points = shape(values);
  const key = points.join(",");

  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ visible: false, width: 0, seen: false });
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
    return observeBox(el, (u) =>
      setBox((b) => {
        const visible = u.visible ?? b.visible;
        // A tile hidden on phones measures 0 wide; the chart keeps its last size.
        const width = u.width ? u.width : b.width;
        const seen = b.seen || (visible && width > 0);
        return visible === b.visible && width === b.width && seen === b.seen ? b : { visible, width, seen };
      }),
    );
  }, []);

  const chart = useRef<FusionChartInstance | null>(null);
  const shown = useRef<Shown | null>(null);
  const lastPush = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ key, points, color, visible: box.visible });
  useEffect(() => {
    latest.current = { key, points, color, visible: box.visible };
  });
  const [ready, setReady] = useState(false);

  const onReady = useCallback((instance: FusionChartInstance, first: Shown) => {
    chart.current = instance;
    shown.current = first;
    lastPush.current = performance.now();
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !box.visible || (shown.current?.key === key && shown.current.color === color)) return;
    const push = () => {
      timer.current = null;
      const now = latest.current;
      const instance = chart.current;
      if (!now.visible || !alive(instance) || (shown.current?.key === now.key && shown.current.color === now.color)) return;
      shown.current = { key: now.key, color: now.color };
      lastPush.current = performance.now();
      instance.setJSONData(sparkSource(now.points, now.color));
    };
    // A theme or status change shows at once; new values wait for the gap.
    const wait = shown.current?.color !== color ? 0 : lastPush.current + MIN_GAP_MS - performance.now();
    if (wait <= 0) {
      if (timer.current) clearTimeout(timer.current);
      push();
    } else timer.current ??= setTimeout(push, wait);
  }, [ready, box.visible, key, color]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <div ref={ref} className={cn("relative w-full overflow-hidden", className)} style={{ height: BOX }} aria-hidden="true">
      {box.seen && points.length > 1 && (
        <div className="absolute inset-x-0 top-0" style={{ height: HEIGHT }}>
          <SparkChart width={box.width} dataKey={key} points={points} color={color} onReady={onReady} />
        </div>
      )}
    </div>
  );
});

/**
 * The chart itself. It takes its data once, when it mounts; later data reaches it through `setJSONData`, so React
 * re-renders it only when its width changes.
 */
const SparkChart = memo(
  function SparkChart({
    width,
    dataKey,
    points,
    color,
    onReady,
  }: {
    width: number;
    dataKey: string;
    points: number[];
    color: string;
    onReady: (chart: FusionChartInstance, shown: Shown) => void;
  }) {
    const [first] = useState(() => ({ shown: { key: dataKey, color }, dataSource: sparkSource(points, color) }));
    // A tile can re-render and drop its chart within a moment of drawing it, as a quick change of time range does.
    // The fallback check must not touch a chart that is gone: FusionCharts throws when a disposed chart is asked.
    const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(
      () => () => {
        if (fallback.current) clearTimeout(fallback.current);
      },
      [],
    );
    const handleRender = useCallback(
      (chart: FusionChartInstance) => {
        let done = false;
        const ready = () => {
          if (done || chart.disposed) return;
          done = true;
          onReady(chart, first.shown);
        };
        chart.addEventListener?.("renderComplete", () => setTimeout(ready, 0));
        fallback.current = setTimeout(() => {
          fallback.current = null;
          if (chart.disposed) return;
          try {
            if (chart.hasRendered?.()) ready();
          } catch {
            // Disposed without the flag set: there is nothing left to draw.
          }
        }, 600);
      },
      [onReady, first],
    );
    return (
      <FusionRender
        packs={PACKS}
        type="sparkline"
        width={width}
        height={HEIGHT}
        dataFormat="json"
        dataSource={first.dataSource}
        onRender={handleRender}
        fallback={<div className="h-full w-full" />}
      />
    );
  },
  (a, b) => a.width === b.width && a.onReady === b.onReady,
);
