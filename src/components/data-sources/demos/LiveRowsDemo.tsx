import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONTROL, TimeSeriesChart, alive, useTick } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { cn } from "@/lib/cn";
import { timeLook } from "@/lib/data-sources/look";
import { LIVE_CAPTION, LIVE_SCHEMA, liveRow, liveRows, type Row } from "@/lib/data-sources/samples";
import { makeDataTable, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import { DemoCard, Facts, SampleNote, SwitchButton, TIME_CHART_BOX } from "./parts";

/** How often the switch adds a row, in ms. */
const AUTO_MS = 1200;

/** The rows the table opens with. */
const START = liveRows();

/** A row as code prints it: ["2026-01-31", 275, 76]. */
const rowText = (row: Row) => JSON.stringify(row).replace(/,/g, ", ");

/**
 * The "Live time-series rows" page's demo: a FusionTime chart whose table gains a row when the reader presses the
 * button, or by itself while the switch is on. Each new row goes to the chart through `feedData`.
 */
export function LiveRowsDemo() {
  const { mode } = useChartTheme();
  const [auto, setAuto] = useState(false);
  // Every row so far, and how many of them the chart on screen holds.
  const rows = useRef<Row[]>([...START]);
  const fed = useRef(0);
  const chart = useRef<FusionChartInstance | null>(null);
  const [count, setCount] = useState(START.length);
  const [last, setLast] = useState<Row>(START[START.length - 1]);

  // A chart drawn again in another theme starts from every row so far, and the old one takes no more.
  useEffect(() => {
    chart.current = null;
  }, [mode]);

  const build = async (): Promise<object> => {
    const held = rows.current.map((row) => [...row]);
    const table = await makeDataTable(held, LIVE_SCHEMA);
    fed.current = held.length;
    return {
      chart: timeLook(mode),
      caption: { text: LIVE_CAPTION },
      extensions: { customrangeselector: { enabled: "0" } },
      yaxis: [{ plot: LIVE_SCHEMA.slice(1).map((column) => ({ value: column.name, type: "line" })), title: "Count" }],
      data: table,
    };
  };

  /** Hands the chart the rows it has not seen yet. Rows added before its first draw wait for that draw. */
  const feed = useCallback(() => {
    const instance = chart.current;
    if (!alive(instance) || fed.current >= rows.current.length) return;
    const fresh = rows.current.slice(fed.current).map((row) => [...row]);
    fed.current = rows.current.length;
    instance.feedData(fresh);
  }, []);

  // Each time the chart finishes a draw, the first included, it takes whatever rows arrived meanwhile.
  const events = useMemo<FusionRenderProps["events"]>(
    () => ({
      renderComplete: (event) => {
        chart.current = event.sender;
        feed();
      },
    }),
    [feed],
  );

  function addRow() {
    const row = liveRow(rows.current.length);
    rows.current.push(row);
    setCount(rows.current.length);
    setLast(row);
    feed();
  }

  useTick(addRow, AUTO_MS, auto);

  return (
    <DemoCard>
      <div className="flex flex-col gap-4 border-b border-line p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={cn(CONTROL, "border-brand bg-brand text-white hover:not-disabled:border-brand2 hover:not-disabled:bg-brand2")} onClick={addRow}>
            Add a row
          </button>
          <SwitchButton label="Add rows automatically" on={auto} onChange={setAuto} />
        </div>
        <Facts
          items={[
            { label: "Last row", value: rowText(last), code: true },
            { label: "Rows", value: count.toLocaleString("en-US") },
          ]}
        />
      </div>
      <div className="p-3">
        <TimeSeriesChart label="Time-series chart that gains a row at a time" className={TIME_CHART_BOX} mountKey={mode} dataKey="rows" build={build} events={events} interactive />
        <div className="px-1 pt-2">
          <SampleNote />
        </div>
      </div>
    </DemoCard>
  );
}
