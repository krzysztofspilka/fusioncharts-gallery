/**
 * Where the chat goes, and making room for it without moving the host's layout.
 *
 *   target  ui.chat.target names a host element: the chat fills it. Nothing else changes.
 *   dock    the chat takes one side of the subject's own box (the chart container, or a
 *           Lens view). The chart is narrowed through the FusionCharts instance API
 *           (`resizeTo`) and, on the left, moved over by a margin on FusionCharts's own
 *           element; the box itself keeps its size, so nothing around it moves. On close the
 *           chart gets its own width and height back, exactly as configured ("100%" stays
 *           "100%"). If narrowing the chart would change the box after all (a shrink-to-fit
 *           container), the chart is restored at once and the sheet is used instead.
 *   sheet   on a subject narrower than NARROW_SUBJECT, too short, or one that cannot be
 *           narrowed (an HTML table): the chat opens at the window's edge like the drawer, a
 *           bottom sheet on a phone. Below the subject was the other choice; it would either
 *           push the host's content down or cover it, and Lens never moves the host's layout.
 *           The sheet keeps the page usable and is where the viewer already finds Lens.
 *
 * The docked panel lives in a zero-size host at the end of the body and is placed over the
 * freed side from the box's measured position, through a stylesheet of its own (no style
 * attributes). It follows the box when the page scrolls or resizes.
 */
import type { ChatPanel, ChatPresentation } from '../ui/chat';
import { watchTheme } from '../ui/theme';
import type { ResolvedChatUi } from '../types';

/** Below this width a subject keeps all of its width: the chat opens as a sheet. */
export const NARROW_SUBJECT = 560;
/** The narrowest a chart is drawn beside the chat. */
export const MIN_CHART_WIDTH = 240;
/** A box shorter than this cannot hold the conversation and its question field. */
export const MIN_DOCK_HEIGHT = 280;
/** Between the chart and the chat. */
export const DOCK_GAP = 12;

export const DEFAULT_CHAT_UI: ResolvedChatUi = { position: 'right', width: 360, open: false };

export interface DockSubject {
  /** The box the chat docks inside. null when the view has none (a selection opened by the host). */
  box(): HTMLElement | null;
  /** The FusionCharts chart drawn in that box, to narrow. null when there is none (a table). */
  chart(): object | null;
  /** A Lens-owned view makes room in its own wrapper (null takes it back). */
  makeRoom?(side: 'left' | 'right', width: number | null): void;
}

export interface ChatDockOptions {
  document: Document;
  panel: ChatPanel;
  config?: ResolvedChatUi;
  subject: DockSubject;
  /** Where focus goes on close when the element that opened the chat is gone. */
  fallbackFocus?: () => HTMLElement | null;
  onOpenChange?: (open: boolean) => void;
}

export interface ChatDock {
  readonly isOpen: boolean;
  /** Open it. `trigger` gets focus back on close. */
  open(trigger: HTMLElement | null, focus: boolean): void;
  close(): void;
  /** Measure again: the chart was redrawn, the view changed size. */
  refresh(): void;
  presentation(): ChatPresentation | null;
  /**
   * Where it would open now, without opening it: in its target, docked beside the subject,
   * or as a sheet over the page. Nothing is measured into place and the chart is not touched.
   */
  wouldOpenAs(): ChatPresentation;
  destroy(): void;
}

interface Chart {
  width?: unknown;
  height?: unknown;
  ref?: unknown;
  disposed?: unknown;
  resizeTo?: (width: number | string, height: number | string) => unknown;
}

interface Narrowed {
  chart: Chart;
  width: number | string;
  height: number | string;
  /** FusionCharts's own element, moved over when the chat is on the left. */
  shifted: HTMLElement | null;
}

const sizeOf = (value: unknown, fallback: number): number | string =>
  typeof value === 'number' || (typeof value === 'string' && value.trim() !== '') ? (value as number | string) : fallback;

export function createChatDock(options: ChatDockOptions): ChatDock {
  const { document: doc, panel, subject } = options;
  const config = options.config ?? DEFAULT_CHAT_UI;
  const view = doc.defaultView;
  let opened = false;
  let destroyed = false;
  let kind: ChatPresentation | null = null;
  let narrowed: Narrowed | null = null;
  let roomMade = false;
  let returnTo: HTMLElement | null = null;
  let frame: number | null = null;
  let observer: ResizeObserver | null = null;
  let stopTheme: (() => void) | null = null;
  /** The box's size when the chat docked: the chart is narrowed again only when it changes. */
  let dockedSize: { width: number; height: number } | null = null;

  function resolveTarget(): Element | null {
    const target = config.target;
    if (!target) return null;
    if (typeof target !== 'string') return target.isConnected ? target : null;
    try {
      return doc.querySelector(target);
    } catch {
      return null;
    }
  }

  const chartElementOf = (chart: Chart, box: HTMLElement): HTMLElement | null => {
    const ref = chart.ref;
    if (ref && typeof ref === 'object' && (ref as Node).nodeType === 1 && box.contains(ref as Node)) return ref as HTMLElement;
    const first = box.firstElementChild;
    return first instanceof HTMLElement && !first.hasAttribute('data-fusionlens-ui') ? first : null;
  };

  function restoreChart(): void {
    const was = narrowed;
    narrowed = null;
    if (was) {
      try {
        if (!was.chart.disposed && typeof was.chart.resizeTo === 'function') was.chart.resizeTo(was.width, was.height);
      } catch {
        /* a disposed chart: nothing to give back */
      }
      was.shifted?.style.removeProperty('margin-left');
    }
    if (roomMade) {
      roomMade = false;
      subject.makeRoom?.(config.position, null);
    }
  }

  /** Narrow the chart so the chat fits beside it. False when that cannot be done without moving the box. */
  function makeRoom(box: HTMLElement, rect: DOMRect): boolean {
    const width = config.width;
    let target = Math.floor(rect.width - width - DOCK_GAP);
    if (subject.makeRoom) {
      subject.makeRoom(config.position, width + DOCK_GAP);
      roomMade = true;
    }
    const chart = subject.chart() as Chart | null;
    if (chart && !chart.disposed && typeof chart.resizeTo === 'function') {
      const element = chartElementOf(chart, box);
      // Inside a Lens view the chart's own slot has narrowed with the room made: fit that.
      const slot = element?.parentElement !== box ? element?.parentElement?.getBoundingClientRect().width : undefined;
      if (slot !== undefined && slot > 0) target = Math.min(target, Math.floor(slot));
      const height = element?.getBoundingClientRect().height || rect.height;
      const current = element?.getBoundingClientRect().width ?? rect.width;
      const original: Narrowed = {
        chart,
        width: narrowed?.width ?? sizeOf(chart.width, current),
        height: narrowed?.height ?? sizeOf(chart.height, height),
        shifted: null,
      };
      try {
        if (current > target || narrowed) chart.resizeTo(target, Math.round(height));
      } catch {
        return false;
      }
      if (config.position === 'left' && element && !subject.makeRoom) {
        element.style.setProperty('margin-left', `${width + DOCK_GAP}px`);
        original.shifted = element;
      }
      narrowed = original;
    }
    const after = box.getBoundingClientRect();
    if (Math.abs(after.width - rect.width) > 1 || Math.abs(after.height - rect.height) > 1) {
      // The box followed the chart (a shrink-to-fit container): give everything back.
      restoreChart();
      return false;
    }
    return true;
  }

  function place(box: HTMLElement): void {
    const rect = box.getBoundingClientRect();
    const origin = panel.element.getBoundingClientRect();
    const left = config.position === 'right' ? rect.right - config.width : rect.left;
    panel.setGeometry({ top: rect.top - origin.top, left: left - origin.left, width: config.width, height: rect.height });
  }

  function fitsBeside(rect: DOMRect): boolean {
    return rect.width >= NARROW_SUBJECT && rect.width - config.width - DOCK_GAP >= MIN_CHART_WIDTH && rect.height >= MIN_DOCK_HEIGHT;
  }

  function present(next: ChatPresentation, container: Element): void {
    kind = next;
    panel.setPresentation(next);
    panel.setWidth(config.width);
    if (panel.element.parentNode !== container) container.append(panel.element);
  }

  function arrange(): void {
    const target = resolveTarget();
    if (target) {
      present('target', target);
      return;
    }
    const box = subject.box();
    const body = doc.body ?? doc.documentElement;
    if (box && box.isConnected) {
      const rect = box.getBoundingClientRect();
      if (fitsBeside(rect) && makeRoom(box, rect)) {
        present('dock', body);
        dockedSize = { width: rect.width, height: rect.height };
        place(box);
        watch(box);
        return;
      }
    }
    present('sheet', body);
  }

  function measure(): void {
    frame = null;
    if (!opened || destroyed || kind !== 'dock') return;
    const box = subject.box();
    if (!box || !box.isConnected) {
      close();
      return;
    }
    const rect = box.getBoundingClientRect();
    if (dockedSize && (Math.abs(rect.width - dockedSize.width) > 1 || Math.abs(rect.height - dockedSize.height) > 1)) {
      // The box changed size (the window, the host's layout): make room again, or move to the sheet.
      restoreChart();
      const fresh = box.getBoundingClientRect();
      if (fitsBeside(fresh) && makeRoom(box, fresh)) {
        dockedSize = { width: fresh.width, height: fresh.height };
      } else {
        unwatch();
        present('sheet', doc.body ?? doc.documentElement);
        return;
      }
    }
    place(box);
  }

  const schedule = (): void => {
    if (frame !== null || !view) return;
    frame = view.requestAnimationFrame ? view.requestAnimationFrame(measure) : (setTimeout(measure, 16) as unknown as number);
  };

  function watch(box: HTMLElement): void {
    unwatch();
    doc.addEventListener('scroll', schedule, { capture: true, passive: true });
    view?.addEventListener('resize', schedule);
    if (view && typeof view.ResizeObserver === 'function') {
      observer = new view.ResizeObserver(schedule);
      observer.observe(box);
    }
  }

  function unwatch(): void {
    doc.removeEventListener('scroll', schedule, { capture: true });
    view?.removeEventListener('resize', schedule);
    observer?.disconnect();
    observer = null;
    if (frame !== null && view) {
      if (view.cancelAnimationFrame) view.cancelAnimationFrame(frame);
      else clearTimeout(frame);
    }
    frame = null;
  }

  function close(): void {
    if (!opened) return;
    const hadFocus = panel.hasFocus();
    opened = false;
    unwatch();
    stopTheme?.();
    stopTheme = null;
    panel.hide();
    restoreChart();
    kind = null;
    dockedSize = null;
    const back = returnTo && returnTo.isConnected ? returnTo : options.fallbackFocus?.() ?? null;
    returnTo = null;
    if (hadFocus && back) back.focus({ preventScroll: true });
    options.onOpenChange?.(false);
  }

  return {
    get isOpen() {
      return opened;
    },
    open(trigger, focus) {
      if (destroyed) return;
      if (trigger) returnTo = trigger;
      if (opened) {
        if (focus) panel.show(true);
        return;
      }
      opened = true;
      // Placed first, then shown: the docked panel is measured against its own host's position.
      arrange();
      stopTheme = watchTheme(doc, () => subject.box() ?? returnTo ?? doc.body ?? doc.documentElement, (theme) => panel.setTheme(theme));
      panel.show(focus);
      options.onOpenChange?.(true);
    },
    close,
    refresh() {
      if (opened && kind === 'dock') schedule();
    },
    presentation: () => (opened ? kind : null),
    wouldOpenAs() {
      if (opened && kind) return kind;
      if (resolveTarget()) return 'target';
      const box = subject.box();
      return box && box.isConnected && fitsBeside(box.getBoundingClientRect()) ? 'dock' : 'sheet';
    },
    destroy() {
      if (destroyed) return;
      close();
      destroyed = true;
      panel.destroy();
    },
  };
}
