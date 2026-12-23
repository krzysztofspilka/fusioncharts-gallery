import { memo, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { StatusDot, TONE_DOT, TONE_SOFT, type Tone } from "@/components/dashboards/kit";
import {
  ARRIVAL_DAY,
  CHOICE_LABEL,
  clock,
  DT,
  hhmm,
  MILESTONES,
  placeOf,
  span,
  type Choice,
  type CrewDef,
  type LogEntry,
  type Message,
  type Mission,
  type Projection,
  type Vitals,
} from "@/components/dashboards/MarsMission.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

/**
 * Status text colours. The kit's light-mode amber and green fall just under 4.5:1 at small sizes,
 * so this dashboard uses one step darker in light mode and the kit colours in dark mode.
 */
const TEXT: Record<Tone, string> = {
  ok: "text-[#0f7a47] dark:text-[#3dd68c]",
  warn: "text-[#8f5600] dark:text-[#f5a623]",
  bad: "text-[#b8243a] dark:text-[#ff5d6c]",
  info: "text-[#3b5bdb] dark:text-[#8fa8ff]",
};

/** A small status label, like the kit Badge but with the darker light-mode text above. */
export function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium", TONE_SOFT[tone], TEXT[tone])}>{children}</span>;
}

const STATUS_WORD: Record<Tone, string> = { ok: "Nominal", warn: "Watch", bad: "Alert", info: "Info" };
const BORDER: Record<Tone, string> = {
  ok: "border-line",
  warn: "border-[#e08e0b]/55 dark:border-[#f5a623]/45",
  bad: "border-[#e5384c]/60 dark:border-[#ff5d6c]/55",
  info: "border-line",
};

export function Reading({ label, value, unit, note, tone }: { label: string; value: string; unit?: string; note?: string; tone?: Tone | null }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className={cn("mt-0.5 text-lg font-light tabular-nums leading-tight", tone ? TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </dd>
      {note && <dd className={cn("text-xs", tone ? TEXT[tone] : "text-dim")}>{note}</dd>}
    </div>
  );
}

export function Key({ color, label, dashed, line }: { color: string; label: string; dashed?: boolean; line?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {line || dashed ? (
        <span className={cn("w-3.5 border-t-2", dashed && "border-dashed")} style={{ borderColor: color }} aria-hidden="true" />
      ) : (
        <span className="size-2 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function KeyList({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted", className)} aria-label={label}>
      {children}
    </ul>
  );
}

function activityText(v: Vitals): string {
  if (v.activity === "Building shelter") return "Building the storm shelter";
  if (v.activity === "Storm shelter") return "Sealed in the storm shelter";
  if (v.activity === "Scrubber repair") return "Repairing the CO2 scrubber";
  return v.until === null ? v.activity : `${v.activity} until ${hhmm(v.until)}`;
}

export function CrewCard({ def, v, status, spark }: { def: CrewDef; v: Vitals; status: { tone: Tone; reason: string }; spark: ReactNode }) {
  const spo2Tone: Tone | null = v.spo2 < 92 ? "bad" : v.spo2 < 95 ? "warn" : null;
  const doseTone: Tone | null = v.today > 5 ? "warn" : null;
  const sleepTone: Tone | null = def.sleep < 5.5 ? "warn" : null;
  return (
    <li className={cn("flex min-w-0 flex-col rounded-xl border bg-surface p-3 transition-colors", BORDER[status.tone])}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{def.name}</p>
          <p className="truncate text-xs text-dim">
            {def.role}, {placeOf(def, v.activity).toLowerCase()}
          </p>
        </div>
        <Chip tone={status.tone}>
          <StatusDot tone={status.tone} />
          {STATUS_WORD[status.tone]}
        </Chip>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <p className="w-[76px] shrink-0 text-[26px] font-light leading-none tabular-nums tracking-tight text-ink">
          {Math.round(v.hr)}
          <span className="ml-1 text-xs text-dim">bpm</span>
        </p>
        <div className="h-10 min-w-0 flex-1">{spark}</div>
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 border-t border-line pt-2">
        <Stat label="SpO2" value={v.spo2.toFixed(1)} unit="%" tone={spo2Tone} />
        <Stat label="Dose today" value={v.today.toFixed(2)} unit="mSv" tone={doseTone} />
        <Stat label="Sleep" value={def.sleep.toFixed(1)} unit="h" tone={sleepTone} />
      </dl>
      <p className="mt-2 truncate text-xs text-muted">{activityText(v)}</p>
      <p className={cn("text-xs", status.tone === "ok" ? "text-dim" : TEXT[status.tone])}>{status.reason || "All vitals in range"}</p>
    </li>
  );
}

function Stat({ label, value, unit, tone }: { label: string; value: string; unit: string; tone: Tone | null }) {
  return (
    <div className="min-w-0">
      <dt className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-dim">{label}</dt>
      <dd className={cn("text-sm tabular-nums", tone ? TEXT[tone] : "text-ink")}>
        {value}
        <span className="ml-0.5 text-[11px] text-dim">{unit}</span>
      </dd>
    </div>
  );
}

const DIR_COLOR = {
  up: "bg-[#6d4bff] text-white dark:bg-[#8a6cff]",
  down: "bg-[#0f9e8f] text-white dark:bg-[#17a897] dark:text-[#0c0b14]",
};

/** Earth on the left, the ship on the right, and every message in flight at its share of the light time. */
export function LightPath({ messages, tick, distance }: { messages: { n: number; msg: Message }[]; tick: number; distance: string }) {
  const at = (msg: Message) => Math.min(1, Math.max(0, (tick - msg.sent) / (msg.arrive - msg.sent)));
  // Each marker rides a full-width track moved by transform, so a tick moves it without relayout. No transition: a
  // glide between ticks kept the page drawing every frame.
  const shift = (msg: Message) => `translateX(${((msg.dir === "up" ? at(msg) : 1 - at(msg)) * 100).toFixed(2)}%)`;
  return (
    <div className="relative h-[136px] overflow-hidden rounded-xl border border-line bg-surface2/60" aria-hidden="true">
      <div className="absolute inset-y-0 left-0 flex w-14 flex-col items-center justify-center gap-1">
        <span className="size-5 rounded-full bg-[radial-gradient(circle_at_35%_35%,#8fb8ff,#3b6fd8_60%,#1d3f8f)]" />
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">Earth</span>
      </div>
      <div className="absolute inset-y-0 right-0 flex w-14 flex-col items-center justify-center gap-1">
        <svg viewBox="0 0 20 20" className="size-5 text-ink">
          <path d="M3 10h9l5-3v6l-5-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="5" y="4" width="3" height="12" rx="0.5" fill="currentColor" opacity="0.5" />
        </svg>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">Ship</span>
      </div>
      <p className="absolute inset-x-14 top-2 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-dim">{distance}</p>
      <div className="absolute inset-x-[28px] top-[50px] border-t border-dashed border-line-strong" />
      <div className="absolute inset-x-[28px] top-[90px] border-t border-dashed border-line-strong" />
      <span className="absolute left-14 top-[26px] font-mono text-[10px] text-dim">To ship →</span>
      <span className="absolute right-14 top-[102px] font-mono text-[10px] text-dim">← To Earth</span>
      {messages.map(({ n, msg }) => (
        <span
          key={msg.id}
          className="absolute inset-x-[28px] h-0"
          style={{ transform: shift(msg), top: msg.dir === "up" ? 50 : 90 }}
        >
          <span
            className={cn(
              "absolute left-0 top-0 grid size-[18px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[10px] font-semibold tabular-nums shadow-sm",
              DIR_COLOR[msg.dir],
              msg.kind === "order" && "ring-2 ring-[#e08e0b] ring-offset-1 ring-offset-surface2 dark:ring-[#f5a623]",
            )}
          >
            {n}
          </span>
        </span>
      ))}
    </div>
  );
}

/** The Jezero replay's sol slider. Moving it jumps the replay to the start of that sol. */
export function SolScrubber({ sol, first, last, label, onSeek }: { sol: number; first: number; last: number; label: string; onSeek: (sol: number) => void }) {
  return (
    <label className="mt-3 flex min-w-0 items-center gap-3">
      <span className={cn(LABEL, "shrink-0")}>Sol {first}</span>
      <input
        type="range"
        min={0}
        max={last - first}
        value={sol}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Replay sol"
        aria-valuetext={label}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[var(--brand)]"
      />
      <span className={cn(LABEL, "shrink-0")}>Sol {last}</span>
    </label>
  );
}

export function MessageTable({ rows, tick }: { rows: { n: number; msg: Message }[]; tick: number }) {
  return (
    <table className="mt-3 w-full table-fixed text-sm">
      <caption className="sr-only">Messages in flight between Earth and the ship, with arrival and earliest reply</caption>
      <thead>
        <tr className={LABEL}>
          <th scope="col" className="w-6 pb-1 text-left font-normal">
            <span className="sr-only">Number</span>#
          </th>
          <th scope="col" className="pb-1 text-left font-normal">Message</th>
          <th scope="col" className="w-[74px] pb-1 text-right font-normal">Arrives</th>
          <th scope="col" className="w-[64px] pb-1 text-right font-normal sm:w-[96px]">Reply</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr className="border-t border-line">
            <td colSpan={4} className="py-2 text-muted">
              Nothing in flight
            </td>
          </tr>
        )}
        {rows.map(({ n, msg }) => (
          <tr key={msg.id} className="border-t border-line align-top">
            <td className="py-1.5">
              <span className={cn("grid size-[18px] place-items-center rounded-full text-[10px] font-semibold tabular-nums", DIR_COLOR[msg.dir])}>{n}</span>
            </td>
            <td className="min-w-0 py-1.5 pr-2">
              <p className="truncate text-ink">{msg.title}</p>
              <p className="truncate text-xs text-dim">
                {msg.dir === "up" ? "Earth to ship" : "Ship to Earth"}, sent {clock(msg.sent)}
              </p>
            </td>
            <td className="py-1.5 text-right font-mono tabular-nums">
              <span className="block text-ink">{clock(msg.arrive)}</span>
              <span className="block text-xs text-dim">in {span((msg.arrive - tick) * DT)}</span>
            </td>
            <td className="py-1.5 text-right font-mono tabular-nums">
              <span className="block text-ink">{clock(msg.reply)}</span>
              <span className="block text-xs text-dim">{msg.dir === "up" ? "at Earth" : "at ship"}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const PhaseStrip = memo(function PhaseStrip({ day }: { day: number }) {
  const pct = (d: number) => `${((d / ARRIVAL_DAY) * 100).toFixed(2)}%`;
  const next = MILESTONES.filter((ms) => ms.day > day).slice(0, 3);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-xs text-muted">
        <span>Launch</span>
        <span>Mars orbit, day {ARRIVAL_DAY}</span>
      </div>
      <div
        className="relative mt-1.5 h-3 rounded-full bg-surface2"
        role="meter"
        aria-label="Mission progress"
        aria-valuemin={0}
        aria-valuemax={ARRIVAL_DAY}
        aria-valuenow={Math.round(day)}
        aria-valuetext={`Day ${Math.floor(day)} of ${ARRIVAL_DAY}`}
      >
        <div className="absolute inset-y-0 left-0 rounded-full bg-[#6d4bff]/80 dark:bg-[#8a6cff]/80" style={{ width: pct(day) }} />
        {MILESTONES.slice(1, -1).map((ms) => (
          <span
            key={ms.day}
            className={cn("absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface", ms.day <= day ? "bg-white/80" : "bg-line-strong")}
            style={{ left: pct(ms.day) }}
            aria-hidden="true"
          />
        ))}
        <span className="absolute -top-1 h-5 w-0.5 -translate-x-1/2 rounded bg-ink" style={{ left: pct(day) }} aria-hidden="true" />
      </div>
      <p className="mt-2 text-sm text-ink">
        Cruise, day {day.toFixed(1)}
        <span className="text-muted">, {(ARRIVAL_DAY - day).toFixed(1)} days to Mars orbit insertion</span>
      </p>
      <ul className="mt-3 grid gap-1.5 sm:grid-cols-3" aria-label="Next milestones">
        {next.map((ms) => (
          <li key={ms.day} className="rounded-lg border border-line px-2.5 py-1.5">
            <p className="truncate text-xs font-medium text-ink">{ms.name}</p>
            <p className="font-mono text-[11px] tabular-nums text-dim">
              Day {ms.day}, in {(ms.day - day).toFixed(1)} d
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
});

export function FlightLog({ entries }: { entries: LogEntry[] }) {
  return (
    <ol className="divide-y divide-line" aria-label="Flight log, newest first">
      {entries.map((e, i) => (
        <li key={`${e.tick}-${i}`} className="flex items-start gap-2.5 py-1.5 text-sm">
          <span className="w-11 shrink-0 font-mono text-xs tabular-nums text-dim">{clock(e.tick)}</span>
          <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", e.tone === "info" ? "bg-line-strong" : TONE_DOT[e.tone])} aria-hidden="true" />
          <span className="min-w-0 flex-1 text-muted">
            <span className="text-ink">{e.text}</span>
            {e.tone === "bad" && <span className="sr-only"> (alert)</span>}
          </span>
          <span className="shrink-0 rounded border border-line px-1 font-mono text-[10px] uppercase tracking-[0.1em] text-dim">{e.from}</span>
        </li>
      ))}
    </ol>
  );
}

interface DecisionProps {
  m: Mission;
  onDecide: (choice: Choice) => void;
  outcome: { lines: string[] } | null;
  facts: string[];
  question: string;
}

const OPTION_NOTE: Record<Choice, (p: Projection) => string[]> = {
  shelter: (p) => [`About ${p.dose.toFixed(1)} mSv each from the storm`, p.inTime ? "Shelter ready before the protons" : "Order lands after the protons", `${p.shelterHours.toFixed(1)} h in the shelter`],
  hold: (p) => [`About ${p.dose.toFixed(1)} mSv each from the storm`, "Crew keeps working until the alarm", `${p.shelterHours.toFixed(1)} h in the shelter`],
  canisters: (p) => [`CO2 peaks near ${Math.round(p.peakCo2 / 50) * 50} ppm`, `Uses about ${Math.max(1, Math.round(p.canisters))} of 24 canisters`],
  rest: (p) => [`CO2 peaks near ${Math.round(p.peakCo2 / 50) * 50} ppm`, p.canisters > 0.5 ? `Still uses ${Math.round(p.canisters)} canisters` : "Keeps every canister", "Exercise and lab work stop"],
};

/** The director's call for the running scenario, its countdown and what each option leads to. */
export function Decision({ m, onDecide, outcome, facts, question }: DecisionProps) {
  const options = m.outlook ?? [];
  const sent = m.chosenAt;
  const arrive = sent === null ? null : sent + m.lag;
  const seen = arrive === null ? null : arrive + m.lag;
  const steps =
    sent === null || arrive === null || seen === null
      ? []
      : [
          { label: "Sent", at: sent, done: true },
          { label: "Reaches the crew", at: arrive, done: m.tick >= arrive },
          { label: "Seen in telemetry", at: seen, done: m.tick >= seen },
        ];
  return (
    <section aria-label="Director's decision" className="grid gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <div className="min-w-0">
        <p className={LABEL}>{outcome ? "Outcome" : m.choice ? "Order in flight" : "Your decision"}</p>
        <p className="mt-1 text-base font-semibold text-ink">{outcome ? "Scenario over" : m.choice ? CHOICE_LABEL[m.choice] : question}</p>
        <ul className="mt-1.5 space-y-0.5 text-sm text-muted">
          {(outcome ? outcome.lines : facts).map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
      {outcome ? null : m.choice && steps.length ? (
        <ol className="grid grid-cols-3 gap-2 self-start" aria-label="Order progress">
          {steps.map((s) => (
            <li key={s.label} className={cn("rounded-xl border px-3 py-2", s.done ? "border-brand/50 bg-brand/5" : "border-line")}>
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
                <span className={cn("size-1.5 rounded-full", s.done ? "bg-brand" : "bg-line-strong")} aria-hidden="true" />
                {s.label}
              </p>
              <p className="mt-0.5 font-mono text-sm tabular-nums text-ink">{clock(s.at)}</p>
              <p className="font-mono text-[11px] tabular-nums text-dim">{s.done ? "Done" : `In ${span((s.at - m.tick) * DT)}`}</p>
            </li>
          ))}
        </ol>
      ) : (
        <div className="grid gap-2 self-start sm:grid-cols-2" role="group" aria-label="Choose an order">
          {options.map((p) => (
            <button
              key={p.choice}
              type="button"
              onClick={() => onDecide(p.choice)}
              className="group flex cursor-pointer flex-col items-start rounded-xl border border-control-line bg-control px-3.5 py-3 text-left transition hover:border-brand2 hover:bg-control-selected"
            >
              <span className="text-sm font-semibold text-ink group-hover:text-brand">{CHOICE_LABEL[p.choice]}</span>
              {OPTION_NOTE[p.choice](p).map((line) => (
                <span key={line} className="mt-0.5 text-xs text-muted">
                  {line}
                </span>
              ))}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
    </svg>
  );
}

export function FanIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="8" r="1.3" />
      <path d="M8 6.7C7 4.5 7.6 2.2 9.6 2.2c1.6 0 1.6 2.6-.4 4.6M9.3 8.4c2.3.6 4.4 2 3.6 3.8-.7 1.4-3 .4-3.9-2.3M6.8 8.8c-1.7 1.7-4 2.4-4.8.8-.7-1.5 1.5-2.7 4.3-2.1" />
    </svg>
  );
}

export function ResetIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M3 8a5 5 0 1 0 1.5-3.6" />
      <path d="M3 2.5v2.5h2.5" />
    </svg>
  );
}
