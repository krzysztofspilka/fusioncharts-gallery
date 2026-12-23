import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useReducedMotion, useTick } from "@/components/dashboards/kit";
import type { Desk } from "@/components/dashboards/TradingDesk.engine";

export const DeskContext = createContext<Desk | null>(null);

/** Whether the panel's slot is on screen. Panels off screen skip their ticks, so only what is seen re-renders. */
const SlotVisible = createContext(true);

export function useDesk(): Desk {
  const desk = useContext(DeskContext);
  if (!desk) throw new Error("useDesk needs a DeskContext provider");
  return desk;
}

/**
 * Reads from the desk model on the shared clock, every `ms`, and re-renders only this component,
 * and only when `key` changes. `deps` are inputs from props: when they change the value is read straight away.
 * `phase` delays the first read, so panels on the same period do not all re-render in one long task.
 */
export function useDeskRead<T>(read: (desk: Desk) => T, ms: number, key: (desk: Desk) => string | number = (d) => d.version, deps = "", phase = 0): T {
  const desk = useDesk();
  const [state, setState] = useState(() => ({ k: `${key(desk)}|${deps}`, deps, v: read(desk) }));
  const latest = useRef({ read, key, deps });
  useEffect(() => {
    latest.current = { read, key, deps };
  });
  usePhasedTick(
    () => {
      const { read: r, key: kf, deps: d } = latest.current;
      const k = `${kf(desk)}|${d}`;
      setState((s) => (s.k === k ? s : { k, deps: d, v: r(desk) }));
    },
    ms,
    phase,
  );
  return state.deps === deps ? state.v : read(desk);
}

/**
 * `useTick` that starts `phase` ms late, to spread chart updates across the second. It stops while its slot is off
 * screen and runs once as soon as the slot scrolls back in.
 */
export function usePhasedTick(callback: () => void, ms: number, phase: number): void {
  const visible = useContext(SlotVisible);
  const [started, setStarted] = useState(phase === 0);
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => {
    if (started) return;
    const id = setTimeout(() => setStarted(true), phase);
    return () => clearTimeout(id);
  }, [started, phase]);
  useEffect(() => {
    if (visible && started) latest.current();
  }, [visible, started]);
  useTick(callback, ms, started && visible);
}

/*
 * Flashes. A changed number gets a tint, and one shared timer clears every tint a moment later.
 * Nothing animates frame by frame, so a busy watchlist costs two small repaints a second.
 */
const lit = new Set<HTMLElement>();
let clearing: ReturnType<typeof setTimeout> | null = null;

function light(el: HTMLElement, dir: "up" | "down"): void {
  el.dataset.dir = dir;
  lit.add(el);
  clearing ??= setTimeout(() => {
    for (const e of lit) delete e.dataset.dir;
    lit.clear();
    clearing = null;
  }, 450);
}

/** A number cell that flashes green or red when it changes. One element, tinted through a data attribute. */
export function Flash({ value, children, className }: { value: number; children: ReactNode; className?: string }) {
  const cell = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    const was = prev.current;
    prev.current = value;
    if (reduced || was === value || !cell.current) return;
    light(cell.current, value > was ? "up" : "down");
  }, [value, reduced]);
  return (
    <span
      ref={cell}
      className={cn(
        "-mx-1 rounded-sm px-1 data-[dir=down]:bg-[#e5384c]/20 data-[dir=up]:bg-[#1fae6a]/20 dark:data-[dir=down]:bg-[#ff5d6c]/25 dark:data-[dir=up]:bg-[#3dd68c]/22",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A grid cell that the command bar can jump to. Its panels pause while it is off screen. */
export function Slot({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const cell = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = cell.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // Paint containment keeps a changed number from repainting the whole page.
    <div ref={cell} id={`td-${id}`} tabIndex={-1} className={cn("flex min-w-0 scroll-mt-20 flex-col rounded-2xl outline-none [contain:layout_paint] [&>section]:flex-1", className)}>
      <SlotVisible.Provider value={visible}>{children}</SlotVisible.Provider>
    </div>
  );
}

/** A small colour key for a chart, with the series drawn as it is in the chart. */
export function Key({ color, label, dashed = false, square = false }: { color: string; label: string; dashed?: boolean; square?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {square ? (
        <span className="size-2.5 rounded-[2px]" style={{ background: color }} aria-hidden="true" />
      ) : (
        <svg width="16" height="6" aria-hidden="true">
          <line x1="0" x2="16" y1="3" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2" : undefined} />
        </svg>
      )}
      {label}
    </li>
  );
}

/** Holds chart redraws while the pointer rests on the chart, because a redraw closes its tooltip. */
export function useHover(): [{ onPointerEnter: () => void; onPointerLeave: () => void }, { current: boolean }] {
  const hover = useRef(false);
  const [handlers] = useState(() => ({
    onPointerEnter: () => {
      hover.current = true;
    },
    onPointerLeave: () => {
      hover.current = false;
    },
  }));
  return [handlers, hover];
}
