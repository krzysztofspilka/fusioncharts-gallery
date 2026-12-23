import { memo, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CONTROL, KpiGrid, KpiTile, ScenarioButton, StatusBar, useScenario, type Delta, type Status } from "@/components/dashboards/kit";
import { clockLabel } from "@/components/dashboards/TradingDesk.book";
import { complete, parse, suggest, type Command, type Suggestion } from "@/components/dashboards/TradingDesk.command";
import { compactMoney, shortDate, signedMoney, STEP_MS } from "@/components/dashboards/TradingDesk.engine";
import { useDesk, useDeskRead } from "@/components/dashboards/TradingDesk.hooks";
import { bp, pct } from "@/components/dashboards/TradingDesk.theme";
import { SCENARIO_S } from "@/components/dashboards/TradingDesk.world";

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
  const head = useDeskRead((d) => ({ ...d.headline(), clock: `${shortDate(d.date)} ${clockLabel(d.clock).slice(0, 5)}` }), 1000);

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
    <StatusBar status={head.status} title={head.title} detail={head.detail} meta={head.clock} label="Desk status">
      <CommandBar onCommand={onCommand} />
      {/* The feed can't pause during the scenario, so the button gives way to the scenario's longer Stop label. */}
      {!playing && (
        <button type="button" onClick={onToggle} aria-pressed={!running} aria-label={running ? "Pause the feed" : "Resume the feed"} className={CONTROL}>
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
          {running ? "Pause" : "Resume"}
        </button>
      )}
      <ScenarioButton playing={playing} progress={scenario.progress} duration={SCENARIO_S} onPlay={play} onStop={halt} label="Replay 14:00" />
    </StatusBar>
  );
});

/* Command bar ------------------------------------------------------------------------------ */

const CommandBar = memo(function CommandBar({ onCommand }: { onCommand: (c: Command) => string }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  // A command's answer shows under the input for a few seconds, then gets out of the way.
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => setMessage(null), 4000);
    return () => window.clearTimeout(id);
  }, [message]);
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
      setMessage({ ok: false, text: `No instrument or function called ${parsed.token}` });
      return;
    }
    setMessage({ ok: true, text: onCommand(parsed.command) });
    setText("");
    setOpen(false);
  };

  const choose = (s: Suggestion) => run(complete(text, s));

  return (
    <div className="relative w-full sm:w-48 min-[1400px]:w-60">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Command
      </label>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-sm text-brand dark:text-[#a08bff]">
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
        aria-describedby={`${listId}-status`}
        autoComplete="off"
        spellCheck={false}
        placeholder="Code or function"
        title="Type an instrument or a function. Press / to jump here."
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setActive(0);
          setMessage(null);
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
        className={cn(CONTROL, "w-full cursor-text pl-8 font-mono uppercase placeholder:normal-case placeholder:text-dim", message?.ok === false && "border-[#bb1f35] dark:border-[#ff5d6c]")}
      />
      {list.length > 0 && (
        <ul id={`${listId}-list`} role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-full z-20 mt-1 min-w-60 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg">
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
              <span className="w-[4.5rem] shrink-0 font-mono text-xs font-semibold text-ink">{s.code}</span>
              <span className="truncate">{s.label}</span>
            </li>
          ))}
        </ul>
      )}
      <p
        id={`${listId}-status`}
        role="status"
        className={cn(
          "absolute left-0 top-full z-10 mt-1 whitespace-nowrap rounded-md border border-line bg-surface px-2 py-1 text-xs",
          message?.ok === false ? "text-[#bb1f35] dark:text-[#ff5d6c]" : "text-muted",
          (!message || list.length > 0) && "sr-only",
        )}
      >
        {message?.text}
      </p>
    </div>
  );
});

/* Cross-asset strip ------------------------------------------------------------------------- */

interface KpiRead {
  y2: Pair;
  y10: Pair;
  eur: Pair;
  brent: Pair;
  pnl: number;
  var95: number;
  path: { y2: number[]; y10: number[]; eur: number[]; brent: number[]; pnl: number[] };
}

type Pair = { last: number; prev: number };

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
      const q = (s: string) => {
        const x = d.quote(s);
        return { last: x.last, prev: x.prevClose };
      };
      return { y2: q("UST2Y"), y10: q("UST10Y"), eur: q("EURUSD"), brent: q("BRENT"), pnl: r.dayPnl, var95: r.var95, path: d.kpiPath };
    },
    1000,
  );
  const y2Chg = (k.y2.last - k.y2.prev) * 100;
  const y10Chg = (k.y10.last - k.y10.prev) * 100;
  const eurChg = k.eur.last / k.eur.prev - 1;
  const oilChg = k.brent.last / k.brent.prev - 1;
  const y2Status: Status = Math.abs(y2Chg) >= 15 ? "critical" : Math.abs(y2Chg) >= 8 ? "watch" : "normal";
  const eurStatus: Status = Math.abs(eurChg) >= 0.012 ? "critical" : Math.abs(eurChg) >= 0.006 ? "watch" : "normal";
  const oilStatus: Status = Math.abs(oilChg) >= 0.06 ? "critical" : Math.abs(oilChg) >= 0.03 ? "watch" : "normal";
  const pnlStatus: Status = k.pnl <= -600_000 ? "critical" : k.pnl <= -300_000 ? "watch" : "normal";

  return (
    <KpiGrid count={5} oneRow>
      <Tile label="2-year yield" value={k.y2.last.toFixed(2)} unit="%" delta={{ text: bp(y2Chg), direction: dir(Math.round(y2Chg)) }} spark={k.path.y2} status={y2Status} />
      <Tile label="10-year yield" value={k.y10.last.toFixed(2)} unit="%" delta={{ text: bp(y10Chg), direction: dir(Math.round(y10Chg)) }} spark={k.path.y10} />
      <Tile label="EUR/USD" value={k.eur.last.toFixed(4)} delta={{ text: pct(eurChg, true, 2), direction: dir(eurChg) }} spark={k.path.eur} status={eurStatus} />
      <Tile label="Brent" value={`$${k.brent.last.toFixed(2)}`} delta={{ text: pct(oilChg, true, 2), direction: dir(oilChg) }} spark={k.path.brent} status={oilStatus} />
      <Tile label="Desk P&L" value={signedMoney(k.pnl)} spark={k.path.pnl} status={pnlStatus} note={`Simulated, VaR ${compactMoney(k.var95)}`} />
    </KpiGrid>
  );
});
