import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { LiveChart, useChartsReady, type LiveChartProps } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";

/**
 * A chart that takes a new data source through its instance, so React never redraws it. Data waits for the first draw,
 * since FusionCharts can throw when fed before it. Give it a `key` that changes with the theme and layout.
 */
export const Chart = memo(function Chart({ source, ...props }: Pick<LiveChartProps, "packs" | "type" | "label" | "className" | "events" | "interactive"> & { source: object }) {
  const [initial] = useState(source);
  const instance = useRef<FusionChartInstance | null>(null);
  const wanted = useRef(source);
  const drawn = useRef(source);

  const push = useCallback(() => {
    const chart = instance.current;
    if (!chart || chart.disposed || drawn.current === wanted.current) return;
    drawn.current = wanted.current;
    chart.setJSONData(wanted.current);
  }, []);
  useEffect(() => {
    wanted.current = source;
    push();
  }, [source, push]);
  const onReady = useCallback(
    (chart: FusionChartInstance) => {
      instance.current = chart;
      push();
    },
    [push],
  );
  const build = useCallback(() => initial, [initial]);
  return <LiveChart {...props} build={build} onReady={onReady} />;
});

interface Layer {
  id: number;
  frame: string;
  source: object;
  drawn: boolean;
  retired: boolean;
}

/** An old layer stays mounted this long after it is replaced, until FusionCharts' own hover timers have run. */
const RETIRE_MS = 1200;

/**
 * A Gantt chart, drawn from scratch for every new `frame`. FusionCharts' Gantt doesn't redraw cleanly through its
 * instance, so each frame draws on a hidden layer that takes over once it has finished, and nothing flickers.
 */
export function GanttBox({ packs, label, height, frame, build, events }: { packs: Pack[]; label: string; height: number; frame: string; build: (width: number) => object; events: FusionRenderProps["events"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [layers, setLayers] = useState<Layer[]>([]);
  const ready = useChartsReady(packs);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let timer = 0;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.floor(entry.contentRect.width);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setWidth((w) => (Math.abs(w - next) > 2 ? next : w)), 150);
    });
    observer.observe(el);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  const key = `${frame}|${width}|${height}`;
  const last = layers[layers.length - 1];
  // One layer draws at a time: a chart thrown away in the middle of a draw can throw.
  if (ready && width > 0 && last?.frame !== key && (!last || last.drawn)) {
    setLayers([...layers, { id: (last?.id ?? 0) + 1, frame: key, source: build(width), drawn: false, retired: false }]);
  }

  const onDrawn = useCallback((id: number) => {
    setLayers((all) => all.map((l) => (l.id === id ? { ...l, drawn: true } : l.id < id ? { ...l, retired: true } : l)));
    window.setTimeout(() => setLayers((all) => all.filter((l) => l.id >= id)), RETIRE_MS);
  }, []);

  return (
    <div ref={box} role="group" aria-label={label} className="relative w-full" style={{ height }}>
      {layers.map((l) => {
        const shown = l.drawn && !l.retired;
        return (
          <div key={l.id} className="absolute inset-0" style={{ visibility: shown ? "visible" : "hidden" }} aria-hidden={shown ? undefined : true}>
            <GanttLayer id={l.id} width={width} height={height} packs={packs} source={l.source} events={events} onDrawn={onDrawn} />
          </div>
        );
      })}
      {!layers.some((l) => l.drawn) && <div className="absolute inset-0 animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
    </div>
  );
}

const GanttLayer = memo(
  function GanttLayer({ id, packs, width, height, source, events, onDrawn }: { id: number; packs: Pack[]; width: number; height: number; source: object; events: FusionRenderProps["events"]; onDrawn: (id: number) => void }) {
    return (
      <FusionRender
        packs={packs}
        type="gantt"
        width={String(width)}
        height={String(height)}
        dataFormat="json"
        dataSource={source}
        events={events}
        onRender={(chart) => {
          let done = false;
          chart.addEventListener?.("renderComplete", () => {
            if (done) return;
            done = true;
            onDrawn(id);
          });
        }}
      />
    );
  },
  (a, b) => a.source === b.source && a.events === b.events,
);

export type KeyMark = "box" | "line" | "dash" | "diamond" | "cross" | "ring";

export function Key({ color, label, mark = "box", alpha = 1 }: { color: string; label: string; mark?: KeyMark; alpha?: number }) {
  return (
    <li className="flex items-center gap-1.5">
      {mark === "box" && <span className="inline-block h-2.5 w-3.5 rounded-[3px]" style={{ backgroundColor: color, opacity: alpha }} aria-hidden="true" />}
      {(mark === "line" || mark === "dash") && <span className="inline-block w-4 border-t-2" style={{ borderColor: color, borderTopStyle: mark === "dash" ? "dashed" : "solid" }} aria-hidden="true" />}
      {mark === "ring" && <span className="inline-block size-3 rounded-full border-2" style={{ borderColor: color }} aria-hidden="true" />}
      {(mark === "diamond" || mark === "cross") && (
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
          {mark === "diamond" ? <path d="M6 1 11 6 6 11 1 6Z" fill={alpha === 1 ? color : "none"} stroke={color} strokeWidth="1.6" /> : <path d="M6 .5 7.4 4.6 11.5 6 7.4 7.4 6 11.5 4.6 7.4.5 6 4.6 4.6Z" fill={color} />}
        </svg>
      )}
      {label}
    </li>
  );
}

export function Legend({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  return (
    <ul aria-label={label} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] leading-5 text-muted", className)}>
      {children}
    </ul>
  );
}

/** A small label over a number or a date. */
export function Fact({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] leading-5 text-muted">{label}</dt>
      <dd className={cn("truncate text-sm font-medium leading-6 tabular-nums text-ink", className)}>{value}</dd>
    </div>
  );
}

/** A control with its name in front, or above it on phones. */
export function Labelled({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5", className)}>
      <span className="text-[13px] text-muted" aria-hidden="true">
        {label}
      </span>
      {children}
    </div>
  );
}
