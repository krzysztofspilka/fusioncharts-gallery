"use client";

import { memo, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { PAL, toneColor, type Tone, type TrendSpec } from "@/components/dashboards/NuclearPlant.charts";
import type { Alarm, Csf, CsfState, Priority } from "@/components/dashboards/NuclearPlant.sim";

export const PACKS: Pack[] = ["charts", "powercharts", "widgets"];
export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

export interface Built {
  source: object;
  tick: number;
  key: string;
}

interface StageProps {
  ready: boolean;
  mode: ChartMode;
  type: string;
  label: string;
  className: string;
  name: string;
  build: () => Built;
  onChart: (name: string, chart: FusionChartInstance, built: Built) => void;
  onDrop: (name: string, chart: FusionChartInstance) => void;
}

// Not the kit's LiveChart: it hands back the build result with the instance and reports disposal, for the trend push loop.
export function Stage({ ready, mode, ...props }: StageProps) {
  if (!ready) return <div className={`animate-pulse rounded-xl bg-surface2 ${props.className}`} aria-hidden="true" />;
  return <Live key={mode} {...props} />;
}

const Live = memo(
  function Live({ type, label, className, name, build, onChart, onDrop }: Omit<StageProps, "ready" | "mode">) {
    const [built] = useState(build);
    const [events] = useState(() => ({
      rendered: (event: { sender: FusionChartInstance }) => onChart(name, event.sender, built),
      beforeDispose: (event: { sender: FusionChartInstance }) => onDrop(name, event.sender),
    }));
    return (
      <div role="img" aria-label={label} className={className}>
        <FusionRender
          packs={PACKS}
          type={type}
          width="100%"
          height="100%"
          dataFormat="json"
          dataSource={built.source}
          events={events}
        />
      </div>
    );
  },
  () => true,
);

// Not the kit's Panel: its header is spaced gap-x-4, wider than the kit's gap-x-3.
export function Panel({
  title,
  subtitle,
  aside,
  className = "",
  children,
}: {
  title: string;
  subtitle: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <p className={`mt-0.5 ${LABEL}`}>{subtitle}</p>
        </div>
        {aside}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

export function Reading({ label, value, unit, tone = 0, mode }: { label: string; value: string; unit: string; tone?: Tone; mode: ChartMode }) {
  return (
    <div className="min-w-0">
      <p className={LABEL}>{label}</p>
      <p className="mt-0.5 flex items-baseline gap-1.5 text-lg font-light tabular-nums leading-tight tracking-tight" style={tone ? { color: PAL[mode][tone] } : undefined}>
        {tone ? <Badge priority={tone} mode={mode} small /> : null}
        <span className={tone ? "font-normal" : "text-ink"}>{value}</span>
        <span className="text-xs text-dim">{unit}</span>
      </p>
    </div>
  );
}

// Not the kit's Kpi: grey when normal, with the alarm-priority colour, tint and badge of the control-room design.
export function Kpi({ label, value, unit, note, tone, mode }: { label: string; value: string; unit: string; note: string; tone: Tone; mode: ChartMode }) {
  const color = tone ? PAL[mode][tone] : undefined;
  return (
    <div
      className="relative bg-surface px-4 py-3 sm:px-5"
      style={tone ? { backgroundColor: `color-mix(in srgb, ${color} 10%, var(--surface))` } : undefined}
    >
      {tone ? <span className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: color }} aria-hidden="true" /> : null}
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 flex items-baseline gap-1.5">
        {tone ? <Badge priority={tone} mode={mode} small /> : null}
        <span className={`text-[28px] font-light leading-none tracking-tight tabular-nums ${tone ? "font-normal" : "text-ink"}`} style={{ color }}>
          {value}
        </span>
        <span className="text-sm text-dim">{unit}</span>
      </dd>
      <dd className="mt-1 truncate text-xs" style={{ color: color ?? undefined }}>
        <span className={tone ? "" : "text-dim"}>{note}</span>
      </dd>
    </div>
  );
}

const PRIORITY_NAME: Record<Priority, string> = { 1: "Priority 1", 2: "Priority 2", 3: "Priority 3" };

export function Badge({ priority, mode, small = false, blink = false }: { priority: Priority; mode: ChartMode; small?: boolean; blink?: boolean }) {
  const fill = PAL[mode][priority];
  const text = priority === 1 || mode === "light" ? "#ffffff" : "#0b0c10";
  const size = small ? 14 : 18;
  return (
    <svg
      viewBox="0 0 18 18"
      width={size}
      height={size}
      className={`shrink-0 ${small ? "translate-y-px" : ""} ${blink ? "motion-safe:animate-pulse" : ""}`}
      role="img"
      aria-label={PRIORITY_NAME[priority]}
    >
      {priority === 1 && <rect x="1" y="1" width="16" height="16" rx="2" fill={fill} />}
      {priority === 2 && <path d="M9 0.8 17.2 9 9 17.2 0.8 9Z" fill={fill} />}
      {priority === 3 && <path d="M9 1.2 17 16.2H1Z" fill={fill} />}
      <text x="9" y={priority === 3 ? 14 : 12.6} textAnchor="middle" fontSize={priority === 3 ? 9 : 10} fontWeight="700" fill={text} fontFamily="ui-monospace, monospace">
        {priority}
      </text>
    </svg>
  );
}

const CSF_WORD: Record<CsfState, string> = {
  sat: "Satisfied",
  idle: "Not required",
  yellow: "Not satisfied",
  orange: "Severe challenge",
  red: "Extreme challenge",
};

const CSF_TONE: Record<CsfState, Tone> = { sat: 0, idle: 0, yellow: 3, orange: 2, red: 1 };

export function CsfTile({ csf, mode }: { csf: Csf; mode: ChartMode }) {
  const tone = CSF_TONE[csf.state];
  const color = tone ? PAL[mode][tone] : undefined;
  return (
    <li
      className="flex min-w-0 flex-col gap-1 rounded-xl border px-3 py-2.5 transition-colors duration-300"
      style={{
        borderColor: color ?? "var(--border)",
        backgroundColor: color ? `color-mix(in srgb, ${color} 14%, var(--surface))` : "var(--surface-2)",
      }}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[13px] font-semibold text-ink">{csf.name}</span>
        {tone ? (
          <Badge priority={tone} mode={mode} small />
        ) : (
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: csf.state === "sat" ? PAL[mode].ok : PAL[mode].soft, opacity: csf.state === "sat" ? 0.75 : 1 }}
            aria-hidden="true"
          />
        )}
      </span>
      <span className="text-xs font-medium" style={{ color: color ?? "var(--text-muted)" }}>
        {CSF_WORD[csf.state]}
      </span>
      <span className="truncate font-mono text-[11px] tabular-nums text-dim">{csf.detail}</span>
    </li>
  );
}

export function AlarmRow({ alarm, mode, onAck }: { alarm: Alarm; mode: ChartMode; onAck: (id: string) => void }) {
  const unacked = !alarm.acked;
  const cleared = !alarm.active;
  return (
    <li className={`border-b border-line last:border-0 ${cleared ? "opacity-55" : ""}`}>
      <button
        type="button"
        onClick={() => onAck(alarm.id)}
        disabled={alarm.acked}
        aria-label={`${alarm.text}. ${alarm.value}. ${cleared ? "Cleared. " : ""}${unacked ? "Acknowledge" : "Acknowledged"}`}
        className="grid w-full grid-cols-[18px_minmax(0,1fr)_auto] items-start gap-x-2.5 px-1 py-2 text-left transition enabled:hover:bg-surface2 disabled:cursor-default"
      >
        <Badge priority={alarm.priority} mode={mode} blink={unacked && !cleared} />
        <span className="min-w-0">
          <span className={`block truncate text-[13px] leading-tight ${alarm.priority === 1 && !cleared ? "font-semibold text-ink" : "text-ink"}`}>{alarm.text}</span>
          <span className="mt-0.5 block truncate font-mono text-[11px] text-dim">
            {alarm.tag}, {alarm.value}
          </span>
        </span>
        <span className="flex flex-col items-end gap-0.5">
          <span className="font-mono text-[11px] tabular-nums text-dim">{alarm.time}</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.12em]" style={{ color: unacked ? PAL[mode][alarm.priority] : "var(--text-dim)" }}>
            {cleared ? "Cleared" : unacked ? "New" : "Ack"}
          </span>
        </span>
      </button>
    </li>
  );
}

export function Seg({
  children,
  onClick,
  disabled,
  active,
  primary,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-45 ${
        primary || active
          ? "border-brand bg-brand text-white enabled:hover:bg-brand2"
          : "border-line text-muted enabled:hover:border-line-strong enabled:hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

// Pause and play match the kit glyphs, but the kit exports them only inside PlayPause, which is styled differently from Seg.
export function Icon({ name }: { name: "pause" | "play" | "reset" | "ramp" | "trip" | "leak" | "ack" }) {
  const common = { viewBox: "0 0 16 16", className: "size-3.5", "aria-hidden": true } as const;
  if (name === "pause")
    return (
      <svg {...common} fill="currentColor">
        <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
        <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
      </svg>
    );
  if (name === "play")
    return (
      <svg {...common} fill="currentColor">
        <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
      </svg>
    );
  if (name === "reset")
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8" />
        <path d="M2.5 2.5v3h3" />
      </svg>
    );
  if (name === "ramp")
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 4h3.5l5 8h4.5" />
      </svg>
    );
  if (name === "trip")
    return (
      <svg {...common} fill="currentColor">
        <path d="M9.2 1.2 3 9h4.2l-1 5.8L13 7H8.6l.6-5.8Z" />
      </svg>
    );
  if (name === "leak")
    return (
      <svg {...common} fill="currentColor">
        <path d="M8 1.5c2.4 3 4.2 5.4 4.2 7.6a4.2 4.2 0 0 1-8.4 0C3.8 6.9 5.6 4.5 8 1.5Z" />
      </svg>
    );
  return (
    <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 8.5 3 3 7-7" />
    </svg>
  );
}

function Swatch({ color, dashed, width = 1.5 }: { color: string; dashed?: boolean; width?: number }) {
  return (
    <svg width="18" height="6" viewBox="0 0 18 6" className="shrink-0" aria-hidden="true">
      <line x1="1" y1="3" x2="17" y2="3" stroke={color} strokeWidth={width} strokeDasharray={dashed ? "4 3" : undefined} strokeLinecap="round" />
    </svg>
  );
}

export function Legend({ spec, mode }: { spec: TrendSpec; mode: ChartMode }) {
  return (
    <ul className="mb-1 flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-muted" aria-label="Legend">
      {spec.series.map((s) => (
        <li key={s.name} className="inline-flex items-center gap-1.5">
          <Swatch color={s.color} dashed={s.dashed} width={s.width} />
          {s.name}
          <span className="text-dim">{s.unit}</span>
        </li>
      ))}
      {(spec.lines ?? []).map((l) => (
        <li key={l.label} className="inline-flex items-center gap-1.5">
          <Swatch color={toneColor(mode, l.tone)} dashed width={1} />
          <span className="text-dim">{l.label}</span>
        </li>
      ))}
    </ul>
  );
}
