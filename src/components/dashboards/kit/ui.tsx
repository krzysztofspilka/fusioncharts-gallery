"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";

export type Tone = "ok" | "warn" | "bad" | "info";

/** Status colours for text, readable on the surface colour in both themes. */
export const TONE_TEXT: Record<Tone, string> = {
  ok: "text-[#0f7a47] [[data-theme=dark]_&]:text-[#3dd68c]",
  warn: "text-[#965a00] [[data-theme=dark]_&]:text-[#f5a623]",
  bad: "text-[#bb1f35] [[data-theme=dark]_&]:text-[#ff5d6c]",
  info: "text-[#3149c0] [[data-theme=dark]_&]:text-[#8fa8ff]",
};

export const TONE_DOT: Record<Tone, string> = {
  ok: "bg-[#1fae6a] [[data-theme=dark]_&]:bg-[#3dd68c]",
  warn: "bg-[#e08e0b] [[data-theme=dark]_&]:bg-[#f5a623]",
  bad: "bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]",
  info: "bg-[#4c6ef5] [[data-theme=dark]_&]:bg-[#8fa8ff]",
};

export const TONE_SOFT: Record<Tone, string> = {
  ok: "bg-[#1fae6a]/10 [[data-theme=dark]_&]:bg-[#3dd68c]/12",
  warn: "bg-[#e08e0b]/12 [[data-theme=dark]_&]:bg-[#f5a623]/14",
  bad: "bg-[#e5384c]/10 [[data-theme=dark]_&]:bg-[#ff5d6c]/14",
  info: "bg-[#4c6ef5]/10 [[data-theme=dark]_&]:bg-[#8fa8ff]/12",
};

/** The same status colours as hex, for chart data. */
export function toneHex(tone: Tone, mode: ChartMode): string {
  const dark = mode === "dark";
  return { ok: dark ? "#3dd68c" : "#1fae6a", warn: dark ? "#f5a623" : "#e08e0b", bad: dark ? "#ff5d6c" : "#e5384c", info: dark ? "#8fa8ff" : "#4c6ef5" }[tone];
}

/** A titled card. Every dashboard panel uses it so spacing and type match across the site. */
export function Panel({
  title,
  subtitle,
  value,
  unit,
  tone,
  aside,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  unit?: string;
  tone?: Tone | null;
  aside?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4", className)} aria-label={title}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{subtitle}</p>}
        </div>
        {value !== undefined && (
          <p className={cn("shrink-0 text-2xl font-light tabular-nums leading-none tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
            {value}
            {unit && <span className="ml-1 text-sm text-dim">{unit}</span>}
          </p>
        )}
        {aside}
      </header>
      <div className={cn("flex min-h-0 flex-1 flex-col", bodyClassName)}>{children}</div>
    </section>
  );
}

/** A row of headline numbers. Put `Kpi` items inside. */
export function KpiStrip({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-4", className)}>{children}</dl>;
}

export function Kpi({ label, value, unit, note, tone }: { label: string; value: string; unit?: string; note?: ReactNode; tone?: Tone | null }) {
  return (
    <div className="border-line px-4 py-3 even:border-l sm:border-l sm:px-5 sm:first:border-l-0 [&:nth-child(n+3)]:border-t sm:[&:nth-child(n+3)]:border-t-0">
      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{label}</dt>
      <dd className={cn("mt-1 text-3xl font-light tabular-nums tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-sm text-dim">{unit}</span>}
      </dd>
      {note && <dd className="mt-0.5 text-xs text-muted">{note}</dd>}
    </div>
  );
}

export function StatusDot({ tone, pulse = false, className }: { tone: Tone; pulse?: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-flex size-2 shrink-0", className)} aria-hidden="true">
      {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60", TONE_DOT[tone])} />}
      <span className={cn("relative inline-flex size-2 rounded-full", TONE_DOT[tone])} />
    </span>
  );
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium", TONE_SOFT[tone], TONE_TEXT[tone])}>{children}</span>;
}

export const CONTROL =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition hover:border-line-strong disabled:opacity-50";

/** A row of mutually exclusive options. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-8 rounded-md px-2.5 text-xs font-medium transition",
            o.value === value ? "bg-surface2 text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PlayPause({ running, onToggle }: { running: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-pressed={!running} className={CONTROL}>
      {running ? <PauseGlyph /> : <PlayGlyph />}
      {running ? "Pause" : "Resume"}
    </button>
  );
}

function PauseGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
    </svg>
  );
}

export const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
/** Built once: constructing an Intl.NumberFormat costs about 50 times a call to `format`. */
const COMPACT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
export const fmtCompact = (n: number) => COMPACT.format(n);
export const mmss = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
