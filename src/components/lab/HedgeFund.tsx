"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme";
import type { FusionChartInstance } from "@/lib/fusion";
import { REGIONS, STRATEGIES, type StrategyId } from "@/components/lab/HedgeFund.book";
import {
  bubbleSource,
  C,
  ddSource,
  exposureSource,
  feedValue,
  gaugeSource,
  heatmapSource,
  heroSource,
  intradayFeed,
  intradayRange,
  intradaySource,
  mapSource,
  mapTop,
  navSource,
  sparkSource,
  strategyColor,
  stressSource,
  utilSource,
  waterfallSource,
} from "@/components/lab/HedgeFund.charts";
import {
  clock,
  createFund,
  dayLabel,
  limits,
  longDate,
  periodReturns,
  rangeView,
  RANGES,
  SCENARIOS,
  scenarioOf,
  shock,
  snapshot,
  sparks,
  stats,
  step,
  TICK_MS,
  worstOf,
  type Fund,
  type Limit,
  type RangeId,
  type ScenarioId,
} from "@/components/lab/HedgeFund.sim";
import { Blotter } from "@/components/lab/HedgeFund.blotter";
import {
  Chart,
  Frozen,
  Key,
  MAP_PACKS,
  money,
  MONO_LABEL,
  Panel,
  PauseIcon,
  PlayIcon,
  Seg,
  sign,
  Swatch,
  TickerTape,
  TONE_BG,
  TONE_TEXT,
  toneClass,
  toneOf,
  useNarrow,
  type TapeItem,
  type Tone,
} from "@/components/lab/HedgeFund.ui";

type Charts = Record<string, FusionChartInstance | undefined>;
type ExposureView = "sector" | "strategy";

const SCENARIO_OPTIONS: { id: ScenarioId; label: string }[] = [{ id: "live", label: "Live" }, ...SCENARIOS.map((s) => ({ id: s.id, label: s.label }))];
const RANGE_OPTIONS = RANGES.map((r) => ({ id: r, label: r }));
const CORR_LABELS = [...STRATEGIES.map((s) => s.short), "Equities"];
const CORR_SHORT = ["L/S", "Evt", "Mac", "RV", "Crd", "Qnt", "Eq"];
const SECTOR_LABELS = ["Tech", "Health", "Financials", "Industrials", "Consumer", "Energy", "Comms", "Materials"];
const navOf = (f: Fund) => f.navOpen + f.book.reduce((t, p) => t + p.pnl, 0);
const roll = (base: number, day: number) => (1 + base) * (1 + day) - 1;
const pct = (v: number, digits = 2) => sign(v * 100, digits);
const tone = (v: number, digits = 2) => toneOf(v, 0.5 * 10 ** -(digits + 2));
const usd = (v: number, digits = 1) => `$${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}m`;
const limitTone = (l: Limit): Tone => (l.status === "breach" ? "down" : l.status === "warn" ? "warn" : null);
const fmtLimit = (l: Limit, v = l.value) => `${v.toFixed(l.digits)}${l.unit}`;

function shockLine(id: ScenarioId): string {
  const s = scenarioOf(id);
  if (!s) return "Current book";
  const bp = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v * 10000))}bp`;
  const p = (v: number) => `${v >= 0 ? "+" : "−"}${Number((Math.abs(v) * 100).toFixed(1))}%`;
  return `EQ ${p(s.shock.eq)}, RT ${bp(s.shock.rates)}, CR ${bp(s.shock.credit)}, USD ${p(s.shock.usd)}`;
}

export default function HedgeFund() {
  const { mode } = useTheme();
  const narrow = useNarrow();
  const [init] = useState(() => createFund(new Date()));
  const rand = useRef(init.rand);
  const latest = useRef(init.fund);
  const fed = useRef(init.fund.tick);
  const charts = useRef<Charts>({});
  const blotterRef = useRef<HTMLDivElement>(null);
  const [fund, setFund] = useState(init.fund);
  const [slow, setSlow] = useState(init.fund);
  const [running, setRunning] = useState(true);
  const [range, setRange] = useState<RangeId>("YTD");
  const [scenario, setScenario] = useState<ScenarioId>("live");
  const [selected, setSelected] = useState<StrategyId | null>(null);
  const [expView, setExpView] = useState<ExposureView>("sector");

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const prev = latest.current;
      const next = step(prev, rand.current);
      latest.current = next;
      setFund(next);
      if (next.tick % 40 === 0 || next.session !== prev.session) setSlow(next);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

  const keep = useCallback((name: string, chart: FusionChartInstance | null) => {
    charts.current[name] = chart ?? undefined;
  }, []);

  const chosen = useRef<StrategyId | null>(null);
  useEffect(() => {
    chosen.current = selected;
  }, [selected]);

  const pick = useCallback((id: StrategyId) => {
    if (chosen.current === id) {
      chosen.current = null;
      setSelected(null);
      return;
    }
    chosen.current = id;
    setSelected(id);
    blotterRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const waterEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const i = (args as { dataIndex?: number } | undefined)?.dataIndex;
        if (typeof i === "number" && i < STRATEGIES.length) pick(STRATEGIES[i].id);
      },
    }),
    [pick],
  );

  const bubbleEvents = useMemo(
    () => ({
      dataplotClick: (_e: unknown, args?: unknown) => {
        const i = (args as { datasetIndex?: number } | undefined)?.datasetIndex;
        if (typeof i === "number" && i < STRATEGIES.length) pick(STRATEGIES[i].id);
      },
    }),
    [pick],
  );

  const sc = scenarioOf(scenario);
  const nav = navOf(fund);
  const live = useMemo(() => snapshot(fund.book, nav), [fund.book, nav]);
  const shocks = useMemo(() => SCENARIOS.map((s) => shock(fund.book, s)), [fund.book]);
  const active = sc ? shocks[SCENARIOS.indexOf(sc)] : null;
  const sNav = nav + (active?.pnl ?? 0);
  const snap = useMemo(() => (active && sc ? snapshot(active.book, sNav, sc.vol) : live), [active, sc, sNav, live]);
  const scenarioRows = useMemo(
    () =>
      SCENARIOS.map((s, i) => {
        const after = snapshot(shocks[i].book, nav + shocks[i].pnl, s.vol);
        const worstIdx = shocks[i].byStrategy.reduce((w, v, j, all) => (v < all[w] ? j : w), 0);
        return { s, pnl: shocks[i].pnl, pct: shocks[i].pnl / nav, var95: after.var95, gross: after.gross, worst: STRATEGIES[worstIdx].short };
      }),
    [shocks, nav],
  );
  const worst = worstOf(scenarioRows.map((r) => ({ label: r.s.label, value: r.pct })));
  const hwm = Math.max(fund.hwm, nav);
  const ddLive = nav / hwm - 1;
  const ddNow = sNav / hwm - 1;
  const lims = limits(snap, ddNow, worst);
  const liveLims = limits(live, ddLive, worst);
  const warnings = lims.filter((l) => l.status === "warn").length;
  const breaches = lims.filter((l) => l.status === "breach").length;

  const periods = useMemo(() => periodReturns(fund.days, fund.date), [fund.days, fund.date]);
  const sp = useMemo(() => sparks(fund.days, fund.dd, fund.date), [fund.days, fund.dd, fund.date]);
  const year = useMemo(() => {
    const to = fund.days.length - 1;
    return { ...stats(fund.days, fund.dd, Math.max(0, to - 252), to), benchVol: benchVol(fund.days) };
  }, [fund.days, fund.dd]);
  const si = useMemo(() => stats(fund.days, fund.dd, 0, fund.days.length - 1), [fund.days, fund.dd]);
  const rv = useMemo(() => rangeView(fund.days, fund.dd, range, fund.date), [fund.days, fund.dd, range, fund.date]);

  const pnl = nav - fund.navOpen;
  const dayLive = pnl / fund.navOpen;
  const day = (sNav - fund.navOpen) / fund.navOpen;
  const benchDay = roll(fund.cum.eq, sc?.shock.eq ?? 0);
  const mtd = roll(periods.mtd.fund, day);
  const qtd = roll(periods.qtd.fund, day);
  const ytd = roll(periods.ytd.fund, day);
  const lastDay = fund.days[fund.days.length - 1];
  const siRet = (lastDay.fund * (1 + day)) / fund.days[0].fund - 1;
  const siAnn = (1 + siRet) ** (252 / (fund.days.length - 1)) - 1;
  const beta = fund.betaOpen * fund.cum.eq;
  const stratPnl = STRATEGIES.map((s, i) => fund.book.reduce((t, p) => t + (p.spec.strategy === s.id ? p.pnl : 0), 0) + (active?.byStrategy[i] ?? 0));

  const pods = useMemo(
    () =>
      STRATEGIES.map((s, i) => {
        let level = 1;
        let peak = 1;
        fund.days.forEach((d) => {
          level *= 1 + d.contrib[i] / s.alloc;
          peak = Math.max(peak, level);
        });
        return { level, peak };
      }),
    [fund.days],
  );

  const slowState = useMemo(() => {
    const n = navOf(slow);
    const hit = sc ? shock(slow.book, sc) : null;
    const s = hit && sc ? snapshot(hit.book, n + hit.pnl, sc.vol) : snapshot(slow.book, n);
    const results = SCENARIOS.map((x) => shock(slow.book, x));
    const worstSlow = worstOf(results.map((r, i) => ({ label: SCENARIOS[i].label, value: r.pnl / n })));
    const drawdown = (n + (hit?.pnl ?? 0)) / Math.max(slow.hwm, n) - 1;
    return {
      nav: n,
      snap: s,
      stress: hit && sc ? { label: sc.label, value: hit.pnl / n } : null,
      matrix: results.map((r) => r.byStrategy),
      limits: limits(s, drawdown, worstSlow).filter((l) => l.id !== "var" && l.id !== "lev"),
    };
  }, [slow, sc]);

  const navDs = useMemo(() => navSource(rv, mode), [rv, mode]);
  const ddDs = useMemo(() => ddSource(rv, mode, narrow), [rv, mode, narrow]);
  const waterStress = useMemo(() => {
    const growth = fund.days[rv.to].fund / fund.days[rv.from].fund;
    return slowState.stress ? { label: slowState.stress.label, value: slowState.stress.value * growth } : null;
  }, [slowState, rv, fund.days]);
  const waterDs = useMemo(() => waterfallSource(rv, mode, selected, waterStress, narrow), [rv, mode, selected, waterStress, narrow]);
  const expDs = useMemo(
    () =>
      expView === "sector"
        ? exposureSource(slowState.snap.bySector.slice(0, -1), SECTOR_LABELS, mode, narrow)
        : exposureSource(slowState.snap.byStrategy, STRATEGIES.map((s) => s.short), mode, narrow),
    [slowState, expView, mode, narrow],
  );
  const mapDs = useMemo(() => mapSource(slowState.snap.byRegion, mode), [slowState, mode]);
  const mapScale = mapTop(slowState.snap.byRegion);
  const stressDs = useMemo(() => stressSource(slowState.matrix, mode, scenario), [slowState, mode, scenario]);
  const heatDs = useMemo(() => heatmapSource(rv.corr, CORR_LABELS, CORR_SHORT, mode, narrow), [rv, mode, narrow]);
  const openNav = slow.navOpen;
  const bubbleDs = useMemo(
    () => bubbleSource(rv, mode, selected, STRATEGIES.map((x) => x.alloc * openNav), { vol: rv.stats.vol, ret: rv.stats.ret, nav: openNav }),
    [rv, mode, selected, openNav],
  );
  const heroDs = useMemo(() => heroSource(sp.nav, mode), [sp, mode]);
  const utilDs = useMemo(() => utilSource(slowState.limits, mode), [slowState, mode]);
  const sparkDs = useMemo(() => {
    const f = C.fund[mode];
    return {
      mtd: sparkSource(sp.mtd, f, mode, "%", 2),
      qtd: sparkSource(sp.qtd, f, mode, "%", 2),
      ytd: sparkSource(sp.ytd, f, mode, "%", 2),
      sharpe: sparkSource(sp.sharpe, f, mode, "", 2),
      sortino: sparkSource(sp.sortino, f, mode, "", 2),
      vol: sparkSource(sp.vol, f, mode, "%", 1),
      dd: sparkSource(sp.dd, C.down[mode], mode, "%", 2),
      gross: sparkSource(sp.gross, f, mode, "bn", 1),
      net: sparkSource(sp.net, f, mode, "%", 1),
      lev: sparkSource(sp.lev, f, mode, "x", 2),
      var95: sparkSource(sp.var95, f, mode, "%", 2),
      beta: sparkSource(sp.beta, f, mode, "", 2),
    };
  }, [sp, mode]);

  const varUsd = live.var95 * nav;
  const varBucket = Math.round(varUsd / 2) * 2;
  const intradayScale = intradayRange(varBucket);

  useEffect(() => {
    if (fund.tick <= fed.current) return;
    fed.current = fund.tick;
    const last = fund.samples[fund.samples.length - 1];
    if (last.minute > 0) charts.current.intraday?.feedData(intradayFeed(last));
  }, [fund]);

  useEffect(() => {
    lims.forEach((l) => charts.current[`lim-${l.id}`]?.feedData(feedValue(l.value)));
  }, [lims]);

  const find = (id: string) => fund.book.find((p) => p.spec.id === id);
  const quote = (id: string, label: string, digits: number): TapeItem => {
    const p = find(id);
    const chg = p ? p.price / p.prev - 1 : 0;
    return {
      label,
      value: (p?.price ?? 0).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }),
      change: chg,
      text: pct(chg),
    };
  };
  const tape: TapeItem[] = [
    { label: "Fund NAV", value: usd(nav), change: dayLive, text: pct(dayLive) },
    { label: "Global equities", value: (fund.tape.eq * (1 + fund.cum.eq)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), change: fund.cum.eq, text: pct(fund.cum.eq) },
    { label: "US 10Y", value: `${(fund.tape.ust + fund.cum.rates * 100).toFixed(3)}%`, change: fund.cum.rates, text: sign(fund.cum.rates * 10000, 1, "bp") },
    { label: "IG spread", value: `${(fund.tape.ig + fund.cum.credit * 10000).toFixed(1)}bp`, change: fund.cum.credit, text: sign(fund.cum.credit * 10000, 1, "bp") },
    { label: "USD index", value: (fund.tape.dxy * (1 + fund.cum.usd)).toFixed(2), change: fund.cum.usd, text: pct(fund.cum.usd) },
    quote("EURUSD", "EUR/USD", 4),
    quote("USDJPY", "USD/JPY", 2),
    quote("GOLD", "Gold", 1),
    quote("BRENT", "Brent", 2),
    { label: "Equity vol", value: Math.max(9, fund.tape.vol - fund.cum.eq * 120).toFixed(2), change: -fund.cum.eq, text: sign(-fund.cum.eq * 120, 2, " pts") },
  ];

  const status: Tone = breaches ? "down" : warnings || sc ? "warn" : "up";
  const closed = fund.minute >= 390;
  const selIndex = selected ? STRATEGIES.findIndex((s) => s.id === selected) : -1;
  const varLim = lims.find((l) => l.id === "var") as Limit;
  const levLim = lims.find((l) => l.id === "lev") as Limit;
  const liveVar = liveLims.find((l) => l.id === "var") as Limit;
  const liveLev = liveLims.find((l) => l.id === "lev") as Limit;
  const stressedTag = (v: string) => (sc ? `Live ${v}` : undefined);

  const kpis: {
    id: keyof typeof sparkDs;
    label: string;
    tag: string;
    value: string;
    tone: Tone;
    sub: string;
  }[] = [
    { id: "mtd", label: "MTD", tag: "Net", value: pct(mtd), tone: tone(mtd), sub: stressedTag(pct(roll(periods.mtd.fund, dayLive))) ?? `Bench ${pct(roll(periods.mtd.bench, benchDay))}` },
    { id: "qtd", label: "QTD", tag: "Net", value: pct(qtd), tone: tone(qtd), sub: stressedTag(pct(roll(periods.qtd.fund, dayLive))) ?? `Bench ${pct(roll(periods.qtd.bench, benchDay))}` },
    { id: "ytd", label: "YTD", tag: "Net", value: pct(ytd), tone: tone(ytd), sub: stressedTag(pct(roll(periods.ytd.fund, dayLive))) ?? `Bench ${pct(roll(periods.ytd.bench, benchDay))}` },
    { id: "sharpe", label: "Sharpe", tag: "1Y", value: year.sharpe.toFixed(2), tone: null, sub: `Since inception ${si.sharpe.toFixed(2)}` },
    { id: "sortino", label: "Sortino", tag: "1Y", value: year.sortino.toFixed(2), tone: null, sub: `Since inception ${si.sortino.toFixed(2)}` },
    { id: "vol", label: "Volatility", tag: "1Y", value: `${(year.vol * 100).toFixed(1)}%`, tone: null, sub: `Bench ${(year.benchVol * 100).toFixed(1)}%` },
    { id: "dd", label: "Max drawdown", tag: "SI", value: pct(si.maxdd), tone: "down", sub: `Now ${pct(Math.min(ddNow, 0))}` },
    { id: "gross", label: "Gross exposure", tag: "$bn", value: `$${((snap.gross * sNav) / 1000).toFixed(1)}bn`, tone: null, sub: stressedTag(`$${((live.gross * nav) / 1000).toFixed(1)}bn`) ?? `L ${(snap.long * 100).toFixed(0)}%, S ${(Math.abs(snap.short) * 100).toFixed(0)}%` },
    { id: "net", label: "Net exposure", tag: "NAV", value: pct(snap.net, 1), tone: null, sub: stressedTag(pct(live.net, 1)) ?? "Risk assets" },
    { id: "lev", label: "Leverage", tag: "Gross", value: `${snap.gross.toFixed(2)}x`, tone: limitTone(levLim), sub: stressedTag(`${live.gross.toFixed(2)}x`) ?? `Limit ${levLim.limit.toFixed(2)}x` },
    { id: "var95", label: "VaR 95%", tag: "1 day", value: `${(snap.var95 * 100).toFixed(2)}%`, tone: limitTone(varLim), sub: stressedTag(`${(live.var95 * 100).toFixed(2)}%`) ?? `${usd(snap.var95 * sNav)} (${(varLim.util * 100).toFixed(0)}% of limit)` },
    { id: "beta", label: "Beta", tag: "Ex-ante", value: snap.beta.toFixed(2), tone: null, sub: stressedTag(live.beta.toFixed(2)) ?? `Realised 1Y ${year.beta.toFixed(2)}` },
  ];

  const stats9 = [
    { label: "Fund", value: pct(rv.stats.ret), tone: tone(rv.stats.ret) },
    { label: "Bench", value: pct(rv.stats.bret), tone: tone(rv.stats.bret) },
    { label: "Excess", value: sign(rv.stats.excess * 100, 2, "pp"), tone: tone(rv.stats.excess) },
    { label: "Vol", value: `${(rv.stats.vol * 100).toFixed(1)}%`, tone: null },
    { label: "Sharpe", value: rv.stats.sharpe.toFixed(2), tone: null },
    { label: "Sortino", value: rv.stats.sortino.toFixed(2), tone: null },
    { label: "Max DD", value: pct(rv.stats.maxdd), tone: rv.stats.maxdd < -0.0001 ? ("down" as Tone) : null },
    { label: "Beta", value: rv.stats.beta.toFixed(2), tone: null },
    { label: "Corr", value: rv.stats.corr.toFixed(2), tone: null },
  ];
  const lastPoint = rv.points[rv.points.length - 1];
  const netRange = rv.contrib.reduce((a, b) => a + b, 0) - rv.fee + (waterStress?.value ?? 0);

  const selPod = selIndex >= 0 ? pods[selIndex] : null;
  const selDayRet = selIndex >= 0 ? stratPnl[selIndex] / (STRATEGIES[selIndex].alloc * fund.navOpen) : 0;
  const selLevel = selPod ? selPod.level * (1 + selDayRet) : 1;
  const selDd = selPod ? selLevel / Math.max(selPod.peak, selLevel) - 1 : 0;
  const selExpo = selIndex >= 0 ? snap.byStrategy[selIndex] : null;

  return (
    <div className="flex flex-col gap-3">
      <TickerTape items={tape} />

      <section aria-label="Fund status" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="relative mt-1.5 flex size-2.5 shrink-0" aria-hidden="true">
              {running && <span className={`absolute inline-flex size-full rounded-full opacity-50 motion-safe:animate-ping ${status ? TONE_BG[status] : ""}`} />}
              <span className={`relative inline-flex size-2.5 rounded-full ${status ? TONE_BG[status] : ""}`} />
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold tracking-tight text-ink">Kestrel Multi-Strategy Fund</p>
              <p className={MONO_LABEL} aria-live="off">
                {longDate(fund.date)}, {closed ? "Close" : `${clock(fund.minute)} ET`}
                {!running && ", paused"}
              </p>
              <p className="mt-1 text-xs text-dim">Simulated data. Not investment advice.</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 lg:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <span className={MONO_LABEL}>Stress test</span>
              <Seg label="Stress scenario" options={SCENARIO_OPTIONS} value={scenario} onChange={(id) => setScenario(id === scenario ? "live" : id)} />
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
              >
                {running ? <PauseIcon /> : <PlayIcon />}
                {running ? "Pause" : "Resume"}
              </button>
            </div>
            <p className="font-mono text-[11px] tabular-nums text-dim">{shockLine(scenario)}</p>
          </div>
        </div>
        <div
          aria-live="polite"
          className={`flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-4 py-2 text-[13px] ${sc ? "bg-[#c27c00]/10 [[data-theme=dark]_&]:bg-[#f5a623]/10" : ""}`}
        >
          {sc && active ? (
            <>
              <span className={`font-semibold ${TONE_TEXT.warn}`}>Stress view, {sc.label}</span>
              <span className="text-muted">
                Shock P&L <span className={`font-mono tabular-nums ${toneClass(toneOf(active.pnl, 0.05))}`}>{money(active.pnl)}</span>
              </span>
              <span className="text-muted">
                Of NAV <span className={`font-mono tabular-nums ${toneClass(tone(active.pnl / nav))}`}>{pct(active.pnl / nav)}</span>
              </span>
              <button type="button" onClick={() => setScenario("live")} className="ml-auto text-xs font-medium text-brand hover:underline">
                Back to live
              </button>
            </>
          ) : (
            <>
              <span className="text-muted">
                Limits <span className="font-mono tabular-nums text-ink">{lims.length - warnings - breaches}</span> within
              </span>
              <span className="text-muted">
                Warnings <span className={`font-mono tabular-nums ${warnings ? TONE_TEXT.warn : "text-ink"}`}>{warnings}</span>
              </span>
              <span className="text-muted">
                Breaches <span className={`font-mono tabular-nums ${breaches ? toneClass("down") : "text-ink"}`}>{breaches}</span>
              </span>
              <span className="text-muted">
                Worst stress <span className="font-mono tabular-nums text-ink">{pct(worst.value)}</span> <span className="text-dim">{worst.label}</span>
              </span>
            </>
          )}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-12">
        <section aria-label="Net asset value" className="flex flex-col rounded-2xl border border-line bg-surface p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <p className={MONO_LABEL}>Net asset value</p>
            <span className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${sc ? `border-current ${TONE_TEXT.warn}` : "border-line text-dim"}`}>
              {sc ? "Stressed" : "Live"}
            </span>
          </div>
          <p className="mt-2 text-4xl font-light tabular-nums tracking-tight text-ink sm:text-[2.6rem]">
            {usd(sNav)}
          </p>
          <p className={`mt-1 font-mono text-sm tabular-nums ${toneClass(tone(day))}`}>
            {day >= 0 ? "▲" : "▼"} {money(sNav - fund.navOpen)} ({pct(day)}) today
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <div>
              <dt className={MONO_LABEL}>SI return</dt>
              <dd className={`mt-0.5 font-mono text-sm tabular-nums ${toneClass(tone(siRet, 1))}`}>{pct(siRet, 1)}</dd>
            </div>
            <div>
              <dt className={MONO_LABEL}>Annualised</dt>
              <dd className={`mt-0.5 font-mono text-sm tabular-nums ${toneClass(tone(siAnn, 1))}`}>{pct(siAnn, 1)}</dd>
            </div>
            <div>
              <dt className={MONO_LABEL}>High-water</dt>
              <dd className="mt-0.5 font-mono text-sm tabular-nums text-ink">{usd(hwm, 0)}</dd>
            </div>
          </dl>
          <Chart type="mscombi2d" dataSource={heroDs} key={`hero-${mode}`} label="Area chart of fund NAV over the last twelve months" className="mt-3 h-[140px] min-h-[120px] flex-1" />
          <p className={`${MONO_LABEL} mt-1`}>NAV, trailing 12 months</p>
        </section>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-8 xl:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.id} className="flex min-w-0 flex-col rounded-xl border border-line bg-surface px-3 pb-2 pt-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <dt className={MONO_LABEL}>{k.label}</dt>
                <span className="font-mono text-[10px] text-dim">{k.tag}</span>
              </div>
              <dd className="contents">
                <span className={`mt-1 text-xl font-light tabular-nums tracking-tight ${toneClass(k.tone)}`}>{k.value}</span>
                <span className="truncate font-mono text-[10.5px] tabular-nums text-dim">{k.sub}</span>
              </dd>
              <Chart type="sparkline" dataSource={sparkDs[k.id]} label={`Sparkline of ${k.label}`} className="-mb-1 mt-1 h-12" />
            </div>
          ))}
        </dl>

        <Panel
          className="lg:col-span-8"
          title="NAV vs benchmark"
          meta="Rebased to 100, net of fees"
          aside={<Seg label="Time range" options={RANGE_OPTIONS} value={range} onChange={setRange} />}
        >
          <ul className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <Key color={C.fund[mode]} label={`Fund ${lastPoint.fund.toFixed(1)}`} />
            <Key color={C.bench[mode]} label={`Global equities ${lastPoint.bench.toFixed(1)}`} dashed />
            <li className="font-mono tabular-nums text-dim">
              {range}, from {dayLabel(rv.points[0].date)}
            </li>
          </ul>
          <Chart type="msline" key={`nav-${mode}`} dataSource={navDs} label="Line chart of fund NAV against the benchmark, rebased to 100" className="min-h-[230px] flex-1" />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className={MONO_LABEL}>Drawdown from peak</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <Key color={C.warn[mode]} label="Risk cut −5%" dashed />
              <Key color={C.down[mode]} label="Stop −7.5%" dashed />
            </ul>
          </div>
          <Chart type="area2d" key={`dd-${mode}`} dataSource={ddDs} label="Area chart of drawdown from the high-water mark" className="h-[130px]" />
          <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-5 xl:grid-cols-9">
            {stats9.map((s) => (
              <div key={s.label} className="bg-surface px-3 py-2">
                <dt className={MONO_LABEL}>{s.label}</dt>
                <dd className={`mt-0.5 font-mono text-sm tabular-nums ${toneClass(s.tone)}`}>{s.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel
          className="lg:col-span-4"
          title="Risk limits"
          meta={sc ? `After ${sc.label}` : "Utilisation against limit"}
          aside={
            <span
              className={`rounded-md border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${breaches ? toneClass("down") : warnings ? TONE_TEXT.warn : toneClass("up")}`}
            >
              {breaches ? `${breaches} breach${breaches > 1 ? "es" : ""}` : warnings ? `${warnings} warning${warnings > 1 ? "s" : ""}` : "All within"}
            </span>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            {[varLim, levLim].map((l, i) => {
              const before = i === 0 ? liveVar : liveLev;
              return (
                <div key={l.id} className="flex flex-col items-center rounded-xl border border-line px-2 pb-2 pt-2">
                  <p className={MONO_LABEL}>{l.label}</p>
                  <Frozen
                    key={`${mode}-${l.id}-${l.status}`}
                    type="angulargauge"
                    build={() => gaugeSource(l, mode)}
                    name={`lim-${l.id}`}
                    onChart={keep}
                    label={`Gauge of ${l.label} against its limit of ${l.limit}${l.unit}`}
                    className="h-[108px] w-full"
                  />
                  <p className={`font-mono text-lg tabular-nums leading-tight ${toneClass(limitTone(l))}`}>{fmtLimit(l)}</p>
                  <p className="font-mono text-[10.5px] tabular-nums text-dim">
                    {sc ? `Live ${fmtLimit(before)}` : `Limit ${l.limit}${l.unit}, ${(l.util * 100).toFixed(0)}%`}
                  </p>
                </div>
              );
            })}
          </div>
          <p className={`${MONO_LABEL} mt-3`}>Utilisation of limit</p>
          <Chart type="bar2d" key={`util-${mode}`} dataSource={utilDs} label="Bar chart of limit utilisation for each risk limit" className="mt-1 h-[200px]" />
          <ul className="mt-1 flex flex-col text-[12px]">
            {slowState.limits.map((l) => (
              <li key={l.id} className="flex items-baseline justify-between gap-2 border-b border-line py-1 last:border-0">
                <span className="min-w-0 truncate text-muted">
                  {l.label} <span className="text-dim">({l.note})</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums">
                  <span className={toneClass(limitTone(l))}>{fmtLimit(l)}</span>
                  <span className="text-dim">
                    {" "}
                    / {l.limit}
                    {l.unit}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
            <Key color={C.warn[mode]} label="Warning 80%" dashed />
            <Key color={C.down[mode]} label="Limit 100%" />
          </ul>
        </Panel>

        <Panel className="lg:col-span-12" title="Stress tests" meta="Instant shock to the current book" bodyClass="p-0">
          <div className="grid lg:grid-cols-12">
            <div className="overflow-x-auto border-line lg:col-span-7 lg:border-r">
              <table className="w-full min-w-[640px] whitespace-nowrap text-[12.5px]">
                <caption className="sr-only">Stress scenarios. Select one to apply it to the whole screen.</caption>
                <thead>
                  <tr className="border-b border-line">
                    {["Scenario", "P&L", "Of NAV", "VaR after", "Leverage", "Worst"].map((h, i) => (
                      <th key={h} scope="col" className={`px-3 py-2 font-mono text-[10.5px] font-normal uppercase tracking-[0.12em] text-dim ${i ? "text-right" : "text-left"}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className={`border-b border-line ${scenario === "live" ? "bg-surface2" : ""}`}>
                    <td className="px-3 py-2">
                      <button type="button" aria-pressed={scenario === "live"} onClick={() => setScenario("live")} className="text-left">
                        <span className="block font-medium text-ink">Live book</span>
                        <span className="block font-mono text-[10.5px] text-dim">No shock</span>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-dim">—</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-dim">—</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{(live.var95 * 100).toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{live.gross.toFixed(2)}x</td>
                    <td className="py-2 pl-3 pr-4 text-right text-dim">—</td>
                  </tr>
                  {scenarioRows.map((r) => {
                    const on = scenario === r.s.id;
                    const varTone: Tone = r.var95 * 100 >= varLim.limit ? "down" : r.var95 * 100 >= varLim.warn ? "warn" : null;
                    return (
                      <tr key={r.s.id} className={`border-b border-line last:border-0 ${on ? "bg-surface2" : ""}`}>
                        <td className="px-3 py-2">
                          <button type="button" aria-pressed={on} onClick={() => setScenario(on ? "live" : r.s.id)} className="group text-left">
                            <span className="block font-medium text-ink group-hover:text-brand">{r.s.label}</span>
                            <span className="block whitespace-nowrap font-mono text-[10.5px] text-dim">{shockLine(r.s.id)}</span>
                          </button>
                        </td>
                        <td className={`px-3 py-2 text-right font-mono tabular-nums ${toneClass(toneOf(r.pnl, 0.05))}`}>{money(r.pnl)}</td>
                        <td className={`px-3 py-2 text-right font-mono tabular-nums ${toneClass(tone(r.pct))}`}>{pct(r.pct)}</td>
                        <td className={`px-3 py-2 text-right font-mono tabular-nums ${toneClass(varTone)}`}>{(r.var95 * 100).toFixed(2)}%</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">{r.gross.toFixed(2)}x</td>
                        <td className="py-2 pl-3 pr-4 text-right text-muted">{r.worst}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col border-t border-line p-4 lg:col-span-5 lg:border-t-0">
              <p className={MONO_LABEL}>P&L by strategy, $m</p>
              <Chart type="stackedbar2d" key={`stress-${mode}`} dataSource={stressDs} label="Stacked bar chart of stress P&L by strategy for each scenario" className="mt-1 min-h-[230px] flex-1" />
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                {STRATEGIES.map((s, i) => (
                  <Swatch key={s.id} color={strategyColor(mode, i)} label={s.short} />
                ))}
              </ul>
            </div>
          </div>
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Intraday P&L"
          meta="Live, $m, rolling 150 minutes"
          aside={
            <dl className="flex gap-4 text-right">
              <div>
                <dt className={MONO_LABEL}>Day</dt>
                <dd className={`font-mono text-sm tabular-nums ${toneClass(toneOf(pnl, 0.05))}`}>{money(pnl)}</dd>
              </div>
              <div>
                <dt className={MONO_LABEL}>Beta</dt>
                <dd className={`font-mono text-sm tabular-nums ${toneClass(toneOf(beta, 0.05))}`}>{money(beta)}</dd>
              </div>
              <div>
                <dt className={MONO_LABEL}>Alpha</dt>
                <dd className={`font-mono text-sm tabular-nums ${toneClass(toneOf(pnl - beta, 0.05))}`}>{money(pnl - beta)}</dd>
              </div>
            </dl>
          }
        >
          <Frozen
            key={`${mode}-${fund.session}-${varBucket}`}
            type="realtimeline"
            build={() => intradaySource(fund.samples, varBucket, intradayScale, mode)}
            name="intraday"
            onChart={keep}
            label="Live line chart of the fund's P&L today against market beta P&L"
            className="h-[270px]"
          />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <Key color={C.fund[mode]} label="Fund P&L" />
            <Key color={C.bench[mode]} label="Market beta P&L" dashed />
            <Key color={C.down[mode]} label={`VaR 95%, −$${varBucket}m`} dashed />
          </ul>
        </Panel>

        <Panel className="lg:col-span-5" title="Return vs risk" meta={`${range}, bubble size is capital`}>
          <Chart
            type="bubble"
            key={`bubble-${mode}`}
            dataSource={bubbleDs}
            events={bubbleEvents}
            label="Bubble chart of each strategy's return against its volatility, sized by capital"
            className="h-[270px]"
          />
          <p className="mt-2 text-xs text-dim">Select a bubble to open that strategy&apos;s positions.</p>
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Return attribution"
          meta={`${range}, contribution to NAV, to last close`}
          aside={
            <p className="text-right">
              <span className={MONO_LABEL}>{waterStress ? "Stressed" : "Net"}</span>
              <span className={`ml-2 font-mono text-sm tabular-nums ${toneClass(tone(netRange))}`}>{pct(netRange)}</span>
            </p>
          }
        >
          <Chart
            type="waterfall2d"
            key={`water-${mode}`}
            dataSource={waterDs}
            events={waterEvents}
            label="Waterfall chart of return contribution by strategy"
            className="h-[290px]"
          />
          <p className="mt-2 text-xs text-dim">Select a strategy bar to open its positions.</p>
        </Panel>

        <Panel className="lg:col-span-5" title="Correlation" meta={`${range}, daily returns`}>
          <Chart type="heatmap" dataSource={heatDs} label="Heat map of correlations between strategies and global equities" className="h-[290px]" />
          <div className="mt-3" aria-hidden="true">
            <div className="h-2 rounded-full" style={{ background: `linear-gradient(to right, ${C.short[mode]}, ${C.track[mode]} 50%, ${C.long[mode]})` }} />
            <div className="mt-1 flex justify-between font-mono text-[10.5px] tabular-nums text-dim">
              <span>−1 opposite</span>
              <span>0</span>
              <span>+1 together</span>
            </div>
          </div>
        </Panel>

        <div ref={blotterRef} className="min-w-0 scroll-mt-4 lg:col-span-12">
          <Panel
            title="Positions"
            meta={selected ? `${STRATEGIES[selIndex].name}, live` : "Whole book, live"}
            aside={
              <p className="font-mono text-[11px] tabular-nums text-dim">
                Day P&L <span className={toneClass(toneOf(pnl + (active?.pnl ?? 0), 0.05))}>{money(pnl + (active?.pnl ?? 0))}</span>
              </p>
            }
          >
            {selected && selExpo && (
              <dl className="mb-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: "Capital", value: usd(STRATEGIES[selIndex].alloc * nav, 0), tone: null as Tone },
                  { label: "Gross", value: `${((selExpo.long - selExpo.short) * 100).toFixed(1)}%`, tone: null as Tone },
                  { label: "Net", value: pct(selExpo.net, 1), tone: null as Tone },
                  { label: "Day P&L", value: money(stratPnl[selIndex]), tone: toneOf(stratPnl[selIndex], 0.05) },
                  { label: `${range} on capital`, value: pct(rv.strat[selIndex].ret, 1), tone: tone(rv.strat[selIndex].ret, 1) },
                  { label: "Pod drawdown", value: pct(selDd), tone: (selDd <= -0.05 ? "down" : selDd <= -0.03 ? "warn" : null) as Tone },
                ].map((s) => (
                  <div key={s.label} className="bg-surface px-3 py-2">
                    <dt className={MONO_LABEL}>{s.label}</dt>
                    <dd className={`mt-0.5 font-mono text-sm tabular-nums ${toneClass(s.tone)}`}>{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Blotter
              book={active ? active.book : fund.book}
              nav={sNav}
              shocks={active ? active.byPos : null}
              scenarioLabel={sc?.label ?? null}
              selected={selected}
              onSelect={setSelected}
              mode={mode}
              stratPnl={stratPnl}
            />
          </Panel>
        </div>

        <Panel
          className="lg:col-span-7"
          title="Exposure"
          meta={expView === "sector" ? "Single names by sector, % of NAV" : "All assets by strategy, % of NAV"}
          aside={
            <Seg
              label="Exposure grouping"
              options={[
                { id: "sector" as ExposureView, label: "Sector" },
                { id: "strategy" as ExposureView, label: "Strategy" },
              ]}
              value={expView}
              onChange={setExpView}
            />
          }
        >
          <Chart type="stackedcolumn2dline" key={`exp-${mode}`} dataSource={expDs} label="Stacked column chart of long and short exposure with net markers" className="min-h-[290px] flex-1" />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <Swatch color={C.long[mode]} label="Long" />
            <Swatch color={C.short[mode]} label="Short" />
            <li className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border-2" style={{ borderColor: C.ink[mode] }} aria-hidden="true" />
              Net
            </li>
          </ul>
        </Panel>

        <Panel className="lg:col-span-5" title="Exposure by region" meta="Risk assets, net % of NAV">
          <Chart type="maps/world" packs={MAP_PACKS} map="world" px={200} dataSource={mapDs} label="World map of net exposure by region" className="h-[200px]" />
          <div className="mt-2" aria-hidden="true">
            <div className="h-2 rounded-full" style={{ background: `linear-gradient(to right, ${C.short[mode]}, ${C.track[mode]} 50%, ${C.long[mode]})` }} />
            <div className="mt-1 flex justify-between font-mono text-[10.5px] tabular-nums text-dim">
              <span>−{mapScale}% net short</span>
              <span>0</span>
              <span>+{mapScale}% net long</span>
            </div>
          </div>
          <table className="mt-2 w-full text-[12px]">
            <caption className="sr-only">Exposure by region as a share of NAV</caption>
            <thead>
              <tr className="border-b border-line">
                {["Region", "Long", "Short", "Net"].map((h, i) => (
                  <th key={h} scope="col" className={`py-1 font-mono text-[10.5px] font-normal uppercase tracking-[0.12em] text-dim ${i ? "text-right" : "text-left"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {REGIONS.map((g, i) => ({ g, r: slowState.snap.byRegion[i] }))
                .filter(({ r }) => r.long - r.short > 1e-6)
                .map(({ g, r }) => (
                  <tr key={g.id} className="border-b border-line last:border-0">
                    <td className="py-1 text-muted">{g.name}</td>
                    <td className="py-1 text-right font-mono tabular-nums text-ink">{(r.long * 100).toFixed(1)}%</td>
                    <td className="py-1 text-right font-mono tabular-nums text-muted">−{Math.abs(r.short * 100).toFixed(1)}%</td>
                    <td className="py-1 text-right font-mono font-medium tabular-nums text-ink">{pct(r.net, 1)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}

function benchVol(days: Fund["days"]): number {
  const r = days.slice(-252).map((d) => d.bret);
  const m = r.reduce((a, b) => a + b, 0) / r.length;
  return Math.sqrt(r.reduce((t, x) => t + (x - m) ** 2, 0) / (r.length - 1)) * Math.sqrt(252);
}
