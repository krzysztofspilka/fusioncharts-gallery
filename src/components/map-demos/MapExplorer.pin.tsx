import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { ChevronRightIcon } from "@/components/Icon";
import type { ChartMode } from "@/lib/skins";
import { TONES } from "./MapExplorer.map";

/**
 * The first-visit pin on the world map: "Click here for details" over the United States. It shows until the reader
 * opens any map, and then never again, on this page or the next visit.
 */
const KEY = "fc-map-explorer-pin";
const listeners = new Set<() => void>();
let retired = false;

function seen(): boolean {
  try {
    return localStorage.getItem(KEY) === "done";
  } catch {
    return false;
  }
}

/** Remembers that the reader has drilled once, so the pin stays away. */
export function retirePin() {
  try {
    localStorage.setItem(KEY, "done");
  } catch {
    // Kept for this page only, below.
  }
  retired = true;
  listeners.forEach((l) => l());
}

function usePinRetired(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => retired || seen(),
    () => true,
  );
}

/** The width of the note under the pin, in pixels. */
const NOTE = 164;

/** Where the United States sits on the world map, as a share of the drawn continents' width and height. */
const US = { x: 0.165, y: 0.36 };

/** The pin's place in `stage`, from the continents FusionCharts drew there, or null before they are drawn. */
function place(stage: HTMLElement, mode: ChartMode): { left: number; top: number; room: number } | null {
  const layer = stage.querySelector('[role="img"] > div:not([aria-hidden])');
  const fill = TONES[mode].open.toLowerCase();
  const boxes = [...(layer?.querySelectorAll("svg path") ?? [])].filter((p) => p.getAttribute("fill")?.toLowerCase() === fill).map((p) => p.getBoundingClientRect());
  if (boxes.length === 0) return null;
  const frame = stage.getBoundingClientRect();
  const [l, t, r, b] = [Math.min(...boxes.map((x) => x.left)), Math.min(...boxes.map((x) => x.top)), Math.max(...boxes.map((x) => x.right)), Math.max(...boxes.map((x) => x.bottom))];
  return { left: l - frame.left + US.x * (r - l), top: t - frame.top + US.y * (b - t), room: frame.width };
}

export function WorldPin({ stage, mode, active, onOpen }: { stage: RefObject<HTMLElement | null>; mode: ChartMode; active: boolean; onOpen: () => void }) {
  const done = usePinRetired();
  const [at, setAt] = useState<{ left: number; top: number; room: number } | null>(null);
  const show = active && !done;

  useEffect(() => {
    const el = stage.current;
    if (!show || !el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // FusionCharts redraws the map a moment after its frame changes size, so the pin follows a little later.
    const measure = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => setAt(place(el, mode)), delay);
    };
    measure(0);
    const observer = new ResizeObserver(() => measure(250));
    observer.observe(el);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [show, stage, mode]);

  if (!show || !at) return null;
  // The dot sits on the United States and the note hangs below it, over the Gulf, clear of the continent's label. On a
  // narrow map the note slides along to stay inside the frame, while its pointer stays under the dot.
  const shift = Math.max(NOTE / 2 + 8 - at.left, Math.min(0, at.room - 8 - NOTE / 2 - at.left));
  return (
    <button
      type="button"
      onClick={onOpen}
      style={{ left: at.left, top: at.top }}
      className="group absolute z-10 flex -translate-x-1/2 -translate-y-[7px] flex-col items-center outline-none"
    >
      <span className="relative grid h-3.5 w-3.5 place-items-center" aria-hidden="true">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand/50 motion-reduce:animate-none" />
        <span className="h-3.5 w-3.5 rounded-full border-2 border-surface bg-brand" />
      </span>
      <span className="mt-1 h-2 w-3 bg-ink [clip-path:polygon(50%_0,100%_100%,0_100%)] transition group-hover:bg-brand" aria-hidden="true" />
      <span
        style={{ width: NOTE, transform: `translateX(${shift}px)` }}
        className="-mt-px flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-ink py-1.5 text-xs font-semibold text-surface shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] ring-brand ring-offset-2 ring-offset-surface transition group-hover:bg-brand group-hover:text-white group-focus-visible:ring-2"
      >
        Click here for details
        <ChevronRightIcon size={13} aria-hidden="true" />
        <span className="sr-only">, opens North America</span>
      </span>
    </button>
  );
}
