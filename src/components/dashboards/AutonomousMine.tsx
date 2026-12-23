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
  StatusBar,
  StatusIcon,
  statusText,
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
  fmtDays,
  PORT_CAPACITY,
  mapStateIndex,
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
  pitSource,
  railSource,
  STATE_COLOR,
  tonnesRows,
  type Selection,
} from "@/components/dashboards/AutonomousMine.charts";
import { Key, Keys, MapLegend, PitSummary, ReplayBar, ShovelDetail, SiteFilter, StockBar, TonnesChart, TruckDetail } from "@/components/dashboards/AutonomousMine.parts";
import { tiles } from "@/components/dashboards/AutonomousMine.view";

const SEED = 8;
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];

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
  const gradePoints = useMemo(() => {
    const list = range === "24h" ? span(96, 15) : range === "1h" ? span(13, 5) : span(25, 5);
    return list.map((p) => ({ t: p.t, v: gradeValue(p, site) }));
  }, [range, span, site]);
  const gradeEvery = range === "24h" ? 360 : range === "1h" ? 30 : 60;
  const kpis = tiles(sim, idx, site, wide, narrow);
  const bridge = bridgeParts(sim, site);
  const healthMax = narrow ? 12 : 20;
  const health = healthTrucks(sim, site, healthMax);
  const flagged = health
    .flatMap((i) =>
      (["eng", "tyre", "vib"] as const).map((key) => ({ i, key, v: sim.trucks[i][key] })),
    )
    .map((x) => ({ ...x, st: scoreStatus(sensorScore(x.key, x.v)) as Status }))
    .filter((x) => x.st !== "normal")
    .sort((a, b) => RANK[b.st] - RANK[a.st])
    .slice(0, 4);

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
  const selKey = sel ? `${sel.kind}${sel.i}` : "-";
  const every = (n: number) => String(Math.floor(at / n));
  const keys = {
    map: `${frame.t}-${pit}-${selKey}`,
    bridge: `${every(15)}-${site}`,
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

    redraw("bridge", base, keys.bridge, () => bridgeSource(bridge, mode, narrow));
    redraw("rail", base, keys.rail, () => railSource(sim, site, mode, narrow));
    redraw("grade", base, keys.grade, () => gradeSource(gradePoints, site, mode, narrow, gradeEvery));
    redraw("health", "health", keys.health, () => healthSource(sim, health, mode));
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

  const lowGrade = MINES.map((_, g) => g).filter((g) => cur.days[g] < DAYS_WATCH);
  const pitConds = conditions(sim, pit).filter((c) => c.mine === pit);
  const mapStates = new Set(sim.trucks.filter((_, i) => TRUCKS[i].mine === pit).map((tr) => mapStateIndex(tr)));
  const beatAt = sim.script ? sim.script.tick : -1;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        label="Operations status"
        status={replay ? "offline" : worst}
        title={headline}
        detail={detail}
        // Important, because `cn` joins classes without merging and the kit's own border comes later in the CSS.
        className={cn(worst === "critical" && !replay && "border-[#e5384c]! dark:border-[#ff5d6c]!")}
      >
        <SiteFilter
          value={site}
          onChange={(v) => {
            setSite(v);
            setSel(null);
          }}
        />
        <TimeControl value={range} onChange={chooseRange} />
        <ScenarioButton playing={playing} progress={scenarioProgress(sim)} duration={SCENARIO_SECONDS} onPlay={play} onStop={stop} label="Play rain scenario" />
      </StatusBar>
      {replay && (
        <ReplayBar
          index={frameIdx}
          max={sim.frames.length - 1}
          label={`${dayClock(at)}, ${Math.round(((sim.frames.length - 1 - frameIdx) / 60) * 10) / 10} h ago`}
          playing={replaying}
          onScrub={(i) => {
            setReplaying(false);
            setCursor(i);
          }}
          onToggle={() => setReplaying((p) => !p)}
        />
      )}
      {(playing || (sim.ended !== null && sim.t - sim.ended < 30)) && (
        <ol aria-label="Scenario steps" className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-2xl border border-line bg-surface px-4 py-3 text-[13px] sm:px-5">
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

      <KpiGrid count={4} oneRow>
        {kpis.map((k) => (
          <KpiTile
            key={k.label}
            label={k.label}
            value={k.value}
            unit={k.unit}
            delta={k.delta}
            spark={k.spark}
            status={k.status}
            // A note on a tile in a normal state only shows when the row is wide enough to keep it beside the change.
            note={k.note && k.status === "normal" ? <span className="hidden @[60rem]:inline">{k.note}</span> : k.note}
          />
        ))}
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Panel
          className="md:col-span-2 xl:col-span-8"
          title={`Pit map, ${MINES[pit].name}`}
          aside={pitConds[0] && <StatusBadge status={pitConds[0].status} label={pitConds[0].text} />}
        >
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
            <div className="min-w-0">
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
              <MapLegend mode={mode} states={mapStates} />
            </div>
            <div className="min-w-0 rounded-xl border border-line p-4">
              {sel?.kind === "truck" ? (
                <TruckDetail sim={sim} i={sel.i} mode={mode} onClose={() => setSel(null)} onShovel={(si) => setSel({ kind: "shovel", i: si })} />
              ) : sel?.kind === "shovel" ? (
                <ShovelDetail sim={sim} si={sel.i} onClose={() => setSel(null)} onReroute={() => doReroute(sel.i)} canAct={!replay} />
              ) : (
                <PitSummary sim={sim} pit={pit} onShovel={(si) => setSel({ kind: "shovel", i: si })} onTruck={(i) => setSel({ kind: "truck", i })} />
              )}
            </div>
          </div>
        </Panel>

        <Panel className="md:col-span-2 xl:col-span-4" title="Alerts" bodyClassName="min-h-0 xl:relative">
          <div className="max-h-[440px] overflow-y-auto pr-1 xl:absolute xl:inset-0 xl:max-h-none" tabIndex={0} aria-label="Alert list">
            <AlertRail alerts={alerts} onSelect={openAlert} empty="No alerts in this view" />
          </div>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-6"
          title="Tonnes against plan"
          subtitle={range === "24h" ? "Last 24 h" : range === "1h" ? "Last hour" : shiftName(at)}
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

        <Panel
          className="md:col-span-2 xl:col-span-6"
          title="Cycle time bridge"
          subtitle="Today against target"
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
          className="md:col-span-2 xl:col-span-7"
          title="Rail network"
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
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-5"
          title="Port stockpiles"
          subtitle="Days of shipping by grade"
          aside={lowGrade.length ? <StatusBadge status="watch" label={`${lowGrade.length} under ${DAYS_WATCH} days`} /> : undefined}
        >
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Stockpiles by grade">
            {MINES.map((m, g) => {
              const days = cur.days[g];
              const nom = nominated(sim, g, at);
              const st: Status = days < DAYS_WATCH ? "watch" : "normal";
              return (
                <li key={m.grade} className={cn("flex min-w-0 flex-col items-center rounded-xl border px-1.5 pb-2 pt-1.5 text-center", site === g ? "border-brand/60 bg-brand/5" : "border-line")}>
                  <span className="text-sm font-medium text-ink">{m.grade}</span>
                  <StockBar
                    label={`${m.grade} stockpile at port, ${Math.round(cur.stock[g] / 1000)} thousand tonnes of ${Math.round(PORT_CAPACITY[g] / 1000)}`}
                    value={cur.stock[g]}
                    max={PORT_CAPACITY[g]}
                    color={st === "watch" ? toneHex("warn", mode) : MINE_COLOR[g][mode]}
                  />
                  <span className={cn("mt-1 inline-flex items-center gap-1 text-[1.75rem] font-light tabular-nums leading-tight", st === "watch" ? statusText("watch") : "text-ink")}>
                    {st === "watch" && <StatusIcon status="watch" className="size-4" />}
                    {fmtDays(days)}
                    <span className="ml-1 text-sm text-muted">days</span>
                  </span>
                  <span className="text-[13px] text-muted">
                    {nom.ships} ships due
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          className="md:col-span-2 xl:col-span-8"
          title="Equipment health"
          subtitle={site === null ? `${health.length} trucks with the highest readings` : `${MINES[site].name} trucks`}
          aside={<span className="text-[13px] text-muted">Click a cell to open its truck</span>}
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
            build={() => healthSource(sim, health, mode)}
            onReady={keep("health", "health", keys.health)}
            events={events.health}
          />
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Flagged sensors">
            {flagged.length === 0 ? (
              <li className="text-sm text-muted">No sensor outside its normal band</li>
            ) : (
              flagged.map((f) => (
                <li key={`${f.i}${f.key}`}>
                  <button type="button" onClick={() => setSel({ kind: "truck", i: f.i })} className="inline-flex min-h-8 items-center gap-2 rounded-lg border border-control-line bg-control px-2.5 py-1 text-sm text-ink transition hover:bg-control-hover">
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
          className="md:col-span-2 xl:col-span-4"
          title="Ore grade"
          subtitle={site === null ? "All mines, blended" : MINES[site].grade}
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
      <p className="text-[13px] text-muted">Simulated: {COMPANY} and its mines, run 30 times faster than real time.</p>
    </div>
  );
}

