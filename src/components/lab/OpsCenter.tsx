"use client";

import { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { Probe } from "@/components/lab/OpsCenter.probe";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { loadFusion, peekFusion, type FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  createOps,
  DEGRADED_BELOW,
  DOWN_BELOW,
  elapsedSeconds,
  phaseOf,
  REGIONS,
  resolveIncident,
  statusOfHealth,
  stepOps,
  TICK_MS,
  toneOfHealth,
  triggerIncident,
  type Level,
  type OpsState,
  type Tone,
} from "@/components/lab/OpsCenter.sim";
import {
  bulbSource,
  cpuSource,
  errorColor,
  errorsFeed,
  errorsSource,
  errorTone,
  memorySource,
  queueSource,
  SERIES,
  tone,
  trafficFeed,
  trafficSource,
  valueFeed,
} from "@/components/lab/OpsCenter.charts";

const SEED = 42;
const PACKS: Pack[] = ["widgets"];

type Charts = Record<string, FusionChartInstance | undefined>;

const TONE_TEXT: Record<Tone, string> = {
  ok: "text-[#138a52] [[data-theme=dark]_&]:text-[#3dd68c]",
  warn: "text-[#b26b00] [[data-theme=dark]_&]:text-[#f5a623]",
  bad: "text-[#d42a3f] [[data-theme=dark]_&]:text-[#ff5d6c]",
};

const TONE_DOT: Record<Tone, string> = {
  ok: "bg-[#1fae6a] [[data-theme=dark]_&]:bg-[#3dd68c]",
  warn: "bg-[#e08e0b] [[data-theme=dark]_&]:bg-[#f5a623]",
  bad: "bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]",
};

const LEVEL_TONE: Record<Level, Tone | null> = { ok: "ok", info: null, warn: "warn", critical: "bad" };

const fmt = (n: number) => n.toLocaleString("en-US");
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function push(charts: Charts, ops: OpsState, mode: ChartMode, narrow: boolean) {
  const last = ops.samples[ops.samples.length - 1];
  charts.traffic?.feedData?.(trafficFeed(last, mode, narrow));
  charts.errors?.feedData?.(errorsFeed(last, mode, narrow));
  charts.cpu?.feedData?.(valueFeed(ops.cpu));
  charts.memory?.feedData?.(valueFeed(ops.memory));
  charts.queue?.feedData?.(valueFeed(ops.queue));
  ops.health.forEach((h, i) => charts[`bulb${i}`]?.feedData?.(valueFeed(h)));
}

export default function OpsCenter() {
  const ready = useChartsReady();
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [ops, setOps] = useState(() => createOps(SEED, Date.now()));
  const [running, setRunning] = useState(true);
  const charts = useRef<Charts>({});
  const fed = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setOps((s) => stepOps(s, now));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (ops.tick <= fed.current) return;
    fed.current = ops.tick;
    push(charts.current, ops, mode, narrow);
  }, [ops, mode, narrow]);

  const keep = useCallback((name: string, chart: FusionChartInstance) => {
    charts.current[name] = chart;
  }, []);

  const chartOf = useCallback((name: string) => charts.current[name], []);
  const labels = ops.samples.map((s) => s.label);

  const trigger = () => {
    const now = Date.now();
    setOps((s) => triggerIncident(s, now));
    setRunning(true);
  };

  const resolve = () => {
    const now = Date.now();
    setOps((s) => resolveIncident(s, now));
  };

  const last = ops.samples[ops.samples.length - 1];
  const incident = ops.incident;
  const elapsed = elapsedSeconds(ops);
  const down = ops.health.filter((h) => h < DOWN_BELOW).length;
  const degraded = ops.health.filter((h) => h >= DOWN_BELOW && h < DEGRADED_BELOW).length;
  const healthy = ops.health.length - down - degraded;
  const status: Tone = down ? "bad" : incident || degraded ? "warn" : "ok";
  const p95Tone: Tone | null = last.p95 >= 600 ? "bad" : last.p95 >= 300 ? "warn" : null;
  const errTone = errorTone(last.errors);
  const cpuTone: Tone | null = ops.cpu >= 85 ? "bad" : ops.cpu >= 70 ? "warn" : null;
  const memTone: Tone | null = ops.memory >= 90 ? "bad" : ops.memory >= 75 ? "warn" : null;
  const queueTone: Tone | null = ops.queue >= 5000 ? "bad" : ops.queue >= 2500 ? "warn" : null;

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-line bg-surface" aria-label="Platform status">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="relative mt-1.5 flex size-3 shrink-0" aria-hidden="true">
              {running && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 ${TONE_DOT[status]}`} />}
              <span className={`relative inline-flex size-3 rounded-full ${TONE_DOT[status]}`} />
            </span>
            <div aria-live="polite">
              <p className="text-lg font-semibold tracking-tight text-ink">
                {incident ? `Incident in ${REGIONS[incident.region]}` : degraded || down ? "Recovering" : "All systems normal"}
              </p>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
                {incident ? `${phaseOf(elapsed)}, ${mmss(elapsed)}` : `Orbit API, simulated, ${TICK_MS} ms tick`}
                {!running && ", paused"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
            >
              {running ? <PauseIcon /> : <PlayIcon />}
              {running ? "Pause" : "Resume"}
            </button>
            <button
              type="button"
              onClick={incident ? resolve : trigger}
              aria-pressed={!!incident}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                incident ? "border-brand bg-brand text-white hover:bg-brand2" : "border-line text-muted hover:text-ink"
              }`}
            >
              <BoltIcon className={incident ? "" : "text-brand"} />
              Trigger incident
            </button>
          </div>
        </div>
        <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
          <Kpi label="Throughput" value={fmt(last.rps)} unit="req/s" />
          <Kpi label="p95 latency" value={fmt(last.p95)} unit="ms" tone={p95Tone} />
          <Kpi label="Error rate" value={fmt(last.errors)} unit="/min" tone={errTone} />
          <Kpi label="Regions up" value={`${healthy}/${ops.health.length}`} unit="healthy" tone={healthy === ops.health.length ? null : down ? "bad" : "warn"} />
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Traffic"
          subtitle="Requests per second against p95 latency"
          aside={
            <div className="flex gap-4 text-right">
              <Reading color={SERIES.rps[mode]} value={fmt(last.rps)} unit="req/s" />
              <Reading color={SERIES.p95[mode]} value={fmt(last.p95)} unit="ms" tone={p95Tone} />
            </div>
          }
        >
          <Probe
            getChart={chartOf}
            name="traffic"
            labels={labels}
            banded={false}
            className="h-[300px] sm:h-[330px]"
            series={[
              { name: "Requests / s", color: SERIES.rps[mode], unit: "", min: 0, max: 6000, values: ops.samples.map((s) => s.rps) },
              { name: "p95 latency", color: SERIES.p95[mode], unit: "ms", min: 0, max: 1200, values: ops.samples.map((s) => s.p95) },
            ]}
          >
            <Stage
              ready={ready}
              mode={mode}
              narrow={narrow}
              type="realtimelinedy"
              label="Live line chart of requests per second and p95 latency over the last 60 seconds"
              className="h-full"
              build={() => trafficSource(ops, mode, narrow)}
              name="traffic"
              onChart={keep}
            />
          </Probe>
        </Panel>

        <Panel className="lg:col-span-4" title="Region health" subtitle="One status bulb per region">
          <ul className="grid h-full grid-cols-2 gap-3">
            {REGIONS.map((region, i) => {
              const h = ops.health[i];
              const t = toneOfHealth(h);
              return (
                <li key={region} className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface2 px-3 py-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{region}</span>
                  <Stage
                    ready={ready}
                    mode={mode}
                    type="bulb"
                    label={`Status bulb for ${region}`}
                    className="h-16 w-16"
                    build={() => bulbSource(h, region, mode)}
                    name={`bulb${i}`}
                    onChart={keep}
                  />
                  <span className="text-center leading-tight">
                    <span className={`block text-sm font-medium ${TONE_TEXT[t]}`}>{statusOfHealth(h)}</span>
                    <span className="block font-mono text-xs tabular-nums text-dim">{h}% health</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="Error rate" subtitle="Errors per minute" value={fmt(last.errors)} unit="/min" tone={errTone}>
          <Probe
            getChart={chartOf}
            name="errors"
            labels={labels}
            banded
            className="h-[200px]"
            series={[
              {
                name: "Errors / min",
                color: SERIES.errors[mode],
                unit: "",
                min: 0,
                max: 500,
                values: ops.samples.map((s) => s.errors),
                colors: ops.samples.map((s) => errorColor(mode, s.errors)),
              },
            ]}
          >
            <Stage
              ready={ready}
              mode={mode}
              narrow={narrow}
              type="realtimecolumn"
              label="Live column chart of errors per minute"
              className="h-full"
              build={() => errorsSource(ops, mode, narrow)}
              name="errors"
              onChart={keep}
            />
          </Probe>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Column colours">
            <Key color={SERIES.errors[mode]} label="Normal" />
            <Key color={tone(mode, "warn")} label="Elevated 40+" />
            <Key color={tone(mode, "bad")} label="Critical 150+" />
          </ul>
        </Panel>

        <Panel className="lg:col-span-4" title="CPU utilisation" subtitle="API fleet average" value={`${ops.cpu}%`} tone={cpuTone}>
          <Stage
            ready={ready}
            mode={mode}
            type="angulargauge"
            label="Angular gauge of CPU use across the API fleet"
            className="h-[200px]"
            build={() => cpuSource(ops, mode)}
            name="cpu"
            onChart={keep}
          />
        </Panel>

        <Panel className="lg:col-span-4 lg:row-span-2" title="Incident log" subtitle="Newest first">
          <div className="relative max-h-[320px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_80%,transparent)] lg:max-h-none lg:flex-1">
            <ol role="log" aria-label="Incident log" className="-mt-1 lg:absolute lg:inset-x-0 lg:top-0">
              {ops.log.map((entry) => {
                const t = LEVEL_TONE[entry.level];
                return (
                  <li
                    key={entry.id}
                    className="flex items-baseline gap-3 border-b border-line py-2 text-sm transition duration-500 last:border-0 starting:-translate-y-1 starting:opacity-0"
                  >
                    <span className="shrink-0 font-mono text-xs tabular-nums text-dim">{entry.time}</span>
                    <span className={`size-1.5 shrink-0 -translate-y-px rounded-full ${t ? TONE_DOT[t] : "bg-line-strong"}`} aria-hidden="true" />
                    <span className={t === "bad" ? "font-medium text-ink" : "text-muted"}>{entry.text}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </Panel>

        <Panel className="lg:col-span-5" title="Memory in use" subtitle="Cache tier" value={`${ops.memory}%`} tone={memTone}>
          <div className="flex flex-1 items-center">
            <Stage
              ready={ready}
              mode={mode}
              type="hlineargauge"
              label="Linear gauge of memory use"
              className="h-[84px] w-full"
              build={() => memorySource(ops, mode)}
              name="memory"
              onChart={keep}
            />
          </div>
        </Panel>

        <Panel className="lg:col-span-3" title="Queue depth" subtitle="Jobs waiting" value={fmt(ops.queue)} unit="jobs" tone={queueTone}>
          <Stage
            ready={ready}
            mode={mode}
            type="cylinder"
            label="Cylinder gauge of jobs waiting in the queue"
            className="mx-auto h-[150px] w-[140px]"
            build={() => queueSource(ops, mode)}
            name="queue"
            onChart={keep}
          />
        </Panel>
      </div>
    </div>
  );
}

const NARROW = "(max-width: 639px)";

function subscribeNarrow(onChange: () => void): () => void {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useNarrow(): boolean {
  return useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

function useChartsReady(): boolean {
  const [ready, setReady] = useState(() => peekFusion(PACKS) !== null);
  useEffect(() => {
    let active = true;
    loadFusion(PACKS).then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);
  return ready;
}

interface StageProps {
  ready: boolean;
  mode: ChartMode;
  narrow?: boolean;
  type: string;
  label: string;
  className: string;
  name: string;
  build: () => object;
  onChart: (name: string, chart: FusionChartInstance) => void;
}

function Stage({ ready, mode, narrow = false, ...props }: StageProps) {
  if (!ready) return <div className={`animate-pulse rounded-xl bg-surface2 ${props.className}`} aria-hidden="true" />;
  return <Live key={`${mode}-${narrow}`} {...props} />;
}

type LiveProps = Omit<StageProps, "ready" | "mode" | "narrow">;

const Live = memo(
  function Live({ type, label, className, name, build, onChart }: LiveProps) {
    const [dataSource] = useState(build);
    return (
      <div role="img" aria-label={label} className={className}>
        <FusionRender
          packs={PACKS}
          type={type}
          width="100%"
          height="100%"
          dataFormat="json"
          dataSource={dataSource}
          onRender={(chart) => onChart(name, chart)}
        />
      </div>
    );
  },
  () => true,
);

function Panel({
  title,
  subtitle,
  value,
  unit,
  tone: t,
  aside,
  className = "",
  children,
}: {
  title: string;
  subtitle: string;
  value?: string;
  unit?: string;
  tone?: Tone | null;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`flex flex-col rounded-2xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{subtitle}</p>
        </div>
        {value !== undefined && (
          <p className={`shrink-0 text-2xl font-light tabular-nums leading-none tracking-tight ${t ? TONE_TEXT[t] : "text-ink"}`}>
            {value}
            {unit && <span className="ml-1 text-sm text-dim">{unit}</span>}
          </p>
        )}
        {aside}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

function Kpi({ label, value, unit, tone: t }: { label: string; value: string; unit: string; tone?: Tone | null }) {
  return (
    <div className="border-line px-4 py-3 even:border-l sm:border-l sm:px-5 sm:first:border-l-0 [&:nth-child(n+3)]:border-t sm:[&:nth-child(n+3)]:border-t-0">
      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{label}</dt>
      <dd className={`mt-1 text-3xl font-light tabular-nums tracking-tight ${t ? TONE_TEXT[t] : "text-ink"}`}>
        {value}
        <span className="ml-1 text-sm text-dim">{unit}</span>
      </dd>
    </div>
  );
}

function Reading({ color, value, unit, tone: t }: { color: string; value: string; unit: string; tone?: Tone | null }) {
  return (
    <p className="flex items-center gap-2">
      <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
      <span className={`text-xl font-light tabular-nums leading-none tracking-tight ${t ? TONE_TEXT[t] : "text-ink"}`}>
        {value}
        <span className="ml-1 text-xs text-dim">{unit}</span>
      </span>
    </p>
  );
}

function Key({ color, label }: { color: string; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className="size-2 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      {label}
    </li>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
    </svg>
  );
}

function BoltIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-3.5 ${className}`} fill="currentColor" aria-hidden="true">
      <path d="M9.2 1.2 3 9h4.2l-1 5.8L13 7H8.6l.6-5.8Z" />
    </svg>
  );
}
