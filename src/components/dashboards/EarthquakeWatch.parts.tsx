import { memo, useCallback, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { TONE_SOFT, TONE_TEXT, type MapScale, type Tone } from "@/components/dashboards/kit";
import { kmPerUnit, STATIONS } from "@/components/dashboards/EarthquakeWatch.geo";
import { radiusKm, roman, V_S } from "@/components/dashboards/EarthquakeWatch.model";
import { ago, clock, type Quake, type Shown } from "@/components/dashboards/EarthquakeWatch.sim";
import {
  AGE_CLASSES,
  bubbleRadius,
  DEPTH_CLASSES,
  FAULT,
  INK,
  mmiColor,
  P_WAVE,
  quakeClass,
  STATION_COLORS,
  SURFACE,
  type ColourBy,
} from "@/components/dashboards/EarthquakeWatch.charts";

export const FAULTS_URL = "https://doi.org/10.5066/P9BCVRCK";
export const CGS_URL = "https://maps.conservation.ca.gov/cgs/fam/";
export const CENSUS_URL = "https://www.census.gov/geographies/reference-files/time-series/geo/centers-population.html";
export const COMCAT_URL = "https://earthquake.usgs.gov/data/comcat/";

/** A source link in the footnote. */
export function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
      {children}
    </a>
  );
}

/** The one footnote line under each view: what is real, what is modelled, and the sources. */
export function Footnote({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-muted">{children}</p>;
}

export function magTone(mag: number): Tone | null {
  if (mag >= 5) return "bad";
  if (mag >= 3.5) return "warn";
  if (mag >= 2.5) return "info";
  return null;
}

function MagBox({ mag }: { mag: number }) {
  const tone = magTone(mag);
  return (
    <span
      className={cn(
        "inline-flex h-9 w-12 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-semibold tabular-nums",
        tone ? cn(TONE_SOFT[tone], TONE_TEXT[tone]) : "bg-surface2 text-muted",
      )}
    >
      {mag.toFixed(1)}
    </span>
  );
}

/* Event list. */

export type Filter = "all" | "m25" | "felt";

export const EventList = memo(function EventList({
  quakes,
  t,
  selected,
  focusId,
  filter,
  onSelect,
}: {
  quakes: Quake[];
  t: number;
  selected: number | null;
  focusId: number | null;
  filter: Filter;
  onSelect: (id: number) => void;
}) {
  const rows: Quake[] = [];
  for (let i = quakes.length - 1; i >= 0 && rows.length < 40; i--) {
    const q = quakes[i];
    if (filter === "m25" && q.mag < 2.5) continue;
    if (filter === "felt" && q.felt === 0) continue;
    rows.push(q);
  }
  if (!rows.length) {
    return <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">No quakes match this filter yet</div>;
  }
  return (
    <ol aria-label="Quakes so far, newest first" className="-mx-2 min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {rows.map((q) => {
        const active = q.id === selected || (selected === null && q.id === focusId);
        return (
          <li key={q.id}>
            <button
              type="button"
              onClick={() => onSelect(q.id)}
              aria-pressed={q.id === selected}
              className={cn("flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-surface2", active && "bg-surface2 ring-1 ring-line-strong")}
            >
              <MagBox mag={q.mag} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{q.place}</span>
                <span className="block truncate text-[13px] text-muted">{q.county} County</span>
              </span>
              <span className="shrink-0 text-[13px] tabular-nums text-muted">{ago(t - q.t)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
});

/* Live map overlay: shaking rings, quakes and pings, in the map's base units. */

const QuakeDot = memo(function QuakeDot({
  q,
  r,
  color,
  alpha,
  selected,
  ink,
  halo,
  onPick,
  onHover,
}: {
  q: Quake;
  r: number;
  color: string;
  alpha: number;
  selected: boolean;
  ink: string;
  halo: string;
  onPick: (id: number) => void;
  onHover: (q: Quake | null) => void;
}) {
  return (
    <circle
      data-quake=""
      cx={q.x}
      cy={q.y}
      r={r}
      fill={color}
      fillOpacity={alpha}
      stroke={selected ? ink : halo}
      strokeWidth={selected ? 2 : 0.8}
      strokeOpacity={selected ? 1 : 0.75}
      vectorEffect="non-scaling-stroke"
      style={{ pointerEvents: "auto", cursor: "pointer" }}
      onClick={() => onPick(q.id)}
      onPointerEnter={() => onHover(q)}
      onPointerLeave={() => onHover(null)}
    />
  );
});

/** A ring that grows out of a new quake once, then fades. Nothing runs afterwards. */
function Ping({ x, y, r, color, still }: { x: number; y: number; r: number; color: string; still: boolean }) {
  const ref = useCallback(
    (el: SVGCircleElement | null) => {
      if (!el || still || typeof el.animate !== "function") return;
      el.animate(
        [
          { transform: "scale(0.2)", opacity: 0.95 },
          { transform: "scale(1)", opacity: 0 },
        ],
        { duration: 1400, easing: "cubic-bezier(0.2, 0.6, 0.3, 1)", fill: "forwards" },
      );
    },
    [still],
  );
  if (still) return null;
  return (
    <circle
      ref={ref}
      cx={x}
      cy={y}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      vectorEffect="non-scaling-stroke"
      style={{ transformBox: "fill-box", transformOrigin: "center", opacity: 0 }}
    />
  );
}

const RING_LEVELS = [8, 7, 6, 5, 4, 3];

export function LiveLayer({
  scale,
  quakes,
  t,
  wall,
  fresh,
  focus,
  selected,
  by,
  mode,
  narrow,
  still,
  onPick,
  onHover,
}: {
  scale: MapScale;
  quakes: Quake[];
  t: number;
  wall: number;
  fresh: Shown[];
  focus: Quake | null;
  selected: number | null;
  by: ColourBy;
  mode: ChartMode;
  narrow: boolean;
  still: boolean;
  onPick: (id: number) => void;
  onHover: (q: Quake | null) => void;
}) {
  const px = (n: number) => n / scale.s;
  const ink = INK[mode];
  const halo = SURFACE[mode];
  const rings = focus ? RING_LEVELS.map((lv) => ({ lv, km: radiusKm(focus.mag, focus.depth, lv - 0.5) })).filter((r) => r.km >= 1) : [];
  const k = focus ? kmPerUnit(focus.y) : 1;
  // Rings grow with the S wave for the first moments after a quake, at real speed.
  const front = focus ? Math.max(0, t - focus.t) * V_S : 0;
  return (
    <>
      {focus &&
        rings.map(({ lv, km }) => {
          if (front < km && t - focus.t < 600) return null;
          const r = km / k;
          const color = mmiColor(lv);
          return (
            <g key={lv}>
              <circle cx={focus.x} cy={focus.y} r={r} fill={color} fillOpacity={0.08} stroke={color} strokeWidth={1.4} strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
              {r * scale.s > 18 && !narrow && (
                <text x={focus.x} y={focus.y - r - px(3)} textAnchor="middle" fontSize={px(12)} fontWeight={600} fill={ink} stroke={halo} strokeWidth={px(3)} paintOrder="stroke" fontFamily="ui-monospace, monospace">
                  {roman(lv)}
                </text>
              )}
            </g>
          );
        })}
      {quakes.map((q) => {
        const c = quakeClass(q, t, by);
        return (
          <QuakeDot
            key={q.id}
            q={q}
            r={px(bubbleRadius(q.mag, narrow))}
            color={c.color[mode]}
            alpha={c.alpha}
            selected={q.id === selected || q.id === focus?.id}
            ink={ink}
            halo={halo}
            onPick={onPick}
            onHover={onHover}
          />
        );
      })}
      {fresh
        .filter((f) => wall - f.wall < 2)
        .slice(-12)
        .map(({ q }) => (
          <Ping key={q.id} x={q.x} y={q.y} r={px(10 + 5 * q.mag)} color={quakeClass(q, t, by).color[mode]} still={still} />
        ))}
    </>
  );
}

/** A tooltip for the quake under the pointer, placed beside it. */
export function QuakeTip({ q, scale }: { q: Quake; scale: MapScale }) {
  const left = q.x * scale.s + scale.tx;
  const top = q.y * scale.s + scale.ty;
  return (
    <div className="pointer-events-none absolute z-10 w-max max-w-60 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px]" style={{ left, top: top - 10 }}>
      <p className="font-semibold text-ink">
        M{q.mag.toFixed(1)} {q.place}
      </p>
      <p className="text-muted">
        {q.depth.toFixed(1)} km deep, at {clock(q.t).slice(0, 5)}
        {q.felt ? `, ${q.felt.toLocaleString("en-US")} felt reports` : ""}
      </p>
    </div>
  );
}

/* Map legend, under the map. */

function Swatch({ kind, color }: { kind: "fault" | "rupture" | "p" | "s" | "ring"; color: string }) {
  return (
    <svg viewBox="0 0 20 12" className="h-3 w-5 shrink-0" aria-hidden="true">
      {kind === "fault" && <path d="M1 9 C6 7 9 4 19 2" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />}
      {kind === "rupture" && <path d="M2 6 H18" stroke={color} strokeWidth="3" strokeLinecap="round" />}
      {kind === "p" && <path d="M2 11 A9 9 0 0 1 18 11" fill="none" stroke={color} strokeWidth="1.6" />}
      {kind === "s" && <path d="M2 11 A9 9 0 0 1 18 11" fill="none" stroke={color} strokeWidth="2.6" />}
      {kind === "ring" && <circle cx="10" cy="6" r="4.6" fill="none" stroke={color} strokeWidth="1.4" strokeDasharray="2.4 1.6" />}
    </svg>
  );
}

/** One line under the map: the shaking scale, then the marks the view draws. Cities and plates are labelled on the map. */
export function MapLegend({ view, by, mode }: { view: "whatif" | "live"; by: ColourBy; mode: ChartMode }) {
  const classes = by === "age" ? AGE_CLASSES : DEPTH_CLASSES;
  const s = mode === "dark" ? "#ff6b9d" : "#d93a72";
  return (
    <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted" aria-label="Map key">
      <li className="flex items-center gap-2">
        Shaking
        {/* Each level's colour as a swatch with its numeral beneath, in the page's ink: text on the strongest reds can't
            reach a readable contrast, in white or in black. */}
        <span className="flex" aria-hidden="true">
          {[3, 4, 5, 6, 7, 8, 9, 10].map((lv) => (
            <span key={lv} className="flex w-6 flex-col items-center gap-0.5">
              <span className="h-2 w-full first:rounded-l-sm" style={{ backgroundColor: mmiColor(lv) }} />
              <span className="text-xs font-semibold leading-none text-muted">{roman(lv)}</span>
            </span>
          ))}
        </span>
        <span className="sr-only">Colours show estimated shaking, from weak at level three to extreme at level ten</span>
      </li>
      {view === "live" &&
        classes.map((c) => (
          <li key={c.label} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color[mode] }} aria-hidden="true" />
            {c.label}
          </li>
        ))}
      <li className="flex items-center gap-2">
        <Swatch kind="fault" color={FAULT[mode]} />
        Fault
      </li>
      {view === "whatif" ? (
        <>
          <li className="flex items-center gap-2">
            <Swatch kind="rupture" color={INK[mode]} />
            Rupture
          </li>
          <li className="flex items-center gap-2">
            <Swatch kind="p" color={P_WAVE[mode]} />P wave
          </li>
          <li className="flex items-center gap-2">
            <Swatch kind="s" color={s} />S wave
          </li>
        </>
      ) : (
        <li className="flex items-center gap-2">
          <Swatch kind="ring" color={INK[mode]} />
          Shaking ring
        </li>
      )}
    </ul>
  );
}

/* Seismograph stations. */

export function StationLegend({ peaks, mode }: { peaks: number[]; mode: ChartMode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 sm:grid-cols-4" aria-label="Stations">
      {STATIONS.map((st, i) => {
        const strong = peaks[i] > 0.7;
        const state = strong ? "Very strong" : peaks[i] > 0.18 ? "Shaking" : "Quiet";
        return (
          <li key={st.code} className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="h-0.5 w-4 shrink-0 rounded-full" style={{ backgroundColor: STATION_COLORS[mode][i] }} aria-hidden="true" />
            <span className="truncate text-ink" title={st.name}>
              {st.code}
            </span>
            <span className={cn("shrink-0", strong ? TONE_TEXT.bad : peaks[i] > 0.18 ? TONE_TEXT.warn : "text-muted")}>{state}</span>
          </li>
        );
      })}
    </ul>
  );
}

/* A key under a chart, drawn in HTML so it never collides with the chart's own marks. */

export function ChartKey({ items }: { items: { label: string; color: string; kind: "dot" | "bar" | "line" | "dash" }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-2">
          {it.kind === "dot" && <span className="size-2.5 rounded-full" style={{ backgroundColor: it.color }} aria-hidden="true" />}
          {it.kind === "bar" && <span className="h-2.5 w-2 rounded-[2px]" style={{ backgroundColor: it.color }} aria-hidden="true" />}
          {it.kind === "line" && <span className="w-4 border-t-2" style={{ borderColor: it.color }} aria-hidden="true" />}
          {it.kind === "dash" && <span className="w-4 border-t-2 border-dashed" style={{ borderColor: it.color }} aria-hidden="true" />}
          {it.label}
        </li>
      ))}
    </ul>
  );
}
