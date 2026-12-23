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

const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

/** A live number with a line swatch, used as the legend of a chart. */
export function Reading({ color, label, value, unit, tone }: { color: string; label: string; value: string; unit?: string; tone?: Tone | null }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        {label}
      </p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-none tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

export function Key({ color, label, dashed = false, value }: { color: string; label: string; dashed?: boolean; value?: string }) {
  return (
    <li className="inline-flex min-w-0 items-center gap-1.5">
      {dashed ? (
        <span className="w-3 shrink-0 border-t-2 border-dashed" style={{ borderColor: color }} aria-hidden="true" />
      ) : (
        <span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      <span className="truncate">{label}</span>
      {value && <span className="ml-auto pl-1 font-mono tabular-nums text-ink">{value}</span>}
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
  activity,
}: {
  title: string;
  detail: string;
  on: boolean;
  onToggle: () => void;
  effect: Effect;
  activity?: string;
}) {
  const id = useId();
  const fraudTone: Tone | null = Math.round(effect.fraudStopped) > 0 ? "ok" : Math.round(effect.fraudStopped) < 0 ? "bad" : null;
  const goodTone: Tone | null = Math.round(effect.goodDeclined) > 0 ? "warn" : Math.round(effect.goodDeclined) < 0 ? "ok" : null;
  return (
    <li className={cn("rounded-xl border px-3 py-2.5 transition", on ? "border-brand/50 bg-brand/[0.06]" : "border-line bg-surface")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p id={`${id}-t`} className="text-sm font-medium text-ink">
            {title}
          </p>
          <p className="text-xs text-dim">{detail}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={`${id}-t`}
          onClick={onToggle}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-1 text-xs font-medium text-muted transition hover:text-ink pointer-coarse:h-10"
        >
          <span className="w-6 text-right">{on ? "On" : "Off"}</span>
          <span className={cn("relative inline-flex h-5 w-9 items-center rounded-full border transition", on ? "border-brand bg-brand" : "border-control-line bg-control")} aria-hidden="true">
            <span className={cn("absolute size-3.5 rounded-full transition-transform", on ? "translate-x-[18px] bg-white" : "translate-x-[2px] bg-muted")} />
          </span>
        </button>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3">
        <div className="flex min-w-0 flex-col-reverse">
          <dt className="truncate text-[11px] text-muted">Fraud stopped a minute</dt>
          <dd className={cn("font-mono text-sm tabular-nums", fraudTone ? TONE_TEXT[fraudTone] : "text-ink")}>
            {signed(effect.fraudStopped)}
            {!on && <span className="ml-1.5 font-sans text-[10px] text-dim">if on</span>}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col-reverse">
          <dt className="truncate text-[11px] text-muted">Good customers declined</dt>
          <dd className={cn("font-mono text-sm tabular-nums", goodTone ? TONE_TEXT[goodTone] : "text-ink")}>
            {signed(effect.goodDeclined)}
            {!on && <span className="ml-1.5 font-sans text-[10px] text-dim">if on</span>}
          </dd>
        </div>
      </dl>
      {activity && <p className="mt-1.5 text-[11px] text-muted">{activity}</p>}
    </li>
  );
}

/** A slim bullet bar: qualitative bands, the live value and a target tick. */
export function MiniBullet({ min, max, target, bands, value, label }: { min: number; max: number; target: number; bands: [number, Tone][]; value: number; label: string }) {
  const at = (v: number) => `${((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100}%`;
  return (
    <span role="img" aria-label={label} className="relative mt-2 block h-3 w-full overflow-hidden rounded-[3px]">
      {bands.map(([to, tone], i) => {
        const left = at(i === 0 ? min : bands[i - 1][0]);
        return <span key={to} className={cn("absolute inset-y-0 opacity-25", TONE_DOT[tone])} style={{ left, width: `calc(${at(to)} - ${left})` }} />;
      })}
      <span className="absolute inset-y-[4px] left-0 rounded-r-sm bg-ink transition-[width] duration-700 ease-out" style={{ width: at(value) }} />
      <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink" style={{ left: at(target) }} />
    </span>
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
              <th scope="col" className={cn(LABEL, "hidden py-2 pr-2 text-right font-normal sm:table-cell")}>
                Share
              </th>
              <th scope="col" className={cn(LABEL, "py-2 pr-2 text-right font-normal")}>
                Approval
              </th>
              <th scope="col" className={cn(LABEL, "py-2 pr-2 text-right font-normal")}>
                p95
              </th>
              {view === "issuers" && (
                <th scope="col" className={cn(LABEL, "hidden py-2 pr-2 text-right font-normal md:table-cell")}>
                  Timeouts
                </th>
              )}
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
                    <span className={cn("mt-0.5 flex items-center gap-1.5 text-xs font-medium sm:hidden", TONE_TEXT[s.tone])}>
                      <StatusDot tone={s.tone} />
                      {s.text}
                    </span>
                  </th>
                  <td className="hidden py-2 pr-2 text-right font-mono text-xs tabular-nums text-muted sm:table-cell">{h.share.toFixed(1)}%</td>
                  <td className={cn("py-2 pr-2 text-right font-mono text-xs tabular-nums", aTone ? TONE_TEXT[aTone] : "text-ink")}>{h.approval.toFixed(1)}%</td>
                  <td className={cn("whitespace-nowrap py-2 pr-2 text-right font-mono text-xs tabular-nums", lTone ? TONE_TEXT[lTone] : "text-ink")}>{fmtInt(h.p95)} ms</td>
                  {view === "issuers" && (
                    <td className={cn("hidden py-2 pr-2 text-right font-mono text-xs tabular-nums md:table-cell", h.timeouts > 5 ? TONE_TEXT.bad : "text-muted")}>
                      {h.timeouts < 0.1 ? "<0.1%" : `${h.timeouts.toFixed(0)}%`}
                    </td>
                  )}
                  <td className="hidden py-2 pl-3 sm:table-cell">
                    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium", TONE_TEXT[s.tone])}>
                      <StatusDot tone={s.tone} pulse={s.tone === "bad"} />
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
            <span className="shrink-0 pt-px font-mono text-xs tabular-nums text-dim">{clockOf(e.sec)}</span>
            <span className={cn("mt-[7px] size-1.5 shrink-0 rounded-full", e.tone ? TONE_DOT[e.tone] : "bg-line-strong")} aria-hidden="true" />
            <span className="min-w-0">
              <span className={e.tone === "bad" ? "font-medium text-ink" : "text-muted"}>{e.text}</span>
              {e.detail?.map((d) => (
                <span key={d} className="mt-0.5 block text-xs text-dim">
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
