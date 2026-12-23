import { TICK_MS } from "@/components/dashboards/MarsMission.sim";
import {
  FIRST_SOL,
  HOUR_AIR,
  HOUR_PA,
  LAST_SOL,
  MARATHON_SOL,
  SOL_DATE,
  SOL_DRIVE,
  SOL_HIGH,
  SOL_LOW,
  SOL_LS,
  SOL_ODOMETER,
  SOL_PA,
} from "@/components/dashboards/MarsMission.real";

/**
 * The replay of Perseverance's real sols at Jezero crater. It runs on the mission's own tick, one Mars hour a second,
 * so it needs no timer of its own and stops when the mission is paused.
 */

export { FIRST_SOL, LAST_SOL, MARATHON_SOL };
export type Metric = "air" | "pa";

const SOLS = SOL_DATE.length;
/** Mission ticks per replay step. A step is a Mars hour, so the replay moves a Mars hour each second. */
export const TICKS_PER_STEP = Math.round(1000 / TICK_MS);
/** Steps the weather stream shows: three sols. */
export const WINDOW = 72;
/** Hours a sol without any MEDA reading takes, so a gap passes quickly instead of holding an empty chart. */
const GAP_STEPS = [0, 6, 12, 18];

const hasWeather = (sol: number) => HOUR_AIR.slice(sol * 24, sol * 24 + 24).some((v) => v !== null);

/** Every step of the replay in order, as a sol index and a Mars hour. */
const STEPS: { sol: number; hour: number }[] = Array.from({ length: SOLS }, (_, sol) =>
  (hasWeather(sol) ? Array.from({ length: 24 }, (_, h) => h) : GAP_STEPS).map((hour) => ({ sol, hour })),
).flat();
const SOL_STEP = Array.from({ length: SOLS }, (_, sol) => STEPS.findIndex((s) => s.sol === sol));

/** The replay opens on sol 1886 at 06:00, four sols before the rover passes marathon distance. */
export const OPEN_STEP = SOL_STEP[1886 - FIRST_SOL] + 6;

const wrap = (k: number) => ((k % STEPS.length) + STEPS.length) % STEPS.length;
export const stepAt = (k: number) => STEPS[wrap(k)];
/** The replay position for a mission tick, counted in steps from the start of the data. Not wrapped. */
export const positionOf = (base: number, tick: number) => base + Math.floor(tick / TICKS_PER_STEP);
/** The base that puts the replay at the start of a sol at this tick. */
export const baseFor = (sol: number, tick: number) => SOL_STEP[sol] - Math.floor(tick / TICKS_PER_STEP);

const tenth = (v: number | null) => (v === null ? null : v / 10);
export const valueAt = (k: number, metric: Metric) => {
  const { sol, hour } = stepAt(k);
  return tenth((metric === "air" ? HOUR_AIR : HOUR_PA)[sol * 24 + hour]);
};

export const solNumber = (sol: number) => FIRST_SOL + sol;
export const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function earthDate(sol: number): string {
  const [y, m, d] = SOL_DATE[sol].split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** The northern season at Jezero, which sits at 18° N. */
export function season(ls: number): string {
  const name = ["spring", "summer", "autumn", "winter"][Math.floor(ls / 90) % 4];
  const part = ls % 90;
  return `${part < 30 ? "Early" : part < 60 ? "Mid" : "Late"} ${name}`;
}

export interface SolView {
  sol: number;
  hour: number;
  air: number | null;
  pa: number | null;
  low: number | null;
  high: number | null;
  meanPa: number | null;
  ls: number;
  drive: number;
  odometer: number;
  marathon: boolean;
}

export function solView(k: number): SolView {
  const { sol, hour } = stepAt(k);
  return {
    sol,
    hour,
    air: valueAt(k, "air"),
    pa: valueAt(k, "pa"),
    low: SOL_LOW[sol],
    high: SOL_HIGH[sol],
    meanPa: SOL_PA[sol],
    ls: SOL_LS[sol],
    drive: SOL_DRIVE[sol],
    odometer: SOL_ODOMETER[sol],
    marathon: solNumber(sol) >= MARATHON_SOL,
  };
}

/**
 * The axis range of each metric, fixed for the whole replay so the stream never rescales. It spans four round steps,
 * to match the chart's three division lines.
 */
function range(values: (number | null)[], step: number): [number, number] {
  const known = values.filter((v): v is number => v !== null).map((v) => v / 10);
  const lo = Math.floor(Math.min(...known) / 10) * 10;
  const steps = Math.ceil((Math.max(...known) - lo) / step / 4) * 4;
  return [lo, lo + steps * step];
}
export const RANGE: Record<Metric, [number, number]> = { air: range(HOUR_AIR, 20), pa: range(HOUR_PA, 20) };

export { SOL_DRIVE, SOL_ODOMETER };
