"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { fmtCompact, fmtInt, Kpi, KpiStrip, LiveChart, mmss, Panel, PlayPause, Segmented, StatusDot, useNarrow, useSimulation, type Tone } from "@/components/dashboards/kit";
import {
  approvalOf,
  BIN,
  createNet,
  DOWN_ISSUER,
  effectOf,
  ISSUERS,
  issuerStatus,
  acquirerStatus,
  lastSample,
  LEVERS,
  NETWORK,
  REASONS,
  setLever,
  setScenario,
  setThreshold,
  stepNet,
  tail,
  TARGET,
  THRESHOLDS,
  TICK_MS,
  tradeoff,
  windowOf,
  ACQUIRERS,
  type LeverId,
  type Net,
  type Sample,
  type Scenario,
} from "@/components/dashboards/PaymentsFraud.sim";
import {
  BULLETS,
  C,
  declinesFeed,
  declinesSource,
  heatSource,
  REASON_COLORS,
  scoreSource,
  streamFeed,
  streamSource,
  tradeoffSource,
  type BulletSpec,
} from "@/components/dashboards/PaymentsFraud.charts";
import { AlertLog, HealthTable, Key, LABEL, LeverRow, MiniBullet, Reading } from "@/components/dashboards/PaymentsFraud.parts";

const SEED = 11;
const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];
const POWER: Pack[] = ["powercharts"];

const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "testing", label: "Card testing" },
  { value: "outage", label: "Issuer outage" },
];

const THRESHOLD_OPTIONS = THRESHOLDS.map((t) => ({ value: String(t), label: String(t) }));

type Charts = Record<string, FusionChartInstance | undefined>;

interface Status {
  title: string;
  detail: string;
  tone: Tone;
}

function statusOf(net: Net): Status {
  const elapsed = `${mmss(net.tick - net.scenarioTick)} in`;
  const bank = ISSUERS[DOWN_ISSUER].name;
  if (net.scenario === "testing") {
    if (net.attack >= 0.1) return { title: `Card-testing attack on BIN ${BIN}`, detail: `${fmtInt(net.exposedTotal)} cards confirmed live, ${elapsed}`, tone: "bad" };
    if (net.flags.testSeen) return { title: "Card testing contained", detail: `The bot is probing without approvals, ${elapsed}`, tone: "warn" };
    return { title: "Unusual traffic on one merchant", detail: `Small online payments rising, ${elapsed}`, tone: "warn" };
  }
  if (net.scenario === "outage") {
    if (net.traffic.down <= 0.5) return { title: `${bank} slowing down`, detail: `Timeouts climbing, ${elapsed}`, tone: "warn" };
    if (net.levers.standIn) return { title: `${bank} on stand-in`, detail: `$${fmtCompact(net.standInTotal)} approved on its behalf, ${elapsed}`, tone: "warn" };
    return { title: `${bank} not responding`, detail: `Its cardholders are being declined, ${elapsed}`, tone: "bad" };
  }
  if (net.attack > 0.02 || net.traffic.down > 0) return { title: "Recovering", detail: "Traffic settling back to normal", tone: "warn" };
  return { title: "All systems normal", detail: `${NETWORK}, simulated`, tone: "ok" };
}

function activityOf(id: LeverId, on: boolean, last: Sample, down: boolean): string | undefined {
  const perMin = (v: number) => fmtInt(v * 60);
  switch (id) {
    case "threeDS":
      return on ? `${perMin(last.hits.challenged)} payments challenged a minute` : undefined;
    case "velocity":
      return on ? `Tight setting stops ${perMin(last.hits.velocity)} a minute` : `Standard setting stops ${perMin(last.hits.velocity)} a minute`;
    case "binBlock":
      return on ? `${perMin(last.hits.bin)} payments blocked a minute` : undefined;
    case "standIn":
      if (!down) return on ? "Ready for the next outage" : undefined;
      return on ? `${perMin(last.hits.standIn)} approved a minute on its behalf` : "Its cardholders are being declined";
  }
}

const tpsTone = (v: number): Tone | null => (v >= 5500 ? "bad" : v >= 4500 ? "warn" : null);
const approvalTone = (v: number): Tone | null => (v < 90 ? "bad" : v < TARGET.approval ? "warn" : null);
const fraudTone = (v: number): Tone | null => (v >= 12 ? "bad" : v > TARGET.fraudBps ? "warn" : null);
const goodTone = (pct: number): Tone | null => (pct >= 0.5 ? "bad" : pct > TARGET.goodPct ? "warn" : null);

export default function PaymentsFraud() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [running, setRunning] = useState(true);
  const [net, setNet] = useSimulation(() => createNet(SEED, Date.now()), stepNet, TICK_MS, running);
  const charts = useRef<Charts>({});
  const latest = useRef(net);
  const fed = useRef(net.tick);
  const seenLevers = useRef(net.levers);
  const seenView = useRef(`${mode}-${narrow}`);
  const version = `${mode}-${narrow}`;

  // A chart is fed only once FusionCharts has drawn it. While a rebuild is in flight the slot is empty,
  // so a tick never lands on a disposed or half-built instance.
  const drop = useCallback((name: string) => {
    charts.current[name] = undefined;
  }, []);
  const keep = useCallback((name: string, chart: FusionChartInstance) => {
    charts.current[name] = chart;
  }, []);

  // Push each new second straight into the chart instances. React never diffs the chart data.
  useEffect(() => {
    latest.current = net;
    const c = charts.current;
    const fresh = net.tick > fed.current;
    const moved = net.levers !== seenLevers.current;
    const view = `${mode}-${narrow}`;
    const restyled = view !== seenView.current;
    seenView.current = view;
    // The heat map is restyled in place. Remounting it on a theme switch makes FusionCharts draw a
    // throwaway instance at zero height, which logs an SVG transform error.
    if (restyled) c.heat?.setJSONData(heatSource(net, mode, narrow));
    if (!fresh && !moved) return;
    seenLevers.current = net.levers;
    if (fresh) {
      fed.current = net.tick;
      const last = lastSample(net);
      c.stream?.feedData(streamFeed(last, mode, narrow));
      c.declines?.feedData(declinesFeed(last, mode, narrow));
    }
    if (moved || net.tick % 2 === 0) {
      c.score?.setJSONData(scoreSource(net, mode, narrow));
      c.heat?.setJSONData(heatSource(net, mode, narrow));
      c.tradeoff?.setJSONData(tradeoffSource(tradeoff(net.traffic, net.levers), net.levers.threshold, mode, narrow));
    }
  }, [net, mode, narrow]);

  const pickThreshold = useCallback((t: number) => setNet((s) => setThreshold(s, t)), [setNet]);
  const tradeoffEvents = useMemo(
    () => ({
      dataplotClick: (event: { data?: unknown }, args?: unknown) => {
        const data = (args ?? event.data) as { dataIndex?: number } | undefined;
        const t = typeof data?.dataIndex === "number" ? THRESHOLDS[data.dataIndex] : undefined;
        if (t) pickThreshold(t);
      },
    }),
    [pickThreshold],
  );

  const last = lastSample(net);
  const w = windowOf(net);
  const status = statusOf(net);
  const approval = approvalOf(last);
  const down = net.traffic.down > 0.5;
  const effects = LEVERS.map((l) => effectOf(net.traffic, net.levers, l.id));
  const points = tradeoff(net.traffic, net.levers);
  const point = points.find((p) => p.threshold === net.levers.threshold) ?? points[0];
  const fraudCrowd = net.traffic.fraud + net.traffic.test;
  const fraudOver = fraudCrowd > 0 ? ((net.traffic.fraud * tail.fraud(net.levers.threshold) + net.traffic.test * tail.test(net.levers.threshold)) / fraudCrowd) * 100 : 0;
  const genuineOver = net.traffic.genuine * tail.genuine(net.levers.threshold) * 60;
  const issuerStatuses = ISSUERS.map((_, i) => issuerStatus(net, i));
  const acquirerStatuses = ACQUIRERS.map((_, i) => acquirerStatus(net, i));
  const declineTotal = last.reasons.reduce((a, b) => a + b, 0);

  const bullet = (spec: BulletSpec, value: number, label: string) => <MiniBullet {...spec} value={value} label={label} />;

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Network status" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <StatusDot tone={status.tone} pulse={running && status.tone !== "ok"} className="mt-2.5 size-2.5" />
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
                {status.title}
              </p>
              <p className={LABEL}>
                {status.detail}
                {!running && ", paused"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented label="Scenario" options={SCENARIOS} value={net.scenario} onChange={(v) => setNet((s) => setScenario(s, v))} />
            <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
          </div>
        </div>
      </section>

      <KpiStrip>
        <Kpi
          label="Transactions"
          value={fmtInt(last.attempts)}
          unit="/ s"
          tone={tpsTone(last.attempts)}
          note={
            <>
              <span>Capacity alert at 5,500</span>
              {bullet(BULLETS.tps, last.attempts, `${fmtInt(last.attempts)} transactions a second against a capacity alert at 5,500`)}
            </>
          }
        />
        <Kpi
          label="Approval rate"
          value={approval.toFixed(1)}
          unit="%"
          tone={approvalTone(approval)}
          note={
            <>
              <span>Target {TARGET.approval}%</span>
              {bullet(BULLETS.approval, approval, `Approval rate ${approval.toFixed(1)}% against a ${TARGET.approval}% target`)}
            </>
          }
        />
        <Kpi
          label="Fraud rate"
          value={w.fraudBps.toFixed(1)}
          unit="bps"
          tone={fraudTone(w.fraudBps)}
          note={
            <>
              <span>Target under {TARGET.fraudBps} bps of value</span>
              {bullet(BULLETS.fraud, w.fraudBps, `Fraud rate ${w.fraudBps.toFixed(1)} basis points against a target under ${TARGET.fraudBps}`)}
            </>
          }
        />
        <Kpi
          label="Good customers declined"
          value={fmtInt(w.goodPerMin)}
          unit="/ min"
          tone={goodTone(w.goodPct)}
          note={
            <>
              <span>Target under {TARGET.goodPct}% of genuine</span>
              {bullet(BULLETS.good, w.goodPct, `${w.goodPct.toFixed(2)}% of genuine payments declined against a target under ${TARGET.goodPct}%`)}
            </>
          }
        />
      </KpiStrip>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Transactions and approval rate"
          subtitle="Every second, last minute"
          aside={
            <div className="flex gap-5">
              <Reading color={C.tps[mode]} label="Transactions" value={fmtInt(last.attempts)} unit="/ s" />
              <Reading color={C.approval[mode]} label="Approval" value={approval.toFixed(1)} unit="%" tone={approvalTone(approval)} />
            </div>
          }
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimelinedy"
            label="Live line chart of transactions per second, with the approval rate on a second axis, over the last minute"
            className="h-[260px] w-full sm:h-[330px] lg:h-auto lg:min-h-[330px] lg:flex-1"
            version={version}
            build={() => streamSource(latest.current, mode, narrow)}
            onChart={() => drop("stream")}
            onReady={(chart) => keep("stream", chart)}
          />
        </Panel>

        <Panel className="lg:col-span-4" title="Actions" subtitle="Live price of each rule per minute">
          <ul className="flex flex-col gap-2">
            {LEVERS.map((l, i) => (
              <LeverRow
                key={l.id}
                title={l.title}
                detail={l.detail(net.levers)}
                on={net.levers[l.id]}
                onToggle={() => setNet((s) => setLever(s, l.id, !s.levers[l.id]))}
                effect={effects[i]}
                activity={activityOf(l.id, net.levers[l.id], last, down)}
              />
            ))}
          </ul>
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Fraud score distribution"
          subtitle="Last minute, log scale"
          aside={
            <div className="flex gap-5">
              <Reading color={C.genuine[mode]} label="Genuine over the line" value={fmtInt(genuineOver)} unit="/ min" />
              <Reading color={C.fraud[mode]} label="Fraud over the line" value={fraudOver.toFixed(0)} unit="%" />
            </div>
          }
        >
          <LiveChart
            packs={POWER}
            type="logmscolumn2d"
            label={`Column chart on a log scale of payments by fraud score for genuine customers and fraud, with the block threshold at ${net.levers.threshold}`}
            className="h-[240px] w-full sm:h-[260px] lg:h-auto lg:min-h-[260px] lg:flex-1"
            version={version}
            build={() => scoreSource(latest.current, mode, narrow)}
            onChart={() => drop("score")}
            onReady={(chart) => keep("score", chart)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Chart key">
            <Key color={C.genuine[mode]} label="Genuine" />
            <Key color={C.fraud[mode]} label="Fraud" />
            <Key color={mode === "dark" ? "#ff5d6c" : "#e5384c"} label={`Blocked from ${net.levers.threshold}`} dashed />
            {net.levers.threeDS && <Key color={mode === "dark" ? "#8fa8ff" : "#4c6ef5"} label={`3-D Secure from ${net.levers.threshold - 200}`} dashed />}
          </ul>
        </Panel>

        <Panel className="lg:col-span-5" title="Block threshold" subtitle="Fraud stopped against good customers lost">
          <div className="flex flex-col gap-3">
            <Segmented label="Block threshold" options={THRESHOLD_OPTIONS} value={String(net.levers.threshold)} onChange={(v) => pickThreshold(Number(v))} />
            <div className="flex gap-5">
              <Reading color={C.fraud[mode]} label="Fraud stopped" value={point.caught.toFixed(0)} unit="%" />
              <Reading color={C.good[mode]} label="Good customers declined" value={fmtInt(point.goodPerMin)} unit="/ min" tone={point.goodPerMin > 1000 ? "warn" : null} />
            </div>
          </div>
          <LiveChart
            packs={CHARTS}
            type="mscombidy2d"
            interactive
            label="Combination chart of good customers declined a minute and the share of fraud stopped at each block threshold. Click a column to set the threshold"
            className="mt-2 h-[220px] w-full"
            version={version}
            build={() => tradeoffSource(tradeoff(latest.current.traffic, latest.current.levers), latest.current.levers.threshold, mode, narrow)}
            onChart={() => drop("tradeoff")}
            onReady={(chart) => keep("tradeoff", chart)}
            events={tradeoffEvents}
          />
        </Panel>

        <Panel className="lg:col-span-7" title="Declines by reason" subtitle="Every second, last minute" value={fmtInt(declineTotal)} unit="/ s">
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedcolumn"
            label="Live stacked column chart of declines per second by reason over the last minute"
            className="h-[220px] w-full"
            version={version}
            build={() => declinesSource(latest.current, mode, narrow)}
            onChart={() => drop("declines")}
            onReady={(chart) => keep("declines", chart)}
          />
          <ul className="mt-3 grid grid-cols-1 gap-x-5 gap-y-1.5 text-xs text-muted min-[420px]:grid-cols-2 xl:grid-cols-3" aria-label="Declines per second by reason">
            {REASONS.map((r, i) => (
              <Key key={r} color={REASON_COLORS[mode][i]} label={r} value={fmtInt(last.reasons[i])} />
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-5" title="Where payments are declined" subtitle="Share declined by merchant and region">
          <LiveChart
            packs={POWER}
            type="heatmap"
            label="Heat map of the share of payments declined for each merchant category and region"
            className="h-[270px] w-full lg:h-auto lg:min-h-[270px] lg:flex-1"
            build={() => heatSource(latest.current, mode, narrow)}
            onChart={() => drop("heat")}
            onReady={(chart) => keep("heat", chart)}
          />
        </Panel>

        <Panel className="lg:col-span-8" title="Issuer and acquirer health" subtitle="Updated every second">
          <HealthTable issuers={net.issuers} acquirers={net.acquirers} issuerStatus={issuerStatuses} acquirerStatus={acquirerStatuses} />
        </Panel>

        <Panel className="lg:col-span-4" title="Alerts and actions" subtitle="Newest first">
          <AlertLog log={net.log} />
        </Panel>
      </div>
    </div>
  );
}
