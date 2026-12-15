"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import type { Pack } from "@/lib/catalog";
import { loadFusion, peekFusion, type FusionChartInstance } from "@/lib/fusion";
import {
  amrActive,
  AMR_FLEET,
  AREAS,
  callTemps,
  CARRIERS,
  clock,
  createState,
  D2S_TARGET,
  endSurge,
  IN_DOORS,
  kpis,
  moveHead,
  needs,
  outboundDoors,
  project,
  rebalance,
  RECV,
  sendTemps,
  step,
  SURGE_TRAILERS,
  TEMPS,
  TICK_MS,
  triggerSurge,
  waveName,
  ZONES,
  type Projection,
  type Tone,
  type WhState,
} from "@/components/lab/WarehouseFlow.sim";
import {
  doorSource,
  HEAT_BANDS,
  heatColor,
  heatSource,
  labourSource,
  liveFeed,
  liveSource,
  nodeTones,
  sankeySource,
  SERIES,
  trendSource,
  valueFeed,
  waveRows,
  wavesSource,
} from "@/components/lab/WarehouseFlow.charts";

const SEED = 7;
const PACKS: Pack[] = ["charts", "powercharts", "widgets"];

type Charts = Record<string, FusionChartInstance | undefined>;

const TONE_TEXT: Record<Tone, string> = {
  ok: "text-[#138a52] [[data-theme=dark]_&]:text-[#3dd68c]",
  warn: "text-[#b26b00] [[data-theme=dark]_&]:text-[#f5a623]",
  bad: "text-[#d42a3f] [[data-theme=dark]_&]:text-[#ff5d6c]",
};

const TONE_DOT: Record<Tone, string> = {
  ok: "bg-[#1fae6a] [[data-theme=dark]_&]:bg-[#3dd68c]",
  warn: "bg-[#e08e0b] [[data-theme=dark]_&]:bg-[#f5a623]",
  bad: "bg-[#e5384c] [[data-theme=dark]_&]:bg-[#ff5d6c]",
};

const TONE_CHIP: Record<Tone, string> = {
  ok: "border-line text-muted",
  warn: "border-[#e08e0b]/50 bg-[#e08e0b]/10 text-[#9a5c00] [[data-theme=dark]_&]:text-[#f5a623]",
  bad: "border-[#e5384c]/50 bg-[#e5384c]/10 text-[#c22036] [[data-theme=dark]_&]:text-[#ff5d6c]",
};

const TOGGLE = {
  on: "border-brand bg-brand/10 text-ink hover:bg-brand/15",
  off: "border-line text-muted hover:text-ink",
};

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(Math.round(n))}`;

function band(value: number, warn: number, bad: number, higherIsWorse = true): Tone | null {
  if (higherIsWorse) return value >= bad ? "bad" : value >= warn ? "warn" : null;
  return value <= bad ? "bad" : value <= warn ? "warn" : null;
}

function staffTone(assigned: number, need: number): Tone | null {
  if (need <= 0.5) return null;
  const ratio = assigned / need;
  return ratio < 0.8 ? "bad" : ratio < 0.95 ? "warn" : null;
}

interface Headline {
  tone: Tone;
  title: string;
  detail: string;
}

function headline(s: WhState, proj: Projection[], d2sTone: Tone | null): Headline {
  const live = proj.map((p, i) => ({ p, w: s.waves[i] })).filter(({ p, w }) => w && !p.done);
  const late = live.find(({ p }) => p.tone === "bad");
  if (late) {
    return {
      tone: "bad",
      title: `${waveName(late.w.k)} ${CARRIERS[late.w.carrier].name} will miss ${clock(late.w.cutoff)}`,
      detail: `Projected ${Math.abs(Math.round(late.p.slack))} min late, ${late.p.limit} is the constraint`,
    };
  }
  if (d2sTone === "bad") {
    return { tone: "bad", title: `Inbound backlog, ${s.yard.length} trailers in yard`, detail: `Dock-to-stock ${s.d2s.toFixed(1)} h, target under ${D2S_TARGET} h` };
  }
  const risk = live.find(({ p }) => p.tone === "warn");
  if (risk) {
    return {
      tone: "warn",
      title: `${waveName(risk.w.k)} ${CARRIERS[risk.w.carrier].name} at risk for ${clock(risk.w.cutoff)}`,
      detail: `${Math.round(risk.p.slack)} min slack, ${risk.p.limit} is the constraint`,
    };
  }
  if (d2sTone === "warn") {
    return { tone: "warn", title: "Dock-to-stock above target", detail: `${s.d2s.toFixed(1)} h, target under ${D2S_TARGET} h` };
  }
  const next = live[0] ?? proj.map((p, i) => ({ p, w: s.waves[i] }))[0];
  return {
    tone: "ok",
    title: "All waves on track",
    detail: next ? `Next cut-off ${clock(next.w.cutoff)} ${CARRIERS[next.w.carrier].name}, ${Math.round(next.w.cutoff - s.t)} min` : "No open waves",
  };
}

export default function WarehouseFlow() {
  const ready = useChartsReady();
  const compact = useCompact();
  const { mode } = useTheme();
  const [sim, setSim] = useState(() => createState(SEED));
  const [running, setRunning] = useState(true);
  const [epoch, setEpoch] = useState(0);
  const [version, setVersion] = useState(0);
  const [focus, setFocus] = useState<number | null>(null);
  const charts = useRef<Charts>({});
  const fed = useRef({ tick: sim.tick, version: 0 });

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSim((s) => step(s)), TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

  const proj = useMemo(() => project(sim), [sim]);
  const need = useMemo(() => needs(sim), [sim]);
  const k = kpis(sim);
  const d2sTone = band(sim.d2s, D2S_TARGET, 3);
  const yardTone = band(sim.yard.length, 3, 6);
  const stagingTone = band(sim.staging, 2500, 4000);
  const tones = useMemo(() => nodeTones(sim, proj, d2sTone, yardTone, stagingTone), [sim, proj, d2sTone, yardTone, stagingTone]);
  const staff = AREAS.map((_, i) => staffTone(sim.heads[i], need[i]));

  useEffect(() => {
    const c = charts.current;
    const ticked = sim.tick !== fed.current.tick;
    const forced = version !== fed.current.version;
    if (!ticked && !forced) return;
    fed.current = { tick: sim.tick, version };
    if (ticked) {
      feed(c.live, liveFeed(sim));
      feed(c.doorIn, valueFeed(sim.doorIn));
      feed(c.doorOut, valueFeed(sim.doorOut));
    }
    if (forced || sim.tick % 4 === 0) {
      redraw(c.waves, wavesSource(sim, proj, mode));
      redraw(c.heat, heatSource(sim, mode));
      redraw(c.labour, labourSource(sim, need, mode, staff, compact));
    }
    if (forced || sim.tick % 8 === 0) redraw(c.flow, sankeySource(sim, mode, tones));
    if (forced || sim.tick % 12 === 0) redraw(c.trend, trendSource(sim, mode, compact));
  });

  const keep = useCallback((name: string, chart: FusionChartInstance | null, owner?: FusionChartInstance) => {
    if (chart) charts.current[name] = chart;
    else if (charts.current[name] === owner) delete charts.current[name];
  }, []);

  const pickFocus = (area: number) => setFocus((f) => (f === area ? null : area));

  const act = (fn: (s: WhState) => WhState) => {
    setSim(fn);
    setVersion((v) => v + 1);
  };

  const reset = () => {
    setSim(createState(SEED));
    setEpoch((e) => e + 1);
    setVersion((v) => v + 1);
    setFocus(null);
    setRunning(true);
  };

  const head = headline(sim, proj, d2sTone);
  const rows = waveRows(sim, proj);
  const outDoors = outboundDoors(sim);
  const shipTone = band((k.ship / k.plan) * 100, 95, 85, false);
  const otTone = band(k.onTimePct, 99.5, 98, false);
  const cycleTone = band(k.cycle, 120, 180);
  const spaceTone = band(k.space, 88, 93);
  const uphTone = band(k.uph, 115, 95, false);
  const surging = sim.surgeAt !== null;
  const stageKey = `${mode}-${epoch}-${compact ? "c" : "w"}`;

  const stage = (name: string, type: string, label: string, className: string, build: () => object) => (
    <Stage ready={ready} stageKey={stageKey} type={type} label={label} className={className} build={build} name={name} onChart={keep} />
  );

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-line bg-surface" aria-label="Site status">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="relative mt-2 flex size-3 shrink-0" aria-hidden="true">
              {running && head.tone !== "ok" && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 ${TONE_DOT[head.tone]}`} />}
              <span className={`relative inline-flex size-3 rounded-full ${TONE_DOT[head.tone]}`} />
            </span>
            <div className="min-w-0" aria-live="polite">
              <p className="text-lg font-semibold tracking-tight text-ink">{head.title}</p>
              <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
                DC-07 Northfield, simulated, 1 s = 2 min{!running && ", paused"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <p className="mr-2 font-mono text-3xl font-light tabular-nums tracking-tight text-ink" aria-label={`Simulated time ${clock(sim.t)}`}>
              {clock(sim.t)}
            </p>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
            >
              {running ? <PauseIcon /> : <PlayIcon />}
              {running ? "Pause" : "Resume"}
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
            >
              <ResetIcon />
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                act(surging ? endSurge : triggerSurge);
                if (!surging) setRunning(true);
              }}
              aria-pressed={surging}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${TOGGLE[surging ? "on" : "off"]}`}
            >
              <TruckIcon className={surging ? "" : "text-brand"} />
              Inbound surge, {SURGE_TRAILERS} trailers
            </button>
          </div>
        </div>
        <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-3 lg:grid-cols-6">
          <Kpi label="Shipped" value={fmt(k.ship)} unit="units/h" note={`Plan ${fmt(k.plan)}`} tone={shipTone} />
          <Kpi label="On-time shipping" value={k.onTimePct.toFixed(2)} unit="%" note="Shift to date" tone={otTone} />
          <Kpi label="Dock-to-stock" value={sim.d2s.toFixed(1)} unit="h" note={`Target under ${D2S_TARGET} h`} tone={d2sTone} />
          <Kpi label="Pick rate" value={fmt(k.uph)} unit="UPH" note={`${k.pickHeads} pickers`} tone={uphTone} />
          <Kpi label="Order cycle" value={fmt(k.cycle)} unit="min" note="Release to loaded" tone={cycleTone} />
          <Kpi label="Space used" value={k.space.toFixed(1)} unit="%" note="Storage locations" tone={spaceTone} />
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Goods flow"
          subtitle="Units per hour, rolling 30 min"
          aside={
            <ul className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs text-muted" aria-label="Flow colours">
              <Key color={SERIES.recv[mode]} label="Inbound" />
              <Key color={SERIES.storage[mode]} label="Storage" />
              <Key color={SERIES.pick[mode]} label="Outbound" />
              <Key className={TONE_DOT.warn} label="At risk" />
              <Key className={TONE_DOT.bad} label="Constraint" />
            </ul>
          }
        >
          <p className="mb-2 text-xs text-dim sm:hidden">Swipe sideways for the full flow.</p>
          <div className="-mx-1 overflow-x-auto px-1">
            <div className="min-w-[760px]">
              {stage("flow", "sankey", "Sankey diagram of goods flowing from inbound doors through receiving, storage zones, picking and packing to carriers", "h-[470px]", () =>
                sankeySource(sim, mode, tones),
              )}
            </div>
          </div>
        </Panel>

        <Panel className="lg:col-span-4" title="Outbound waves" subtitle="Units by status, next cut-offs">
          {stage("waves", "stackedbar2d", "Stacked bar chart of wave progress by status for the next five carrier cut-offs", "h-[210px]", () => wavesSource(sim, proj, mode))}
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted" aria-label="Wave status colours">
            <Key color={SERIES.ship[mode]} label="Loaded" />
            <Key color={SERIES.packed[mode]} label="Packed" />
            <Key color={SERIES.pick[mode]} label="Picked" />
            <Key color={SERIES.open[mode]} label="Open" />
          </ul>
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">Projected finish against carrier cut-off</caption>
            <thead>
              <tr className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
                <th scope="col" className="pb-1 text-left font-normal">Cut-off</th>
                <th scope="col" className="pb-1 text-left font-normal">Wave</th>
                <th scope="col" className="pb-1 text-right font-normal">ETA</th>
                <th scope="col" className="pb-1 text-right font-normal">Slack</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ w, p }) => (
                <tr key={w.k} className="border-t border-line">
                  <td className="py-1.5 font-mono tabular-nums text-ink">{clock(w.cutoff)}</td>
                  <td className="py-1.5 text-muted">
                    <span className="text-ink">{waveName(w.k)}</span> {CARRIERS[w.carrier].name}
                  </td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-muted">{p.done ? "Loaded" : w.released ? clock(p.eta) : "Planned"}</td>
                  <td className="py-1.5 text-right">
                    <span className={`inline-block min-w-[58px] rounded-md border px-1.5 py-0.5 text-center font-mono text-xs tabular-nums ${TONE_CHIP[p.tone]}`}>
                      {p.done ? "Ready" : `${signed(p.slack)} min`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 border-t border-line pt-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">Departed</p>
            <ul className="mt-1 space-y-1 text-sm" aria-label="Recent departures">
              {sim.departures.length === 0 && <li className="text-muted">No departures yet</li>}
              {sim.departures.slice(0, 2).map((d) => (
                <li key={d.id} className="flex items-baseline gap-2">
                  <span className="font-mono text-xs tabular-nums text-dim">{d.time}</span>
                  <span className="min-w-0 flex-1 truncate text-muted">
                    {d.wave} {d.carrier}
                  </span>
                  <span className={`shrink-0 text-xs ${d.late ? TONE_TEXT.bad : "text-dim"}`}>{d.late ? `${fmt(d.late)} units missed` : "On time"}</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Labour"
          subtitle="Associates assigned vs needed"
          aside={
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => act(sim.temps ? sendTemps : callTemps)}
                aria-pressed={sim.temps}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${TOGGLE[sim.temps ? "on" : "off"]}`}
              >
                Call in {TEMPS} temps
              </button>
              <button type="button" onClick={() => act(rebalance)} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand2">
                Rebalance
              </button>
            </div>
          }
        >
          {stage("labour", "mscombi2d", "Column chart of associates assigned per area with markers for associates needed", "h-[210px]", () => labourSource(sim, need, mode, staff, compact))}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Labour chart key">
              <Key color={SERIES.recv[mode]} label="Inbound" />
              <Key color={SERIES.pick[mode]} label="Outbound" />
              <Key className={TONE_DOT.warn} label="Short" />
              <Key color={SERIES.ink[mode]} label="Needed" diamond />
            </ul>
            <p aria-live="polite">
              <span className="font-medium tabular-nums text-ink">{sim.pool}</span> floaters free, AMRs{" "}
              <span className="tabular-nums text-ink">{amrActive(sim)}</span>/{AMR_FLEET} active
            </p>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Reassign associates">
            {AREAS.map((a, i) => {
              const zone = ZONES.find((z) => z.area === i);
              const t = staff[i];
              return (
                <li
                  key={a.id}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition ${focus === i ? "border-brand bg-brand/5" : "border-line bg-surface2"}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{a.name}</p>
                    <p className="truncate text-xs text-dim">
                      {zone ? zone.kind : `${a.rate} units/h each`}, need <span className={t ? TONE_TEXT[t] : ""}>{need[i].toFixed(1)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove one associate from ${a.name}`}
                    onClick={() => act((s) => moveHead(s, i, -1))}
                    disabled={sim.heads[i] <= 0}
                    className="grid size-7 place-items-center rounded-lg border border-line text-muted transition hover:text-ink disabled:opacity-40"
                  >
                    <MinusIcon />
                  </button>
                  <span className={`w-6 text-center text-lg font-light tabular-nums ${t ? TONE_TEXT[t] : "text-ink"}`} aria-label={`${sim.heads[i]} assigned to ${a.name}`}>
                    {sim.heads[i]}
                  </span>
                  <button
                    type="button"
                    aria-label={`Add one associate to ${a.name}`}
                    onClick={() => act((s) => moveHead(s, i, 1))}
                    disabled={sim.pool <= 0}
                    className="grid size-7 place-items-center rounded-lg border border-line text-muted transition hover:text-ink disabled:opacity-40"
                  >
                    <PlusIcon />
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel className="lg:col-span-5" title="Pick load" subtitle="Work vs picker capacity, by aisle">
          <HeatStage ready={ready} stageKey={stageKey} build={() => heatSource(sim, mode)} onChart={keep} onPick={(zone) => pickFocus(ZONES[zone].area)} />
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted" aria-label="Heat map bands">
            {HEAT_BANDS.map((b) => (
              <Key key={b.key} color={heatColor(mode, b.key)} label={`${b.label} ${b.max > 200 ? `${b.min}%+` : `${b.min}–${b.max}%`}`} />
            ))}
          </ul>
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">Open picks and pickers by zone</caption>
            <thead>
              <tr className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
                <th scope="col" className="pb-1 text-left font-normal">Zone</th>
                <th scope="col" className="pb-1 pl-2 text-right font-normal">Open</th>
                <th scope="col" className="pb-1 pl-2 text-right font-normal">Pickers</th>
                <th scope="col" className="pb-1 pl-2 text-right font-normal">Load</th>
              </tr>
            </thead>
            <tbody>
              {ZONES.map((z, zi) => {
                const load = sim.load[zi];
                const t = band(load, 100, 115);
                return (
                  <tr
                    key={z.id}
                    className={`cursor-pointer border-t border-line transition hover:bg-surface2 ${focus === z.area ? "bg-brand/5" : ""}`}
                    onClick={() => pickFocus(z.area)}
                  >
                    <td className="py-1.5">
                      <button
                        type="button"
                        aria-pressed={focus === z.area}
                        onClick={(e) => {
                          e.stopPropagation();
                          pickFocus(z.area);
                        }}
                        className={`font-medium ${focus === z.area ? "text-brand" : "text-ink"}`}
                      >
                        {z.name}
                      </button>{" "}
                      <span className="hidden text-xs text-dim sm:inline">{z.kind}</span>
                    </td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-muted">{fmt(sim.openPicks[zi])}</td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-muted">{sim.heads[z.area]}</td>
                    <td className={`py-1.5 text-right font-mono tabular-nums ${t ? TONE_TEXT[t] : "text-ink"}`}>{sim.heads[z.area] > 0 ? `${Math.round(load)}%` : "No pickers"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Live throughput"
          subtitle="Units per hour, updated every tick"
          aside={
            <ul className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs text-muted" aria-label="Series">
              <Key color={SERIES.recv[mode]} label="Received" bar />
              <Key color={SERIES.pick[mode]} label="Picked" bar />
              <Key color={SERIES.ship[mode]} label="Shipped" bar />
            </ul>
          }
        >
          {stage("live", "realtimeline", "Live line chart of units received, picked and shipped per hour", "h-[260px]", () => liveSource(sim, mode))}
        </Panel>

        <Panel className="lg:col-span-5" title="Dock doors" subtitle="Occupied doors, target 65–85%">
          <DoorRow
            label="Inbound"
            value={sim.doorIn}
            aside={`${sim.yard.length} in yard`}
            asideTone={yardTone}
            gauge={stage("doorIn", "hlineargauge", "Linear gauge of inbound door utilisation", "h-[58px]", () => doorSource(sim.doorIn, mode, "Inbound doors"))}
          >
            {sim.doors.map((d, i) => {
              const label = `D${String(i + 1).padStart(2, "0")}`;
              const long = d && d.phase === "unload" && sim.t - d.docked > 150;
              const state = !d ? "Idle" : d.phase === "unload" ? `Unloading ${Math.round((1 - d.left / d.units) * 100)}%` : d.phase === "dock" ? "Docking" : "Departing";
              return (
                <DoorTile
                  key={label}
                  label={label}
                  state={state}
                  active={!!d}
                  tone={long ? "warn" : null}
                  fill={d ? (d.phase === "unload" ? 1 - d.left / d.units : d.phase === "undock" ? 1 : 0) : 0}
                />
              );
            })}
          </DoorRow>
          <DoorRow
            label="Outbound"
            value={sim.doorOut}
            aside={`${CARRIERS.length} carriers`}
            asideTone={null}
            gauge={stage("doorOut", "hlineargauge", "Linear gauge of outbound door utilisation", "h-[58px]", () => doorSource(sim.doorOut, mode, "Outbound doors"))}
          >
            {outDoors.map((d) => {
              const p = proj.find((x) => waveName(x.k) === d.wave);
              const state = d.state === "loading" ? `${d.wave} ${CARRIERS[d.carrier].id} ${Math.round(d.pct)}%` : d.state === "crossdock" ? "Cross-dock" : "Idle";
              return (
                <DoorTile
                  key={d.door}
                  label={d.door}
                  sub={d.state === "idle" ? "" : CARRIERS[d.carrier].id}
                  state={state}
                  active={d.state !== "idle"}
                  tone={d.state === "loading" && p && !p.done && p.tone !== "ok" ? p.tone : null}
                  fill={d.state === "loading" ? d.pct / 100 : d.state === "crossdock" ? 0.5 : 0}
                />
              );
            })}
          </DoorRow>
          <p className="mt-1 text-xs text-dim">
            {IN_DOORS} receiving doors, {sim.heads[RECV]} receivers on dock
          </p>
        </Panel>

        <Panel
          className="lg:col-span-12"
          title="Shift vs plan"
          subtitle="Units per hour, hourly, hover for all values"
          aside={
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted lg:justify-end" aria-label="Series">
              <Key color={SERIES.recv[mode]} label="Received" />
              <Key color={SERIES.ship[mode]} label="Shipped" />
              <li className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t-2 border-dashed" style={{ borderColor: SERIES.plan[mode] }} aria-hidden="true" />
                Ship plan
              </li>
              <Key color={SERIES.ink[mode]} label="Dock-to-stock (h)" bar />
              <li className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t border-dashed border-[#e08e0b] [[data-theme=dark]_&]:border-[#f5a623]" aria-hidden="true" />
                2 h target
              </li>
            </ul>
          }
        >
          {stage("trend", "mscombidy2d", "Combination chart of units received and shipped per hour against plan with dock-to-stock time", "h-[280px]", () => trendSource(sim, mode, compact))}
        </Panel>
      </div>
    </div>
  );
}

function feed(chart: FusionChartInstance | undefined, message: string) {
  if (typeof chart?.feedData === "function") chart.feedData(message);
}

function redraw(chart: FusionChartInstance | undefined, source: object) {
  if (typeof chart?.setChartData === "function") chart.setChartData(source, "json");
}

function useCompact(): boolean {
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 639px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setCompact(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return compact;
}

function useChartsReady(): boolean {
  const [ready, setReady] = useState(() => peekFusion(PACKS) !== null);
  useEffect(() => {
    let active = true;
    loadFusion(PACKS).then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);
  return ready;
}

interface StageProps {
  ready: boolean;
  stageKey: string;
  type: string;
  label: string;
  className: string;
  name: string;
  build: () => object;
  onChart: (name: string, chart: FusionChartInstance | null, owner?: FusionChartInstance) => void;
}

function Stage({ ready, stageKey, ...props }: StageProps) {
  if (!ready) return <div className={`animate-pulse rounded-xl bg-surface2 ${props.className}`} aria-hidden="true" />;
  return <Live key={stageKey} {...props} />;
}

type ChartEvent = (event: { sender: FusionChartInstance; data?: unknown }, args?: unknown) => void;
type LiveProps = Omit<StageProps, "ready" | "stageKey"> & { events?: Record<string, ChartEvent> };

const Live = memo(
  function Live({ type, label, className, name, build, onChart, events }: LiveProps) {
    const [dataSource] = useState(build);
    const mine = useRef<FusionChartInstance | null>(null);
    const handlers = useMemo<Record<string, ChartEvent>>(
      () => ({
        ...events,
        renderComplete: (event) => {
          mine.current = event.sender;
          onChart(name, event.sender);
        },
      }),
      [events, name, onChart],
    );
    useEffect(() => {
      const slot = mine;
      return () => {
        if (slot.current) onChart(name, null, slot.current);
      };
    }, [name, onChart]);
    return (
      <div role="img" aria-label={label} className={className}>
        <FusionRender
          packs={PACKS}
          type={type}
          width="100%"
          height="100%"
          dataFormat="json"
          dataSource={dataSource}
          events={handlers}
        />
      </div>
    );
  },
  () => true,
);

function HeatStage({
  ready,
  stageKey,
  build,
  onChart,
  onPick,
}: {
  ready: boolean;
  stageKey: string;
  build: () => object;
  onChart: (name: string, chart: FusionChartInstance | null, owner?: FusionChartInstance) => void;
  onPick: (zone: number) => void;
}) {
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });
  const events = useMemo(
    () => ({
      dataplotClick: (event: { data?: unknown }, args?: unknown) => {
        const row = { ...((event.data as Record<string, unknown> | undefined) ?? {}), ...((args as Record<string, unknown> | undefined) ?? {}) };
        const id = String(row.rowId ?? row.rowid ?? row.rowLabel ?? "").replace("Zone ", "");
        const zone = ZONES.findIndex((z) => z.id === id);
        if (zone >= 0) pick.current(zone);
      },
    }),
    [],
  );
  const className = "h-[230px]";
  if (!ready) return <div className={`animate-pulse rounded-xl bg-surface2 ${className}`} aria-hidden="true" />;
  return (
    <Live
      key={stageKey}
      type="heatmap"
      name="heat"
      label="Heat map of pick load in each aisle or port as a percentage of picker capacity, by zone"
      className={className}
      build={build}
      onChart={onChart}
      events={events}
    />
  );
}

function Panel({
  title,
  subtitle,
  aside,
  className = "",
  children,
}: {
  title: string;
  subtitle: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 ${className}`} aria-label={title}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{subtitle}</p>
        </div>
        {aside}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

function Kpi({ label, value, unit, note, tone: t }: { label: string; value: string; unit: string; note: string; tone: Tone | null }) {
  return (
    <div className="border-line px-4 py-3 max-sm:even:border-l max-sm:[&:nth-child(n+3)]:border-t sm:border-l sm:px-5 sm:[&:nth-child(3n+1)]:border-l-0 sm:[&:nth-child(n+4)]:border-t lg:[&:nth-child(n)]:border-t-0 lg:[&:nth-child(n+2)]:border-l">
      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim">{label}</dt>
      <dd className={`mt-1 text-[28px] font-light leading-tight tabular-nums tracking-tight ${t ? TONE_TEXT[t] : "text-ink"}`}>
        {value}
        <span className="ml-1 text-sm text-dim">{unit}</span>
      </dd>
      <dd className={`text-xs ${t ? TONE_TEXT[t] : "text-dim"}`}>{note}</dd>
    </div>
  );
}

function DoorRow({
  label,
  value,
  aside,
  asideTone,
  gauge,
  children,
}: {
  label: string;
  value: number;
  aside: string;
  asideTone: Tone | null;
  gauge: ReactNode;
  children: ReactNode;
}) {
  const t = value >= 92 ? "warn" : null;
  return (
    <div className="mb-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-ink">
          {label} <span className={`ml-1 text-xl font-light tabular-nums ${t ? TONE_TEXT[t] : "text-ink"}`}>{Math.round(value)}%</span>
        </p>
        <p className={`text-xs ${asideTone ? TONE_TEXT[asideTone] : "text-dim"}`}>{aside}</p>
      </div>
      {gauge}
      <ul className="mt-1 grid grid-cols-5 gap-1.5 sm:grid-cols-10" aria-label={`${label} doors`}>
        {children}
      </ul>
    </div>
  );
}

function DoorTile({ label, sub, state, active, tone: t, fill }: { label: string; sub?: string; state: string; active: boolean; tone: Tone | null; fill: number }) {
  return (
    <li
      title={`${label}, ${state}`}
      aria-label={`${label} ${state}`}
      className={`relative overflow-hidden rounded-md border px-1 py-1 text-center ${
        t ? (t === "bad" ? "border-[#e5384c]/60" : "border-[#e08e0b]/60") : active ? "border-line-strong" : "border-line border-dashed"
      } ${active ? "bg-surface2" : ""}`}
    >
      <span
        className={`absolute inset-x-0 bottom-0 ${t ? TONE_DOT[t] : "bg-brand"} opacity-25`}
        style={{ height: `${Math.round(Math.min(1, Math.max(0, fill)) * 100)}%` }}
        aria-hidden="true"
      />
      <span className={`relative block font-mono text-[10px] tabular-nums ${active ? "text-ink" : "text-dim"}`}>{label}</span>
      <span className="relative block h-3 font-mono text-[9px] leading-3 text-dim">{sub ?? ""}</span>
    </li>
  );
}

function Key({ color, className, label, bar, diamond }: { color?: string; className?: string; label: string; bar?: boolean; diamond?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span
        className={`${bar ? "h-0.5 w-3" : diamond ? "size-2 rotate-45" : "size-2"} ${diamond ? "" : "rounded-sm"} ${className ?? ""}`}
        style={color ? { backgroundColor: color } : undefined}
        aria-hidden="true"
      />
      {label}
    </li>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M3 8a5 5 0 1 0 1.5-3.6" />
      <path d="M3 2.5v2.5h2.5" />
    </svg>
  );
}

function TruckIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-3.5 ${className}`} fill="currentColor" aria-hidden="true">
      <path d="M1.5 3.5h8v7h-8z" />
      <path d="M10 6h2.6l1.9 2.4v2.1H10z" />
      <circle cx="4.5" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M3.5 8h9" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M3.5 8h9M8 3.5v9" />
    </svg>
  );
}
