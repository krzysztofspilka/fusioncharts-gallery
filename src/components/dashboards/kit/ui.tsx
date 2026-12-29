import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";
import { useLeftOut, useTitle } from "./excerpt";

export type Tone = "ok" | "warn" | "bad" | "info";

/** Status colours for text, readable on the surface colour in both themes. */
export const TONE_TEXT: Record<Tone, string> = {
  ok: "text-[#0f7a47] dark:text-[#3dd68c]",
  warn: "text-[#965a00] dark:text-[#f5a623]",
  bad: "text-[#bb1f35] dark:text-[#ff5d6c]",
  info: "text-[#3149c0] dark:text-[#8fa8ff]",
};

export const TONE_DOT: Record<Tone, string> = {
  ok: "bg-[#1fae6a] dark:bg-[#3dd68c]",
  warn: "bg-[#e08e0b] dark:bg-[#f5a623]",
  bad: "bg-[#e5384c] dark:bg-[#ff5d6c]",
  info: "bg-[#4c6ef5] dark:bg-[#8fa8ff]",
};

export const TONE_SOFT: Record<Tone, string> = {
  ok: "bg-[#1fae6a]/10 dark:bg-[#3dd68c]/12",
  warn: "bg-[#e08e0b]/12 dark:bg-[#f5a623]/14",
  bad: "bg-[#e5384c]/10 dark:bg-[#ff5d6c]/14",
  info: "bg-[#4c6ef5]/10 dark:bg-[#8fa8ff]/12",
};

/** The same status colours as hex, for chart data. */
export function toneHex(tone: Tone, mode: ChartMode): string {
  const dark = mode === "dark";
  return { ok: dark ? "#3dd68c" : "#1fae6a", warn: dark ? "#f5a623" : "#e08e0b", bad: dark ? "#ff5d6c" : "#e5384c", info: dark ? "#8fa8ff" : "#4c6ef5" }[tone];
}

/** The `TONE_TEXT` colours as hex, for a mark that must read as well as text does, such as a sparkline. */
export function toneInk(tone: Tone, mode: ChartMode): string {
  const dark = mode === "dark";
  return { ok: dark ? "#3dd68c" : "#0f7a47", warn: dark ? "#f5a623" : "#965a00", bad: dark ? "#ff5d6c" : "#bb1f35", info: dark ? "#8fa8ff" : "#3149c0" }[tone];
}

/**
 * A titled card. Every dashboard panel uses it so spacing and type match across the site: 16 px padding on phones,
 * 20 px from `sm`, 24 px from `xl`, and 16 px between the header and the body. See docs/dashboards/DESIGN.md.
 */
export function Panel({
  title,
  subtitle,
  simulated = false,
  value,
  unit,
  tone,
  aside,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  /** One short line under the title. */
  subtitle?: string;
  /** Marks a panel whose data is made up with a small "Simulated" tag beside the title, in place of a sentence saying so. */
  simulated?: boolean;
  value?: string;
  unit?: string;
  tone?: Tone | null;
  aside?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  const name = useTitle(title);
  if (useLeftOut(title)) return null;
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border border-line bg-surface p-4 sm:p-5 xl:p-6", className)} aria-label={name}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-base font-bold leading-6 text-ink">{name}</h3>
            {simulated && <SimulatedTag />}
          </div>
          {subtitle && <p className="text-note leading-5 text-muted">{subtitle}</p>}
        </div>
        {value !== undefined && (
          <p className={cn("shrink-0 text-[1.75rem] font-bold tabular-nums leading-none tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
            {value}
            {unit && <span className="ml-1 text-sm font-normal text-muted">{unit}</span>}
          </p>
        )}
        {aside}
      </header>
      <div className={cn("flex min-h-0 flex-1 flex-col", bodyClassName)}>{children}</div>
    </section>
  );
}

/** The quiet tag a `Panel` with `simulated` shows beside its title. */
export function SimulatedTag() {
  return <span className="rounded border border-line px-1.5 text-xs font-medium leading-5 text-muted">Simulated</span>;
}

/** Columns of a strip that keeps its numbers on one row once its container is wide enough. */
const STRIP_ONE_ROW: Record<4 | 5 | 6, string> = {
  4: "@[34rem]:grid-cols-4",
  5: "@[28rem]:grid-cols-3 @[46rem]:grid-cols-5",
  6: "@[28rem]:grid-cols-3 @[50rem]:grid-cols-6",
};

/**
 * A row of headline numbers in one card. Put `Kpi` items inside.
 * Without `count` it shows two a row on phones and four from `sm`. With `count`, 4 to 6, the numbers stay on one row
 * whenever the dashboard is wide enough, measured on the strip itself rather than the window, and wrap evenly below that.
 */
export function KpiStrip({ children, count, className }: { children: ReactNode; count?: 4 | 5 | 6; className?: string }) {
  const strip = (
    <dl className={cn("grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-surface", count ? STRIP_ONE_ROW[count] : "sm:grid-cols-4", className)}>
      {children}
    </dl>
  );
  return count ? <div className="@container">{strip}</div> : strip;
}

/** One number in a `KpiStrip`. Hairlines on its top and left edges divide the strip in any number of columns; the strip clips the outer ones. */
export function Kpi({ label, value, unit, note, tone }: { label: string; value: string; unit?: string; note?: ReactNode; tone?: Tone | null }) {
  return (
    <div className="border-line px-4 py-3.5 shadow-[-1px_0_0_0_var(--border),0_-1px_0_0_var(--border)] sm:px-5 sm:py-4">
      <dt className="text-note leading-5 text-muted">{label}</dt>
      <dd className={cn("mt-1 text-[1.875rem] font-bold leading-9 tabular-nums tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-muted">{unit}</span>}
      </dd>
      {note && <dd className="mt-0.5 text-note leading-5 text-muted">{note}</dd>}
    </div>
  );
}

/** A small status dot. `pulse` is for a state that needs action now, never for decoration; it stays still under reduced motion. */
export function StatusDot({ tone, pulse = false, className }: { tone: Tone; pulse?: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-flex size-2 shrink-0", className)} aria-hidden="true">
      {pulse && <span className={cn("absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping", TONE_DOT[tone])} />}
      <span className={cn("relative inline-flex size-2 rounded-full", TONE_DOT[tone])} />
    </span>
  );
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-note font-medium leading-5", TONE_SOFT[tone], TONE_TEXT[tone])}>{children}</span>;
}

/**
 * The class of every dashboard button and native select, styled by `.dash-control` in global.css: 14 px text, a 3:1
 * border, 38 px tall (46 px on touch screens), and a chevron on a select. It sits below Tailwind's utilities, so a utility
 * passed beside it wins, for example `cn(CONTROL, "border-brand bg-brand text-white")` for the one primary action.
 */
export const CONTROL = "dash-control";

/**
 * A row of mutually exclusive options. The chosen one gets a brand border and tint at 3:1 or more against the track,
 * so it reads without relying on colour alone. Segments are 32 px tall with 14 px text, 40 px on touch screens.
 * Keyboard as in the WAI-ARIA radio group pattern: Tab reaches the chosen option, arrow keys, Home and End choose.
 */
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
  const chosen = Math.max(0, options.findIndex((o) => o.value === value));
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = options.length - 1;
    const moves: Partial<Record<string, number>> = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: last };
    const to = moves[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = to > last ? 0 : to < 0 ? last : to;
    onChange(options[next].value);
    (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  }
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap gap-0.5 rounded-lg border border-control-line bg-control p-0.5">
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={i === chosen ? 0 : -1}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKeyDown(e, i)}
          className={cn(
            "h-8 min-w-8 cursor-pointer whitespace-nowrap rounded-md border px-2 text-sm font-medium transition pointer-coarse:h-10",
            o.value === value ? "border-brand2 bg-control-selected text-ink" : "border-transparent text-muted hover:bg-control-hover hover:text-ink",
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
