import { useEffect, useState } from "react";
import { FULL_TIME, ratingAt, type Match, type Player, type Side, type TimelineEvent } from "@/components/dashboards/MatchDay.engine";
import { SIDE_COLOR, SIDE_INK } from "@/components/dashboards/MatchDay.pitch";
import type { TeamStats } from "@/components/dashboards/MatchDay.stats";
import type { ChartMode } from "@/lib/skins";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

export function useWidth(): [(node: HTMLDivElement | null) => void, number] {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width / 4) * 4));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, width];
}

/** Badge colours, each at 4.5:1 or more against the ink text on it. */
function ratingColor(r: number): string {
  if (r >= 8) return "#1e88e5";
  if (r >= 7) return "#22a06b";
  if (r >= 6) return "#d9891f";
  return "#e65a6c";
}

export function RatingBadge({ value, large = false }: { value: number | null; large?: boolean }) {
  if (value === null) return null;
  return (
    <span
      className={`inline-grid place-items-center rounded-md font-mono font-semibold tabular-nums text-[#14161d] ${large ? "h-8 min-w-12 px-2 text-base" : "h-4 min-w-7 px-1 text-[10px]"}`}
      style={{ background: ratingColor(value) }}
    >
      {value.toFixed(1)}
    </span>
  );
}

function onPitch(p: Player, minute: number): boolean {
  return p.starter ? p.off > minute || p.off === FULL_TIME : p.on <= minute;
}

export function Lineup({ mode, match, minute, selected, onSelect }: { mode: ChartMode; match: Match; minute: number; selected: string | null; onSelect: (id: string) => void }) {
  const dark = mode === "dark";
  const line = dark ? "border-white/25" : "border-[#3f7a58]/40";
  const sentOff = new Set(match.timeline.filter((e) => e.kind === "red" && e.minute <= minute).map((e) => e.player));
  return (
    <div className={`relative aspect-[105/68] w-full overflow-hidden rounded-xl border border-line ${dark ? "bg-[#122019]" : "bg-[#eef6f0]"}`}>
      <div className={`pointer-events-none absolute inset-2 rounded-sm border ${line}`} />
      <div className={`pointer-events-none absolute inset-y-2 left-1/2 w-px ${dark ? "bg-white/25" : "bg-[#3f7a58]/40"}`} />
      <div className={`pointer-events-none absolute left-1/2 top-1/2 aspect-square h-[27%] -translate-x-1/2 -translate-y-1/2 rounded-full border ${line}`} />
      <div className={`pointer-events-none absolute left-2 top-1/2 h-[59%] w-[15.7%] -translate-y-1/2 border border-l-0 ${line}`} />
      <div className={`pointer-events-none absolute right-2 top-1/2 h-[59%] w-[15.7%] -translate-y-1/2 border border-r-0 ${line}`} />
      {match.teams.map((team, side) => (
        <span key={team.short} className={`absolute top-2 hidden px-3 py-1.5 font-mono sm:block text-[10px] uppercase tracking-[0.12em] ${dark ? "text-[#8fb3a0]" : "text-[#4f7a62]"} ${side === 0 ? "left-2" : "right-2"}`}>
          {team.short}, {team.formation}
        </span>
      ))}
      {match.teams.flatMap((team, side) =>
        team.players
          .filter((p) => onPitch(p, minute) && !sentOff.has(p.id))
          .map((p) => {
            const left = side === 0 ? (p.x / 100) * 50 : 100 - (p.x / 100) * 50;
            const top = side === 0 ? 100 - p.y : p.y;
            const r = ratingAt(match, p.id, minute);
            const active = selected === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelect(p.id)}
                aria-pressed={active}
                className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 outline-none"
                style={{ left: `${Math.min(92, Math.max(6, left))}%`, top: `${Math.min(88, Math.max(12, top))}%` }}
              >
                <span className="relative">
                  <span
                    className={`grid size-6 place-items-center rounded-full text-[11px] font-semibold shadow-sm ring-2 transition sm:size-8 sm:text-xs ${active ? "ring-ink" : "ring-transparent group-hover:ring-white/70 group-focus-visible:ring-ink"} ${p.starter ? "" : "rounded-md"}`}
                    style={{ background: SIDE_COLOR[side], color: SIDE_INK[side] }}
                  >
                    {p.number}
                  </span>
                  <span className="absolute -right-5 -top-2 hidden sm:block">
                    <RatingBadge value={r} />
                  </span>
                </span>
                <span className={`hidden max-w-20 truncate rounded px-1 text-[10px] leading-4 sm:block ${active ? "bg-ink text-bg" : "bg-surface/80 text-ink"}`}>{p.name}</span>
                {/* The accessible name starts with the visible text, as WCAG 2.5.3 asks. Phones show only the number, so the name and rating follow. */}
                <span className="sr-only sm:hidden">
                  {" "}
                  {p.name}
                  {r !== null && `, rating ${r.toFixed(1)}`}
                </span>
                <span className="sr-only">, {team.name}</span>
              </button>
            );
          }),
      )}
    </div>
  );
}

const COMPARE: { label: string; key: keyof TeamStats; format: (v: number) => string; pct?: boolean }[] = [
  { label: "Possession", key: "possession", format: (v) => `${Math.round(v)}%`, pct: true },
  { label: "Field tilt", key: "tilt", format: (v) => `${Math.round(v)}%`, pct: true },
  { label: "Expected goals", key: "xg", format: (v) => v.toFixed(2) },
  { label: "Shots", key: "shots", format: (v) => String(v) },
  { label: "On target", key: "onTarget", format: (v) => String(v) },
  { label: "Passes completed", key: "passes", format: (v) => String(v) },
  { label: "Pass accuracy", key: "accuracy", format: (v) => `${Math.round(v)}%`, pct: true },
  { label: "Progressive passes", key: "progressive", format: (v) => String(v) },
  { label: "Long balls", key: "longBalls", format: (v) => String(v) },
  { label: "Tackles won", key: "tackles", format: (v) => String(v) },
  { label: "Interceptions", key: "interceptions", format: (v) => String(v) },
  { label: "Clearances", key: "clearances", format: (v) => String(v) },
  { label: "Aerials won", key: "aerials", format: (v) => String(v) },
];

export function CompareList({ stats }: { stats: [TeamStats, TeamStats] }) {
  return (
    <ul className="flex flex-col gap-3">
      {COMPARE.map((row) => {
        const a = stats[0][row.key];
        const b = stats[1][row.key];
        const total = row.pct ? 100 : a + b || 1;
        const lead = a === b ? -1 : a > b ? 0 : 1;
        return (
          <li key={row.label} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
              <span className={lead === 0 ? "font-semibold text-ink" : "text-muted"}>{row.format(a)}</span>
              <span className="font-sans text-xs text-muted">{row.label}</span>
              <span className={lead === 1 ? "font-semibold text-ink" : "text-muted"}>{row.format(b)}</span>
            </div>
            <div className="flex h-1.5 gap-1">
              <span className="flex flex-1 justify-end overflow-hidden rounded-full bg-surface2">
                <span className="h-full rounded-full transition-[width] duration-500" style={{ width: `${row.pct ? a : (a / total) * 100}%`, background: SIDE_COLOR[0], opacity: lead === 1 ? 0.55 : 1 }} />
              </span>
              <span className="flex flex-1 overflow-hidden rounded-full bg-surface2">
                <span className="h-full rounded-full transition-[width] duration-500" style={{ width: `${row.pct ? b : (b / total) * 100}%`, background: SIDE_COLOR[1], opacity: lead === 0 ? 0.55 : 1 }} />
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function eventText(e: TimelineEvent, match: Match): { title: string; detail: string } {
  const name = (id?: string) => (id ? match.players[id].name : "");
  const team = match.teams[e.side].name;
  switch (e.kind) {
    case "kickoff":
      return { title: "Kick-off", detail: `${match.teams[0].name} v ${match.teams[1].name}` };
    case "half":
      return { title: "Half-time", detail: `${e.score[0]}–${e.score[1]}` };
    case "full":
      return { title: "Full time", detail: `${e.score[0]}–${e.score[1]}` };
    case "goal":
      return { title: `Goal ${e.score[0]}–${e.score[1]}: ${name(e.player)}`, detail: `${e.other ? `Assist ${name(e.other)}, ` : ""}${e.shot?.body ?? ""}, ${(e.shot?.xg ?? 0).toFixed(2)} xG` };
    case "yellow":
      return { title: `Yellow card: ${name(e.player)}`, detail: team };
    case "red":
      return { title: `Red card: ${name(e.player)}`, detail: team };
    case "sub":
      return { title: `On: ${name(e.player)}`, detail: `Off: ${name(e.other)}` };
    default:
      return { title: `Big chance: ${name(e.player)}`, detail: `${e.shot?.outcome ?? ""}, ${(e.shot?.xg ?? 0).toFixed(2)} xG` };
  }
}

function Marker({ e }: { e: TimelineEvent }) {
  if (e.kind === "yellow") return <span className="h-3.5 w-2.5 rounded-[2px] bg-[#f5c518]" aria-hidden />;
  if (e.kind === "red") return <span className="h-3.5 w-2.5 rounded-[2px] bg-[#e0475b]" aria-hidden />;
  if (e.kind === "goal") return <span className="size-3 rounded-full ring-2 ring-ink/70" style={{ background: SIDE_COLOR[e.side] }} aria-hidden />;
  if (e.kind === "chance") return <span className="size-3 rounded-full border-2" style={{ borderColor: SIDE_COLOR[e.side] }} aria-hidden />;
  if (e.kind === "sub") return <span className="font-mono text-[10px] text-dim" aria-hidden>⇄</span>;
  return <span className="size-2 rounded-full bg-dim" aria-hidden />;
}

export function Timeline({ match, minute, onSelect }: { match: Match; minute: number; onSelect: (id: string) => void }) {
  const events = match.timeline.filter((e) => e.minute <= minute).reverse();
  return (
    <ol className="-mx-2 h-[360px] overflow-y-auto" aria-live="polite" aria-relevant="additions">
      {events.map((e) => {
        const { title, detail } = eventText(e, match);
        const body = (
          <>
            <span className="w-8 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-dim">{e.minute}&apos;</span>
            <span className="grid h-5 w-3.5 shrink-0 place-items-center">
              <Marker e={e} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-sm ${e.kind === "goal" ? "font-semibold text-ink" : "text-ink"}`}>{title}</span>
              <span className="block truncate text-xs text-muted">{detail}</span>
            </span>
            {e.player && <span className="mt-1 size-2 shrink-0 rounded-full" style={{ background: SIDE_COLOR[e.side] }} aria-hidden />}
          </>
        );
        return (
          <li key={e.id} className="border-b border-line last:border-b-0">
            {e.player ? (
              <button type="button" onClick={() => onSelect(e.player ?? "")} className="flex w-full items-start gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-surface2">
                {body}
              </button>
            ) : (
              <div className="flex items-start gap-3 px-2 py-2.5">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function TopRated({ match, minute, selected, onSelect }: { match: Match; minute: number; selected: string | null; onSelect: (id: string) => void }) {
  const top = Object.values(match.players)
    .map((p) => ({ p, r: ratingAt(match, p.id, minute) }))
    .filter((x): x is { p: Player; r: number } => x.r !== null && (x.p.starter || x.p.on <= minute))
    .sort((a, b) => b.r - a.r)
    .slice(0, 6);
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {top.map(({ p, r }) => (
        <li key={p.id}>
          <button
            type="button"
            onClick={() => onSelect(p.id)}
            aria-pressed={selected === p.id}
            className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition hover:border-line-strong ${selected === p.id ? "border-brand bg-brand/10" : "border-line"}`}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold" style={{ background: SIDE_COLOR[p.side], color: SIDE_INK[p.side] }}>
              {p.number}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-ink">{p.name}</span>
              <span className="block truncate text-[11px] text-muted">{p.pos}</span>
            </span>
            <RatingBadge value={r} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function scorers(match: Match, side: Side, minute: number): string[] {
  const goals = match.shots.filter((s) => s.side === side && s.outcome === "Goal" && s.minute <= minute);
  const byPlayer = new Map<string, string[]>();
  goals.forEach((g) => byPlayer.set(g.player, [...(byPlayer.get(g.player) ?? []), `${g.minute}'${g.body === "Penalty" ? " pen" : ""}`]));
  return [...byPlayer.entries()].map(([id, mins]) => `${match.players[id].name} ${mins.join(", ")}`);
}
