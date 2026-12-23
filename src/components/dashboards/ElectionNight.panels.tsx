import { fmtCompact, fmtInt, Panel } from "@/components/dashboards/kit";
import type { ChartMode } from "@/lib/skins";
import { PARTIES, partyColor } from "@/components/dashboards/ElectionNight.charts";
import { clock, CLOSEST, CONTESTS, MAJORITY, type Contest, type Paths, type Tally } from "@/components/dashboards/ElectionNight.model";

export function Dot({ color, className = "size-2.5" }: { color: string; className?: string }) {
  return <span className={`inline-block shrink-0 rounded-sm ${className}`} style={{ backgroundColor: color }} aria-hidden="true" />;
}

const ORDER = Object.fromEntries(CONTESTS.map((c, i) => [c.id, i]));

export function Closest({ shown }: { shown: number }) {
  return (
    <Panel title="Closest results" className="flex-1">
      <ul className="flex flex-col">
        {CLOSEST.map((c) => {
          const revealed = ORDER[c.id] < shown;
          return (
            <li key={c.id} className="flex items-baseline justify-between gap-3 border-b border-line py-1.5 last:border-0">
              <span className="min-w-0 truncate text-sm text-ink">
                {c.name} <span className="text-[13px] tabular-nums text-muted">{c.ev} EV</span>
              </span>
              <span className={`shrink-0 text-sm tabular-nums ${revealed ? "text-ink" : "text-muted"}`}>
                {revealed ? `${PARTIES[c.winner].short} +${c.margin.toFixed(1)}` : `Closes ${clock(c.close).replace(":00", "")}`}
              </span>
            </li>
          );
        })}
      </ul>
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
          className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[13px] tabular-nums text-ink"
          style={{ borderColor: partyColor(party, mode) }}
        >
          {c.short}
          <span className="text-dim">{c.ev}</span>
        </span>
      ))}
      {contests.length > shown.length && <span className="self-center text-[13px] text-muted">+{contests.length - shown.length} more</span>}
    </span>
  );
}

export function PathsPanel({ paths, tally, mode }: { paths: Paths; tally: Tally; mode: ChartMode }) {
  return (
    <Panel title="Paths to 270" className="flex-1">
      <div className="grid gap-5 sm:grid-cols-2">
        {paths.parties.map((p, i) => {
          const party = i as 0 | 1;
          const clinched = tally.ev[party] >= MAJORITY;
          const share = paths.total ? p.ways / paths.total : 0;
          return (
            <div key={party} className="flex flex-col gap-3">
              <p className="flex items-center gap-2 text-sm font-medium text-ink">
                <Dot color={partyColor(party, mode)} />
                {PARTIES[party].name}
              </p>
              <div>
                <p className="text-3xl font-light tabular-nums tracking-tight text-ink">
                  {clinched ? "Clinched" : p.ways === 0 ? "No path" : fmtCompact(p.ways)}
                  {!clinched && p.ways > 0 && <span className="ml-1.5 text-sm text-dim">{p.ways === 1 ? "way" : "ways"} to win</span>}
                </p>
                <p className="mt-0.5 text-[13px] text-muted">
                  {clinched ? `${tally.ev[party]} electoral votes` : p.ways === 0 ? "Cannot reach 270" : `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}% of outcomes`}
                </p>
              </div>
              {!clinched && p.ways > 0 && (
                <dl className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <dt className="text-[13px] text-muted">Needs {p.need} EV, fewest states</dt>
                    <dd>
                      <Chips contests={p.fewest} empty="None" mode={mode} party={party} />
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-[13px] text-muted">Must win</dt>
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
      <p className="mt-auto pt-3 text-[13px] text-muted">
        {paths.open.length === 0
          ? "Every state is decided."
          : `${paths.open.length} open ${paths.open.length === 1 ? "contest makes" : "contests make"} ${fmtInt(paths.total)} combinations. ${fmtInt(paths.ties)} end in a 269–269 tie.`}
      </p>
    </Panel>
  );
}
