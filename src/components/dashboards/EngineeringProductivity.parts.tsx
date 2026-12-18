"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CONTROL, LiveChart, StatusIcon, statusText, TONE_TEXT, type Status } from "@/components/dashboards/kit";
import { COMPANY, GROUPS, TEAMS } from "@/components/dashboards/EngineeringProductivity.sim";
import { scopeKey, type Metrics, type Scope } from "@/components/dashboards/EngineeringProductivity.metrics";
import { bandHex, fmtHours, fmtPctOf, fmtRate, HERO_SCHEMA, type BandColor } from "@/components/dashboards/EngineeringProductivity.charts";
import type { HeroRow } from "@/components/dashboards/EngineeringProductivity.metrics";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

export function Key({ color, label, line, dashed }: { color: string; label: string; line?: boolean; dashed?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      {line ? (
        <svg width="16" height="6" viewBox="0 0 16 6" className="shrink-0" aria-hidden="true">
          <line x1="1" y1="3" x2="15" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "3 2.5" : undefined} strokeLinecap="round" />
        </svg>
      ) : (
        <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

export function BandKey({ bands, mode, label, className }: { bands: BandColor[]; mode: ChartMode; label: string; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted", className)} aria-label={label}>
      {bands.map((b) => (
        <Key key={b.label} color={bandHex(b, mode)} label={b.label} />
      ))}
    </ul>
  );
}

/** A colour ramp with words at each end, for heat maps that use two ramps. */
export function Ramp({ bands, mode, from, to }: { bands: BandColor[]; mode: ChartMode; from: string; to: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      <span>{from}</span>
      <span className="flex overflow-hidden rounded-sm" aria-hidden="true">
        {bands.map((b, i) => (
          <span key={i} className="h-2.5 w-4" style={{ backgroundColor: bandHex(b, mode) }} />
        ))}
      </span>
      <span>{to}</span>
    </span>
  );
}

export function Reading({ label, value, unit, status, color }: { label: string; value: string; unit?: string; status?: Status; color?: string }) {
  const alert = status && status !== "normal";
  return (
    <div className="min-w-0">
      <p className={cn(LABEL, "flex items-center gap-1.5")}>
        {color && <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </p>
      <p className={cn("mt-0.5 flex items-center gap-1.5 text-xl font-light tabular-nums leading-tight tracking-tight", alert ? statusText(status) : "text-ink")}>
        {alert && <StatusIcon status={status} />}
        <span>
          {value}
          {unit && <span className="ml-1 text-xs text-dim">{unit}</span>}
        </span>
      </p>
    </div>
  );
}

/* Scope -------------------------------------------------------------------------------------------- */

function parseScope(key: string): Scope {
  if (key.startsWith("g")) return { kind: "group", group: Number(key.slice(1)) };
  if (key.startsWith("t")) return { kind: "team", team: Number(key.slice(1)) };
  if (key.startsWith("r")) {
    const [team, repo] = key.slice(1).split(".").map(Number);
    return { kind: "repo", team, repo };
  }
  return { kind: "org" };
}

function Crumb({ current, onClick, children }: { current: boolean; onClick: () => void; children: ReactNode }) {
  return current ? (
    <span aria-current="page" className="rounded-md px-1.5 py-0.5 font-semibold text-ink">
      {children}
    </span>
  ) : (
    <button type="button" onClick={onClick} className="rounded-md px-1.5 py-0.5 text-muted underline-offset-4 transition hover:bg-surface2 hover:text-ink hover:underline">
      {children}
    </button>
  );
}

/** Breadcrumb and picker for the drill path: organisation, group, team, repository. */
export function ScopeBar({ scope, onScope, aside }: { scope: Scope; onScope: (s: Scope) => void; aside?: ReactNode }) {
  const group = scope.kind === "group" ? scope.group : scope.kind === "team" || scope.kind === "repo" ? TEAMS[scope.team].group : null;
  const team = scope.kind === "team" || scope.kind === "repo" ? scope.team : null;
  const sep = (
    <span aria-hidden="true" className="text-dim">
      /
    </span>
  );
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Drill path" className="min-w-0">
        <ol className="flex flex-wrap items-center gap-1 text-sm">
          <li>
            <Crumb current={scope.kind === "org"} onClick={() => onScope({ kind: "org" })}>
              {COMPANY}
            </Crumb>
          </li>
          {group !== null && (
            <li className="flex items-center gap-1">
              {sep}
              <Crumb current={scope.kind === "group"} onClick={() => onScope({ kind: "group", group })}>
                {GROUPS[group].name}
              </Crumb>
            </li>
          )}
          {team !== null && (
            <li className="flex items-center gap-1">
              {sep}
              <Crumb current={scope.kind === "team"} onClick={() => onScope({ kind: "team", team })}>
                {TEAMS[team].name}
              </Crumb>
            </li>
          )}
          {scope.kind === "repo" && (
            <li className="flex items-center gap-1">
              {sep}
              <Crumb current onClick={() => undefined}>
                <span className="font-mono text-[13px]">{TEAMS[scope.team].repos[scope.repo].name}</span>
              </Crumb>
            </li>
          )}
        </ol>
      </nav>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {aside}
        <label className="inline-flex items-center gap-2 text-xs text-muted">
          <span>Open</span>
          <select value={scopeKey(scope)} onChange={(e) => onScope(parseScope(e.target.value))} className={cn(CONTROL, "max-w-[15rem] pr-2")}>
            <option value="org">Whole organisation</option>
            <optgroup label="Groups">
              {GROUPS.map((g) => (
                <option key={g.index} value={`g${g.index}`}>
                  {g.name}
                </option>
              ))}
            </optgroup>
            {GROUPS.map((g) => (
              <optgroup key={g.index} label={`${g.name} teams`}>
                {g.teams.map((t) => (
                  <option key={t} value={`t${t}`}>
                    {TEAMS[t].name}
                  </option>
                ))}
              </optgroup>
            ))}
            {team !== null && (
              <optgroup label={`${TEAMS[team].name} repositories`}>
                {TEAMS[team].repos.map((r, i) => (
                  <option key={r.name} value={`r${team}.${i}`}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
      </div>
    </div>
  );
}

/* Replay -------------------------------------------------------------------------------------------- */

export function ReplayBar({
  cursor,
  from,
  to,
  playing,
  label,
  onToggle,
  onSeek,
}: {
  cursor: number;
  from: number;
  to: number;
  playing: boolean;
  label: string;
  onToggle: () => void;
  onSeek: (t: number) => void;
}) {
  const ago = Math.max(0, Math.round((to - cursor) / 24));
  const atEnd = to - cursor < 6;
  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center">
      <button type="button" onClick={onToggle} aria-pressed={playing} className={CONTROL}>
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
        {playing ? "Pause replay" : atEnd ? "Replay again" : "Play replay"}
      </button>
      <input
        type="range"
        min={from}
        max={to}
        step={6}
        value={Math.min(to, Math.max(from, cursor))}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Replay position"
        aria-valuetext={`${label}, ${ago} days ago`}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[#6d4bff]"
      />
      <p className="shrink-0 font-mono text-xs tabular-nums text-muted">
        {label}
        <span className="ml-2 text-dim">{atEnd ? "Caught up" : `${ago} days ago`}</span>
      </p>
    </div>
  );
}

/* FusionTime ------------------------------------------------------------------------------------------ */

const TIME: Pack[] = ["timeseries"];

interface Built {
  version: string;
  table: unknown;
  at: number;
}

/** A FusionTime chart. Its DataTable is made off the render path, then the chart is drawn once and fed. */
export function TimeChart({
  version,
  rows,
  build,
  label,
  className,
  onChart,
  onReady,
  events,
}: {
  version: string;
  rows: () => { rows: HeroRow[]; at: number };
  build: (table: unknown) => object;
  label: string;
  className: string;
  onChart: () => void;
  onReady: (chart: FusionChartInstance, at: number) => void;
  events?: FusionRenderProps["events"];
}) {
  const [built, setBuilt] = useState<Built | null>(null);
  const latest = useRef({ rows, build });
  useEffect(() => {
    latest.current = { rows, build };
  });
  useEffect(() => {
    let live = true;
    const { rows: data, at } = latest.current.rows();
    makeDataTable(data, HERO_SCHEMA).then((table) => {
      if (live) setBuilt({ version, table, at });
    });
    return () => {
      live = false;
    };
  }, [version]);
  if (!built) return <div className={cn("animate-pulse rounded-xl bg-surface2", className)} aria-hidden="true" />;
  return (
    <LiveChart
      packs={TIME}
      type="timeseries"
      interactive
      label={label}
      className={className}
      version={built.version}
      build={() => latest.current.build(built.table)}
      onChart={onChart}
      onReady={(chart) => onReady(chart, built.at)}
      events={events}
    />
  );
}

/* Before and after ---------------------------------------------------------------------------------------- */

interface CompareRow {
  label: string;
  before: number | null;
  after: number | null;
  fmt: (v: number | null) => string;
  /** Whether a rise is good news. */
  upGood: boolean;
  /** Changes this small read as flat. */
  flat: number;
  unit: "pct" | "rel";
  /** Neither better nor worse, only different. */
  neutral?: boolean;
}

export function CompareTable({ before, after, beforeLabel, afterLabel }: { before: Metrics; after: Metrics; beforeLabel: string; afterLabel: string }) {
  const rows: CompareRow[] = [
    { label: "Deploys a day", before: before.perDay, after: after.perDay, fmt: (v) => (v === null ? "–" : fmtRate(v)), upGood: true, flat: 0.03, unit: "rel" },
    { label: "Lead time", before: before.lead, after: after.lead, fmt: fmtHours, upGood: false, flat: 0.03, unit: "rel" },
    { label: "Change failure rate", before: before.cfr, after: after.cfr, fmt: (v) => fmtPctOf(v), upGood: false, flat: 0.003, unit: "pct" },
    { label: "Recovery time", before: before.recover, after: after.recover, fmt: fmtHours, upGood: false, flat: 0.05, unit: "rel" },
    { label: "Rework rate", before: before.rework, after: after.rework, fmt: (v) => fmtPctOf(v), upGood: false, flat: 0.003, unit: "pct" },
    { label: "AI-assisted PRs", before: before.aiShare, after: after.aiShare, fmt: (v) => fmtPctOf(v, 0), upGood: true, flat: 0.01, unit: "pct", neutral: true },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] text-sm">
        <caption className="sr-only">
          Delivery before and after the rollout. {beforeLabel}. {afterLabel}
        </caption>
        <thead>
          <tr className={cn(LABEL, "text-left")}>
            <th scope="col" className="py-1.5 pr-3 font-normal">
              Metric
            </th>
            <th scope="col" className="py-1.5 pr-3 text-right font-normal">
              Before
            </th>
            <th scope="col" className="py-1.5 pr-3 text-right font-normal">
              After
            </th>
            <th scope="col" className="py-1.5 text-right font-normal">
              Change
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const both = r.before !== null && r.after !== null;
            const diff = both ? (r.unit === "pct" ? (r.after as number) - (r.before as number) : ((r.after as number) - (r.before as number)) / Math.max(1e-6, r.before as number)) : 0;
            const flat = !both || Math.abs(diff) < r.flat;
            const good = !flat && (diff > 0) === r.upGood;
            const tone = flat || r.neutral ? "text-muted" : good ? TONE_TEXT.ok : TONE_TEXT.bad;
            const text = !both ? "–" : r.unit === "pct" ? `${diff >= 0 ? "+" : "−"}${Math.abs(diff * 100).toFixed(1)} pt` : `${diff >= 0 ? "+" : "−"}${Math.abs(diff * 100).toFixed(0)}%`;
            return (
              <tr key={r.label} className="border-t border-line">
                <th scope="row" className="py-1.5 pr-3 text-left font-normal text-muted">
                  {r.label}
                </th>
                <td className="py-1.5 pr-3 text-right tabular-nums text-ink">{r.fmt(r.before)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-ink">{r.fmt(r.after)}</td>
                <td className={cn("py-1.5 text-right tabular-nums", tone)}>
                  <span aria-hidden="true" className="mr-1">
                    {flat ? "▶" : diff > 0 ? "▲" : "▼"}
                  </span>
                  {text}
                  <span className="sr-only">{flat ? ", about the same" : r.neutral ? "" : good ? ", better" : ", worse"}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A plain-text note under a chart. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-xs leading-5 text-dim">{children}</p>;
}

/**
 * Active AI users against seats assigned, on a scale of all engineers. HTML, because a bullet chart
 * this thin would be mostly trial watermark.
 */
export function SeatsBar({ active, seats, engineers, color, ink, label }: { active: number; seats: number; engineers: number; color: string; ink: string; label: string }) {
  const at = (v: number) => `${engineers > 0 ? Math.max(0, Math.min(100, (v / engineers) * 100)) : 0}%`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(engineers * f));
  return (
    <div role="img" aria-label={label} className="mt-2">
      <div className="relative h-6 overflow-hidden rounded-sm bg-surface2">
        <span className="absolute inset-y-0 bg-line/60" style={{ left: at(engineers * 0.5), right: 0 }} />
        <span className="absolute inset-y-[7px] left-0 rounded-r-sm" style={{ width: at(active), background: color }} />
        <span className="absolute inset-y-[3px] w-[3px] -translate-x-1/2 rounded-full" style={{ left: at(seats), background: ink }} />
      </div>
      <div className="relative mt-1 h-3 font-mono text-[10px] text-dim" aria-hidden="true">
        {ticks.map((t, i) => (
          <span key={i} className={cn("absolute", i === 0 ? "left-0" : i === ticks.length - 1 ? "right-0" : "-translate-x-1/2")} style={i === 0 || i === ticks.length - 1 ? undefined : { left: at(t) }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
