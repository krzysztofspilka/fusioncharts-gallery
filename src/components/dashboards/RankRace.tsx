import { CONTROL, Panel, TONE_TEXT, useLive } from "@/components/dashboards/kit";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CAMPAIGN_COUNT, COVERAGE, EVENTS, labelAt, LEAD_CHANGES, monthLabel, snapshot, SPAN, type Snapshot } from "@/components/dashboards/RankRace.data";
import { historySource, money, percent, raceSource, treeSource } from "@/components/dashboards/RankRace.charts";
import { SOURCES } from "@/components/dashboards/RankRace.real";

const FRAME_MS = 80;
const MONTH_MS = 900;
const TREE_EVERY = 6;

type Kind = "race" | "tree" | "history";
type Build = (snap: Snapshot, mode: ChartMode, compact: boolean) => object;
type Ready = (kind: Kind, chart: FusionChartInstance | null, mode: ChartMode) => void;
type Target = { chart: FusionChartInstance; mode: ChartMode };
type Live = FusionChartInstance & { ref?: Element };

const isCompact = () => window.innerWidth < 640;

const release = (chart: FusionChartInstance) => {
  if (!(chart as Live).disposed) chart.dispose?.();
};

const BUILD: Record<Kind, Build> = {
  race: raceSource,
  tree: treeSource,
  history: (snap, mode) => historySource(snap, mode),
};

const PACKS: Record<Kind, Pack[]> = { race: ["charts"], tree: ["treemap"], history: ["charts"] };
const TYPES: Record<Kind, string> = { race: "bar2d", tree: "treemap", history: "msline" };

const MOMENTS = [
  ...LEAD_CHANGES.map((c, i) => ({ t: c.t, text: i === 0 ? `${c.name} leads` : `${c.name} takes the lead`, color: c.color as string | null })),
  ...EVENTS.map((e) => ({ t: e.t, text: e.label, color: null as string | null })),
].sort((a, b) => a.t - b.t);

// Not the kit's LiveChart: it reports each chart by kind and theme, and disposes its own instance on unmount.
const LiveChart = memo(
  function LiveChart({ kind, mode, t, onReady }: { kind: Kind; mode: ChartMode; t: number; onReady: Ready }) {
    const [dataSource] = useState(() => BUILD[kind](snapshot(t), mode, isCompact()));
    const instance = useRef<FusionChartInstance | null>(null);
    useLayoutEffect(
      () => () => {
        onReady(kind, null, mode);
        const chart = instance.current;
        if (chart) window.setTimeout(() => release(chart), 0);
      },
      [kind, onReady, mode],
    );
    return (
      <FusionRender
        onRender={(chart) => {
          instance.current = chart;
        }}
        packs={PACKS[kind]}
        type={TYPES[kind]}
        width="100%"
        height="100%"
        dataFormat="json"
        dataSource={dataSource}
        events={{ renderComplete: (event) => onReady(kind, event.sender, mode) }}
      />
    );
  },
  (a, b) => a.kind === b.kind && a.mode === b.mode && a.onReady === b.onReady,
);

export default function RankRace() {
  const live = useLive();
  const { mode } = useTheme();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const tRef = useRef(0);
  const targets = useRef<Record<Kind, Target | null>>({ race: null, tree: null, history: null });
  const counters = useRef({ frame: 0, historyMonth: -1 });

  const paint = useCallback((kind: Kind, snap: Snapshot) => {
    const target = targets.current[kind];
    if (!target) return;
    target.chart.setChartData(BUILD[kind](snap, target.mode, isCompact()), "json");
  }, []);

  const draw = useCallback(
    (value: number, force: boolean) => {
      const snap = snapshot(value);
      const c = counters.current;
      c.frame += 1;
      paint("race", snap);
      if (force || c.frame % TREE_EVERY === 0) paint("tree", snap);
      const month = Math.floor(value + 1e-6);
      if (force || month !== c.historyMonth) {
        c.historyMonth = month;
        paint("history", snap);
      }
    },
    [paint],
  );

  const onReady = useCallback<Ready>(
    (kind, chart, chartMode) => {
      const previous = targets.current[kind]?.chart;
      if (chart && previous === chart) return;
      if (chart && !(chart as Live).ref?.isConnected) {
        release(chart);
        return;
      }
      targets.current[kind] = chart ? { chart, mode: chartMode } : null;
      if (kind === "race") setReady(Boolean(chart));
      if (chart) paint(kind, snapshot(tRef.current));
    },
    [paint],
  );

  const seek = useCallback(
    (value: number) => {
      const next = Math.min(SPAN, Math.max(0, value));
      tRef.current = next;
      setT(next);
      draw(next, true);
    },
    [draw],
  );

  useEffect(() => {
    if (!playing || !ready || !live) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      acc += now - last;
      last = now;
      if (acc >= FRAME_MS) {
        const next = Math.min(SPAN, tRef.current + Math.min(acc, 250) / MONTH_MS);
        acc = 0;
        tRef.current = next;
        draw(next, next >= SPAN);
        setT(next);
        if (next >= SPAN) {
          setPlaying(false);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, ready, live, draw]);

  const toggle = () => {
    if (!playing && tRef.current >= SPAN) seek(0);
    setPlaying((p) => !p);
  };

  const snap = snapshot(t);
  const leader = snap.entries[0];
  const top2 = snap.entries.slice(0, 2).reduce((a, b) => a + b.share, 0);
  const ended = !playing && t >= SPAN;
  const moment = MOMENTS.filter((m) => m.t <= t + 1e-6).at(-1)?.t ?? 0;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <section aria-label="Race summary" className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-3">
        <Kpi label="Leader" value={leader.name} swatch={leader.color} note={`${percent(leader.share)} of receipts`} wide />
        <Kpi
          label="All campaigns"
          value={money(snap.total)}
          note={snap.month === null ? "First month" : `${snap.month < 0 ? "−" : "+"}${money(Math.abs(snap.month))} this month`}
          tone={snap.month === null ? undefined : snap.month < 0 ? "down" : "up"}
        />
        <Kpi label="Top two" value={percent(top2)} note="Combined share" />
      </section>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Bar chart race" subtitle="Net receipts">
          <div role="img" aria-label={`Bar chart race of 2024 presidential campaign receipts, ${snap.label}. ${leader.name} leads.`} className="h-[400px] sm:h-[440px]">
            <LiveChart key={`race-${mode}`} kind="race" mode={mode} t={t} onReady={onReady} />
          </div>
          <div className="mt-4 flex items-center gap-4 border-t border-line pt-4">
            <button type="button" onClick={toggle} aria-pressed={!playing && !ended} className={cn(CONTROL, "shrink-0")}>
              <Glyph kind={playing ? "pause" : ended ? "replay" : "play"} />
              {playing ? "Pause" : ended ? "Replay" : "Play"}
            </button>
            <input
              type="range"
              min={0}
              max={SPAN}
              step={0.01}
              value={t}
              aria-label="Month"
              aria-valuetext={snap.label}
              title="Drag to any month"
              onChange={(e) => {
                setPlaying(false);
                seek(Number(e.target.value));
              }}
              className="h-8 min-w-0 flex-1 cursor-pointer accent-brand pointer-coarse:h-10"
            />
          </div>
        </Panel>

        <Panel title="Share of receipts">
          <div className="relative h-[360px] xl:h-auto xl:min-h-[360px] xl:flex-1">
            <div role="img" aria-label={`Treemap of each campaign's share of receipts, ${snap.label}`} className="absolute inset-0">
              <LiveChart key={`tree-${mode}`} kind="tree" mode={mode} t={t} onReady={onReady} />
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Share history">
          <div role="img" aria-label={`Each campaign's share of receipts from ${monthLabel(0)} to ${snap.label}`} className="h-[280px] sm:h-[360px]">
            <LiveChart key={`history-${mode}`} kind="history" mode={mode} t={t} onReady={onReady} />
          </div>
        </Panel>

        <Panel title="Key moments">
          <MomentList current={moment} reached={t} onSeek={seek} />
        </Panel>
      </div>

      <p className="text-[13px] text-muted">
        Real data:{" "}
        <a href={SOURCES[0].url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          {SOURCES[0].name}
        </a>{" "}
        of the {CAMPAIGN_COUNT} campaigns over $3 million, {COVERAGE}% of all receipts. Months between filings are interpolated. Final totals
        checked against{" "}
        <a href={SOURCES[1].url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          {SOURCES[1].name}
        </a>
        .
      </p>
    </div>
  );
}

const MomentList = memo(function MomentList({ current, reached, onSeek }: { current: number; reached: number; onSeek: (t: number) => void }) {
  return (
    <ol className="-mx-2 space-y-0.5">
      {MOMENTS.map((m) => {
        const active = m.t === current;
        const ahead = m.t > reached + 1e-6;
        const hidden = ahead && m.color !== null;
        const text = hidden ? "Lead changes hands" : m.text;
        return (
          <li key={`${m.t}-${m.text}`}>
            <button
              type="button"
              onClick={() => onSeek(m.t)}
              title={`Jump to ${labelAt(m.t)}`}
              className={`flex min-h-8 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition ${active ? "bg-surface2 text-ink" : ahead ? "text-dim hover:bg-surface2 hover:text-ink" : "text-muted hover:bg-surface2 hover:text-ink"}`}
            >
              <span className="w-20 shrink-0 text-[13px] text-dim tabular-nums">{labelAt(m.t)}</span>
              {m.color && !hidden ? (
                <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: m.color }} aria-hidden="true" />
              ) : (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-line-strong" aria-hidden="true" />
              )}
              <span className={active ? "font-medium" : ""}>{text}</span>
              <span className="sr-only">, jump to this date</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
});

// Not the kit's Kpi: it has a colour swatch. Hairlines on its top and left edges divide the strip; the strip clips the outer ones.
function Kpi({ label, value, note, swatch, tone, wide }: { label: string; value: string; note: string; swatch?: string; tone?: "up" | "down"; wide?: boolean }) {
  return (
    <div className={cn("px-4 py-3.5 shadow-[-1px_0_0_0_var(--border),0_-1px_0_0_var(--border)] sm:px-5 sm:py-4", wide && "col-span-2 sm:col-span-1")}>
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 flex items-center gap-2 text-[28px] font-light leading-tight tracking-tight text-ink tabular-nums sm:text-3xl">
        {swatch && <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: swatch }} aria-hidden="true" />}
        {value}
      </p>
      <p className={cn("mt-0.5 text-[13px] tabular-nums", tone === "up" ? TONE_TEXT.ok : tone === "down" ? TONE_TEXT.bad : "text-muted")}>{note}</p>
    </div>
  );
}

// The kit exports no bare play and pause glyphs, and this set adds replay.
function Glyph({ kind }: { kind: "play" | "pause" | "replay" }) {
  if (kind === "pause") {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
        <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
        <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "replay") {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
        <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" fill="currentColor" />
    </svg>
  );
}
