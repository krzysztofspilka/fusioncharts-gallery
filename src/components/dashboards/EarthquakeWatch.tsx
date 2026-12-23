import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CONTROL, fmtCompact, fmtInt, Kpi, KpiStrip, LiveChart, Panel, PlayPause, Segmented, StatusBar, useNarrow, useReducedMotion, useSimulation, type MapScale, type Status } from "@/components/dashboards/kit";
import { distanceKm, type Fault } from "@/components/dashboards/EarthquakeWatch.geo";
import { mmiAt, V_S } from "@/components/dashboards/EarthquakeWatch.model";
import {
  ago,
  autoFocus,
  clock,
  createReplay,
  faultCounts,
  feltReports,
  hourly,
  largest,
  lastHour,
  latestNotable,
  QUAKES,
  REPLAY_DATE,
  SAMPLES,
  shownQuakes,
  step,
  TICK_MS,
  TRACE_LEN,
  TRACE_SECONDS,
  ZONE,
  type Quake,
  type ReplayState,
} from "@/components/dashboards/EarthquakeWatch.sim";
import { countyShades, GR_COLOR, GR_FIT_COLOR, grSource, HOUR_CLASSES, hourlySource, traceFeed, traceSource, type ColourBy } from "@/components/dashboards/EarthquakeWatch.charts";
import { QuakeMap } from "@/components/dashboards/EarthquakeWatch.map";
import { Callout, ChartKey, EventList, Glyph, LiveLayer, magTone, MapLegend, QuakeTip, StationLegend, type Filter } from "@/components/dashboards/EarthquakeWatch.parts";
import { ScenarioView } from "@/components/dashboards/EarthquakeWatch.scenario";

const SEED = 20250414;
const TRACE_PACKS: Pack[] = ["widgets"];
const CHART_PACKS: Pack[] = ["charts"];
const LOG_PACKS: Pack[] = ["charts", "powercharts"];

type View = "whatif" | "live";
type Speed = "1" | "60" | "600";

/**
 * Keeps a chart instance for pushing data on the shared clock. The instance arrives through `onReady`, after its
 * first draw, and a disposed instance is never returned.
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

function LiveView({ mode, narrow, switcher }: { mode: ChartMode; narrow: boolean; switcher: ReactNode }) {
  const still = useReducedMotion();
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState<Speed>("60");
  const [generation, setGeneration] = useState(0);
  const [s, setS] = useSimulation<ReplayState>(() => createReplay(SEED), (cur) => step(cur, Number(speed)), TICK_MS, running);
  const [by, setBy] = useState<ColourBy>("age");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<number | null>(null);
  const [tip, setTip] = useState<Quake | null>(null);

  const chartVersion = `${mode}-${narrow}-${generation}`;
  const [traceChart, traceReady] = useChart(chartVersion);
  const [hourChart, hourReady] = useChart(chartVersion);
  const [grChart, grReady] = useChart(chartVersion);
  const fed = useRef(0);
  const hourDrawn = useRef("");
  const grDrawn = useRef("");

  const quakes = shownQuakes(s);
  const picked = selected === null ? null : (quakes.find((q) => q.id === selected) ?? null);
  const focus = picked ?? autoFocus(s);
  const notable = latestNotable(s);
  const top = largest(s);
  const hours = hourly(s);
  const hour = Math.min(23, Math.floor(s.t / 3600));
  const recent = lastHour(s);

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
    const chart = hourChart();
    if (!chart) return;
    const key = `${hour}|${hours[hour].count}|${chartVersion}`;
    if (key === hourDrawn.current) return;
    hourDrawn.current = key;
    chart.setChartData(hourlySource(hours, hour, mode, narrow), "json");
  }, [hour, hours, mode, narrow, chartVersion, hourChart]);

  useEffect(() => {
    const chart = grChart();
    if (!chart) return;
    const key = `${s.n}|${chartVersion}`;
    if (key === grDrawn.current || s.tick % 4 !== 0) return;
    grDrawn.current = key;
    chart.setChartData(grSource(quakes.map((q) => q.mag), mode, narrow), "json");
  }, [s.n, s.tick, quakes, mode, narrow, chartVersion, grChart]);

  const pick = useCallback((id: number) => setSelected((cur) => (cur === id ? null : id)), []);

  // Counties fill in as the S wave from the focus quake passes their centre.
  const front = focus ? Math.max(0, s.t - focus.t) * V_S : 0;
  const shadeQuake = focus && focus.mag >= 3.5 ? focus : null;
  const shadeReach = shadeQuake ? Math.floor(front / 25) : -1;
  const shades = useMemo(
    () => (shadeQuake ? countyShades((p) => (distanceKm(shadeQuake, p) > (shadeReach + 1) * 25 ? null : mmiAt(shadeQuake.mag, distanceKm(shadeQuake, p), shadeQuake.depth)), true) : null),
    [shadeQuake, shadeReach],
  );

  const counts = faultCounts(s);
  const faultNote = useCallback(
    (f: Fault) => {
      const n = counts.counts.get(f.index) ?? 0;
      if (!counts.total) return null;
      return n ? `${Math.round((n / counts.total) * 100)}% of today's quakes so far, ${fmtInt(n)} of ${fmtInt(counts.total)}` : "No quakes on it today so far";
    },
    [counts],
  );

  const overlay = useCallback(
    (sc: MapScale) => (
        <LiveLayer
          scale={sc}
          quakes={quakes}
          t={s.t}
          wall={s.wall}
          fresh={s.ringing}
          focus={focus}
          selected={selected}
          by={by}
          mode={mode}
          narrow={narrow}
          still={still}
          onPick={pick}
          onHover={setTip}
        />
    ),
    [quakes, s.t, s.wall, s.ringing, focus, selected, by, mode, narrow, still, pick],
  );

  const restart = () => {
    setSelected(null);
    setS(createReplay(SEED + generation + 1));
    setGeneration((g) => g + 1);
    setRunning(true);
  };

  const headQuake = notable ?? top;
  // The headline follows the strongest quake of the last hour, not the latest small one.
  const lead = autoFocus(s);
  const status: Status = lead && lead.mag >= 4.5 ? "critical" : lead && lead.mag >= 3.5 ? "watch" : "normal";
  const title = lead ? `M${lead.mag.toFixed(1)}, ${lead.place}` : "Network quiet";
  const detail = lead ? `${ago(s.t - lead.t)}. Real data replay, ${REPLAY_DATE}` : `Real data replay, ${REPLAY_DATE}`;

  return (
    <>
      <StatusBar status={status} title={title} detail={detail} meta={`${clock(s.t)} ${ZONE}`} label="Replay status">
        {switcher}
        <Segmented
          label="Replay speed"
          value={speed}
          onChange={setSpeed}
          options={[
            { value: "1", label: "1×" },
            { value: "60", label: "60×" },
            { value: "600", label: "600×" },
          ]}
        />
        <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
        <button type="button" onClick={restart} className={CONTROL}>
          <Glyph name="reset" />
          Restart
        </button>
      </StatusBar>

      <KpiStrip count={4}>
        <Kpi label="Largest so far" value={top ? `M${top.mag.toFixed(1)}` : "None"} note={top ? `${clock(top.t).slice(0, 5)}, ${top.place}` : undefined} tone={top ? magTone(top.mag) : null} />
        <Kpi label="Quakes so far" value={fmtInt(s.n)} note={`Of ${fmtInt(QUAKES.length)} that day, M0.5 or more`} />
        <Kpi label="Last hour" value={fmtInt(recent)} note={lead && lead.mag >= 4 ? `Includes M${lead.mag.toFixed(1)} aftershocks` : "Background rate"} tone={lead && lead.mag >= 4 ? "warn" : null} />
        <Kpi label="Felt reports" value={fmtCompact(feltReports(s))} note="Sent to USGS Did You Feel It?" />
      </KpiStrip>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Epicentre map"
          subtitle={`Real quakes, ${REPLAY_DATE}`}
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
        >
          <QuakeMap
            mode={mode}
            narrow={narrow}
            version={chartVersion}
            shades={shades}
            label={`Map of California with ${s.n} real earthquakes from ${REPLAY_DATE} as bubbles sized by magnitude, over the major faults.${focus ? ` Rings show estimated shaking from the M${focus.mag.toFixed(1)} ${focus.place}.` : ""}`}
            overlay={overlay}
            faultNote={faultNote}
          >
            {(scale) => (
              <>
                {headQuake && <Callout q={headQuake} t={s.t} label={notable ? "Latest notable quake" : "Largest so far today"} />}
                {tip && scale && <QuakeTip q={tip} scale={scale} />}
              </>
            )}
          </QuakeMap>
          <MapLegend view="live" by={by} mode={mode} narrow={narrow} />
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Quakes"
          subtitle={focus ? `Selected M${focus.mag.toFixed(1)}, ${selected === null ? "the strongest lately" : "picked by you"}` : "Newest first"}
          aside={
            <Segmented
              label="Show quakes"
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
          <div className="relative flex max-h-[440px] min-h-[320px] flex-1 flex-col xl:max-h-none">
            <div className="flex min-h-0 flex-1 flex-col xl:absolute xl:inset-0">
              <EventList quakes={quakes} t={s.t} selected={selected} focusId={focus?.id ?? null} filter={filter} onSelect={pick} />
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Live seismograph" subtitle={`Modelled traces, last ${TRACE_SECONDS} seconds`}>
        <LiveChart
          packs={TRACE_PACKS}
          type="realtimeline"
          label="Modelled seismograph traces at four stations. Bursts show the waves of each replayed quake arriving, first the P wave and then the stronger S wave."
          className="h-[240px] w-full"
          version={chartVersion}
          build={() => traceSource(s.trace, mode)}
          onReady={traceReady}
        />
        <StationLegend focus={focus} t={s.t} peaks={s.peaks} mode={mode} />
      </Panel>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel className="xl:col-span-7" title="Quakes per hour" subtitle={`${REPLAY_DATE}, Pacific time`} value={fmtInt(hours[hour].count)} unit="this hour">
          <LiveChart
            packs={CHART_PACKS}
            type="column2d"
            label="Column chart of real earthquakes per hour of the day so far, coloured by the largest quake in each hour"
            className="h-[240px] w-full"
            version={chartVersion}
            build={() => hourlySource(hours, hour, mode, narrow)}
            onReady={hourReady}
          />
          <ChartKey items={HOUR_CLASSES.map((c) => ({ label: c.label, color: c.color[mode], kind: "bar" as const }))} />
        </Panel>

        <Panel className="xl:col-span-5" title="Magnitude and frequency" subtitle="Quakes at or above each magnitude">
          <LiveChart
            packs={LOG_PACKS}
            type="logmsline"
            label="Log scale chart of how many of today's real earthquakes reached each magnitude or more, with a fitted Gutenberg and Richter line"
            className="h-[240px] w-full"
            version={chartVersion}
            build={() => grSource(quakes.map((q) => q.mag), mode, narrow)}
            onReady={grReady}
          />
          <ChartKey
            items={[
              { label: "Recorded today", color: GR_COLOR[mode], kind: "dot" },
              { label: "Gutenberg-Richter fit", color: GR_FIT_COLOR[mode], kind: "dash" },
            ]}
          />
        </Panel>
      </div>

      <p className="text-xs text-dim">
        Quakes from the USGS ComCat catalog, replayed in order. Seismograph traces and shaking rings are modelled.
      </p>
    </>
  );
}

export default function EarthquakeWatch() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [view, setView] = useState<View>("whatif");
  const switcher = (
    <Segmented
      label="View"
      value={view}
      onChange={setView}
      options={[
        { value: "whatif", label: "What if?" },
        { value: "live", label: "Live" },
      ]}
    />
  );
  return <div className="flex flex-col gap-4 sm:gap-5">{view === "whatif" ? <ScenarioView mode={mode} narrow={narrow} switcher={switcher} /> : <LiveView mode={mode} narrow={narrow} switcher={switcher} />}</div>;
}
