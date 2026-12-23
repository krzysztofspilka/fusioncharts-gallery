import { memo, useMemo, useState } from "react";
import type { ChartMode } from "@/lib/skins";
import { STRATEGIES, type StrategyId } from "@/components/dashboards/HedgeFund.book";
import { C, strategyColor } from "@/components/dashboards/HedgeFund.charts";
import type { Pos } from "@/components/dashboards/HedgeFund.sim";
import { MONO_LABEL, toneClass, toneOf } from "@/components/dashboards/HedgeFund.ui";

type SortKey = "id" | "strategy" | "sector" | "weight" | "price" | "chg" | "pnl" | "mtd" | "days" | "stress";

interface Row {
  pos: Pos;
  weight: number;
  chg: number;
  stress: number;
  order: number;
}

const COLUMNS: { key: SortKey; label: string; align: "left" | "right"; stress?: boolean }[] = [
  { key: "id", label: "Instrument", align: "left" },
  { key: "strategy", label: "Strategy", align: "left" },
  { key: "sector", label: "Sector", align: "left" },
  { key: "weight", label: "Weight", align: "right" },
  { key: "price", label: "Last", align: "right" },
  { key: "chg", label: "Day chg", align: "right" },
  { key: "pnl", label: "Day P&L $k", align: "right" },
  { key: "mtd", label: "MTD $k", align: "right" },
  { key: "days", label: "Exit days", align: "right" },
  { key: "stress", label: "Shock $k", align: "right", stress: true },
];

function rgba(color: string, alpha: number): string {
  const n = parseInt(color.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha.toFixed(3)})`;
}

const thousands = (v: number) => {
  const s = Math.round(Math.abs(v)).toLocaleString("en-US");
  return Math.round(v) === 0 ? "0" : `${v > 0 ? "+" : "−"}${s}`;
};

function value(r: Row, key: SortKey): number | string {
  switch (key) {
    case "id":
      return r.pos.spec.id;
    case "strategy":
      return r.order;
    case "sector":
      return r.pos.spec.sector ?? r.pos.spec.asset;
    case "weight":
      return Math.abs(r.weight);
    case "price":
      return r.pos.price;
    case "chg":
      return r.chg;
    case "pnl":
      return r.pos.pnl;
    case "mtd":
      return r.pos.mtd + r.pos.pnl;
    case "days":
      return r.pos.spec.days;
    case "stress":
      return r.stress;
  }
}

function Bar({ v, scale, color }: { v: number; scale: number; color: string }) {
  const w = Math.min(1, Math.abs(v) / scale) * 50;
  return (
    <span className="relative inline-block h-2 w-14 shrink-0 rounded-sm bg-surface2 align-middle" aria-hidden="true">
      <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
      <span className="absolute inset-y-0 rounded-sm" style={{ backgroundColor: color, width: `${w}%`, left: v >= 0 ? "50%" : `${50 - w}%` }} />
    </span>
  );
}

/** The positions table. Memoised: the screen hands it a snapshot that changes once a second, and only on screen. */
export const Blotter = memo(function Blotter({
  book,
  nav,
  shocks,
  scenarioLabel,
  selected,
  onSelect,
  mode,
  stratPnl,
}: {
  book: Pos[];
  nav: number;
  shocks: number[] | null;
  scenarioLabel: string | null;
  selected: StrategyId | null;
  onSelect: (id: StrategyId | null) => void;
  mode: ChartMode;
  stratPnl: number[];
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "weight", dir: -1 });

  const rows: Row[] = useMemo(() => {
    const order = new Map(STRATEGIES.map((s, i) => [s.id, i]));
    const all = book.map((pos, i) => ({
      pos,
      weight: pos.mv / nav,
      chg: pos.price / pos.prev - 1,
      stress: shocks ? shocks[i] : 0,
      order: order.get(pos.spec.strategy) ?? 0,
    }));
    const shown = selected ? all.filter((r) => r.pos.spec.strategy === selected) : all;
    return [...shown].sort((a, b) => {
      const x = value(a, sort.key);
      const y = value(b, sort.key);
      const c = typeof x === "string" && typeof y === "string" ? x.localeCompare(y) : (x as number) - (y as number);
      return c * sort.dir;
    });
  }, [book, nav, shocks, selected, sort]);

  const maxWeight = Math.max(...rows.map((r) => Math.abs(r.weight)), 0.01);
  const maxPnl = Math.max(...rows.map((r) => Math.abs(r.pos.pnl * 1000)), 250);
  const maxStress = Math.max(...rows.map((r) => Math.abs(r.stress * 1000)), 250);
  const totals = rows.reduce(
    (t, r) => ({
      long: t.long + Math.max(r.weight, 0),
      short: t.short + Math.min(r.weight, 0),
      pnl: t.pnl + r.pos.pnl,
      mtd: t.mtd + r.pos.mtd + r.pos.pnl,
      stress: t.stress + r.stress,
    }),
    { long: 0, short: 0, pnl: 0, mtd: 0, stress: 0 },
  );
  const columns = COLUMNS.filter((c) => !c.stress || shocks);

  const toggle = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "id" || key === "sector" || key === "strategy" ? 1 : -1 }));

  const shade = (v: number, scale: number) => {
    const a = Math.min(1, Math.abs(v) / scale) * (mode === "dark" ? 0.38 : 0.28);
    return v === 0 ? undefined : rgba(v > 0 ? C.up[mode] : C.down[mode], a);
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div role="group" aria-label="Filter positions by strategy" className="flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={selected === null}
          onClick={() => onSelect(null)}
          className={`inline-flex h-8 cursor-pointer items-center rounded-lg border px-2.5 text-xs font-medium transition pointer-coarse:h-10 ${selected === null ? "border-brand2 bg-control-selected text-ink" : "border-control-line bg-control text-muted hover:text-ink"}`}
        >
          All strategies
        </button>
        {STRATEGIES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={selected === s.id}
            onClick={() => onSelect(selected === s.id ? null : s.id)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition pointer-coarse:h-10 ${
              selected === s.id ? "border-brand2 bg-control-selected text-ink" : "border-control-line bg-control text-muted hover:text-ink"
            }`}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: strategyColor(mode, i) }} aria-hidden="true" />
            {s.short}
            <span className={`font-mono tabular-nums ${toneClass(toneOf(stratPnl[i], 0.05))}`}>
              {stratPnl[i] >= 0 ? "+" : "−"}
              {Math.abs(stratPnl[i]).toFixed(1)}
            </span>
          </button>
        ))}
      </div>

      <div className="max-h-[520px] overflow-auto rounded-xl border border-line">
        <table className="w-full min-w-[860px] border-collapse text-[12.5px]">
          <caption className="sr-only">Positions with live day P&L. Select a column header to sort.</caption>
          <thead className="sticky top-0 z-10 bg-surface2">
            <tr>
              {columns.map((c) => {
                const on = sort.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                    className={`border-b border-line px-2.5 py-2 font-normal ${c.align === "right" ? "text-right" : "text-left"}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(c.key)}
                      className={`inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.12em] transition hover:text-ink ${on ? "text-ink" : "text-dim"}`}
                    >
                      {c.key === "stress" && scenarioLabel ? `${scenarioLabel} $k` : c.label}
                      <span aria-hidden="true" className={on ? "opacity-100" : "opacity-0"}>
                        {sort.dir === 1 ? "↑" : "↓"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const s = r.pos.spec;
              const si = r.order;
              const pnlK = r.pos.pnl * 1000;
              const mtdK = (r.pos.mtd + r.pos.pnl) * 1000;
              return (
                <tr key={s.id} className="border-b border-line last:border-0 hover:bg-surface2/60">
                  <td className="px-2.5 py-1.5">
                    <span className="block font-mono text-[12px] font-medium text-ink">{s.id}</span>
                    <span className="block max-w-[210px] truncate text-[11px] text-dim">{s.name}</span>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-muted">
                    <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ backgroundColor: strategyColor(mode, si) }} aria-hidden="true" />
                    {STRATEGIES[si].short}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-muted">{s.sector ?? s.asset}</td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-right font-mono tabular-nums">
                    <span className="inline-flex items-center gap-2">
                      <span className={r.weight < 0 ? "text-muted" : "text-ink"}>
                        {r.weight < 0 ? "−" : ""}
                        {Math.abs(r.weight * 100).toFixed(1)}%
                      </span>
                      <Bar v={r.weight} scale={maxWeight} color={r.weight >= 0 ? C.long[mode] : C.short[mode]} />
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-right font-mono tabular-nums text-ink">
                    {r.pos.price.toLocaleString("en-US", { minimumFractionDigits: s.decimals, maximumFractionDigits: s.decimals })}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-right font-mono tabular-nums">
                    <span className="inline-flex items-center gap-2">
                      <span className={toneClass(toneOf(r.chg, 0.00005))}>
                        {r.chg >= 0 ? "+" : "−"}
                        {Math.abs(r.chg * 100).toFixed(2)}%
                      </span>
                      <Bar v={r.chg} scale={0.025} color={r.chg >= 0 ? C.up[mode] : C.down[mode]} />
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-right font-mono tabular-nums text-ink" style={{ backgroundColor: shade(pnlK, maxPnl) }}>
                    {thousands(pnlK)}
                  </td>
                  <td className={`whitespace-nowrap px-2.5 py-1.5 text-right font-mono tabular-nums ${toneClass(toneOf(mtdK, 0.5))}`}>{thousands(mtdK)}</td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-right font-mono tabular-nums text-muted">{s.days.toFixed(1)}</td>
                  {shocks && (
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-right font-mono tabular-nums text-ink" style={{ backgroundColor: shade(r.stress * 1000, maxStress) }}>
                      {thousands(r.stress * 1000)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot className="sticky bottom-0 bg-surface2">
            <tr>
              <td className="px-2.5 py-2" colSpan={3}>
                <span className={MONO_LABEL}>{rows.length} lines</span>
              </td>
              <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-[11px] tabular-nums text-muted">
                L {(totals.long * 100).toFixed(0)}%, S {(Math.abs(totals.short) * 100).toFixed(0)}%
              </td>
              <td />
              <td />
              <td className={`whitespace-nowrap px-2.5 py-2 text-right font-mono font-medium tabular-nums ${toneClass(toneOf(totals.pnl, 0.0005))}`}>{thousands(totals.pnl * 1000)}</td>
              <td className={`whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums ${toneClass(toneOf(totals.mtd, 0.0005))}`}>{thousands(totals.mtd * 1000)}</td>
              <td />
              {shocks && <td className={`whitespace-nowrap px-2.5 py-2 text-right font-mono font-medium tabular-nums ${toneClass(toneOf(totals.stress, 0.0005))}`}>{thousands(totals.stress * 1000)}</td>}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
});
