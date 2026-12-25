import type { FusionChartInstance } from "@/lib/fusion";

/**
 * A time series listens for the wheel on its plot, to zoom, and cancels the page's scroll under the pointer. This stops
 * the wheel on its way down, in the capture phase, so the page always scrolls. The chart keeps its own zoom controls:
 * the navigator under the plot and the range buttons.
 */
function toPage(e: WheelEvent) {
  e.stopPropagation();
}

/** Lets the page scroll over a chart's box. Safe on every render: the browser adds the same listener only once. */
export function keepWheelForPage(el: HTMLElement | null) {
  el?.addEventListener("wheel", toPage, { capture: true, passive: true });
}

/** A FusionCharts scroll bar: where it stands, from 0 to 1, and the share of the whole its window shows. */
interface ScrollBar {
  config: { isHorizontal?: boolean; width: number; height: number; scrollRatio?: number; scrollPosition?: number };
  getChildren: (name: string) => { scrollTo?: (position: number) => void }[] | undefined;
}
type Scrolling = FusionChartInstance & { apiInstance?: { getChildren?: () => Record<string, ScrollBar[] | undefined> } };

/** The scroll charts have one bar. A Gantt has one for its dates and one for its rows. */
const BARS = ["scrollBar", "hScrollBar", "vScrollBar"];

/** How long the wheel rests, in milliseconds, before its next turn counts as a new scroll. */
const REST = 250;

/** The scroll under way: when the wheel last turned, whether that turn began it, and the chart it moves, if any. */
const scroll: { at: number; fresh: boolean; chart: HTMLElement | null } = { at: -Infinity, fresh: true, chart: null };

function followScroll(e: WheelEvent) {
  scroll.fresh = e.timeStamp - scroll.at > REST;
  scroll.at = e.timeStamp;
  if (scroll.fresh) scroll.chart = null;
}

/** How many pixels of the chart a bar's window leaves out of sight. */
function hidden({ config }: ScrollBar): number {
  const seen = config.isHorizontal ? config.width : config.height;
  return seen / (config.scrollRatio || 1) - seen;
}

const wired = new WeakSet<HTMLElement>();

/**
 * Lets the wheel and the touchpad move a chart that has scroll bars, which FusionCharts leaves to dragging the bars. It
 * works as any scrolling box in a page does. A scroll that starts over the chart moves the chart until the wheel rests,
 * and one that starts elsewhere keeps moving the page as the chart passes under the pointer. At the last row, the next
 * scroll is the page's again. A sideways one stays with the chart, or the browser would take it for "back".
 */
export function wheelScrollsChart(el: HTMLElement | null, chartOf: () => FusionChartInstance | null) {
  if (!el || wired.has(el)) return;
  wired.add(el);
  window.addEventListener("wheel", followScroll, { capture: true, passive: true });
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return;
    const children = (chartOf() as Scrolling | null)?.apiInstance?.getChildren?.() ?? {};
    const bars = BARS.flatMap((name) => children[name] ?? []).filter((bar) => hidden(bar) > 1);
    const unit = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? el.clientHeight : 1;
    const moves = bars.map((bar) => {
      const at = bar.config.scrollPosition ?? 0;
      const to = at + (unit * (bar.config.isHorizontal ? e.deltaX : e.deltaY)) / hidden(bar);
      return { bar, at, to: Math.min(1, Math.max(0, to)) };
    });
    if (scroll.fresh) {
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const takes = moves.some(({ bar, at, to }) => Boolean(bar.config.isHorizontal) === sideways && (sideways || to !== at));
      scroll.chart = takes ? el : null;
    }
    if (scroll.chart !== el) return;
    e.preventDefault();
    for (const { bar, at, to } of moves) if (to !== at) bar.getChildren("scrollAnchor")?.[0]?.scrollTo?.(to);
  };
  el.addEventListener("wheel", onWheel, { capture: true, passive: false });
}
