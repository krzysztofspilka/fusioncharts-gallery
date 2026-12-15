"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import { makeDataTable } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import {
  bucketize,
  CAUSES,
  FLARE_ALLOWANCE,
  fromIso,
  grainOf,
  isoDay,
  OPEX,
  PERIODS,
  PRODUCTS,
  rangeOf,
  spanDays,
  summarize,
  TRIP_WELL,
  WELLS,
  type DayRecord,
  type PeriodId,
  type Product,
  type Range,
} from "@/components/lab/OffshorePlatform.model";
import {
  clock,
  createSim,
  endScenario,
  LIMITS,
  progressOf,
  SCENARIOS,
  SPEED,
  stageOf,
  statusLabel,
  step,
  TICK_MS,
  todayRecord,
  trigger,
  type Sample,
  type ScenarioKind,
  type Sim,
  type WellStatus,
} from "@/components/lab/OffshorePlatform.sim";
import {
  budgetGauge,
  budgetTone,
  causeColor,
  color,
  deferSource,
  digitsOf,
  flareBullet,
  fmt,
  labelOf,
  metSource,
  PROCESS,
  processGauge,
  processTone,
  productionSource,
  sparkFeed,
  sparkSource,
  toneColor,
  TREND_SCHEMA,
  trendRows,
  trendSource,
  unitOf,
  valueFeed,
  wellSource,
  type BudgetKind,
  type Tone,
} from "@/components/lab/OffshorePlatform.charts";
import { Check, Delta, Key, LABEL, Live, Panel, PauseIcon, PlayIcon, PriorityIcon, ScenarioIcon, TONE_BG, TONE_TEXT } from "@/components/lab/OffshorePlatform.parts";

interface KpiSpec {
  id: string;
  label: string;
  unit: string;
  digits: number;
  product?: Product;
  points?: boolean;
  higherIsGood: boolean;
  tint: "oil" | "gas" | "water" | "boe" | "wc" | "uptime";
  range: [number, number];
  value: (s: Sample) => number;
  day: (d: DayRecord) => number;
}

const KPIS: KpiSpec[] = [
  { id: "oil", label: "Oil", unit: "bbl/d", digits: 0, product: "oil", higherIsGood: true, tint: "oil", range: [24_000, 46_000], value: (s) => s.oil, day: (d) => d.oil },
  { id: "gas", label: "Gas", unit: "MMscf/d", digits: 1, product: "gas", higherIsGood: true, tint: "gas", range: [30, 62], value: (s) => s.gas, day: (d) => d.gas },
  { id: "water", label: "Water", unit: "bbl/d", digits: 0, product: "water", higherIsGood: false, tint: "water", range: [10_000, 25_000], value: (s) => s.water, day: (d) => d.water },
  { id: "boe", label: "BOE", unit: "boe/d", digits: 0, product: "boe", higherIsGood: true, tint: "boe", range: [28_000, 56_000], value: (s) => s.boe, day: (d) => d.boe },
  { id: "wc", label: "Water cut", unit: "%", digits: 1, points: true, higherIsGood: false, tint: "wc", range: [30, 40], value: (s) => s.wc, day: (d) => (100 * d.water) / (d.oil + d.water) },
  { id: "uptime", label: "Uptime", unit: "%", digits: 1, points: true, higherIsGood: true, tint: "uptime", range: [96, 100], value: (s) => s.uptime, day: (d) => d.uptime },
];

const HEADLINE: Record<ScenarioKind, string> = {
  trip: "K-03 tripped",
  compressor: "Compressor A outage",
  storm: "Storm front",
};

const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const SHORT_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const LIMIT_WORD = ["Open", "Caution", "Stopped"];
const GRAIN_WORD = { day: "daily", week: "weekly", month: "monthly" } as const;
const onTarget = (p: Product, ratio: number) => (p === "water" ? ratio <= 1.02 : ratio >= 0.98);

export default function OffshorePlatform() {
  const { mode } = useTheme();
  const [sim, setSim] = useState(() => createSim(Date.now()));
  const [running, setRunning] = useState(true);
  const [product, setProduct] = useState<Product>("oil");
  const [period, setPeriod] = useState<PeriodId>("30d");
  const [custom, setCustom] = useState<Range | null>(null);
  const [well, setWell] = useState(TRIP_WELL);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSim((s) => step(s)), TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

  const preset = rangeOf(period === "custom" ? "30d" : period, sim.day);
  const from = period === "custom" && custom ? custom.from : preset.from;
  const to = period === "custom" && custom ? custom.to : preset.to;
  const today = useMemo(() => todayRecord(sim), [sim]);
  const records = useMemo(() => [...sim.history, today].filter((r) => r.t >= from && r.t <= to), [sim.history, today, from, to]);
  const buckets = useMemo(() => bucketize(records, grainOf(spanDays({ from, to }))), [records, from, to]);
  const summary = useMemo(() => summarize(records), [records]);

  const filterKey = `${product}|${from}|${to}`;
  const slow = `${Math.floor(sim.tick / 5)}|${filterKey}`;
  const minute = `${Math.floor(sim.tick / 2)}|${product}|${well}`;
  const yesterday = sim.history[sim.history.length - 1];
  const week = sim.history.slice(-7);
  const scenario = sim.scenario;
  const firstDay = sim.history[0].t;

  const run = (kind: ScenarioKind) => {
    setSim((s) => trigger(s, kind));
    setRunning(true);
  };

  const stop = () => setSim((s) => endScenario(s));

  const choosePeriod = (p: PeriodId) => {
    setPeriod(p);
    if (p !== "custom") setCustom(null);
  };

  const setBound = (which: "from" | "to", value: string) => {
    if (!value) return;
    const t = Math.min(sim.day, Math.max(firstDay, fromIso(value)));
    const next = which === "from" ? { from: t, to: Math.max(t, to) } : { from: Math.min(from, t), to: t };
    setCustom(next);
    setPeriod("custom");
  };

  const reset = () => {
    setProduct("oil");
    setPeriod("30d");
    setCustom(null);
    setWell(TRIP_WELL);
  };

  const activeAlarms =
    Object.values(sim.flags).filter(Boolean).length +
    LIMITS.filter((l) => sim.limits[l.id] === 2).length +
    sim.wells.filter((w) => w.status === "tripped").length +
    (sim.trainA ? 0 : 1);
  const status: Tone = scenario ? (scenario.kind === "storm" && !sim.weatherLimited ? "warn" : "bad") : sim.weatherLimited ? "warn" : "ok";
  const headline = scenario ? HEADLINE[scenario.kind] : sim.weatherLimited ? "Weather limits active" : "Normal operations";
  const periodName = period === "custom" ? `${SHORT_DATE.format(new Date(from))} to ${SHORT_DATE.format(new Date(to))}` : PERIODS.find((p) => p.id === period)?.label ?? "";

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-line bg-surface" aria-label="Platform status">
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="relative mt-1.5 flex size-3 shrink-0" aria-hidden="true">
              {running && status !== "ok" && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 ${TONE_BG[status]}`} />}
              <span className={`relative inline-flex size-3 rounded-full ${TONE_BG[status]}`} />
            </span>
            <div className="min-w-0">
              <p aria-live="polite" className="text-lg font-semibold tracking-tight text-ink">
                Kestrel FPU <span aria-hidden="true" className="mx-2 inline-block h-4 w-px bg-line align-middle" /> {headline}
              </p>
              <p className={LABEL}>
                {WEEKDAY.format(new Date(sim.day))}, {clock(sim.sec)}, simulated, {SPEED}× speed
                {!running && ", paused"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map((sc) => {
              const on = scenario?.kind === sc.kind;
              return (
                <button
                  key={sc.kind}
                  type="button"
                  onClick={() => (on ? stop() : run(sc.kind))}
                  disabled={!!scenario && !on}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed ${
                    on ? "border-brand bg-brand text-white hover:bg-brand2" : "border-line text-muted hover:text-ink disabled:opacity-45"
                  }`}
                >
                  <ScenarioIcon kind={sc.kind} />
                  {sc.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
            >
              {running ? <PauseIcon /> : <PlayIcon />}
              {running ? "Pause" : "Resume"}
            </button>
          </div>
        </div>
        {scenario && (
          <div className="flex items-center gap-3 border-t border-line px-4 py-2.5">
            <span className={`${LABEL} shrink-0`}>{SCENARIOS.find((s) => s.kind === scenario.kind)?.short}</span>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-label="Scenario progress" aria-valuenow={Math.round(progressOf(sim) * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progressOf(sim) * 100}%` }} />
            </div>
            <span className="shrink-0 text-sm text-ink">{stageOf(sim)}</span>
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[208px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-4 self-start rounded-2xl border border-line bg-surface p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain" aria-label="Filters and alarms">
          <fieldset>
            <legend className={`mb-2 ${LABEL}`}>Product</legend>
            <div className="grid grid-cols-4 gap-1 lg:grid-cols-1">
              {PRODUCTS.map((p) => (
                <label
                  key={p.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
                    product === p.id ? "border-brand bg-brand/10 text-ink" : "border-transparent text-muted hover:bg-surface2 hover:text-ink"
                  }`}
                >
                  <input type="radio" name="product" value={p.id} checked={product === p.id} onChange={() => setProduct(p.id)} className="sr-only" />
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color(mode, p.id) }} aria-hidden="true" />
                  {p.label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={`mb-2 ${LABEL}`}>Period</legend>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
              {PERIODS.map((p) => (
                <label
                  key={p.id}
                  className={`flex cursor-pointer items-center rounded-lg border px-2.5 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
                    period === p.id ? "border-brand bg-brand/10 text-ink" : "border-transparent text-muted hover:bg-surface2 hover:text-ink"
                  }`}
                >
                  <input type="radio" name="period" value={p.id} checked={period === p.id} onChange={() => choosePeriod(p.id)} className="sr-only" />
                  {p.label}
                </label>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-1">
              <label className="flex flex-col gap-1 text-xs text-dim">
                From
                <input
                  type="date"
                  value={isoDay(from)}
                  min={isoDay(firstDay)}
                  max={isoDay(sim.day)}
                  onChange={(e) => setBound("from", e.target.value)}
                  className="rounded-lg border border-line bg-surface2 px-2 py-1 font-mono text-xs text-ink [color-scheme:light] [[data-theme=dark]_&]:[color-scheme:dark]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-dim">
                To
                <input
                  type="date"
                  value={isoDay(to)}
                  min={isoDay(firstDay)}
                  max={isoDay(sim.day)}
                  onChange={(e) => setBound("to", e.target.value)}
                  className="rounded-lg border border-line bg-surface2 px-2 py-1 font-mono text-xs text-ink [color-scheme:light] [[data-theme=dark]_&]:[color-scheme:dark]"
                />
              </label>
            </div>
            <button type="button" onClick={reset} className="mt-3 w-full rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink">
              Reset filters
            </button>
          </fieldset>
          <div className="border-t border-line pt-3">
            <p className={`mb-2 flex items-center justify-between ${LABEL}`}>
              Alarms
              <span className="tabular-nums">{activeAlarms} active</span>
            </p>
            <ol role="log" aria-label="Alarm log" className="flex flex-col">
              {sim.log.slice(0, 10).map((a, i) => (
                <li key={a.id} className={`items-start gap-2 border-b border-line py-1.5 text-xs leading-4 last:border-0 ${i < 5 ? "flex" : "hidden lg:flex"}`}>
                  <PriorityIcon priority={a.priority} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[10px] tabular-nums text-dim">{a.time}</span>
                    <span className={a.priority === 1 ? "font-medium text-ink" : "text-muted"}>{a.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </aside>

        <div className="grid min-w-0 gap-4 lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-12 xl:grid-cols-6">
            {KPIS.map((k) => (
              <KpiCard key={k.id} spec={k} sim={sim} mode={mode} yesterday={yesterday} week={week} active={k.product === product} onPick={k.product ? () => setProduct(k.product as Product) : undefined} />
            ))}
          </div>

          <WellsPanel sim={sim} mode={mode} product={product} well={well} onWell={setWell} />

          <Panel
            className="lg:col-span-5"
            title={`${WELLS[well].id}, ${labelOf(product)} vs wellhead pressure`}
            subtitle="Live, last 2 hours"
            aside={<WellStatusChip status={sim.wells[well].status} />}
          >
            <dl className="mb-2 grid grid-cols-3 gap-x-3 gap-y-1.5 text-xs">
              <Stat label="Choke" value={`${fmt(sim.wells[well].choke)}%`} />
              <Stat label="WHP" value={`${fmt(sim.wells[well].whp)} barg`} />
              <Stat label="WHT" value={`${fmt(sim.wells[well].wht)} °C`} />
              <Stat label="GOR" value={`${fmt(sim.wells[well].gor)} scf/bbl`} />
              <Stat label="Water cut" value={`${fmt(sim.wells[well].wc * 100, 1)}%`} />
              <Stat label="Potential" value={`${fmt(sim.wells[well].pot)} bbl/d`} />
            </dl>
            <Live
              key={mode}
              type="mscombidy2d"
              label={`Live chart of ${WELLS[well].id} ${labelOf(product)} rate against wellhead pressure`}
              className="h-[240px]"
              version={minute}
              hold
              source={() => wellSource(sim.samples, well, product, mode)}
            />
            <Key
              className="mt-1"
              items={[
                { label: `${labelOf(product)} rate`, color: color(mode, product) },
                { label: "Wellhead pressure", color: color(mode, "whp"), shape: "line" },
              ]}
            />
          </Panel>

          <ProcessPanel sim={sim} mode={mode} />
          <MetoceanPanel sim={sim} mode={mode} />

          <Panel className="lg:col-span-12" title="Against budget" subtitle={`${periodName}, period to date`}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
              {(
                [
                  ["Oil", "volume", (100 * summary.volume.oil) / summary.target.oil, "of budget"],
                  ["Gas", "volume", (100 * summary.volume.gas) / summary.target.gas, "of budget"],
                  ["BOE", "volume", (100 * summary.volume.boe) / summary.target.boe, "of budget"],
                  ["Uptime", "uptime", summary.uptime, "target 97%"],
                  ["Efficiency", "efficiency", (100 * summary.volume.boe) / summary.potential, "of potential"],
                ] as [string, BudgetKind, number, string][]
              ).map(([name, kind, value, sub]) => (
                <div key={name} className="flex flex-col items-center">
                  <p className={LABEL}>{name}</p>
                  <Live
                    key={mode}
                    type="angulargauge"
                    label={`${name} gauge at ${value.toFixed(1)} percent`}
                    className="h-[96px] w-full max-w-[200px]"
                    version={slow}
                    source={() => budgetGauge(kind, value, mode, name)}
                    feed={() => valueFeed(value)}
                  />
                  <p className={`text-2xl font-light tabular-nums leading-none tracking-tight ${TONE_TEXT[budgetTone(kind, value)]}`}>
                    {value.toFixed(1)}
                    <span className="ml-0.5 text-sm text-dim">%</span>
                  </p>
                  <p className="mt-1 text-[11px] text-dim">{sub}</p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            className="lg:col-span-7"
            title={`${labelOf(product)} vs target`}
            subtitle={`${periodName}, ${GRAIN_WORD[grainOf(spanDays({ from, to }))]} average, ${unitOf(product)}`}
            aside={
              <p className="text-right text-sm tabular-nums text-muted">
                <span className="text-ink">{fmt(summary.volume[product] / summary.days, digitsOf(product))}</span> avg,{" "}
                <span className={TONE_TEXT[onTarget(product, summary.volume[product] / summary.target[product]) ? "ok" : "warn"]}>
                  {fmt((100 * summary.volume[product]) / summary.target[product], 1)}%
                </span>{" "}
                of target
              </p>
            }
          >
            <Live
              key={mode}
              type="mscombi2d"
              label={`${labelOf(product)} production columns against target line`}
              className="h-[280px]"
              version={slow}
              hold
              source={() => productionSource(buckets, product, mode)}
            />
            <Key
              className="mt-1"
              items={[
                { label: "Actual", color: color(mode, product) },
                ...(product === "water"
                  ? [{ label: "Over 6% above target", color: toneColor(mode, "warn") }]
                  : [
                      { label: "2 to 8% short", color: toneColor(mode, "warn") },
                      { label: "Over 8% short", color: toneColor(mode, "bad") },
                    ]),
                { label: "Target", color: color(mode, "ink"), shape: "dash" as const },
              ]}
            />
          </Panel>

          <Panel
            className="lg:col-span-5"
            title="Deferment causes"
            subtitle={`${periodName}, share of lost boe`}
            aside={
              <p className="text-right text-sm tabular-nums text-muted">
                <span className="text-ink">{fmt(CAUSES.reduce((a, c) => a + summary.defer[c.id], 0))}</span> boe
              </p>
            }
          >
            <Live key={mode} type="stackedcolumn2d" label="Deferment by cause as 100 percent stacked columns" className="h-[280px]" version={slow} hold source={() => deferSource(buckets, mode)} />
            <Key className="mt-1" items={CAUSES.map((c) => ({ label: c.label, color: causeColor(mode, c.id) }))} />
          </Panel>

          <Panel className="lg:col-span-7" title={`${labelOf(product)} trend`} subtitle="Daily, drag the navigator to zoom">
            <div className="h-[330px]">
              <Trend history={sim.history} product={product} from={from} to={to} mode={mode} />
            </div>
            <Key
              className="mt-2"
              items={[
                { label: "Actual", color: color(mode, product), shape: "line" },
                { label: "7-day average", color: color(mode, "ma7"), shape: "line" },
                { label: "30-day average", color: color(mode, product === "gas" ? "oil" : "gas"), shape: "line" },
                { label: "Target", color: color(mode, "ink"), shape: "dash" },
              ]}
            />
          </Panel>

          <OpexPanel summary={summary} periodName={periodName} />
        </div>
      </div>
      <p className="text-xs text-dim">All figures are simulated. Kestrel FPU is a fictional floating production unit.</p>
    </div>
  );
}

function KpiCard({
  spec,
  sim,
  mode,
  yesterday,
  week,
  active,
  onPick,
}: {
  spec: KpiSpec;
  sim: Sim;
  mode: ChartMode;
  yesterday: DayRecord;
  week: DayRecord[];
  active: boolean;
  onPick?: () => void;
}) {
  const last = sim.samples[sim.samples.length - 1];
  const v = spec.value(last);
  const y = spec.day(yesterday);
  const avg = week.reduce((a, d) => a + spec.day(d), 0) / week.length;
  const dy = v - y;
  const da = v - avg;
  const good = (d: number) => (d >= 0) === spec.higherIsGood || Math.abs(d) < 1e-9;
  const tint = color(mode, spec.tint);
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className={LABEL}>{spec.label}</span>
        <span className="size-1.5 rounded-full" style={{ backgroundColor: tint }} aria-hidden="true" />
      </span>
      <span className="mt-1 block text-[26px] font-light leading-none tracking-tight text-ink tabular-nums">
        {fmt(v, spec.digits)}
        <span className="ml-1 text-xs text-dim">{spec.unit}</span>
      </span>
      <Live
        key={mode}
        type="realtimeline"
        label={`${spec.label} over the last hour`}
        className="-mx-1 mt-2 h-[48px]"
        version={sim.tick}
        source={() => sparkSource(sim.samples, spec.value, tint, mode, spec.digits, spec.range)}
        feed={() => sparkFeed(last, spec.value, spec.digits)}
      />
      <span className="mt-2 block">
        <Delta label="Yest" value={dy} pct={spec.points ? null : (100 * dy) / y} good={good(dy)} unit={spec.points ? " pts" : ""} />
        <Delta label="7D avg" value={da} pct={spec.points ? null : (100 * da) / avg} good={good(da)} unit={spec.points ? " pts" : ""} />
      </span>
    </>
  );
  const base = "block min-w-0 rounded-2xl border bg-surface p-3 text-left transition";
  if (!onPick) return <div className={`${base} border-line`}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      aria-label={`Show ${spec.label} in charts`}
      className={`${base} ${active ? "border-brand ring-1 ring-brand" : "border-line hover:border-line-strong"}`}
    >
      {body}
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-[0.12em] text-dim">{label}</dt>
      <dd className="truncate font-mono tabular-nums text-ink">{value}</dd>
    </div>
  );
}

const STATUS_TONE: Record<WellStatus, Tone | null> = { flowing: null, limited: null, starting: "warn", tripped: "bad", shut: null };

function WellStatusChip({ status }: { status: WellStatus }) {
  const t = STATUS_TONE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${t ? `font-medium ${TONE_TEXT[t]}` : status === "shut" ? "text-dim" : "text-muted"}`}>
      {status === "tripped" ? <PriorityIcon priority={1} /> : status === "starting" ? <PriorityIcon priority={2} /> : (
        <span className={`size-2 rounded-full ${status === "shut" ? "border border-line-strong" : status === "limited" ? "bg-line-strong" : "bg-[#8990a2]"}`} aria-hidden="true" />
      )}
      {statusLabel[status]}
    </span>
  );
}

function WellsPanel({ sim, mode, product, well, onWell }: { sim: Sim; mode: ChartMode; product: Product; well: number; onWell: (i: number) => void }) {
  const yesterday = sim.history[sim.history.length - 1];
  const digits = digitsOf(product);
  const online = sim.wells.filter((w) => w.status !== "shut" && w.status !== "tripped").length;
  return (
    <Panel
      className="lg:col-span-7"
      title="Well status board"
      subtitle={`Live rates, ${unitOf(product)}, change against yesterday`}
      aside={
        <p className="text-sm tabular-nums text-muted">
          <span className="text-ink">{online}</span>/{sim.wells.length} on line
        </p>
      }
    >
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[10px] uppercase tracking-[0.12em] text-dim">
              <th className="py-1.5 pr-2 font-medium">Well</th>
              <th className="py-1.5 pr-2 font-medium">Status</th>
              <th className="py-1.5 pr-2 font-medium">Choke</th>
              <th className="py-1.5 pr-2 text-right font-medium">{labelOf(product)}</th>
              <th className="py-1.5 pr-2 text-right font-medium">vs yest</th>
              <th className="py-1.5 pr-2 text-right font-medium">WC</th>
              <th className="py-1.5 text-right font-medium">WHP</th>
            </tr>
          </thead>
          <tbody>
            {sim.wells.map((w, i) => {
              const spec = WELLS[i];
              const rate = w[product];
              const y = yesterday.wells[i][product];
              const d = rate - y;
              const pct = y > 0.01 ? (100 * d) / y : null;
              const better = product === "water" ? d <= 0 : d >= 0;
              const big = pct !== null && Math.abs(pct) >= 3;
              const selected = i === well;
              return (
                <tr
                  key={spec.id}
                  onClick={() => onWell(i)}
                  className={`cursor-pointer border-b border-line transition last:border-0 ${selected ? "bg-brand/10" : "hover:bg-surface2"} ${w.status === "tripped" ? "bg-[#e0334a]/[0.06] [[data-theme=dark]_&]:bg-[#ff5d6c]/[0.08]" : ""}`}
                >
                  <td className="py-1.5 pr-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onWell(i);
                      }}
                      aria-pressed={selected}
                      className={`font-mono text-[13px] font-semibold ${selected ? "text-brand" : "text-ink"}`}
                    >
                      {spec.id}
                    </button>
                  </td>
                  <td className="py-1.5 pr-2">
                    <WellStatusChip status={w.status} />
                  </td>
                  <td className="py-1.5 pr-2">
                    <span className="flex items-center gap-2">
                      <span className="relative h-1.5 w-14 rounded-full bg-surface2" aria-hidden="true">
                        <span className="absolute inset-y-0 left-0 rounded-full bg-[#8990a2]" style={{ width: `${w.choke}%` }} />
                        <span className="absolute -inset-y-0.5 w-px bg-ink/60" style={{ left: `${spec.choke}%` }} />
                      </span>
                      <span className="w-8 font-mono text-xs tabular-nums text-muted">{fmt(w.choke)}%</span>
                    </span>
                  </td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink">{fmt(rate, digits)}</td>
                  <td className={`py-1.5 pr-2 text-right font-mono text-xs tabular-nums ${big ? TONE_TEXT[better ? "ok" : "bad"] : "text-dim"}`}>
                    {pct === null ? "—" : `${d >= 0 ? "+" : "−"}${fmt(Math.abs(d), digits)} (${Math.abs(pct).toFixed(0)}%)`}
                  </td>
                  <td className="py-1.5 pr-2 text-right font-mono text-xs tabular-nums text-muted">{fmt(w.wc * 100)}%</td>
                  <td className="py-1.5 text-right font-mono text-xs tabular-nums text-muted">{fmt(w.whp)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-line-strong text-ink">
              <td className="py-1.5 pr-2 text-xs font-semibold" colSpan={3}>
                Platform
              </td>
              <td className="py-1.5 pr-2 text-right font-mono font-semibold tabular-nums">{fmt(sim.wells.reduce((a, w) => a + w[product], 0), digits)}</td>
              <td className="py-1.5 pr-2 text-right font-mono text-xs tabular-nums text-muted" colSpan={3}>
                {unitOf(product)} <span className="ml-2" style={{ color: color(mode, product) }}>●</span> {labelOf(product)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-dim">Tick on the choke bar marks the normal setting. Select a well for its trend.</p>
    </Panel>
  );
}

function ProcessPanel({ sim, mode }: { sim: Sim; mode: ChartMode }) {
  const values = { hp: sim.hpSep, oilExport: sim.oilExport, gasExport: sim.gasExport, flare: sim.flare };
  const trainA = sim.trainA === 1 ? (sim.scenario?.kind === "compressor" ? "Restarted" : "Running") : "Tripped";
  return (
    <Panel
      className="lg:col-span-7"
      title="Process and export"
      subtitle="Live, topsides and export"
      aside={
        <div className="flex gap-2 text-xs">
          <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 ${sim.trainA ? "border-line text-muted" : "border-transparent bg-[#e0334a]/10 font-medium text-[#d42a3f] [[data-theme=dark]_&]:text-[#ff5d6c]"}`}>
            {sim.trainA ? <span className="size-1.5 rounded-full bg-[#8990a2]" aria-hidden="true" /> : <PriorityIcon priority={1} />}
            Train A {trainA}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-muted">
            <span className="size-1.5 rounded-full bg-[#8990a2]" aria-hidden="true" />
            Train B Running
          </span>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {PROCESS.map((p) => {
          const v = values[p.id];
          const t = processTone(p.id, v);
          const band = p.bands.find((b) => b[2] === null) ?? p.bands[0];
          const normal = [band[0], band[1]];
          const word = !t ? "In band" : v > band[1] ? (t === "bad" ? "High high" : "High") : t === "bad" ? "Low low" : "Low";
          return (
            <div key={p.id} className="flex items-center gap-1 rounded-xl border border-line py-2 pl-1 pr-3">
              <Live
                key={mode}
                type="angulargauge"
                label={`${p.label} gauge at ${v.toFixed(p.digits)} ${p.unit}`}
                className="h-[112px] w-[150px] shrink-0"
                version={sim.tick}
                source={() => processGauge(p.id, v, mode)}
                feed={() => valueFeed(v)}
              />
              <div className="min-w-0">
                <p className={LABEL}>{p.label}</p>
                <p className={`mt-1.5 text-2xl font-light tabular-nums leading-none tracking-tight ${t ? TONE_TEXT[t] : "text-ink"}`}>
                  {fmt(v, p.digits)}
                  <span className="ml-1 text-xs text-dim">{p.unit}</span>
                </p>
                <p className="mt-1.5 font-mono text-[10px] tabular-nums text-dim">
                  Normal {normal[0]}–{normal[1]}
                </p>
                <p className={`mt-0.5 text-[11px] font-medium ${t ? TONE_TEXT[t] : "text-dim"}`}>{word}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4">
        <p className="flex items-baseline justify-between gap-3 text-xs">
          <span className={LABEL}>Flared today, MMscf</span>
          <span className="tabular-nums text-muted">
            <span className={sim.today.flare > FLARE_ALLOWANCE ? TONE_TEXT.bad : "text-ink"}>{fmt(sim.today.flare, 2)}</span> of {FLARE_ALLOWANCE} allowance
          </span>
        </p>
        <Live
          key={mode}
          type="hbullet"
          label={`Flared today ${sim.today.flare.toFixed(2)} MMscf against a ${FLARE_ALLOWANCE} MMscf daily allowance`}
          className="h-[46px] w-full"
          version={Math.floor(sim.tick / 3)}
          source={() => flareBullet(sim.today.flare, mode)}
        />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3 text-xs">
        <Stat label="Gas export" value={`${fmt(sim.exportRate, 1)} MMscf/d`} />
        <Stat label="Fuel gas" value="4.2 MMscf/d" />
        <Stat label="Compression" value={`${36 * (1 + sim.trainA)} MMscf/d`} />
      </dl>
    </Panel>
  );
}

function MetoceanPanel({ sim, mode }: { sim: Sim; mode: ChartMode }) {
  const tone = (lvl: number): Tone | null => (lvl === 2 ? "bad" : lvl === 1 ? "warn" : null);
  return (
    <Panel className="lg:col-span-5" title="Metocean" subtitle="Live, last 2 hours">
      <dl className="mb-2 grid grid-cols-4 gap-2">
        <Reading label="Hs" value={fmt(sim.hs, 1)} unit="m" tone={sim.hs > 6 ? "bad" : sim.hs > 4 ? "warn" : null} />
        <Reading label="Wind" value={fmt(sim.wind)} unit="kn" tone={sim.wind > 55 ? "bad" : sim.wind > 40 ? "warn" : null} />
        <div className="min-w-0">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-dim">From</dt>
          <dd className="flex items-center gap-1.5 text-lg font-light tabular-nums text-ink">
            <svg viewBox="0 0 16 16" className="size-3.5 text-muted" style={{ transform: `rotate(${sim.dir + 180}deg)` }} aria-hidden="true">
              <path d="M8 1.5 12 13 8 10.5 4 13Z" fill="currentColor" />
            </svg>
            {fmt(sim.dir)}°
          </dd>
        </div>
        <Reading label="Period" value={fmt(sim.period, 1)} unit="s" tone={null} />
      </dl>
      <Live key={mode} type="mscombidy2d" label="Live chart of significant wave height against mean wind speed" className="h-[220px]" version={`${Math.floor(sim.tick / 2)}`} hold source={() => metSource(sim.samples, mode)} />
      <Key
        className="mt-1"
        items={[
          { label: "Wave height", color: color(mode, "hs") },
          { label: "Mean wind", color: color(mode, "wind"), shape: "line" },
          { label: "Crane 4 m", color: toneColor(mode, "warn"), shape: "dash" },
          { label: "Motion 6 m", color: toneColor(mode, "bad"), shape: "dash" },
        ]}
      />
      <ul className="mt-2 grid grid-cols-1 gap-x-4 sm:grid-cols-2" aria-label="Operating limits">
        {LIMITS.map((l) => {
          const lvl = sim.limits[l.id];
          const t = tone(lvl);
          return (
            <li key={l.id} className="flex items-center justify-between gap-2 border-b border-line py-1.5 text-xs">
              <span className="min-w-0">
                <span className="block truncate text-ink">{l.label}</span>
                <span className="block font-mono text-[10px] text-dim">{l.rule}</span>
              </span>
              <span className={`inline-flex shrink-0 items-center gap-1.5 ${t ? `font-medium ${TONE_TEXT[t]}` : "text-muted"}`}>
                {lvl === 2 ? <PriorityIcon priority={l.id === "transfer" ? 3 : 2} /> : lvl === 1 ? <span className={`size-2 rotate-45 ${TONE_BG.warn}`} aria-hidden="true" /> : <span className="size-2 rounded-full bg-[#8990a2]" aria-hidden="true" />}
                {l.id === "motion" && lvl === 2 ? "Cut back" : LIMIT_WORD[lvl]}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Reading({ label, value, unit, tone }: { label: string; value: string; unit: string; tone: Tone | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-[0.12em] text-dim">{label}</dt>
      <dd className={`text-lg font-light tabular-nums ${tone ? TONE_TEXT[tone] : "text-ink"}`}>
        {value}
        <span className="ml-0.5 text-xs text-dim">{unit}</span>
      </dd>
    </div>
  );
}

function OpexPanel({ summary, periodName }: { summary: ReturnType<typeof summarize>; periodName: string }) {
  const rows = OPEX.map((o) => ({ ...o, actual: summary.opex[o.id], plan: summary.budget[o.id] }));
  const total = rows.reduce((a, r) => a + r.actual, 0);
  const plan = rows.reduce((a, r) => a + r.plan, 0);
  const unit = (total * 1000) / Math.max(1, summary.volume.boe);
  const unitPlan = (plan * 1000) / Math.max(1, summary.target.boe);
  const big = plan >= 20_000;
  const money = (k: number) => (big ? `${(k / 1000).toFixed(2)}M` : `${fmt(k)}k`);
  return (
    <Panel className="lg:col-span-5" title="OPEX against budget" subtitle={`${periodName}, USD`}>
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[340px] text-xs">
          <thead>
            <tr className="border-b border-line text-left text-[10px] uppercase tracking-[0.12em] text-dim">
              <th className="py-1.5 pr-2 font-medium">Category</th>
              <th className="py-1.5 pr-2 text-right font-medium">Actual</th>
              <th className="py-1.5 pr-2 text-right font-medium">Budget</th>
              <th className="py-1.5 pr-2 text-right font-medium">Var</th>
              <th className="py-1.5 text-right font-medium">
                <span className="sr-only">Status</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const over = r.actual > r.plan;
              const pct = (100 * (r.actual - r.plan)) / r.plan;
              return (
                <tr key={r.id} className="border-b border-line">
                  <td className="py-1.5 pr-2 text-ink">{r.label}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink">${money(r.actual)}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-muted">${money(r.plan)}</td>
                  <td className={`py-1.5 pr-2 text-right font-mono tabular-nums ${over ? TONE_TEXT.bad : TONE_TEXT.ok}`}>
                    {pct >= 0 ? "+" : "−"}
                    {Math.abs(pct).toFixed(1)}%
                  </td>
                  <td className="py-1.5 text-right">
                    <span className="inline-flex justify-end">
                      <Check ok={!over} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-b border-line font-semibold text-ink">
              <td className="py-2 pr-2">Total</td>
              <td className="py-2 pr-2 text-right font-mono tabular-nums">${money(total)}</td>
              <td className="py-2 pr-2 text-right font-mono tabular-nums text-muted">${money(plan)}</td>
              <td className={`py-2 pr-2 text-right font-mono tabular-nums ${total > plan ? TONE_TEXT.bad : TONE_TEXT.ok}`}>
                {total >= plan ? "+" : "−"}
                {Math.abs((100 * (total - plan)) / plan).toFixed(1)}%
              </td>
              <td className="py-2 text-right">
                <span className="inline-flex justify-end">
                  <Check ok={total <= plan} />
                </span>
              </td>
            </tr>
            <tr className="text-ink">
              <td className="py-2 pr-2">Unit cost</td>
              <td className="py-2 pr-2 text-right font-mono tabular-nums">${unit.toFixed(2)}</td>
              <td className="py-2 pr-2 text-right font-mono tabular-nums text-muted">${unitPlan.toFixed(2)}</td>
              <td className="py-2 pr-2 text-right text-[10px] uppercase tracking-[0.12em] text-dim" colSpan={2}>
                per boe
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Panel>
  );
}

const Trend = memo(function Trend({ history, product, from, to, mode }: { history: DayRecord[]; product: Product; from: number; to: number; mode: ChartMode }) {
  const key = `${product}|${history[history.length - 1].t}`;
  const [snap, setSnap] = useState<{ key: string; table: unknown } | null>(null);

  useEffect(() => {
    let active = true;
    makeDataTable(trendRows(history, product), TREND_SCHEMA).then((table) => {
      if (active) setSnap({ key, table });
    });
    return () => {
      active = false;
    };
  }, [key, history, product]);

  const ds = useMemo(() => (snap && snap.key === key ? trendSource(snap.table, history, product, { from, to }, mode) : null), [snap, key, history, product, from, to, mode]);
  if (!ds) return <div className="h-full animate-pulse rounded-lg bg-surface2" aria-hidden="true" />;
  return (
    <div role="img" aria-label={`Daily ${labelOf(product)} trend with 7-day and 30-day moving averages against target`} className="h-full">
      <FusionRender key={`${mode}|${key}|${from}|${to}`} packs={["timeseries"]} type="timeseries" width="100%" height="100%" dataFormat="json" dataSource={ds} />
    </div>
  );
});

