import { fmtCompact, fmtInt, Panel } from "@/components/dashboards/kit";
import type { ChartMode } from "@/lib/skins";
import { PARTIES, partyColor, shade } from "@/components/dashboards/ElectionNight.charts";
import { clock, CLOSEST, CONTESTS, MAJORITY, type Contest, type Paths, type Pick, type Tally } from "@/components/dashboards/ElectionNight.model";

export function Dot({ color, className = "size-2.5" }: { color: string; className?: string }) {
  return <span className={`inline-block shrink-0 rounded-sm ${className}`} style={{ backgroundColor: color }} aria-hidden="true" />;
}

export function Ticker({ shown, mode }: { shown: number; mode: ChartMode }) {
  const latest = CONTESTS.slice(Math.max(0, shown - 9), shown).reverse();
  return (
    <Panel title="Latest results" subtitle="As polls close, newest first" className="flex-1">
      {latest.length === 0 ? (
        <p className="py-6 text-center text-sm text-dim">First polls close at 7:00 PM.</p>
      ) : (
        <ol className="-my-1" aria-live="polite">
          {latest.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-3 border-b border-line py-1.5 text-sm transition duration-500 last:border-0 starting:-translate-x-1 starting:opacity-0"
            >
              <time className="w-16 shrink-0 font-mono text-xs tabular-nums text-dim">{clock(c.close)}</time>
              <Dot color={shade(c.winner, c.tier, mode)} />
              <span className="min-w-0 flex-1 truncate text-ink">{c.name}</span>
              <span className="shrink-0 text-xs text-muted">{PARTIES[c.winner].short}</span>
              <span className="w-8 shrink-0 text-right font-mono text-xs tabular-nums text-ink">{c.ev}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

const ORDER = Object.fromEntries(CONTESTS.map((c, i) => [c.id, i]));

function statusText(c: Contest, revealed: boolean, flipped: boolean): string {
  if (flipped) return "Your pick";
  if (revealed) return "Certified";
  return `Closes ${clock(c.close).replace(":00", "")}`;
}

export function Closest({ shown, overrides, mode }: { shown: number; overrides: Record<string, Pick>; mode: ChartMode }) {
  return (
    <Panel title="Closest results" subtitle="Eight narrowest, two-candidate vote" className="flex-1">
      <ul className="flex flex-col">
        {CLOSEST.map((c) => {
          const revealed = ORDER[c.id] < shown;
          // Every margin here is under 5 points, so the bar's half spans 5.
          const width = revealed ? (Math.min(c.margin, 5) / 5) * 50 : 0;
          const flipped = c.id in overrides;
          return (
            <li
              key={c.id}
              className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-x-3 gap-y-1.5 border-b border-line py-2 last:border-0 sm:grid-cols-[minmax(0,1fr)_minmax(64px,1fr)_5.25rem_5.75rem]"
            >
              <span className="order-1 min-w-0 sm:order-none">
                <span className="block truncate text-sm text-ink">{c.name}</span>
                <span className="block font-mono text-[11px] tabular-nums text-dim">{c.ev} EV</span>
              </span>
              <span className="relative order-3 h-2 rounded-full bg-surface2 sm:order-none" aria-hidden="true">
                <span className="absolute inset-y-[-3px] left-1/2 w-px bg-line-strong" />
                <span
                  className="absolute inset-y-0 rounded-full transition-all duration-300"
                  style={{ backgroundColor: partyColor(c.winner, mode), width: `${width}%`, ...(c.winner === 0 ? { right: "50%" } : { left: "50%" }) }}
                />
              </span>
              <span className={`order-2 text-right text-sm tabular-nums sm:order-none ${revealed ? "text-ink" : "text-dim"}`}>
                {revealed ? `${PARTIES[c.winner].short} +${c.margin.toFixed(1)}` : "Polls open"}
              </span>
              <span className={`order-4 text-right font-mono text-[11px] tabular-nums sm:order-none ${revealed ? "text-ink" : "text-dim"}`}>
                {statusText(c, revealed, flipped)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
        <span>← {PARTIES[0].short} margin</span>
        <span>{PARTIES[1].short} margin →</span>
      </p>
    </Panel>
  );
}

function Chips({ contests, empty, mode, party }: { contests: Contest[]; empty: string; mode: ChartMode; party: 0 | 1 }) {
  if (contests.length === 0) return <span className="text-sm text-dim">{empty}</span>;
  const shown = contests.slice(0, 6);
  return (
    <span className="flex flex-wrap gap-1.5">
      {shown.map((c) => (
        <span
          key={c.id}
          title={`${c.name}, ${c.ev} electoral ${c.ev === 1 ? "vote" : "votes"}`}
          className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-ink"
          style={{ borderColor: partyColor(party, mode) }}
        >
          {c.short}
          <span className="text-dim">{c.ev}</span>
        </span>
      ))}
      {contests.length > shown.length && <span className="self-center text-xs text-dim">+{contests.length - shown.length} more</span>}
    </span>
  );
}

export function PathsPanel({ paths, tally, mode }: { paths: Paths; tally: Tally; mode: ChartMode }) {
  return (
    <Panel title="Paths to 270" subtitle="Every way the open states can fall" className="flex-1">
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
                      <Chips contests={p.fewest} empty="None" mode={mode} party={party} />
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Must win</dt>
                    <dd>
                      <Chips contests={p.mustWin} empty="No single must-win state" mode={mode} party={party} />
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
          : `${paths.open.length} open ${paths.open.length === 1 ? "contest makes" : "contests make"} ${fmtInt(paths.total)} combinations. ${fmtInt(paths.ties)} end in a 269–269 tie.`}
      </p>
    </Panel>
  );
}
