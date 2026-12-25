import type { ReactNode } from "react";
import { CONTROL, LiveChart, Segmented, StatusBadge } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { inLink, LINKS, SHOPS, STATIONS, type Now, type Run } from "@/components/dashboards/EvFactory.sim";
import { chargeColor, fillColor } from "@/components/dashboards/EvFactory.charts";
import { INK } from "@/components/dashboards/EvFactory.map";
import { COOLANT_LIMIT, fillHistory, HOUSING_LIMIT, linksOf, STATE_STATUS, STATE_WORD, stationStory, type CarRecord } from "@/components/dashboards/EvFactory.view";

const CHARTS: Pack[] = ["charts"];
const WIDGETS: Pack[] = ["widgets"];

export type Reg = (name: string) => { onChart: () => void; onReady: (chart: FusionChartInstance) => void };

/* Chart keys ----------------------------------------------------------------------------------- */

export function Keys({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-5 text-muted", className)} aria-label={label}>
      {children}
    </ul>
  );
}

export function Key({ color, label, dashed = false, tint }: { color: string; label: string; dashed?: boolean; tint?: string }) {
  return (
    <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {dashed ? (
        <span className="w-4 border-t-2 border-dashed" style={{ borderColor: color }} aria-hidden="true" />
      ) : (
        <span className="size-3 rounded-[3px] border-[1.5px]" style={{ background: tint ?? color, borderColor: color }} aria-hidden="true" />
      )}
      {label}
    </li>
  );
}

function Fact({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] leading-5 text-muted">{label}</dt>
      <dd className="whitespace-nowrap text-base font-medium leading-6 tabular-nums text-ink">
        {value}
        {unit && <span className="ml-1 text-[13px] font-normal text-muted">{unit}</span>}
      </dd>
    </div>
  );
}

/* One station ---------------------------------------------------------------------------------- */

export function StationStory({
  run,
  t,
  station,
  now,
  lost,
  crew,
  mode,
  version,
  times,
  build,
  reg,
  onPick,
  onCrew,
}: {
  run: Run;
  t: number;
  station: number;
  now: Now;
  lost: number;
  crew: number | null;
  mode: ChartMode;
  version: string;
  times: string[];
  build: () => object;
  reg: Reg;
  onPick: (m: number) => void;
  onCrew: (m: number | null) => void;
}) {
  const { before, after } = linksOf(station);
  const series = fillHistory(run, station, t).series;
  const here = crew === station;
  const count = (l: number) => `${inLink(run, l, t)} of ${LINKS[l].cap}`;
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="min-w-0">
          <span className="sr-only">Station</span>
          <select className={cn(CONTROL, "max-w-full")} value={String(station)} onChange={(e) => onPick(Number(e.target.value))}>
            {SHOPS.map((shop, s) => (
              <optgroup key={shop} label={shop}>
                {STATIONS.map((x, m) =>
                  x.shop === s ? (
                    <option key={x.name} value={m}>
                      {x.name}
                    </option>
                  ) : null,
                )}
              </optgroup>
            ))}
          </select>
        </label>
        <StatusBadge status={STATE_STATUS[now.state]} label={STATE_WORD[now.state]} />
      </div>
      <p className="min-h-10 text-sm leading-5 text-ink">{stationStory(station, now, t)}</p>
      <dl className="grid grid-cols-3 gap-2">
        <Fact label="Cars lost" value={String(lost)} />
        <Fact label="Before it" value={before.length ? count(before[0]) : "Parts"} />
        <Fact label="After it" value={after >= 0 ? count(after) : "Done"} />
      </dl>
      <div>
        <LiveChart
          packs={CHARTS}
          type="msline"
          label={`Line chart of how full the buffers before and after ${STATIONS[station].name} were over the last two hours, from ${times[0] ?? ""}`}
          className="h-[200px] w-full"
          version={version}
          build={build}
          {...reg("fill")}
        />
        <Keys label="Buffer key" className="mt-2">
          {series.map((s) => (
            <Key key={s.label} color={fillColor(s.label, mode)} label={s.label} />
          ))}
        </Keys>
      </div>
      <button
        type="button"
        onClick={() => onCrew(here ? null : station)}
        className={cn(CONTROL, "mt-auto justify-center", here ? "border-brand2 bg-control-selected" : now.state === "stopped" && "border-brand bg-brand font-semibold text-white hover:border-brand2 hover:bg-brand")}
        aria-pressed={here}
      >
        {here ? "Call the crew back" : `Send the crew to ${STATIONS[station].name}`}
      </button>
    </div>
  );
}

/* Choices -------------------------------------------------------------------------------------- */

export function ChoiceControls({ fast, overtime, late, onPace, onOvertime }: { fast: boolean; overtime: boolean; late: boolean; onPace: (fast: boolean) => void; onOvertime: (on: boolean) => void }) {
  return (
    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
      <div>
        <p className="mb-1 text-[13px] leading-5 text-muted">Line speed</p>
        <Segmented
          label="Line speed"
          options={[
            { value: "normal", label: "Normal" },
            { value: "fast", label: "5% faster" },
          ]}
          value={fast ? "fast" : "normal"}
          onChange={(v) => onPace(v === "fast")}
        />
      </div>
      <div>
        <p className="mb-1 text-[13px] leading-5 text-muted">Overtime</p>
        <Segmented
          label="Overtime"
          options={late ? [{ value: "on", label: "30 min" }] : [
            { value: "off", label: "None" },
            { value: "on", label: "30 min" },
          ]}
          value={overtime ? "on" : "off"}
          onChange={(v) => onOvertime(v === "on")}
        />
      </div>
    </div>
  );
}

/* One car's battery ---------------------------------------------------------------------------- */

const num = (n: number) => n.toLocaleString("en-US");

export function PackTests({
  car,
  mode,
  version,
  buildCoolant,
  buildHousing,
  buildCharge,
  reg,
}: {
  car: CarRecord;
  mode: ChartMode;
  version: string;
  buildCoolant: () => object;
  buildHousing: () => object;
  buildCharge: () => object;
  reg: Reg;
}) {
  const pack = car.pack;
  const leak = (name: string, chart: string, value: number | undefined, limit: number, build: () => object) => (
    <div>
      <p className="flex items-baseline justify-between gap-2 text-[13px] leading-5 text-muted">
        <span>{name}</span>
        <span className="tabular-nums">
          {value === undefined ? (
            "Not tested yet"
          ) : (
            <>
              <strong className="font-medium text-ink">{value.toFixed(1)}</strong> of {limit} cm³/min allowed
            </>
          )}
        </span>
      </p>
      <LiveChart packs={WIDGETS} type="hbullet" label={`${name}: ${value === undefined ? "not tested" : value.toFixed(1)} of ${limit} standard cubic centimeters a minute allowed`} className="h-[64px] w-full" version={version} build={build} {...reg(chart)} />
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 xl:grid-cols-1">
        {leak("Coolant leak", "coolant", pack?.coolant, COOLANT_LIMIT, buildCoolant)}
        {leak("Housing leak", "housing", pack?.housing, HOUSING_LIMIT, buildHousing)}
      </div>
      <div>
        <p className="mb-1 text-[13px] leading-5 text-muted">Power on the test charger</p>
        <LiveChart
          packs={CHARTS}
          type="mscombi2d"
          label={car.charge ? `Charging power of car ${num(car.id)} over 45 seconds against the expected curve. ${car.charge.ok ? "It follows the curve" : "It drops early"}` : `Car ${num(car.id)} has not reached the test charger yet, so only the expected curve shows`}
          className="h-[200px] w-full"
          version={version}
          build={buildCharge}
          {...reg("charge")}
        />
        <Keys label="Charging key" className="mt-2">
          <Key color={chargeColor(car, mode)} label="This car" />
          <Key color={INK[mode]} label="Expected" dashed />
        </Keys>
      </div>
    </div>
  );
}
