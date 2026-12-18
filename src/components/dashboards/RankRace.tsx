"use client";

import { useLive } from "@/components/dashboards/kit";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { EVENTS, FIRST_YEAR, LAST_YEAR, LEAD_CHANGES, snapshot, SPAN, type Snapshot } from "@/components/dashboards/RankRace.data";
import { growth, historySource, percent, raceSource, treeSource, units, type Metric } from "@/components/dashboards/RankRace.charts";

const FRAME_MS = 80;
const YEAR_MS = 1500;
const TREE_EVERY = 3;
const SPEEDS = [0.5, 1, 2];
const LABEL = "font-mono text-[11px] uppercase tracking-[0.14em] text-dim";

type Kind = "race" | "tree" | "history";
type Build = (snap: Snapshot, mode: ChartMode, metric: Metric, compact: boolean) => object;
type Ready = (kind: Kind, chart: FusionChartInstance | null, mode: ChartMode) => void;
type Target = { chart: FusionChartInstance; mode: ChartMode };
type Live = FusionChartInstance & { ref?: Element };

const isCompact = () => window.innerWidth < 640;

const release = (chart: FusionChartInstance) => {
  if (!(chart as Live).disposed) chart.dispose?.();
};

const BUILD: Record<Kind, Build> = {
  race: raceSource,
  tree: (snap, mode, _metric, compact) => treeSource(snap, mode, compact),
  history: (snap, mode) => historySource(snap, mode),
};

const PACKS: Record<Kind, Pack[]> = { race: ["charts"], tree: ["treemap"], history: ["charts"] };
const TYPES: Record<Kind, string> = { race: "bar2d", tree: "treemap", history: "msline" };

const MOMENTS = [
  ...LEAD_CHANGES.map((c) => ({ year: c.year, text: c.year === FIRST_YEAR ? `${c.name} leads` : `${c.name} takes the lead`, color: c.color as string | null })),
  ...EVENTS.map((e) => ({ year: e.year, text: e.label, color: null as string | null })),
].sort((a, b) => a.year - b.year);

// Not the kit's LiveChart: it reports each chart by kind and theme, and disposes its own instance on unmount.
const LiveChart = memo(
  function LiveChart({ kind, mode, t, metric, onReady }: { kind: Kind; mode: ChartMode; t: number; metric: Metric; onReady: Ready }) {
    const [dataSource] = useState(() => BUILD[kind](snapshot(t), mode, metric, isCompact()));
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
  const [speed, setSpeed] = useState(1);
  const [metric, setMetric] = useState<Metric>("units");
  const [cost, setCost] = useState<{ ms: number; fps: number } | null>(null);
  const tRef = useRef(0);
  const metricRef = useRef<Metric>("units");
  const targets = useRef<Record<Kind, Target | null>>({ race: null, tree: null, history: null });
  const counters = useRef({ frame: 0, historyYear: -1 });
  const samples = useRef<{ ms: number; at: number }[]>([]);

  const paint = useCallback((kind: Kind, snap: Snapshot) => {
    const target = targets.current[kind];
    if (!target) return;
    const start = performance.now();
    target.chart.setChartData(BUILD[kind](snap, target.mode, metricRef.current, isCompact()), "json");
    if (kind !== "race") return;
    const end = performance.now();
    const list = samples.current;
    list.push({ ms: end - start, at: end });
    if (list.length > 24) list.shift();
    if (list.length >= 6 && list.length % 6 === 0) {
      const span = (list[list.length - 1].at - list[0].at) / 1000;
      setCost({ ms: list.reduce((a, s) => a + s.ms, 0) / list.length, fps: span > 0 ? (list.length - 1) / span : 0 });
    }
  }, []);

  const draw = useCallback(
    (value: number, force: boolean) => {
      const snap = snapshot(value);
      const c = counters.current;
      c.frame += 1;
      paint("race", snap);
      if (force || c.frame % TREE_EVERY === 0) paint("tree", snap);
      if (force || snap.year !== c.historyYear) {
        c.historyYear = snap.year;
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
      if (kind === "race") {
        samples.current = [];
        setReady(Boolean(chart));
      }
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
        const next = Math.min(SPAN, tRef.current + (Math.min(acc, 250) / YEAR_MS) * speed);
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
  }, [playing, ready, live, speed, draw]);

  const toggle = () => {
    if (!playing && tRef.current >= SPAN) seek(0);
    setPlaying((p) => !p);
  };

  const pickMetric = (m: Metric) => {
    metricRef.current = m;
    setMetric(m);
    paint("race", snapshot(tRef.current));
  };

  const snap = snapshot(t);
  const leader = snap.brands[0];
  const top3 = snap.brands.slice(0, 3).reduce((a, b) => a + b.share, 0);
  const ended = !playing && t >= SPAN;
  const moment = MOMENTS.filter((m) => m.year <= snap.year).at(-1)?.year ?? FIRST_YEAR;

  return (
    <div className="grid gap-4">
      <section aria-label="Market summary" className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface md:grid-cols-4">
        <Kpi label="Year" value={String(snap.year)} note="Simulated market" />
        <Kpi
          label="Market"
          value={`${units(snap.total)} units`}
          note={snap.growth === null ? "First year" : `${growth(snap.growth)} year on year`}
          tone={snap.growth === null ? undefined : snap.growth >= 0 ? "up" : "down"}
        />
        <Kpi label="Leader" value={leader.name} swatch={leader.color} note={`${percent(leader.share)} share`} />
        <Kpi label="Top three" value={percent(top3)} note="Combined share" />
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-label="Bar chart race" className="overflow-hidden rounded-2xl border border-line bg-surface">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5">
            <p className={LABEL}>{metric === "units" ? "Units shipped" : "Market share"}</p>
            <Segmented
              label="Measure"
              options={[
                ["units", "Units"],
                ["share", "Share"],
              ]}
              value={metric}
              onChange={(v) => pickMetric(v as Metric)}
            />
          </header>
          <div role="img" aria-label={`Bar chart race of fictional phone makers in ${snap.year}. ${leader.name} leads.`} className="h-[400px] px-2 pt-2 sm:h-[460px] sm:px-3">
            <LiveChart key={`race-${mode}`} kind="race" mode={mode} t={t} metric={metric} onReady={onReady} />
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 sm:flex-nowrap sm:px-5">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause" : ended ? "Replay" : "Play"}
              className="inline-flex h-9 w-24 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-3 text-sm font-medium text-white transition hover:opacity-90"
            >
              <Glyph kind={playing ? "pause" : ended ? "replay" : "play"} />
              {playing ? "Pause" : ended ? "Replay" : "Play"}
            </button>
            <div className="order-last flex w-full min-w-0 items-center gap-3 sm:order-none sm:flex-1">
              <span className="font-mono text-xs text-dim tabular-nums">{FIRST_YEAR}</span>
              <input
                type="range"
                min={0}
                max={SPAN}
                step={0.01}
                value={t}
                aria-label="Year"
                aria-valuetext={String(snap.year)}
                onChange={(e) => {
                  setPlaying(false);
                  seek(Number(e.target.value));
                }}
                className="min-w-0 flex-1 accent-[#6d4bff]"
              />
              <span className="font-mono text-xs text-dim tabular-nums">{LAST_YEAR}</span>
            </div>
            <div className="ml-auto sm:ml-0">
              <Segmented label="Speed" options={SPEEDS.map((s) => [String(s), `${s}×`])} value={String(speed)} onChange={(v) => setSpeed(Number(v))} />
            </div>
          </div>
        </section>

        <section aria-label="Market share treemap" className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <p className={LABEL}>Share of {snap.year}</p>
            <p className="font-mono text-[11px] text-dim">Share, Units, YoY</p>
          </header>
          <div className="relative h-[360px] lg:h-auto lg:min-h-[360px] lg:flex-1">
            <div role="img" aria-label={`Treemap of ${snap.year} market share`} className="absolute inset-2">
              <LiveChart key={`tree-${mode}`} kind="tree" mode={mode} t={t} metric={metric} onReady={onReady} />
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-label="Share history" className="overflow-hidden rounded-2xl border border-line bg-surface">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <p className={LABEL}>Share history</p>
            <p className="font-mono text-[11px] text-dim tabular-nums">
              {FIRST_YEAR}–{snap.year}
            </p>
          </header>
          <div role="img" aria-label={`Market share by brand from ${FIRST_YEAR} to ${snap.year}`} className="h-[300px] px-2 pb-2 pt-1 sm:h-[350px] sm:px-3">
            <LiveChart key={`history-${mode}`} kind="history" mode={mode} t={t} metric={metric} onReady={onReady} />
          </div>
        </section>

        <section aria-label="Key moments" className="flex flex-col rounded-2xl border border-line bg-surface p-4">
          <p className={LABEL}>Key moments</p>
          <MomentList current={moment} reached={snap.year} onSeek={seek} />
          <dl className="mt-auto space-y-1.5 border-t border-line pt-3">
            <Readout label="Frame rate" value={cost ? `${Math.round(cost.fps)} fps` : "–"} />
            <Readout label="setChartData()" value={cost ? `${cost.ms.toFixed(1)} ms` : "–"} />
          </dl>
        </section>
      </div>
    </div>
  );
}

const MomentList = memo(function MomentList({ current, reached, onSeek }: { current: number; reached: number; onSeek: (t: number) => void }) {
  return (
    <ol className="mb-4 mt-3 space-y-0.5">
      {MOMENTS.map((m) => {
        const active = m.year === current;
        const hidden = m.year > reached && m.color !== null;
        const text = hidden ? "Lead changes hands" : m.text;
        return (
          <li key={`${m.year}-${m.text}`}>
            <button
              type="button"
              onClick={() => onSeek(m.year - FIRST_YEAR)}
              aria-label={`Jump to ${m.year}: ${text}`}
              className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition ${active ? "bg-surface2 text-ink" : m.year > reached ? "text-dim hover:bg-surface2 hover:text-ink" : "text-muted hover:bg-surface2 hover:text-ink"}`}
            >
              <span className="font-mono text-xs text-dim tabular-nums">{m.year}</span>
              {m.color && !hidden ? (
                <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: m.color }} aria-hidden="true" />
              ) : (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-line-strong" aria-hidden="true" />
              )}
              <span className={active ? "font-medium" : ""}>{text}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
});

// Not the kit's Kpi: it has a colour swatch, a monospaced note and its own up and down colours.
function Kpi({ label, value, note, swatch, tone }: { label: string; value: string; note: string; swatch?: string; tone?: "up" | "down" }) {
  return (
    <div className="border-line p-4 sm:px-5 [&:nth-child(-n+2)]:border-b [&:nth-child(2n)]:border-l md:border-l md:[&:first-child]:border-l-0 md:[&:nth-child(-n+2)]:border-b-0">
      <p className={LABEL}>{label}</p>
      <p className="mt-1 flex items-center gap-2 text-2xl font-light tracking-tight text-ink tabular-nums sm:text-3xl">
        {swatch && <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: swatch }} aria-hidden="true" />}
        {value}
      </p>
      <p className={`mt-0.5 font-mono text-xs tabular-nums ${tone === "up" ? "text-accent" : tone === "down" ? "text-[#e5484d]" : "text-dim"}`}>{note}</p>
    </div>
  );
}

// Not the kit's Segmented: a pressed-button group in the monospaced type this race uses for numbers.
function Segmented({ label, options, value, onChange }: { label: string; options: string[][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex shrink-0 rounded-lg border border-line p-0.5" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${value === key ? "bg-surface2 text-ink" : "text-muted hover:text-ink"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between font-mono text-[11px]">
      <dt className="text-dim">{label}</dt>
      <dd className="text-muted tabular-nums">{value}</dd>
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
