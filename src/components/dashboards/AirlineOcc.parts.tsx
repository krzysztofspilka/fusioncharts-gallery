import { memo, useCallback, useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, StatusBadge, StatusIcon, statusText, useChartsReady, type Status } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { AIRPORTS, FLEETS, flightName, HUB_CODES, HUBS, NET } from "@/components/dashboards/AirlineOcc.net";
import { clock, estArr, estDep, findDay, shipOf, span, type Airborne, type HubNow, type LegRef, type PaxGroup, type Sim, type SwapPlan } from "@/components/dashboards/AirlineOcc.sim";
import { SERIES } from "@/components/dashboards/AirlineOcc.charts";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";

/**
 * A block that reports whether it is on screen, or near it. Charts off screen skip their updates,
 * so an idle page only redraws what the reader can see.
 */
export function OnScreen<K extends string>({ name, onSeen, children, ...rest }: { name: K; onSeen: (name: K, on: boolean) => void; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => onSeen(name, e.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [name, onSeen]);
  return (
    <div ref={box} {...rest}>
      {children}
    </div>
  );
}

const MAP_PACKS: Pack[] = ["maps"];
const MAP_W = 715;
const MAP_H = 405;

/** Part of the world map to show, in the map's own 715 × 405 units. */
export interface MapWindow {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

/** North America, the Caribbean and Europe. */
export const WIDE_WINDOW: MapWindow = { x0: 56, y0: 92, w: 336, h: 186 };
/** The continental United States, for phones. */
export const NARROW_WINDOW: MapWindow = { x0: 66, y0: 116, w: 132, h: 96 };

export type MapInstance = FusionChartInstance & {
  updateMarker?: (id: string, item: Record<string, string>) => void;
};

interface MapProps {
  win: MapWindow;
  label: string;
  build: () => object;
  onReady: (chart: MapInstance) => void;
  events: FusionRenderProps["events"];
  overlay: ReactNode;
  labels: (scale: number) => ReactNode;
}

/**
 * The FusionMaps world map, drawn larger than its box and cropped to the airline's
 * part of the world. It takes pixel sizes, so it never draws a first frame at 0 × 0,
 * and it stays mounted: a resize only changes its size. Flights and hub names sit on
 * layers in the map's own units, so they line up with the hub markers.
 */
export function CropMap({ win, label, build, onReady, events, overlay, labels }: MapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const ready = useChartsReady(MAP_PACKS, "world");

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = width > 0 ? width / win.w : 0;
  const height = scale ? Math.round(win.h * scale) : 0;
  return (
    <div ref={box} role="group" aria-label={label} className="relative w-full overflow-hidden rounded-xl bg-surface2/40" style={{ height: height || 260 }}>
      {ready && scale > 0 && (
        <div className="absolute" style={{ left: -win.x0 * scale, top: -win.y0 * scale, width: MAP_W * scale, height: MAP_H * scale }}>
          <MapInner width={Math.round(MAP_W * scale)} height={Math.round(MAP_H * scale)} build={build} onReady={onReady} events={events} />
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true">
            {overlay}
          </svg>
          {labels(scale)}
        </div>
      )}
    </div>
  );
}

const MapInner = memo(function MapInner({ width, height, build, onReady, events }: { width: number; height: number; build: () => object; onReady: (c: MapInstance) => void; events: FusionRenderProps["events"] }) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div style={{ width, height }}>
      <FusionRender
        packs={MAP_PACKS}
        map="world"
        type="maps/world"
        width={String(width)}
        height={String(height)}
        dataFormat="json"
        dataSource={dataSource}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            latest.current(chart as MapInstance);
          });
        }}
      />
    </div>
  );
});

interface Layer {
  /** Unique per layer, for React. The same frame can come back, for example when leaving replay. */
  id: number;
  key: string;
  source: object;
  drawn: boolean;
  /** When a newer layer replaced it, in ms. Kept a moment so FusionCharts' own hover timers finish first. */
  retired: number;
}

const RETIRE_MS = 1200;

/**
 * The Gantt, redrawn from scratch for every update. FusionCharts' Gantt never finishes a
 * `setJSONData` and throws once disposed, and with a percentage width it leaves a resize
 * listener behind. So this chart takes a measured pixel width, and each new frame is drawn
 * on a hidden layer that replaces the old one once it has finished drawing, so it never flickers.
 */
export function FixedChart({
  packs,
  type,
  label,
  height,
  frame,
  build,
  events,
}: {
  packs: Pack[];
  type: string;
  label: string;
  height: number;
  /** Change it to draw a new chart. */
  frame: string;
  build: () => object;
  events: FusionRenderProps["events"];
}) {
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
    setLayers([...layers, { id, key, source: build(), drawn: false, retired: 0 }]);
  }

  const done = useCallback((id: number) => {
    const now = performance.now();
    setLayers((ls) => {
      const at = ls.findIndex((l) => l.id === id);
      if (at < 0) return ls;
      return ls.map((l, i) => (i === at ? { ...l, drawn: true } : i < at && !l.retired ? { ...l, retired: now } : l));
    });
    // Old layers stay mounted, hidden, until the hover timers FusionCharts starts on mouse-out have run.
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
  function LayerChart({ packs, type, width, height, source, events, onDrawn }: { packs: Pack[]; type: string; width: number; height: number; source: object; events: FusionRenderProps["events"]; onDrawn: () => void }) {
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
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            latest.current();
          });
        }}
      />
    );
  },
  (a, b) => a.source === b.source && a.width === b.width && a.height === b.height,
);

/** A point along a gentle arc between two airports, in map units. */
function arcPoint(a: number, b: number, p: number): [number, number] {
  const A = AIRPORTS[a];
  const B = AIRPORTS[b];
  const mx = (A.x + B.x) / 2;
  const my = (A.y + B.y) / 2;
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(18, len * 0.16);
  const cx = mx + (dy / len) * bend * (dx > 0 ? -1 : 1);
  const cy = my - (Math.abs(dx) / len) * bend;
  const u = 1 - p;
  return [u * u * A.x + 2 * u * p * cx + p * p * B.x, u * u * A.y + 2 * u * p * cy + p * p * B.y];
}

function arcPath(a: number, b: number): string {
  const pts: string[] = [];
  for (let i = 0; i <= 12; i++) {
    const [x, y] = arcPoint(a, b, i / 12);
    pts.push(`${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

/** Airborne flights over the map. While the map is off screen (`frozen`) it keeps its last drawing. */
export const FlightsLayer = memo(function FlightsLayer({ flights, mode, focus }: { flights: Airborne[]; mode: ChartMode; focus: number | null; frozen: boolean }) {
  const color = SERIES.teal[mode];
  const late = mode === "dark" ? "#f5a623" : "#c77700";
  return (
    <g>
      {focus !== null &&
        flights.map((f) => <path key={`a${f.d}-${f.leg}`} d={arcPath(f.org, f.dst)} fill="none" stroke={color} strokeOpacity={0.28} strokeWidth={1} vectorEffect="non-scaling-stroke" />)}
      {flights.map((f) => {
        const [x, y] = arcPoint(f.org, f.dst, f.p);
        const r = focus !== null ? 1.2 : 0.95;
        // Late flights are rings, on-time flights are dots, so the difference is not colour alone.
        return f.late >= 15 ? (
          <circle key={`f${f.d}-${f.leg}`} cx={x} cy={y} r={r} fill="none" stroke={late} strokeWidth={0.55} />
        ) : (
          <circle key={`f${f.d}-${f.leg}`} cx={x} cy={y} r={r} fill={color} fillOpacity={0.9} />
        );
      })}
    </g>
  );
}, (a, b) => b.frozen || (a.flights === b.flights && a.mode === b.mode && a.focus === b.focus));

type Side = "left" | "right" | "top" | "bottom";
const LABEL_SIDE: Record<string, Side> = { ATL: "right", ORD: "top", DFW: "left", DEN: "left", JFK: "right", LAX: "left", SEA: "right", MIA: "right" };
/** On a phone the map is cropped to the United States, so the coastal hubs label inwards. */
const LABEL_SIDE_NARROW: Record<string, Side> = { ...LABEL_SIDE, JFK: "top", LAX: "bottom" };
const SHIFT: Record<Side, string> = {
  left: "translate(calc(-100% - 12px), -50%)",
  right: "translate(12px, -50%)",
  top: "translate(-50%, calc(-100% - 11px))",
  bottom: "translate(-50%, 11px)",
};

export function HubLabels({ scale, now, selected, narrow }: { scale: number; now: HubNow[]; selected: number | null; narrow: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {HUBS.map((h, i) => {
        const transform = SHIFT[(narrow ? LABEL_SIDE_NARROW : LABEL_SIDE)[h.code]];
        return (
          <span
            key={h.code}
            className={cn(
              "absolute inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[10px] leading-4 shadow-sm",
              selected === i ? "border-brand bg-surface text-ink" : "border-line bg-surface/85 text-ink",
            )}
            style={{ left: h.x * scale, top: h.y * scale, transform }}
          >
            <StatusIcon status={now[i].level} className="size-3" />
            {h.code}
            <span className={now[i].level === "normal" ? "text-dim" : statusText(now[i].level)}>{Math.round(now[i].delay)}m</span>
          </span>
        );
      })}
    </div>
  );
}

/** Legend item: a swatch, a line or a ring, with its word. */
export function Key({ color, label, kind = "box", alpha = 1 }: { color: string; label: string; kind?: "box" | "line" | "dash" | "ring" | "dot"; alpha?: number }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {kind === "line" || kind === "dash" ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={kind === "dash" ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : kind === "ring" ? (
        <span className="size-2.5 shrink-0 rounded-sm border-2" style={{ borderColor: color }} aria-hidden="true" />
      ) : kind === "dot" ? (
        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color, opacity: alpha }} aria-hidden="true" />
      ) : (
        <span className="h-2 w-3 shrink-0 rounded-sm" style={{ backgroundColor: color, opacity: alpha }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function KeyList({ children, label = "Chart key", className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <ul className={cn("mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted", className)} aria-label={label}>
      {children}
    </ul>
  );
}

/** Hub filter: every panel follows it. */
/** The hub filter in the status bar. A hub picked on the map or from an alert shows here too. */
export function HubSelect({ value, onChange, levels }: { value: number | null; onChange: (h: number | null) => void; levels: Status[] }) {
  return (
    <select
      aria-label="Filter by hub"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      className={cn(CONTROL, "max-w-[130px]", value !== null && "border-brand2 bg-control-selected")}
    >
      <option value="">All hubs</option>
      {HUB_CODES.map((code, h) => (
        <option key={code} value={h}>
          {code} {HUBS[h].city}
          {levels[h] === "normal" ? "" : `, ${levels[h]}`}
        </option>
      ))}
    </select>
  );
}

/** The swap planner under the Gantt: what is selected, where it could go and what that costs. */
export function SwapBar({
  sim,
  sel,
  target,
  plan,
  candidates,
  onTarget,
  onApply,
  onClear,
  disabled,
}: {
  sim: Sim;
  sel: LegRef | null;
  target: number | null;
  plan: SwapPlan | null;
  candidates: number[];
  onTarget: (tail: number | null) => void;
  onApply: () => void;
  onClear: () => void;
  disabled: boolean;
}) {
  const day = sel ? findDay(sim, sel.d) : null;
  if (!sel || !day) {
    return (
      <p className="mt-3 rounded-xl border border-dashed border-line px-3 py-2.5 text-xs text-muted">
        Click a flight to select it. Drag a flight onto another ship to test a tail swap and see the knock-on delay
      </p>
    );
  }
  const leg = sel.leg;
  const late = day.dep[leg];
  const tail = day.tail[leg];
  const saved = plan && plan.ok ? plan.before - plan.after : 0;
  return (
    <div className="mt-3 grid gap-3 rounded-xl border border-line bg-surface2/50 p-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
      <div className="min-w-0">
        <p className={LABEL}>Selected flight</p>
        <p className="mt-0.5 text-sm font-medium text-ink">
          {flightName(leg)}, {AIRPORTS[NET.org[leg]].code} to {AIRPORTS[NET.dst[leg]].code}
        </p>
        <p className="text-xs text-muted">
          Ship {shipOf(tail)}, leaves {clock(estDep(day, leg))}
          {late >= 1 ? `, ${late} min late` : ", on time"}. Lands {clock(estArr(day, leg))}
        </p>
        {plan && (
          <div className="mt-2 text-xs" aria-live="polite">
            {plan.ok ? (
              <>
                <p className="flex flex-wrap items-center gap-2 text-ink">
                  <StatusBadge status={saved > 0 ? "normal" : saved < 0 ? "watch" : "offline"} label={saved > 0 ? `Saves ${span(saved)}` : saved < 0 ? `Adds ${span(-saved)}` : "No change"} />
                  <span>
                    Delay on both aircraft {span(plan.before)} now, {span(plan.after)} after the swap
                  </span>
                </p>
                {plan.changes.length > 0 && (
                  <ul className="mt-1.5 space-y-0.5 text-muted">
                    {plan.changes.slice(0, 4).map((c) => (
                      <li key={c.leg} className="tabular-nums">
                        {flightName(c.leg)} on ship {shipOf(c.tail)}: {c.before} min late, then {c.after} min
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="flex items-center gap-2 text-ink">
                <StatusBadge status="watch" label="Not possible" />
                {plan.reason}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="airline-swap-target">
          Move to ship
        </label>
        <select
          id="airline-swap-target"
          className={cn(CONTROL, "max-w-[220px]")}
          value={target ?? ""}
          disabled={disabled}
          onChange={(e) => onTarget(e.target.value === "" ? null : Number(e.target.value))}
        >
          <option value="">Move to ship…</option>
          {candidates
            .filter((c) => c !== tail)
            .map((c) => (
              <option key={c} value={c}>
                Ship {shipOf(c)}, {FLEETS[NET.tails[c].fleet].name}
                {NET.tails[c].role === "spare" ? ", spare" : ""}
              </option>
            ))}
        </select>
        <button type="button" className={cn(CONTROL, "border-brand bg-brand text-white")} disabled={disabled || !plan?.ok} onClick={onApply}>
          Apply swap
        </button>
        <button type="button" className={CONTROL} onClick={onClear}>
          Clear
        </button>
      </div>
    </div>
  );
}

export function PaxTable({ groups, title, onClose }: { groups: PaxGroup[]; title: string; onClose: () => void }) {
  const shown = groups.slice(0, 7);
  const pax = groups.reduce((a, g) => a + g.size, 0);
  return (
    <div className="mt-3 rounded-xl border border-line bg-surface2/50 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={LABEL}>Passengers on this band</p>
          <p className="mt-0.5 text-sm font-medium text-ink">{title}</p>
          <p className="text-xs text-muted">
            {pax} passengers in {groups.length} bookings
          </p>
        </div>
        <button type="button" className={CONTROL} onClick={onClose}>
          Close list
        </button>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[460px] text-left text-xs">
          <thead className="text-dim">
            <tr>
              <th scope="col" className="py-1 pr-3 font-medium">
                Booking
              </th>
              <th scope="col" className="py-1 pr-3 font-medium">
                People
              </th>
              <th scope="col" className="py-1 pr-3 font-medium">
                Status
              </th>
              <th scope="col" className="py-1 font-medium">
                Rebooking options
              </th>
            </tr>
          </thead>
          <tbody className="text-ink">
            {shown.map((g) => (
              <tr key={g.ref} className="border-t border-line align-top">
                <td className="py-1.5 pr-3 font-mono">{g.ref}</td>
                <td className="py-1.5 pr-3 tabular-nums">{g.size}</td>
                <td className="py-1.5 pr-3">{g.tier}</td>
                <td className="py-1.5 text-muted">
                  {g.options.map((o) => (
                    <span key={o} className="block">
                      {o}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {groups.length > shown.length && <p className="mt-1.5 text-xs text-dim">{groups.length - shown.length} more bookings not shown</p>}
    </div>
  );
}

export function Reading({ label, value, unit, status }: { label: string; value: string; unit?: string; status?: Status | null }) {
  return (
    <div className="min-w-0">
      <p className={LABEL}>{label}</p>
      <p className={cn("mt-0.5 text-lg font-light tabular-nums", status && status !== "normal" ? statusText(status) : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

/** Aircraft by fleet type and state. */
export function FleetTable({ sim, hub }: { sim: Sim; hub: number | null }) {
  const day = sim.days[sim.days.length - 1];
  const rows = FLEETS.map((f, fi) => {
    const out = { service: 0, spare: 0, check: 0, down: 0 };
    NET.tails.forEach((t, i) => {
      if (t.fleet !== fi || (hub !== null && t.base !== hub)) return;
      if (sim.aog[i] > sim.t) out.down += 1;
      else if (t.role === "check") out.check += 1;
      else if (t.role === "spare" && !(day.chains?.[i] ?? NET.chains[i]).length) out.spare += 1;
      else out.service += 1;
    });
    return { name: f.name, ...out };
  }).filter((r) => r.service + r.spare + r.check + r.down > 0);
  return (
    <table className="mt-1 w-full text-left text-xs">
      <caption className="sr-only">Aircraft by fleet type</caption>
      <thead className="text-dim">
        <tr>
          <th scope="col" className="py-1 font-medium">
            Fleet
          </th>
          <th scope="col" className="py-1 text-right font-medium">
            Flying
          </th>
          <th scope="col" className="py-1 text-right font-medium">
            Spare
          </th>
          <th scope="col" className="py-1 text-right font-medium">
            Check
          </th>
          <th scope="col" className="py-1 text-right font-medium">
            U/S
          </th>
        </tr>
      </thead>
      <tbody className="tabular-nums text-ink">
        {rows.map((r) => (
          <tr key={r.name} className="border-t border-line">
            <th scope="row" className="py-1 font-medium">
              {r.name}
            </th>
            <td className="py-1 text-right">{r.service}</td>
            <td className="py-1 text-right">{r.spare}</td>
            <td className="py-1 text-right">{r.check}</td>
            <td className="py-1 text-right">
              {r.down > 0 ? (
                <span className={cn("inline-flex items-center justify-end gap-1", statusText("critical"))}>
                  <StatusIcon status="critical" className="size-3" />
                  {r.down}
                </span>
              ) : (
                <span className="text-dim">0</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * A hub's on-time share as a bullet bar: red, amber and green bands, the share as a light bar and the target as a line.
 * HTML, because sixteen charts this small would be mostly trial watermark.
 */
export function OtpBullet({ value, lo, mid, target, bands, bar, mark, label }: { value: number; lo: number; mid: number; target: number; bands: { critical: string; watch: string; normal: string }; bar: string; mark: string; label: string }) {
  const at = (v: number) => `${Math.max(0, Math.min(100, v))}%`;
  return (
    <div role="img" aria-label={label} className="relative h-6 min-w-0 flex-1 overflow-hidden rounded-sm">
      <span className="absolute inset-y-0 left-0" style={{ width: at(lo), background: bands.critical }} />
      <span className="absolute inset-y-0" style={{ left: at(lo), width: at(mid - lo), background: bands.watch }} />
      <span className="absolute inset-y-0 right-0" style={{ left: at(mid), background: bands.normal }} />
      <span className="absolute inset-y-[8px] left-0 rounded-r-sm" style={{ width: at(value), background: bar }} />
      <span className="absolute inset-y-[3px] w-[3px] -translate-x-1/2 rounded-full" style={{ left: at(target), background: mark }} />
    </div>
  );
}
