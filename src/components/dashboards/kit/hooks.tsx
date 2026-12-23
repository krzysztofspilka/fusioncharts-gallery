import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import type { Pack } from "@/lib/catalog";
import { loadFusion, useLoadedFusion } from "@/lib/fusion";
import { subscribeTick } from "./clock";

const LiveContext = createContext(true);

/**
 * Wraps a dashboard. Its simulations run only while some part of it is on screen,
 * so a reader who scrolls down to the notes is not paying for a hidden wall of charts.
 */
export function LiveProvider({ children, className }: { children: ReactNode; className?: string }) {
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
    <LiveContext.Provider value={inView}>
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

/** Phone-width layout, below Tailwind's `sm` breakpoint. */
export function useNarrow(): boolean {
  return useMediaQuery("(max-width: 639px)");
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

/** True once every FusionCharts pack in `packs` is registered. Packs are loaded once and shared by every dashboard. */
export function useChartsReady(packs: Pack[], map: string | null = null): boolean {
  const key = `${packs.join(",")}|${map ?? ""}`;
  const loaded = useLoadedFusion(packs, map);
  const [readyKey, setReadyKey] = useState<string | null>(loaded ? key : null);
  useEffect(() => {
    let active = true;
    const [list, alias] = key.split("|");
    loadFusion(list.split(",").filter(Boolean) as Pack[], alias || null).then(() => {
      if (active) setReadyKey(key);
    });
    return () => {
      active = false;
    };
  }, [key]);
  return readyKey === key;
}
