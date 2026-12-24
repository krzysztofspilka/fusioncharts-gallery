import { memo, useCallback, useEffect, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, StatusIcon, statusText, useChartsReady, type Status } from "@/components/dashboards/kit";
import { SOURCES } from "@/components/dashboards/OffshoreWind.real";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionRenderProps } from "@/lib/fusion";
import { clock, compass, MIN } from "@/components/dashboards/OffshoreWind.sim";

const LABEL = "text-[13px] text-muted";

/** A chart key entry: a line, a dashed line, a square or a marker shape, then its words. */
export function Key({ color, label, line, dashed, shape, hollow, value }: { color: string; label: string; line?: boolean; dashed?: boolean; shape?: { sides: number; angle: number }; hollow?: boolean; value?: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {line ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : shape ? (
        <ShapeMark sides={shape.sides} angle={shape.angle} color={color} hollow={hollow} />
      ) : (
        <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
      {value !== undefined && <span className="font-mono tabular-nums text-ink">{value}</span>}
    </li>
  );
}

/** The same polygon FusionCharts draws for an anchor with `sides` and `angle`. A circle when sides is 0. */
function ShapeMark({ sides, angle, color, hollow, size = 12 }: { sides: number; angle: number; color: string; hollow?: boolean; size?: number }) {
  const r = 4.6;
  const c = 6;
  const fill = hollow ? "none" : color;
  if (!sides)
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" className="shrink-0" aria-hidden="true">
        <circle cx={c} cy={c} r={hollow ? 3.8 : r} fill={fill} stroke={color} strokeWidth={hollow ? 1.6 : 0} />
      </svg>
    );
  const pts = Array.from({ length: sides }, (_, k) => {
    const a = ((angle + (360 / sides) * k) * Math.PI) / 180;
    return `${(c + r * Math.cos(a)).toFixed(2)},${(c - r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" className="shrink-0" aria-hidden="true">
      <polygon points={pts} fill={fill} stroke={color} strokeWidth={hollow ? 1.6 : 0} />
    </svg>
  );
}

export function Reading({ label, value, unit, status, color, className }: { label: string; value: string; unit?: string; status?: Status; color?: string; className?: string }) {
  const flagged = status && status !== "normal";
  return (
    <div className={cn("min-w-0", className)}>
      <p className={cn(LABEL, "flex items-center gap-1.5")}>
        {color && <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </p>
      <p className={cn("mt-0.5 flex items-center gap-1 text-[1.75rem] font-light tabular-nums leading-tight tracking-tight", flagged ? statusText(status) : "text-ink")}>
        {flagged && <StatusIcon status={status} className="size-4" />}
        {value}
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </p>
    </div>
  );
}

/** Wind direction for the map corner: the arrow points the way the wind blows. */
export function Compass({ dir }: { dir: number }) {
  return (
    <div className="pointer-events-none flex w-fit items-center gap-2 max-sm:mt-2 sm:absolute sm:bottom-2 sm:right-2 rounded-lg border border-line bg-surface px-2 py-1.5" aria-hidden="true">
      <svg viewBox="0 0 40 40" className="size-8 shrink-0 text-muted">
        <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeOpacity="0.35" />
        <g transform={`rotate(${dir + 180} 20 20)`} className="text-ink">
          <path d="M20 8 25 20 21.2 18.6 21.2 31 18.8 31 18.8 18.6 15 20Z" fill="currentColor" />
        </g>
      </svg>
      <p className="text-[13px] text-muted">Wind from {compass(dir)}</p>
    </div>
  );
}

export function ReplayBar({ cursor, from, to, playing, onToggle, onSeek }: { cursor: number; from: number; to: number; playing: boolean; onToggle: () => void; onSeek: (t: number) => void }) {
  const ago = Math.max(0, Math.round((to - cursor) / MIN));
  const atEnd = to - cursor < 10 * MIN;
  const agoText = ago >= 120 ? `${Math.round(ago / 60)} h ago` : `${ago} min ago`;
  return (
    <section aria-label="Replay" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:px-5">
      <button type="button" onClick={onToggle} aria-pressed={playing} className={cn(CONTROL, "shrink-0")}>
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
        {playing ? "Pause replay" : atEnd ? "Replay again" : "Play replay"}
      </button>
      <input
        type="range"
        min={from}
        max={to}
        step={5 * MIN}
        value={Math.min(to, Math.max(from, cursor))}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Replay position"
        aria-valuetext={`${clock(cursor)}, ${agoText}`}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[#6d4bff]"
      />
      <p className="shrink-0 text-[13px] tabular-nums text-muted">
        <span className="text-ink">{clock(cursor)}</span> {agoText}
      </p>
    </section>
  );
}

interface Layer {
  id: number;
  key: string;
  source: object;
  drawn: boolean;
  retired: number;
}

const RETIRE_MS = 1200;

/**
 * The Gantt, drawn again from scratch for each update. FusionCharts' Gantt never finishes a
 * `setJSONData` and throws once disposed, and with a percentage width it leaves a resize listener
 * behind. So it takes a measured pixel width, and each new frame draws on a hidden layer that
 * replaces the old one once it has drawn, so it never flickers.
 */
export function FixedChart({ packs, type, label, height, frame, build, events }: { packs: Pack[]; type: string; label: string; height: number; frame: string; build: (width: number) => object; events?: FusionRenderProps["events"] }) {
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
    const id = layers.reduce((m, l) => Math.max(m, l.id), 0) + 1;
    setLayers([...layers, { id, key, source: build(width), drawn: false, retired: 0 }]);
  }

  const done = useCallback((id: number) => {
    const now = performance.now();
    setLayers((ls) => {
      const at = ls.findIndex((l) => l.id === id);
      if (at < 0) return ls;
      return ls.map((l, i) => (i === at ? { ...l, drawn: true } : i < at && !l.retired ? { ...l, retired: now } : l));
    });
    setTimeout(() => setLayers((ls) => ls.filter((l) => !l.retired || performance.now() - l.retired < RETIRE_MS - 50)), RETIRE_MS);
  }, []);

  return (
    <div ref={box} role="group" aria-label={label} className="relative w-full" style={{ height }}>
      {layers.map((l) => {
        const visible = l.drawn && !l.retired;
        return (
          <div key={l.id} className="absolute inset-0" style={{ visibility: visible ? "visible" : "hidden" }} aria-hidden={visible ? undefined : true}>
            <LayerChart packs={packs} type={type} width={width} height={height} source={l.source} events={events} onDrawn={() => done(l.id)} />
          </div>
        );
      })}
      {!layers.some((l) => l.drawn) && <div className="absolute inset-0 animate-pulse rounded-xl bg-surface2" aria-hidden="true" />}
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
      <FusionRender
        packs={packs}
        type={type}
        width={String(width)}
        height={String(height)}
        dataFormat="json"
        dataSource={source}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          const fire = () => {
            if (drawn) return;
            drawn = true;
            latest.current();
          };
          if (chart.hasRendered?.()) fire();
          else chart.addEventListener?.("renderComplete", fire);
        }}
      />
    );
  },
  (a, b) => a.source === b.source && a.width === b.width && a.height === b.height,
);

const LINK_CLASS = "underline decoration-dotted underline-offset-2 hover:text-ink";
/** Elexon's licence asks every page that shows BMRS data to carry this statement and link to the licence. */
const BMRS_LICENCE = "https://www.elexon.co.uk/bsc/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/";

/** The footnote: what is real, what is simulated, and the sources. */
export function Sources() {
  return (
    <p className="text-[13px] text-muted">
      Real replay of Beatrice&apos;s output and weather, with simulated turbines and crews. Sources:{" "}
      <a href={SOURCES[0].url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
        {SOURCES[0].name}
      </a>
      ,{" "}
      <a href={SOURCES[1].url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
        {SOURCES[1].name}
      </a>{" "}
      (Copernicus ERA5).
      <span className="mt-1 block">
        <a href={BMRS_LICENCE} target="_blank" rel="noreferrer" className={LINK_CLASS}>
          Contains BMRS data © Elexon Limited copyright and database right 2026
        </a>
        . Supported by National Energy SO Open Data.
      </span>
    </p>
  );
}
