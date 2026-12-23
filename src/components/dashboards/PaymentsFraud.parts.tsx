import { memo, useId, useState } from "react";
import { cn } from "@/lib/cn";
import { fmtInt, Segmented, StatusDot, TONE_DOT, TONE_TEXT, type Tone } from "@/components/dashboards/kit";
import {
  ACQUIRERS,
  clockOf,
  ISSUERS,
  type Effect,
  type Health,
  type IssuerStatus,
  type LogEntry,
} from "@/components/dashboards/PaymentsFraud.sim";

const LABEL = "text-[13px] text-muted";

export function Key({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <li className="inline-flex min-w-0 items-center gap-1.5">
      {dashed ? (
        <span className="w-3 shrink-0 border-t-2 border-dashed" style={{ borderColor: color }} aria-hidden="true" />
      ) : (
        <span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      <span className="truncate">{label}</span>
    </li>
  );
}

const signed = (n: number) => {
  const r = Math.round(n);
  if (r === 0) return "0";
  return `${r > 0 ? "+" : "−"}${fmtInt(Math.abs(r))}`;
};

/** One action the lead can take, with what it costs and what it buys on the traffic of the last second. */
export function LeverRow({
  title,
  detail,
  on,
  onToggle,
  effect,
}: {
  title: string;
  detail: string;
  on: boolean;
  onToggle: () => void;
  effect: Effect;
}) {
  const id = useId();
  const fraudTone: Tone | null = Math.round(effect.fraudStopped) > 0 ? "ok" : Math.round(effect.fraudStopped) < 0 ? "bad" : null;
  const goodTone: Tone | null = Math.round(effect.goodDeclined) > 0 ? "warn" : Math.round(effect.goodDeclined) < 0 ? "ok" : null;
  return (
    <li className={cn("rounded-xl border px-3 py-2.5 transition", on ? "border-brand/50 bg-brand/[0.06]" : "border-line bg-surface")}>
      <div className="flex items-start justify-between gap-3">
        <p id={`${id}-t`} className="min-w-0 text-sm font-medium text-ink" title={detail}>
          {title}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={`${id}-t`}
          onClick={onToggle}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-1 text-[13px] font-medium text-muted transition hover:text-ink pointer-coarse:h-10"
        >
          <span className="w-6 text-right">{on ? "On" : "Off"}</span>
          <span className={cn("relative inline-flex h-5 w-9 items-center rounded-full border transition", on ? "border-brand bg-brand" : "border-control-line bg-control")} aria-hidden="true">
            <span className={cn("absolute size-3.5 rounded-full transition-transform", on ? "translate-x-[18px] bg-white" : "translate-x-[2px] bg-muted")} />
          </span>
        </button>
      </div>
      <dl className="mt-1.5 grid grid-cols-2 gap-x-3">
        <div className="flex min-w-0 flex-col-reverse">
          <dt className="text-[13px] text-muted">Fraud stopped</dt>
          <dd className={cn("font-mono text-base tabular-nums", fraudTone ? TONE_TEXT[fraudTone] : "text-ink")}>{signed(effect.fraudStopped)}</dd>
        </div>
        <div className="flex min-w-0 flex-col-reverse">
          <dt className="text-[13px] text-muted">Good declined</dt>
          <dd className={cn("font-mono text-base tabular-nums", goodTone ? TONE_TEXT[goodTone] : "text-ink")}>{signed(effect.goodDeclined)}</dd>
        </div>
      </dl>
    </li>
  );
}

type View = "issuers" | "acquirers";

const latencyTone = (ms: number, slow: number): Tone | null => (ms >= slow * 2 ? "bad" : ms >= slow ? "warn" : null);
const approvalTone = (pct: number): Tone | null => (pct < 90 ? "bad" : pct < 95 ? "warn" : null);

/** Issuer and acquirer health. Status is always written out, never colour alone. */
export const HealthTable = memo(function HealthTable({
  issuers,
  acquirers,
  issuerStatus,
  acquirerStatus,
}: {
  issuers: Health[];
  acquirers: Health[];
  issuerStatus: IssuerStatus[];
  acquirerStatus: IssuerStatus[];
}) {
  const [view, setView] = useState<View>("issuers");
  const rows = view === "issuers" ? ISSUERS.map((p, i) => ({ p, h: issuers[i], s: issuerStatus[i] })) : ACQUIRERS.map((p, i) => ({ p, h: acquirers[i], s: acquirerStatus[i] }));
  const slow = view === "issuers" ? 300 : 160;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Segmented
        label="Show health for"
        options={[
          { value: "issuers", label: "Issuers" },
          { value: "acquirers", label: "Acquirers" },
        ]}
        value={view}
        onChange={setView}
      />
      <div className="-mx-1 overflow-x-auto px-1" role="region" aria-label={view === "issuers" ? "Issuer health table" : "Acquirer health table"} tabIndex={0}>
        <table className="w-full min-w-0 text-left text-sm">
          <caption className="sr-only">{view === "issuers" ? "Issuer health" : "Acquirer health"}, updated every second</caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className={cn(LABEL, "py-2 pr-2 font-normal")}>
                {view === "issuers" ? "Issuer" : "Acquirer"}
              </th>
              <th scope="col" className={cn(LABEL, "py-2 pr-2 text-right font-normal")}>
                Approval
              </th>
              <th scope="col" className={cn(LABEL, "py-2 pr-2 text-right font-normal")}>
                p95
              </th>
              <th scope="col" className={cn(LABEL, "hidden py-2 pl-3 font-normal sm:table-cell")}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, h, s }) => {
              const aTone = approvalTone(h.approval);
              const lTone = latencyTone(h.p95, slow);
              return (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 pr-2 text-left font-medium text-ink">
                    {p.name}
                    <span className={cn("mt-0.5 flex items-center gap-1.5 text-[13px] font-medium sm:hidden", TONE_TEXT[s.tone])}>
                      <StatusDot tone={s.tone} />
                      {s.text}
                    </span>
                  </th>
                  <td className={cn("py-2 pr-2 text-right font-mono tabular-nums", aTone ? TONE_TEXT[aTone] : "text-ink")}>{h.approval.toFixed(1)}%</td>
                  <td className={cn("whitespace-nowrap py-2 pr-2 text-right font-mono tabular-nums", lTone ? TONE_TEXT[lTone] : "text-ink")}>{fmtInt(h.p95)} ms</td>
                  <td className="hidden py-2 pl-3 sm:table-cell">
                    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium", TONE_TEXT[s.tone])}>
                      <StatusDot tone={s.tone} />
                      {s.text}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
});

export const AlertLog = memo(function AlertLog({ log }: { log: LogEntry[] }) {
  return (
    <div className="relative max-h-[340px] min-h-[200px] flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,black_82%,transparent)] lg:max-h-none">
      <div role="log" aria-label="Alerts and actions, newest first" className="lg:absolute lg:inset-x-0 lg:top-0">
        <ol>
        {log.map((e) => (
          <li key={e.id} className="flex gap-3 border-b border-line py-2 text-sm transition duration-500 last:border-0 starting:-translate-y-1 starting:opacity-0">
            <span className="shrink-0 pt-px font-mono text-[13px] tabular-nums text-muted">{clockOf(e.sec)}</span>
            <span className={cn("mt-[7px] size-1.5 shrink-0 rounded-full", e.tone ? TONE_DOT[e.tone] : "bg-line-strong")} aria-hidden="true" />
            <span className="min-w-0">
              <span className={e.tone === "bad" ? "font-medium text-ink" : "text-muted"}>{e.text}</span>
              {e.detail?.map((d) => (
                <span key={d} className="mt-0.5 block text-[13px] text-muted">
                  {d}
                </span>
              ))}
            </span>
          </li>
        ))}
        </ol>
      </div>
    </div>
  );
});
