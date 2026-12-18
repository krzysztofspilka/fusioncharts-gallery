"use client";

import type { ChartMode } from "@/lib/skins";
import {
  budgetEbitda,
  budgetGross,
  CHANNELS,
  COUNTRIES,
  ebitda,
  grossProfit,
  money,
  PERIODS,
  PRODUCTS,
  REGIONS,
  signedMoney,
  TIERS,
  type Dim,
  type Filters,
  type Totals,
} from "@/components/dashboards/RevenueDrilldown.data";
import { DOWN, UP } from "@/components/dashboards/RevenueDrilldown.viz";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";
export const CARD = "rounded-2xl border border-line bg-surface";

const SELECT =
  "h-9 w-full min-w-0 rounded-lg border border-line bg-surface2 px-2.5 text-sm text-ink outline-none transition hover:border-line-strong focus-visible:border-brand";

function tone(mode: ChartMode, good: boolean): string {
  return good ? UP[mode] : DOWN[mode];
}

export function FilterBar({ filters, onChange, onReset }: { filters: Filters; onChange: (patch: Partial<Filters>) => void; onReset: () => void }) {
  const num = (v: string) => (v === "" ? null : Number(v));
  const fields = [
    { id: "period", label: "Period", value: filters.period, options: PERIODS.map((p) => ({ value: p.id, label: p.label })), set: (v: string) => onChange({ period: v }) },
    { id: "region", label: "Region", value: filters.region ?? "", options: [{ value: "", label: "All regions" }, ...REGIONS.map((r, i) => ({ value: String(i), label: r.name }))], set: (v: string) => onChange({ region: num(v), country: null }) },
    { id: "product", label: "Product line", value: filters.product ?? "", options: [{ value: "", label: "All product lines" }, ...PRODUCTS.map((p, i) => ({ value: String(i), label: p }))], set: (v: string) => onChange({ product: num(v) }) },
    { id: "channel", label: "Channel", value: filters.channel ?? "", options: [{ value: "", label: "All channels" }, ...CHANNELS.map((c, i) => ({ value: String(i), label: c }))], set: (v: string) => onChange({ channel: num(v) }) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end">
      {fields.map((f) => (
        <label key={f.id} className="flex min-w-0 flex-col gap-1.5">
          <span className={LABEL}>{f.label}</span>
          <select className={SELECT} value={String(f.value)} onChange={(e) => f.set(e.target.value)}>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <button type="button" onClick={onReset} className="col-span-2 h-9 rounded-lg border border-line px-3 text-sm font-medium text-muted transition hover:text-ink sm:col-span-4 lg:col-span-1">
        Reset
      </button>
    </div>
  );
}

export function Chips({ filters, onClear }: { filters: Filters; onClear: (dim: Dim | "all") => void }) {
  const chips: { dim: Dim; label: string; value: string }[] = [];
  if (filters.region !== null) chips.push({ dim: "region", label: "Region", value: REGIONS[filters.region].name });
  if (filters.country !== null) chips.push({ dim: "country", label: "Country", value: COUNTRIES[filters.country].name });
  if (filters.product !== null) chips.push({ dim: "product", label: "Product", value: PRODUCTS[filters.product] });
  if (filters.channel !== null) chips.push({ dim: "channel", label: "Channel", value: CHANNELS[filters.channel] });
  if (filters.tier !== null) chips.push({ dim: "tier", label: "Tier", value: TIERS[filters.tier] });
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-2" aria-live="polite">
      <span className={LABEL}>{chips.length ? "Filtered by" : "No filters"}</span>
      {chips.map((c) => (
        <button
          key={c.dim}
          type="button"
          onClick={() => onClear(c.dim)}
          aria-label={`Clear ${c.label.toLowerCase()} filter ${c.value}`}
          className="group inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 py-1 pl-3 pr-2 text-xs text-ink transition hover:border-brand"
        >
          <span className="text-muted">{c.label}</span>
          <span className="font-medium">{c.value}</span>
          <span className="grid size-4 place-items-center rounded-full text-muted group-hover:bg-brand group-hover:text-white" aria-hidden>
            ×
          </span>
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" onClick={() => onClear("all")} className="text-xs font-medium text-brand hover:underline">
          Clear all
        </button>
      )}
      {!chips.length && <span className="text-xs text-muted">Click any bar, slice or ring to cross-filter.</span>}
    </div>
  );
}

export interface Delta {
  label: string;
  text: string;
  good: boolean;
}

// Not the kit's Kpi: it lists several labelled deltas under the value, coloured with the chart palette.
export function KpiCard({ mode, label, value, sub, deltas }: { mode: ChartMode; label: string; value: string; sub: string; deltas: Delta[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 bg-surface p-4">
      <span className={LABEL}>{label}</span>
      <span className="truncate text-2xl font-light tabular-nums tracking-tight text-ink">{value}</span>
      <span className="truncate text-xs text-muted">{sub}</span>
      <span className="mt-1 flex flex-col gap-0.5">
        {deltas.map((d) => (
          <span key={d.label} className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
            <span className="text-dim">{d.label}</span>
            <span style={{ color: tone(mode, d.good) }}>
              {d.good ? "▲" : "▼"} {d.text}
            </span>
          </span>
        ))}
      </span>
    </div>
  );
}

interface PnlRow {
  label: string;
  actual: number;
  budget: number;
  prior: number;
  cost: boolean;
  strong: boolean;
}

function Bar({ value, max, color, centred }: { value: number; max: number; color: string; centred: boolean }) {
  const w = Math.min(100, (Math.abs(value) / (max || 1)) * 100);
  if (!centred) {
    return (
      <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-surface2">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${w}%`, background: color }} />
      </span>
    );
  }
  return (
    <span className="relative block h-1.5 w-full rounded-full bg-surface2">
      <span className="absolute inset-y-[-2px] left-1/2 w-px bg-line-strong" />
      <span className="absolute inset-y-0 rounded-full" style={{ width: `${w / 2}%`, background: color, left: value >= 0 ? "50%" : `${50 - w / 2}%` }} />
    </span>
  );
}

export function PnlTable({ mode, now, budgetBase, before, periodLabel }: { mode: ChartMode; now: Totals; budgetBase: Totals; before: Totals; periodLabel: string }) {
  const rows: PnlRow[] = [
    { label: "Revenue", actual: now.rev, budget: budgetBase.bud, prior: before.rev, cost: false, strong: true },
    { label: "Cost of goods sold", actual: now.cogs, budget: budgetBase.budCogs, prior: before.cogs, cost: true, strong: false },
    { label: "Gross profit", actual: grossProfit(now), budget: budgetGross(budgetBase), prior: grossProfit(before), cost: false, strong: true },
    { label: "Sales & marketing", actual: now.sm, budget: budgetBase.budSm, prior: before.sm, cost: true, strong: false },
    { label: "Research & development", actual: now.rd, budget: budgetBase.budRd, prior: before.rd, cost: true, strong: false },
    { label: "General & admin", actual: now.ga, budget: budgetBase.budGa, prior: before.ga, cost: true, strong: false },
    { label: "EBITDA", actual: ebitda(now), budget: budgetEbitda(budgetBase), prior: ebitda(before), cost: false, strong: true },
  ];
  const maxVar = Math.max(...rows.map((r) => Math.abs(r.budget ? (r.actual / r.budget - 1) * 100 : 0)), 1);
  const head = "px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.12em] text-dim";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-sm">
        <caption className="sr-only">Profit and loss for {periodLabel}</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={`${head} text-left`}>
              Line item
            </th>
            <th scope="col" className={`${head} text-right`}>
              Actual
            </th>
            <th scope="col" className={`${head} text-right`}>
              Budget
            </th>
            <th scope="col" className={`${head} w-[22%] text-right`}>
              vs budget
            </th>
            <th scope="col" className={`${head} text-right`}>
              Prior period
            </th>
            <th scope="col" className={`${head} text-right`}>
              vs prior
            </th>
            <th scope="col" className={`${head} w-[16%] text-right`}>
              % of revenue
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const variance = r.actual - r.budget;
            const varPct = r.budget ? (r.actual / r.budget - 1) * 100 : 0;
            const priorPct = r.prior ? (r.actual / r.prior - 1) * 100 : 0;
            const goodBudget = r.cost ? variance <= 0 : variance >= 0;
            const goodPrior = r.cost ? priorPct <= 0 : priorPct >= 0;
            const share = now.rev ? (r.actual / now.rev) * 100 : 0;
            return (
              <tr key={r.label} className={`border-b border-line last:border-b-0 ${r.strong ? "bg-surface2/60" : ""}`}>
                <th scope="row" className={`px-3 py-2.5 text-left ${r.strong ? "font-semibold text-ink" : "pl-6 font-normal text-muted"}`}>
                  {r.label}
                </th>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink">{money(r.actual)}</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-muted">{money(r.budget)}</td>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-3">
                    <span className="flex-1">
                      <Bar value={varPct} max={maxVar} color={tone(mode, goodBudget)} centred />
                    </span>
                    <span className="w-28 text-right font-mono text-xs tabular-nums" style={{ color: tone(mode, goodBudget) }}>
                      {signedMoney(variance)} ({varPct >= 0 ? "+" : "−"}
                      {Math.abs(varPct).toFixed(1)}%)
                    </span>
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-muted">{money(r.prior)}</td>
                <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums" style={{ color: tone(mode, goodPrior) }}>
                  {priorPct >= 0 ? "+" : "−"}
                  {Math.abs(priorPct).toFixed(1)}%
                </td>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2">
                    <span className="flex-1">
                      <Bar value={share} max={100} color={r.cost ? "#8990a2" : "#6d4bff"} centred={false} />
                    </span>
                    <span className="w-12 text-right font-mono text-xs tabular-nums text-muted">{share.toFixed(1)}%</span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function RingLegend({ labels, colors, rows, selected, onPick }: { labels: string[]; colors: string[]; rows: Totals[]; selected: number | null; onPick: (i: number) => void }) {
  const total = rows.reduce((a, t) => a + t.rev, 0) || 1;
  return (
    <ul className="grid grid-cols-2 gap-1 px-3 pb-3 sm:px-4">
      {labels.map((label, i) => (
        <li key={label}>
          <button
            type="button"
            aria-pressed={selected === i}
            onClick={() => onPick(i)}
            className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs transition hover:bg-surface2 ${selected !== null && selected !== i ? "opacity-45" : ""} ${selected === i ? "bg-surface2" : ""}`}
          >
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: colors[i] }} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-ink">{label}</span>
            <span className="font-mono tabular-nums text-muted">{((rows[i].rev / total) * 100).toFixed(0)}%</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export interface Mover {
  country: number;
  product: number;
  delta: number;
  pct: number;
}

export function Movers({
  mode,
  up,
  down,
  country,
  product,
  onPick,
}: {
  mode: ChartMode;
  up: Mover[];
  down: Mover[];
  country: number | null;
  product: number | null;
  onPick: (m: Mover) => void;
}) {
  const max = Math.max(...[...up, ...down].map((m) => Math.abs(m.delta)), 0.01);
  const list = (title: string, rows: Mover[]) => (
    <div className="flex flex-col">
      <h3 className={`${LABEL} px-4 pb-1.5 pt-3 sm:px-5`}>{title}</h3>
      {rows.length === 0 && <p className="px-4 py-2 text-sm text-muted sm:px-5">None in this view.</p>}
      <ul>
        {rows.map((m) => {
          const good = m.delta >= 0;
          const on = m.country === country && m.product === product;
          return (
            <li key={`${m.country}-${m.product}`}>
              <button
                type="button"
                onClick={() => onPick(m)}
                aria-pressed={on}
                className={`grid w-full grid-cols-[minmax(0,1fr)_72px_auto] items-center gap-3 px-4 py-2 text-left transition sm:px-5 ${on ? "bg-brand/10 shadow-[inset_3px_0_0_var(--brand)]" : "hover:bg-surface2"}`}
                aria-label={`Filter to ${COUNTRIES[m.country].name} ${PRODUCTS[m.product]}`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm text-ink">{COUNTRIES[m.country].name}</span>
                  <span className="block truncate text-xs text-muted">{PRODUCTS[m.product]}</span>
                </span>
                <span className="block h-1.5 overflow-hidden rounded-full bg-surface2">
                  <span className="block h-full rounded-full" style={{ width: `${(Math.abs(m.delta) / max) * 100}%`, background: tone(mode, good) }} />
                </span>
                <span className="text-right font-mono text-xs tabular-nums" style={{ color: tone(mode, good) }}>
                  {signedMoney(m.delta)}
                  <span className="block text-[10px] text-dim">
                    {m.pct >= 0 ? "+" : "−"}
                    {Math.abs(m.pct).toFixed(1)}%
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return (
    <div className="flex flex-col divide-y divide-line">
      {list("Biggest gains", up)}
      {list("Biggest declines", down)}
    </div>
  );
}
