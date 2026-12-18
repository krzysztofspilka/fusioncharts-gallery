"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import {
  Badge,
  CONTROL,
  fmtCompact,
  fmtInt,
  Kpi,
  KpiStrip,
  LiveChart,
  mmss,
  Panel,
  PlayPause,
  StatusDot,
  TONE_DOT,
  TONE_SOFT,
  TONE_TEXT,
  useNarrow,
  useSimulation,
  type Tone,
} from "@/components/dashboards/kit";
import { Probe } from "@/components/dashboards/OpsCenter.probe";
import {
  BASE_COST,
  budgetLeft,
  budgetShare,
  canDrain,
  createOps,
  DEGRADED_BELOW,
  diagnose,
  DOWN_BELOW,
  drainRegion,
  exhaustHours,
  fastBurn,
  headline,
  HEAT_TICKS,
  inject,
  MONTH_DAYS,
  P95_TARGET,
  PAGE_BURN,
  QUEUE_BAD,
  QUEUE_WARN,
  REGIONS,
  rollBack,
  ROLLBACK_S,
  SCALE_COST,
  SCALE_NODES,
  SCALE_WARM_S,
  SCENARIOS,
  SERVICES,
  severityOf,
  since,
  SLO_TARGET,
  slowBurn,
  statusOfHealth,
  stepOps,
  TICK_MS,
  TODAY,
  togglePause,
  toggleScale,
  toggleShed,
  type OpsState,
  type ScenarioId,
  type ServiceId,
} from "@/components/dashboards/OpsCenter.sim";
import {
  bulbSource,
  burnSource,
  cpuSource,
  ERROR_SERIES,
  errorsFeed,
  errorsSource,
  HEAT_BANDS,
  heatColor,
  heatSource,
  mapKey,
  mapSource,
  memorySource,
  queueSource,
  regionTone,
  SERIES,
  serviceMapSource,
  tone,
  TRAFFIC_MAX,
  trafficFeed,
  trafficSource,
  valueFeed,
} from "@/components/dashboards/OpsCenter.charts";
import { ActionButton, ActionRow, IncidentSteps, Key, LABEL, LogList, MapChart, Reading, ResetIcon, ScenarioIcon, type Step } from "@/components/dashboards/OpsCenter.parts";

const SEED = 42;
const WIDGETS: Pack[] = ["widgets"];
const POWER: Pack[] = ["powercharts"];
const CHARTS: Pack[] = ["charts"];


type Charts = Record<string, FusionChartInstance | undefined>;

const SEV_TONE: Record<1 | 2 | 3, Tone> = { 1: "bad", 2: "warn", 3: "info" };

const MAP_HEIGHT = 210;

const SCENARIO_ON = "inline-flex h-9 cursor-default items-center gap-1.5 rounded-lg border border-brand bg-brand px-3 text-xs font-medium text-white";

function feed(chart: FusionChartInstance | undefined, message: string) {
  if (chart && !chart.disposed && typeof chart.feedData === "function") chart.feedData(message);
}

function redraw(chart: FusionChartInstance | undefined, source: object) {
  if (chart && !chart.disposed && typeof chart.setChartData === "function") chart.setChartData(source, "json");
}

function band(value: number, warn: number, bad: number): Tone | null {
  return value >= bad ? "bad" : value >= warn ? "warn" : null;
}

function shareText(failed: number): string {
  const share = budgetShare(failed);
  return share < 0.01 ? "under 0.01%" : `${share.toFixed(2)}%`;
}

function hoursText(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${Math.round(hours)} h`;
  return `${Math.round(hours / 24)} days`;
}

function worstService(s: OpsState): number {
  const rank: Record<Tone, number> = { bad: 3, warn: 2, info: 1, ok: 0 };
  let best = 0;
  s.m.services.forEach((st, i) => {
    const b = s.m.services[best];
    if (rank[st.tone] > rank[b.tone] || (rank[st.tone] === rank[b.tone] && st.ratio + st.err * 50 > b.ratio + b.err * 50)) best = i;
  });
  return best;
}

export default function OpsCenter() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [running, setRunning] = useState(true);
  const [epoch, setEpoch] = useState(0);
  const [picked, setPicked] = useState<ServiceId | null>(null);
  const [ops, setOps] = useSimulation(
    () => createOps(SEED, Date.now()),
    (s) => stepOps(s, Date.now()),
    TICK_MS,
    running,
  );
  const charts = useRef<Charts>({});
  const latest = useRef(ops);
  const fed = useRef({ tick: ops.tick, node: "", map: "", burn: "" });
  const version = `${mode}-${narrow}-${epoch}`;

  useEffect(() => {
    latest.current = ops;
  });

  // A new version rebuilds every chart except the heat map and the world map. Forget the old instances so nothing is pushed to them.
  useEffect(() => {
    charts.current = { heat: charts.current.heat, map: charts.current.map };
    fed.current = { ...fed.current, node: "", burn: "" };
  }, [version]);

  // FusionCharts logs SVG errors when a heat map or a map is rebuilt, so those two stay mounted and are restyled in place.
  useEffect(() => {
    redraw(charts.current.heat, heatSource(latest.current, mode, narrow));
    redraw(charts.current.map, mapSource(latest.current, mode));
  }, [mode, narrow, epoch]);

  useEffect(() => {
    const c = charts.current;
    const f = fed.current;
    if (ops.tick !== f.tick) {
      f.tick = ops.tick;
      const last = ops.samples[ops.samples.length - 1];
      feed(c.traffic, trafficFeed(last, mode, narrow));
      feed(c.errors, errorsFeed(last, mode));
      feed(c.cpu, valueFeed(ops.m.cpu));
      feed(c.memory, valueFeed(ops.m.memory));
      feed(c.queue, valueFeed(ops.m.queue));
      ops.m.regions.forEach((r, i) => feed(c[`bulb${i}`], valueFeed(r.health)));
      if (ops.tick % 4 === 0 || ops.tick % HEAT_TICKS === 0) redraw(c.heat, heatSource(ops, mode, narrow));
      const burnKey = `${budgetLeft(ops).toFixed(2)}|${slowBurn(ops).toFixed(2)}`;
      if (ops.tick % 4 === 0 && burnKey !== f.burn) {
        f.burn = burnKey;
        redraw(c.burn, burnSource(ops, mode, narrow));
      }
      const mk = mapKey(ops);
      if (mk !== f.map) {
        if (f.map) redraw(c.map, mapSource(ops, mode));
        f.map = mk;
      }
    }
    const nodeKey = `${picked}|${ops.m.services.map((s) => `${s.tone}${Math.round(s.p95 / 5)}`).join(",")}`;
    const pickedChanged = !f.node.startsWith(`${picked}|`);
    if (nodeKey !== f.node && (ops.tick % 2 === 0 || pickedChanged)) {
      f.node = nodeKey;
      redraw(c.services, serviceMapSource(ops, mode, picked, narrow));
    }
  }, [ops, mode, narrow, picked]);

  const keep = useCallback(
    (name: string) => (chart: FusionChartInstance) => {
      charts.current[name] = chart as FusionChartInstance;
    },
    [],
  );
  const chartOf = useCallback((name: string) => charts.current[name], []);

  const nodeEvents = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_event, args) => {
        const a = args as { id?: string; nodeId?: string } | undefined;
        const id = a?.id ?? a?.nodeId;
        const hit = SERVICES.find((sv) => sv.id === id);
        if (hit) setPicked((p) => (p === hit.id ? null : hit.id));
      },
    }),
    [],
  );

  const act = (fn: (s: OpsState, now: number) => OpsState) => setOps((s) => fn(s, Date.now()));

  const start = (id: ScenarioId) => {
    act((s, now) => inject(s, id, now));
    setRunning(true);
  };

  const reset = () => {
    const fresh = createOps(SEED, Date.now());
    latest.current = fresh;
    setOps(fresh);
    setPicked(null);
    setEpoch((e) => e + 1);
    setRunning(true);
  };

  const m = ops.m;
  const head = headline(ops);
  const advice = diagnose(ops);
  const open = ops.incident;
  const inc = ops.incident ?? ops.last;
  const sev = inc ? severityOf(inc) : null;
  const elapsed = open ? since(ops, open.start) : 0;
  const success = 100 * (1 - m.errRatio);
  const failed = m.e5xx + m.timeouts + m.rejected;
  const burn5 = fastBurn(ops);
  const burn60 = slowBurn(ops);
  const left = budgetLeft(ops);
  const hours = exhaustHours(ops);
  const monthHours = (MONTH_DAYS - TODAY) * 24;
  const healthy = m.regions.filter((r, i) => !ops.drained[i] && r.health >= DEGRADED_BELOW).length;
  const serving = ops.drained.filter((d) => !d).length;
  const worst = worstService(ops);
  const calm = m.services[worst].tone === "ok";
  const focus = picked ? SERVICES.findIndex((sv) => sv.id === picked) : calm ? 0 : worst;
  const fs = m.services[focus];
  const fsv = SERVICES[focus];
  const callers = SERVICES.filter((sv) => sv.deps.includes(fsv.id));
  const labels = ops.samples.map((x) => x.label);
  const suggest = (id: string) => advice.action === id;

  const successTone: Tone | null = success < 99 ? "bad" : success < SLO_TARGET ? "warn" : null;
  const p95Tone = band(m.p95, P95_TARGET, 600);
  const burnTone = band(ops.slo.now, 2, PAGE_BURN);
  const cpuTone = band(m.cpu, 70, 85);
  const memTone = band(m.memory, 75, 90);
  const queueTone = band(m.queue, QUEUE_WARN, QUEUE_BAD);
  const failTone = band(m.errRatio, 0.001, 0.01);

  const steps: Step[] = inc
    ? [
        { name: "Started", at: inc.start, missing: "" },
        { name: "On-call paged", at: inc.detected, missing: inc.mitigated !== null ? "Not needed" : "Waiting" },
        { name: "First action", at: inc.acted, missing: inc.resolved !== null ? "None taken" : "Waiting" },
        { name: "Impact mitigated", at: inc.mitigated, missing: "Pending" },
        { name: "Resolved", at: inc.resolved, missing: "Pending" },
      ]
    : [];

  const rollout = ops.rollout;
  const drainedIds = REGIONS.filter((_, i) => ops.drained[i]).map((r) => r.id);
  const downIds = REGIONS.filter((_, i) => !ops.drained[i] && m.regions[i].health < DOWN_BELOW).map((r) => r.id);

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Platform status" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="relative mt-2 flex size-3 shrink-0" aria-hidden="true">
              {running && head.tone !== "ok" && <span className={cn("absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping", TONE_DOT[head.tone])} />}
              <span className={cn("relative inline-flex size-3 rounded-full", TONE_DOT[head.tone])} />
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight text-ink">
                {open && sev && <Badge tone={SEV_TONE[sev]}>SEV-{sev}</Badge>}
                <span aria-live="polite">{head.title}</span>
              </p>
              <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
              <p className={cn(LABEL, "mt-1.5")}>
                Orbit API, simulated, {TICK_MS} ms tick{!running && ", paused"}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2.5 lg:items-end">
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {open && (
                <p className="mr-1 font-mono text-2xl font-light tabular-nums tracking-tight text-ink">
                  <span className="sr-only">Incident clock </span>
                  {mmss(elapsed)}
                </p>
              )}
              <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
              <button type="button" onClick={reset} className={CONTROL}>
                <ResetIcon />
                Reset
              </button>
            </div>
            <div role="group" aria-label="Inject a failure" className="flex flex-wrap gap-2 lg:justify-end">
              {SCENARIOS.map((sc) => {
                const active = open?.scenario === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => start(sc.id)}
                    disabled={!!open}
                    aria-pressed={active}
                    title={sc.blurb}
                    className={active ? SCENARIO_ON : cn(CONTROL, "disabled:cursor-not-allowed")}
                  >
                    <ScenarioIcon id={sc.id} />
                    {sc.name}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-dim lg:text-right">{open ? "Work the runbook below, or reset to try another failure" : "Inject a failure, then work the runbook below"}</p>
          </div>
        </div>
      </section>

      <KpiStrip className="lg:grid-cols-6 sm:max-lg:[&>:nth-child(5):nth-child(5)]:border-l-0 sm:max-lg:[&>:nth-child(n+5):nth-child(n+5)]:border-t">
        <Kpi label="Success rate" value={success.toFixed(2)} unit="%" note={`SLO ${SLO_TARGET}%`} tone={successTone} />
        <Kpi label="p95 latency" value={fmtInt(m.p95)} unit="ms" note={`Target ${P95_TARGET} ms`} tone={p95Tone} />
        <Kpi label="Burn rate" value={ops.slo.now.toFixed(1)} unit="×" note={`Pages at ${PAGE_BURN}×`} tone={burnTone} />
        <Kpi label="Throughput" value={fmtInt(m.goodput)} unit="req/s" note={m.rejected > 1 ? `${Math.round((m.rejected / m.demand) * 100)}% shed` : `Demand ${fmtCompact(m.demand)}`} />
        <Kpi
          label="Regions"
          value={`${healthy}/${REGIONS.length}`}
          unit="healthy"
          note={downIds.length ? `${downIds[0]} down` : drainedIds.length === 1 ? `${drainedIds[0]} drained` : drainedIds.length ? `${drainedIds.length} drained` : "All serving"}
          tone={healthy === REGIONS.length ? null : healthy < serving ? "bad" : "warn"}
        />
        <Kpi
          label="Run cost"
          value={`$${fmtInt(m.cost)}`}
          unit="/h"
          note={ops.scaled ? `+$${SCALE_COST}/h for extra nodes` : m.cross > 0.01 ? `+$${fmtInt(m.cost - BASE_COST)}/h cross-region traffic` : "Normal fleet"}
          tone={ops.scaled || m.cross > 0.01 ? "info" : null}
        />
      </KpiStrip>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-7"
          title="Service map"
          subtitle="Calls flow left to right"
          aside={
            <p className="text-right text-xs text-muted">
              Likely origin
              <span className={cn("block text-sm font-medium", advice.origin === "None" ? "text-ink" : TONE_TEXT[advice.tone])}>{advice.origin}</span>
            </p>
          }
        >
          <LiveChart
            packs={POWER}
            type="dragnode"
            interactive
            label="Dependency map of eight services. Arrows point from a service to the services it calls and take the colour of the service called"
            className="h-[300px] w-full sm:h-[350px]"
            version={version}
            build={() => serviceMapSource(latest.current, mode, picked, narrow)}
            onReady={keep("services")}
            events={nodeEvents}
          />
          <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4" aria-label="Services">
            {SERVICES.map((sv, i) => {
              const st = m.services[i];
              const on = focus === i;
              return (
                <li key={sv.id}>
                  <button
                    type="button"
                    aria-pressed={picked === sv.id}
                    onClick={() => setPicked((p) => (p === sv.id ? null : sv.id))}
                    className={cn("flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition", on ? "border-brand/60 bg-brand/5" : "border-line hover:border-line-strong")}
                  >
                    <StatusDot tone={st.tone} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-ink">{sv.name}</span>
                      <span className={cn("block text-[11px]", st.tone === "ok" ? "text-dim" : TONE_TEXT[st.tone])}>{st.status}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-dim">{fmtInt(st.p95)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-surface2 p-3 sm:grid-cols-4">
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <p className={LABEL}>{picked ? "Selected" : calm ? "Entry point" : "Most affected"}</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-ink">{fsv.name}</p>
              <p className="truncate text-xs text-dim">{fsv.role}</p>
            </div>
            <Reading label="p95" value={fmtInt(fs.p95)} unit="ms" tone={fs.ratio >= 4 ? "bad" : fs.ratio >= 1.8 ? "warn" : null} />
            <Reading label="Against normal" value={fs.ratio.toFixed(1)} unit="×" />
            <Reading label="Errors" value={(fs.err * 100).toFixed(2)} unit="%" tone={band(fs.err, 0.01, 0.05)} />
            <div className="col-span-2 flex flex-wrap items-center gap-1.5 text-xs text-muted sm:col-span-4">
              <span className={LABEL}>Calls</span>
              {fsv.deps.length ? fsv.deps.map((d) => <ServiceTag key={d} id={d} ops={ops} />) : <span className="text-dim">Nothing, it is a leaf</span>}
              <span className={cn(LABEL, "ml-2")}>Called by</span>
              {callers.length ? callers.map((c) => <ServiceTag key={c.id} id={c.id} ops={ops} />) : <span className="text-dim">Users</span>}
            </div>
          </div>
        </Panel>

        <Panel className="lg:col-span-5" title="Runbook" subtitle="Each action changes the live model">
          <div className={cn("mb-3 flex items-start gap-2.5 rounded-xl p-3", TONE_SOFT[advice.tone])}>
            <StatusDot tone={advice.tone} pulse={advice.action !== null && running} className="mt-1.5" />
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Next step</p>
              <p className="mt-0.5 text-sm text-ink">{advice.text}</p>
            </div>
          </div>
          <ul className="flex flex-col gap-2">
            <ActionRow
              title="Fail over a region"
              effect="Drain a region and DNS moves its users in about 10 s"
              cost="The other regions run hotter and far users wait longer"
              status={drainedIds.length === 1 ? `${drainedIds[0]} drained` : drainedIds.length ? `${drainedIds.length} regions drained` : "All regions serving"}
              statusTone={drainedIds.length ? "info" : null}
              suggested={suggest("drain")}
            >
              {REGIONS.map((reg, i) => (
                <ActionButton
                  key={reg.id}
                  onClick={() => act((s, now) => drainRegion(s, i, now))}
                  pressed={ops.drained[i]}
                  disabled={!canDrain(ops, i)}
                  label={ops.drained[i] ? `Restore ${reg.id}` : `Drain ${reg.id}`}
                  primary={suggest("drain") && advice.region === i}
                >
                  {reg.id}
                </ActionButton>
              ))}
            </ActionRow>
            <ActionRow
              title="Roll back the deploy"
              effect={`Returns checkout to ${ops.release} in about ${ROLLBACK_S} s`}
              cost="The new release is pulled until it is fixed"
              status={rollout ? (rollout.back ? `Rolling back, ${Math.round(rollout.frac * 100)}% of pods left` : `checkout ${rollout.version} on ${Math.round(rollout.frac * 100)}% of pods`) : "No deploy in progress"}
              statusTone={rollout ? (rollout.back ? "info" : "warn") : null}
              suggested={suggest("rollback")}
            >
              <ActionButton onClick={() => act(rollBack)} disabled={!rollout || rollout.back} primary={suggest("rollback")}>
                Roll back
              </ActionButton>
            </ActionRow>
            <ActionRow
              title="Scale out"
              effect={`Boots ${SCALE_NODES} nodes for 60% more capacity in about ${SCALE_WARM_S} s`}
              cost={`Costs $${SCALE_COST}/h and opens more database connections`}
              status={ops.scaled ? (ops.warm < 1 ? `Booting, ready in ${Math.ceil((1 - ops.warm) * SCALE_WARM_S)} s` : `${SCALE_NODES} extra nodes serving`) : ops.warm > 0 ? "Draining extra nodes" : "Normal fleet"}
              statusTone={ops.scaled ? (ops.warm < 1 ? "warn" : "ok") : null}
              suggested={suggest("scale")}
            >
              <ActionButton onClick={() => act(toggleScale)} pressed={ops.scaled} primary={suggest("scale")}>
                {ops.scaled ? "Scale in" : "Scale out"}
              </ActionButton>
            </ActionRow>
            <ActionRow
              title="Shed load"
              effect="Rejects low-priority calls once the fleet passes 85%"
              cost="Rejected users get an error straight away"
              status={ops.shedding ? (ops.shed > 0.005 ? `Shedding ${Math.round(ops.shed * 100)}% of requests` : "Armed, nothing to shed") : "Off"}
              statusTone={ops.shedding ? (ops.shed > 0.005 ? "warn" : "info") : null}
              suggested={suggest("shed")}
            >
              <ActionButton onClick={() => act(toggleShed)} pressed={ops.shedding} primary={suggest("shed")}>
                {ops.shedding ? "Stop shedding" : "Shed load"}
              </ActionButton>
            </ActionRow>
            <ActionRow
              title="Pause batch jobs"
              effect="Stops background workers to free the database"
              cost="The job queue grows until they resume"
              status={ops.paused ? `Paused, ${fmtInt(m.queue)} jobs waiting` : ops.reindex ? `Reindex running${ops.reindex.throttled ? " at half speed" : ""}` : "Workers running"}
              statusTone={ops.paused ? "warn" : ops.reindex ? "info" : null}
              suggested={suggest("pause")}
            >
              <ActionButton onClick={() => act(togglePause)} pressed={ops.paused} primary={suggest("pause")}>
                {ops.paused ? "Resume jobs" : "Pause jobs"}
              </ActionButton>
            </ActionRow>
          </ul>
        </Panel>

        <Panel
          className="lg:col-span-8"
          title="Traffic"
          subtitle="Requests against p95, with change markers"
          aside={
            <div className="flex gap-5">
              <Reading label="Requests" value={fmtInt(m.goodput)} unit="req/s" color={SERIES.rps[mode]} />
              <Reading label="p95" value={fmtInt(m.p95)} unit="ms" tone={p95Tone} color={SERIES.p95[mode]} />
            </div>
          }
        >
          <Probe
            getChart={chartOf}
            name="traffic"
            labels={labels}
            banded={false}
            className="h-[290px] sm:h-[310px]"
            series={[
              { name: "Successful / s", color: SERIES.rps[mode], unit: "", min: 0, max: TRAFFIC_MAX.rps, values: ops.samples.map((x) => x.rps) },
              { name: "p95 latency", color: SERIES.p95[mode], unit: "ms", min: 0, max: TRAFFIC_MAX.p95, values: ops.samples.map((x) => x.p95) },
            ]}
          >
            <LiveChart
              packs={WIDGETS}
              type="realtimelinedy"
              label="Live line chart of successful requests per second against p95 latency over the last 90 seconds, with a marker at each change"
              className="h-full w-full"
              version={version}
              build={() => trafficSource(latest.current, mode, narrow)}
              onReady={keep("traffic")}
            />
          </Probe>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={SERIES.rps[mode]} label="Successful requests / s" line />
            <Key color={SERIES.p95[mode]} label="p95 latency" line />
            <Key color={tone(mode, "warn")} label={`${P95_TARGET} ms target`} line dashed />
            <Key color={tone(mode, "info")} label="Deploy or action" line dashed />
          </ul>
        </Panel>

        <Panel
          className="lg:col-span-4"
          title="Error budget"
          subtitle={`SLO ${SLO_TARGET}% over 30 days`}
          value={left.toFixed(2)}
          unit="% left"
          tone={left < 25 ? "bad" : left < 50 ? "warn" : null}
        >
          <div className="grid grid-cols-3 gap-3">
            <Reading label="Burn now" value={ops.slo.now.toFixed(1)} unit="×" tone={burnTone} />
            <Reading label="5 min" value={burn5.toFixed(1)} unit="×" tone={band(burn5, 6, PAGE_BURN)} />
            <Reading label="1 h" value={burn60.toFixed(1)} unit="×" tone={band(burn60, 2, 6)} />
          </div>
          <LiveChart
            packs={CHARTS}
            type="msline"
            label="Line chart of error budget left over the 30-day window, against the ideal straight burn, with a projection at the current 1 hour burn rate"
            className="mt-2 h-[190px] w-full"
            version={version}
            build={() => burnSource(latest.current, mode, narrow)}
            onReady={keep("burn")}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={SERIES.actual[mode]} label="Budget left" line />
            <Key color={SERIES.ideal[mode]} label="Ideal burn" line dashed />
            <Key color={tone(mode, hours < monthHours ? "bad" : "ok")} label="Projection" line dashed />
          </ul>
          <p className="mt-2 text-xs text-muted">
            {hours < monthHours ? (
              <span className={TONE_TEXT.bad}>At the 1 h burn rate the budget runs out in {hoursText(hours)}</span>
            ) : (
              "At the 1 h burn rate the budget lasts the month"
            )}
          </p>
          {inc && <p className="mt-1 text-xs text-dim">{open ? "This incident has" : "The last incident"} burned {shareText(inc.failed)} of the monthly budget</p>}
        </Panel>

        <Panel className="lg:col-span-7" title="Latency by service" subtitle="p95 against each service's normal, 5 s columns">
          <LiveChart
            packs={POWER}
            type="heatmap"
            label="Heat map of p95 latency for each service over the last 90 seconds, coloured by how many times slower than normal it is"
            className="h-[280px] w-full"
            version="heat"
            build={() => heatSource(latest.current, mode, narrow)}
            onReady={keep("heat")}
          />
          <div className="mt-1 flex items-center gap-2 pl-[74px] font-mono text-[11px] text-dim sm:pl-[82px]" aria-hidden="true">
            <span>90 s ago</span>
            <span className="h-px flex-1 bg-line" />
            <span>Now</span>
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Heat map colours">
            {HEAT_BANDS.map((b, i) => (
              <Key key={b.key} color={heatColor(mode, i)} label={b.label} />
            ))}
          </ul>
        </Panel>

        <Panel
          className="lg:col-span-5"
          title="Regions"
          subtitle="Status of each region"
          value={`${healthy}/${REGIONS.length}`}
          unit="healthy"
          tone={healthy === REGIONS.length ? null : healthy < serving ? "bad" : "warn"}
        >
          <div className="relative">
            <MapChart
              map="world"
              label="World map of the four regions coloured by status, with dashed lines for traffic moved away from a drained region"
              height={MAP_HEIGHT}
              version="map"
              build={() => mapSource(latest.current, mode)}
              onReady={keep("map")}
            />
            <MapLabels shares={ops.routing} narrow={narrow} />
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Region status">
            {REGIONS.map((reg, i) => {
              const r = m.regions[i];
              const t = regionTone(ops, i);
              const down = ops.fault[i] > 0.5;
              const word = ops.drained[i] ? (down ? "Down, drained" : "Drained") : statusOfHealth(r.health);
              return (
                <li key={reg.id} className="flex flex-col items-center gap-1 rounded-xl border border-line bg-surface2 px-2 py-2.5 text-center">
                  <span className={LABEL}>{reg.id}</span>
                  <LiveChart
                    packs={WIDGETS}
                    type="bulb"
                    label={`Status bulb for ${reg.id}`}
                    className="h-16 w-16"
                    version={version}
                    build={() => bulbSource(latest.current.m.regions[i].health, reg.id, mode)}
                    onReady={keep(`bulb${i}`)}
                  />
                  <span className={cn("text-sm font-medium", TONE_TEXT[t])}>{word}</span>
                  <span className="font-mono text-[11px] tabular-nums text-dim">{Math.round(r.share * 100)}% traffic</span>
                  <span className="font-mono text-[11px] tabular-nums text-dim">{down ? "No data" : `CPU ${r.cpu}%`}</span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="Failed requests" subtitle="Per second, by cause" value={fmtInt(failed)} unit="/s" tone={failTone}>
          <Probe
            getChart={chartOf}
            name="errors"
            labels={labels}
            banded
            className="h-[270px]"
            series={ERROR_SERIES.map((e) => ({ name: e.name, color: tone(mode, e.tone), unit: "", min: 0, max: 1, values: ops.samples.map((x) => x[e.key]) }))}
          >
            <LiveChart
              packs={WIDGETS}
              type="realtimestackedcolumn"
              label="Live stacked column chart of failed requests per second, split by cause"
              className="h-full w-full"
              version={version}
              build={() => errorsSource(latest.current, mode, narrow)}
              onReady={keep("errors")}
            />
          </Probe>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            {ERROR_SERIES.map((e) => (
              <Key key={e.key} color={tone(mode, e.tone)} label={e.name} />
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="Fleet capacity" subtitle="Headroom across the fleet">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <Reading label="CPU" value={String(m.cpu)} unit="%" tone={cpuTone} />
              <LiveChart
                packs={WIDGETS}
                type="angulargauge"
                label="Angular gauge of average CPU across the app fleet"
                className="h-[165px] w-full"
                version={version}
                build={() => cpuSource(latest.current, mode)}
                onReady={keep("cpu")}
              />
            </div>
            <div className="min-w-0">
              <Reading label="Job queue" value={fmtInt(m.queue)} unit="jobs" tone={queueTone} />
              <LiveChart
                packs={WIDGETS}
                type="cylinder"
                label="Cylinder gauge of background jobs waiting, with warning lines at 2,500 and 5,000"
                className="mx-auto h-[165px] w-[120px]"
                version={version}
                build={() => queueSource(latest.current, mode)}
                onReady={keep("queue")}
              />
            </div>
          </div>
          <div className="mt-2 border-t border-line pt-3">
            <Reading label="Memory in use" value={String(m.memory)} unit="%" tone={memTone} />
            <LiveChart
              packs={WIDGETS}
              type="hlineargauge"
              label="Linear gauge of memory in use across the app fleet"
              className="h-[66px] w-full"
              version={version}
              build={() => memorySource(latest.current, mode)}
              onReady={keep("memory")}
            />
          </div>
        </Panel>

        <Panel
          className="lg:col-span-4"
          title="Incident"
          subtitle={open ? "Open now" : inc ? "Last one, resolved" : "None open"}
          aside={inc && sev ? <Badge tone={open ? SEV_TONE[sev] : "ok"}>SEV-{sev}</Badge> : undefined}
        >
          {inc ? (
            <>
              <p className="mb-2.5 text-sm font-medium text-ink">{inc.title}</p>
              <IncidentSteps incident={inc} startTime={inc.startTime} steps={steps} open={!!open} />
              <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">
                <Stat label="Failed" value={fmtCompact(inc.failed)} unit="req" />
                <Stat label="Budget" value={budgetShare(inc.failed) < 0.01 ? "<0.01" : budgetShare(inc.failed).toFixed(2)} unit="%" />
                <Stat label="Peak p95" value={fmtInt(inc.peakP95)} unit="ms" />
              </dl>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-line px-3 py-5 text-center">
              <p className="text-sm text-muted">No open incident</p>
              <p className={cn(LABEL, "mt-1")}>Inject a failure to start one</p>
            </div>
          )}
          <p className={cn(LABEL, "mb-1 mt-4")}>Log, newest first</p>
          <LogList log={ops.log} />
        </Panel>
      </div>
    </div>
  );
}

const RIGHT = "translate(9px, -50%)";
const LEFT = "translate(calc(-100% - 9px), -50%)";
const ABOVE = "translate(-50%, calc(-100% - 7px))";
const BELOW = "translate(-50%, 7px)";
const LABEL_SHIFT = [RIGHT, LEFT, ABOVE, BELOW];
const LABEL_SHIFT_NARROW = [RIGHT, ABOVE, ABOVE, BELOW];

/**
 * Region names over the map. FusionCharts marker labels log SVG errors on their first
 * frame, so the names are HTML placed with the same fit-and-centre rule the map uses.
 */
function MapLabels({ shares, narrow }: { shares: number[]; narrow: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 [container-type:size]" aria-hidden="true">
      <div className="absolute inset-0" style={{ "--s": "min(calc(100cqw / 715), calc(100cqh / 405))" } as CSSProperties}>
        {REGIONS.map((reg, i) => (
          <span
            key={reg.id}
            className="absolute whitespace-nowrap rounded bg-surface/70 px-1 font-mono text-[10px] leading-4 text-ink"
            style={{
              left: `calc((100cqw - 715 * var(--s)) / 2 + ${reg.x} * var(--s))`,
              top: `calc((100cqh - 405 * var(--s)) / 2 + ${reg.y} * var(--s))`,
              transform: (narrow ? LABEL_SHIFT_NARROW : LABEL_SHIFT)[i],
            }}
          >
            {reg.id}
            {!narrow && <span className="ml-1 text-dim">{Math.round(shares[i] * 100)}%</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function ServiceTag({ id, ops }: { id: ServiceId; ops: OpsState }) {
  const i = SERVICES.findIndex((sv) => sv.id === id);
  const st = ops.m.services[i];
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] text-ink">
      <StatusDot tone={st.tone} className="size-1.5" />
      {SERVICES[i].name}
      {st.tone !== "ok" && <span className={TONE_TEXT[st.tone]}>{st.status.toLowerCase()}</span>}
    </span>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-0.5 text-base font-light tabular-nums text-ink">
        {value}
        <span className="ml-1 text-xs text-dim">{unit}</span>
      </dd>
    </div>
  );
}
