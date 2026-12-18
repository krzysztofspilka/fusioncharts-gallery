"use client";

import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { AlertRail, Panel, Segmented, StatusBadge, type Alert, type Status } from "@/components/dashboards/kit";
import { clockLabel } from "@/components/dashboards/TradingDesk.book";
import { compactMoney, signedMoney, VAR_LIMIT, type DeskAlert } from "@/components/dashboards/TradingDesk.engine";
import { useDesk, useDeskRead } from "@/components/dashboards/TradingDesk.hooks";
import { dirClass, LABEL, money, num, pct } from "@/components/dashboards/TradingDesk.theme";

/* Positions --------------------------------------------------------------------------------- */

export const Positions = memo(function Positions({ onPick }: { onPick: (s: string) => void }) {
  const { rows, risk } = useDeskRead((d) => ({ rows: d.positionRows(), risk: d.risk() }), 2000, (d) => `${d.version}|${d.tradeVersion}`, "", 500);
  const use = risk.var95 / VAR_LIMIT;
  const varStatus: Status = use >= 1 ? "critical" : use >= 0.8 ? "watch" : "normal";
  const net = rows.reduce((a, r) => a + r.value, 0);
  return (
    <Panel title="Positions" subtitle="Live P&L and risk" className="h-full">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        <Figure label="Gross" value={compactMoney(risk.gross)} />
        <Figure label="Net" value={compactMoney(risk.net)} />
        <Figure label="Beta-adjusted" value={compactMoney(risk.betaNet)} />
        <div className="min-w-0">
          <dt className={LABEL}>VaR 95%, 1 day</dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-ink tabular-nums">{compactMoney(risk.var95)}</span>
            {varStatus !== "normal" && <StatusBadge status={varStatus} label={varStatus === "critical" ? "Over limit" : "Near limit"} />}
          </dd>
          <dd className="mt-1.5 h-1 rounded-full bg-surface2" aria-hidden="true">
            <span
              className={cn(
                "block h-full w-full origin-left rounded-full transition-transform duration-500",
                varStatus === "critical" ? "bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]" : varStatus === "watch" ? "bg-[#e08e0b] [[data-theme=dark]_&]:bg-[#f5a623]" : "bg-brand/70",
              )}
              style={{ transform: `scaleX(${Math.min(1, use)})` }}
            />
          </dd>
          <dd className="mt-1 font-mono text-[11px] text-dim">Limit {compactMoney(VAR_LIMIT)}</dd>
        </div>
      </dl>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full font-mono text-xs tabular-nums">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.08em] text-dim">
              <th scope="col" className="py-1.5 pl-2 text-left font-normal">
                Ticker
              </th>
              <th scope="col" className="py-1.5 text-right font-normal">
                Position
              </th>
              <th scope="col" className="hidden py-1.5 text-right font-normal sm:table-cell">
                Avg cost
              </th>
              <th scope="col" className="hidden py-1.5 text-right font-normal sm:table-cell">
                Last
              </th>
              <th scope="col" className="hidden py-1.5 text-right font-normal sm:table-cell">
                Value
              </th>
              <th scope="col" className="py-1.5 text-right font-normal">
                Day P&amp;L
              </th>
              <th scope="col" className="py-1.5 pr-2 text-right font-normal">
                Total P&amp;L
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.symbol} className="border-t border-line">
                <th scope="row" className="py-1.5 pl-2 text-left font-normal">
                  <button type="button" onClick={() => onPick(r.symbol)} className="font-semibold text-ink underline-offset-2 hover:underline" aria-label={`${r.symbol}, ${r.name}`}>
                    {r.symbol}
                  </button>
                </th>
                <td className={cn("py-1.5 text-right", r.qty < 0 ? "text-muted" : "text-ink")}>{num(r.qty, 0)}</td>
                <td className="hidden py-1.5 text-right text-muted sm:table-cell">{r.avg.toFixed(2)}</td>
                <td className="hidden py-1.5 text-right text-ink sm:table-cell">
                  {r.last.toFixed(2)} <span className={cn("hidden text-[11px] md:inline", dirClass(r.changePct))}>{pct(r.changePct)}</span>
                </td>
                <td className="hidden py-1.5 text-right text-muted sm:table-cell">{compactMoney(r.value)}</td>
                <td className={cn("py-1.5 text-right", dirClass(r.dayPnl))}>{signedMoney(r.dayPnl)}</td>
                <td className={cn("py-1.5 pr-2 text-right", dirClass(r.totalPnl))}>{signedMoney(r.totalPnl)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-line-strong text-ink">
              <th scope="row" className="py-2 pl-2 text-left font-semibold">
                Desk
              </th>
              <td />
              <td className="hidden sm:table-cell" />
              <td className="hidden sm:table-cell" />
              <td className="hidden py-2 text-right sm:table-cell">{compactMoney(net)}</td>
              <td className={cn("py-2 text-right font-semibold", dirClass(risk.dayPnl))}>{signedMoney(risk.dayPnl)}</td>
              <td className={cn("py-2 pr-2 text-right font-semibold", dirClass(risk.totalPnl))}>{signedMoney(risk.totalPnl)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Panel>
  );
});

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-0.5 font-mono text-sm text-ink tabular-nums">{value}</dd>
    </div>
  );
}

/* Order ticket ---------------------------------------------------------------------------- */

export interface Prefill {
  n: number;
  side: "buy" | "sell";
  qty?: number;
  limit?: number;
}

const SIDES = [
  { value: "buy" as const, label: "Buy" },
  { value: "sell" as const, label: "Sell" },
];
const TYPES = [
  { value: "market" as const, label: "Market" },
  { value: "limit" as const, label: "Limit" },
];
const SIZES = [100, 500, 1000, 5000];

export const Ticket = memo(function Ticket({ symbol, prefill }: { symbol: string; prefill: Prefill }) {
  return <TicketForm key={`${prefill.n}`} symbol={symbol} prefill={prefill} />;
});

function TicketForm({ symbol, prefill }: { symbol: string; prefill: Prefill }) {
  const desk = useDesk();
  const [side, setSide] = useState<"buy" | "sell">(prefill.side);
  const [qty, setQty] = useState(String(prefill.qty ?? 500));
  const [type, setType] = useState<"market" | "limit">(prefill.limit ? "limit" : "market");
  const [limit, setLimit] = useState(prefill.limit ? prefill.limit.toFixed(2) : "");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const qtyInput = useRef<HTMLInputElement>(null);
  const trades = useDeskRead((d) => ({ orders: d.orders.slice(0, 4), fills: d.fills.slice(0, 4) }), 1000, (d) => `${d.epoch}|${d.tradeVersion}`, "", 500);

  useEffect(() => {
    if (prefill.n > 0) qtyInput.current?.focus({ preventScroll: true });
  }, [prefill.n]);

  const n = Math.floor(Number(qty.replace(/,/g, "")));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(desk.place({ symbol, side, qty: n, type, limit: type === "limit" ? Number(limit) : undefined }));
  };

  return (
    <Panel title="Order ticket" subtitle="Simulated, no real orders" className="h-full">
      <form onSubmit={submit} className="flex flex-col gap-3" aria-label={`Order ticket for ${symbol}`}>
        <TicketQuote symbol={symbol} />
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Side" options={SIDES} value={side} onChange={setSide} />
          <Segmented
            label="Order type"
            options={TYPES}
            value={type}
            onChange={(t) => {
              setType(t);
              if (t === "limit" && !limit) {
                const q = desk.quote(symbol);
                setLimit(((q.bid + q.ask) / 2).toFixed(2));
              }
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex min-w-0 flex-col gap-1">
            <span className={LABEL}>Quantity</span>
            <input
              ref={qtyInput}
              inputMode="numeric"
              value={qty}
              onChange={(e) => setQty(e.target.value.replace(/[^\d,]/g, ""))}
              className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 font-mono text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1">
            <span className={LABEL}>Limit price</span>
            <input
              inputMode="decimal"
              value={type === "limit" ? limit : ""}
              placeholder={type === "limit" ? "" : "At market"}
              disabled={type !== "limit"}
              onChange={(e) => setLimit(e.target.value.replace(/[^\d.]/g, ""))}
              className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 font-mono text-sm text-ink tabular-nums placeholder:font-sans placeholder:text-dim focus:border-brand focus:outline-none disabled:bg-surface2/60"
            />
          </label>
        </div>
        <div role="group" aria-label="Quick sizes" className="flex flex-wrap gap-1.5">
          {SIZES.map((s) => (
            <button key={s} type="button" onClick={() => setQty(String(s))} className="h-7 rounded-md border border-line px-2 font-mono text-[11px] text-muted transition hover:border-line-strong hover:text-ink">
              {s >= 1000 ? `${s / 1000}K` : s}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <Estimate symbol={symbol} side={side} qty={n} limit={type === "limit" ? Number(limit) : null} />
          <button
            type="submit"
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-white transition",
              side === "buy" ? "bg-[#0f7a47] hover:bg-[#0c6a3d] [[data-theme=dark]_&]:bg-[#1f8f5f]" : "bg-[#bb1f35] hover:bg-[#a51b2f] [[data-theme=dark]_&]:bg-[#c43a55]",
            )}
          >
            {side === "buy" ? "Buy" : "Sell"} {Number.isFinite(n) && n > 0 ? num(n, 0) : ""} {symbol}
          </button>
        </div>
        <p role="status" className={cn("min-h-4 text-xs", result && !result.ok ? "text-[#bb1f35] [[data-theme=dark]_&]:text-[#ff5d6c]" : "text-muted")}>
          {result?.text}
        </p>
      </form>
      {trades.orders.length > 0 && (
        <div className="border-t border-line pt-2">
          <p className={LABEL}>Working</p>
          <ul className="mt-1 space-y-1">
            {trades.orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                <span className="text-ink">
                  {o.side === "buy" ? "Buy" : "Sell"} {num(o.qty, 0)} {o.symbol} at {o.limit.toFixed(2)}
                </span>
                <button type="button" onClick={() => desk.cancel(o.id)} className="rounded border border-line px-1.5 font-sans text-[11px] text-muted hover:text-ink">
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-auto border-t border-line pt-2">
        <p className={LABEL}>Recent fills</p>
        <ul className="mt-1 space-y-1">
          {trades.fills.length === 0 && <li className="text-xs text-dim">No fills yet today</li>}
          {trades.fills.map((f) => (
            <li key={f.id} className="flex justify-between gap-2 font-mono text-xs tabular-nums">
              <span className="text-dim">{clockLabel(f.t)}</span>
              <span className="text-ink">
                {f.side === "buy" ? "Bought" : "Sold"} {num(f.qty, 0)} {f.symbol}
              </span>
              <span className="text-muted">{f.price.toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/** Live bid and ask for the ticket. Its own component, so the form does not re-render every tick. */
function TicketQuote({ symbol }: { symbol: string }) {
  const q = useDeskRead((d) => d.quote(symbol), 1000, (d) => d.version, symbol, 500);
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-lg bg-surface2 px-3 py-2">
      <span className="font-mono text-sm font-semibold text-ink">{symbol}</span>
      <span className="font-mono text-xs tabular-nums">
        <span className="text-dim">Bid</span> <span className="text-ink">{q.bid.toFixed(2)}</span>
        <span className="ml-3 text-dim">Ask</span> <span className="text-ink">{q.ask.toFixed(2)}</span>
      </span>
    </div>
  );
}

function Estimate({ symbol, side, qty, limit }: { symbol: string; side: "buy" | "sell"; qty: number; limit: number | null }) {
  const q = useDeskRead((d) => d.quote(symbol), 1000, (d) => d.version, symbol, 500);
  const px = limit ?? (side === "buy" ? q.ask : q.bid);
  const est = Number.isFinite(qty) && qty > 0 && px > 0 ? qty * px : null;
  return (
    <p className="text-xs text-muted">
      Est. value <span className="font-mono text-ink tabular-nums">{est === null ? "–" : money(est, 0)}</span>
    </p>
  );
}

/* Alerts ---------------------------------------------------------------------------------- */

export const Alerts = memo(function Alerts({ onSelect }: { onSelect: (a: DeskAlert) => void }) {
  const list = useDeskRead((d) => d.alerts.slice(0, 12), 1000, (d) => `${d.epoch}|${d.alertVersion}`);
  const rail: Alert[] = list.map((a) => ({ id: a.id, status: a.status, time: clockLabel(a.t), title: a.title, detail: a.detail }));
  const critical = list.filter((a) => a.status === "critical").length;
  const watch = list.filter((a) => a.status === "watch").length;
  const worst: Status = critical ? "critical" : watch ? "watch" : "normal";
  return (
    <Panel title="Alerts" subtitle="Newest first" className="h-full" aside={<StatusBadge status={worst} label={critical ? `${critical} critical` : watch ? `${watch} to watch` : "All clear"} />}>
      <div className="h-[300px] overflow-y-auto overscroll-contain pr-1">
        <AlertRail
          alerts={rail}
          empty="No alerts this session"
          onSelect={(id) => {
            const a = list.find((x) => x.id === id);
            if (a) onSelect(a);
          }}
        />
      </div>
    </Panel>
  );
});
