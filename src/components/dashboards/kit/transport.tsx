import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CONTROL, Segmented } from "./ui";
import { ScenarioButton } from "./status";

export type Speed = 1 | 10 | 60;

export interface SpeedOption<S extends string | number> {
  value: S;
  label: string;
}

const DEFAULT_SPEEDS: readonly SpeedOption<Speed>[] = [
  { value: 1, label: "1×" },
  { value: 10, label: "10×" },
  { value: 60, label: "60×" },
];

/**
 * The map examples' transport bar: play or pause, speed, a time scrubber and Run scenario.
 * It only reports what the reader asks for; the example's model decides what time means.
 * Speeds default to 1×, 10× and 60×; pass `speeds` for an example that needs others.
 */
export function TransportBar<S extends string | number = Speed>({
  playing,
  onPlayPause,
  speed,
  onSpeed,
  speeds = DEFAULT_SPEEDS as unknown as readonly SpeedOption<S>[],
  extra,
  position,
  max,
  onScrub,
  stamp,
  scrubLabel = "Time",
  scenario,
  className,
}: {
  playing: boolean;
  onPlayPause: () => void;
  speed: S;
  onSpeed: (speed: S) => void;
  speeds?: readonly SpeedOption<S>[];
  /** Extra controls after the speed picker, such as a button back to real time. */
  extra?: ReactNode;
  /** Scrubber position, 0 to `max`. */
  position: number;
  max: number;
  onScrub: (position: number) => void;
  /** Current time or frame, already formatted, for example "Day 212" or "14:05". */
  stamp: string;
  /** Accessible name of the scrubber. */
  scrubLabel?: string;
  scenario: { playing: boolean; progress: number; duration?: number; onPlay: () => void; onStop: () => void; label?: string };
  className?: string;
}) {
  const options = speeds.map((o) => ({ value: String(o.value), label: o.label }));
  return (
    <div className={cn("flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-2 sm:gap-3 sm:p-3", className)}>
      <button type="button" onClick={onPlayPause} className={CONTROL} aria-pressed={!playing}>
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
          {playing ? (
            <>
              <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
              <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
            </>
          ) : (
            <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
          )}
        </svg>
        {playing ? "Pause" : "Play"}
      </button>
      <Segmented
        label="Speed"
        options={options}
        value={String(speed)}
        onChange={(v) => {
          const next = speeds.find((o) => String(o.value) === v);
          if (next) onSpeed(next.value);
        }}
      />
      {extra}
      <label className="flex min-w-48 flex-1 items-center gap-3 px-2">
        <span className="sr-only">{scrubLabel}</span>
        <input
          type="range"
          min={0}
          max={max}
          step={1}
          value={position}
          aria-valuetext={stamp}
          onChange={(e) => onScrub(Number(e.target.value))}
          className="h-8 w-full cursor-pointer accent-brand pointer-coarse:h-10"
        />
        <span className="shrink-0 text-sm font-medium tabular-nums text-ink">{stamp}</span>
      </label>
      <ScenarioButton
        playing={scenario.playing}
        progress={scenario.progress}
        duration={scenario.duration ?? 60}
        onPlay={scenario.onPlay}
        onStop={scenario.onStop}
        label={scenario.label ?? "Run scenario"}
      />
    </div>
  );
}
