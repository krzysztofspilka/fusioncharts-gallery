"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { MAP_REDRAW_GAP, scaleOf, TimeSeriesChart, useChartsReady } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  fmtPeople,
  GEO_GROUP,
  INK,
  INTENSITY_SCHEMA,
  intensityRows,
  intensitySource,
  LETTER_COLOR,
  mapSource,
  SEA,
  stormMarker,
  stormTooltip,
  viewDef,
  WARN_COLOR,
  movingPaths,
  type View,
} from "./HurricaneTracker.charts";
import { isStateCode, STATES, type StateCode } from "./HurricaneTracker.geo";
import { stretchText, WARN_NAME, WARN_ORDER, type Advisory, type Letter, type Warn } from "./HurricaneTracker.storm";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

const MAP_PACKS: Pack[] = ["maps"];

type MapInstance = FusionChartInstance & {
  updateMarker?: (id: string, item: object) => void;
  getJSONData?: () => { chart?: { hurricanekey?: string; hurricaneKey?: string } };
  annotations?: { update: (id: string, item: object) => void };
  apiInstance?: { config?: { scalingParams?: { sFactor: number; translateX: number; translateY: number } } };
};

interface MapProps {
  view: View;
  adv: Advisory;
  h: number;
  mode: ChartMode;
  narrow: boolean;
  height: number;
  /** Accessible description of the map for a view. */
  labelFor: (view: View) => string;
  onDrill: (code: StateCode) => void;
}

/**
 * The hero map. The US map stays mounted, hidden while a state is open, so the way back is instant;
 * a state's county map mounts on top of it. Each chart is redrawn with setChartData when the
 * advisory, theme, layout or scale changes. Between advisories only the storm marker and the
 * wind field move, through updateMarker and the annotations API.
 */
export const HurricaneMap = memo(function HurricaneMap(props: MapProps) {
  const usReady = useChartsReady(MAP_PACKS, "usa");
  const drilled = props.view !== "US";
  // Every map opened stays mounted and hidden. Disposing a map logs errors (FusionCharts' roll-out
  // timer fires on the disposed chart) and a remounted state map draws its labels at NaN.
  const [opened, setOpened] = useState<StateCode[]>([]);
  if (props.view !== "US" && !opened.includes(props.view)) setOpened([...opened, props.view]);
  return (
    <div className="relative" style={{ height: props.height }}>
      <div className={cn("h-full", drilled && "invisible")} aria-hidden={drilled || undefined}>
        {usReady ? <MountedMap {...props} view="US" active={!drilled} /> : <Skeleton height={props.height} />}
      </div>
      {opened.map((code) => (
        <div key={code} className={cn("absolute inset-0", props.view !== code && "invisible")} aria-hidden={props.view !== code || undefined}>
          <StateMap {...props} view={code} active={props.view === code} />
        </div>
      ))}
    </div>
  );
});

function Skeleton({ height }: { height: number }) {
  return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
}

function StateMap(props: MapProps & { active: boolean }) {
  const ready = useChartsReady(MAP_PACKS, viewDef(props.view).alias);
  return ready ? <MountedMap {...props} /> : <Skeleton height={props.height} />;
}

/** How long a redraw waits while the pointer rests on the map: a redraw closes an open tooltip. */
const HOVER_HOLD_MS = 6000;

function MountedMap({ view, adv, h, mode, narrow, height, labelFor, onDrill, active }: MapProps & { active: boolean }) {
  const alias = viewDef(view).alias;
  const chartRef = useRef<MapInstance | null>(null);
  const latest = useRef({ view, adv, h, mode, narrow, onDrill, active });
  /** What the chart shows now (the redraw key with the scale it was built for), whether a redraw is under way, and hover. */
  const drawn = useRef({ want: "", busySince: 0, hoverSince: 0, lastFull: 0, retry: null as ReturnType<typeof setTimeout> | null });
  // The first draw only finds the map's scale. Markers on a first draw log NaN label positions, so it has none.
  const [dataSource] = useState(() => {
    const { markers, ...src } = mapSource(view, adv, h, mode, narrow, null);
    void markers;
    return src;
  });

  useEffect(() => {
    latest.current = { view, adv, h, mode, narrow, onDrill, active };
  });

  const api = useMemo(() => {
    /**
     * Keeps the chart in step with the props. The annotation group needs the map's own scale, which
     * is known only once the map is drawn, so the first draw is followed by a second one with it.
     * A full redraw happens for a new advisory, theme, layout or scale; otherwise only the storm moves.
     */
    const sync = () => {
      const chart = chartRef.current;
      const s = latest.current;
      if (!s.active || !chart || chart.disposed || !chart.hasRendered?.()) return;
      const d = drawn.current;
      const now = performance.now();
      if (d.busySince && now - d.busySince < 2000) return;
      const scale = scaleOf(chart);
      if (!scale) return;
      const want = `${s.view}|${s.adv.n}|${s.mode}|${s.narrow}|${scale.s.toFixed(5)}|${scale.tx.toFixed(1)}|${scale.ty.toFixed(1)}`;
      const reading = d.hoverSince && now - d.hoverSince < HOVER_HOLD_MS;
      if (want !== d.want && (!reading || !d.want)) {
        // One full redraw every MAP_REDRAW_GAP ms at most, whatever the speed; the storm keeps moving in between.
        const wait = d.want ? MAP_REDRAW_GAP - (now - d.lastFull) : 0;
        if (wait <= 0) {
          d.want = want;
          d.busySince = d.lastFull = now;
          chart.setChartData(mapSource(s.view, s.adv, s.h, s.mode, s.narrow, scale), "json");
          return;
        }
        d.retry ??= setTimeout(() => {
          drawn.current.retry = null;
          sync();
        }, wait);
      }
      const storm = stormMarker(s.view, s.h, s.adv, s.mode, s.narrow);
      if (storm) chart.updateMarker?.("storm", { x: storm.x, y: storm.y, tooltext: stormTooltip(s.h, s.adv) });
      const moving = movingPaths(s.view, s.h, s.adv, scale, s.narrow);
      const ann = chart.annotations;
      if (ann) {
        ann.update("windts", { path: moving.ts });
        ann.update("windtsline", { path: moving.ts });
        ann.update("windhu", { path: moving.hu });
        ann.update("windhuline", { path: moving.hu });
        ann.update("stormarms", { path: moving.arms });
      }
    };
    // FusionCharts finishes some drawing jobs after renderComplete; redrawing straight away logs NaN label positions.
    const drawnNow = () => {
      drawn.current.busySince = performance.now() - 1880;
      setTimeout(sync, 130);
    };
    const over = () => {
      drawn.current.hoverSince = performance.now();
    };
    const out = () => {
      drawn.current.hoverSince = 0;
    };
    const events = {
      renderComplete: drawnNow,
      drawComplete: drawnNow,
      resized: () => setTimeout(sync, 0),
      entityRollOver: over,
      entityRollOut: out,
      markerRollOver: over,
      markerRollOut: out,
      entityClick: (_e: unknown, args?: unknown) => {
        const a = args as { id?: string; originalId?: string } | undefined;
        const id = String(a?.originalId ?? a?.id ?? "").toUpperCase();
        if (latest.current.view === "US" && isStateCode(id)) latest.current.onDrill(id);
      },
    };
    const onRender = (chart: FusionChartInstance) => {
      chartRef.current = chart as MapInstance;
    };
    return { events, sync, onRender };
  }, []);

  // Every render (the clock ticks several times a second while playing): redraw or move the storm.
  useEffect(() => {
    api.sync();
  });
  useEffect(() => {
    const d = drawn.current;
    return () => {
      if (d.retry) clearTimeout(d.retry);
    };
  }, []);

  return (
    <div role="group" aria-label={labelFor(view)} className="hurricane-map relative overflow-hidden rounded-xl" style={{ height, backgroundColor: SEA[mode] }}>
      {/* Annotations sit above the map: let the pointer through to states, counties and markers. */}
      <style>{`.hurricane-map g[class$="-${GEO_GROUP}"]{pointer-events:none}`}</style>
      <FusionRender packs={MAP_PACKS} map={alias} type={`maps/${alias}`} width="100%" height={height} dataFormat="json" dataSource={dataSource} events={api.events} onRender={api.onRender} />
    </div>
  );
}

/* Legend ------------------------------------------------------------------------------------------- */

function Swatch({ color }: { color: string }) {
  return <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />;
}

function LineKey({ color, dashed }: { color: string; dashed?: boolean }) {
  return (
    <svg width="18" height="8" viewBox="0 0 18 8" className="shrink-0" aria-hidden="true">
      <line x1="1" y1="4" x2="17" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3.5 2.5" : undefined} strokeLinecap="round" />
    </svg>
  );
}

function RingKey({ color, dashed, fill }: { color: string; dashed?: boolean; fill: number }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" className="shrink-0" aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" fill={color} fillOpacity={fill} stroke={color} strokeWidth="1.3" strokeDasharray={dashed ? "2.5 2" : undefined} />
    </svg>
  );
}

function LetterKey({ letter, mode }: { letter: Letter; mode: ChartMode }) {
  return (
    <span className="grid size-4 shrink-0 place-items-center rounded-full text-[9px] font-bold" style={{ backgroundColor: LETTER_COLOR[letter][mode], color: mode === "dark" ? "#0c0b14" : "#ffffff" }} aria-hidden="true">
      {letter}
    </span>
  );
}

const LETTER_WORD: Record<Letter, string> = { D: "Depression", S: "Storm", H: "Hurricane", M: "Major" };

export function MapLegend({ mode, view }: { mode: ChartMode; view: View }) {
  const ink = INK[mode];
  return (
    <div className="mt-3 flex flex-col gap-2 text-xs text-muted">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Watches and warnings">
        {WARN_ORDER.map((w) => (
          <li key={w} className="inline-flex items-center gap-1.5">
            <Swatch color={WARN_COLOR[w as Exclude<Warn, 0>][mode]} />
            {WARN_NAME[w]}
          </li>
        ))}
        {view === "US" && <li className="text-dim">States show their highest alert, the coast line shows each stretch</li>}
      </ul>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Storm layers">
        <li className="inline-flex items-center gap-1.5">
          <LineKey color={ink} />
          Past track
        </li>
        <li className="inline-flex items-center gap-1.5">
          <LineKey color={ink} dashed />
          Forecast track
        </li>
        <li className="inline-flex items-center gap-1.5">
          <RingKey color={ink} fill={0.14} />
          Cone
        </li>
        <li className="inline-flex items-center gap-1.5">
          <RingKey color={LETTER_COLOR.S[mode]} fill={0.12} dashed />
          Tropical storm winds
        </li>
        <li className="inline-flex items-center gap-1.5">
          <RingKey color={LETTER_COLOR.H[mode]} fill={0.24} />
          Hurricane winds
        </li>
        {(["D", "S", "H", "M"] as Letter[]).map((L) => (
          <li key={L} className="inline-flex items-center gap-1.5">
            <LetterKey letter={L} mode={mode} />
            {LETTER_WORD[L]}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Watches and warnings ------------------------------------------------------------------------------- */

function WarnTag({ warn, mode }: { warn: Warn; mode: ChartMode }) {
  if (!warn) return <span className="text-dim">None</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-ink">
      <Swatch color={WARN_COLOR[warn as Exclude<Warn, 0>][mode]} />
      {WARN_NAME[warn]}
    </span>
  );
}

export function WarningsList({ adv, mode, onDrill }: { adv: Advisory; mode: ChartMode; onDrill: (code: StateCode) => void }) {
  const rows = WARN_ORDER.map((w) => ({ w, stretch: adv.stretches.find((s) => s.warn === w), people: adv.people[w as 1 | 2 | 3 | 4] })).filter((r) => r.people > 0 || r.stretch);
  const states = (Object.keys(STATES) as StateCode[])
    .map((code) => ({ code, warn: (adv.stateWarn[code] ?? 0) as Warn, cone: adv.conePeople[code] }))
    .filter((s) => s.warn || s.cone)
    .sort((a, b) => b.warn - a.warn || b.cone - a.cone);
  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">No watches or warnings in force</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map(({ w, stretch, people }) => (
            <li key={w} className="rounded-lg bg-surface2/60 px-3 py-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <WarnTag warn={w} mode={mode} />
                <span className="font-mono text-xs tabular-nums text-muted">{fmtPeople(people)} people</span>
              </div>
              {stretch && <p className="mt-0.5 text-xs text-muted">{stretchText(stretch)}</p>}
            </li>
          ))}
        </ul>
      )}
      {states.length > 0 && (
        <div>
          <p className={LABEL}>States in the storm&apos;s path</p>
          <ul className="mt-2 flex flex-col gap-1">
            {states.map((s) => (
              <li key={s.code}>
                <button
                  type="button"
                  onClick={() => onDrill(s.code)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-surface2"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {s.warn ? <Swatch color={WARN_COLOR[s.warn as Exclude<Warn, 0>][mode]} /> : <span className="size-2.5 shrink-0 rounded-sm border border-line-strong" aria-hidden="true" />}
                    <span className="truncate text-ink">{STATES[s.code].name}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted">{s.cone ? `${fmtPeople(s.cone)} in cone` : "Outside cone"}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function CountyList({ code, adv, mode }: { code: StateCode; adv: Advisory; mode: ChartMode }) {
  const st = STATES[code];
  const rows = st.counties
    .map((c) => ({ c, warn: adv.warn[code][c.id] as Warn, cone: adv.inCone[code][c.id] }))
    .filter((r) => r.warn || r.cone)
    .sort((a, b) => b.warn - a.warn || b.c.people - a.c.people);
  const under = rows.reduce((s, r) => s + (r.warn ? r.c.people : 0), 0);
  const inCone = adv.conePeople[code];
  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-surface2/60 px-3 py-2">
          <dt className={LABEL}>Under a warning or watch</dt>
          <dd className="mt-0.5 text-lg font-light tabular-nums text-ink">{fmtPeople(under)}</dd>
        </div>
        <div className="rounded-lg bg-surface2/60 px-3 py-2">
          <dt className={LABEL}>Inside the cone</dt>
          <dd className="mt-0.5 text-lg font-light tabular-nums text-ink">{fmtPeople(inCone)}</dd>
        </div>
      </dl>
      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted">No county in {st.name} is under a watch or warning or inside the cone</p>
      ) : (
        <div tabIndex={0} role="region" aria-label={`Counties in ${st.name}`} className="max-h-[420px] overflow-y-auto rounded-lg border border-line">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Counties in {st.name} under a watch or warning, or inside the cone</caption>
            <thead className="sticky top-0 bg-surface text-dim">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">County</th>
                <th scope="col" className="px-3 py-2 font-medium">Alert</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">People</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ c, warn, cone }) => (
                <tr key={c.id} className="border-t border-line">
                  <th scope="row" className="px-3 py-1.5 font-normal text-ink">
                    {c.name}
                    {cone && <span className="ml-1.5 rounded bg-surface2 px-1 py-px text-[10px] text-muted">In cone</span>}
                  </th>
                  <td className="px-3 py-1.5">
                    <WarnTag warn={warn} mode={mode} />
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-muted">{fmtPeople(c.people)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* Intensity forecast: FusionTime needs a DataTable, built asynchronously, so it manages its own instance. */

export function IntensityChart({ adv, mode, narrow, label }: { adv: Advisory; mode: ChartMode; narrow: boolean; label: string }) {
  return (
    <TimeSeriesChart
      label={label}
      className="h-[260px] w-full sm:h-[300px]"
      mountKey={`${mode}-${narrow}`}
      dataKey={String(adv.n)}
      build={() => makeDataTable(intensityRows(adv), INTENSITY_SCHEMA).then((table) => intensitySource(table, adv, adv.h, mode, narrow))}
    />
  );
}

