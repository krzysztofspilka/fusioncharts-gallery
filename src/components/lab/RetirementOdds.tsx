"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { BRAND, fanSource, gaugeSource, histogramSource, tones } from "@/components/lab/RetirementOdds.charts";
import { ASSETS, money, PATHS, portfolio, simulate, type Plan } from "@/components/lab/RetirementOdds.sim";

interface Control {
  key: keyof Plan;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
}

const CONTROLS: Control[] = [
  { key: "start", label: "Starting savings", min: 0, max: 1_000_000, step: 5_000, format: money },
  { key: "monthly", label: "Monthly contribution", min: 0, max: 5_000, step: 50, format: (v) => `$${v.toLocaleString("en-US")}` },
  { key: "years", label: "Years to retirement", min: 5, max: 45, step: 1, format: (v) => `${v} years` },
  { key: "stocks", label: "Stock allocation", min: 0, max: 100, step: 5, format: (v) => `${v}% stocks` },
  { key: "goal", label: "Savings goal", min: 250_000, max: 5_000_000, step: 50_000, format: money },
];

const DEFAULT_PLAN: Plan = { start: 75_000, monthly: 1_000, years: 30, stocks: 70, goal: 1_000_000 };
const FIRST_SEED = 2026;
const FIRST_YEAR = new Date().getFullYear();
const PACKS: Pack[] = ["charts", "widgets"];
const CHART_INTERVAL = 160;
const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

const NARROW = "(max-width: 640px)";

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useNarrow(): boolean {
  return useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
}

function status(chance: number, mode: ChartMode) {
  const tone = tones(mode);
  if (chance >= 80) return { text: "On track", color: tone.green };
  if (chance >= 50) return { text: "Borderline", color: tone.amber };
  return { text: "Off track", color: tone.red };
}

function Placeholder() {
  return <div className="h-full w-full animate-pulse rounded-xl bg-surface2" />;
}

const Gauge = memo(
  function Gauge({ mode, value, onChart }: { mode: ChartMode; value: number; onChart: (chart: FusionChartInstance) => void }) {
    return (
      <FusionRender
        key={mode}
        packs={PACKS}
        type="angulargauge"
        width="100%"
        height="100%"
        dataFormat="json"
        dataSource={gaugeSource(mode, value)}
        onRender={onChart}
        fallback={<Placeholder />}
      />
    );
  },
  (a, b) => a.mode === b.mode,
);

function Readout({ label, value, note, color }: { label: string; value: string; note: string; color?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-surface p-4 sm:p-5">
      <span className={LABEL}>{label}</span>
      <span className="truncate text-3xl font-light tabular-nums tracking-tight text-ink sm:text-[2.5rem] sm:leading-[1.1]" style={color ? { color } : undefined}>
        {value}
      </span>
      <span className="truncate text-xs text-muted">{note}</span>
    </div>
  );
}

function Swatch({ color, alpha = 1, line }: { color: string; alpha?: number; line?: "solid" | "dashed" }) {
  if (line) {
    return <span className="inline-block w-4 border-t-2" style={{ borderColor: color, borderTopStyle: line }} />;
  }
  return <span className="inline-block h-2.5 w-3.5 rounded-[3px]" style={{ backgroundColor: color, opacity: alpha }} />;
}

export default function RetirementOdds() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [plan, setPlan] = useState<Plan>(DEFAULT_PLAN);
  const [seed, setSeed] = useState(FIRST_SEED);
  const gaugeRef = useRef<FusionChartInstance | null>(null);

  const outcome = useMemo(() => simulate(plan, seed), [plan, seed]);
  const chance = Math.round(outcome.success * 100);
  const tone = tones(mode);
  const verdict = status(chance, mode);
  const finalBand = outcome.bands[outcome.bands.length - 1];
  const mix = portfolio(plan.stocks);

  const [shown, setShown] = useState(() => ({ plan, outcome }));
  const pushedAt = useRef(0);
  const shownChance = Math.round(shown.outcome.success * 100);

  useEffect(() => {
    const wait = Math.max(0, pushedAt.current + CHART_INTERVAL - performance.now());
    const timer = window.setTimeout(() => {
      pushedAt.current = performance.now();
      setShown({ plan, outcome });
    }, wait);
    return () => window.clearTimeout(timer);
  }, [plan, outcome]);

  const [trailing, setTrailing] = useState(shown);

  useEffect(() => {
    const timer = window.setTimeout(() => setTrailing(shown), 40);
    return () => window.clearTimeout(timer);
  }, [shown]);

  const fan = useMemo(() => fanSource(mode, shown.plan, shown.outcome, FIRST_YEAR, narrow), [mode, shown, narrow]);
  const bins = useMemo(() => histogramSource(mode, trailing.plan, trailing.outcome), [mode, trailing]);

  useEffect(() => {
    gaugeRef.current?.feedData(`&value=${shownChance}`);
  }, [shownChance]);

  const onGauge = useCallback((chart: FusionChartInstance) => {
    gaugeRef.current = chart;
  }, []);

  const update = (key: keyof Plan, value: number) => setPlan((prev) => ({ ...prev, [key]: value }));
  const rerun = () => setSeed(Math.floor(Math.random() * 1_000_000) + 1);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5" aria-label="Plan inputs">
          <h2 className={LABEL}>Your plan</h2>
          {CONTROLS.map((c) => (
            <div key={c.key} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={`ro-${c.key}`} className="text-sm text-muted">
                  {c.label}
                </label>
                <span className="text-sm font-medium tabular-nums text-ink">{c.format(plan[c.key])}</span>
              </div>
              <input
                id={`ro-${c.key}`}
                type="range"
                min={c.min}
                max={c.max}
                step={c.step}
                value={plan[c.key]}
                aria-valuetext={c.format(plan[c.key])}
                onChange={(e) => update(c.key, Number(e.target.value))}
                className="w-full accent-[#6d4bff]"
              />
            </div>
          ))}

          <dl className="grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-1.5 rounded-xl border border-line bg-surface2 px-3.5 py-3 text-xs">
            <dt className={LABEL}>Assumed</dt>
            <dd className={`${LABEL} text-right`}>Return</dd>
            <dd className={`${LABEL} text-right`}>Swing</dd>
            <dt className="text-muted">Stocks</dt>
            <dd className="text-right tabular-nums text-ink">{(ASSETS.stocks.mean * 100).toFixed(1)}%</dd>
            <dd className="text-right tabular-nums text-ink">{(ASSETS.stocks.vol * 100).toFixed(1)}%</dd>
            <dt className="text-muted">Bonds</dt>
            <dd className="text-right tabular-nums text-ink">{(ASSETS.bonds.mean * 100).toFixed(1)}%</dd>
            <dd className="text-right tabular-nums text-ink">{(ASSETS.bonds.vol * 100).toFixed(1)}%</dd>
            <dt className="font-medium text-ink">Your mix</dt>
            <dd className="text-right font-medium tabular-nums text-brand">{(mix.mean * 100).toFixed(1)}%</dd>
            <dd className="text-right font-medium tabular-nums text-brand">{(mix.vol * 100).toFixed(1)}%</dd>
          </dl>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
            <button type="button" onClick={rerun} className="rounded-lg bg-brand px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-brand2">
              Run again
            </button>
            <span className="text-right font-mono text-[11px] leading-4 text-dim">
              {PATHS.toLocaleString("en-US")} paths
              <br />
              {outcome.ms.toFixed(1)} ms, seed {seed}
            </span>
          </div>
        </aside>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface" aria-label="Simulated outcome">
          <div className="grid grid-cols-2 gap-px border-b border-line bg-line sm:grid-cols-4">
            <Readout label="Median balance" value={money(finalBand.p50)} note={`In ${FIRST_YEAR + plan.years}`} />
            <Readout label="Chance of goal" value={`${chance}%`} note={verdict.text} color={verdict.color} />
            <Readout label="Bad case" value={money(finalBand.p5)} note="5th percentile" />
            <Readout label="You put in" value={money(outcome.contributed)} note={`Over ${plan.years} years`} />
          </div>
          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
              <h3 className={LABEL}>Balance over time</h3>
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <li className="flex items-center gap-1.5">
                  <Swatch color={BRAND} alpha={mode === "dark" ? 0.62 : 0.44} />
                  Middle 50%
                </li>
                <li className="flex items-center gap-1.5">
                  <Swatch color={BRAND} alpha={mode === "dark" ? 0.3 : 0.2} />
                  90% of futures
                </li>
                <li className="flex items-center gap-1.5">
                  <Swatch color={mode === "dark" ? "#b9a6ff" : "#4a2fd6"} line="solid" />
                  Median
                </li>
                <li className="flex items-center gap-1.5">
                  <Swatch color={tone.goal} line="dashed" />
                  Goal
                </li>
              </ul>
            </div>
            <div
              role="img"
              aria-label={`Fan chart of simulated balances. Median ${money(finalBand.p50)} by ${FIRST_YEAR + plan.years}. 90% of futures end between ${money(finalBand.p5)} and ${money(finalBand.p95)}.`}
              className="mt-3 h-[360px]"
            >
              <FusionRender
                key={mode}
                packs={PACKS}
                type="stackedarea2dlinedy"
                width="100%"
                height="100%"
                dataFormat="json"
                dataSource={fan}
                fallback={<Placeholder />}
              />
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex flex-col rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-label="Chance of reaching the goal">
          <div className="flex items-center justify-between gap-3">
            <h3 className={LABEL}>Chance of reaching goal</h3>
            <span className="rounded-md border border-line px-2 py-0.5 text-xs font-medium" style={{ color: verdict.color }}>
              {verdict.text}
            </span>
          </div>
          <div role="img" aria-label={`Gauge showing a ${chance}% chance of reaching ${money(plan.goal)}`} className="mt-3 h-[230px]">
            <Gauge mode={mode} value={shownChance} onChart={onGauge} />
          </div>
          <p className="mt-1 text-center text-xs text-muted">Share of futures that reach {money(plan.goal)}</p>
        </section>

        <section className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-label="Distribution of final balances">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
            <h3 className={LABEL}>Where {PATHS.toLocaleString("en-US")} futures end</h3>
            <ul className="flex items-center gap-4 text-xs text-muted">
              <li className="flex items-center gap-1.5">
                <Swatch color={BRAND} />
                Reach goal
              </li>
              <li className="flex items-center gap-1.5">
                <Swatch color={tone.short} />
                Fall short
              </li>
            </ul>
          </div>
          <div role="img" aria-label={`Histogram of final balances. ${chance}% of futures reach the goal.`} className="mt-3 h-[250px]">
            <FusionRender
              key={mode}
              packs={PACKS}
              type="column2d"
              width="100%"
              height="100%"
              dataFormat="json"
              dataSource={bins}
              fallback={<Placeholder />}
            />
          </div>
        </section>
      </div>

      <p className="text-xs text-dim">Simulated from assumed returns. Not financial advice.</p>
    </div>
  );
}
