"use client";

import { memo, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { StatusIcon, useChartsReady, type MapScale, type Status } from "@/components/dashboards/kit";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { cn } from "@/lib/cn";
import { AIRPORTS, mapSize, project, type MapId, type MapWindow } from "./AirTraffic.geo";
import { HOLD, PLANE, RAMPS, STORM, TEAL, fmt, type Layer } from "./AirTraffic.charts";
import type { Plane, RouteNow } from "./AirTraffic.sim";

const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";
export const SELECT =
  "h-9 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand";

export type MapInstance = FusionChartInstance & {
  apiInstance?: { config?: { scalingParams?: { sFactor: number; translateX: number; translateY: number } } };
  annotations?: { update?: (id: string, attrs: Record<string, string>) => void };
};

/* Map layout: the Europe map is drawn larger than its box and cropped to where the traffic is. */

export interface Frame {
  /** Box height in px. */
  height: number;
  /** Chart size in px. */
  chartW: number;
  chartH: number;
  /** Chart offset inside the box. */
  left: number;
  top: number;
}

export function frameFor(map: MapId, win: MapWindow, boxW: number, maxH: number, europeH: number): Frame {
  if (map !== "europe") {
    const h = Math.max(240, europeH);
    return { height: h, chartW: boxW, chartH: h, left: 0, top: 0 };
  }
  const { w: W, h: H } = mapSize("europe");
  const k = Math.min(boxW / win.w, maxH / win.h);
  const visW = Math.min(W, boxW / k);
  const cx = win.x0 + win.w / 2;
  const x0 = Math.max(0, Math.min(W - visW, cx - visW / 2));
  const spare = Math.max(0, boxW - W * k);
  return { height: Math.round(win.h * k), chartW: Math.round(W * k), chartH: Math.round(H * k), left: Math.round(-x0 * k + spare / 2), top: Math.round(-win.y0 * k) };
}

const MAP_PACKS = ["maps" as const];

/** The FusionMaps chart. It keeps its instance across data updates; a size change only resizes it. */
export const MapChart = memo(
  function MapChart({ map, width, height, build, events }: { map: MapId; width: number; height: number; build: () => object; events: FusionRenderProps["events"] }) {
    const ready = useChartsReady(MAP_PACKS, map);
    const [source] = useState(build);
    if (!ready) return <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />;
    return (
      <div style={{ width, height }}>
        <FusionRender packs={MAP_PACKS} map={map} type={`maps/${map}`} width={String(width)} height={String(height)} dataFormat="json" dataSource={source} events={events} />
      </div>
    );
  },
  (a, b) => a.map === b.map && a.width === b.width && a.height === b.height,
);

/* The aircraft layer: an SVG overlay in the chart's own pixels, so planes can glide between ticks. */

// An airliner seen from above, nose up, 12 units long.
const PLANE_PATH = "M0,-6 C0.6,-6 0.9,-5.2 0.9,-4.4 L0.9,-1.6 L5.8,1.1 L5.8,2.2 L0.9,0.8 L0.7,3.8 L2.1,4.9 L2.1,5.8 L0,5.2 L-2.1,5.8 L-2.1,4.9 L-0.7,3.8 L-0.9,0.8 L-5.8,2.2 L-5.8,1.1 L-0.9,-1.6 L-0.9,-4.4 C-0.9,-5.2 -0.6,-6 0,-6 Z";

function PlaneGlyph({ size = 12, color, className }: { size?: number; color: string; className?: string }) {
  return (
    <svg viewBox="-6.5 -6.5 13 13" width={size} height={size} className={className} aria-hidden="true">
      <path d={PLANE_PATH} fill={color} />
    </svg>
  );
}

export interface PlaneLayerProps {
  map: MapId;
  planes: Plane[];
  scale: MapScale;
  mode: ChartMode;
  /** Glide time between ticks, ms. Zero after a jump in time. */
  glide: number;
  size: number;
}

/**
 * Every sampled aircraft as a small plane. Positions change once per tick and CSS transitions
 * carry them smoothly to the next point, so 300 planes cost one style write each per tick.
 * Only the position glides; the heading snaps, so a plane never spins when it crosses south.
 */
export const PlaneLayer = memo(function PlaneLayer({ map, planes, scale, mode, glide, size }: PlaneLayerProps) {
  const k = size / 12;
  const color = PLANE[mode];
  return (
    <g>
      {planes.map((p) => {
        const a = project(map, p.lat, p.lon);
        const b = project(map, p.lat2, p.lon2);
        const deg = (Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI;
        return (
          <g
            key={p.id}
            style={{
              transform: `translate(${(a.x * scale.s + scale.tx).toFixed(1)}px, ${(a.y * scale.s + scale.ty).toFixed(1)}px)`,
              transition: glide ? `transform ${glide}ms linear` : "none",
            }}
          >
            <path d={PLANE_PATH} fill={color} fillOpacity={0.92} transform={`rotate(${deg.toFixed(0)}) scale(${k})`} />
          </g>
        );
      })}
    </g>
  );
});

/** Holding stacks: every aircraft in each stack circles its fix. */
export function StackLayer({ map, stacks, counts, scale, mode, radius, size }: { map: MapId; stacks: { name: string; lat: number; lon: number }[]; counts: number[]; scale: MapScale; mode: ChartMode; radius: number; size: number }) {
  const color = HOLD[mode];
  const k = size / 12;
  return (
    <g>
      {stacks.map((s, i) => {
        const n = counts[i] ?? 0;
        if (!n) return null;
        const p = project(map, s.lat, s.lon);
        const x = p.x * scale.s + scale.tx;
        const y = p.y * scale.s + scale.ty;
        return (
          <g key={s.name} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <circle r={radius} fill="none" stroke={color} strokeOpacity={0.7} strokeWidth={1.2} strokeDasharray="3 3" />
            <g className="dash-spin" style={{ animationDuration: `${6 + i}s` }}>
              {Array.from({ length: n }, (_, j) => {
                const th = (j / n) * 360;
                const rr = radius + ((j % 3) - 1) * 2.2;
                return (
                  <g key={j} transform={`rotate(${th.toFixed(1)}) translate(${rr.toFixed(1)} 0) rotate(180) scale(${k})`}>
                    <path d={PLANE_PATH} fill={color} />
                  </g>
                );
              })}
            </g>
            <text x={radius + 5} y={-radius - 2} fontSize={11} fontWeight={600} fill={color} stroke={mode === "dark" ? "#14161d" : "#ffffff"} strokeWidth={3} paintOrder="stroke" fontFamily="ui-monospace, monospace">
              {n}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** A ring that grows and fades from an airport with a departure or landing since the last tick. */
export function RippleLayer({ map, pulses, scale, mode, tick }: { map: MapId; pulses: [index: number, n: number][]; scale: MapScale; mode: ChartMode; tick: number }) {
  const color = TEAL[mode];
  return (
    <g>
      {pulses.map(([i, n]) => {
        const a = AIRPORTS[i];
        const p = project(map, a.lat, a.lon);
        const r = 8 + Math.min(16, n * 3);
        return (
          <circle
            key={`${a.code}-${tick}`}
            cx={p.x * scale.s + scale.tx}
            cy={p.y * scale.s + scale.ty}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={1.4}
            className="dash-ripple"
            style={{ animationIterationCount: 1, animationFillMode: "forwards", animationDuration: "1.8s" }}
          />
        );
      })}
    </g>
  );
}

/* Legend, in HTML so it reads well at any size. */

function RampLegend({ layer, mode }: { layer: Layer; mode: ChartMode }) {
  const r = RAMPS[layer];
  const max = r.stops[r.stops.length - 1];
  const gradient = `linear-gradient(90deg, ${r.colors.map((c, i) => `${c[mode]} ${((r.stops[i] / max) * 100).toFixed(0)}%`).join(", ")})`;
  return (
    <div className="min-w-0">
      <p className={LABEL}>{layer === "flights" ? "Flights in airspace" : "En-route delay, last hour"}</p>
      <div className="mt-1.5 h-2 w-44 rounded-full" style={{ backgroundImage: gradient }} aria-hidden="true" />
      <div className="mt-1 flex w-44 justify-between font-mono text-[11px] tabular-nums text-muted">
        <span>0</span>
        <span>{layer === "flights" ? `${fmt(max)}+` : `${fmt(max)}+ min`}</span>
      </div>
    </div>
  );
}

function Swatch({ children, label }: { children: ReactNode; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5 text-xs text-muted">
      {children}
      {label}
    </li>
  );
}

export function MapLegend({ layer, mode, storm }: { layer: Layer; mode: ChartMode; storm: boolean }) {
  const statuses: [Status, string][] = [
    ["normal", "On time"],
    ["watch", "Delays building"],
    ["critical", "Heavy delays"],
  ];
  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
      <RampLegend layer={layer} mode={mode} />
      <div className="min-w-0">
        <p className={LABEL}>Airports and routes</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {statuses.map(([s, label]) => (
            <Swatch key={s} label={label}>
              <StatusIcon status={s} className="size-3" />
            </Swatch>
          ))}
          <Swatch label="Size is movements an hour">
            <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true">
              <circle cx="4" cy="6" r="2.5" fill="none" stroke="currentColor" />
              <circle cx="15" cy="6" r="5" fill="none" stroke="currentColor" />
            </svg>
          </Swatch>
        </ul>
      </div>
      <div className="min-w-0">
        <p className={LABEL}>Aircraft</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
          <Swatch label="1 in 12 flights drawn">
            <PlaneGlyph color={PLANE[mode]} size={13} />
          </Swatch>
          <Swatch label="Holding, every aircraft drawn">
            <PlaneGlyph color={HOLD[mode]} size={13} />
          </Swatch>
          {storm && (
            <Swatch label="Thunderstorm cells">
              <span className="size-3 rounded-sm border" style={{ borderColor: STORM[mode], backgroundColor: `${STORM[mode]}40` }} aria-hidden="true" />
            </Swatch>
          )}
        </ul>
      </div>
    </div>
  );
}

export function Stat({ label, value, unit, tone }: { label: string; value: string; unit?: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className={LABEL}>{label}</p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight tracking-tight", tone ?? "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

/** The busiest routes on the current map, as a list: the same data the connectors show on hover. */
export function RouteList({ routes }: { routes: RouteNow[] }) {
  const top = [...routes].sort((a, b) => b.perHour - a.perHour).slice(0, 6);
  const city = (code: string) => AIRPORTS.find((a) => a.code === code)?.city ?? code;
  return (
    <ol className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-3" aria-label="Busiest routes now">
      {top.map((r) => {
        const status: Status = r.delay >= 30 ? "critical" : r.delay >= 15 ? "watch" : "normal";
        return (
          <li key={`${r.route.a}-${r.route.b}`} className="flex items-center gap-3 border-b border-line py-2 last:border-b-0">
            <StatusIcon status={status} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-ink">
                {city(r.route.a)} to {city(r.route.b)}
              </span>
              <span className="block truncate text-xs text-muted">
                {r.airline}, {Math.round(r.delay)} min delay
              </span>
            </span>
            <span className="shrink-0 text-right font-mono text-sm tabular-nums text-ink">
              {r.perHour.toFixed(1)}
              <span className="block text-[11px] text-dim">an hour</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
