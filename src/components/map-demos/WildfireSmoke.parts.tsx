"use client";

import { memo, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useChartsReady, type MapInstance } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { AGE_COLOR, AGE_LABEL, AQI_COLOR, FRP_STEPS, RAMP, SMOKE, WIND, type AgeFilter } from "./WildfireSmoke.charts";
import { AQI_CATS } from "./WildfireSmoke.sim";

const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";
export const SELECT =
  "h-9 max-w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand";

const MAP_PACKS: Pack[] = ["maps"];

/* Image markers: placed before paint ------------------------------------------------------------- */

interface Placed {
  s: number;
  pts: Float64Array;
}

/**
 * FusionMaps draws an image marker at its raw map units and only moves it to its scaled place in the
 * image's `onload`, so every redraw shows the flames and arrows bunched towards the top-left for a
 * frame or two. A MutationObserver runs before the browser paints: it finds images still at a raw
 * position we sent and puts them where `onload` will put them. FusionMaps then sets the same values.
 */
export function useImageMarkerFix(box: RefObject<HTMLElement | null>) {
  const placed = useRef<Record<string, Placed>>({});
  useEffect(() => {
    const el = box.current;
    if (!el || typeof MutationObserver === "undefined") return;
    const fix = (img: Element) => {
      const which = img.closest("[data-map]")?.getAttribute("data-map");
      const p = which ? placed.current[which] : undefined;
      if (!p || p.s === 1) return;
      const w = Number(img.getAttribute("width"));
      const h = Number(img.getAttribute("height"));
      const cx = Number(img.getAttribute("x")) + w / 2;
      const cy = Number(img.getAttribute("y")) + h / 2;
      if (!Number.isFinite(cx) || !Number.isFinite(cy)) return;
      for (let i = 0; i < p.pts.length; i += 2) {
        if (Math.abs(p.pts[i] - cx) < 0.05 && Math.abs(p.pts[i + 1] - cy) < 0.05) {
          img.setAttribute("x", String(cx * p.s - w / 2));
          img.setAttribute("y", String(cy * p.s - h / 2));
          return;
        }
      }
    };
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "attributes") {
          if ((r.target as Element).tagName === "image") fix(r.target as Element);
          continue;
        }
        r.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          if (n.tagName === "image") fix(n);
          else n.querySelectorAll("image").forEach(fix);
        });
      }
    });
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["x", "y"] });
    return () => mo.disconnect();
  }, [box]);
  /** Records the raw positions of a frame's image markers, with the scale the map draws them at. */
  return useCallback((which: string, source: object, s: number | undefined) => {
    const items = ((source as { markers?: { items?: { x: string; y: string; shapeid?: string }[] } }).markers?.items ?? []).filter((m) => m.shapeid !== "pin");
    const pts = new Float64Array(items.length * 2);
    items.forEach((m, i) => {
      pts[i * 2] = Number(m.x);
      pts[i * 2 + 1] = Number(m.y);
    });
    placed.current[which] = { s: s ?? 1, pts };
    return source;
  }, []);
}

/* The map: FusionMaps with a pixel height, kept mounted and fed through `setJSONData`. ------------- */

interface MapChartProps {
  alias: string;
  label: string;
  height: number;
  /** Pixel width for a map drawn larger than its box; the box's own width otherwise. */
  width?: number;
  build: () => object;
  onReady: (chart: MapInstance) => void;
  events?: FusionRenderProps["events"];
}

export const MapChart = memo(
  function MapChart(props: MapChartProps) {
    const ready = useChartsReady(MAP_PACKS, props.alias);
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ height: Math.min(props.height, 700) }} aria-hidden="true" />;
    return <MountedMap {...props} />;
  },
  (a, b) => a.alias === b.alias && a.height === b.height && a.width === b.width && a.label === b.label,
);

function MountedMap({ alias, label, height, width, build, onReady, events }: MapChartProps) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div role="group" aria-label={label} style={{ height, width }}>
      <FusionRender
        packs={MAP_PACKS}
        map={alias}
        type={`maps/${alias}`}
        width={width ? String(width) : "100%"}
        height={height}
        dataFormat="json"
        dataSource={dataSource}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            setTimeout(() => latest.current(chart as MapInstance), 0);
          });
        }}
      />
    </div>
  );
}

/* Legend ------------------------------------------------------------------------------------------- */

const FLAME = "M8 0.8C9.6 3.9 13.2 5.7 13.2 9.9 13.2 13 10.9 15.3 8 15.3S2.8 13 2.8 9.9C2.8 7.7 4 6.3 5.1 5.1 5.3 6.8 6 7.8 6.9 8.3 6.6 5.6 7.1 3.1 8 0.8Z";

function FlameIcon({ color, size = 14, mode }: { color: string; size?: number; mode: ChartMode }) {
  return (
    <svg width={size} height={size} viewBox="-0.5 -0.5 17 17" aria-hidden="true" className="shrink-0">
      <path d={FLAME} fill={color} stroke={mode === "dark" ? "#0c0b14" : "#2a1408"} strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

function Swatch({ color }: { color: string }) {
  return <span className="size-3 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} aria-hidden="true" />;
}

export function MapLegend({ mode, state, modelled, ages, onAges }: { mode: ChartMode; state: boolean; modelled: boolean; ages: AgeFilter; onAges: (next: AgeFilter) => void }) {
  const stops = RAMP.map((r, i) => `${r[mode]} ${(i / (RAMP.length - 1)) * 100}%`).join(", ");
  return (
    <div className="mt-3 flex flex-col gap-3 text-xs text-muted">
      {state ? (
        <div>
          <p className={LABEL}>Air quality index, by county</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
            {AQI_CATS.map((c, k) => (
              <li key={c.name} className="inline-flex items-center gap-1.5">
                <Swatch color={AQI_COLOR[mode][k]} />
                {c.name}
                <span className="font-mono text-[11px] tabular-nums text-dim">
                  {c.lo}–{c.hi}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="min-w-0">
          <p className={LABEL}>People in Unhealthy air or worse, by state</p>
          <div className="mt-1.5 h-2.5 w-64 max-w-full rounded-full" style={{ backgroundImage: `linear-gradient(to right, ${stops})` }} aria-hidden="true" />
          <div className="mt-1 flex w-64 max-w-full justify-between font-mono text-[11px] tabular-nums text-dim">
            {RAMP.map((r) => (
              <span key={r.value}>{r.label}</span>
            ))}
          </div>
        </div>
      )}
      {modelled && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={LABEL}>Detections</span>
            {(Object.keys(AGE_LABEL) as (keyof AgeFilter)[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={ages[k]}
                onClick={() => onAges({ ...ages, [k]: !ages[k] })}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition",
                  ages[k] ? "border-line-strong bg-surface2 text-ink" : "border-line text-dim line-through decoration-1",
                )}
              >
                <FlameIcon color={AGE_COLOR[k][mode]} mode={mode} />
                {AGE_LABEL[k]}
              </button>
            ))}
          </div>
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={LABEL}>Fire power</span>
            {[
              { size: 10, text: `<${FRP_STEPS[0]}` },
              { size: 13, text: `${FRP_STEPS[0]}–${FRP_STEPS[1]}` },
              { size: 17, text: `${FRP_STEPS[1]}+ MW` },
            ].map((s) => (
              <span key={s.size} className="inline-flex items-center gap-1">
                <FlameIcon color={AGE_COLOR.h6[mode]} size={s.size} mode={mode} />
                <span className="font-mono text-[11px] tabular-nums text-dim">{s.text}</span>
              </span>
            ))}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true">
              <path d="M2 7c4-6 10-6 22-4v8C12 13 6 13 2 7Z" fill={SMOKE[mode]} fillOpacity={mode === "dark" ? 0.3 : 0.25} stroke={SMOKE[mode]} strokeOpacity="0.7" strokeDasharray="3 2" />
            </svg>
            Smoke forecast, next 12 h
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 17L19 7M13.5 6.5L19 7l-1.4 5.3" fill="none" stroke={WIND[mode]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Surface wind, longer when stronger
          </span>
        </div>
      )}
    </div>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-dim">{children}</span>;
}

export function Fact({ label, value, note, className }: { label: string; value: string; note?: string; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-0.5 truncate text-lg font-light tabular-nums text-ink">{value}</dd>
      {note && <dd className="truncate text-xs text-muted">{note}</dd>}
    </div>
  );
}

/** The six AQI categories as a compact key, for charts that drop their own legend. */
export function AqiKey({ mode }: { mode: ChartMode }) {
  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted sm:grid-cols-3">
      {AQI_CATS.map((c, k) => (
        <li key={c.name} className="inline-flex min-w-0 items-center gap-1.5">
          <Swatch color={AQI_COLOR[mode][k]} />
          <span className="truncate">{c.name}</span>
        </li>
      ))}
    </ul>
  );
}

/* Aircraft over the incident: an SVG layer in the map's pixels, eased between ticks. ------------------ */

const HELI = "M-1.2 -7h2.4l.6 4.5H3.5l1.2 3.2-1.2 1.2H1.4L1 7h-2l-.4-5.1h-2.1l-1.2-1.2 1.2-3.2h1.7z";
const PLANE = "M0 -8c.8 0 1.2 1 1.2 2v3.4l6.8 3.2v1.6l-6.8-1.6-.3 4.2 2.2 1.5v1.2L0 14.7l-3.1.8v-1.2l2.2-1.5-.3-4.2-6.8 1.6V8.6l6.8-3.2V2C-1.2 1-.8-8 0-8z";

export interface Plane {
  id: string;
  kind: "helicopter" | "tanker";
  x: number;
  y: number;
  heading: number;
  doing: string;
}

export function AircraftLayer({ planes, mode, eased, size }: { planes: Plane[]; mode: ChartMode; eased: boolean; size: number }) {
  const heli = mode === "dark" ? "#5fdcc0" : "#0b8a75";
  const tanker = mode === "dark" ? "#ff6b9d" : "#c2255c";
  const edge = mode === "dark" ? "#0c0b14" : "#ffffff";
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      {planes.map((p) => (
        <g key={p.id} style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`, transition: eased ? "transform 260ms linear" : undefined }}>
          <g transform={`rotate(${p.heading.toFixed(0)}) scale(${((p.kind === "tanker" ? 1.25 : 1) * size) / 16})`}>
            <path d={p.kind === "tanker" ? PLANE : HELI} fill={p.kind === "tanker" ? tanker : heli} stroke={edge} strokeWidth="1.4" strokeLinejoin="round" />
            {p.kind === "helicopter" && <circle r="7.5" fill="none" stroke={heli} strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2 2" />}
          </g>
        </g>
      ))}
    </svg>
  );
}

/** ICS map symbols for the incident view, in HTML. */
export function IncidentLegend({ mode, narrow }: { mode: ChartMode; narrow: boolean }) {
  const line = (color: string, dashed = false, w = 3) => (
    <svg width="22" height="8" viewBox="0 0 22 8" aria-hidden="true" className="shrink-0">
      <line x1="1" y1="4" x2="21" y2="4" stroke={color} strokeWidth={w} strokeDasharray={dashed ? "4 3" : undefined} strokeLinecap="round" />
    </svg>
  );
  const area = (fill: string, stroke: string, dashed = false) => (
    <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true" className="shrink-0">
      <rect x="1" y="1" width="14" height="10" rx="3" fill={fill} fillOpacity="0.35" stroke={stroke} strokeWidth="1.4" strokeDasharray={dashed ? "3 2" : undefined} />
    </svg>
  );
  const dark = mode === "dark";
  const items: { key: string; icon: ReactNode; text: string }[] = [
    { key: "open", icon: line(dark ? "#ff4d3d" : "#d92d20"), text: "Uncontrolled fire edge" },
    { key: "done", icon: line(dark ? "#e8ebf2" : "#14161d"), text: "Completed line" },
    { key: "prev", icon: line(dark ? "#9098aa" : "#5a6175", true, 1.5), text: "Perimeter 12 h ago" },
    { key: "order", icon: area(dark ? "#ff5d6c" : "#e5384c", dark ? "#ff5d6c" : "#e5384c"), text: "Evacuation order" },
    { key: "warn", icon: area(dark ? "#f5a623" : "#c77a00", dark ? "#f5a623" : "#c77a00", true), text: "Evacuation warning" },
    { key: "ret", icon: line(dark ? "#ff6b9d" : "#c2255c", false, 5), text: "Retardant drop" },
    {
      key: "heli",
      icon: (
        <svg width="16" height="16" viewBox="-9 -9 18 18" aria-hidden="true" className="shrink-0">
          <path d={HELI} fill={dark ? "#5fdcc0" : "#0b8a75"} stroke={dark ? "#0c0b14" : "#ffffff"} strokeWidth="1.2" />
        </svg>
      ),
      text: "Helicopter",
    },
    {
      key: "tanker",
      icon: (
        <svg width="18" height="18" viewBox="-10 -10 20 22" aria-hidden="true" className="shrink-0">
          <path d={PLANE} fill={dark ? "#ff6b9d" : "#c2255c"} stroke={dark ? "#0c0b14" : "#ffffff"} strokeWidth="1.2" />
        </svg>
      ),
      text: "Air tanker",
    },
  ];
  return (
    <div className="mt-3 flex flex-col gap-2 text-xs text-muted">
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5" aria-label="Map symbols">
        {items.map((it) => (
          <li key={it.key} className="inline-flex items-center gap-1.5">
            {it.icon}
            {it.text}
          </li>
        ))}
      </ul>
      {!narrow && (
        <p className="text-dim">
          Division tags are lettered clockwise from the heel, with the units working each one. Green is lined. Amber is partly lined. Red is open. Aircraft fly in daylight only.
        </p>
      )}
    </div>
  );
}
