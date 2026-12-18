"use client";

import { memo, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CONTROL, KpiGrid, KpiTile, ScenarioButton, StatusBadge, useScenario, type Delta, type Status } from "@/components/dashboards/kit";
import { clockLabel } from "@/components/dashboards/TradingDesk.book";
import { complete, FUNCTIONS, parse, SHORTCUTS, suggest, type Command, type Suggestion } from "@/components/dashboards/TradingDesk.command";
import { compactMoney, signedMoney, STEP_MS } from "@/components/dashboards/TradingDesk.engine";
import { useDesk, useDeskRead } from "@/components/dashboards/TradingDesk.hooks";
import { bp, LABEL, num, pct, signed } from "@/components/dashboards/TradingDesk.theme";
import { CURVE_CLOSE, FX_CLOSE, INDICES, SCENARIO_S, TEN_YEAR, TWO_YEAR } from "@/components/dashboards/TradingDesk.world";

/* Header: what is happening, the clock, pause and the scenario ------------------------------- */

export const DeskHeader = memo(function DeskHeader({
  running,
  onToggle,
  onCommand,
}: {
  running: boolean;
  onToggle: () => void;
  onCommand: (c: Command) => string;
}) {
  const desk = useDesk();
  const scenario = useScenario(SCENARIO_S, STEP_MS);
  const head = useDeskRead((d) => ({ ...d.headline(), clock: clockLabel(d.clock) }), 1000);

  // The model and the button run on the same clock. If either ends first, end the other.
  const { playing, stop } = scenario;
  useEffect(() => {
    if (!playing) desk.stopScenario();
  }, [playing, desk]);

  const play = () => {
    desk.startScenario();
    scenario.play();
  };
  const halt = () => {
    desk.stopScenario();
    stop();
  };

  return (
    <section aria-label="Desk status" className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <StatusBadge status={head.status} className="mt-1" />
          <div className="min-w-0">
            <p className="text-lg font-semibold tracking-tight text-ink" aria-live="polite">
              {head.title}
            </p>
            <p className="mt-0.5 text-sm text-muted">{head.detail}</p>
            <p className={cn(LABEL, "mt-1.5")}>
              Simulated session, ten times real speed <span className="ml-2 text-ink tabular-nums">{head.clock}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onToggle} aria-pressed={!running} disabled={playing} className={CONTROL}>
            <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
              {running ? (
                <>
                  <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
                  <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
                </>
              ) : (
                <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
              )}
            </svg>
            {running ? "Pause feed" : "Resume feed"}
          </button>
          <ScenarioButton playing={playing} progress={scenario.progress} duration={SCENARIO_S} onPlay={play} onStop={halt} label="Play rate shock" />
        </div>
      </div>
      <CommandBar onCommand={onCommand} />
    </section>
  );
});

/* Command bar ------------------------------------------------------------------------------ */

const CommandBar = memo(function CommandBar({ onCommand }: { onCommand: (c: Command) => string }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const list = open ? suggest(text) : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const run = (value: string) => {
    const parsed = parse(value);
    if (!parsed) return;
    if (!parsed.ok) {
      setMessage({ ok: false, text: `No ticker or function called ${parsed.token}` });
      return;
    }
    setMessage({ ok: true, text: onCommand(parsed.command) });
    setText("");
    setOpen(false);
  };

  const choose = (s: Suggestion) => run(complete(text, s));

  return (
    <div className="mt-3 border-t border-line pt-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor={`${listId}-input`} className="sr-only">
            Command
          </label>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-sm text-brand [[data-theme=dark]_&]:text-[#a08bff]">
            &gt;
          </span>
          <input
            ref={input}
            id={`${listId}-input`}
            type="text"
            role="combobox"
            aria-expanded={list.length > 0}
            aria-controls={`${listId}-list`}
            aria-autocomplete="list"
            aria-activedescendant={list.length ? `${listId}-${list[Math.min(active, list.length - 1)].id}` : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder="Type a ticker or a function"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && list.length) {
                e.preventDefault();
                setActive((a) => (a + 1) % list.length);
              } else if (e.key === "ArrowUp" && list.length) {
                e.preventDefault();
                setActive((a) => (a - 1 + list.length) % list.length);
              } else if (e.key === "Enter") {
                e.preventDefault();
                const pick = list[Math.min(active, list.length - 1)];
                const words = text.trim().split(/\s+/);
                const exact = pick && pick.insert === words[words.length - 1].toUpperCase();
                if (pick && !exact) choose(pick);
                else run(text);
              } else if (e.key === "Escape") {
                setOpen(false);
                if (!open) setText("");
              }
            }}
            className="h-10 w-full rounded-lg border border-line bg-surface2/60 pl-8 pr-12 font-mono text-sm uppercase tracking-wide text-ink placeholder:normal-case placeholder:tracking-normal placeholder:text-dim focus:border-brand focus:outline-none"
          />
          <kbd aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 my-auto hidden h-5 items-center rounded border border-line px-1.5 font-mono text-[11px] text-dim sm:flex">
            /
          </kbd>
          {list.length > 0 && (
            <ul id={`${listId}-list`} role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg">
              {list.map((s, i) => (
                <li
                  key={s.id}
                  id={`${listId}-${s.id}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    choose(s);
                  }}
                  onPointerEnter={() => setActive(i)}
                  className={cn("flex cursor-pointer items-baseline gap-3 px-3 py-1.5 text-sm", i === active ? "bg-surface2 text-ink" : "text-muted")}
                >
                  <span className="w-16 shrink-0 font-mono text-xs font-semibold text-ink">{s.code}</span>
                  <span className="truncate">{s.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div role="group" aria-label="Shortcuts" className="flex flex-wrap gap-1.5">
          {SHORTCUTS.map((code) => {
            const f = FUNCTIONS.find((x) => x.code === code);
            if (!f) return null;
            return (
              <button
                key={code}
                type="button"
                onClick={() => run(code)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2 text-xs text-muted transition hover:border-line-strong hover:text-ink"
              >
                <span className="font-mono text-[11px] font-semibold text-ink">{code}</span>
                <span className="hidden sm:inline lg:hidden xl:inline">{f.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className={cn("mt-1.5 min-h-4 text-xs", message?.ok === false ? "text-[#bb1f35] [[data-theme=dark]_&]:text-[#ff5d6c]" : "text-dim")} role="status">
        {message?.text}
      </p>
    </div>
  );
});

/* Cross-asset strip ------------------------------------------------------------------------- */

interface KpiRead {
  eq: number;
  vix: number;
  vixOpen: number;
  y2: number;
  y10: number;
  eur: number;
  pnl: number;
  var95: number;
  path: { eq: number[]; vix: number[]; y2: number[]; y10: number[]; eur: number[]; pnl: number[] };
}

const dir = (v: number): Delta["direction"] => (v > 0 ? "up" : v < 0 ? "down" : "flat");

/** A KPI tile that skips rendering when nothing it shows has changed. */
const Tile = memo(
  KpiTile,
  (a, b) =>
    a.value === b.value &&
    a.unit === b.unit &&
    a.status === b.status &&
    a.note === b.note &&
    a.spark === b.spark &&
    a.delta?.text === b.delta?.text &&
    a.delta?.direction === b.delta?.direction &&
    a.delta?.good === b.delta?.good,
);

export const Kpis = memo(function Kpis() {
  const k = useDeskRead<KpiRead>(
    (d) => {
      const r = d.risk();
      const p = d.kpiPath;
      return {
        eq: d.indexLevel(0),
        vix: d.vix,
        vixOpen: d.vixOpen,
        y2: d.yieldAt(TWO_YEAR),
        y10: d.yieldAt(TEN_YEAR),
        eur: d.fxRates()[1],
        pnl: r.dayPnl,
        var95: r.var95,
        path: p,
      };
    },
    1000,
  );
  const eqChg = k.eq / INDICES[0].close - 1;
  const y2Chg = (k.y2 - CURVE_CLOSE[TWO_YEAR]) * 100;
  const y10Chg = (k.y10 - CURVE_CLOSE[TEN_YEAR]) * 100;
  const eurChg = k.eur / FX_CLOSE.EUR - 1;
  const vixChg = k.vix - k.vixOpen;
  const eqStatus: Status = eqChg <= -0.025 ? "critical" : eqChg <= -0.015 ? "watch" : "normal";
  const vixStatus: Status = k.vix >= 25 ? "critical" : k.vix >= 20 ? "watch" : "normal";
  const y2Status: Status = y2Chg >= 30 ? "critical" : y2Chg >= 15 ? "watch" : "normal";
  const y10Status: Status = y10Chg >= 15 ? "watch" : "normal";
  const pnlStatus: Status = k.pnl <= -600_000 ? "critical" : k.pnl <= -300_000 ? "watch" : "normal";

  return (
    <KpiGrid count={6} className="lg:grid-cols-6">
      <Tile label="US large cap" value={num(k.eq)} delta={{ text: pct(eqChg, true, 2), direction: dir(eqChg), good: eqChg > 0 }} spark={k.path.eq} status={eqStatus} />
      <Tile label="Vol index" value={k.vix.toFixed(1)} delta={{ text: signed(vixChg, 1), direction: dir(vixChg), good: vixChg < 0 }} spark={k.path.vix} status={vixStatus} />
      <Tile label="2-year yield" value={k.y2.toFixed(2)} unit="%" delta={{ text: bp(y2Chg), direction: dir(Math.round(y2Chg)) }} spark={k.path.y2} status={y2Status} />
      <Tile label="10-year yield" value={k.y10.toFixed(2)} unit="%" delta={{ text: bp(y10Chg), direction: dir(Math.round(y10Chg)) }} spark={k.path.y10} status={y10Status} />
      <Tile label="EUR/USD" value={k.eur.toFixed(4)} delta={{ text: pct(eurChg, true, 2), direction: dir(eurChg) }} spark={k.path.eur} />
      <Tile label="Desk P&L" value={signedMoney(k.pnl)} spark={k.path.pnl} status={pnlStatus} note={`Today, VaR ${compactMoney(k.var95)}`} />
    </KpiGrid>
  );
});
