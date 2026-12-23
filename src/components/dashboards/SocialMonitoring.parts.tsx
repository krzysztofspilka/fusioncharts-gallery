import { useEffect, useRef, type ReactNode } from "react";
import { CONTROL, fmtInt, StatusBadge, StatusIcon, statusText, toneHex, TONE_SOFT, TONE_TEXT, type Status, type Tone } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { COUNTRIES, PLATFORMS, SENTIMENTS, TOPICS } from "@/components/dashboards/SocialMonitoring.data";
import { clockLabel, type Filter, type PostRow } from "@/components/dashboards/SocialMonitoring.sim";

export function Key({ color, label, line, dashed, square }: { color: string; label: string; line?: boolean; dashed?: boolean; square?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {line ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : (
        <span className={cn("size-2.5 shrink-0", square ? "rounded-[2px] opacity-40" : "rounded-sm")} style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function Keys({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <ul aria-label={label} className={cn("flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted", className)}>
      {children}
    </ul>
  );
}

function Chip({ tone, children }: { tone: Tone | null; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[13px] font-medium", tone ? cn(TONE_SOFT[tone], TONE_TEXT[tone]) : "bg-surface2 text-muted")}>
      {children}
    </span>
  );
}

export function Unfiltered() {
  return <span className="rounded-md border border-line px-1.5 py-0.5 text-[13px] text-muted">All mentions</span>;
}

/* Board filter. */

export function filterLabel(f: Filter): string {
  if (!f) return "All mentions";
  switch (f.kind) {
    case "topic":
      return `Topic: ${TOPICS[f.index].label}`;
    case "platform":
      return `Platform: ${PLATFORMS[f.index]}`;
    case "country":
      return `Country: ${COUNTRIES[f.index].name}`;
    case "sentiment":
      return `Sentiment: ${SENTIMENTS[f.index]}`;
  }
}

const filterValue = (f: Filter) => (f ? `${f.kind}:${f.index}` : "");

/** The board filter, in the status bar. Clicking a chart sets it too; "All mentions" clears it. */
export function FilterSelect({ filter, topics, onChange }: { filter: Filter; topics: number[]; onChange: (f: Filter) => void }) {
  return (
    <select
      aria-label="Filter the board"
      value={filterValue(filter)}
      onChange={(e) => {
        const [kind, index] = e.target.value.split(":");
        onChange(kind ? { kind: kind as NonNullable<Filter>["kind"], index: Number(index) } : null);
      }}
      className={cn(CONTROL, "max-w-[160px]", filter && "border-brand2 bg-control-selected")}
    >
      <option value="">All mentions</option>
      <optgroup label="Topics">
        {topics.map((i) => (
          <option key={i} value={`topic:${i}`}>
            {TOPICS[i].label}
          </option>
        ))}
      </optgroup>
      <optgroup label="Platforms">
        {PLATFORMS.map((p, i) => (
          <option key={p} value={`platform:${i}`}>
            {p}
          </option>
        ))}
      </optgroup>
      <optgroup label="Countries">
        {COUNTRIES.map((c, i) => (
          <option key={c.id} value={`country:${i}`}>
            {c.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Sentiment">
        {SENTIMENTS.map((s, i) => (
          <option key={s} value={`sentiment:${i}`}>
            {s}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

/* Crisis response. */

export interface SpikeSummary {
  cause: string;
  tone: Tone;
  open: boolean;
  phase: string;
  start: number;
  peak: number;
  ratio: number;
  negative: number;
  settles: number | null;
  end: number | null;
}

export function ResponseBody({
  crisis,
  spike,
  statement,
  responders,
  extra,
  canPost,
  onPost,
  onStaff,
  onPosts,
  onTop,
}: {
  crisis: { open: boolean; minutes: number; paused: boolean; held: number } | null;
  spike: SpikeSummary | null;
  statement: { at: number; saved: number | null; bulk: number } | null;
  responders: number;
  extra: boolean;
  canPost: boolean;
  onPost: () => void;
  onStaff: () => void;
  onPosts: () => void;
  onTop: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      {crisis ? (
        <div className="rounded-xl border border-[#e5384c]/40 bg-[#e5384c]/8 p-3 dark:border-[#ff5d6c]/40" role="status">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status="critical" label="Crisis mode" />
            <span className="text-sm tabular-nums text-ink">Case open {crisis.minutes} min</span>
          </div>
          <p className="mt-2 flex items-center gap-2 text-sm text-ink">
            <StatusIcon status={crisis.paused ? "watch" : "normal"} />
            {crisis.paused ? "Scheduled posts paused" : "Scheduled posts running"}
            {crisis.held > 0 && <span className="text-[13px] text-muted">{crisis.held} held</span>}
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm text-muted">
          <StatusIcon status="normal" />
          No crisis case open
        </div>
      )}

      {spike ? (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={spike.open ? (spike.tone === "ok" ? "info" : spike.tone) : null}>{spike.phase}</Chip>
            <span className="text-[13px] tabular-nums text-muted">Since {clockLabel(spike.start)}</span>
          </div>
          <p className="mt-1.5 text-base font-semibold tracking-tight text-ink">{spike.cause}</p>
          <dl className="mt-2 grid grid-cols-3 gap-3">
            <Stat label="Expected" value={`${spike.ratio.toFixed(1)}×`} tone={spike.ratio >= 3 ? "bad" : spike.ratio >= 1.5 ? "warn" : null} />
            <Stat label="Negative" value={`${Math.round(spike.negative * 100)}%`} tone={spike.negative >= 0.4 ? "bad" : spike.negative >= 0.25 ? "warn" : null} />
            {spike.open ? (
              <Stat label="Settles in" value={spike.settles === null ? "-" : String(spike.settles)} unit={spike.settles === null ? undefined : "min"} />
            ) : (
              <Stat label="Settled" value={spike.end === null ? "-" : clockLabel(spike.end)} />
            )}
          </dl>
        </div>
      ) : (
        <p className="text-sm text-muted">No spikes in the last two hours</p>
      )}

      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1">
        <button
          type="button"
          onClick={onPost}
          disabled={!canPost}
          title={canPost ? "Shortens the spike and answers part of the queue" : "Ready for the next negative spike"}
          className={cn(CONTROL, "justify-center", canPost && "border-brand bg-brand text-white")}
        >
          Post official statement
        </button>
        <button type="button" onClick={onStaff} title="Responders clear the care queue faster" className={cn(CONTROL, "justify-center")}>
          {extra ? "Release 4 responders" : "Add 4 responders"}
        </button>
        <button type="button" onClick={onPosts} disabled={!crisis} title="Holds or releases today's scheduled brand posts" className={cn(CONTROL, "justify-center")}>
          {crisis?.paused ? "Resume scheduled posts" : "Pause scheduled posts"}
        </button>
        <button type="button" onClick={onTop} disabled={!spike} title="The 20 most-shared posts behind the latest spike" className={cn(CONTROL, "justify-center")}>
          Show top 20 posts
        </button>
      </div>
      <ul className="space-y-0.5 text-[13px] text-muted" aria-label="Response status">
        <li>{responders} responders on shift</li>
        {statement && (
          <li className={statement.saved ? TONE_TEXT.ok : undefined}>
            Statement posted {clockLabel(statement.at)}
            {statement.saved ? `, settles about ${statement.saved} min sooner` : ""}
          </li>
        )}
      </ul>
    </div>
  );
}

function Stat({ label, value, unit, tone }: { label: string; value: string; unit?: string; tone?: Tone | null }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[13px] text-muted">{label}</dt>
      <dd className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-sm text-muted">{unit}</span>}
      </dd>
    </div>
  );
}

/* Most-shared posts behind a spike. */

const SENTIMENT_TONE: Record<0 | 1 | 2, Tone | null> = { 0: "ok", 1: null, 2: "bad" };

export function PostsDialog({ open, title, posts, onClose }: { open: boolean; title: string; posts: PostRow[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="sm-posts-title"
      className="m-auto max-h-[85vh] w-[min(720px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink backdrop:bg-black/50"
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h3 id="sm-posts-title" className="text-base font-semibold">
            {title}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted">The 20 most-shared posts, fictional accounts</p>
        </div>
        <button type="button" onClick={onClose} className={CONTROL}>
          Close
        </button>
      </div>
      <ol className="max-h-[65vh] overflow-y-auto px-5 py-2" tabIndex={0} aria-label="Posts, most shared first">
        {posts.map((p, i) => (
          <li key={i} className="flex gap-3 border-b border-line py-2.5 last:border-0">
            <span className="w-6 shrink-0 pt-0.5 text-right text-[13px] tabular-nums text-muted">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                <span className="font-medium text-ink">{p.handle}</span>
                <span className="text-muted">{PLATFORMS[p.platform]}</span>
              </p>
              <p className="mt-0.5 text-sm leading-snug text-ink">{p.text}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <Chip tone={SENTIMENT_TONE[p.s]}>{SENTIMENTS[p.s]}</Chip>
                <span className="tabular-nums">{fmtInt(p.shares)} shares</span>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </dialog>
  );
}

/* Care SLA row heading. */

export function CareHead({ channel, value, target, waiting, status }: { channel: string; value: number; target: number; waiting: number; status: Status }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="text-sm font-medium text-ink">{channel}</span>
      <span className="flex items-center gap-2 text-[13px]">
        <span className={cn("tabular-nums", status === "normal" ? "text-muted" : statusText(status))}>
          {value} min against {target}
        </span>
        <span className="text-muted">{waiting} waiting</span>
        {status !== "normal" && <StatusBadge status={status} />}
      </span>
    </div>
  );
}

/* Replay scrubber. */

export function ReplayBar({ index, max, label, playing, onScrub, onToggle }: { index: number; max: number; label: string; playing: boolean; onScrub: (i: number) => void; onToggle: () => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-surface2 px-3 py-2">
      <button type="button" onClick={onToggle} className={CONTROL} aria-pressed={playing}>
        {playing ? "Pause replay" : "Play replay"}
      </button>
      <input
        type="range"
        min={0}
        max={max}
        value={index}
        onChange={(e) => onScrub(Number(e.target.value))}
        aria-label="Replay position"
        title="Drag through the last two hours"
        className="h-8 min-w-[160px] flex-1 cursor-pointer accent-brand pointer-coarse:h-10"
      />
      <span className="text-sm tabular-nums text-ink">{label}</span>
    </div>
  );
}

/**
 * First response time as a bullet bar from 0 to three times the target: green to the target, amber to double, red beyond.
 * HTML, because six charts this small would be mostly trial watermark.
 */
export function CareBullet({ value, target, ink, mode, label }: { value: number; target: number; ink: string; mode: "dark" | "light"; label: string }) {
  const upper = target * 3;
  const at = (v: number) => Math.max(0, Math.min(100, (v / upper) * 100));
  return (
    <div role="img" aria-label={label} className="mt-1.5">
      <div className="relative h-5 overflow-hidden rounded-sm">
        <span className="absolute inset-y-0 left-0" style={{ width: `${at(target)}%`, background: `${toneHex("ok", mode)}59` }} />
        <span className="absolute inset-y-0" style={{ left: `${at(target)}%`, width: `${at(target * 2) - at(target)}%`, background: `${toneHex("warn", mode)}66` }} />
        <span className="absolute inset-y-0 right-0" style={{ left: `${at(target * 2)}%`, background: `${toneHex("bad", mode)}66` }} />
        <span className="absolute inset-y-[6px] left-0 rounded-r-sm" style={{ width: `${at(value)}%`, background: ink }} />
        <span className="absolute inset-y-[2px] w-[3px] -translate-x-1/2 rounded-full" style={{ left: `${at(target)}%`, background: ink }} />
      </div>
    </div>
  );
}
