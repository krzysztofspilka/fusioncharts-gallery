import { CONTROL } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { useScrollsSideways } from "@/lib/use-scrolls-sideways";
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

export const LABEL = "text-[13px] font-medium text-muted";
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
      <span className="text-[13px] text-muted">{chips.length ? "Filtered by" : ""}</span>
      {chips.map((c) => (
        <button
          key={c.dim}
          type="button"
          onClick={() => onClear(c.dim)}
          aria-label={`Clear ${c.label.toLowerCase()} filter ${c.value}`}
          className="group inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-brand2 bg-control-selected pl-3 pr-2 text-sm text-ink transition hover:border-brand pointer-coarse:h-10"
        >
          <span className="text-muted">{c.label}</span>
          <span className="font-medium">{c.value}</span>
          <span className="grid size-4 place-items-center rounded-full text-muted group-hover:bg-brand group-hover:text-white" aria-hidden>
            ×
          </span>
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" onClick={() => onClear("all")} className="inline-flex h-8 cursor-pointer items-center px-1 text-sm font-medium text-brand underline-offset-2 hover:underline">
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

// Not the kit's Kpi: its change is coloured with the chart palette and names what it is measured against.
export function KpiCard({ mode, label, value, delta }: { mode: ChartMode; label: string; value: string; delta: Delta }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-surface px-4 py-3.5 sm:px-5">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="truncate text-[1.75rem] font-medium leading-tight tabular-nums tracking-tight text-ink">{value}</span>
      <span className="text-[13px] tabular-nums">
        <span style={{ color: tone(mode, delta.good) }}>
          {delta.good ? "▲" : "▼"} {delta.text}
        </span>
        <span className="text-muted"> {delta.label}</span>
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
  const head = "px-3 py-2.5 text-[13px] font-normal text-muted";
  // On a phone the table is wider than its panel and scrolls sideways, which the keyboard has to reach too.
  const [scroller, scrolls] = useScrollsSideways<HTMLDivElement>();
  return (
    <div ref={scroller} className="overflow-x-auto" {...(scrolls ? { tabIndex: 0, role: "region", "aria-label": "Profit and loss, scrolls sideways" } : {})}>
      <table className="w-full min-w-[560px] border-collapse text-sm">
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
            <th scope="col" className={`${head} text-right`}>
              vs budget
            </th>
            <th scope="col" className={`${head} text-right`}>
              vs prior
            </th>
            <th scope="col" className={`${head} text-right`}>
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
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono tabular-nums" style={{ color: tone(mode, goodBudget) }}>
                  {signedMoney(variance)} ({varPct >= 0 ? "+" : "−"}
                  {Math.abs(varPct).toFixed(1)}%)
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums" style={{ color: tone(mode, goodPrior) }}>
                  {priorPct >= 0 ? "+" : "−"}
                  {Math.abs(priorPct).toFixed(1)}%
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-muted">{share.toFixed(1)}%</td>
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
              "flex h-9 w-full cursor-pointer items-center gap-2 rounded-md border px-2 text-left text-sm transition pointer-coarse:h-10",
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
                className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 text-left transition sm:px-5 ${on ? "bg-brand/10 shadow-[inset_3px_0_0_var(--brand)]" : "hover:bg-surface2"}`}
                title={`Filter to ${COUNTRIES[m.country].name} ${PRODUCTS[m.product]}`}
              >
                <span className="min-w-0 truncate text-sm text-ink">{`${COUNTRIES[m.country].name}, ${PRODUCTS[m.product].toLowerCase()}`}</span>
                <span className="text-right font-mono text-sm tabular-nums" style={{ color: tone(mode, good) }} title={`${m.pct >= 0 ? "+" : "−"}${Math.abs(m.pct).toFixed(1)}%`}>
                  {signedMoney(m.delta)}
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
