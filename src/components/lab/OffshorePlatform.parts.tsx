"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { Tone } from "@/components/lab/OffshorePlatform.charts";
import type { Priority } from "@/components/lab/OffshorePlatform.sim";

export const PACKS: Pack[] = ["charts", "widgets"];
export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

export const TONE_TEXT: Record<Tone, string> = {
  ok: "text-[#14935a] [[data-theme=dark]_&]:text-[#3dd68c]",
  warn: "text-[#b26b00] [[data-theme=dark]_&]:text-[#f5a623]",
  bad: "text-[#d42a3f] [[data-theme=dark]_&]:text-[#ff5d6c]",
};

export const TONE_BG: Record<Tone, string> = {
  ok: "bg-[#14935a] [[data-theme=dark]_&]:bg-[#3dd68c]",
  warn: "bg-[#d98a00] [[data-theme=dark]_&]:bg-[#f5a623]",
  bad: "bg-[#e0334a] [[data-theme=dark]_&]:bg-[#ff5d6c]",
};

export const TONE_BORDER: Record<Tone, string> = {
  ok: "border-[#14935a] [[data-theme=dark]_&]:border-[#3dd68c]",
  warn: "border-[#d98a00] [[data-theme=dark]_&]:border-[#f5a623]",
  bad: "border-[#e0334a] [[data-theme=dark]_&]:border-[#ff5d6c]",
};

interface LiveProps {
  type: string;
  label: string;
  className: string;
  version: number | string;
  source: () => object;
  feed?: () => string | null;
  hold?: boolean;
  packs?: Pack[];
}

export const Live = memo(
  function Live({ type, label, className, version, source, feed, hold = false, packs = PACKS }: LiveProps) {
    const [initial] = useState(source);
    const chart = useRef<FusionChartInstance | null>(null);
    const fns = useRef({ source, feed });
    const hovering = useRef(false);
    const stale = useRef(false);
    const [events] = useState(() => ({
      renderComplete: (event: { sender: FusionChartInstance }) => {
        chart.current = event.sender;
      },
    }));

    useEffect(() => {
      fns.current = { source, feed };
    });

    useEffect(() => {
      const c = chart.current;
      if (!c) return;
      const { source: build, feed: next } = fns.current;
      if (next) {
        const message = next();
        if (message) c.feedData(message);
        return;
      }
      if (hold && hovering.current) {
        stale.current = true;
        return;
      }
      c.setChartData(build(), "json");
    }, [version, hold]);

    const enter = () => {
      hovering.current = true;
    };
    const leave = () => {
      hovering.current = false;
      if (stale.current && chart.current) {
        stale.current = false;
        chart.current.setChartData(fns.current.source(), "json");
      }
    };

    return (
      <div role="img" aria-label={label} className={className} onMouseEnter={enter} onMouseLeave={leave}>
        <FusionRender
          packs={packs}
          type={type}
          width="100%"
          height="100%"
          dataFormat="json"
          dataSource={initial}
          events={events}
        />
      </div>
    );
  },
  (a, b) => a.version === b.version && a.label === b.label && a.className === b.className && a.type === b.type,
);

export function Panel({
  title,
  subtitle,
  aside,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {subtitle && <p className={`mt-0.5 ${LABEL}`}>{subtitle}</p>}
        </div>
        {aside}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

export interface KeyItem {
  label: string;
  color: string;
  shape?: "box" | "line" | "dash";
}

export function Key({ items, className = "" }: { items: KeyItem[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted ${className}`} aria-label="Chart key">
      {items.map((k) => (
        <li key={k.label} className="inline-flex items-center gap-1.5">
          {k.shape === "line" || k.shape === "dash" ? (
            <span className={`h-0 w-3.5 border-t-2 ${k.shape === "dash" ? "border-dashed" : ""}`} style={{ borderColor: k.color }} aria-hidden="true" />
          ) : (
            <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: k.color }} aria-hidden="true" />
          )}
          {k.label}
        </li>
      ))}
    </ul>
  );
}

export function PriorityIcon({ priority }: { priority: Priority }) {
  if (priority === 1)
    return (
      <span className="inline-grid size-4 shrink-0 place-items-center rounded-[3px] bg-[#e0334a] font-mono text-[10px] font-bold leading-none text-white [[data-theme=dark]_&]:bg-[#ff5d6c]" aria-label="Priority 1">
        1
      </span>
    );
  if (priority === 2)
    return (
      <svg viewBox="0 0 16 16" className="size-4 shrink-0" role="img" aria-label="Priority 2">
        <path d="M8 1.5 15 14.5H1Z" className="fill-[#d98a00] [[data-theme=dark]_&]:fill-[#f5a623]" />
        <text x="8" y="12.6" textAnchor="middle" className="fill-white font-mono text-[8px] font-bold [[data-theme=dark]_&]:fill-[#14161d]">
          2
        </text>
      </svg>
    );
  if (priority === 3)
    return (
      <span className="inline-grid size-4 shrink-0 place-items-center rounded-full bg-[#2f6fe0] font-mono text-[10px] font-bold leading-none text-white [[data-theme=dark]_&]:bg-[#6ea8ff] [[data-theme=dark]_&]:text-[#14161d]" aria-label="Priority 3">
        3
      </span>
    );
  return <span className="inline-block size-4 shrink-0 rounded-full border border-line-strong" aria-label="Information" />;
}

export function Delta({ label, value, pct, good, unit = "" }: { label: string; value: number; pct: number | null; good: boolean; unit?: string }) {
  const up = value >= 0;
  const tone: Tone = good ? "ok" : "bad";
  const digits = Math.abs(value) >= 100 ? 0 : 1;
  return (
    <p className="flex items-baseline gap-1.5 whitespace-nowrap text-[11px] leading-4 tabular-nums">
      <span className="w-9 shrink-0 text-dim">{label}</span>
      <span className="text-muted">
        {up ? "+" : "−"}
        {Math.abs(value).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits })}
        {unit}
      </span>
      <span className={TONE_TEXT[tone]}>
        {up ? "▲" : "▼"}
        {pct === null ? "" : `${Math.abs(pct).toFixed(1)}%`}
      </span>
    </p>
  );
}

export function Check({ ok }: { ok: boolean }) {
  return ok ? (
    <svg viewBox="0 0 16 16" className={`size-4 ${TONE_TEXT.ok}`} role="img" aria-label="Within budget">
      <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.16" />
      <path d="m4.8 8.2 2.2 2.2 4.2-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" className={`size-4 ${TONE_TEXT.bad}`} role="img" aria-label="Over budget">
      <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.16" />
      <path d="m5.5 5.5 5 5m0-5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
    </svg>
  );
}

export function ScenarioIcon({ kind }: { kind: "trip" | "compressor" | "storm" }) {
  if (kind === "trip")
    return (
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M8 2v6M4.6 4.4a5 5 0 1 0 6.8 0" />
      </svg>
    );
  if (kind === "compressor")
    return (
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8.5 1.5c.5 2.2 3 3.4 3 6.3a3.5 3.5 0 1 1-7 0c0-1.4.7-2.3 1.4-3 .2 1.2.8 1.8 1.4 2 .1-2.1.4-3.7 1.2-5.3Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M1.5 6h8.2a2.2 2.2 0 1 0-2.1-2.8M1.5 9.5h11a2 2 0 1 1-1.9 2.6M1.5 13h5" />
    </svg>
  );
}
