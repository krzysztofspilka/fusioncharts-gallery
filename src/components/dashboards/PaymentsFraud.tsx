import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import { fmtCompact, fmtInt, Kpi, KpiStrip, LiveChart, mmss, Panel, PlayPause, Segmented, StatusBar, useNarrow, useSimulation, type Status, type Tone } from "@/components/dashboards/kit";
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
  TARGET,
  THRESHOLDS,
  TICK_MS,
  tradeoff,
  windowOf,
  ACQUIRERS,
  type Net,
  type Scenario,
} from "@/components/dashboards/PaymentsFraud.sim";
import {
  C,
  declinesFeed,
  declinesSource,
  heatSource,
  REASON_COLORS,
  scoreSource,
  streamFeed,
  streamSource,
  tradeoffSource,
} from "@/components/dashboards/PaymentsFraud.charts";
import { AlertLog, HealthTable, Key, LeverRow } from "@/components/dashboards/PaymentsFraud.parts";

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

interface NetStatus {
  title: string;
  detail: string;
  tone: Tone;
}

const STATUS_OF: Record<Tone, Status> = { ok: "normal", warn: "watch", bad: "critical", info: "normal" };

function statusOf(net: Net): NetStatus {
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
  return { title: "All systems normal", detail: "Approvals on target, no scenario running", tone: "ok" };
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
  const effects = LEVERS.map((l) => effectOf(net.traffic, net.levers, l.id));
  const issuerStatuses = ISSUERS.map((_, i) => issuerStatus(net, i));
  const acquirerStatuses = ACQUIRERS.map((_, i) => acquirerStatus(net, i));

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar status={STATUS_OF[status.tone]} title={status.title} detail={status.detail} label="Network status">
        <Segmented label="Scenario" options={SCENARIOS} value={net.scenario} onChange={(v) => setNet((s) => setScenario(s, v))} />
        <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
      </StatusBar>

      <KpiStrip count={4}>
        <Kpi label="Transactions" value={fmtInt(last.attempts)} unit="/ s" tone={tpsTone(last.attempts)} note="Alert at 5,500" />
        <Kpi label="Approval rate" value={approval.toFixed(1)} unit="%" tone={approvalTone(approval)} note={`Target ${TARGET.approval}%`} />
        <Kpi label="Fraud rate" value={w.fraudBps.toFixed(1)} unit="bps" tone={fraudTone(w.fraudBps)} note={`Target under ${TARGET.fraudBps} bps`} />
        <Kpi label="Good customers declined" value={fmtInt(w.goodPerMin)} unit="/ min" tone={goodTone(w.goodPct)} note={`Target under ${TARGET.goodPct}%`} />
      </KpiStrip>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Transactions and approval rate"
          subtitle="Every second, last minute"
        >
          <LiveChart
            packs={WIDGETS}
            type="realtimelinedy"
            label="Live line chart of transactions per second, with the approval rate on a second axis, over the last minute"
            className="h-[280px] w-full sm:h-[320px] xl:h-auto xl:min-h-[320px] xl:flex-1"
            version={version}
            build={() => streamSource(latest.current, mode, narrow)}
            onChart={() => drop("stream")}
            onReady={(chart) => keep("stream", chart)}
          />
        </Panel>

        <Panel className="xl:col-span-4" title="Actions" subtitle="What each rule changes, a minute">
          <ul className="flex flex-col gap-2">
            {LEVERS.map((l, i) => (
              <LeverRow
                key={l.id}
                title={l.title}
                detail={l.detail(net.levers)}
                on={net.levers[l.id]}
                onToggle={() => setNet((s) => setLever(s, l.id, !s.levers[l.id]))}
                effect={effects[i]}
              />
            ))}
          </ul>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Fraud score distribution"
          subtitle="Payments in the last minute, log scale"
        >
          <LiveChart
            packs={POWER}
            type="logmscolumn2d"
            label={`Column chart on a log scale of payments by fraud score for genuine customers and fraud, with the block threshold at ${net.levers.threshold}`}
            className="h-[240px] w-full xl:h-auto xl:min-h-[240px] xl:flex-1"
            version={version}
            build={() => scoreSource(latest.current, mode, narrow)}
            onChart={() => drop("score")}
            onReady={(chart) => keep("score", chart)}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            <Key color={C.genuine[mode]} label="Genuine" />
            <Key color={C.fraud[mode]} label="Fraud" />
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="Block threshold" subtitle="Fraud stopped against good customers lost">
          <Segmented label="Block threshold" options={THRESHOLD_OPTIONS} value={String(net.levers.threshold)} onChange={(v) => pickThreshold(Number(v))} />
          <LiveChart
            packs={CHARTS}
            type="mscombidy2d"
            interactive
            label="Combination chart of good customers declined a minute and the share of fraud stopped at each block threshold. Click a column to set the threshold"
            className="mt-2 h-[240px] w-full"
            version={version}
            build={() => tradeoffSource(tradeoff(latest.current.traffic, latest.current.levers), latest.current.levers.threshold, mode, narrow)}
            onChart={() => drop("tradeoff")}
            onReady={(chart) => keep("tradeoff", chart)}
            events={tradeoffEvents}
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Chart key">
            <Key color={C.good[mode]} label="Good customers declined a minute" />
            <Key color={C.fraud[mode]} label="Share of fraud stopped" />
          </ul>
        </Panel>

        <Panel className="xl:col-span-7" title="Declines by reason" subtitle="Declines a second, last minute">
          <LiveChart
            packs={WIDGETS}
            type="realtimestackedcolumn"
            label="Live stacked column chart of declines per second by reason over the last minute"
            className="h-[240px] w-full"
            version={version}
            build={() => declinesSource(latest.current, mode, narrow)}
            onChart={() => drop("declines")}
            onReady={(chart) => keep("declines", chart)}
          />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted" aria-label="Decline reasons">
            {REASONS.map((r, i) => (
              <Key key={r} color={REASON_COLORS[mode][i]} label={r} />
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="Where payments are declined" subtitle="Share declined by merchant and region">
          <LiveChart
            packs={POWER}
            type="heatmap"
            label="Heat map of the share of payments declined for each merchant category and region"
            className="h-[280px] w-full xl:h-auto xl:min-h-[280px] xl:flex-1"
            build={() => heatSource(latest.current, mode, narrow)}
            onChart={() => drop("heat")}
            onReady={(chart) => keep("heat", chart)}
          />
        </Panel>

        <Panel className="xl:col-span-8" title="Issuer and acquirer health">
          <HealthTable issuers={net.issuers} acquirers={net.acquirers} issuerStatus={issuerStatuses} acquirerStatus={acquirerStatuses} />
        </Panel>

        <Panel className="xl:col-span-4" title="Alerts and actions">
          <AlertLog log={net.log} />
        </Panel>
      </div>

      <p className="text-[13px] text-muted">The {NETWORK} is fictional. Every payment on this screen is simulated.</p>
    </div>
  );
}
