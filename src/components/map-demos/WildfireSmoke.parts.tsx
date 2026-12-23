import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useChartsReady, type MapInstance } from "@/components/dashboards/kit";
import { withBase } from "@/lib/base-path";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { BASE_BOX, BASE_LABELS, BASE_LINES, BASE_WATER, decodeLine, RELIEF, type BaseKind, type BaseLabel } from "./WildfireSmoke.basemap";
import { AGE_COLOR, AGE_LABEL, AQI_COLOR, FRP_STEPS, RAMP, SMOKE, WIND, type AgeFilter } from "./WildfireSmoke.charts";
import { stateProj, toMap } from "./WildfireSmoke.geo";
import { DIP_SITES } from "./WildfireSmoke.incident";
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

/* Base map under the incident view: real land, water, roads and county lines ------------------------ */

const CA = stateProj("CA")!;

interface Ink {
  land: string;
  relief: number;
  water: string;
  shore: string;
  stream: string;
  road: string;
  county: string;
  label: string;
  waterLabel: string;
  shield: string;
}

/** Quiet on purpose: the fire, its zones and the units stay the brightest things on the map. */
const BASE_INK: Record<ChartMode, Ink> = {
  dark: { land: "#1c2028", relief: 0.7, water: "#1e3854", shore: "#36608e", stream: "#4573a8", road: "#aab2c4", county: "#8e97aa", label: "#8b93a5", waterLabel: "#7ba5d8", shield: "#262b36" },
  light: { land: "#edece6", relief: 1, water: "#c5daf0", shore: "#8eb1da", stream: "#6f9bd3", road: "#5d6478", county: "#757c8f", label: "#6b7285", waterLabel: "#3b6cb0", shield: "#ffffff" },
};

/** Stroke width and opacity per line, on a desktop and on a phone. */
const LINE_STYLE: Record<BaseKind, { w: number; nw: number; a: number; dash?: string }> = {
  county: { w: 1, nw: 0.8, a: 0.55, dash: "7 3 1.5 3" },
  canal: { w: 0.8, nw: 0.6, a: 0.5 },
  stream: { w: 1, nw: 0.7, a: 0.75 },
  road: { w: 0.9, nw: 0.6, a: 0.32 },
  highway: { w: 1.6, nw: 1.1, a: 0.5 },
  interstate: { w: 2.4, nw: 1.6, a: 0.62 },
};
const KINDS: BaseKind[] = ["county", "canal", "stream", "road", "highway", "interstate"];

/** Every line and lake in the California map's own units, worked out once. */
let baseUnits: { lines: Record<BaseKind, Float64Array[]>; water: Float64Array[] } | null = null;
function units() {
  if (baseUnits) return baseUnits;
  const xy = (pts: [number, number][]) => {
    const a = new Float64Array(pts.length * 2);
    pts.forEach(([lat, lon], i) => {
      const u = toMap(CA, lat, lon);
      a[i * 2] = u.x;
      a[i * 2 + 1] = u.y;
    });
    return a;
  };
  const lines = Object.fromEntries(KINDS.map((k) => [k, [] as Float64Array[]])) as Record<BaseKind, Float64Array[]>;
  for (const [kind, s] of BASE_LINES) lines[kind].push(xy(decodeLine(s)));
  baseUnits = { lines, water: BASE_WATER.map((s) => xy(decodeLine(s))) };
  return baseUnits;
}

function pathIn(list: Float64Array[], ox: number, oy: number, s: number, close: boolean): string {
  let d = "";
  for (const a of list) {
    for (let i = 0; i < a.length; i += 2) d += `${i ? "L" : "M"}${(ox + s * a[i]).toFixed(1)} ${(oy + s * a[i + 1]).toFixed(1)}`;
    if (close) d += "Z";
  }
  return d;
}

const DIPS = new Set(DIP_SITES.map((d) => d.name));

/**
 * The incident view's base map, like a quiet topographic sheet: relief, water, county lines, roads and a few names.
 * It is static: drawn once for a size and theme, under the FusionCharts map, which leaves its own land transparent.
 * `ox`, `oy` and `s` place the California map's units in the box: x = ox + s * units.
 */
export const BaseMap = memo(function BaseMap({ mode, narrow, width, height, ox, oy, s, hidden }: { mode: ChartMode; narrow: boolean; width: number; height: number; ox: number; oy: number; s: number; hidden: boolean }) {
  const ink = BASE_INK[mode];
  const paths = useMemo(() => {
    const u = units();
    return { lines: KINDS.map((k) => ({ kind: k, d: pathIn(u.lines[k], ox, oy, s, false) })), water: pathIn(u.water, ox, oy, s, true) };
  }, [ox, oy, s]);
  // The relief covers BASE_BOX: its corners in the box.
  const [south, west, north, east] = BASE_BOX;
  const nw = toMap(CA, north, west);
  const se = toMap(CA, south, east);
  const at = (lat: number, lon: number) => {
    const u = toMap(CA, lat, lon);
    return { x: ox + s * u.x, y: oy + s * u.y };
  };
  const labels = BASE_LABELS.filter((l) => !narrow || l.narrow).map((l) => ({ l, ...at(l.at[0], l.at[1]) }));
  const halo = { paintOrder: "stroke", stroke: ink.land, strokeWidth: 3, strokeLinejoin: "round" } as const;
  return (
    // Its own compositor layer: rastered once, so the redraws and aircraft above it never repaint it.
    <svg className={cn("pointer-events-none absolute inset-0", hidden && "invisible")} width={width} height={height} aria-hidden="true" style={{ isolation: "isolate", willChange: "transform", fontFamily: "var(--font-sans)" }}>
      <rect width={width} height={height} fill={ink.land} />
      <image
        href={withBase(RELIEF.file)}
        x={ox + s * nw.x}
        y={oy + s * nw.y}
        width={s * (se.x - nw.x)}
        height={s * (se.y - nw.y)}
        preserveAspectRatio="none"
        opacity={narrow ? ink.relief * 0.8 : ink.relief}
        style={{ mixBlendMode: "soft-light" }}
      />
      <path d={paths.water} fill={ink.water} stroke={ink.shore} strokeWidth={0.8} strokeOpacity={0.8} strokeLinejoin="round" />
      {paths.lines.map(({ kind, d }) => {
        const st = LINE_STYLE[kind];
        const color = kind === "stream" || kind === "canal" ? ink.stream : kind === "county" ? ink.county : ink.road;
        return <path key={kind} d={d} fill="none" stroke={color} strokeOpacity={st.a} strokeWidth={narrow ? st.nw : st.w} strokeDasharray={st.dash} strokeLinejoin="round" strokeLinecap={st.dash ? "butt" : "round"} />;
      })}
      {labels.map(({ l, x, y }, i) => (
        <BaseText key={i} l={l} x={x} y={y} ink={ink} narrow={narrow} halo={halo} />
      ))}
    </svg>
  );
});

function BaseText({ l, x, y, ink, narrow, halo }: { l: BaseLabel; x: number; y: number; ink: Ink; narrow: boolean; halo: object }) {
  if (l.kind === "county") {
    return (
      <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={narrow ? 8.5 : 10} fontWeight={600} letterSpacing="0.18em" fill={ink.county} style={halo}>
        {l.text.toUpperCase()}
      </text>
    );
  }
  if (l.kind === "water") {
    const anchor = l.side === "e" ? "start" : l.side === "w" ? "end" : "middle";
    const dx = l.side === "e" ? 6 : l.side === "w" ? -6 : 0;
    return (
      <text x={x + dx} y={y} textAnchor={anchor} dominantBaseline="middle" fontSize={10.5} fontStyle="italic" fill={ink.waterLabel} style={halo} transform={l.rotate ? `rotate(${l.rotate} ${x} ${y})` : undefined}>
        {l.text}
        {DIPS.has(l.text) && (
          <tspan x={x + dx} dy="1.25em" fontSize={9.5} opacity={0.85}>
            Dip site
          </tspan>
        )}
      </text>
    );
  }
  if (l.kind === "peak") {
    return (
      <g>
        <path d={`M${x} ${y - 3.6}L${x + 3.6} ${y + 2.6}H${x - 3.6}Z`} fill={ink.label} opacity={0.75} />
        <text x={x + 6} y={y} dominantBaseline="middle" fontSize={10} fill={ink.label} style={halo}>
          {l.text}
        </text>
      </g>
    );
  }
  if (l.kind === "town") {
    const dx = l.dx ?? 6;
    return (
      <g>
        {Math.abs(dx) < 10 && <circle cx={x} cy={y} r={2.2} fill={ink.label} />}
        <text x={x + dx} y={y} textAnchor={dx < 0 ? "end" : "start"} dominantBaseline="middle" fontSize={10.5} fill={ink.label} style={halo}>
          {l.text}
        </text>
      </g>
    );
  }
  // Road shields: the interstate's badge shape, and a plain tag for state routes.
  const w = l.text.length > 2 ? 22 : 17;
  const h = 14;
  const shape =
    l.kind === "interstate"
      ? `M${x - w / 2} ${y - h / 2 + 1}Q${x} ${y - h / 2 - 2} ${x + w / 2} ${y - h / 2 + 1}V${y + 1}Q${x + w / 2} ${y + h / 2} ${x} ${y + h / 2 + 1.5}Q${x - w / 2} ${y + h / 2} ${x - w / 2} ${y + 1}Z`
      : `M${x - w / 2 + 3} ${y - h / 2}H${x + w / 2 - 3}Q${x + w / 2} ${y - h / 2} ${x + w / 2} ${y - h / 2 + 3}V${y + h / 2 - 3}Q${x + w / 2} ${y + h / 2} ${x + w / 2 - 3} ${y + h / 2}H${x - w / 2 + 3}Q${x - w / 2} ${y + h / 2} ${x - w / 2} ${y + h / 2 - 3}V${y - h / 2 + 3}Q${x - w / 2} ${y - h / 2} ${x - w / 2 + 3} ${y - h / 2}Z`;
  return (
    <g opacity={l.kind === "interstate" ? 0.95 : 0.85}>
      <path d={shape} fill={ink.shield} stroke={ink.road} strokeOpacity={0.7} strokeWidth={1} />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle" fontSize={9} fontWeight={700} fill={ink.road}>
        {l.text}
      </text>
    </g>
  );
}

/** Lengths a scale bar can show: the longest that fits. */
const NICE = [1, 2, 5, 10, 20, 25, 50];
const fit = (pxPer: number, max: number) => NICE.reduce((best, n) => (n * pxPer <= max ? n : best), NICE[0]);

/** A north arrow and a scale bar in kilometres and miles, for the incident view. `pxPerKm` is at the map's centre. */
export const ScaleBar = memo(function ScaleBar({ mode, narrow, pxPerKm }: { mode: ChartMode; narrow: boolean; pxPerKm: number }) {
  const max = narrow ? 48 : 110;
  const k = fit(pxPerKm, max);
  const mi = fit(pxPerKm * 1.609344, max);
  const kw = k * pxPerKm;
  const mw = mi * 1.609344 * pxPerKm;
  const ink = mode === "dark" ? "#c2c8d6" : "#3d4455";
  const plate = mode === "dark" ? "#14161d" : "#ffffff";
  const x0 = narrow ? 22 : 26;
  const w = x0 + Math.max(kw, mw) + (narrow ? 34 : 40);
  const h = narrow ? 32 : 38;
  const mid = h / 2;
  return (
    <svg className="pointer-events-none absolute bottom-2 left-2" width={w} height={h} aria-hidden="true" style={{ fontFamily: "var(--font-sans)" }}>
      <rect x={0.5} y={0.5} width={w - 1} height={h - 1} rx={6} fill={plate} fillOpacity={0.78} />
      <g transform={`translate(${narrow ? 11 : 13} ${mid}) scale(${narrow ? 0.85 : 1})`} fill={ink}>
        <path d="M0 -9L4.5 5L0 2.4L-4.5 5Z" />
        <text y={14} textAnchor="middle" fontSize={8} fontWeight={700}>
          N
        </text>
      </g>
      <g stroke={ink} strokeWidth={1.2} fill="none" strokeLinecap="square">
        <path d={`M${x0} ${mid - 6}V${mid - 1}H${x0 + kw}V${mid - 6}`} />
        <path d={`M${x0} ${mid + 5}V${mid}H${x0 + mw}V${mid + 5}`} />
      </g>
      <g fill={ink} fontSize={narrow ? 8 : 9} fontWeight={500}>
        <text x={x0 + kw + 5} y={mid - 3}>
          {k} km
        </text>
        <text x={x0 + mw + 5} y={mid + 9}>
          {mi} mi
        </text>
      </g>
    </svg>
  );
});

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
      key: "county",
      icon: (
        <svg width="22" height="8" viewBox="0 0 22 8" aria-hidden="true" className="shrink-0">
          <line x1="1" y1="4" x2="21" y2="4" stroke={BASE_INK[mode].county} strokeWidth="1.2" strokeDasharray={LINE_STYLE.county.dash} />
        </svg>
      ),
      text: "County line",
    },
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
      <p className="text-[11px] text-dim">Base map: US Census TIGER/Line, USGS</p>
    </div>
  );
}
