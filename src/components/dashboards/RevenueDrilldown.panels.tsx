import { CONTROL } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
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

/** Text colour for a change. On the light theme it is a shade deeper than the chart colour, for 4.5:1 on tinted rows. */
function tone(mode: ChartMode, good: boolean): string {
  if (mode === "light") return good ? "#0f7a47" : "#bb1f35";
  return good ? UP[mode] : DOWN[mode];
}

/**
 * The workspace filters, in the status bar: period, region and product line. Channel and market tier are picked from
 * their own charts and legends, and every active filter shows as a chip below the bar.
 */
export function FilterBar({ filters, onChange, onReset }: { filters: Filters; onChange: (patch: Partial<Filters>) => void; onReset: () => void }) {
  const num = (v: string) => (v === "" ? null : Number(v));
  const fields = [
    { id: "period", label: "Period", value: filters.period, options: PERIODS.map((p) => ({ value: p.id, label: p.label })), set: (v: string) => onChange({ period: v }) },
    { id: "region", label: "Region", value: filters.region ?? "", options: [{ value: "", label: "All regions" }, ...REGIONS.map((r, i) => ({ value: String(i), label: r.name }))], set: (v: string) => onChange({ region: num(v), country: null }) },
    { id: "product", label: "Product line", value: filters.product ?? "", options: [{ value: "", label: "All products" }, ...PRODUCTS.map((p, i) => ({ value: String(i), label: p }))], set: (v: string) => onChange({ product: num(v) }) },
  ];
  const filtered = filters.region !== null || filters.country !== null || filters.product !== null || filters.channel !== null || filters.tier !== null;
  return (
    <>
      {fields.map((f) => (
        <select key={f.id} aria-label={f.label} title={f.label} className={cn(CONTROL, "max-w-36")} value={String(f.value)} onChange={(e) => f.set(e.target.value)}>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      <button type="button" onClick={onReset} disabled={!filtered} className={CONTROL}>
        Reset
      </button>
    </>
  );
}

/** The active filters as chips, shown only while a filter is set. */
export function Chips({ filters, onClear }: { filters: Filters; onClear: (dim: Dim | "all") => void }) {
  const chips: { dim: Dim; label: string; value: string }[] = [];
  if (filters.region !== null) chips.push({ dim: "region", label: "Region", value: REGIONS[filters.region].name });
  if (filters.country !== null) chips.push({ dim: "country", label: "Country", value: COUNTRIES[filters.country].name });
  if (filters.product !== null) chips.push({ dim: "product", label: "Product", value: PRODUCTS[filters.product] });
  if (filters.channel !== null) chips.push({ dim: "channel", label: "Channel", value: CHANNELS[filters.channel] });
  if (filters.tier !== null) chips.push({ dim: "tier", label: "Tier", value: TIERS[filters.tier] });
  return (
    <div className={cn("flex flex-wrap items-center gap-2", !chips.length && "hidden")} aria-live="polite">
      <span className="text-xs text-muted">{chips.length ? "Filtered by" : ""}</span>
      {chips.map((c) => (
        <button
          key={c.dim}
          type="button"
          onClick={() => onClear(c.dim)}
          aria-label={`Clear ${c.label.toLowerCase()} filter ${c.value}`}
          className="group inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-brand2 bg-control-selected pl-3 pr-2 text-xs text-ink transition hover:border-brand pointer-coarse:h-10"
        >
          <span className="text-muted">{c.label}</span>
          <span className="font-medium">{c.value}</span>
          <span className="grid size-4 place-items-center rounded-full text-muted group-hover:bg-brand group-hover:text-white" aria-hidden>
            ×
          </span>
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" onClick={() => onClear("all")} className="inline-flex h-8 cursor-pointer items-center px-1 text-xs font-medium text-brand underline-offset-2 hover:underline dark:text-[#a08bff]">
          Clear all
        </button>
      )}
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
    <div className="flex min-w-0 flex-col gap-1 bg-surface px-4 py-3.5 sm:px-5">
      <span className={LABEL}>{label}</span>
      <span className="truncate text-2xl font-light tabular-nums tracking-tight text-ink">{value}</span>
      <span className="truncate text-xs text-muted">{sub}</span>
      <span className="mt-0.5 flex flex-col gap-0.5">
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
    <ul className="mt-3 grid grid-cols-2 gap-1">
      {labels.map((label, i) => (
        <li key={label}>
          <button
            type="button"
            aria-pressed={selected === i}
            onClick={() => onPick(i)}
            className={cn(
              "flex h-8 w-full cursor-pointer items-center gap-2 rounded-md border px-2 text-left text-xs transition pointer-coarse:h-10",
              selected === i ? "border-brand2 bg-control-selected" : "border-transparent hover:bg-surface2",
              selected !== null && selected !== i && "opacity-60",
            )}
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
                className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_72px_auto] items-center gap-3 px-4 py-2 text-left transition sm:px-5 ${on ? "bg-brand/10 shadow-[inset_3px_0_0_var(--brand)]" : "hover:bg-surface2"}`}
                title={`Filter to ${COUNTRIES[m.country].name} ${PRODUCTS[m.product]}`}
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
