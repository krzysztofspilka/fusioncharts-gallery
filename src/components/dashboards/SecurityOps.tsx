"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  AlertRail,
  fmtInt,
  KpiGrid,
  KpiTile,
  LiveChart,
  mmss,
  Panel,
  ScenarioButton,
  Segmented,
  StatusBadge,
  StatusIcon,
  statusHex,
  statusText,
  STATUS_LABEL,
  TimeControl,
  useNarrow,
  useSimulation,
  useTick,
  type Delta,
  type TimeRange,
} from "@/components/dashboards/kit";
import { CELLS } from "@/components/dashboards/SecurityOps.attack";
import { COMPANY, COUNTRIES, COVERAGE_TARGET, SEVERITIES, SEVERITY_LABEL, SLA, SOURCES, TIER_LABEL, VULNS, VULN_SLA_DAYS, type SlaSeverity, type Tier } from "@/components/dashboards/SecurityOps.data";
import {
  alertsHourBefore,
  alertsLastHour,
  clock,
  clockS,
  contain,
  COVERAGE,
  createSoc,
  endScenario,
  epsTotal,
  funnel,
  groupsLastHour,
  headline,
  incidentsOf,
  lastPoint,
  QUEUE_WATCH,
  SCENARIO_TICKS,
  sourceHealth,
  startScenario,
  stepSoc,
  thisWeek,
  TICK_MS,
  weekMean,
  type Incident,
  type Soc,
} from "@/components/dashboards/SecurityOps.sim";
import {
  flagged,
  funnelSource,
  ganttSource,
  GAP_COLOR,
  graphSource,
  HATCH_COLOR,
  HEAT_BANDS,
  HEAT_COLORS,
  heatSource,
  incidentHex,
  ingestionFeed,
  ingestionSeries,
  ingestionSource,
  LOAD_BANDS,
  LOAD_COLORS,
  loadSource,
  mapSource,
  ORIGIN_COLORS,
  originStatus,
  radarSource,
  responseRows,
  RESPONSE_SCHEMA,
  responseSource,
  SEVERITY_COLORS,
  severityFeed,
  severitySeries,
  severitySource,
  SOURCE_COLORS,
  TIER_COLORS,
  treemapSource,
  vulnSource,
  type Range,
} from "@/components/dashboards/SecurityOps.charts";
import { Containment, GanttChart, IncidentList, incidentState, Key, KeyList, LABEL, MapChart, Reading, ReplayBar, SourceRows, TechniqueDetail } from "@/components/dashboards/SecurityOps.parts";

const SEED = 7;
const FRAMES_N = 600;
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];
const TREEMAP: Pack[] = ["treemap"];
const TIMESERIES: Pack[] = ["timeseries"];

interface World {
  soc: Soc;
  frames: Soc[];
}

const initWorld = (): World => {
  const soc = createSoc(SEED);
  return { soc, frames: [soc] };
};

const stepWorld = (w: World): World => {
  const soc = stepSoc(w.soc);
  return { soc, frames: [...w.frames, soc].slice(-FRAMES_N) };
};

/** Applies an action to the live state and records it as the latest frame. */
const applyTo = (w: World, fn: (s: Soc) => Soc): World => {
  const soc = fn(w.soc);
  return { soc, frames: [...w.frames.slice(0, -1), soc] };
};

const SEVERITY_OPTIONS: { value: SlaSeverity; label: string }[] = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
];

/** Wall-clock milliseconds, read only from effects. */
const clockMs = () => performance.now();

const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0);

function delta(change: number, digits: number, unit: string, upIsGood: boolean | undefined): Delta {
  const flat = Math.abs(change) < 10 ** -digits / 2;
  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  return { text: `${sign}${Math.abs(change).toFixed(digits)}${unit}`, direction: flat ? "flat" : change > 0 ? "up" : "down", good: upIsGood === undefined || flat ? undefined : change > 0 === upIsGood };
}

type Charts = Record<string, FusionChartInstance | undefined>;

interface Spec {
  name: string;
  key: string;
  build: () => object;
  /** Pushes the newest point instead of redrawing, when the chart already shows everything before it. */
  feed?: (prevKey: string | undefined) => string | null;
}

export default function SecurityOps() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<Range>("live");
  const replaying = range === "replay";
  const [world, setWorld] = useSimulation(initWorld, stepWorld, TICK_MS, !replaying);
  const [cursor, setCursor] = useState(0);
  const [replayOn, setReplayOn] = useState(false);
  const [pickedCell, setPickedCell] = useState<number | null>(null);
  const [pickedIncident, setPickedIncident] = useState<string | null>(null);
  const [pickedNode, setPickedNode] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [sev, setSev] = useState<SlaSeverity>("critical");
  const [heroWidth, heroRef] = useWidth();

  const frames = world.frames;
  const index = Math.min(cursor, frames.length - 1);
  const view = replaying ? frames[index] : world.soc;
  const live = world.soc;

  useTick(
    () => {
      if (index >= frames.length - 1) setReplayOn(false);
      else setCursor(index + 1);
    },
    250,
    replaying && replayOn,
  );

  const chooseRange = (next: TimeRange) => {
    if (next === "replay" && !replaying) {
      const start = frames.findIndex((f) => f.scenario !== null);
      setCursor(start >= 0 ? start : 0);
      setReplayOn(true);
    }
    setRange(next);
  };

  /* ------------------------------------------------------------ derived */

  const incidents = useMemo(() => incidentsOf(view), [view]);
  const autoIncident = incidents.find((i) => i.scenario && i.closed === null) ?? [...incidents].reverse().find((i) => i.closed === null && i.contained === null) ?? incidents[incidents.length - 1];
  const incident = incidents.find((i) => i.id === pickedIncident) ?? autoIncident;
  const highlight = useMemo(() => new Set(incident.cells), [incident.cells]);
  const head = headline(view);
  const pinned = head.status === "critical";
  const health = sourceHealth(view);
  const blind = health.findIndex((h) => h < 0.5);
  const last = lastPoint(view);
  const eps = epsTotal(last);
  const hourAgo = view.minutes.length ? epsTotal(view.minutes[0]) : eps;
  const critOpen = incidents.filter((i) => i.severity === "critical" && i.closed === null).length;
  const critConfirmed = incidents.some((i) => i.severity === "critical" && i.confirmed !== null && i.contained === null && i.closed === null);
  const alertsHour = alertsLastHour(view);
  const alertsBefore = alertsHourBefore(view);
  const week = thisWeek(view);
  const lastWeek = view.weeks[view.weeks.length - 2];
  const mttd = weekMean(week, "mttd");
  const mttr = weekMean(week, "mttr");
  const fp = view.fp * 100;
  const fpBefore = view.minutes.length ? view.minutes[0].fp * 100 : fp;
  const queue = Math.round(view.queue);
  const queueBefore = view.minutes.length ? Math.round(view.minutes[0].queue) : queue;
  const f = funnel(view);
  const groupCounts = groupsLastHour(view);
  const hottest = useMemo(() => {
    let best = 0;
    view.cells.forEach((v, i) => {
      if (v > view.cells[best]) best = i;
    });
    return best;
  }, [view.cells]);
  const latestIncidentCell = incident.scenario && incident.closed === null ? incident.tasks[incident.tasks.length - 1]?.cell : undefined;
  const cell = pickedCell ?? latestIncidentCell ?? hottest;
  const hatch = Math.max(3, Math.min(16, Math.floor(Math.max(760, heroWidth) / 14 / 7.2)));
  const compact = Math.max(760, heroWidth) / 14 < 84;
  const scenario = live.scenario;

  /* ------------------------------------------------------------ sparklines for the time range */

  const sparks = useMemo(() => sparkSeries(view, range), [view, range]);

  /* ------------------------------------------------------------ chart plumbing */

  const charts = useRef<Charts>({});
  const fed = useRef<Record<string, string>>({});
  /** When each chart was last handed new data. FusionCharts retries data sent mid-draw, and the retry throws if the chart is disposed. */
  const busy = useRef<Record<string, number>>({});
  const version = `${mode}-${narrow}`;

  const streamRange: Range = replaying ? "replay" : range;
  const stream = view.stream;
  const prevPoint = stream[stream.length - 2];
  const buckets = view.buckets;
  const ganttKey = incidentKey(incident, view.t);
  const graphKey = `${incident.id}|${incident.nodes.map((n) => `${n.id}${n.role}${view.contained[n.id] ?? ""}`).join(",")}|${incident.links.length}|${pickedNode}`;

  const specs: Spec[] = [
    {
      name: "heat",
      key: `${mode}|${Math.floor(view.t / 60)}|${incident.id}|${incident.cells.length}|${pickedCell}|${hatch}|${compact}|${view.tick < 2 ? view.tick : ""}`,
      build: () => heatSource(view, mode, highlight, pickedCell, hatch, compact),
    },
    {
      name: "ingest",
      key: `${streamRange}|${streamRange === "1h" ? view.minutes[view.minutes.length - 1]?.t : streamRange === "24h" ? buckets[buckets.length - 1]?.t : last.t}`,
      build: () => ingestionSource(view, streamRange === "replay" ? "live" : streamRange, mode, narrow),
      feed: (prev) => (streamRange === "live" && prevPoint && prev === `live|${prevPoint.t}` ? ingestionFeed(last, prevPoint) : null),
    },
    {
      name: "sev",
      key: `${streamRange}|${buckets[buckets.length - 1]?.t}`,
      build: () => severitySource(view, streamRange === "24h" ? "24h" : "live", mode, narrow),
      feed: (prev) => (streamRange === "live" && buckets.length > 1 && prev === `live|${buckets[buckets.length - 2].t}` ? severityFeed(buckets[buckets.length - 1], view.buckets.length) : null),
    },
    { name: "funnel", key: `${Math.floor(view.t / 60)}|${f.incidents}|${f.confirmed}`, build: () => funnelSource(f, mode, narrow) },
    { name: "map", key: `${mode}|${Math.floor(view.t / 60)}|${flagged(view)}`, build: () => mapSource(view, mode) },
    { name: "tree", key: `${mode}|${narrow}|${Math.floor(view.t / 300)}|${view.scenario ? Math.floor(view.t / 120) : ""}`, build: () => treemapSource(groupCounts, mode, narrow) },
    { name: "graph", key: graphKey, build: () => graphSource(incident, view.contained, mode, narrow, pickedNode) },
    { name: "load", key: `${mode}|${narrow}|${Math.floor(view.t / 300)}|${view.load.hour}`, build: () => loadSource(view, mode, narrow) },
  ];
  // Push changes into the charts that are drawn. React never diffs chart data.
  useEffect(() => {
    for (const spec of specs) {
      const chart = charts.current[spec.name] as (FusionChartInstance) | undefined;
      if (!chart || chart.disposed) continue;
      const prev = fed.current[spec.name];
      if (prev === spec.key) continue;
      const message = spec.feed?.(prev);
      if (message) chart.feedData(message);
      else {
        const since = busy.current[spec.name];
        if (since !== undefined && clockMs() - since < 4000) continue;
        busy.current[spec.name] = clockMs();
        chart.setJSONData(spec.build());
      }
      fed.current[spec.name] = spec.key;
    }
  });

  /** Builds a chart from this render's state. Once drawn, the next update pass brings it up to date. */
  const builder = (name: string) => () => specs.find((x) => x.name === name)!.build();
  const drop = useCallback(
    (name: string) => () => {
      charts.current[name] = undefined;
    },
    [],
  );
  const keep = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      charts.current[name] = chart;
      delete fed.current[name];
      delete busy.current[name];
      chart.addEventListener?.("renderComplete", () => {
        if (charts.current[name] === chart) delete busy.current[name];
      });
    },
    [],
  );

  const heatEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { rowId?: string; columnId?: string; rowid?: string; columnid?: string } | undefined;
        const row = Number((a?.rowId ?? a?.rowid ?? "").slice(1));
        const col = Number((a?.columnId ?? a?.columnid ?? "").slice(1));
        const i = CELLS.findIndex((c) => c.row === row && c.tactic === col);
        if (i >= 0) setPickedCell((p) => (p === i ? null : i));
      },
    }),
    [],
  );

  const graphEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const a = args as { id?: string; nodeId?: string } | undefined;
        const id = a?.id ?? a?.nodeId;
        if (id) setPickedNode((p) => (p === id ? null : id));
      },
    }),
    [],
  );

  /* ------------------------------------------------------------ actions */

  const play = () => {
    setRange("live");
    setPickedIncident(null);
    setPickedCell(null);
    setPickedNode(null);
    setConfirming(null);
    setWorld((w) => applyTo(w, startScenario));
  };
  const stop = () => setWorld((w) => applyTo(w, endScenario));
  const confirmContain = (id: string) => {
    setConfirming(null);
    setWorld((w) => applyTo(w, (s) => contain(s, id)));
  };
  const selectAlert = (id: string) => {
    const item = view.rail.find((a) => a.id === id);
    if (!item) return;
    if (item.incident && incidents.some((i) => i.id === item.incident)) setPickedIncident(item.incident);
    if (item.cell !== undefined) setPickedCell(item.cell);
  };

  /* ------------------------------------------------------------ panels */

  const heatLegend = (
    <KeyList label="Heat map colours">
      <Key color={GAP_COLOR[mode]} hatch={HATCH_COLOR[mode]} label="No detection" />
      {HEAT_BANDS.map((b, i) => (
        <Key key={b.label} color={HEAT_COLORS[mode][i]} label={b.label} />
      ))}
      <Key color={incidentHex(mode)} label={`Seen in ${incident.id}`} />
    </KeyList>
  );

  const incidentPanels = [
    <Panel
      key="incidents"
      className="md:col-span-2 lg:col-span-3"
      title="Incidents today"
      subtitle="Select one to load its timeline and graph"
      aside={pinned ? <StatusBadge status="critical" label="Pinned" /> : undefined}
    >
      <IncidentList incidents={incidents} selected={incident.id} onSelect={(id) => setPickedIncident(id)} now={view.t} />
    </Panel>,
    <Panel
      key="timeline"
      className="md:col-span-2 lg:col-span-5"
      title="Active incident timeline"
      subtitle={`${incident.id}, ${incident.title.toLowerCase()}`}
      aside={<IncidentClock incident={incident} now={view.t} />}
    >
      <GanttChart
        label={`Gantt chart of the attack steps in ${incident.id}, with a star where each step was detected and a diamond for each response action`}
        height={40 + incident.rows.length * (narrow ? 34 : 52)}
        version={`${version}-${ganttKey}`}
        build={(width) => ganttSource(incident, view.t, mode, narrow, width)}
      />
      <KeyList label="Timeline key">
        <Key color={mode === "dark" ? "#8a6cff" : "#6d4bff"} label="Attack step" />
        <Key color={mode === "dark" ? "#4a5163" : "#b8bfcc"} label="Not detected" />
        <Key color={statusHex("watch", mode)} shape="star" label="Detected" />
        <Key color={statusHex("normal", mode)} shape="diamond" label="Contained" />
      </KeyList>
    </Panel>,
    <Panel key="graph" className="md:col-span-2 lg:col-span-4" title="Lateral movement" subtitle={`Hosts and accounts in ${incident.id}`}>
      <div className="relative">
        <LiveChart
          packs={POWER}
          type="dragnode"
          interactive
          label={`Graph of the hosts and accounts the attacker touched in ${incident.id}. Arrows show the direction of movement`}
          className="h-[300px] w-full sm:h-[320px]"
          version={version}
          build={builder("graph")}
          onChart={drop("graph")}
          onReady={keep("graph")}
          events={graphEvents}
        />
        {!incident.nodes.length && (
          <p className="absolute inset-0 grid place-items-center rounded-xl border border-dashed border-line bg-surface text-sm text-muted">No hosts or accounts touched yet</p>
        )}
      </div>
      <KeyList label="Graph key">
        <Key color={statusHex("critical", mode)} label="Compromised" />
        <Key color={statusHex("watch", mode)} label="Touched" />
        <Key color={statusHex("normal", mode)} label="Blocked" line dashed />
        <Key color={statusHex("offline", mode)} label="Contained" />
      </KeyList>
      <p className={cn(LABEL, "mb-2 mt-4")}>Containment</p>
      <Containment
        incident={incident}
        contained={view.contained}
        confirming={confirming}
        onAsk={setConfirming}
        onCancel={() => setConfirming(null)}
        onConfirm={confirmContain}
        disabled={replaying}
      />
    </Panel>,
  ];

  const main = [
          <Panel
            key="hero"
            className="md:col-span-2 lg:col-span-8"
            title="ATT&CK techniques"
            subtitle="Alerts today by tactic and technique, refreshed every minute"
            aside={
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <Reading label="Priority coverage" value={`${COVERAGE.overall.toFixed(0)}%`} />
                <Reading label="All techniques" value={`${COVERAGE.all.toFixed(0)}%`} />
                <Reading label="Hit today" value={String(view.cells.filter((v) => v > 0).length)} unit="cells" />
              </div>
            }
          >
            <div ref={heroRef} className="-mx-1 overflow-x-auto px-1 pb-1" tabIndex={0} role="region" aria-label="ATT&CK heat map, scrolls sideways on small screens">
              <div className="min-w-[560px]">
                <LiveChart
                  packs={POWER}
                  type="heatmap"
                  interactive
                  label="Heat map of MITRE ATT&CK tactics as columns and their techniques as cells. Colour shows alerts today. Hatched cells have no detection. Red cells were seen in the selected incident. Select a cell for its detections"
                  className="h-[440px] w-full"
                  build={builder("heat")}
                  onChart={drop("heat")}
                  onReady={keep("heat")}
                  events={heatEvents}
                />
              </div>
            </div>
            {heatLegend}
            <div className="mt-3">
              <TechniqueDetail
                cell={cell}
                alerts={view.cells[cell]}
                sourceHealth={health}
                incident={incident}
                picked={pickedCell !== null}
              heading={pickedCell !== null ? "Selected technique" : latestIncidentCell !== undefined ? `Latest step in ${incident.id}` : "Most active technique"}
                onClear={() => setPickedCell(null)}
              />
            </div>
          </Panel>,
          <Panel key="rail" className="md:col-span-2 lg:col-span-4" title="Alerts" subtitle="Newest first, select one to open it" bodyClassName="min-h-0">
            <div className="relative min-h-[420px] flex-1 lg:min-h-[520px]">
              <div className="absolute inset-0 overflow-y-auto overscroll-contain pr-1" tabIndex={0} role="region" aria-label="Alert list">
                <AlertRail
                  alerts={view.rail.slice(0, 24).map((a) => ({ id: a.id, status: a.status, time: clock(a.t), title: a.title, detail: a.detail }))}
                  onSelect={selectAlert}
                />
              </div>
            </div>
          </Panel>,
          <Panel
            key="ingest"
            className="md:col-span-2 lg:col-span-5"
            title="Ingestion"
            subtitle={ingestionSeries(view, streamRange === "replay" ? "live" : streamRange).caption}
            value={`${(eps / 1000).toFixed(1)}k`}
            unit="events / s"
            tone={blind >= 0 ? "warn" : null}
          >
            <LiveChart
              packs={WIDGETS}
              type="realtimestackedarea"
              label="Live stacked area chart of events ingested per second, split by log source"
              className="h-[230px] w-full"
              version={`${version}-${streamRange}`}
              build={builder("ingest")}
              onChart={drop("ingest")}
              onReady={keep("ingest")}
            />
            <SourceRows eps={last.eps} health={health} colors={SOURCE_COLORS[mode]} />
          </Panel>,
          <Panel key="sev" className="lg:col-span-4" title="Alerts by severity" subtitle={streamRange === "24h" ? "Per hour, last 24 h" : "Per 5 min, last hour"} value={fmtInt(alertsHour)} unit="last hour">
            <LiveChart
              packs={WIDGETS}
              type="realtimestackedcolumn"
              label="Live stacked column chart of alerts by severity"
              className="h-[230px] w-full"
              version={`${version}-${streamRange === "24h" ? "24h" : "live"}`}
              build={builder("sev")}
              onChart={drop("sev")}
              onReady={keep("sev")}
            />
            <KeyList label="Severity key">
              {SEVERITIES.map((s, i) => (
                <Key key={s} color={SEVERITY_COLORS[mode][i]} label={`${SEVERITY_LABEL[s]} ${severitySeries(view, "live").cols.reduce((a, c) => a + c.sev[i], 0)}`} />
              ))}
            </KeyList>
          </Panel>,
          <Panel key="funnel" className="lg:col-span-3" title="Alert funnel" subtitle="Today, width on a log scale">
            <LiveChart
              packs={WIDGETS}
              type="funnel"
              label={`Funnel of today's security data, from ${(f.events / 1e9).toFixed(2)} billion events down to ${f.confirmed} confirmed true positives`}
              className="h-[230px] w-full"
              version={version}
              build={builder("funnel")}
              onChart={drop("funnel")}
              onReady={keep("funnel")}
            />
            <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-1">
              <Reading label="Events per alert" value={fmtCompactPlain(f.events / Math.max(1, f.alerts))} />
              <Reading label="Alerts per incident" value={fmtInt(f.alerts / Math.max(1, f.incidents))} />
            </div>
          </Panel>,
  ];

  const rest = [
    <Panel key="origins" className="md:col-span-2 lg:col-span-5" title="Attack origins" subtitle="Blocked and suspicious connections, last hour">
      <MapChart
        map="world"
        label="World map of blocked and suspicious connections by source country. Marker size shows blocked connections"
        height={narrow ? 190 : 290}
        build={builder("map")}
        onChart={drop("map")}
        onReady={keep("map")}
      />
      <KeyList label="Map key">
        <Key color={ORIGIN_COLORS[mode]} shape="circle" label="Normal" />
        <Key color={statusHex("watch", mode)} shape="circle" label="Watch, 60 or more suspicious" />
        <Key color={statusHex("critical", mode)} shape="circle" label="Source of an open incident" />
        <Key color={mode === "dark" ? "#e8ebf2" : "#14161d"} shape="triangle" label="Head office" />
      </KeyList>
      <OriginTable soc={view} />
    </Panel>,
          <Panel key="tree" className="lg:col-span-4" title="Targeted assets" subtitle="Alerts in the last hour by asset group">
            <LiveChart
              packs={TREEMAP}
              type="treemap"
              label="Treemap of asset groups sized by alerts in the last hour and coloured by business criticality"
              className="h-[300px] w-full lg:h-[460px]"
                            build={builder("tree")}
              onChart={drop("tree")}
              onReady={keep("tree")}
            />
            <KeyList label="Criticality key">
              {([1, 2, 3] as Tier[]).map((t) => (
                <Key key={t} color={TIER_COLORS[mode][t]} label={TIER_LABEL[t]} />
              ))}
            </KeyList>
          </Panel>,
          <Panel key="radar" className="lg:col-span-3" title="Detection coverage by tactic" subtitle="Priority techniques with a working detection" value={`${COVERAGE.overall.toFixed(0)}%`}>
            <LiveChart
              packs={POWER}
              type="radar"
              label={`Radar chart of the share of priority techniques with a working detection in each of the 14 tactics, against an ${COVERAGE_TARGET}% target`}
              className="h-[300px] w-full"
              version={version}
              build={() => radarSource(mode, narrow)}
            />
            <KeyList label="Radar key">
              <Key color={mode === "dark" ? "#8a6cff" : "#6d4bff"} label="Covered" />
              <Key color={mode === "dark" ? "#9098aa" : "#5a6175"} label={`Target ${COVERAGE_TARGET}%`} line dashed />
            </KeyList>
            <WeakestTactics />
          </Panel>,
          <Panel
            key="response"
            className="md:col-span-2 lg:col-span-5"
            title="Response times"
            subtitle="Weekly mean in minutes against target"
            aside={<Segmented label="Severity" options={SEVERITY_OPTIONS} value={sev} onChange={setSev} />}
          >
            <ResponseTimes soc={view} sev={sev} mode={mode} narrow={narrow} />
            <KeyList label="Response times key">
              <Key color={mode === "dark" ? "#28d9c5" : "#0fa596"} label="Time to detect" line />
              <Key color={mode === "dark" ? "#8a6cff" : "#6d4bff"} label="Time to respond" line />
              <Key color={statusHex("watch", mode)} label="Target" line dashed />
            </KeyList>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Reading label="Detect this week" value={week.mttd[sev].toFixed(1)} unit="min" status={week.mttd[sev] > SLA.detect[sev] ? "watch" : null} />
              <Reading label="Respond this week" value={fmtInt(week.mttr[sev])} unit="min" status={week.mttr[sev] > SLA.respond[sev] ? "watch" : null} />
            </div>
          </Panel>,
          <Panel key="load" className="lg:col-span-4" title="Analyst load" subtitle="Open cases per analyst by hour, 3 shifts">
            <LiveChart
              packs={POWER}
              type="heatmap"
              label="Heat map of open cases held by each of 30 analysts for every hour of the last day. Blank cells are off shift"
              className="h-[390px] w-full"
              build={builder("load")}
              onChart={drop("load")}
              onReady={keep("load")}
            />
            <KeyList label="Analyst load key">
              {LOAD_BANDS.map((b, i) => (
                <Key key={b.label} color={LOAD_COLORS[mode][i]} label={`${b.label} cases`} />
              ))}
            </KeyList>
          </Panel>,
          <Panel key="vuln" className="lg:col-span-3" title="Vulnerability exposure" subtitle="Open findings by age" value={fmtInt(VULN_TOTAL)}>
            <LiveChart
              packs={CHARTS}
              type="stackedcolumn2d"
              label="Stacked column chart of open vulnerabilities by severity in four age bands"
              className="h-[250px] w-full"
              version={version}
              build={() => vulnSource(mode, narrow)}
            />
            <KeyList label="Severity key">
              {SEVERITIES.map((s, i) => (
                <Key key={s} color={SEVERITY_COLORS[mode][i]} label={SEVERITY_LABEL[s]} />
              ))}
            </KeyList>
            <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-1">
              <Reading label={`Critical over ${VULN_SLA_DAYS.critical} days`} value={String(CRIT_LATE)} status="critical" />
              <Reading label={`High over ${VULN_SLA_DAYS.high} days`} value={fmtInt(HIGH_LATE)} status="watch" />
            </div>
          </Panel>,
  ];

  const kpis = (
    <KpiGrid count={8}>
      <KpiTile
        label={narrow ? "Events / s" : "Events / s ingested"}
        value={fmtInt(eps)}
        delta={delta(pct(eps, hourAgo), 1, "%", undefined)}
        spark={sparks.eps}
        status={blind >= 0 ? "watch" : undefined}
        note={blind >= 0 ? `${SOURCES[blind].name} feed down` : narrow ? undefined : "vs an hour ago"}
      />
      <KpiTile
        label="Critical open"
        value={String(critOpen)}
        unit={critOpen === 1 ? "incident" : "incidents"}
        delta={critOpen ? { text: critConfirmed ? "Confirmed" : "In triage", direction: "up", good: false } : { text: "None open", direction: "flat" }}
        spark={sparks.crit}
        status={critConfirmed ? "critical" : critOpen ? "watch" : undefined}
      />
      <KpiTile label="Alerts last hour" value={fmtInt(alertsHour)} delta={delta(pct(alertsHour, alertsBefore), 0, "%", false)} spark={sparks.alerts} note={narrow ? undefined : "vs the hour before"} />
      <KpiTile label={narrow ? "Time to detect" : "Mean time to detect"} value={mttd.toFixed(1)} unit="min" delta={delta(mttd - weekMean(lastWeek, "mttd"), 1, " min", false)} spark={view.weeks.slice(-12).map((w) => weekMean(w, "mttd"))} note={narrow ? undefined : "vs last week"} />
      <KpiTile
        label={narrow ? "Time to respond" : "Mean time to respond"}
        value={fmtInt(mttr)}
        unit="min"
        delta={delta(mttr - weekMean(lastWeek, "mttr"), 0, " min", false)}
        spark={view.weeks.slice(-12).map((w) => weekMean(w, "mttr"))}
        status={view.breach ? "watch" : undefined}
        note={view.breach ? `${view.breach.id} past target` : narrow ? undefined : "vs last week"}
      />
      <KpiTile
        label="Priority coverage"
        value={COVERAGE.overall.toFixed(0)}
        unit="%"
        delta={{ text: "+4 pts", direction: "up", good: true }}
        spark={COVERAGE_TREND}
        note={narrow ? undefined : "in 90 days"}
      />
      <KpiTile label={narrow ? "False positives" : "False positive rate"} value={fp.toFixed(1)} unit="%" delta={delta(fp - fpBefore, 1, " pts", false)} spark={sparks.fp} note={narrow ? undefined : "vs an hour ago"} />
      <KpiTile
        label="Analyst queue"
        value={String(queue)}
        unit="alerts"
        delta={delta(queue - queueBefore, 0, "", false)}
        note={queue > QUEUE_WATCH ? "Above 50" : narrow ? undefined : "vs an hour ago"}
        spark={sparks.queue}
        status={queue > QUEUE_WATCH ? "watch" : undefined}
      />
    </KpiGrid>
  );

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Security operations status" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <StatusIcon status={head.status} className="mt-1 size-5" />
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-semibold tracking-tight text-ink">
                <span className={cn("text-sm font-semibold uppercase tracking-[0.1em]", statusText(head.status))}>{STATUS_LABEL[head.status]}</span>
                <span aria-live="polite">{head.title}</span>
              </p>
              <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
              <p className={cn(LABEL, "mt-1.5")}>
                <span>
                  {COMPANY} {view.scenario ? "scenario" : "feed"}, simulated at {view.scenario ? "40×" : "5×"} speed
                </span>
                <span className="ml-3 tabular-nums text-muted">{clockS(view.t)}</span>
                {replaying && <span className="ml-3">Replay</span>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TimeControl value={range} onChange={chooseRange} />
            <ScenarioButton playing={scenario !== null} progress={scenario ? scenario.tick / SCENARIO_TICKS : 0} onPlay={play} onStop={stop} />
          </div>
        </div>
      </section>

      {replaying && (
        <ReplayBar
          index={index}
          count={frames.length}
          time={view.t}
          playing={replayOn}
          onToggle={() => {
            if (!replayOn && index >= frames.length - 1) setCursor(0);
            setReplayOn((p) => !p);
          }}
          onSeek={(i) => {
            setCursor(i);
            setReplayOn(false);
          }}
          onLive={() => chooseRange("live")}
          from={frames[0].t}
          to={frames[frames.length - 1].t}
        />
      )}

      {kpis}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">{pinned ? [...incidentPanels, ...main, ...rest] : [...main, ...incidentPanels, ...rest]}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- helpers */

const VULN_TOTAL = VULNS.reduce((a, b) => a + b.counts.reduce((x, y) => x + y, 0), 0);
const CRIT_LATE = VULNS.slice(1).reduce((a, b) => a + b.counts[0], 0);
const HIGH_LATE = VULNS.slice(2).reduce((a, b) => a + b.counts[1], 0);
const COVERAGE_TREND = [58, 59, 61, 61, 63, 64, 66, 66, 68, 69, 70, Math.round(COVERAGE.overall)];

function fmtCompactPlain(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} million`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} thousand`;
  return fmtInt(n);
}

function incidentKey(inc: Incident, t: number): string {
  const open = inc.closed === null && inc.contained === null;
  return `${inc.id}|${inc.tasks.length}|${inc.tasks.filter((k) => k.end === null).length}|${inc.marks.length}|${inc.contained}|${inc.closed}|${open ? Math.floor(t / 30) : ""}`;
}

function sparkSeries(s: Soc, range: Range) {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  if (range === "24h") {
    const b = s.buckets;
    return { eps: b.map((x) => sum(x.eps)), alerts: b.map((x) => sum(x.sev)), crit: b.map((x) => x.crit), fp: b.map((x) => x.fp), queue: b.map((x) => x.queue) };
  }
  if (range === "1h") {
    const m = s.minutes;
    return { eps: m.map((x) => sum(x.eps)), alerts: m.map((x) => sum(x.sev)), crit: m.map((x) => x.crit), fp: m.map((x) => x.fp), queue: m.map((x) => x.queue) };
  }
  const m = s.minutes.slice(-15);
  return { eps: s.stream.map((p) => sum(p.eps)), alerts: m.map((x) => sum(x.sev)), crit: m.map((x) => x.crit), fp: m.map((x) => x.fp), queue: m.map((x) => x.queue) };
}

function useWidth(): [number, (el: HTMLDivElement | null) => void] {
  const [width, setWidth] = useState(1100);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.current.observe(el);
  }, []);
  return [width, ref];
}

function IncidentClock({ incident, now }: { incident: Incident; now: number }) {
  const st = incidentState(incident);
  const end = incident.contained ?? incident.closed ?? now;
  const running = incident.contained === null && incident.closed === null;
  return (
    <div className="text-right">
      <p className={LABEL}>{running ? "Response clock" : "Time to contain"}</p>
      <p className={cn("mt-0.5 font-mono text-2xl font-light tabular-nums leading-none", running ? statusText(st.status) : "text-ink")}>{mmss(Math.max(0, end - incident.detected))}</p>
    </div>
  );
}

function OriginTable({ soc }: { soc: Soc }) {
  const rows = COUNTRIES.map((c, i) => ({ c, i, blocked: soc.origins.blocked[i], suspicious: soc.origins.suspicious[i], status: originStatus(soc, i) }))
    .sort((a, b) => b.blocked - a.blocked)
    .slice(0, 6);
  return (
    <table className="mt-3 w-full text-xs">
      <caption className="sr-only">Top source countries in the last hour</caption>
      <thead>
        <tr className="text-left">
          <th className={cn(LABEL, "pb-1 font-normal")}>Country</th>
          <th className={cn(LABEL, "pb-1 text-right font-normal")}>Blocked</th>
          <th className={cn(LABEL, "pb-1 text-right font-normal")}>Suspicious</th>
          <th className={cn(LABEL, "pb-1 text-right font-normal")}>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.c.id} className="border-t border-line">
            <td className="py-1.5 text-ink">{r.c.name}</td>
            <td className="py-1.5 text-right font-mono tabular-nums text-muted">{fmtInt(r.blocked)}</td>
            <td className="py-1.5 text-right font-mono tabular-nums text-muted">{fmtInt(r.suspicious)}</td>
            <td className="py-1.5 text-right">
              <StatusBadge status={r.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function WeakestTactics() {
  const names = ["Recon", "Resources", "Initial access", "Execution", "Persistence", "Privilege", "Evasion", "Credentials", "Discovery", "Lateral", "Collection", "Command", "Exfiltration", "Impact"];
  const weakest = COVERAGE.byTactic
    .map((v, i) => ({ v, i }))
    .filter(({ i }) => i > 1)
    .sort((a, b) => a.v - b.v)
    .slice(0, 2);
  return (
    <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-1">
      {weakest.map(({ v, i }) => (
        <Reading key={i} label={names[i]} value={`${v.toFixed(0)}%`} status="watch" />
      ))}
    </div>
  );
}

const ResponseTimes = memo(function ResponseTimes({ soc, sev, mode, narrow }: { soc: Soc; sev: SlaSeverity; mode: ChartMode; narrow: boolean }) {
  const w = soc.weeks[soc.weeks.length - 1];
  const key = `${mode}|${sev}|${narrow}|${w.n[sev]}|${w.mttr[sev].toFixed(1)}|${w.mttd[sev].toFixed(1)}`;
  const rows = useMemo(() => responseRows(soc, sev), [soc, sev]);
  const [snap, setSnap] = useState<{ key: string; table: unknown } | null>(null);
  useEffect(() => {
    let active = true;
    makeDataTable(rows, RESPONSE_SCHEMA).then((table) => {
      if (active) setSnap({ key, table });
    });
    return () => {
      active = false;
    };
    // The table only changes when this week's numbers for the chosen severity change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const ds = useMemo(() => (snap && snap.key === key ? responseSource(snap.table, sev, mode, narrow) : null), [snap, key, sev, mode, narrow]);
  return (
    <div role="img" aria-label={`Line charts of weekly mean time to detect and time to respond for ${sev} cases over 26 weeks, each against its target`} className="h-[300px]">
      {ds ? <FusionRender key={key} packs={TIMESERIES} type="timeseries" width="100%" height="100%" dataFormat="json" dataSource={ds} /> : <div className="h-full animate-pulse rounded-lg bg-surface2" aria-hidden="true" />}
    </div>
  );
});

