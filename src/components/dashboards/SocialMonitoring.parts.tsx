"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL, fmtCompact, fmtInt, StatusBadge, StatusIcon, statusText, toneHex, TONE_SOFT, TONE_TEXT, useChartsReady, type Status, type Tone } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { BRANDS, COUNTRIES, PLATFORMS, SENTIMENTS, TOPICS } from "@/components/dashboards/SocialMonitoring.data";
import { clockLabel, type Filter, type PostRow } from "@/components/dashboards/SocialMonitoring.sim";
import type { BrandRow } from "@/components/dashboards/SocialMonitoring.view";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

/** The one filled button on the board. Written out in full because `cn` does not merge competing classes. */
const PRIMARY = "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-brand bg-brand px-3 text-xs font-medium text-white transition hover:bg-brand2";

const MAP_PACKS: Pack[] = ["maps"];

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
    <ul aria-label={label} className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted", className)}>
      {children}
    </ul>
  );
}

export function Reading({ label, value, unit, tone }: { label: string; value: string; unit?: string; tone?: Tone | null }) {
  return (
    <div className="min-w-0 text-right">
      <p className={LABEL}>{label}</p>
      <p className={cn("mt-0.5 text-xl font-light tabular-nums leading-tight tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </p>
    </div>
  );
}

function Chip({ tone, children }: { tone: Tone | null; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium", tone ? cn(TONE_SOFT[tone], TONE_TEXT[tone]) : "bg-surface2 text-muted")}>
      {children}
    </span>
  );
}

export function Unfiltered() {
  return <span className="rounded-md border border-line px-1.5 py-0.5 text-[11px] text-dim">All mentions</span>;
}

/* Map chart: stays mounted, takes a pixel height and is restyled in place. */

interface MapChartProps {
  label: string;
  height: number;
  build: () => object;
  onReady: (chart: FusionChartInstance) => void;
  events?: FusionRenderProps["events"];
}

export const MapChart = memo(
  function MapChart({ label, height, ...rest }: MapChartProps) {
    const ready = useChartsReady(MAP_PACKS, "worldwithcountries");
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
    return <MountedMap label={label} height={height} {...rest} />;
  },
  (a, b) => a.height === b.height && a.label === b.label,
);

function MountedMap({ label, height, build, onReady, events }: MapChartProps) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div role="group" aria-label={label} style={{ height }}>
      <FusionRender
        packs={MAP_PACKS}
        map="worldwithcountries"
        type="maps/worldwithcountries"
        width="100%"
        height={height}
        dataFormat="json"
        dataSource={dataSource}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            latest.current(chart);
          });
        }}
      />
    </div>
  );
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

export function FilterBar({ filter, topics, onChange }: { filter: Filter; topics: number[]; onChange: (f: Filter) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5">
      <div className="flex items-center gap-2 text-xs text-muted">
        <label htmlFor="sm-filter" className={LABEL}>
          Filter the board
        </label>
        <select
          id="sm-filter"
          value={filterValue(filter)}
          onChange={(e) => {
            const [kind, index] = e.target.value.split(":");
            onChange(kind ? { kind: kind as NonNullable<Filter>["kind"], index: Number(index) } : null);
          }}
          className="h-8 max-w-[220px] rounded-lg border border-line bg-surface2 px-2 text-xs text-ink"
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
      </div>
      {filter ? (
        <span className="inline-flex items-center gap-2 rounded-lg bg-brand/10 px-2.5 py-1 text-xs font-medium text-ink">
          {filterLabel(filter)}
          <button type="button" onClick={() => onChange(null)} className="rounded px-1 text-muted hover:text-ink" aria-label="Clear the filter">
            Clear
          </button>
        </span>
      ) : (
        <span className="text-xs text-muted">Clickable charts filter the board too</span>
      )}
    </div>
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
        <div className="rounded-xl border border-[#e5384c]/40 bg-[#e5384c]/8 p-3 [[data-theme=dark]_&]:border-[#ff5d6c]/40" role="status">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status="critical" label="Crisis mode" />
            <span className="font-mono text-sm tabular-nums text-ink">Case open {crisis.minutes} min</span>
          </div>
          <p className="mt-2 flex items-center gap-2 text-sm text-ink">
            <StatusIcon status={crisis.paused ? "watch" : "normal"} />
            {crisis.paused ? "Scheduled posts paused" : "Scheduled posts running"}
            {crisis.held > 0 && <span className="text-xs text-muted">{crisis.held} held</span>}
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
            <span className="font-mono text-xs tabular-nums text-dim">Spike detected {clockLabel(spike.start)}</span>
          </div>
          <p className="mt-1.5 text-base font-semibold tracking-tight text-ink">{spike.cause}</p>
          <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            <Stat label="Peak" value={fmtCompact(spike.peak)} unit="/min" />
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

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        <button type="button" onClick={onPost} disabled={!canPost} className={canPost ? PRIMARY : cn(CONTROL, "justify-center cursor-not-allowed")}>
          <MegaphoneIcon />
          Post official statement
        </button>
        <button type="button" onClick={onStaff} className={cn(CONTROL, "justify-center")}>
          <PeopleIcon />
          {extra ? "Release 4 responders" : "Add 4 responders"}
        </button>
        <button type="button" onClick={onPosts} disabled={!crisis} className={cn(CONTROL, "justify-center", !crisis && "cursor-not-allowed")}>
          <ClockIcon />
          {crisis?.paused ? "Resume scheduled posts" : "Pause scheduled posts"}
        </button>
        <button type="button" onClick={onTop} disabled={!spike} className={cn(CONTROL, "justify-center", !spike && "cursor-not-allowed")}>
          <ListIcon />
          Top 20 posts
        </button>
      </div>
      <ul className="space-y-0.5 text-xs text-muted" aria-label="Response status">
        <li>{responders} responders on shift</li>
        {statement ? (
          <>
            <li>Statement posted {clockLabel(statement.at)}</li>
            {statement.saved ? <li className={TONE_TEXT.ok}>Settles about {statement.saved} min sooner</li> : null}
            {statement.bulk ? <li>Answered {statement.bulk} waiting messages in one go</li> : null}
          </>
        ) : (
          <li>{canPost ? "A statement shortens the spike and cuts the questions it brings" : "The statement is ready for the next negative spike"}</li>
        )}
      </ul>
    </div>
  );
}

function Stat({ label, value, unit, tone, note }: { label: string; value: string; unit?: string; tone?: Tone | null; note?: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-surface2 px-3 py-2">
      <dt className={cn(LABEL, "truncate")}>{label}</dt>
      <dd className={cn("mt-0.5 text-lg font-light tabular-nums leading-tight tracking-tight", tone ? TONE_TEXT[tone] : "text-ink")}>
        {value}
        {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
      </dd>
      {note && <dd className="text-[11px] text-muted">{note}</dd>}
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
          <p className="mt-0.5 text-xs text-muted">The 20 most-shared posts, fictional accounts</p>
        </div>
        <button type="button" onClick={onClose} className={CONTROL}>
          Close
        </button>
      </div>
      <ol className="max-h-[65vh] overflow-y-auto px-5 py-2" tabIndex={0} aria-label="Posts, most shared first">
        {posts.map((p, i) => (
          <li key={i} className="flex gap-3 border-b border-line py-2.5 last:border-0">
            <span className="w-6 shrink-0 pt-0.5 text-right font-mono text-xs tabular-nums text-dim">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2 text-xs">
                <span className="font-medium text-ink">{p.handle}</span>
                <span className="text-dim">{PLATFORMS[p.platform]}</span>
              </p>
              <p className="mt-0.5 text-sm leading-snug text-ink">{p.text}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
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

/* Brand comparison. */

export function BrandSelect({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label htmlFor={id} className="flex min-w-0 flex-1 flex-col gap-1">
      <span className={LABEL}>{label}</span>
      <select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-8 rounded-lg border border-line bg-surface2 px-2 text-xs text-ink">
        {BRANDS.map((b, i) => (
          <option key={b.name} value={i}>
            {b.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CompareTable({ a, b, colors }: { a: BrandRow; b: BrandRow; colors: [string, string] }) {
  const rows: [string, (r: BrandRow) => string][] = [
    ["Mentions a minute", (r) => fmtInt(r.mentions)],
    ["Net sentiment", (r) => `${r.net > 0 ? "+" : ""}${r.net}`],
    ["Share of voice", (r) => `${r.sov.toFixed(1)}%`],
    ["Top emotion", (r) => r.emotion],
  ];
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Two brands side by side</caption>
      <thead>
        <tr className="text-left">
          <th scope="col" className="py-1 font-normal text-dim">
            <span className="sr-only">Measure</span>
          </th>
          {[a, b].map((r, i) => (
            <th key={i} scope="col" className="py-1 text-right text-xs font-medium text-ink">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-sm" style={{ backgroundColor: colors[i] }} aria-hidden="true" />
                {r.name}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, get]) => (
          <tr key={label} className="border-t border-line">
            <th scope="row" className="py-1.5 text-left text-xs font-normal text-muted">
              {label}
            </th>
            <td className="py-1.5 text-right font-mono text-xs tabular-nums text-ink">{get(a)}</td>
            <td className="py-1.5 text-right font-mono text-xs tabular-nums text-ink">{get(b)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* Care SLA row heading. */

export function CareHead({ channel, value, target, waiting, status }: { channel: string; value: number; target: number; waiting: number; status: Status }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="text-sm font-medium text-ink">{channel}</span>
      <span className="flex items-center gap-2 text-xs">
        <span className={cn("font-mono tabular-nums", status === "normal" ? "text-muted" : statusText(status))}>
          {value} min against {target}
        </span>
        <span className="text-dim">{waiting} waiting</span>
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
      <label className="flex min-w-[200px] flex-1 items-center gap-3 text-xs text-muted">
        <span className="sr-only">Replay position</span>
        <input type="range" min={0} max={max} value={index} onChange={(e) => onScrub(Number(e.target.value))} className="w-full accent-brand" />
      </label>
      <span className="font-mono text-xs tabular-nums text-ink">{label}</span>
    </div>
  );
}

/* Icons. */

function MegaphoneIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 6.5v3h2l5 3v-9l-5 3h-2Z" />
      <path d="M12 6a2.5 2.5 0 0 1 0 4" />
      <path d="M5 9.5 6 13" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="6" cy="5.5" r="2.2" />
      <path d="M2 13c.4-2.2 2-3.4 4-3.4s3.6 1.2 4 3.4" />
      <path d="M10.5 3.6a2.2 2.2 0 0 1 0 4.1M12 9.8c1.1.4 1.8 1.4 2 3.2" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="8" r="5.8" />
      <path d="M8 4.8V8l2 1.6" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M6 4.5h7M6 8h7M6 11.5h7" />
      <circle cx="3.2" cy="4.5" r=".6" fill="currentColor" />
      <circle cx="3.2" cy="8" r=".6" fill="currentColor" />
      <circle cx="3.2" cy="11.5" r=".6" fill="currentColor" />
    </svg>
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
      <div className="mt-0.5 flex justify-between font-mono text-[10px] text-dim" aria-hidden="true">
        <span>0 min</span>
        <span>{upper} min</span>
      </div>
    </div>
  );
}
