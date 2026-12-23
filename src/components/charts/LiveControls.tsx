import type { LiveControl } from "@/lib/builders/shared";
import { ResetIcon } from "@/components/Icon";

type Value = boolean | string | number;
type Gesture = Extract<LiveControl, { kind: "hint" }>["gesture"];

/** A control's starting value: a switch's state, a menu's or slider's value, and nothing for buttons and hints. */
export function startValue(c: LiveControl): Value {
  return c.kind === "toggle" ? c.on : c.kind === "select" || c.kind === "range" ? c.value : false;
}

/**
 * Controls for a chart with live behaviour, such as Spin, a projection menu, Play and a year slider, or a line that says
 * what to drag beside a Reset button. In a chart card they sit in its toolbar (`inline`), clear of the chart's caption;
 * elsewhere they are drawn over the chart's top-right corner.
 */
export function LiveControls({
  controls,
  values,
  onChange,
  inline = false,
}: {
  controls: LiveControl[];
  values: Record<string, Value>;
  onChange: (id: string, value: Value) => void;
  inline?: boolean;
}) {
  return (
    <div
      className={
        inline
          ? "contents"
          : "pointer-events-none absolute right-2 top-2 z-10 flex max-w-[calc(100%-1rem)] flex-wrap items-center justify-end gap-2"
      }
    >
      {controls.map((c) => {
        const value = values[c.id];
        if (c.kind === "hint") {
          return (
            <p key={c.id} className="pointer-events-auto flex min-w-0 items-center gap-1.5 text-[13px] leading-5 text-ink">
              <GestureIcon gesture={c.gesture} />
              {c.label}
            </p>
          );
        }
        if (c.kind === "action") {
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onChange(c.id, true)}
              className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-control-line bg-control px-2.5 text-xs font-medium text-ink transition hover:border-muted hover:bg-control-hover"
            >
              <ResetIcon size={14} />
              {c.label}
            </button>
          );
        }
        if (c.kind === "toggle") {
          return (
            <button
              key={c.id}
              type="button"
              // A Play/Pause button names its next action, so its label carries the state instead of a pressed flag.
              aria-pressed={c.labelOn ? undefined : value === true}
              onClick={() => onChange(c.id, value !== true)}
              className="pointer-events-auto rounded-lg border border-line bg-surface/90 px-2.5 py-1 text-xs font-medium text-ink backdrop-blur transition hover:border-line-strong aria-pressed:border-brand/60 aria-pressed:bg-brand/10"
            >
              {value === true && c.labelOn ? c.labelOn : c.label}
            </button>
          );
        }
        if (c.kind === "select") {
          return (
            <label key={c.id} className="pointer-events-auto flex items-center gap-2 rounded-lg border border-line bg-surface/90 px-2.5 py-1 text-xs text-muted backdrop-blur">
              {c.label}
              <select value={String(value)} onChange={(e) => onChange(c.id, e.target.value)} className="bg-transparent text-xs font-medium text-ink">
                {c.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          );
        }
        return (
          <label key={c.id} className="pointer-events-auto flex items-center gap-2 rounded-lg border border-line bg-surface/90 px-2.5 py-1 text-xs text-muted backdrop-blur">
            {c.label}
            <input
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={Number(value)}
              onChange={(e) => onChange(c.id, Number(e.target.value))}
              className="w-28 accent-[var(--accent)]"
            />
            <output className="w-9 text-right font-medium tabular-nums text-ink">{String(value)}</output>
          </label>
        );
      })}
    </div>
  );
}

/** The gesture a hint asks for: up and down, any direction, or a box drawn over the plot. */
const GESTURE_PATHS: Record<Gesture, string> = {
  drag: "M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4",
  move: "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3",
  select: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
};

function GestureIcon({ gesture }: { gesture: Gesture }) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0 text-accent"
    >
      <path d={GESTURE_PATHS[gesture]} />
    </svg>
  );
}
