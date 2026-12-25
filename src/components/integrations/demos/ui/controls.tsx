import { useId, type ReactNode } from "react";

/** One choice out of a few, as a row of radio buttons. */
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const name = useId();
  return (
    <fieldset className="inline-flex flex-wrap gap-0.5 rounded-lg border border-border p-0.5">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className="flex h-8 cursor-pointer items-center pointer-coarse:h-10 rounded-md px-2.5 text-sm font-medium text-muted-foreground has-checked:bg-secondary has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring">
          <input type="radio" name={name} className="sr-only" checked={option.value === value} onChange={() => onChange(option.value)} />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

export function Action({ onClick, disabled, label, children }: { onClick: () => void; disabled?: boolean; label?: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className="inline-flex h-9 cursor-pointer pointer-coarse:h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-secondary disabled:cursor-default disabled:opacity-50">
      {children}
    </button>
  );
}

/** A labelled slider with its value beside the label. */
export function Range({ label, value, min, max, step = 1, format = String, onChange }: { label: string; value: number; min: number; max: number; step?: number; format?: (value: number) => string; onChange: (value: number) => void }) {
  const id = useId();
  return (
    <div className="min-w-48">
      <div className="flex justify-between gap-4 text-sm">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-medium tabular-nums">
          {format(value)}
        </output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="block h-8 w-full pointer-coarse:h-10 cursor-pointer accent-primary" />
    </div>
  );
}
