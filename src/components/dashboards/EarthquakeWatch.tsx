"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { Badge, CONTROL, fmtInt, Kpi, KpiStrip, LiveChart, Panel, PlayPause, scaleOf, Segmented, TONE_DOT, useNarrow, useSimulation, type MapScale, type Tone } from "@/components/dashboards/kit";
import { MAP_ALIAS, MAP_TYPE, SCENARIO_ORDER, SCENARIOS, type ScenarioId } from "@/components/dashboards/EarthquakeWatch.geo";
import {
  ago,
  autoFocus,
  clock,
  createQuakes,
  dispatch,
  dispatchAll,
  forecast,
  grCurve,
  largest,
  lastHour,
  level,
  mmiAt,
  ringKm,
  S_WAVE_KMS,
  SAMPLES,
  simulate,
  step,
  TICK_MS,
  TRACE_LEN,
  TRACE_SECONDS,
  type Quake,
  type QuakeState,
} from "@/components/dashboards/EarthquakeWatch.sim";
import {
  countyLevels,
  FORECAST_COLORS,
  forecastKey,
  forecastSource,
  GR_COLORS,
  grKey,
  grSource,
  hasSequence,
  mapSource,
  quakeMarker,
  siteMarker,
  stationMarkers,
  traceFeed,
  traceSource,
  type ColourBy,
  type MarkerItem,
} from "@/components/dashboards/EarthquakeWatch.charts";
import {
  ChartKey,
  DutyLog,
  EventList,
  Glyph,
  LABEL,
  magTone,
  MapLegend,
  MapOverlay,
  percent,
  SiteBoard,
  Stat,
  StationLegend,
  type Filter,
} from "@/components/dashboards/EarthquakeWatch.parts";

const SEED = 20261217;
const MAP_PACKS: Pack[] = ["maps"];
const TRACE_PACKS: Pack[] = ["widgets"];
const COMBI_PACKS: Pack[] = ["charts"];
const LOG_PACKS: Pack[] = ["charts", "powercharts"];

type MapChart = FusionChartInstance & {
  addMarker?: (item: MarkerItem) => void;
  updateMarker?: (id: string, item: Partial<MarkerItem>) => void;
  removeMarker?: (id: string) => void;
  getJSONData?: () => { chart?: { eqLevels?: string }; markers?: { items?: MarkerItem[] } };
  apiInstance?: { config?: { scalingParams?: { sFactor: number; translateX: number; translateY: number } } };
};

const markerKey = (m: MarkerItem) => `${m.fillcolor}|${m.fillalpha}|${m.bordercolor}|${m.borderthickness}|${m.borderalpha}|${m.tooltext}`;

const levelsKeyOf = (levels: Record<string, number>) =>
  Object.keys(levels)
    .sort()
    .map((id) => `${id}${levels[id]}`)
    .join(",");

/** How far the shaking from a quake has travelled, in km. Unlimited once the wave is past the outermost ring. */
function reachKm(focus: Quake | null, t: number): number {
  if (!focus) return 0;
  const front = Math.max(0, t - focus.t) * S_WAVE_KMS;
  return front > ringKm(focus.mag, focus.depth, 3) ? Infinity : front;
}

function desiredMarkers(s: QuakeState, focus: Quake | null, selected: number | null, by: ColourBy, mode: ChartMode, narrow: boolean): MarkerItem[] {
  return [
    ...s.quakes.map((q) => quakeMarker(q, s.t, by, mode, narrow, q.id === selected)),
    ...stationMarkers(mode, narrow),
    ...s.sites.map((site) => siteMarker(site, focus ? mmiAt(focus, site) : null, mode, narrow)),
  ];
}

function mapData(levels: Record<string, number>, key: string, items: MarkerItem[], mode: ChartMode) {
  const source = mapSource(levels, items, mode);
  return { ...source, chart: { ...source.chart, eqLevels: key } };
}

/* The epicentre map: FusionMaps counties and markers, with shaking rings drawn on an overlay in the map's own units. */

function QuakeMap({
  state,
  focus,
  selected,
  by,
  mode,
  narrow,
  generation,
  onSelect,
}: {
  state: QuakeState;
  focus: Quake | null;
  selected: number | null;
  by: ColourBy;
  mode: ChartMode;
  narrow: boolean;
  generation: number;
  onSelect: (id: number) => void;
}) {
  const chartRef = useRef<MapChart | null>(null);
  const drawn = useRef(new Map<string, string>());
  const levelsKey = useRef("");
  const lastFull = useRef(-99);
  const busySince = useRef<number | null>(null);
  const select = useRef(onSelect);
  const [scale, setScale] = useState<MapScale | null>(null);
  const version = `${mode}-${narrow}-${generation}`;

  useEffect(() => {
    select.current = onSelect;
  });

  const levels = countyLevels(focus, reachKm(focus, state.t));
  const key = levelsKeyOf(levels);

  const events = useMemo(() => {
    const read = (chart: MapChart) => {
      const next = scaleOf(chart);
      setScale((prev) => (next && (!prev || prev.s !== next.s || prev.tx !== next.tx || prev.ty !== next.ty) ? next : prev));
    };
    return {
      renderComplete: (e: { sender: FusionChartInstance }) => {
        const chart = e.sender as MapChart;
        if (chart !== chartRef.current) {
          const json = chart.getJSONData?.();
          drawn.current = new Map((json?.markers?.items ?? []).map((m) => [m.id, markerKey(m)]));
          levelsKey.current = json?.chart?.eqLevels ?? "";
          chartRef.current = chart;
        }
        busySince.current = null;
        read(chart);
      },
      drawComplete: (e: { sender: FusionChartInstance }) => read(e.sender as MapChart),
      resized: (e: { sender: FusionChartInstance }) => read(e.sender as MapChart),
      markerClick: (_e: unknown, args?: unknown) => {
        const id = String((args as { id?: string } | undefined)?.id ?? "").toLowerCase();
        if (id.startsWith("q")) select.current(Number(id.slice(1)));
      },
    };
  }, []);

  useEffect(() => {
    chartRef.current = null;
  }, [version]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.disposed || !chart.addMarker || !chart.updateMarker || !chart.removeMarker) return;
    if (busySince.current !== null && state.tick - busySince.current < 6) return;
    const items = desiredMarkers(state, focus, selected, by, mode, narrow);
    if (key !== levelsKey.current && state.tick - lastFull.current >= 4) {
      levelsKey.current = key;
      lastFull.current = state.tick;
      busySince.current = state.tick;
      drawn.current = new Map(items.map((m) => [m.id, markerKey(m)]));
      chart.setChartData(mapData(levels, key, items, mode), "json");
      return;
    }
    const want = new Set(items.map((m) => m.id));
    for (const id of [...drawn.current.keys()]) {
      if (want.has(id)) continue;
      chart.removeMarker(id);
      drawn.current.delete(id);
    }
    for (const m of items) {
      const k = markerKey(m);
      const had = drawn.current.get(m.id);
      if (had === k) continue;
      if (had === undefined) chart.addMarker(m);
      else chart.updateMarker(m.id, { fillcolor: m.fillcolor, fillalpha: m.fillalpha, bordercolor: m.bordercolor, borderthickness: m.borderthickness, borderalpha: m.borderalpha, tooltext: m.tooltext });
      drawn.current.set(m.id, k);
    }
  });

  const label = focus
    ? `Map of California counties with ${state.quakes.length} recent earthquakes as bubbles sized by magnitude. Rings and county colours show estimated shaking from the selected M${focus.mag.toFixed(1)} quake in ${focus.county} County.`
    : "Map of California counties with recent earthquakes as bubbles sized by magnitude";

  return (
    <div className="relative h-[380px] w-full sm:h-[500px] lg:h-[540px]">
      <LiveChart
        packs={MAP_PACKS}
        map={MAP_ALIAS}
        type={MAP_TYPE}
        label={label}
        className="h-full w-full"
        version={version}
        events={events}
        build={() => mapData(levels, key, desiredMarkers(state, focus, selected, by, mode, narrow), mode)}
      />
      <MapOverlay scale={scale} focus={focus} t={state.t} sequence={state.sequence} mode={mode} narrow={narrow} />
    </div>
  );
}


/**
 * Keeps a chart instance for pushing data on the shared clock. The instance arrives
 * through `onReady`, after its first draw, and a disposed instance is never returned.
 */
function useChart(version: string) {
  const ref = useRef<FusionChartInstance | null>(null);
  const ready = useCallback((chart: FusionChartInstance) => {
    ref.current = chart;
  }, []);
  useEffect(() => {
    ref.current = null;
  }, [version]);
  const get = useCallback(() => (ref.current && !ref.current.disposed ? ref.current : null), []);
  return [get, ready] as const;
}

function headline(s: QuakeState, focus: Quake | null, latest: Quake | null): { title: string; detail: string; tone: Tone } {
  const seq = s.sequence;
  if (seq && s.t - seq.t0 < 3600) {
    const after = seq.count === 1 ? "1 aftershock so far" : `${fmtInt(seq.count)} aftershocks so far`;
    const big = seq.largest ? `, largest M${seq.largest.toFixed(1)}` : "";
    return { title: `M${seq.mag.toFixed(1)} earthquake on the ${seq.fault}`, detail: `Main shock ${ago(s.t - seq.t0)}. ${after}${big}`, tone: "bad" };
  }
  if (focus && focus.mag >= 4 && s.t - focus.t < 900) {
    return { title: `Felt earthquake, M${focus.mag.toFixed(1)}`, detail: `${focus.zone}, ${ago(s.t - focus.t)}`, tone: "warn" };
  }
  return {
    title: "Network quiet",
    detail: latest ? `Latest event M${latest.mag.toFixed(1)}, ${ago(s.t - latest.t)}` : "No events yet",
    tone: "ok",
  };
}

function alertLevel(focus: Quake | null, s: QuakeState): { text: string; tone: Tone } {
  if (!focus || s.t - focus.t > 3600) return { text: "Alert level green", tone: "ok" };
  const peak = Math.max(...s.sites.map((site) => level(mmiAt(focus, site))));
  if (peak >= 8) return { text: "Alert level red", tone: "bad" };
  if (peak >= 7) return { text: "Alert level orange", tone: "bad" };
  if (peak >= 5) return { text: "Alert level yellow", tone: "warn" };
  return { text: "Alert level green", tone: "ok" };
}

export default function EarthquakeWatch() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [running, setRunning] = useState(true);
  const [generation, setGeneration] = useState(0);
  const [s, setS] = useSimulation(() => createQuakes(SEED), step, TICK_MS, running);
  const [scenario, setScenario] = useState<ScenarioId>("hayward");
  const [by, setBy] = useState<ColourBy>("age");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<number | null>(null);

  const chartVersion = `${mode}-${narrow}-${generation}`;
  const [traceChart, traceReady] = useChart(chartVersion);
  const [fcChart, fcReady] = useChart(chartVersion);
  const [grChart, grReady] = useChart(chartVersion);
  const fed = useRef(0);
  const fcKey = useRef("");
  const grDrawn = useRef("");

  const picked = selected === null ? null : (s.quakes.find((q) => q.id === selected) ?? null);
  const focus = picked ?? autoFocus(s);
  const latest = s.quakes[s.quakes.length - 1] ?? null;
  const top = largest(s);
  const fc = forecast(s);
  const seqOn = hasSequence(s.grSeq);
  const gr = seqOn ? grCurve(s.grSeq, true) : grCurve(s.gr);
  const b = gr.b;
  const head = headline(s, focus, latest);
  const alert = alertLevel(focus, s);

  useEffect(() => {
    const chart = traceChart();
    if (!chart) return;
    if (s.tick <= fed.current) {
      fed.current = s.tick;
      return;
    }
    const n = Math.min(TRACE_LEN / SAMPLES, s.tick - fed.current);
    fed.current = s.tick;
    chart.feedData(traceFeed(s.trace.map((tr) => tr.slice(-SAMPLES * n))));
  }, [s.tick, s.trace, traceChart]);

  useEffect(() => {
    const chart = fcChart();
    if (!chart) return;
    const key = `${forecastKey(s)}|${Math.floor(s.tick / 4)}|${chartVersion}`;
    if (key === fcKey.current) return;
    fcKey.current = key;
    chart.setChartData(forecastSource(s, mode, narrow), "json");
  }, [s, mode, narrow, chartVersion, fcChart]);

  useEffect(() => {
    const chart = grChart();
    if (!chart) return;
    const key = `${grKey(s)}|${chartVersion}`;
    if (key === grDrawn.current || s.tick % 4 !== 0) return;
    grDrawn.current = key;
    chart.setChartData(grSource(s.gr, s.grSeq, mode, narrow), "json");
  }, [s, mode, narrow, chartVersion, grChart]);

  const pick = useCallback((id: number) => setSelected((cur) => (cur === id ? null : id)), []);

  const start = () => {
    setSelected(null);
    setS((cur) => simulate(cur, scenario));
    setRunning(true);
  };

  const reset = () => {
    setSelected(null);
    setS(createQuakes(SEED + generation + 1));
    setGeneration((g) => g + 1);
    setRunning(true);
  };

  const toInspect = s.sites.filter((x) => x.status === "inspect").length;
  const crews = s.sites.filter((x) => x.status === "enroute" || x.status === "inspecting").length;
  const damaged = s.sites.filter((x) => x.status === "damage").length;
  const recentRate = s.minutes.slice(-6, -1).reduce((a, n) => a + n, 0) / 5;
  const sc = SCENARIOS[scenario];

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Network status" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="relative mt-1.5 flex size-3 shrink-0" aria-hidden="true">
              {running && head.tone !== "ok" && <span className={cn("absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping", TONE_DOT[head.tone])} />}
              <span className={cn("relative inline-flex size-3 rounded-full", TONE_DOT[head.tone])} />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
                {head.title}
              </p>
              <p className="text-sm text-muted">{head.detail}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={alert.tone}>{alert.text}</Badge>
                <span className="rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Simulated</span>
                <span className="font-mono text-sm tabular-nums text-ink">{clock(s.t)}</span>
                <span className={LABEL}>Local time</span>
                {!running && <Badge tone="info">Paused</Badge>}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2.5 lg:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <span className={LABEL}>Major quake on</span>
              <Segmented
                label="Fault for the simulated major quake"
                value={scenario}
                onChange={setScenario}
                options={SCENARIO_ORDER.map((id) => ({ value: id, label: SCENARIOS[id].label }))}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={start} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-medium text-white transition hover:bg-brand2">
                <Glyph name="quake" />
                Simulate M{sc.mag.toFixed(1)} quake
              </button>
              <button type="button" onClick={reset} className={CONTROL}>
                <Glyph name="reset" />
                Reset
              </button>
              <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
            </div>
          </div>
        </div>
      </section>

      <KpiStrip>
        <Kpi label="Latest event" value={latest ? `M${latest.mag.toFixed(1)}` : "None"} note={latest ? `${ago(s.t - latest.t)}, ${latest.zone}` : undefined} tone={latest ? magTone(latest.mag) : null} />
        <Kpi label="Largest, 24 h" value={top ? `M${top.mag.toFixed(1)}` : "None"} note={top ? `${ago(s.t - top.t)}, ${top.zone}` : undefined} tone={top ? magTone(top.mag) : null} />
        <Kpi label="Events, last hour" value={fmtInt(lastHour(s))} note={`${recentRate.toFixed(1)} per minute lately`} tone={recentRate > 10 ? "warn" : null} />
        <Kpi
          label="Sites to inspect"
          value={String(toInspect)}
          note={[damaged ? `${damaged} with damage` : "", crews ? `${crews} ${crews === 1 ? "crew" : "crews"} out` : ""].filter(Boolean).join(", ") || "No crews out"}
          tone={damaged ? "bad" : toInspect ? "warn" : null}
        />
      </KpiStrip>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-7"
          title="Epicentre map"
          subtitle="Last 24 hours, California"
          aside={
            <Segmented
              label="Colour quakes by"
              value={by}
              onChange={setBy}
              options={[
                { value: "age", label: "Age" },
                { value: "depth", label: "Depth" },
              ]}
            />
          }
          bodyClassName="gap-4 xl:grid xl:grid-cols-[minmax(0,1fr)_150px]"
        >
          <QuakeMap state={s} focus={focus} selected={selected} by={by} mode={mode} narrow={narrow} generation={generation} onSelect={pick} />
          <MapLegend by={by} mode={mode} narrow={narrow} />
        </Panel>

        <Panel
          className="lg:col-span-5"
          title="Events"
          subtitle={focus ? `Selected M${focus.mag.toFixed(1)}, ${selected === null ? "picked automatically" : "picked by you"}` : "Newest first"}
          aside={
            <Segmented
              label="Show events"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "m25", label: "M2.5+" },
                { value: "felt", label: "Felt" },
              ]}
            />
          }
        >
          <div className="relative flex max-h-[440px] min-h-[320px] flex-1 flex-col lg:max-h-none">
            <div className="flex min-h-0 flex-1 flex-col lg:absolute lg:inset-0">
              <EventList quakes={s.quakes} t={s.t} selected={selected} focusId={focus?.id ?? null} filter={filter} onSelect={pick} />
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Critical sites"
          subtitle={focus ? `Shaking from the M${focus.mag.toFixed(1)}, ${focus.zone}` : "Estimated shaking"}
          aside={
            <button type="button" onClick={() => setS((cur) => dispatchAll(cur))} disabled={toInspect === 0} className={CONTROL}>
              <Glyph name="send" />
              Send all crews
            </button>
          }
        >
          <SiteBoard sites={s.sites} t={s.t} focus={focus} onDispatch={(id) => setS((cur) => dispatch(cur, id))} />
        </Panel>

        <Panel className="lg:col-span-4" title="Duty log" subtitle="Newest first">
          <div className="relative flex max-h-[360px] min-h-[280px] flex-1 flex-col lg:max-h-none">
            <div className="flex min-h-0 flex-1 flex-col lg:absolute lg:inset-0">
              <DutyLog log={s.log} />
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Live seismograph" subtitle={`Four stations, last ${TRACE_SECONDS} seconds`}>
        <LiveChart
          packs={TRACE_PACKS}
          type="realtimeline"
          label="Live seismograph traces for four stations. Bursts show earthquake waves arriving, first the P wave and then the stronger S wave."
          className="h-[220px] w-full sm:h-[240px]"
          version={chartVersion}
          build={() => traceSource(s.trace, mode)}
          onReady={traceReady}
        />
        <StationLegend focus={focus} t={s.t} peaks={s.peaks} mode={mode} />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7" title="Aftershock forecast" subtitle={fc.active ? "Omori decay after the main shock" : "No active sequence, background rate"}>
          <div className="mb-3 grid grid-cols-3 gap-2">
            <Stat label="M3+ next hour" value={fmtInt(fc.m3Hour)} note="Expected count" tone={fc.active && fc.m3Hour >= 10 ? "warn" : null} />
            <Stat label="M5+ next 24 h" value={percent(fc.m5Day)} note="Chance of one or more" tone={fc.m5Day >= 0.5 ? "bad" : fc.m5Day >= 0.1 ? "warn" : null} />
            <Stat label="M6+ next 7 days" value={percent(fc.m6Week)} note="Chance of one or more" tone={fc.m6Week >= 0.25 ? "bad" : fc.m6Week >= 0.05 ? "warn" : null} />
          </div>
          <LiveChart
            packs={COMBI_PACKS}
            type="mscombi2d"
            label="Columns of events recorded per minute over the last 15 minutes, with a line for the expected rate that continues 10 minutes ahead"
            className="h-[240px] w-full"
            version={chartVersion}
            build={() => forecastSource(s, mode, narrow)}
            onReady={fcReady}
          />
          <ChartKey
            items={[
              { label: "Recorded per minute", color: FORECAST_COLORS.bar[mode], kind: "bar" },
              { label: fc.active ? "Expected from the aftershock model" : "Expected background rate", color: FORECAST_COLORS.line[mode], kind: "line" },
              { label: "Forecast ahead", color: FORECAST_COLORS.line[mode], kind: "dash" },
            ]}
          />
        </Panel>

        <Panel className="lg:col-span-5" title="Magnitude and frequency" subtitle="Events at or above each magnitude" value={b.toFixed(2)} unit={seqOn ? "b-value, aftershocks" : "b-value"}>
          <LiveChart
            packs={LOG_PACKS}
            type="logmsline"
            label={`Log scale chart of how many earthquakes today reached each magnitude or more, with fitted lines. The ${seqOn ? "aftershock" : "background"} b-value is ${b.toFixed(2)}.`}
            className="h-[300px] w-full"
            version={chartVersion}
            build={() => grSource(s.gr, s.grSeq, mode, narrow)}
            onReady={grReady}
          />
          <ChartKey
            items={[
              { label: "Background", color: GR_COLORS.background[mode], kind: "dot" },
              ...(seqOn ? [{ label: "Main shock and aftershocks", color: GR_COLORS.sequence[mode], kind: "dot" as const }] : []),
              { label: `Fits start where the record is complete, M${gr.mc.toFixed(1)}`, color: (seqOn ? GR_COLORS.sequence : GR_COLORS.background)[mode], kind: "dash" },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}
