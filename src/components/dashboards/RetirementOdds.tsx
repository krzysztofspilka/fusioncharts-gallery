import { memo, useCallback, useMemo, useState } from "react";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { CONTROL, Kpi, KpiStrip, Panel, Segmented, StatusBar, StatusDot, TONE_SOFT, TONE_TEXT, useNarrow, useTick, type Status, type Tone } from "@/components/dashboards/kit";
import {
  compareSource,
  fanSource,
  gaugeSource,
  histogramSource,
  incomeSource,
  palette,
  tornadoSource,
  trackSource,
  verdict,
} from "@/components/dashboards/RetirementOdds.charts";
import { usePlanner, type Results } from "@/components/dashboards/RetirementOdds.planner";
import { Chart, Group, Key, LABEL, Legend, Placeholder, pushGauge, Slider, Updating, useThrottled } from "@/components/dashboards/RetirementOdds.parts";
import { AS_OF, COLA, CPI, YIELDS } from "@/components/dashboards/RetirementOdds.real";
import {
  ASSETS,
  DEFAULT_PLAN,
  dollars,
  FLOOR,
  money,
  normalize,
  PATHS,
  points,
  RANGES,
  ruleOf,
  RULES,
  SCENARIOS,
  scenarioOf,
  survival,
  type Outcome,
  type Plan,
  type PlanKey,
  type Rule,
  type ScenarioId,
  type View,
} from "@/components/dashboards/RetirementOdds.sim";

interface Control {
  key: PlanKey;
  label: string;
  format: (value: number) => string;
}

const years = (v: number) => String(v);
const share = (v: number) => `${v}%`;

const GROUPS: { title: string; controls: Control[] }[] = [
  {
    title: "Client",
    controls: [
      { key: "age", label: "Age today", format: years },
      { key: "retireAge", label: "Retire at", format: years },
      { key: "endAge", label: "Plan to age", format: years },
    ],
  },
  {
    title: "Saving",
    controls: [
      { key: "savings", label: "Savings today", format: money },
      { key: "monthly", label: "Saving a month", format: dollars },
    ],
  },
  {
    title: "Retirement income",
    controls: [
      { key: "spending", label: "Spending a year", format: money },
      { key: "pension", label: "Pension a year", format: (v) => (v === 0 ? "None" : money(v)) },
      { key: "pensionAge", label: "Pension from age", format: years },
    ],
  },
  {
    title: "Investments",
    controls: [
      { key: "stocksNow", label: "Stocks today", format: share },
      { key: "stocksLater", label: "Stocks at retirement", format: share },
      { key: "fee", label: "Fees a year", format: (v) => `${v.toFixed(2)}%` },
      { key: "inflation", label: "Inflation", format: (v) => `${v.toFixed(1)}%` },
    ],
  },
];

interface Alternative {
  retireAge: number;
  spending: number;
  rule: Rule;
}

const DEFAULT_ALT: Alternative = { retireAge: 67, spending: DEFAULT_PLAN.spending, rule: DEFAULT_PLAN.rule };
const FIRST_SEED = 2026;
const FIRST_YEAR = new Date().getFullYear();
const CYCLE_MS = 3500;
const RULE_OPTIONS = RULES.map((r) => ({ value: r.id, label: r.label }));
const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: "real", label: "Today's money" },
  { value: "nominal", label: "Future dollars" },
];

const STATUS_OF: Record<Tone, Status> = { ok: "normal", warn: "watch", bad: "critical", info: "normal" };

const SOURCES = [
  { name: "US Treasury yields", url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve" },
  { name: "BLS consumer prices", url: "https://www.bls.gov/cpi/" },
  { name: "SSA COLAs", url: "https://www.ssa.gov/oact/cola/colaseries.html" },
  { name: "SSA life table", url: "https://www.ssa.gov/oact/STATS/table4c6.html" },
];

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The latest CPI reading, and December 2025's, as a change on a year earlier. */
const CPI_LATEST = (() => {
  let i = CPI.values.length - 1;
  while (i > 0 && CPI.values[i] === null) i -= 1;
  const [y, m] = CPI.first.split("-").map(Number);
  const month = m - 1 + i;
  return { label: `${MONTH_NAMES[month % 12]} ${y + Math.floor(month / 12)}`, value: CPI.values[i] ?? 0, dec2025: CPI.values[11] ?? 0 };
})();
const AS_OF_LABEL = `${Number(AS_OF.slice(8, 10))} ${MONTH_NAMES[Number(AS_OF.slice(5, 7)) - 1]} ${AS_OF.slice(0, 4)}`;

const pct = (v: number) => `${Math.round(v * 100)}%`;
const at = (o: Outcome, view: View, value: number, t: number) => (view === "nominal" ? value * o.deflator[Math.min(t, o.deflator.length - 1)] : value);
const nextSeed = () => Math.floor(Math.random() * 900_000) + 100_000;

function ruleLabel(rule: Rule): string {
  return ruleOf(rule).label.toLowerCase();
}

export default function RetirementOdds() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [plan, setPlan] = useState<Plan>(DEFAULT_PLAN);
  const [alt, setAlt] = useState<Alternative>(DEFAULT_ALT);
  const [scenario, setScenario] = useState<ScenarioId>("base");
  const [view, setView] = useState<View>("real");
  const [seed, setSeed] = useState(FIRST_SEED);
  const [cycling, setCycling] = useState(false);

  useTick(() => setSeed(nextSeed()), CYCLE_MS, cycling);

  const planB = useMemo(() => normalize({ ...plan, ...alt }, "retireAge"), [plan, alt]);
  const { results, key } = usePlanner({ seed, scenario, plan, planB });

  const main = results.main;
  const active = main.active ?? main.base;
  const stressed = main.active !== null;
  const v = verdict(active.success);
  const retireAt = active.retireAge - active.age;
  const safeStale = !results.safe || results.safe.key !== key;

  const update = useCallback((k: PlanKey, value: number) => setPlan((prev) => normalize({ ...prev, [k]: value }, k)), []);
  const setRule = useCallback((rule: Rule) => setPlan((prev) => ({ ...prev, rule })), []);
  const pick = useCallback((id: ScenarioId) => setScenario((cur) => (cur === id && id !== "base" ? "base" : id)), []);

  const holds = active.holdsTo >= active.endAge;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <StatusBar
        status={STATUS_OF[v.tone]}
        title={`${v.text}, ${pct(active.success)} of markets fund the plan`}
        detail={`Spending ${money(plan.spending)} a year from ${plan.retireAge}, ${ruleLabel(plan.rule)} rule`}
        label="Plan status"
      >
        <Segmented label="Show money in" options={VIEW_OPTIONS} value={view} onChange={setView} />
        <button type="button" onClick={() => setSeed(nextSeed())} title="Draw 1,000 new random markets and recalculate the odds" className={CONTROL}>
          Rerun markets
        </button>
        <button
          type="button"
          aria-pressed={cycling}
          onClick={() => setCycling((c) => !c)}
          title="Rerun the markets every few seconds, to see how much the odds move by chance"
          className={cn(CONTROL, cycling && "border-brand2 bg-control-selected")}
        >
          <StatusDot tone="info" pulse={cycling} />
          Auto rerun
        </button>
      </StatusBar>

      {stressed && (
        <section aria-label="Stress view" className={cn("flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line px-4 py-3 text-sm sm:px-5", TONE_SOFT.warn)}>
          <span className={cn("font-semibold", TONE_TEXT.warn)}>Stress view, {scenarioOf(main.active?.scenario ?? scenario).label.toLowerCase()}</span>
          <span className="text-muted">
            Success <span className="font-medium tabular-nums text-ink">{pct(active.success)}</span>{" "}
            <span className="tabular-nums">({points(active.success - main.base.success)})</span>
          </span>
          <button type="button" onClick={() => setScenario("base")} className={cn(CONTROL, "ml-auto")}>
            Back to base plan
          </button>
        </section>
      )}

      <KpiStrip count={4}>
        <Kpi label="Spending at 90% odds" value={results.safe ? money(results.safe.spending) : "…"} note={safeStale ? "Updating" : "A year"} />
        <Kpi label="At retirement" value={money(at(active, view, active.atRetire, retireAt))} note={`Median at ${active.retireAge}`} />
        <Kpi label="Lowest income" value={money(active.lowIncome)} note="Worst 10%" tone={active.lowIncome < plan.spending * FLOOR - 1 ? "bad" : null} />
        <Kpi label="Holds until" value={`Age ${active.holdsTo}`} note={holds ? "Even in the worst 10%" : "Worst 10% fall short"} tone={holds ? "ok" : "warn"} />
      </KpiStrip>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        <Inputs plan={plan} update={update} setRule={setRule} />

        <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
          <FanPanel mode={mode} narrow={narrow} main={main} view={view} />
          <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
            <SuccessPanel mode={mode} narrow={narrow} main={main} floor={plan.spending * FLOOR} />
            <StressPanel stress={results.stress} stale={results.stress?.key !== key} scenario={scenario} onPick={pick} />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-12">
        <IncomePanel mode={mode} narrow={narrow} main={main} view={view} />
        <TornadoPanel mode={mode} narrow={narrow} tornado={results.tornado} stale={results.tornado?.key !== key} />
        <ComparePanel mode={mode} narrow={narrow} a={active} compare={results.compare} stale={results.compare?.key !== key} alt={planB} setAlt={setAlt} view={view} />
        <OutcomesPanel mode={mode} narrow={narrow} main={main} view={view} />
      </div>

      <p className="text-[13px] text-muted">
        Model estimate. Stock returns are assumed at {(ASSETS.stocks.mean * 100).toFixed(1)}% a year with a {(ASSETS.stocks.vol * 100).toFixed(0)}% swing;
        bond returns, inflation and the discount rate start from Treasury yields on {AS_OF_LABEL}. Not financial advice.
        <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          <span>Sources</span>
          {SOURCES.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
              {s.name}
            </a>
          ))}
        </span>
      </p>
    </div>
  );
}

/* ---------- Inputs ---------- */

const Inputs = memo(function Inputs({
  plan,
  update,
  setRule,
}: {
  plan: Plan;
  update: (key: PlanKey, value: number) => void;
  setRule: (rule: Rule) => void;
}) {
  return (
    <aside className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4 max-xl:order-last sm:p-5" aria-label="Plan inputs">
      {GROUPS.map((g) => (
        <Group key={g.title} title={g.title}>
          {g.controls.map((c) => (
            <Slider
              key={c.key}
              id={`ro-${c.key}`}
              label={c.label}
              value={plan[c.key]}
              min={RANGES[c.key].min}
              max={RANGES[c.key].max}
              step={RANGES[c.key].step}
              format={c.format}
              onChange={(value) => update(c.key, value)}
            />
          ))}
          {g.title === "Client" && <Survival age={plan.age} to={plan.endAge} />}
          {g.title === "Retirement income" && (
            <div className="flex flex-col gap-1.5" title={ruleOf(plan.rule).note}>
              <span className="text-sm text-muted">Spending rule</span>
              <Segmented label="Spending rule" options={RULE_OPTIONS} value={plan.rule} onChange={setRule} />
            </div>
          )}
        </Group>
      ))}

      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-xl border border-line bg-surface2 px-3.5 py-3 text-sm">
        <dt className={LABEL}>Market today</dt>
        <dd className={cn(LABEL, "text-right")}>{AS_OF_LABEL}</dd>
        <dt className="text-muted">10-year Treasury</dt>
        <dd className="text-right tabular-nums text-ink">{YIELDS.nominal10.toFixed(2)}%</dd>
        <dt className="text-muted">10-year TIPS, real</dt>
        <dd className="text-right tabular-nums text-ink">{YIELDS.real10.toFixed(2)}%</dd>
        <dt className="text-muted">CPI, year to {CPI_LATEST.label.slice(0, 3)}</dt>
        <dd className="text-right tabular-nums text-ink">{CPI_LATEST.value.toFixed(1)}%</dd>
        <dt className="text-muted">COLA in 2027</dt>
        <dd className="text-right tabular-nums text-ink">{COLA[2027].toFixed(1)}%</dd>
      </dl>
    </aside>
  );
});

/** How many people of the client's age live to the end of the plan, from the SSA's life table. */
function Survival({ age, to }: { age: number; to: number }) {
  const men = survival("male", age, to);
  const women = survival("female", age, to);
  return (
    <p className="text-[13px] leading-relaxed text-muted">
      Of people aged {age}, {pct(men)} of men and {pct(women)} of women live to {to}
    </p>
  );
}

/* ---------- Portfolio fan ---------- */

const FanPanel = memo(function FanPanel({ mode, narrow, main, view }: { mode: ChartMode; narrow: boolean; main: Results["main"]; view: View }) {
  const shown = useThrottled(main, 120);
  const o = shown.active ?? shown.base;
  const ref = shown.active ? shown.base : null;
  const c = palette(mode);
  const source = useMemo(() => fanSource(mode, o, ref, view, narrow, FIRST_YEAR), [mode, o, ref, view, narrow]);
  const end = o.endAge - o.age;
  return (
    <Panel
      className="xl:flex-1"
      title="Portfolio over time"
      aside={
        <Legend>
          <Key color={c.brand} alpha={mode === "dark" ? 0.62 : 0.44} label="Middle 50%" />
          <Key color={c.brand} alpha={mode === "dark" ? 0.3 : 0.2} label="80% of markets" />
          <Key color={c.line} kind="line" label="Median" />
          <Key color={c.warn} kind="dash" label="Worst 10%" />
          {ref && <Key color={c.muted} kind="dash" label="Base median" />}
        </Legend>
      }
    >
      <Chart
        key={`${mode}-${narrow}`}
        type="stackedarea2dlinedy"
        source={source}
        label={`Fan chart of the portfolio from age ${o.age} to ${o.endAge}. Median ${money(at(o, view, o.atRetire, o.retireAge - o.age))} at retirement. Median ${money(at(o, view, o.finalMid, end))} and worst 10% ${money(at(o, view, o.finalLow, end))} at ${o.endAge}.`}
        className="h-[320px] w-full sm:h-[400px] xl:h-auto xl:min-h-[400px] xl:flex-1"
      />
    </Panel>
  );
});

/* ---------- Success gauge ---------- */

const SuccessPanel = memo(function SuccessPanel({ mode, narrow, main, floor }: { mode: ChartMode; narrow: boolean; main: Results["main"]; floor: number }) {
  const shown = useThrottled(main, 120);
  const o = shown.active ?? shown.base;
  const ref = shown.active ? shown.base : null;
  const value = Math.round(o.success * 100);
  const source = useMemo(() => gaugeSource(mode, value, ref ? Math.round(ref.success * 100) : null), [mode, value, ref]);
  const track = useMemo(() => trackSource(mode, o, ref), [mode, o, ref]);
  return (
    <Panel title="Plan success" subtitle="Spending stays above 80% of target">
      <Chart
        key={`${mode}-${narrow}`}
        type="angulargauge"
        source={source}
        push={pushGauge}
        label={`Gauge showing a ${value}% chance that spending stays above ${money(floor)} a year${ref ? `, against ${Math.round(ref.success * 100)}% for the base plan` : ""}`}
        className="h-[200px] w-full"
      />
      {ref && <p className="mt-1 text-center text-[13px] text-muted">The faint needle is the base plan</p>}
      {o.rule === "guardrails" && <p className="mt-1 text-center text-[13px] text-muted">Guardrails cut spending in {pct(o.cutShare)} of markets</p>}
      <p className={cn(LABEL, "mt-4")}>Still on track, by age</p>
      <Chart
        key={`track-${mode}-${narrow}`}
        type="mscombi2d"
        source={track}
        label={`Area chart of the share of markets still on track from age ${o.retireAge}, falling to ${pct(o.success)} by age ${o.endAge}`}
        className="mt-1 min-h-[120px] w-full flex-1"
      />
    </Panel>
  );
});

/* ---------- Stress tests ---------- */

const StressPanel = memo(function StressPanel({
  stress,
  stale,
  scenario,
  onPick,
}: {
  stress: Results["stress"];
  stale: boolean;
  scenario: ScenarioId;
  onPick: (id: ScenarioId) => void;
}) {
  const base = stress?.rows.find((r) => r.scenario === "base");
  return (
    <Panel title="Stress tests" subtitle="Select one to apply it everywhere" aside={<Updating on={stale} />}>
      <ul className="flex flex-1 flex-col justify-between gap-2" aria-label="Stress scenarios">
        {SCENARIOS.map((s) => {
          const row = stress?.rows.find((r) => r.scenario === s.id);
          const on = scenario === s.id;
          const tone = row ? verdict(row.success).tone : null;
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(s.id)}
                className={cn(
                  "flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition",
                  on ? "border-brand bg-brand/10" : "border-line hover:border-line-strong",
                )}
              >
                <span className="min-w-0 truncate text-sm font-medium text-ink" title={s.note}>
                  {s.label}
                </span>
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span className={cn("text-base font-medium", tone ? TONE_TEXT[tone] : "text-dim")}>{row ? pct(row.success) : "…"}</span>
                  <span className="w-14 text-right text-[13px] text-muted">{row && base && s.id !== "base" ? points(row.success - base.success) : ""}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
});

/* ---------- Income by source ---------- */

const IncomePanel = memo(function IncomePanel({ mode, narrow, main, view }: { mode: ChartMode; narrow: boolean; main: Results["main"]; view: View }) {
  const shown = useThrottled(main, 200);
  const o = shown.active ?? shown.base;
  const c = palette(mode);
  const source = useMemo(() => incomeSource(mode, o, view, narrow), [mode, o, view, narrow]);
  return (
    <Panel className="xl:col-span-7" title="Retirement income by source" subtitle={`Median market, a year, ${view === "real" ? "today's money" : "future dollars"}`}>
      <Legend className="mb-2">
        <Key color={c.teal} label="Pension" />
        <Key color={c.brand} label="Portfolio" />
        <Key color={c.bad} alpha={0.45} label="Below target" />
        <Key color={c.ink} kind="dash" label="Target" />
        <Key color={c.warn} kind="line" label="Worst 10%" />
      </Legend>
      <Chart
        key={`${mode}-${narrow}`}
        type="stackedcolumn2dline"
        source={source}
        label={`Stacked columns of yearly income from age ${o.retireAge} to ${o.endAge - 1}, split into pension and portfolio withdrawals, with the target and the worst 10% of markets as lines`}
        className="min-h-[280px] w-full flex-1"
      />
    </Panel>
  );
});

/* ---------- Sensitivity ---------- */

const TornadoPanel = memo(function TornadoPanel({ mode, narrow, tornado, stale }: { mode: ChartMode; narrow: boolean; tornado: Results["tornado"]; stale: boolean }) {
  const c = palette(mode);
  const rows = useMemo(() => tornado?.rows.slice(0, 8) ?? [], [tornado]);
  const source = useMemo(() => (tornado ? tornadoSource(mode, rows, tornado.base, narrow) : null), [mode, rows, tornado, narrow]);
  const top = rows[0];
  return (
    <Panel className="xl:col-span-5" title="What moves the odds" subtitle="Success change when one input moves" aside={<Updating on={stale} />}>
      <Legend className="mb-2">
        <Key color={c.info} label="Lower setting" />
        <Key color={c.brand} label="Higher setting" />
      </Legend>
      {source && tornado ? (
        <Chart
          key={`${mode}-${narrow}`}
          type="msbar2d"
          source={source}
          label={`Bar chart of how plan success changes when each input moves one step. ${rows.map((r) => `${r.label} from ${pct(r.low)} to ${pct(r.high)}`).join(". ")}.`}
          className="h-[280px] w-full"
        />
      ) : (
        <Placeholder className="h-[280px]" text="Re-running the plan for each input" />
      )}
      <p className="mt-2 text-[13px] text-muted">
        {top && tornado
          ? `${top.label} matters most. ${top.lowText} gives ${pct(top.low)}. ${top.highText} gives ${pct(top.high)}.`
          : "Each bar re-runs the same markets with one input changed."}
      </p>
    </Panel>
  );
});

/* ---------- Plan A against plan B ---------- */

const ComparePanel = memo(function ComparePanel({
  mode,
  narrow,
  a,
  compare,
  stale,
  alt,
  setAlt,
  view,
}: {
  mode: ChartMode;
  narrow: boolean;
  a: Outcome;
  compare: Results["compare"];
  stale: boolean;
  alt: Plan;
  setAlt: (update: (prev: Alternative) => Alternative) => void;
  view: View;
}) {
  const c = palette(mode);
  const shownA = useThrottled(a, 200);
  const b = compare?.outcome ?? null;
  const source = useMemo(() => (b ? compareSource(mode, shownA, b, view, narrow) : null), [mode, shownA, b, view, narrow]);
  const endA = a.endAge - a.age;
  const rows: { label: string; a: string; b: string; tone?: string }[] = [
    { label: "Plan success", a: pct(a.success), b: b ? pct(b.success) : "…", tone: b ? TONE_TEXT[verdict(b.success).tone] : undefined },
    { label: "At retirement", a: money(at(a, view, a.atRetire, a.retireAge - a.age)), b: b ? money(at(b, view, b.atRetire, b.retireAge - b.age)) : "…" },
    { label: `Left at ${a.endAge}`, a: money(at(a, view, a.finalMid, endA)), b: b ? money(at(b, view, b.finalMid, b.endAge - b.age)) : "…" },
    { label: "Lowest income", a: money(a.lowIncome), b: b ? money(b.lowIncome) : "…" },
  ];
  return (
    <Panel className="xl:col-span-7" title="Plan A against plan B" subtitle="Same markets, two plans" aside={<Updating on={stale} />}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <Slider
            id="ro-b-retire"
            label="Plan B retires at"
            value={alt.retireAge}
            min={RANGES.retireAge.min}
            max={RANGES.retireAge.max}
            step={1}
            format={years}
            onChange={(value) => setAlt((prev) => ({ ...prev, retireAge: value }))}
          />
          <Slider
            id="ro-b-spend"
            label="Plan B spending"
            value={alt.spending}
            min={RANGES.spending.min}
            max={RANGES.spending.max}
            step={RANGES.spending.step}
            format={money}
            onChange={(value) => setAlt((prev) => ({ ...prev, spending: value }))}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] text-muted">Plan B rule</span>
            <Segmented label="Plan B spending rule" options={RULE_OPTIONS} value={alt.rule} onChange={(rule) => setAlt((prev) => ({ ...prev, rule }))} />
          </div>
          <table className="mt-1 w-full text-sm">
            <caption className="sr-only">Plan A and plan B side by side</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={cn(LABEL, "py-1.5 text-left font-normal")}>
                  <span className="sr-only">Measure</span>
                </th>
                <th scope="col" className={cn(LABEL, "py-1.5 text-right font-normal")}>
                  Plan A
                </th>
                <th scope="col" className={cn(LABEL, "py-1.5 text-right font-normal")}>
                  Plan B
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-line last:border-0">
                  <th scope="row" className="py-1.5 text-left font-normal text-muted">
                    {r.label}
                  </th>
                  <td className={cn("py-1.5 text-right tabular-nums", r.label === "Plan success" ? TONE_TEXT[verdict(a.success).tone] : "text-ink")}>{r.a}</td>
                  <td className={cn("py-1.5 text-right font-medium tabular-nums", r.tone ?? "text-ink")}>{r.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex min-w-0 flex-col">
          <Legend className="mb-2">
            <Key color={c.line} kind="line" label="Plan A" />
            <Key color={c.teal} kind="line" label="Plan B" />
            <Key color={c.muted} kind="dash" label="Worst 10%" />
          </Legend>
          {source && b ? (
            <Chart
              key={`${mode}-${narrow}`}
              type="msline"
              source={source}
              label={`Line chart of the median and worst 10% portfolio for plan A and plan B. Plan A success ${pct(a.success)}. Plan B success ${pct(b.success)}.`}
              className="min-h-[280px] w-full flex-1"
            />
          ) : (
            <Placeholder className="min-h-[280px] flex-1" text="Running plan B" />
          )}
        </div>
      </div>
    </Panel>
  );
});

/* ---------- Outcomes histogram ---------- */

const OutcomesPanel = memo(function OutcomesPanel({ mode, narrow, main, view }: { mode: ChartMode; narrow: boolean; main: Results["main"]; view: View }) {
  const shown = useThrottled(main, 200);
  const o = shown.active ?? shown.base;
  const source = useMemo(() => histogramSource(mode, o, view, narrow), [mode, o, view, narrow]);
  const end = o.endAge - o.age;
  let ranOut = 0;
  while (ranOut < o.finals.length && o.finals[ranOut] < 1_000) ranOut += 1;
  return (
    <Panel className="xl:col-span-5" title={`Where ${PATHS.toLocaleString("en-US")} markets end`} subtitle={`Portfolio left at ${o.endAge}, ${view === "real" ? "today's money" : "future dollars"}`}>
      <Chart
        key={`${mode}-${narrow}`}
        type="column2d"
        source={source}
        label={`Histogram of the portfolio left at age ${o.endAge}. ${pct(ranOut / PATHS)} of markets ran out. Median ${money(at(o, view, o.finalMid, end))}.`}
        className="min-h-[240px] w-full flex-1"
      />
    </Panel>
  );
});
