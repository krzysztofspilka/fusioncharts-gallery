"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  AlertRail,
  KpiGrid,
  KpiTile,
  LiveChart,
  Panel,
  ScenarioButton,
  StatusBadge,
  StatusIcon,
  TimeControl,
  toneHex,
  useNarrow,
  useSimulation,
  useTick,
  type Alert,
  type Status,
  type TimeRange,
} from "@/components/dashboards/kit";
import { COMPANY, MINES, SHOVELS, TRUCKS } from "@/components/dashboards/AutonomousMine.geo";
import {
  clock,
  conditions,
  createMine,
  dayClock,
  DAYS_WATCH,
  FLEET,
  fmtDays,
  PARTS,
  PORT_CAPACITY,
  reroute,
  type Sample,
  SCENARIO_BEATS,
  SCENARIO_SECONDS,
  SCENARIO_TICKS,
  scenarioProgress,
  scoreStatus,
  sensorScore,
  shiftName,
  shiftStart,
  startScenario,
  step,
  stopScenario,
  TICK_MS,
} from "@/components/dashboards/AutonomousMine.sim";
import {
  bridgeParts,
  bridgeSource,
  CRUSHER_COLOR,
  crusherFeed,
  crushersOf,
  crusherSource,
  cycleRows,
  cycleSource,
  FLEET_COLOR,
  fleetFeed,
  fleetSource,
  gradeSource,
  gradeTarget,
  gradeValue,
  healthSource,
  healthTrucks,
  heatKey,
  ink,
  MINE_COLOR,
  minesOf,
  nominated,
  PART_COLOR,
  payloadBins,
  payloadSource,
  pitSource,
  railSource,
  STATE_COLOR,
  tonnesRows,
  type Selection,
} from "@/components/dashboards/AutonomousMine.charts";
import { Key, Keys, LABEL, MapLegend, PitSummary, ReplayBar, ShovelDetail, SiteFilter, StockBar, TonnesChart, TruckDetail } from "@/components/dashboards/AutonomousMine.parts";
import { tiles } from "@/components/dashboards/AutonomousMine.view";

const SEED = 8;
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];
const WIDGETS: Pack[] = ["widgets"];

interface Entry {
  chart: FusionChartInstance;
  version: string;
  key: string;
  /** Last minute fed to a real-time chart. */
  t: number;
}

type Registry = Record<string, Entry | undefined>;

const RANK: Record<Status, number> = { critical: 3, watch: 2, offline: 1, normal: 0 };

interface DrawnSource {
  dataset?: { data?: { id?: string }[] }[];
}

/** Reads an id from a FusionCharts click: some charts pass it, others only the dataset and point index. */
function idOf(event: { data?: unknown } | undefined, args: unknown, drawn: DrawnSource | null): string {
  const a = ((args ?? event?.data) || {}) as Record<string, unknown>;
  for (const k of ["id", "columnId", "columnid", "colId", "nodeId"]) if (typeof a[k] === "string" && a[k]) return a[k] as string;
  const ds = typeof a.datasetIndex === "number" ? a.datasetIndex : -1;
  const di = typeof a.dataIndex === "number" ? a.dataIndex : typeof a.index === "number" ? a.index : -1;
  return drawn?.dataset?.[ds]?.data?.[di]?.id ?? "";
}

export default function AutonomousMine() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [range, setRange] = useState<TimeRange>("live");
  const [site, setSite] = useState<number | null>(null);
  const [sel, setSel] = useState<Selection | null>(null);
  const [cursor, setCursor] = useState(0);
  const [replaying, setReplaying] = useState(false);
  const replay = range === "replay";
  const [sim, setSim] = useSimulation(() => createMine(SEED), step, TICK_MS, !replay);
  const reg = useRef<Registry>({});
  const built = useRef<Record<string, number>>({});
  const drawnMap = useRef<DrawnSource | null>(null);

  useTick(
    () => {
      if (cursor >= sim.frames.length - 1) setReplaying(false);
      else setCursor(Math.min(sim.frames.length - 1, cursor + 3));
    },
    400,
    replay && replaying,
  );

  const chooseRange = useCallback(
    (r: TimeRange) => {
      setRange(r);
      if (r === "replay") {
        setCursor(Math.max(0, sim.frames.length - 61));
        setReplaying(true);
      } else setReplaying(false);
    },
    [sim.frames.length],
  );

  /* The minute on screen. */

  const frameIdx = replay ? Math.min(cursor, sim.frames.length - 1) : sim.frames.length - 1;
  const frame = sim.frames[frameIdx];
  const at = frame.t;
  const first = sim.samples[0].t;
  const idx = Math.max(0, Math.min(sim.samples.length - 1, at - first));
  const cur = sim.samples[idx];

  const span = useCallback(
    (count: number, every = 1): Sample[] => {
      const out: Sample[] = [];
      for (let k = idx - (count - 1) * every; k <= idx; k += every) if (k >= 0) out.push(sim.samples[k]);
      return out;
    },
    [idx, sim.samples],
  );

  const now = conditions(sim, site);
  const worst: Status = now.reduce<Status>((a, c) => (RANK[c.status] > RANK[a] ? c.status : a), "normal");
  const selMine = sel ? (sel.kind === "truck" ? TRUCKS[sel.i].mine : SHOVELS[sel.i].mine) : null;
  const pit = site ?? selMine ?? now[0]?.mine ?? 0;
  const pitWhy = site !== null ? "" : selMine !== null ? "Showing the pit you picked" : now[0] ? "Showing the pit that needs attention" : "Pick a site to pin the map";

  const headline = replay
    ? `Replay, ${dayClock(at)}`
    : now[0]
      ? now[0].text
      : site === null
        ? "All four pits running to plan"
        : `${MINES[site].name} running to plan`;
  const detail = replay
    ? "Live data is paused while you replay the last 8 hours"
    : now.length > 1
      ? `${now.length - 1} more ${now.length === 2 ? "item needs" : "items need"} attention. See the alerts`
      : now.length === 1
        ? "See the alerts for detail"
        : `${site === null ? TRUCKS.length : TRUCKS.filter((x) => x.mine === site).length} autonomous trucks, ${site === null ? SHOVELS.length : SHOVELS.filter((x) => x.mine === site).length} shovels`;

  /* Panels. */

  const wide = range === "24h";
  const live = range === "live";
  const streamPoints = useMemo(() => (wide ? span(96, 15) : span(60)), [wide, span]);
  const streamEvery = wide ? 180 : 10;
  const gradePoints = useMemo(() => {
    const list = range === "24h" ? span(96, 15) : range === "1h" ? span(13, 5) : span(25, 5);
    return list.map((p) => ({ t: p.t, v: gradeValue(p, site) }));
  }, [range, span, site]);
  const gradeEvery = range === "24h" ? 180 : range === "1h" ? 15 : 30;
  const kpis = tiles(sim, idx, site, wide, narrow);
  const rows = cycleRows(sim, at, site);
  const bridge = bridgeParts(sim, site);
  const bins = payloadBins(sim, at, site);
  const healthMax = narrow ? 16 : 28;
  const health = healthTrucks(sim, site, healthMax);
  const flagged = health
    .flatMap((i) =>
      (["eng", "tyre", "vib"] as const).map((key) => ({ i, key, v: sim.trucks[i][key] })),
    )
    .map((x) => ({ ...x, st: scoreStatus(sensorScore(x.key, x.v)) as Status }))
    .filter((x) => x.st !== "normal")
    .sort((a, b) => RANK[b.st] - RANK[a.st])
    .slice(0, 4);
  const lastHour = useMemo(() => span(60), [span]);

  const tonnesFrom = range === "24h" ? at - 1440 : range === "1h" ? at - 60 : shiftStart(at);
  const tonnesPlanTo = range === "live" || range === "replay" ? shiftStart(at) + 720 : at;
  const tonnesKey = `${range}-${site}-${Math.floor(at / 5)}`;
  const tonnesRowsFn = () => tonnesRows(sim.samples, tonnesFrom, at, site, tonnesPlanTo);

  const alerts: Alert[] = sim.alerts
    .filter((a) => a.t <= at && (site === null || a.mine === null || a.mine === site))
    .slice(0, 14)
    .map((a) => ({ id: a.id, status: a.status, time: clock(a.t), title: a.title, detail: a.detail }));
  const openAlert = (id: string) => {
    const a = sim.alerts.find((x) => x.id === id);
    if (!a) return;
    if (a.mine !== null) setSite(a.mine);
    if (a.truck !== undefined) setSel({ kind: "truck", i: a.truck });
    else if (a.shovel !== undefined) setSel({ kind: "shovel", i: a.shovel });
  };

  /* Versions: a chart is rebuilt when its version changes and redrawn when its key changes. */

  const base = `${mode}-${narrow}`;
  const streamVersion = `${base}-${range}-${site}`;
  const selKey = sel ? `${sel.kind}${sel.i}` : "-";
  const every = (n: number) => String(Math.floor(at / n));
  const keys = {
    map: `${frame.t}-${pit}-${selKey}`,
    fleet: replay || range !== "live" ? `${idx}-${range}` : "",
    cycle: `${every(5)}-${site}`,
    bridge: `${every(15)}-${site}`,
    payload: `${every(5)}-${site}`,
    rail: `${sim.t}-${site}-${sim.trains.filter((x) => x.held).length}`,
    port: every(5),
    grade: `${every(5)}-${range}-${site}`,
    health: `${every(3)}-${site}-${mode}-${narrow}`,
  };

  /** Builds the pit map and remembers what was drawn, so a click can be traced back to a truck. */
  const drawMap = () => {
    const ds = pitSource(sim, frame, pit, mode, narrow, sel);
    drawnMap.current = ds as unknown as DrawnSource;
    return ds;
  };

  const keep = useCallback(
    (name: string, version: string, key: string) => (chart: FusionChartInstance) => {
      reg.current[name] = { chart, version, key, t: built.current[name] ?? 0 };
    },
    [],
  );

  useEffect(() => {
    const r = reg.current;
    const entry = (name: string, version: string) => {
      const e = r[name];
      if (!e || e.version !== version) return null;
      if (e.chart.disposed) {
        r[name] = undefined;
        return null;
      }
      return e;
    };
    const redraw = (name: string, version: string, key: string, make: () => object) => {
      const e = entry(name, version);
      if (!e || e.key === key) return;
      e.chart.setChartData(make(), "json");
      e.key = key;
    };

    redraw("map", base, keys.map, drawMap);

    // Real-time charts stream new minutes when live and are redrawn for the other views.
    for (const name of ["fleet", "crusher"] as const) {
      const e = entry(name, streamVersion);
      if (!e) continue;
      if (live) {
        for (const p of sim.samples.slice(-6)) {
          if (p.t <= e.t) continue;
          e.chart.feedData(name === "fleet" ? fleetFeed(p, site, streamEvery) : crusherFeed(p, site, streamEvery));
          e.t = p.t;
        }
      } else if (e.key !== keys.fleet) {
        e.chart.setChartData(name === "fleet" ? fleetSource(streamPoints, site, mode, narrow, streamEvery) : crusherSource(streamPoints, site, mode, narrow, streamEvery), "json");
        e.key = keys.fleet;
      }
    }

    redraw("cycle", base, keys.cycle, () => cycleSource(rows, mode, narrow));
    redraw("bridge", base, keys.bridge, () => bridgeSource(bridge, mode, narrow));
    redraw("payload", base, keys.payload, () => payloadSource(bins, mode, narrow));
    redraw("rail", base, keys.rail, () => railSource(sim, site, mode, narrow));
    redraw("grade", base, keys.grade, () => gradeSource(gradePoints, site, mode, narrow, gradeEvery));
    redraw("health", "health", keys.health, () => healthSource(sim, health, mode, narrow));
  });

  const events = useMemo<Record<string, FusionRenderProps["events"]>>(
    () => ({
      map: {
        dataplotClick: (e, args) => {
          const id = idOf(e, args, drawnMap.current);
          const [kind, n] = id.split("-");
          if ((kind === "truck" || kind === "shovel") && n !== undefined) setSel((s) => (s && s.kind === kind && s.i === Number(n) ? null : { kind, i: Number(n) }));
        },
      },
      health: {
        dataplotClick: (e, args) => {
          const id = idOf(e, args, null);
          if (id.startsWith("t")) setSel({ kind: "truck", i: Number(id.slice(1)) });
        },
      },
    }),
    [],
  );

  const playing = !!sim.script;
  const play = () => {
    setRange("live");
    setReplaying(false);
    setSite(1);
    setSel(null);
    setSim((s) => startScenario(s));
  };
  const stop = () => setSim((s) => stopScenario(s));
  const doReroute = (si: number) => setSim((s) => reroute(s, si, "Operator"));

  const hour = (n: number) => (wide ? "24 h" : n === 60 ? "last hour" : `${n} min`);
  const crushers = crushersOf(site);
  const lowGrade = MINES.map((_, g) => g).filter((g) => cur.days[g] < DAYS_WATCH);
  const pitConds = conditions(sim, pit).filter((c) => c.mine === pit);
  const speed = playing ? "120 times real time during the scenario" : "30 times real time";
  const beatAt = sim.script ? sim.script.tick : -1;

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Operations status"
        className={cn("rounded-2xl border bg-surface transition-colors", worst === "critical" && !replay ? "border-[#e5384c] [[data-theme=dark]_&]:border-[#ff5d6c]" : "border-line")}
      >
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={replay ? "offline" : worst} label={replay ? "Replay" : undefined} />
              <p className="text-base font-semibold tracking-tight text-ink" aria-live="polite">
                {headline}
              </p>
            </div>
            <p className="mt-1 text-sm text-muted">{detail}</p>
            <p className={cn("mt-1", LABEL)}>
              {COMPANY} remote operations, simulated {dayClock(at)}, {speed}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SiteFilter
              value={site}
              onChange={(v) => {
                setSite(v);
                setSel(null);
              }}
            />
            <TimeControl value={range} onChange={chooseRange} />
            <ScenarioButton playing={playing} progress={scenarioProgress(sim)} duration={SCENARIO_SECONDS} onPlay={play} onStop={stop} label="Play rain scenario" />
          </div>
        </div>
        {(playing || (sim.ended !== null && sim.t - sim.ended < 30)) && (
          <ol aria-label="Scenario steps" className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line px-4 py-2.5 text-xs">
            {SCENARIO_BEATS.map((b, k) => {
              const next = SCENARIO_BEATS[k + 1]?.tick ?? Infinity;
              const done = !playing || beatAt >= next;
              const on = playing && beatAt >= b.tick && beatAt < next;
              return (
                <li key={b.text} className={cn("inline-flex items-center gap-1.5", on ? "font-medium text-ink" : done ? "text-muted" : "text-dim")}>
                  <StatusIcon status={done ? "normal" : on ? "watch" : "offline"} className="size-3" />
                  {b.text}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <KpiGrid count={8}>
        {kpis.map((k) => (
          <KpiTile key={k.label} label={k.label} value={k.value} unit={k.unit} delta={k.delta} spark={k.spark} status={k.status} note={k.note} />
        ))}
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <Panel
          className="md:col-span-2 lg:col-span-8"
          title="Pit map"
          subtitle={replay ? `${MINES[pit].name}, replay at ${clock(at)}` : `${MINES[pit].name}, live every 2 s`}
          aside={
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {pitConds.slice(0, 2).map((c) => (
                <StatusBadge key={c.text} status={c.status} label={c.text} />
              ))}
              {pitConds.length === 0 && <StatusBadge status="normal" label="Running to plan" />}
            </div>
          }
        >
          {replay && (
            <ReplayBar
              index={frameIdx}
              max={sim.frames.length - 1}
              label={`${dayClock(at)}, ${Math.round((sim.frames.length - 1 - frameIdx) / 60 * 10) / 10} h ago`}
              playing={replaying}
              onScrub={(i) => {
                setReplaying(false);
                setCursor(i);
              }}
              onToggle={() => setReplaying((p) => !p)}
            />
          )}
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
            <div className="min-w-0">
              {pitWhy && <p className="mb-1.5 text-xs text-muted">{pitWhy}</p>}
              <LiveChart
                packs={CHARTS}
                type="scatter"
                interactive
                label={`Site map of the ${MINES[pit].name} pit with its haul roads. Every autonomous truck is shaped and coloured by its state. Click a truck or shovel for details`}
                className="h-[280px] w-full sm:h-[400px]"
                version={base}
                build={drawMap}
                onReady={keep("map", base, keys.map)}
                events={events.map}
              />
              <MapLegend mode={mode} />
            </div>
            <div className="min-w-0 rounded-xl border border-line bg-surface2/40 p-3">
              {sel?.kind === "truck" ? (
                <TruckDetail sim={sim} i={sel.i} mode={mode} onClose={() => setSel(null)} onShovel={(si) => setSel({ kind: "shovel", i: si })} />
              ) : sel?.kind === "shovel" ? (
                <ShovelDetail sim={sim} si={sel.i} samples={lastHour} onClose={() => setSel(null)} onReroute={() => doReroute(sel.i)} canAct={!replay} />
              ) : (
                <PitSummary sim={sim} pit={pit} onShovel={(si) => setSel({ kind: "shovel", i: si })} onTruck={(i) => setSel({ kind: "truck", i })} />
              )}
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 lg:col-span-4" title="Alerts" subtitle={replay ? `Up to ${clock(at)}` : "Newest first"} bodyClassName="min-h-0 lg:relative">
          <div className="max-h-[460px] overflow-y-auto pr-1 lg:absolute lg:inset-0 lg:max-h-none" tabIndex={0} aria-label="Alert list">
            <AlertRail alerts={alerts} onSelect={openAlert} empty="No alerts in this view" />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-6"
          title="Tonnes against plan"
          subtitle={range === "24h" ? "Last 24 h by shift, every 5 min" : range === "1h" ? "Last hour, every 5 min" : `${shiftName(at)}, every 5 min`}
          aside={
            <Keys label="Tonnes key" className="max-w-[320px] justify-end">
              {minesOf(site).map((m) => (
                <Key key={m} color={MINE_COLOR[m][mode]} label={MINES[m].name} line />
              ))}
              <Key color={ink(mode)} label="Plan" line dashed />
            </Keys>
          }
        >
          <TonnesChart
            rows={tonnesRowsFn}
            dataKey={tonnesKey}
            mine={site}
            now={range === "live" || range === "replay" ? at : null}
            mode={mode}
            narrow={narrow}
            label={`Line chart of cumulative tonnes moved this shift for ${site === null ? "each mine" : MINES[site].name}, against a dashed plan line`}
          />
        </Panel>

        <Panel className="lg:col-span-6" title="Fleet state" subtitle={live ? "Live, a point a minute" : `Trucks by state, ${hour(60)}`}>
          <Keys label="Fleet state key" className="mb-2">
            {FLEET.map((f, k) => (
              <Key key={f} color={FLEET_COLOR[k][mode]} label={f} />
            ))}
          </Keys>
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedarea"
            label="Stacked area chart of the truck fleet by state, a point a minute"
            className="h-[230px] w-full"
            version={streamVersion}
            build={() => {
              built.current.fleet = streamPoints[streamPoints.length - 1]?.t ?? sim.t;
              return fleetSource(streamPoints, site, mode, narrow, streamEvery);
            }}
            onReady={keep("fleet", streamVersion, keys.fleet)}
          />
        </Panel>

        <Panel className="lg:col-span-6" title="Crusher throughput" subtitle={live ? "Live, a point a minute" : `Tonnes an hour, ${hour(60)}`}>
          <Keys label="Crusher key" className="mb-2">
            {crushers.map(({ c, i }) => (
              <Key key={c.name} color={CRUSHER_COLOR[i][mode]} label={c.name} line />
            ))}
          </Keys>
          <LiveChart
            packs={WIDGETS}
            type="realtimeline"
            label="Line chart of tonnes an hour through each primary crusher, a point a minute"
            className="h-[230px] w-full"
            version={streamVersion}
            build={() => {
              built.current.crusher = streamPoints[streamPoints.length - 1]?.t ?? sim.t;
              return crusherSource(streamPoints, site, mode, narrow, streamEvery);
            }}
            onReady={keep("crusher", streamVersion, keys.fleet)}
          />
        </Panel>

        <Panel className="lg:col-span-6" title="Haul cycle breakdown" subtitle={`${site === null ? "By mine" : "By route"}, last hour, every 5 min`}>
          <Keys label="Cycle phase key" className="mb-2">
            {PARTS.map((p, k) => (
              <Key key={p} color={PART_COLOR[k][mode]} label={p} />
            ))}
          </Keys>
          <LiveChart
            packs={CHARTS}
            type="stackedbar2d"
            label="Stacked bar chart of the average haul cycle split into its five phases"
            className="h-[230px] w-full"
            version={base}
            build={() => cycleSource(rows, mode, narrow)}
            onReady={keep("cycle", base, keys.cycle)}
          />
        </Panel>

        <Panel
          className="lg:col-span-6"
          title="Cycle time bridge"
          subtitle="Today against target, every 15 min"
          value={(bridge.today.reduce((a, b) => a + b, 0)).toFixed(1)}
          unit="min"
          tone={bridge.today.reduce((a, b) => a + b, 0) > bridge.target.reduce((a, b) => a + b, 0) * 1.08 ? "warn" : null}
        >
          <Keys label="Bridge key" className="mb-2">
            <Key color={toneHex("bad", mode)} label="Slower than target" />
            <Key color={toneHex("ok", mode)} label="Faster than target" />
          </Keys>
          <LiveChart
            packs={POWER}
            type="waterfall2d"
            label="Waterfall chart from the target haul cycle to today's average, step by step through each phase"
            className="h-[230px] w-full"
            version={base}
            build={() => bridgeSource(bridge, mode, narrow)}
            onReady={keep("bridge", base, keys.bridge)}
          />
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-6"
          title="Payload distribution"
          subtitle="Loads in the last 2 h, every 5 min"
          value={bins.mean.toFixed(0)}
          unit="t avg"
        >
          <Keys label="Payload key" className="mb-2">
            <Key color={toneHex("warn", mode)} label={`Underload ${bins.under}`} />
            <Key color={STATE_COLOR.loaded[mode]} label="In band" />
            <Key color={toneHex("bad", mode)} label={`Overload ${bins.over}`} />
          </Keys>
          <LiveChart
            packs={CHARTS}
            type="column2d"
            label="Histogram of truck payloads in 4 tonne bins around the 230 tonne nominal, with the underload and overload bands marked"
            className="h-[230px] w-full"
            version={base}
            build={() => payloadSource(bins, mode, narrow)}
            onReady={keep("payload", base, keys.payload)}
          />
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-7"
          title="Rail network"
          subtitle="Trains on 1,700 km of track, every minute"
          aside={
            <Keys label="Rail key" className="justify-end">
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: MINE_COLOR[site ?? 1][mode] }} aria-hidden="true" />
                Loaded
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border-2" style={{ borderColor: MINE_COLOR[site ?? 1][mode] }} aria-hidden="true" />
                Empty
              </li>
              <li className="inline-flex items-center gap-1.5">
                <svg width="11" height="10" viewBox="0 0 11 10" aria-hidden="true">
                  <path d="M5.5 0.5 10.5 9.5H0.5Z" fill={toneHex("warn", mode)} />
                </svg>
                Held
              </li>
            </Keys>
          }
        >
          <LiveChart
            packs={POWER}
            type="dragnode"
            label="Network diagram of the rail line from four mines to two ports, with each train in transit placed on its track and held trains marked"
            className="h-[330px] w-full sm:h-[360px]"
            version={base}
            build={() => railSource(sim, site, mode, narrow)}
            onReady={keep("rail", base, keys.rail)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted" aria-label="Trains by state">
            <li>{sim.trains.filter((x) => x.st === "loaded").length} loaded</li>
            <li>{sim.trains.filter((x) => x.st === "empty").length} empty</li>
            <li>{sim.trains.filter((x) => x.st === "wait" || x.st === "load").length} at load-outs</li>
            <li>{sim.trains.filter((x) => x.st === "unload").length} unloading</li>
            <li>{sim.trains.filter((x) => x.st === "shop").length} in maintenance</li>
            {sim.trains.some((x) => x.held) && (
              <li className="inline-flex items-center gap-1">
                <StatusBadge status="watch" label={`${sim.trains.filter((x) => x.held).length} held`} />
              </li>
            )}
          </ul>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-5"
          title="Port stockpiles"
          subtitle="By grade against ships nominated, every 5 min"
          aside={lowGrade.length ? <StatusBadge status="watch" label={`${lowGrade.length} under ${DAYS_WATCH} days`} /> : undefined}
        >
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Stockpiles by grade">
            {MINES.map((m, g) => {
              const days = cur.days[g];
              const nom = nominated(sim, g, at);
              const st: Status = days < DAYS_WATCH ? "watch" : "normal";
              return (
                <li key={m.grade} className={cn("flex min-w-0 flex-col items-center rounded-xl border px-1.5 pb-2 pt-1.5 text-center", site === g ? "border-brand/60 bg-brand/5" : "border-line")}>
                  <span className="text-xs font-medium text-ink">{m.grade}</span>
                  <StockBar
                    label={`${m.grade} stockpile at port, ${Math.round(cur.stock[g] / 1000)} thousand tonnes of ${Math.round(PORT_CAPACITY[g] / 1000)}`}
                    value={cur.stock[g]}
                    max={PORT_CAPACITY[g]}
                    color={st === "watch" ? toneHex("warn", mode) : MINE_COLOR[g][mode]}
                  />
                  <span className={cn("mt-1 text-lg font-light tabular-nums leading-tight", st === "watch" ? "" : "text-ink")}>
                    {fmtDays(days)}
                    <span className="ml-1 text-xs text-dim">days</span>
                  </span>
                  {st === "watch" ? <StatusBadge status="watch" label="Under 3 days" /> : <span className="text-[11px] text-dim">{Math.round(cur.stock[g] / 1000)} kt</span>}
                  <span className="mt-0.5 text-[11px] text-dim">
                    {nom.ships} ships, {Math.round(nom.tonnes / 1000)} kt due
                  </span>
                  <span className={cn("text-[11px]", cur.stock[g] < nom.tonnes ? "text-muted" : "text-dim")}>Covers {Math.round((cur.stock[g] / Math.max(1, nom.tonnes)) * 100)}%</span>
                  {sim.port.ships[g] > 1 && <span className="text-[11px] text-muted">{sim.port.ships[g]} ships loading</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted">Days of shipping is the stockpile divided by the daily ship rate. Ships due are those nominated for the next 5 days. The fill turns amber under {DAYS_WATCH} days</p>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-8"
          title="Equipment health"
          subtitle={`${site === null ? `${health.length} trucks with the highest readings` : `${MINES[site].name} trucks`}, every 3 min`}
          aside={<span className="text-xs text-muted">Click a cell to open the truck</span>}
        >
          <Keys label="Health colour key" className="mb-2">
            {heatKey(mode).map((k) => (
              <Key key={k.label} color={k.color} label={k.label} />
            ))}
          </Keys>
          <LiveChart
            packs={POWER}
            type="heatmap"
            interactive
            label="Heat map of three sensor readings for each truck, coloured from normal to critical. Click a cell to open the truck"
            className="h-[214px] w-full"
            version="health"
            build={() => healthSource(sim, health, mode, narrow)}
            onReady={keep("health", "health", keys.health)}
            events={events.health}
          />
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Flagged sensors">
            {flagged.length === 0 ? (
              <li className="text-xs text-muted">No sensor outside its normal band</li>
            ) : (
              flagged.map((f) => (
                <li key={`${f.i}${f.key}`}>
                  <button type="button" onClick={() => setSel({ kind: "truck", i: f.i })} className="inline-flex items-center gap-2 rounded-lg border border-line px-2 py-1 text-xs text-ink transition hover:border-line-strong">
                    <StatusBadge status={f.st} />
                    {TRUCKS[f.i].name} {f.key === "eng" ? "engine" : f.key === "tyre" ? "tyre" : "vibration"} {f.key === "vib" ? f.v.toFixed(1) : Math.round(f.v)}
                    {f.key === "eng" ? " °C" : f.key === "tyre" ? " psi" : " mm/s"}
                  </button>
                </li>
              ))
            )}
          </ul>
        </Panel>

        <Panel
          className="md:col-span-2 lg:col-span-4"
          title="Ore grade"
          subtitle={`${site === null ? "All mines, blended" : MINES[site].grade}, every 5 min`}
          value={gradePoints.length ? gradePoints[gradePoints.length - 1].v.toFixed(2) : "-"}
          unit="% Fe"
          tone={gradePoints.length && Math.abs(gradePoints[gradePoints.length - 1].v - gradeTarget(site)) > 0.5 ? "warn" : null}
        >
          <Keys label="Ore grade key" className="mb-2">
            <Key color={STATE_COLOR.loaded[mode]} label={`Target ${gradeTarget(site).toFixed(1)}% band`} />
            <Key color={toneHex("bad", mode)} label="Control limits" line dashed />
          </Keys>
          <LiveChart
            packs={CHARTS}
            type="msline"
            label="Control chart of blended iron content every 5 minutes against the target band and upper and lower limits"
            className="h-[220px] w-full"
            version={base}
            build={() => gradeSource(gradePoints, site, mode, narrow, gradeEvery)}
            onReady={keep("grade", base, keys.grade)}
          />
        </Panel>
      </div>
      <p className="sr-only" aria-live="polite">
        {playing ? `Scenario step ${Math.min(SCENARIO_TICKS, beatAt)} of ${SCENARIO_TICKS}` : ""}
      </p>
    </div>
  );
}

