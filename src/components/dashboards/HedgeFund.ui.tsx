"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useLive } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";

const PACKS: Pack[] = ["charts", "powercharts", "widgets"];
export const MAP_PACKS: Pack[] = ["maps"];

export type Tone = "up" | "down" | "warn" | null;

// Not the kit's TONE_TEXT: this fund uses up, down and warn tones with its own light-mode colours.
export const TONE_TEXT: Record<Exclude<Tone, null>, string> = {
  up: "text-[#12915a] [[data-theme=dark]_&]:text-[#3dd68c]",
  down: "text-[#d92d43] [[data-theme=dark]_&]:text-[#ff5d6c]",
  warn: "text-[#b37200] [[data-theme=dark]_&]:text-[#f5a623]",
};

export const TONE_BG: Record<Exclude<Tone, null>, string> = {
  up: "bg-[#12915a] [[data-theme=dark]_&]:bg-[#3dd68c]",
  down: "bg-[#d92d43] [[data-theme=dark]_&]:bg-[#ff5d6c]",
  warn: "bg-[#c27c00] [[data-theme=dark]_&]:bg-[#f5a623]",
};

export const toneOf = (v: number, eps = 1e-9): Tone => (v > eps ? "up" : v < -eps ? "down" : null);
export const toneClass = (t: Tone) => (t ? TONE_TEXT[t] : "text-ink");

export function sign(v: number, digits = 2, suffix = "%"): string {
  const s = Math.abs(v).toFixed(digits);
  if (Number(s) === 0) return `${s}${suffix}`;
  return `${v > 0 ? "+" : "−"}${s}${suffix}`;
}

export function money(v: number, digits = 1): string {
  const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (Number(Math.abs(v).toFixed(digits)) === 0) return `$${s}m`;
  return `${v > 0 ? "+" : "−"}$${s}m`;
}

export const MONO_LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-dim";

interface ChartProps {
  type: string;
  dataSource: object;
  label: string;
  className: string;
  packs?: Pack[];
  map?: string;
  name?: string;
  onChart?: (name: string, chart: FusionChartInstance | null) => void;
  events?: FusionRenderProps["events"];
  px?: number;
}

// Not the kit's LiveChart: Chart takes new data sources as props after the first draw and reports instances by name.
function ChartInner({ type, dataSource, label, className, packs = PACKS, map, name, onChart, events, px }: ChartProps) {
  const [initial] = useState(dataSource);
  const [ready, setReady] = useState(false);
  const [handlers] = useState(() => ({
    ...events,
    renderComplete: (event: { sender: FusionChartInstance }) => {
      setReady(true);
      if (name && onChart) onChart(name, event.sender);
    },
  }));
  useEffect(
    () => () => {
      if (name && onChart) onChart(name, null);
    },
    [name, onChart],
  );
  return (
    <div role="img" aria-label={label} className={className}>
      <FusionRender
        packs={packs}
        map={map ?? null}
        type={type}
        width="100%"
        height={px ?? "100%"}
        dataFormat="json"
        dataSource={ready ? dataSource : initial}
        events={handlers}
      />
    </div>
  );
}

export const Chart = memo(
  ChartInner,
  (a, b) => a.dataSource === b.dataSource && a.type === b.type && a.className === b.className && a.label === b.label,
);

type FrozenProps = Omit<ChartProps, "dataSource"> & { build: () => object };

export const Frozen = memo(
  function Frozen({ build, ...props }: FrozenProps) {
    const [dataSource] = useState(build);
    return <Chart {...props} dataSource={dataSource} />;
  },
  () => true,
);

// Not the kit's Panel: the header sits on its own ruled band and the body padding is configurable.
export function Panel({
  title,
  meta,
  aside,
  className = "",
  bodyClass = "p-4",
  children,
}: {
  title: string;
  meta?: string;
  aside?: ReactNode;
  className?: string;
  bodyClass?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className={`flex min-w-0 flex-col rounded-2xl border border-line bg-surface ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-4 py-2.5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-5 text-ink">{title}</h3>
          {meta && <p className={MONO_LABEL}>{meta}</p>}
        </div>
        {aside}
      </header>
      <div className={`flex min-h-0 flex-1 flex-col ${bodyClass}`}>{children}</div>
    </section>
  );
}

// Not the kit's Segmented: a wrapping, monospaced toggle group with a ring on the active option.
export function Seg<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-lg border border-line bg-surface2 p-0.5">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-medium tracking-wide transition ${
              on ? "bg-surface text-ink ring-1 ring-line-strong" : "text-muted hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Key({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span
        className="h-0 w-3.5 border-t-2"
        style={{ borderColor: color, borderTopStyle: dashed ? "dashed" : "solid" }}
        aria-hidden="true"
      />
      {label}
    </li>
  );
}

export function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      {label}
    </li>
  );
}

export interface TapeItem {
  label: string;
  value: string;
  change: number;
  text: string;
}

export function TickerTape({ items }: { items: TapeItem[] }) {
  const track = useRef<HTMLDivElement>(null);
  const anim = useRef<Animation | null>(null);
  const live = useLive();

  useEffect(() => {
    const el = track.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    anim.current = el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }], { duration: 60000, iterations: Infinity });
    return () => {
      anim.current?.cancel();
      anim.current = null;
    };
  }, []);

  // A script animation ignores the CSS that pauses loops off screen, so the tape follows the dashboard's live flag itself.
  useEffect(() => {
    if (live) anim.current?.play();
    else anim.current?.pause();
  }, [live]);

  const row = (copy: number) =>
    items.map((it) => {
      const t = toneOf(it.change);
      return (
        <li key={`${copy}-${it.label}`} className="flex shrink-0 items-baseline gap-2 px-4" aria-hidden={copy > 0 || undefined}>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-dim">{it.label}</span>
          <span className="font-mono text-xs tabular-nums text-ink">{it.value}</span>
          <span className={`font-mono text-[11px] tabular-nums ${toneClass(t)}`}>
            {t === "up" ? "▲" : t === "down" ? "▼" : "■"} {it.text}
          </span>
        </li>
      );
    });

  return (
    <div
      className="overflow-hidden rounded-xl border border-line bg-surface py-2 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] motion-reduce:overflow-x-auto"
      onMouseEnter={() => anim.current?.pause()}
      onMouseLeave={() => anim.current?.play()}
    >
      <div ref={track} className="flex w-max">
        <ul className="flex" aria-label="Simulated market tape">
          {row(0)}
        </ul>
        <ul className="flex" aria-hidden="true">
          {row(1)}
        </ul>
      </div>
    </div>
  );
}

// The kit's PlayPause uses the CONTROL button style and exports no bare glyphs, so these stay for this header's button.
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
