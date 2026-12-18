"use client";

import type { ReactNode } from "react";
import { fmtCompact, fmtInt } from "@/components/dashboards/kit";
import type { ChartMode } from "@/lib/skins";
import { PARTIES, partyColor, shade } from "@/components/dashboards/ElectionNight.charts";
import { clock, estimate, MAJORITY, reporting, type Election, type Paths, type Pick, type StateRace, type Tally } from "@/components/dashboards/ElectionNight.sim";

// Not the kit's Panel: the header never wraps and children sit directly in the card, with no body wrapper.
export function Card({
  title,
  subtitle,
  aside,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`flex flex-col rounded-2xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{subtitle}</p>}
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

export function Dot({ color, className = "size-2.5" }: { color: string; className?: string }) {
  return <span className={`inline-block shrink-0 rounded-sm ${className}`} style={{ backgroundColor: color }} aria-hidden="true" />;
}

export function Ticker({ election, called, mode }: { election: Election; called: number; mode: ChartMode }) {
  const latest = election.calls.slice(Math.max(0, called - 9), called).reverse();
  return (
    <Card title="Latest calls" subtitle={`${called} of 51 called, newest first`} className="flex-1">
      {latest.length === 0 ? (
        <p className="py-6 text-center text-sm text-dim">First polls close at 7:00 PM.</p>
      ) : (
        <ol className="-my-1" aria-live="polite">
          {latest.map((c) => (
            <li
              key={`${election.seed}-${c.id}`}
              className="flex items-center gap-3 border-b border-line py-1.5 text-sm transition duration-500 last:border-0 starting:-translate-x-1 starting:opacity-0"
            >
              <time className="w-16 shrink-0 font-mono text-xs tabular-nums text-dim">{clock(c.at)}</time>
              <Dot color={shade(c.winner, c.tier, mode)} />
              <span className="min-w-0 flex-1 truncate text-ink">{c.name}</span>
              <span className="shrink-0 text-xs text-muted">{PARTIES[c.winner].short}</span>
              <span className="w-8 shrink-0 text-right font-mono text-xs tabular-nums text-ink">{c.ev}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function statusText(s: StateRace, minute: number, pick: Pick, flipped: boolean): string {
  if (flipped) return "Your pick";
  if (pick !== null) return "Called";
  if (minute < s.close) return `Closes ${clock(s.close).replace(":00", "")}`;
  return `${Math.round(reporting(s, minute) * 100)}% in`;
}

export function Battleground({
  election,
  minute,
  picks,
  overrides,
  mode,
}: {
  election: Election;
  minute: number;
  picks: Record<string, Pick>;
  overrides: Record<string, Pick>;
  mode: ChartMode;
}) {
  const rows = election.states
    .map((s) => ({ s, lead: estimate(s, minute) }))
    .sort((a, b) => Math.abs(a.lead) - Math.abs(b.lead))
    .slice(0, 8);
  return (
    <Card title="Battleground" subtitle="Closest states right now" className="flex-1">
      <ul className="flex flex-col">
        {rows.map(({ s, lead }) => {
          const side = lead >= 0 ? 0 : 1;
          const width = (Math.min(Math.abs(lead), 10) / 10) * 50;
          const pick = picks[s.id];
          return (
            <li
              key={s.id}
              className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-x-3 gap-y-1.5 border-b border-line py-2 last:border-0 sm:grid-cols-[minmax(0,1fr)_minmax(64px,1fr)_5.25rem_5.75rem]"
            >
              <span className="order-1 min-w-0 sm:order-none">
                <span className="block truncate text-sm text-ink">{s.name}</span>
                <span className="block font-mono text-[11px] tabular-nums text-dim">{s.ev} EV</span>
              </span>
              <span className="relative order-3 h-2 rounded-full bg-surface2 sm:order-none" aria-hidden="true">
                <span className="absolute inset-y-[-3px] left-1/2 w-px bg-line-strong" />
                <span
                  className="absolute inset-y-0 rounded-full transition-all duration-300"
                  style={{ backgroundColor: partyColor(side, mode), width: `${width}%`, ...(side === 0 ? { right: "50%" } : { left: "50%" }) }}
                />
              </span>
              <span className="order-2 text-right text-sm tabular-nums text-ink sm:order-none">
                {PARTIES[side].short} +{Math.abs(lead).toFixed(1)}
              </span>
              <span className={`order-4 text-right font-mono text-[11px] tabular-nums sm:order-none ${pick !== null ? "text-ink" : "text-dim"}`}>
                {statusText(s, minute, pick, s.id in overrides)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
        <span>← {PARTIES[0].short} lead</span>
        <span>{PARTIES[1].short} lead →</span>
      </p>
    </Card>
  );
}

function Chips({ states, empty, mode, party }: { states: StateRace[]; empty: string; mode: ChartMode; party: 0 | 1 }) {
  if (states.length === 0) return <span className="text-sm text-dim">{empty}</span>;
  const shown = states.slice(0, 6);
  return (
    <span className="flex flex-wrap gap-1.5">
      {shown.map((s) => (
        <span
          key={s.id}
          title={`${s.name}, ${s.ev} electoral votes`}
          className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-ink"
          style={{ borderColor: partyColor(party, mode) }}
        >
          {s.id}
          <span className="text-dim">{s.ev}</span>
        </span>
      ))}
      {states.length > shown.length && <span className="self-center text-xs text-dim">+{states.length - shown.length} more</span>}
    </span>
  );
}

export function PathsPanel({ paths, tally, mode }: { paths: Paths; tally: Tally; mode: ChartMode }) {
  return (
    <Card
      title="Paths to 270"
      subtitle="Every way the open states can fall"
      className="flex-1"
      aside={
        <span className="shrink-0 rounded-md border border-line px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Exact count</span>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {paths.parties.map((p, i) => {
          const party = i as 0 | 1;
          const clinched = tally.ev[party] >= MAJORITY;
          const share = paths.total ? p.ways / paths.total : 0;
          return (
            <div key={party} className="flex flex-col gap-3 rounded-xl border border-line bg-surface2 p-3">
              <p className="flex items-center gap-2 text-sm font-medium text-ink">
                <Dot color={partyColor(party, mode)} />
                {PARTIES[party].name}
              </p>
              <div>
                <p className="text-3xl font-light tabular-nums tracking-tight text-ink">
                  {clinched ? "Clinched" : p.ways === 0 ? "No path" : fmtCompact(p.ways)}
                  {!clinched && p.ways > 0 && <span className="ml-1.5 text-sm text-dim">{p.ways === 1 ? "way" : "ways"} to win</span>}
                </p>
                <p className="mt-0.5 text-xs text-dim">
                  {clinched ? `${tally.ev[party]} electoral votes` : p.ways === 0 ? "Cannot reach 270" : `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}% of outcomes`}
                </p>
              </div>
              {!clinched && p.ways > 0 && (
                <dl className="flex flex-col gap-2 text-xs">
                  <div className="flex flex-col gap-1">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Needs {p.need} EV, fewest states</dt>
                    <dd>
                      <Chips states={p.fewest} empty="None" mode={mode} party={party} />
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Must win</dt>
                    <dd>
                      <Chips states={p.mustWin} empty="No single must-win state" mode={mode} party={party} />
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-auto pt-3 text-xs text-dim">
        {paths.open.length === 0
          ? "Every state is decided."
          : `${paths.open.length} open ${paths.open.length === 1 ? "state makes" : "states make"} ${fmtInt(paths.total)} combinations. ${fmtInt(paths.ties)} end in a 269–269 tie.`}
      </p>
    </Card>
  );
}
