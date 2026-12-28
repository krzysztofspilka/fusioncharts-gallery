import { useEffect, useState } from "react";
import type { FusionChartInstance } from "@/lib/fusion";

/* Helpers every map example shares. Charts here stay mounted and are fed new frames through `setJSONData`. */

/** Map units to pixels: `x_px = x * s + tx`. */
export interface MapScale {
  s: number;
  tx: number;
  ty: number;
}

/** A FusionMaps instance with the undocumented scaling the maps read to place annotations by latitude and longitude. */
export type MapInstance = FusionChartInstance & {
  apiInstance?: { config?: { scalingParams?: { sFactor: number; translateX: number; translateY: number } } };
};

/** True while a chart can still take new data. */
export const alive = <T extends FusionChartInstance>(chart: T | null | undefined): chart is T =>
  !!chart && typeof chart.setJSONData === "function" && !chart.disposed;

/** The map's current scale. It is undocumented, so every value is checked. */
export function scaleOf(chart: MapInstance): MapScale | null {
  const sp = chart.apiInstance?.config?.scalingParams;
  return sp && Number.isFinite(sp.sFactor) && sp.sFactor > 0 && Number.isFinite(sp.translateX) && Number.isFinite(sp.translateY)
    ? { s: sp.sFactor, tx: sp.translateX, ty: sp.translateY }
    : null;
}

/** True when two scales place shapes on the same pixels. */
export const sameScale = (a: MapScale | null, b: MapScale | null) =>
  !!a && !!b && Math.abs(a.s - b.s) < 1e-6 && Math.abs(a.tx - b.tx) < 0.01 && Math.abs(a.ty - b.ty) < 0.01;

/** A short key that changes whenever the map is redrawn at another size or offset. */
export const scaleKey = (s: MapScale | null) => (s ? `${s.s.toFixed(4)}:${s.tx.toFixed(1)}:${s.ty.toFixed(1)}` : "none");

/**
 * The shortest time between two full map redraws, in ms. A redraw clears and repaints every shape, so a
 * fast time-lapse skips frames instead of repainting the whole map many times a second.
 */
export const MAP_REDRAW_GAP = 800;

export interface PusherOptions {
  /** Shortest time between two redraws, in ms. Use `MAP_REDRAW_GAP` for maps. */
  minGap?: number;
  /** How long a `hold(true)` lasts if the matching `hold(false)` never comes, in ms. */
  holdFor?: number;
  /** Extra hold: while this returns true, frames that are not urgent wait. */
  holding?: () => boolean;
  /** Keeps a picture of the last frame over the chart until the next one is drawn, and fades it out. */
  steady?: boolean;
}

export interface Pusher {
  /** Hands over a freshly drawn chart, or null when it is gone. */
  attach: (chart: FusionChartInstance | null) => void;
  /**
   * Queues a frame. A frame whose key is already on screen is skipped, and only the newest waiting frame is kept.
   * Urgent frames (the reader's own clicks) skip the hold and the minimum gap.
   */
  push: (key: string, build: () => object, urgent?: boolean) => void;
  /** Holds frames while the pointer rests on the chart's items: a redraw closes the open tooltip. */
  hold: (on: boolean) => void;
  /** Milliseconds the last redraw took. */
  last: () => number;
}

/** How long the picture of the last frame takes to fade once the next one is drawn, in ms. */
const FADE = 220;

/**
 * Lays a picture of the chart as it is now over the chart, and gives back what takes it away. A map that redraws clears
 * its land first and fills it a frame later, so without the picture the whole map would blink.
 */
function cover(chart: FusionChartInstance): () => void {
  const drawing = chart.ref?.querySelector("svg");
  if (!drawing) return () => undefined;
  const picture = drawing.cloneNode(true) as SVGSVGElement;
  picture.removeAttribute("id");
  picture.setAttribute("aria-hidden", "true");
  Object.assign(picture.style, { position: "absolute", left: "0", top: "0", pointerEvents: "none", transition: `opacity ${FADE}ms linear` });
  drawing.after(picture);
  return () => {
    // Two frames on, the new land is on the screen.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        picture.style.opacity = "0";
        setTimeout(() => picture.remove(), FADE);
      }),
    );
  };
}

/** Pushes frames into a chart one at a time: a new frame waits until the chart has drawn the last one. */
function createPusher({ minGap = 0, holdFor = 4000, holding, steady = false }: PusherOptions = {}): Pusher {
  let chart: FusionChartInstance | null = null;
  let busy = 0;
  let lastStart = -Infinity;
  let drawn = "";
  let pending: { key: string; build: () => object; urgent: boolean } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let held = 0;
  let took = 0;
  let uncover: () => void = () => undefined;

  function later(ms: number) {
    timer = setTimeout(flush, ms);
  }

  function flush() {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!pending || !alive(chart)) return;
    const now = performance.now();
    if (!pending.urgent && ((held && now - held < holdFor) || holding?.())) return later(200);
    if (busy && now - busy < 1500) return later(100);
    const wait = pending.urgent ? 0 : minGap - (now - lastStart);
    if (wait > 0) return later(wait);
    const next = pending;
    pending = null;
    if (next.key === drawn) return;
    drawn = next.key;
    busy = lastStart = performance.now();
    if (steady) uncover = cover(chart);
    chart.setJSONData(next.build());
  }

  return {
    attach(next) {
      chart = next;
      busy = 0;
      drawn = "";
      if (!next) {
        if (timer) clearTimeout(timer);
        timer = null;
        return;
      }
      next.addEventListener?.("renderComplete", () => {
        if (chart !== next) return;
        if (busy) took = performance.now() - busy;
        busy = 0;
        uncover();
        uncover = () => undefined;
        if (pending) setTimeout(flush, 0);
      });
      flush();
    },
    push(key, build, urgent = false) {
      if (key === drawn && !pending) return;
      pending = { key, build, urgent: urgent || !!pending?.urgent };
      flush();
    },
    hold(on) {
      held = on ? performance.now() : 0;
      if (!on && pending) setTimeout(flush, 0);
    },
    last: () => took,
  };
}

/** A pusher for the life of the component. Options are read once. */
export function usePusher(options?: PusherOptions): Pusher {
  const [pusher] = useState(() => createPusher(options));
  useEffect(() => () => pusher.attach(null), [pusher]);
  return pusher;
}
