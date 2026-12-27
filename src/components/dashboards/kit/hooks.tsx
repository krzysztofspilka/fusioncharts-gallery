import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import type { Pack } from "@/lib/catalog";
import { isBundledMap } from "@/lib/cdn";
import { useFusion } from "@/lib/fusion";
import { subscribeTick } from "./clock";

const LiveContext = createContext(true);

/**
 * Wraps a dashboard. Its simulations run only while some part of it is on screen,
 * so a reader who scrolls down to the notes is not paying for a hidden wall of charts. `on` can stop them as well.
 */
export function LiveProvider({ on = true, children, className }: { on?: boolean; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "120px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <LiveContext.Provider value={inView && on}>
      <div ref={ref} className={className} data-live={inView ? "on" : "off"}>
        {children}
      </div>
    </LiveContext.Provider>
  );
}

/** True while the surrounding dashboard is on screen. */
export function useLive(): boolean {
  return useContext(LiveContext);
}

/**
 * Runs `callback` every `ms` on the shared dashboard clock.
 * Pauses while `enabled` is false, the dashboard is off screen or the tab is hidden.
 */
export function useTick(callback: () => void, ms: number, enabled = true): void {
  const live = useLive();
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  const on = enabled && live;
  useEffect(() => {
    if (!on) return;
    return subscribeTick(ms, () => latest.current());
  }, [ms, on]);
}

/**
 * State that advances by `step` on the shared clock.
 * Returns the usual state pair, so controls can still replace the state directly.
 */
export function useSimulation<S>(init: () => S, step: (state: S) => S, ms: number, enabled = true): [S, Dispatch<SetStateAction<S>>] {
  const [state, setState] = useState(init);
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });
  useTick(() => setState((s) => stepRef.current(s)), ms, enabled);
  return [state, setState];
}

const noop = () => () => {};

/** One MediaQueryList per query, shared by every component: `matchMedia` parses the query on each call. */
const mediaLists = new Map<string, MediaQueryList>();
function mediaList(query: string): MediaQueryList {
  let list = mediaLists.get(query);
  if (!list) {
    list = window.matchMedia(query);
    mediaLists.set(query, list);
  }
  return list;
}

/** Media query match, false during server render. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === "undefined") return noop();
      const list = mediaList(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => mediaList(query).matches,
    () => false,
  );
}

/** Phone-width layout, below Tailwind's `sm` breakpoint. In rem, as the stylesheet has it, so both follow the reader's font size. */
export function useNarrow(): boolean {
  return useMediaQuery("(width < 40rem)");
}

export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

/** A ref for an element and its content width in whole pixels, kept current by a ResizeObserver. 0 until measured. */
export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/**
 * True once every FusionCharts pack in `packs` is registered. Packs are loaded once and shared by every dashboard. A
 * pack that fails to load throws, so the dashboard's error boundary says so rather than showing skeletons forever.
 */
export function useChartsReady(packs: Pack[], map: string | null = null): boolean {
  const { Chart, failed } = useFusion(packs, map);
  if (failed) throw failed;
  return Chart !== null;
}

/**
 * As `useChartsReady`, for a panel that may draw a map from the FusionCharts CDN. That is another host, which a
 * network can block or lose, so such a map that can't load is not the dashboard's failure: `failed` tells the panel to
 * say so, with `retry` to load the map again, and the rest of the dashboard carries on. Anything else that fails
 * still throws: a chunk of the site's own that is missing means a stale page, which a reload mends.
 */
export function useMapReady(packs: Pack[], map: string | null): { ready: boolean; failed: boolean; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const { Chart, failed } = useFusion(packs, map, attempt);
  if (failed && (!map || isBundledMap(map))) throw failed;
  return { ready: Chart !== null, failed: Chart === null && Boolean(failed), retry: () => setAttempt((n) => n + 1) };
}
