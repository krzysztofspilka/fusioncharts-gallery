import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { AlertRail, CONTROL, Panel, Segmented, StatusBadge, type Alert, type Status } from "@/components/dashboards/kit";
import { clockLabel } from "@/components/dashboards/TradingDesk.book";
import { security } from "@/components/dashboards/TradingDesk.data";
import { signedMoney, VAR_LIMIT, type DeskAlert } from "@/components/dashboards/TradingDesk.engine";
import { useDesk, useDeskRead } from "@/components/dashboards/TradingDesk.hooks";
import { dirClass, LABEL, money, move, units } from "@/components/dashboards/TradingDesk.theme";

/* Positions --------------------------------------------------------------------------------- */

export const Positions = memo(function Positions({ onPick }: { onPick: (s: string) => void }) {
  const { rows, risk } = useDeskRead((d) => ({ rows: d.positionRows(), risk: d.risk() }), 2000, (d) => `${d.version}|${d.tradeVersion}`, "", 500);
  const use = risk.var95 / VAR_LIMIT;
  const varStatus: Status = use >= 1 ? "critical" : use >= 0.8 ? "watch" : "normal";
  return (
    <Panel
      title="Positions"
      subtitle="On real prices"
      simulated
      className="h-full"
      aside={varStatus !== "normal" ? <StatusBadge status={varStatus} label={varStatus === "critical" ? "VaR over limit" : "VaR near limit"} /> : undefined}
    >
      <div className="overflow-x-auto" role="region" aria-label="Table of positions" tabIndex={0}>
        <table className="w-full font-mono text-note tabular-nums">
          <thead>
            <tr className="font-sans text-note text-muted">
              <th scope="col" className="py-2 pl-2 text-left font-normal">
                Code
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Position
              </th>
              <th scope="col" className="hidden py-2 text-right font-normal sm:table-cell">
                Last
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Day P&amp;L
              </th>
              <th scope="col" className="py-2 pr-2 text-right font-normal">
                Total P&amp;L
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.symbol} className="border-t border-line">
                <th scope="row" className="py-2 pl-2 text-left font-normal">
                  <button type="button" onClick={() => onPick(r.symbol)} className="font-semibold text-ink underline-offset-2 hover:underline" aria-label={`${r.label}, ${security(r.symbol).name}`}>
                    {r.label}
                  </button>
                </th>
                <td className={cn("py-2 text-right", r.qty < 0 ? "text-muted" : "text-ink")}>{units(r.qty)}</td>
                <td className="hidden py-2 text-right text-ink sm:table-cell">
                  {r.last.toFixed(security(r.symbol).digits)} <span className={cn("hidden md:inline", dirClass(r.change))}>{move(security(r.symbol), r.change)}</span>
                </td>
                <td className={cn("py-2 text-right", dirClass(r.dayPnl))}>{signedMoney(r.dayPnl)}</td>
                <td className={cn("py-2 pr-2 text-right", dirClass(r.totalPnl))}>{signedMoney(r.totalPnl)}</td>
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
              <td className={cn("py-2 text-right font-semibold", dirClass(risk.dayPnl))}>{signedMoney(risk.dayPnl)}</td>
              <td className={cn("py-2 pr-2 text-right font-semibold", dirClass(risk.totalPnl))}>{signedMoney(risk.totalPnl)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Panel>
  );
});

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
export const Ticket = memo(function Ticket({ symbol, prefill }: { symbol: string; prefill: Prefill }) {
  return <TicketForm key={`${prefill.n}-${symbol}`} symbol={symbol} prefill={prefill} />;
});

function TicketForm({ symbol, prefill }: { symbol: string; prefill: Prefill }) {
  const desk = useDesk();
  const s = security(symbol);
  const [side, setSide] = useState<"buy" | "sell">(prefill.side);
  const [qty, setQty] = useState(String(prefill.qty ?? s.sizes[1]));
  const [type, setType] = useState<"market" | "limit">(prefill.limit ? "limit" : "market");
  const [limit, setLimit] = useState(prefill.limit ? prefill.limit.toFixed(s.digits) : "");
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
    <Panel title="Order ticket" subtitle="No real orders" simulated className="h-full">
      <form onSubmit={submit} className="flex flex-col gap-3" aria-label={`Order ticket for ${s.label}`}>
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
                setLimit(((q.bid + q.ask) / 2).toFixed(s.digits));
              }
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex min-w-0 flex-col gap-1">
            <span className={LABEL}>Quantity, {s.unit}</span>
            <input
              ref={qtyInput}
              inputMode="numeric"
              value={qty}
              onChange={(e) => setQty(e.target.value.replace(/[^\d,]/g, ""))}
              className={cn(CONTROL, "w-full cursor-text font-mono tabular-nums")}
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
              className={cn(CONTROL, "w-full cursor-text font-mono tabular-nums placeholder:font-sans placeholder:text-dim")}
            />
          </label>
        </div>
        <div role="group" aria-label="Quick sizes" className="flex flex-wrap gap-1.5">
          {s.sizes.map((size) => (
            <button key={size} type="button" onClick={() => setQty(String(size))} className={CONTROL}>
              {units(size)}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <Estimate symbol={symbol} side={side} qty={n} limit={type === "limit" ? Number(limit) : null} />
          <button
            type="submit"
            className={cn(
              CONTROL,
              "shrink-0 font-semibold text-white",
              side === "buy" ? "border-[#0f7a47] bg-[#0f7a47]" : "border-[#bb1f35] bg-[#bb1f35]",
            )}
          >
            {side === "buy" ? "Buy" : "Sell"} {Number.isFinite(n) && n > 0 ? units(n) : ""} {s.label}
          </button>
        </div>
        <p role="status" className={cn("min-h-5 text-note", result && !result.ok ? "text-[#bb1f35] dark:text-[#ff5d6c]" : "text-muted")}>
          {result?.text}
        </p>
      </form>
      {trades.orders.length > 0 && (
        <div className="border-t border-line pt-2">
          <p className={LABEL}>Working</p>
          <ul className="mt-1 space-y-1">
            {trades.orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 font-mono text-note tabular-nums">
                <span className="text-ink">
                  {o.side === "buy" ? "Buy" : "Sell"} {units(o.qty)} {security(o.symbol).label} at {o.limit.toFixed(security(o.symbol).digits)}
                </span>
                <button type="button" onClick={() => desk.cancel(o.id)} className={cn(CONTROL, "font-sans")}>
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
          {trades.fills.length === 0 && <li className="text-note text-muted">No fills yet today</li>}
          {trades.fills.map((f) => (
            <li key={f.id} className="flex justify-between gap-2 font-mono text-note tabular-nums">
              <span className="text-dim">{clockLabel(f.t)}</span>
              <span className="text-ink">
                {f.side === "buy" ? "Bought" : "Sold"} {units(f.qty)} {security(f.symbol).label}
              </span>
              <span className="text-muted">{f.price.toFixed(security(f.symbol).digits)}</span>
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
      <span className="font-mono text-sm font-semibold text-ink">{security(symbol).label}</span>
      <span className="font-mono text-note tabular-nums">
        <span className="text-dim">Bid</span> <span className="text-ink">{q.bid.toFixed(security(symbol).digits)}</span>
        <span className="ml-3 text-dim">Ask</span> <span className="text-ink">{q.ask.toFixed(security(symbol).digits)}</span>
      </span>
    </div>
  );
}

function Estimate({ symbol, side, qty, limit }: { symbol: string; side: "buy" | "sell"; qty: number; limit: number | null }) {
  const q = useDeskRead((d) => d.quote(symbol), 1000, (d) => d.version, symbol, 500);
  const s = security(symbol);
  const px = limit ?? (side === "buy" ? q.ask : q.bid);
  const est = Number.isFinite(qty) && qty > 0 && px > 0 ? (s.perUsd ? qty : qty * px) : null;
  return (
    <p className="text-note text-muted">
      Value <span className="font-mono text-ink tabular-nums">{est === null ? "–" : money(est, 0)}</span>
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
