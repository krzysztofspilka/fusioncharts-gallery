import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { alive, LiveChart, Panel, StatusBadge } from "@/components/dashboards/kit";
import { curveSource, MAP_RANGE, mapSource, type MapTile } from "@/components/dashboards/TradingDesk.charts";
import { closeAt, DATES, GROUPS, SECURITIES, security, TEN_YEAR, TWO_YEAR } from "@/components/dashboards/TradingDesk.data";
import { shortDate, type Desk } from "@/components/dashboards/TradingDesk.engine";
import { Key, useDesk, useDeskRead, useHover, usePhasedTick } from "@/components/dashboards/TradingDesk.hooks";
import { bp, COLORS, dirClass, pct } from "@/components/dashboards/TradingDesk.theme";

const TREE: Pack[] = ["treemap"];
const CHARTS: Pack[] = ["charts"];

/* Market map ----------------------------------------------------------------------------- */

function tilesOf(d: Desk): MapTile[] {
  return d.quotes().map((q, i) => ({ security: SECURITIES[i], last: q.last, change: q.change, move: q.move }));
}
const mapKey = (d: Desk) => d.quotes().map((q) => Math.round(q.move * 10)).join(",");

/** Finds an instrument in whatever a FusionCharts event carries: tiles are labelled by their screen label. */
function symbolIn(args: unknown): string | null {
  if (!args || typeof args !== "object") return null;
  for (const v of Object.values(args as Record<string, unknown>)) {
    if (typeof v !== "string") continue;
    const hit = SECURITIES.find((s) => v === s.label || v.startsWith(`${s.label}{br}`) || v.startsWith(`${s.label}<br`) || v.startsWith(`${s.label}\n`));
    if (hit) return hit.symbol;
  }
  return null;
}

export const SectorMap = memo(function SectorMap({ symbol, mode, narrow, onPick }: { symbol: string; mode: ChartMode; narrow: boolean; onPick: (s: string) => void }) {
  const desk = useDesk();
  const chart = useRef<FusionChartInstance | null>(null);
  const shown = useRef("");
  const [hover, hovering] = useHover();
  const view = useRef({ symbol, mode, narrow });
  const c = COLORS[mode];

  const draw = useCallback(
    (force: boolean) => {
      const ch = chart.current;
      if (!alive(ch) || hovering.current) return;
      const v = view.current;
      const k = `${mapKey(desk)}|${v.symbol}|${v.mode}|${v.narrow}`;
      if (!force && k === shown.current) return;
      shown.current = k;
      ch.setJSONData(mapSource(tilesOf(desk), GROUPS, v.symbol, v.mode, v.narrow));
    },
    [desk, hovering],
  );

  // The map stays mounted: a remounted treemap can throw from a delayed job. Theme, size and selection restyle it in place.
  useEffect(() => {
    view.current = { symbol, mode, narrow };
    draw(false);
  }, [symbol, mode, narrow, draw]);
  usePhasedTick(() => draw(false), 4000, 500);

  const build = () => {
    shown.current = `${mapKey(desk)}|${symbol}|${mode}|${narrow}`;
    return mapSource(tilesOf(desk), GROUPS, symbol, mode, narrow);
  };
  const onReady = useCallback((ch: FusionChartInstance) => {
    chart.current = ch;
  }, []);
  const events = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataplotClick: (_e, args) => {
        const s = symbolIn(args);
        if (s) onPick(s);
      },
      // A click selects a security. It should not zoom the map into a sector.
      beforeDrillDown: (e) => (e as unknown as { preventDefault?: () => void }).preventDefault?.(),
    }),
    [onPick],
  );

  return (
    <Panel title="Market map" subtitle="Colored by today's move against a usual day" className="h-full">
      {/* The treemap keeps an empty band for its drill-down toolbar and the root title. Neither is used here, so it is cropped. */}
      <div {...hover} className="overflow-hidden">
        <LiveChart
          packs={TREE}
          type="treemap"
          label="Treemap of the desk's instruments grouped by asset class and colored by today's move against a usual day. Select a tile to open that instrument"
          className="-mt-[64px] h-[440px] sm:h-[400px]"
          version="map"
          build={build}
          onReady={onReady}
          events={events}
          interactive
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-note text-muted">
        <span className="tabular-nums">Down {MAP_RANGE}× usual</span>
        <span aria-hidden="true" className="h-2 w-28 rounded-sm" style={{ background: `linear-gradient(90deg, ${c.heatLow}, ${c.heatMid}, ${c.heatHigh})` }} />
        <span className="tabular-nums">Up {MAP_RANGE}× usual</span>
        <span className="ml-auto">Select a tile to open it</span>
      </div>
    </Panel>
  );
});

/* Daily closes ------------------------------------------------------------------------------ */

const CLOSE_COLS = ["UST2Y", "UST10Y", "EURUSD", "BRENT"];

/** The last real closes before the replayed day, as the sources published them. */
export const DailyCloses = memo(function DailyCloses() {
  const today = useDeskRead((d) => d.day, 2000, (d) => d.day, "", 500);
  const days = Array.from({ length: 7 }, (_, k) => today - 7 + k).filter((d) => d > 0);
  return (
    <Panel title="Daily closes" subtitle="Real, as published" className="h-full">
      <div className="overflow-x-auto" role="region" aria-label="Table of daily closes" tabIndex={0}>
        <table className="w-full font-mono text-note tabular-nums">
          <thead>
            <tr className="font-sans text-note text-muted">
              <th scope="col" className="py-1.5 pl-2 text-left font-normal">
                Day
              </th>
              {CLOSE_COLS.map((c) => (
                <th key={c} scope="col" className="py-1.5 pr-2 text-right font-normal">
                  {security(c).label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days
              .slice()
              .reverse()
              .map((d) => (
                <tr key={d} className="border-t border-line">
                  <th scope="row" className="py-1.5 pl-2 text-left font-normal text-muted">
                    {shortDate(DATES[d])}
                  </th>
                  {CLOSE_COLS.map((c) => {
                    const s = security(c);
                    const v = closeAt(c, d);
                    const chg = s.kind === "yield" ? (v - closeAt(c, d - 1)) * 100 : v / closeAt(c, d - 1) - 1;
                    return (
                      <td key={c} className="py-1.5 pr-2 text-right text-ink">
                        {v.toFixed(s.digits)}
                        <span className={cn("block text-xs", dirClass(chg))}>{s.kind === "yield" ? bp(chg) : pct(chg, true, 1)}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
});

/* Fed decisions ----------------------------------------------------------------------------- */

export const Calendar = memo(function Calendar() {
  const rows = useDeskRead((d) => d.calendar(), 1000, (d) => `${d.epoch}|${d.decided}|${Math.floor(d.clock / 60)}`, "", 500);
  return (
    <Panel title="Fed decisions" subtitle="This year, target range" className="h-full">
      <div className="grid grid-cols-[3.8rem_minmax(0,1fr)_6.4rem] gap-1.5 px-2 text-note text-muted">
        <span>Day</span>
        <span>Decision</span>
        <span className="text-right">Range</span>
      </div>
      <ol className="mt-1 space-y-px">
        {rows.map((r) => {
          const due = r.state === "next" || r.state === "later";
          return (
            <li
              key={r.id}
              className={cn(
                "grid min-h-8 grid-cols-[3.8rem_minmax(0,1fr)_6.4rem] items-center gap-1.5 rounded-md px-2 py-1 text-sm",
                r.state === "next" && "bg-brand/10",
                r.state === "now" && "bg-[#e5384c]/10 dark:bg-[#ff5d6c]/12",
              )}
            >
              <span className={cn("font-mono tabular-nums", r.state === "done" ? "text-dim" : "text-ink")}>{r.time}</span>
              <span className="flex min-w-0 items-center gap-1.5">
                <span className={cn("truncate", due ? "text-muted" : r.change === "Hold" ? "text-muted" : "font-medium text-ink")}>{due ? (r.actual ? `Due in ${r.actual}` : "Due") : r.name}</span>
                {r.state === "now" && <StatusBadge status="watch" label="Today" className="py-0" />}
              </span>
              <span className={cn("text-right font-mono tabular-nums", due ? "text-dim" : "text-ink")}>{due ? "–" : r.range}</span>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
});

/* Yield curve ------------------------------------------------------------------------------- */

export const YieldCurve = memo(function YieldCurve({ mode, narrow }: { mode: ChartMode; narrow: boolean }) {
  const desk = useDesk();
  const chart = useRef<FusionChartInstance | null>(null);
  const shown = useRef("");
  const [hover, hovering] = useHover();
  const key = (d: Desk) =>
    d
      .curve()
      .map((v) => Math.round(v * 100))
      .join(",");
  const now = useDeskRead((d) => d.curve(), 2000, key, "", 500);
  const c = COLORS[mode];

  const build = () => {
    shown.current = key(desk);
    return curveSource(desk.curve(), desk.curveMonth(), mode, narrow);
  };
  const onReady = useCallback((ch: FusionChartInstance) => {
    chart.current = ch;
  }, []);
  usePhasedTick(() => {
    const ch = chart.current;
    if (!alive(ch) || hovering.current) return;
    const k = key(desk);
    if (k === shown.current) return;
    shown.current = k;
    ch.setJSONData(curveSource(desk.curve(), desk.curveMonth(), mode, narrow));
  }, 2000, 500);

  const y2 = now[TWO_YEAR];
  const y10 = now[TEN_YEAR];
  const spread = (y10 - y2) * 100;
  return (
    <Panel title="Yield curve" subtitle="Treasury, today against a month ago" className="h-full" value={bp(spread).replace("+", "")} unit="2s10s">
      <div {...hover}>
        <LiveChart
          packs={CHARTS}
          type="mscombidy2d"
          label="US Treasury par yield curve from three months to thirty years, today on its way to the real close, against the real curve a month earlier, with the change in basis points as columns"
          className="h-[280px]"
          version={`${mode}-${narrow ? "n" : "w"}`}
          build={build}
          onReady={onReady}
        />
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-note text-muted" aria-label="Curve key">
        <Key color={c.today} label="Today" />
        <Key color={c.month} label="A month ago" dashed />
        <Key color={c.change} label="Change, bp" square />
      </ul>
    </Panel>
  );
});

