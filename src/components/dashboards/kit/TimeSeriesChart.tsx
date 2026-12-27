import { memo, useEffect, useRef, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";
import { withTimeText } from "./chartText";
import { alive } from "./maps";

const PACKS: Pack[] = ["timeseries"];

/** A FusionTime chart still drawing must not be given new data; this long after a push it is treated as done. */
const DRAW_BUDGET_MS = 3000;

export interface TimeSeriesChartProps {
  label: string;
  className?: string;
  /** Remounts the chart when it changes, for example on a theme or layout change. */
  mountKey: string;
  /** Rebuilds the data when it changes. */
  dataKey: string;
  /**
   * Builds the FusionTime data source, DataTable included (`makeDataTable` is asynchronous).
   * The newest `build` is used on every rebuild, so it can read the latest props.
   */
  build: () => Promise<object>;
  /** While above 0, rebuild at most once in this many ms, then catch up with the newest data. */
  throttle?: number;
  events?: FusionRenderProps["events"];
  /** The chart takes clicks; announced as a group rather than an image. */
  interactive?: boolean;
}

/**
 * A FusionTime chart fed through `setJSONData`. It draws once per `mountKey`, then takes new data only
 * when the last draw has finished, keeping just the newest waiting data, so a fast time-lapse never
 * queues up heavy redraws. Its text is 13 px or more, as `DASH_CHART_TEXT` sets for other charts.
 */
export const TimeSeriesChart = memo(
  function TimeSeriesChart({ label, className, mountKey, dataKey, build, throttle = 0, events, interactive = false }: TimeSeriesChartProps) {
    const [initial, setInitial] = useState<{ key: string; ds: object } | null>(null);
    const live = useRef<{ chart: FusionChartInstance; key: string; busy: number; pending: object | null } | null>(null);
    /** Data that arrived after the first draw started but before the chart could take it. */
    const queued = useRef<object | null>(null);
    const latest = useRef(build);
    useEffect(() => {
      latest.current = build;
    });

    const lastPush = useRef(-Infinity);
    const trailing = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [catchUp, setCatchUp] = useState(0);
    useEffect(() => {
      const since = performance.now() - lastPush.current;
      if (throttle > 0 && since < throttle) {
        trailing.current ??= setTimeout(() => {
          trailing.current = null;
          setCatchUp((n) => n + 1);
        }, throttle - since + 20);
        return;
      }
      lastPush.current = performance.now();
      let on = true;
      latest.current().then((built) => {
        if (!on) return;
        const ds = withTimeText(built);
        const current = live.current;
        if (current && current.key === mountKey && alive(current.chart)) {
          // `busy` is 0 while no draw is in flight. Without that check, 0 read as "a draw began at 0 ms", so in a
          // page's first seconds new data was parked with no draw to release it, then drawn late, over newer data.
          if (current.busy && performance.now() - current.busy < DRAW_BUDGET_MS) current.pending = ds;
          else {
            current.busy = performance.now();
            current.pending = null;
            current.chart.setJSONData(ds);
          }
        } else
          setInitial((prev) => {
            if (prev && prev.key === mountKey) {
              queued.current = ds;
              return prev;
            }
            queued.current = null;
            return { key: mountKey, ds };
          });
      });
      return () => {
        on = false;
      };
    }, [dataKey, mountKey, throttle, catchUp]);
    useEffect(
      () => () => {
        if (trailing.current) clearTimeout(trailing.current);
      },
      [],
    );

    function handleRender(chart: FusionChartInstance) {
      live.current = null;
      chart.addEventListener?.("renderComplete", () => {
        const current = live.current;
        if (!current || current.chart !== chart) {
          const waiting = queued.current;
          queued.current = null;
          live.current = { chart, key: mountKey, busy: waiting ? performance.now() : 0, pending: null };
          if (waiting) setTimeout(() => alive(chart) && chart.setJSONData(waiting), 0);
          return;
        }
        current.busy = 0;
        if (current.pending && alive(chart)) {
          const next = current.pending;
          current.pending = null;
          current.busy = performance.now();
          chart.setJSONData(next);
        }
      });
    }

    return (
      <div data-chart role={interactive ? "group" : "img"} aria-label={label} className={className}>
        {initial && initial.key === mountKey ? (
          <FusionRender
            key={mountKey}
            packs={PACKS}
            type="timeseries"
            width="100%"
            height="100%"
            dataFormat="json"
            dataSource={initial.ds}
            events={events}
            onRender={handleRender}
          />
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-surface2" aria-hidden="true" />
        )}
      </div>
    );
  },
  // `build` is a new function on every render; the keys say when its result changes.
  (a, b) => a.label === b.label && a.className === b.className && a.mountKey === b.mountKey && a.dataKey === b.dataKey && a.throttle === b.throttle && a.events === b.events && a.interactive === b.interactive,
);
