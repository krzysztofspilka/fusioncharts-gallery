/**
 * Room beside a host chart for a vertical toolbar strip (ui.toolbar.position "left" or
 * "right"), made the way the chat docks (src/ai/dock.ts): the FusionCharts chart is narrowed
 * through its instance API (`resizeTo`) and, for the left side, moved over by a margin on
 * FusionCharts's own element. The chart's box keeps its size, so nothing around it moves,
 * and the strip stands beside the plot, never over it.
 *
 * With the chat docked in the same box, both are counted: the chart gets what is left after
 * the chat and the strip, and the strip stands next to the chat on the same side. The chat
 * keeps its own record of the chart's size; this keeps its own, taken only while the chat
 * does not narrow the chart, and puts it back when the strip goes (or, if the chat is still
 * docked, once the chat has closed). If narrowing would change the box after all (a
 * shrink-to-fit container), or leave the chart narrower than the chat allows, everything is
 * given back and the caller puts the strip above the chart instead.
 */
import { DOCK_GAP, MIN_CHART_WIDTH } from '../ai/dock';

/** Between the strip and the chart. */
export const STRIP_GAP = 8;
/**
 * A vertical strip's width: one icon control (30 px, 26 compact; on a touch screen it grows
 * taller, not wider), the strip's padding (4 + 4) and its frame (1 + 1). The mark alone keeps
 * this width too. The toolbar reports the width it really drew, and room is made for that.
 */
export const STRIP_WIDTH = { comfortable: 40, compact: 36 } as const;

/** What a strip will take, as drawn by the Lens stylesheet. */
export function stripEstimate(_doc: Document, compact: boolean): number {
  return compact ? STRIP_WIDTH.compact : STRIP_WIDTH.comfortable;
}

export interface StripRoomSubject {
  /** The chart's box (the container the host gave FusionCharts). */
  box(): HTMLElement | null;
  /** The FusionCharts chart drawn in it. */
  chart(): object | null;
  /** The chat docked in the same box, or null when it is closed or elsewhere. */
  chat(): { side: 'left' | 'right'; width: number } | null;
}

export interface StripRoom {
  /** Make room for a strip of `width` on `side`. False when it cannot be done without moving the box. */
  reserve(side: 'left' | 'right', width: number): boolean;
  /** The strip measured a different width: make room for that. */
  fit(width: number): void;
  /** The strip goes: the chart gets its width back (or the chat's room only, while the chat is docked). */
  release(): void;
  /** Make the room again: the chat opened or closed, the box or the chart changed size. */
  refresh(): void;
  /** From the box's edge to the strip: the chat's room when it is docked on the strip's side. */
  offset(): number;
  destroy(): void;
}

interface Chart {
  width?: unknown;
  height?: unknown;
  ref?: unknown;
  disposed?: unknown;
  resizeTo?: (width: number | string, height: number | string) => unknown;
}

const sizeOf = (value: unknown, fallback: number): number | string =>
  typeof value === 'number' || (typeof value === 'string' && value.trim() !== '') ? (value as number | string) : fallback;

export function createStripRoom(subject: StripRoomSubject, options: { document: Document; onLost: () => void }): StripRoom {
  const view = options.document.defaultView;
  let reservation: { side: 'left' | 'right'; width: number } | null = null;
  /** The chart's own size, as the host configured it ("100%" stays "100%"). */
  let original: { chart: Chart; width: number | string; height: number | string } | null = null;
  /** The strip went while the chat was docked: give the size back once the chat has closed. */
  let pending = false;
  let shifted: HTMLElement | null = null;
  let observer: ResizeObserver | null = null;
  let frame: number | null = null;
  let destroyed = false;

  const elementOf = (chart: Chart, box: HTMLElement): HTMLElement | null => {
    const ref = chart.ref;
    if (ref && typeof ref === 'object' && (ref as Node).nodeType === 1 && box.contains(ref as Node)) return ref as HTMLElement;
    const first = box.firstElementChild;
    return first instanceof HTMLElement && !first.hasAttribute('data-fusionlens-ui') ? first : null;
  };
  const chartOf = (): Chart | null => {
    const chart = subject.chart() as Chart | null;
    return chart && !chart.disposed && typeof chart.resizeTo === 'function' ? chart : null;
  };

  function setMargin(element: HTMLElement | null, margin: number): void {
    if (shifted && shifted !== element) shifted.style.removeProperty('margin-left');
    shifted = element;
    if (!element) return;
    if (margin > 0) element.style.setProperty('margin-left', `${margin}px`);
    else element.style.removeProperty('margin-left');
  }

  /** The chart back as the host configured it. */
  function restore(): void {
    const was = original;
    original = null;
    pending = false;
    if (was) {
      try {
        if (!was.chart.disposed && typeof was.chart.resizeTo === 'function') was.chart.resizeTo(was.width, was.height);
      } catch {
        /* a disposed chart: nothing to give back */
      }
    }
    setMargin(null, 0);
  }

  /** Narrow the chart for the strip and the docked chat together. False when the box would move. */
  function apply(): boolean {
    const box = subject.box();
    const chart = chartOf();
    if (!box || !box.isConnected || !chart) return false;
    const element = elementOf(chart, box);
    const rect = box.getBoundingClientRect();
    if (rect.width === 0) return false;
    const chat = subject.chat();
    const chatRoom = chat ? chat.width + DOCK_GAP : 0;
    const stripRoom = reservation ? reservation.width + STRIP_GAP : 0;
    const current = element?.getBoundingClientRect() ?? rect;
    // The configured size is read only while nothing else narrows the chart.
    if (!original && !chat) original = { chart, width: sizeOf(chart.width, current.width), height: sizeOf(chart.height, current.height || rect.height) };
    const target = Math.floor(rect.width - chatRoom - stripRoom);
    if (reservation && target < MIN_CHART_WIDTH) return false;
    const height = Math.round(current.height || rect.height);
    try {
      if (Math.abs(current.width - target) > 1) chart.resizeTo?.(target, height);
    } catch {
      return false;
    }
    setMargin(element, (chat?.side === 'left' ? chatRoom : 0) + (reservation?.side === 'left' ? stripRoom : 0));
    const after = box.getBoundingClientRect();
    if (Math.abs(after.width - rect.width) > 1 || Math.abs(after.height - rect.height) > 1) {
      // The box followed the chart (a shrink-to-fit container): give everything back.
      if (!chat) restore();
      return false;
    }
    return true;
  }

  function watch(): void {
    if (observer || !view || typeof view.ResizeObserver !== 'function') return;
    observer = new view.ResizeObserver(() => schedule());
    const box = subject.box();
    const chart = chartOf();
    if (box) observer.observe(box);
    const element = chart && box ? elementOf(chart, box) : null;
    if (element) observer.observe(element);
  }
  function unwatch(): void {
    observer?.disconnect();
    observer = null;
    if (frame !== null && view) {
      if (typeof view.cancelAnimationFrame === 'function') view.cancelAnimationFrame(frame);
      else clearTimeout(frame);
    }
    frame = null;
  }
  function schedule(): void {
    if (frame !== null || !view) return;
    const run = (): void => {
      frame = null;
      refresh();
    };
    frame = typeof view.requestAnimationFrame === 'function' ? view.requestAnimationFrame(run) : (setTimeout(run, 16) as unknown as number);
  }

  function lose(): void {
    reservation = null;
    unwatch();
    if (subject.chat()) {
      // The chat keeps its own room; the rest comes back when it closes.
      apply();
      pending = original !== null;
    } else restore();
    options.onLost();
  }

  function refresh(): void {
    if (destroyed) return;
    if (reservation) {
      if (!apply()) lose();
      return;
    }
    if (pending && !subject.chat()) restore();
  }

  return {
    reserve(side, width) {
      if (destroyed) return false;
      reservation = { side, width };
      if (!apply()) {
        reservation = null;
        if (!subject.chat()) restore();
        return false;
      }
      watch();
      return true;
    },
    fit(width) {
      if (!reservation || Math.abs(reservation.width - width) < 1) return;
      reservation = { ...reservation, width };
      if (!apply()) lose();
    },
    release() {
      if (!reservation) return;
      reservation = null;
      unwatch();
      if (subject.chat()) {
        // The chat still needs its room: keep it, and give the rest back once the chat closes.
        apply();
        pending = original !== null;
      } else restore();
    },
    refresh,
    offset() {
      const chat = subject.chat();
      return reservation && chat && chat.side === reservation.side ? chat.width + DOCK_GAP : 0;
    },
    destroy() {
      if (destroyed) return;
      this.release();
      if (pending && !subject.chat()) restore();
      destroyed = true;
      unwatch();
    },
  };
}
