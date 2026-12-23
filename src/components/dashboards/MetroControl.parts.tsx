import { memo, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { useLoadedFusion, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import { CONTROL, StatusIcon, statusText, TONE_DOT, TONE_SOFT, useChartsReady, type Status } from "@/components/dashboards/kit";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

export function Reading({ label, value, unit, note, status, className }: { label: string; value: string; unit?: string; note?: ReactNode; status?: Status | null; className?: string }) {
  const flagged = status && status !== "normal";
  return (
    <div className={cn("min-w-0", className)}>
      <dt className={cn(LABEL, "truncate")}>{label}</dt>
      <dd className={cn("mt-0.5 flex items-center gap-1 truncate text-lg font-light tabular-nums leading-tight", flagged ? statusText(status) : "text-ink")}>
        {flagged && <StatusIcon status={status} />}
        {value}
        {unit && <span className="text-xs text-dim">{unit}</span>}
      </dd>
      {note && <dd className="truncate text-xs text-muted">{note}</dd>}
    </div>
  );
}

export function Keys({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <ul aria-label={label} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted", className)}>
      {children}
    </ul>
  );
}

export function Key({ color, label, shape = "square" }: { color: string; label: string; shape?: "square" | "line" | "dash" | "circle" | "triangle" | "diamond" | "ring" }) {
  let mark: ReactNode;
  if (shape === "line" || shape === "dash")
    mark = (
      <svg width="16" height="6" viewBox="0 0 16 6" aria-hidden="true">
        <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2.2" strokeDasharray={shape === "dash" ? "3 2" : undefined} strokeLinecap="round" />
      </svg>
    );
  else
    mark = (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        {shape === "circle" && <circle cx="6" cy="6" r="4.5" fill={color} />}
        {shape === "ring" && <circle cx="6" cy="6" r="4" fill="none" stroke={color} strokeWidth="2" />}
        {shape === "triangle" && <path d="M6 1.2 11 10.5H1Z" fill={color} />}
        {shape === "diamond" && <path d="M6 .8 11.2 6 6 11.2.8 6Z" fill={color} />}
        {shape === "square" && <rect x="1.5" y="1.5" width="9" height="9" rx="1.5" fill={color} />}
      </svg>
    );
  return (
    <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {mark}
      {label}
    </li>
  );
}

const DANGER = "border-[#e5384c] bg-[#e5384c]/10 text-[#bb1f35] dark:border-[#ff5d6c] dark:bg-[#ff5d6c]/14 dark:text-[#ff8a95]";
/** A danger action before it is armed: the red edge of the confirm step, on the usual control fill. */
const DANGER_EDGE = "border-[#e5384c] dark:border-[#ff5d6c]";

/**
 * Two-step confirm. The first press arms the button and shows what will happen,
 * the second press within six seconds does it. Cancel, or waiting, disarms it.
 */
export function ConfirmButton({
  label,
  confirm,
  detail,
  onConfirm,
  disabled,
  tone = "danger",
  className,
  size = "md",
}: {
  label: string;
  confirm: string;
  detail: string;
  onConfirm: () => void;
  disabled?: boolean;
  tone?: "danger" | "plain";
  className?: string;
  size?: "sm" | "md";
}) {
  const [armed, setArmed] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!armed) return;
    confirmRef.current?.focus();
    const id = setTimeout(() => setArmed(false), 6000);
    return () => clearTimeout(id);
  }, [armed]);
  // The kit sets the height; the small size only trims the side padding.
  const h = size === "sm" ? "px-2.5" : undefined;
  if (!armed || disabled)
    return (
      <button type="button" disabled={disabled} onClick={() => setArmed(true)} className={cn(CONTROL, h, tone === "danger" && !disabled && DANGER_EDGE, className)}>
        {label}
      </button>
    );
  return (
    <div role="group" aria-label={`Confirm: ${detail}`} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <p className="text-[11px] leading-4 text-muted" aria-live="polite">
        {detail}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <button
          ref={confirmRef}
          type="button"
          onClick={() => {
            setArmed(false);
            onConfirm();
          }}
          className={cn(CONTROL, h, tone === "danger" ? DANGER : "border-brand/60")}
        >
          {confirm}
        </button>
        <button type="button" onClick={() => setArmed(false)} className={cn(CONTROL, h)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export function ReplayBar({ index, max, label, playing, onScrub, onToggle }: { index: number; max: number; label: string; playing: boolean; onScrub: (i: number) => void; onToggle: () => void }) {
  return (
    <section aria-label="Replay" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:px-5">
      <button type="button" onClick={onToggle} className={CONTROL} aria-pressed={playing}>
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
          {playing ? (
            <>
              <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
              <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
            </>
          ) : (
            <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
          )}
        </svg>
        {playing ? "Pause replay" : "Play replay"}
      </button>
      <input
        type="range"
        min={0}
        max={max}
        value={index}
        onChange={(e) => onScrub(Number(e.target.value))}
        aria-label="Replay position"
        aria-valuetext={label}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[#6d4bff]"
      />
      <span className="shrink-0 font-mono text-xs tabular-nums text-muted">{label}</span>
    </section>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line px-3 py-2.5 text-sm text-muted">{children}</p>;
}

export function Card({ title, aside, onClose, children }: { title: string; aside?: ReactNode; onClose: () => void; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-xl border border-line bg-surface2/40 p-3">
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold text-ink">{title}</h4>
          {aside}
        </div>
        <button type="button" onClick={onClose} className="min-h-8 rounded-md px-2 text-xs text-muted transition hover:bg-surface2 hover:text-ink">
          Close
        </button>
      </header>
      {children}
    </section>
  );
}

/** A substation's load as a small level meter. Anything not normal also gets its status icon. */
export function SubBar({ pct, status, title }: { pct: number; status: Status; title: string }) {
  return (
    <span className="relative block h-7 w-full overflow-hidden rounded bg-surface2" title={title}>
      {status === "offline" ? (
        <span className="absolute inset-0 grid place-items-center rounded border border-dashed border-line-strong">
          <StatusIcon status="offline" className="size-3" />
        </span>
      ) : (
        <span
          className={cn(
            "absolute inset-x-0 bottom-0 rounded-sm",
            status === "critical" ? "bg-[#e5384c] dark:bg-[#ff5d6c]" : status === "watch" ? "bg-[#e08e0b] dark:bg-[#f5a623]" : "bg-[#7c5cff]/70 dark:bg-[#8a6cff]/70",
          )}
          style={{ height: `${Math.max(4, Math.min(100, pct))}%` }}
        />
      )}
      {status !== "normal" && status !== "offline" && <StatusIcon status={status} className="absolute left-0.5 top-0.5 size-3" />}
    </span>
  );
}

/** A tool's state lamp: dark when ready, amber while it starts or restores, green while it runs. */
export function ToolLamp({ phase, label }: { phase: number; label: string }) {
  const lit = phase === 2 ? "ok" : phase === 1 || phase === 3 ? "warn" : null;
  return (
    <span role="img" aria-label={label} className={cn("relative inline-flex size-9 shrink-0 rounded-full", lit ? TONE_SOFT[lit] : "bg-surface2")}>
      <span
        className={cn(
          "absolute inset-1.5 rounded-full",
          lit ? TONE_DOT[lit] : "bg-[#d5dae4] dark:bg-[#3a3f4e]",
          lit && "shadow-[0_0_10px_2px_currentColor]",
          lit === "ok" && "text-[#1fae6a]/50 dark:text-[#3dd68c]/50",
          lit === "warn" && "text-[#e08e0b]/50 dark:text-[#f5a623]/50",
        )}
      />
    </span>
  );
}

/** A thin bar of elapsed time against a target: green, then amber near the target, then red. */
export function TimerBar({ minutes, target, label }: { minutes: number; target: number; label: string }) {
  const share = Math.max(0, Math.min(1, minutes / target));
  const tone = share >= 0.95 ? "bad" : share >= 0.75 ? "warn" : "ok";
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.round(minutes * 10) / 10} className="h-1.5 w-full overflow-hidden rounded-full bg-surface2">
      <div className={cn("h-full rounded-full transition-[width] duration-700", TONE_DOT[tone])} style={{ width: `${share * 100}%` }} />
    </div>
  );
}

interface Layer {
  key: string;
  source: object;
  drawn: boolean;
  retired: number;
}

const RETIRE_MS = 1200;

/**
 * The incident Gantt, redrawn from scratch for every update. FusionCharts' Gantt never
 * finishes a `setJSONData` and throws once disposed, and with a percentage width it leaves a
 * window resize listener behind. So it gets a measured pixel width, and each new frame is drawn
 * on a hidden layer that replaces the old one once drawn, so it never flickers.
 */
export function LayeredChart({ packs, type, label, height, frame, build, events }: { packs: Pack[]; type: string; label: string; height: number; frame: string; build: (width: number) => object; events?: FusionRenderProps["events"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(packs);
  const [layers, setLayers] = useState<Layer[]>([]);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setWidth((cur) => (cur === 0 || Math.abs(cur - w) > 2 ? w : cur)), 200);
    });
    ro.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  const key = `${frame}|${width}|${height}`;
  const last = layers[layers.length - 1];
  // One layer draws at a time: a chart disposed mid-draw throws, so newer frames wait their turn.
  if (ready && width > 0 && last?.key !== key && (!last || last.drawn)) {
    setLayers([...layers, { key, source: build(width), drawn: false, retired: 0 }]);
  }

  const done = useCallback((k: string) => {
    const now = performance.now();
    setLayers((ls) => {
      const at = ls.findIndex((l) => l.key === k);
      if (at < 0) return ls;
      return ls.map((l, i) => (i === at ? { ...l, drawn: true } : i < at && !l.retired ? { ...l, retired: now } : l));
    });
    // Old layers stay mounted, hidden, until FusionCharts' own hover timers have run.
    setTimeout(() => setLayers((ls) => ls.filter((l) => !l.retired || performance.now() - l.retired < RETIRE_MS - 50)), RETIRE_MS);
  }, []);

  return (
    <div ref={box} role="img" aria-label={label} className="relative w-full" style={{ height }}>
      {layers.map((l) => {
        const visible = l.drawn && !l.retired;
        return (
          <div key={l.key} className="absolute inset-0" style={{ visibility: visible ? "visible" : "hidden" }} aria-hidden="true">
            <LayerChart packs={packs} type={type} width={width} height={height} source={l.source} events={events} onDrawn={() => done(l.key)} />
          </div>
        );
      })}
      {!layers.some((l) => l.drawn) && <div className="absolute inset-0 animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
    </div>
  );
}

type Drawable = FusionChartInstance & { metroDrawn?: boolean };
type FcClass = new (props: FusionRenderProps) => { chartObj?: Drawable };
const gentle = new WeakMap<object, ComponentType<FusionRenderProps>>();

/**
 * The chart component, except that an instance unmounted before its first draw is disposed only
 * when that draw ends. A Gantt disposed mid-draw, as React's development double mount does, leaves
 * a label check running on a dead chart that logs a bad transform. react-fusioncharts already
 * skips that first dispose for maps.
 */
function disposeWhenDrawn(Base: ComponentType<FusionRenderProps>): ComponentType<FusionRenderProps> {
  const hit = gentle.get(Base);
  if (hit) return hit;
  const B = Base as unknown as FcClass;
  const parent = (B.prototype as { componentWillUnmount?: () => void }).componentWillUnmount;
  class Gentle extends B {}
  (Gentle.prototype as { componentWillUnmount?: () => void }).componentWillUnmount = function (this: { chartObj?: Drawable }) {
    const chart = this.chartObj;
    if (chart && !chart.metroDrawn) {
      chart.addEventListener?.("renderComplete", () => setTimeout(() => chart.dispose?.(), 0));
      return;
    }
    parent?.call(this);
  };
  const out = Gentle as unknown as ComponentType<FusionRenderProps>;
  gentle.set(Base, out);
  return out;
}

function LayerHost(props: FusionRenderProps & { packs: Pack[] }) {
  const { packs, ...rest } = props;
  const Base = useLoadedFusion(packs);
  const [Chart] = useState(() => (Base ? disposeWhenDrawn(Base) : null));
  if (!Chart) return null;
  return (
    <div className="fc-canvas h-full w-full">
      <Chart {...rest} />
    </div>
  );
}

const LayerChart = memo(
  function LayerChart({ packs, type, width, height, source, events, onDrawn }: { packs: Pack[]; type: string; width: number; height: number; source: object; events?: FusionRenderProps["events"]; onDrawn: () => void }) {
    const latest = useRef(onDrawn);
    useEffect(() => {
      latest.current = onDrawn;
    });
    return (
      <LayerHost
        packs={packs}
        type={type}
        width={String(width)}
        height={String(height)}
        dataFormat="json"
        dataSource={source}
        events={events}
        onRender={(chart) => {
          const c = chart as Drawable;
          let drawn = false;
          const fire = () => {
            c.metroDrawn = true;
            if (drawn) return;
            drawn = true;
            latest.current();
          };
          c.addEventListener?.("renderComplete", fire);
        }}
      />
    );
  },
  (a, b) => a.source === b.source && a.width === b.width && a.height === b.height,
);
