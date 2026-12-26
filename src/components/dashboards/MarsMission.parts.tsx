import { memo, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { TONE_DOT, TONE_SOFT, type Tone } from "@/components/dashboards/kit";
import {
  ARRIVAL_DAY,
  CHOICE_LABEL,
  clock,
  DT,
  hhmm,
  MILESTONES,
  span,
  type Choice,
  type CrewDef,
  type LogEntry,
  type Message,
  type Mission,
  type Projection,
  type Vitals,
} from "@/components/dashboards/MarsMission.sim";

export const LABEL = "text-note text-muted";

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
function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 text-note font-medium", TONE_SOFT[tone], TEXT[tone])}>{children}</span>;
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
      <dd className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight", tone ? TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-note text-muted">{unit}</span>}
      </dd>
      {note && <dd className={cn("text-note", tone ? TEXT[tone] : "text-muted")}>{note}</dd>}
    </div>
  );
}

export function Key({ color, label, dashed, line }: { color: string; label: string; dashed?: boolean; line?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {line || dashed ? (
        <span className={cn("w-4 border-t-2", dashed && "border-dashed")} style={{ borderColor: color }} aria-hidden="true" />
      ) : (
        <span className="size-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function KeyList({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-note text-muted", className)} aria-label={label}>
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

/** One crew member: status, heart rate and one line that says what is wrong, or what they are doing. */
export function CrewCard({ def, v, status, spark }: { def: CrewDef; v: Vitals; status: { tone: Tone; reason: string }; spark: ReactNode }) {
  const wrong = status.tone !== "ok" && status.reason;
  return (
    <li className={cn("flex min-w-0 flex-col rounded-xl border bg-surface p-3 transition-colors", BORDER[status.tone])}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[0.9375rem] font-semibold text-ink" title={`${def.name}, ${def.role}`}>
          {def.name}
        </p>
        <Chip tone={status.tone}>{STATUS_WORD[status.tone]}</Chip>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <p className="w-[84px] shrink-0 text-[28px] font-light leading-none tabular-nums tracking-tight text-ink">
          {Math.round(v.hr)}
          <span className="ml-1 text-note text-muted">bpm</span>
        </p>
        {/* In pixels: under 40 px FusionCharts prints its trial mark with a broken position. */}
        <div className="h-[42px] min-w-0 flex-1">{spark}</div>
      </div>
      <p className={cn("mt-2 truncate text-note", wrong ? TEXT[status.tone] : "text-muted")}>{wrong ? status.reason : activityText(v)}</p>
    </li>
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
        <span className="size-5 rounded-full bg-[#3b6fd8]" />
        <span className="text-xs text-muted">Earth</span>
      </div>
      <div className="absolute inset-y-0 right-0 flex w-14 flex-col items-center justify-center gap-1">
        <svg viewBox="0 0 20 20" className="size-5 text-ink">
          <path d="M3 10h9l5-3v6l-5-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="5" y="4" width="3" height="12" rx="0.5" fill="currentColor" opacity="0.5" />
        </svg>
        <span className="text-xs text-muted">Ship</span>
      </div>
      <p className="absolute inset-x-14 top-2 text-center text-note text-muted">{distance}</p>
      <div className="absolute inset-x-[28px] top-[50px] border-t border-dashed border-line-strong" />
      <div className="absolute inset-x-[28px] top-[90px] border-t border-dashed border-line-strong" />
      <span className="absolute left-14 top-[26px] text-xs text-muted">To ship →</span>
      <span className="absolute right-14 top-[102px] text-xs text-muted">← To Earth</span>
      {messages.map(({ n, msg }) => (
        <span
          key={msg.id}
          className="absolute inset-x-[28px] h-0"
          style={{ transform: shift(msg), top: msg.dir === "up" ? 50 : 90 }}
        >
          <span
            className={cn(
              "absolute left-0 top-0 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-semibold tabular-nums",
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
    <label className="mt-3 flex min-w-0 items-center">
      <input
        type="range"
        min={0}
        max={last - first}
        value={sol}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Replay sol"
        aria-valuetext={label}
        title={`Jump to any sol from ${first} to ${last}`}
        className="h-8 min-w-0 flex-1 cursor-pointer accent-[var(--brand)] pointer-coarse:h-10"
      />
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
          <th scope="col" className="w-[64px] pb-1 text-right font-normal sm:w-[110px]">
            <span className="sm:hidden">Reply</span>
            <span className="hidden sm:inline">Earliest reply</span>
          </th>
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
              <span className={cn("grid size-5 place-items-center rounded-full text-xs font-semibold tabular-nums", DIR_COLOR[msg.dir])}>{n}</span>
            </td>
            <td className="min-w-0 py-1.5 pr-2">
              <p className="truncate text-ink">{msg.title}</p>
              <p className="truncate text-note text-muted">
                {msg.dir === "up" ? "To the ship" : "To Earth"}, sent {clock(msg.sent)}
              </p>
            </td>
            <td className="py-1.5 text-right tabular-nums">
              <span className="block text-ink">{clock(msg.arrive)}</span>
              <span className="block text-note text-muted">in {span((msg.arrive - tick) * DT)}</span>
            </td>
            <td className="py-1.5 text-right tabular-nums text-ink">{clock(msg.reply)}</td>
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
      <div className="flex items-baseline justify-between gap-3 text-note text-muted">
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
      <ul className="mt-3 space-y-1" aria-label="Next milestones">
        {next.map((ms) => (
          <li key={ms.day} className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-ink">{ms.name}</span>
            <span className="shrink-0 text-note tabular-nums text-muted">in {(ms.day - day).toFixed(1)} days</span>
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
          <span className="w-12 shrink-0 text-note tabular-nums text-muted">{clock(e.tick)}</span>
          <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", e.tone === "info" ? "bg-line-strong" : TONE_DOT[e.tone])} aria-hidden="true" />
          <span className="min-w-0 flex-1 text-muted">
            <span className="text-ink">{e.text}</span>
            {e.tone === "bad" && <span className="sr-only"> (alert)</span>}
          </span>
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
    <section aria-label="Director's decision" className="grid gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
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
              <p className="flex items-center gap-1.5 text-note font-medium text-ink">
                <span className={cn("size-1.5 rounded-full", s.done ? "bg-brand" : "bg-line-strong")} aria-hidden="true" />
                {s.label}
              </p>
              <p className="mt-0.5 text-sm tabular-nums text-ink">{clock(s.at)}</p>
              <p className="text-note tabular-nums text-muted">{s.done ? "Done" : `In ${span((s.at - m.tick) * DT)}`}</p>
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
                <span key={line} className="mt-0.5 text-note text-muted">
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
