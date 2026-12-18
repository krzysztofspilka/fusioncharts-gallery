"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { StatusIcon, useChartsReady, type MapInstance, type Status } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import type { Pack } from "@/lib/catalog";
import type { FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { inkOf } from "./SalesTerritories.charts";
import { CAPACITY, TERRITORIES, bandText, fmtM, hoursText, ACCOUNTS, type Band, type Entry, type Metrics, type TerritoryStat } from "./SalesTerritories.sim";

export const LABEL = "font-mono text-[11px] uppercase tracking-[0.12em] text-dim";
export const SELECT =
  "h-9 max-w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand";

const MAP_PACKS: Pack[] = ["maps"];

/* The map: FusionMaps with a pixel height, kept mounted and fed through `setJSONData`. ------------- */

export const MapChart = memo(
  function MapChart({ alias, label, height, build, onReady, events }: { alias: string; label: string; height: number; build: () => object; onReady: (chart: MapInstance) => void; events?: FusionRenderProps["events"] }) {
    const ready = useChartsReady(MAP_PACKS, alias);
    if (!ready) return <div className="animate-pulse rounded-xl bg-surface2" style={{ height }} aria-hidden="true" />;
    return <MountedMap alias={alias} label={label} height={height} build={build} onReady={onReady} events={events} />;
  },
  (a, b) => a.alias === b.alias && a.height === b.height && a.label === b.label,
);

function MountedMap({ alias, label, height, build, onReady, events }: { alias: string; label: string; height: number; build: () => object; onReady: (chart: MapInstance) => void; events?: FusionRenderProps["events"] }) {
  const [dataSource] = useState(build);
  const latest = useRef(onReady);
  useEffect(() => {
    latest.current = onReady;
  });
  return (
    <div role="group" aria-label={label} style={{ height }}>
      <FusionRender
        packs={MAP_PACKS}
        map={alias}
        type={`maps/${alias}`}
        width="100%"
        height={height}
        dataFormat="json"
        dataSource={dataSource}
        events={events}
        onRender={(chart) => {
          let drawn = false;
          chart.addEventListener?.("renderComplete", () => {
            if (drawn) return;
            drawn = true;
            setTimeout(() => latest.current(chart as MapInstance), 0);
          });
        }}
      />
    </div>
  );
}

/* Small glyphs ---------------------------------------------------------------------------------------- */

export function PersonIcon({ color, size = 16, ring }: { color: string; size?: number; ring?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="10.6" fill={color} stroke={ring ?? "currentColor"} strokeOpacity={ring ? 1 : 0.25} strokeWidth="1.6" />
      <circle cx="12" cy="9.3" r="3.3" fill="#0c0b14" />
      <path d="M6.3 17.9c.7-3 3-4.6 5.7-4.6s5 1.6 5.7 4.6Z" fill="#0c0b14" />
    </svg>
  );
}

const BAND_STATUS: Record<Band, Status> = { in: "normal", over: "critical", under: "watch", empty: "offline" };
export const bandStatus = (b: Band) => BAND_STATUS[b];

/* The rep picker, which is also the map's legend ------------------------------------------------------- */

export function RepPicker({ metrics, selected, onSelect, mode, onAdd, canAdd }: { metrics: Metrics; selected: number; onSelect: (t: number) => void; mode: ChartMode; onAdd: () => void; canAdd: boolean }) {
  return (
    <div role="radiogroup" aria-label="Rep to assign states to" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {metrics.stats.map((s) => {
        const def = TERRITORIES[s.t];
        const on = s.t === selected;
        return (
          <button
            key={def.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onSelect(s.t)}
            className={cn("flex min-w-0 items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left transition", on ? "border-line-strong bg-surface2" : "border-line/60 hover:bg-surface2/60")}
          >
            <span className="size-3.5 shrink-0 rounded-[4px]" style={{ backgroundColor: def.fill[mode], boxShadow: on ? `0 0 0 2px ${inkOf(s.t, mode)}` : undefined }} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-medium text-ink">{def.rep}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted">{s.units.length ? fmtM(s.potential, 0) : ""}</span>
              </span>
              <span className="flex items-center justify-between gap-2 text-xs text-muted">
                <span className="truncate">{def.name}</span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <StatusIcon status={bandStatus(s.band)} className="size-3" />
                  {bandText(s.off, s.band)}
                </span>
              </span>
            </span>
          </button>
        );
      })}
      {canAdd && (
        <button type="button" onClick={onAdd} className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong px-2.5 text-xs font-medium text-ink transition hover:bg-surface2">
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          Hire a ninth rep
        </button>
      )}
    </div>
  );
}

/* The map key -------------------------------------------------------------------------------------------- */

function Key({ children, label }: { children: ReactNode; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5 text-xs text-muted">
      {children}
      {label}
    </li>
  );
}

export function MapKey({ mode, split }: { mode: ChartMode; split: boolean }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Map key">
      <Key label="Rep's home base">
        <PersonIcon color={inkOf(0, mode)} size={16} />
      </Key>
      <Key label="Key account, sized by revenue">
        <svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true">
          <circle cx="4" cy="7" r="2.6" fill="currentColor" fillOpacity="0.5" stroke="currentColor" />
          <circle cx="17" cy="7" r="6" fill="currentColor" fillOpacity="0.5" stroke="currentColor" />
        </svg>
      </Key>
      <Key label="Drive to the farthest account">
        <svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true">
          <path d="M1 5H25" stroke="currentColor" strokeWidth="1.4" strokeDasharray="4 3" />
        </svg>
      </Key>
      {split && (
        <Key label="State split by county">
          <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 2.2A7.8 7.8 0 0 0 10 17.8Z" fill={inkOf(2, mode)} />
            <path d="M10 2.2A7.8 7.8 0 0 1 10 17.8Z" fill={inkOf(3, mode)} />
          </svg>
        </Key>
      )}
    </ul>
  );
}

/* Change log ----------------------------------------------------------------------------------------- */

export function ChangeLog({ history, pos, onJump }: { history: Entry[]; pos: number; onJump: (i: number) => void }) {
  const list = history.map((e, i) => ({ e, i })).reverse();
  return (
    <ol className="space-y-1.5" aria-label="Plan history, newest first">
      {list.map(({ e, i }) => {
        const prev = i > 0 ? history[i - 1].score : e.score;
        const delta = e.score - prev;
        const ahead = i > pos;
        return (
          <li key={i}>
            <button
              type="button"
              onClick={() => onJump(i)}
              aria-current={i === pos ? "step" : undefined}
              className={cn(
                "block w-full rounded-lg border-l-2 px-3 py-2 text-left transition hover:bg-surface2",
                i === pos ? "border-brand bg-surface2" : "border-line bg-surface2/40",
                ahead && "opacity-60",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-ink">{e.title}</span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-dim">{i === 0 ? "Start" : `Edit ${i}`}</span>
              </span>
              <span className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted">
                <span className="min-w-0 truncate">{e.detail}</span>
                {i > 0 && delta !== 0 && (
                  <span className={cn("inline-flex shrink-0 items-center gap-1 tabular-nums", delta > 0 ? "text-[#0f7a47] [[data-theme=dark]_&]:text-[#3dd68c]" : "text-[#bb1f35] [[data-theme=dark]_&]:text-[#ff5d6c]")}>
                    <span aria-hidden="true">{delta > 0 ? "▲" : "▼"}</span>
                    {delta > 0 ? "+" : ""}
                    {delta}
                  </span>
                )}
              </span>
              {ahead && <span className="sr-only">Ahead of the playhead</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/* The assignment table ------------------------------------------------------------------------------- */

export function TerritoryTable({ metrics, mode, states }: { metrics: Metrics; mode: ChartMode; states: (s: TerritoryStat) => ReactNode }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Territories, one row each">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-line">
            {["Territory", "States", "Potential", "Against target", "Key accounts", "Visits a month", "Farthest account"].map((h) => (
              <th key={h} scope="col" className={cn(LABEL, "px-2 py-2 font-normal")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metrics.stats.map((s) => {
            const def = TERRITORIES[s.t];
            const far = s.farthest ? ACCOUNTS[s.farthest.account] : null;
            return (
              <tr key={def.id} className="border-b border-line last:border-b-0">
                <th scope="row" className="px-2 py-2 font-normal">
                  <span className="flex items-center gap-2">
                    <span className="size-3 shrink-0 rounded-[3px]" style={{ backgroundColor: def.fill[mode] }} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">{def.name}</span>
                      <span className="block text-xs text-muted">{def.rep}</span>
                    </span>
                  </span>
                </th>
                <td className="max-w-[320px] px-2 py-2">
                  <div className="flex flex-wrap gap-1">{s.units.length ? states(s) : <span className="text-xs text-muted">None yet</span>}</div>
                </td>
                <td className="px-2 py-2 tabular-nums text-ink">{s.units.length ? fmtM(s.potential) : "None"}</td>
                <td className="px-2 py-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink">
                    <StatusIcon status={bandStatus(s.band)} />
                    {bandText(s.off, s.band)}
                  </span>
                </td>
                <td className="px-2 py-2 tabular-nums text-ink">{s.accounts}</td>
                <td className="px-2 py-2 tabular-nums text-ink">
                  <span className="inline-flex items-center gap-1.5">
                    {Math.round(s.visits)}
                    {s.visits > CAPACITY && (
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <StatusIcon status="critical" className="size-3" />
                        over capacity
                      </span>
                    )}
                  </span>
                </td>
                <td className="px-2 py-2 text-xs text-muted">{far && s.farthest ? `${far.city}, ${hoursText(s.farthest.hours)}` : "None"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
