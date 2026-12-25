import { useId, type ReactNode } from "react";
import { arrowKeys } from "@/lib/arrow-keys";
import { cn } from "@/lib/cn";
import { ChevronDownIcon } from "@/components/Icon";

export function Section({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group border-b border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDownIcon size={15} className="text-dim transition group-open:rotate-180" />
      </summary>
      <div className="space-y-3.5 px-4 pb-4">{children}</div>
    </details>
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="font-mono text-[11px] uppercase tracking-[0.12em] text-dim">
      {children}
    </label>
  );
}

/** Why a setting does nothing for the chart on screen, such as "Columns have no markers". Shown under it, dimmed. */
function Unused({ reason }: { reason?: string }) {
  return reason ? <p className="mt-0.5 text-[11px] leading-4 text-dim">{reason}</p> : null;
}

export function Switch({ label, checked, onChange, unused }: { label: string; checked: boolean; onChange: (value: boolean) => void; unused?: string }) {
  return (
    <div className={cn(unused && "opacity-60")}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted">{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          disabled={!!unused}
          onClick={() => onChange(!checked)}
          className={cn(
            "relative h-5 w-9 shrink-0 rounded-full border transition disabled:cursor-not-allowed",
            checked ? "border-brand bg-brand" : "border-line-strong bg-surface2",
          )}
        >
          <span className={cn("absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
        </button>
      </div>
      <Unused reason={unused} />
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
  unused,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  unused?: string;
}) {
  const id = useId();
  return (
    <div className={cn(unused && "opacity-60")}>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm text-muted">
          {label}
        </label>
        <span className="font-mono text-xs text-dim">
          {value}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={!!unused}
        className="mt-1.5 w-full accent-[#6d4bff] disabled:cursor-not-allowed"
      />
      <Unused reason={unused} />
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    // One Tab stop, on the option chosen; the arrow keys choose the option beside it, as in any group of radio buttons.
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={arrowKeys({ kind: "radios", ids: options.map((o) => o.id), chosen: value, choose: onChange })}
      className="grid auto-cols-fr grid-flow-col rounded-lg border border-line bg-surface2 p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          tabIndex={value === o.id ? 0 : -1}
          onClick={() => onChange(o.id)}
          className={cn(
            "rounded-md px-2 py-1 text-xs font-medium transition",
            value === o.id ? "bg-surface text-ink shadow-[var(--shadow-raised)]" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>
      <span className="flex items-center gap-2 rounded-lg border border-line bg-surface2 py-1 pl-1 pr-2">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0" />
        <span className="font-mono text-xs uppercase text-muted">{value}</span>
      </span>
    </div>
  );
}
