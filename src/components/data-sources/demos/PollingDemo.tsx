import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONTROL, LiveChart, PlayPause, alive, useReducedMotion, useTick } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { withBase } from "@/lib/base-path";
import type { Pack } from "@/lib/catalog";
import { demoLook } from "@/lib/data-sources/look";
import { POLL_CAPTION, POLL_LIMIT_SECONDS, POLL_SECONDS } from "@/lib/data-sources/samples";
import { FEED_PATH, FEED_SERIES } from "@/lib/edge/sample-feed";
import type { FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { CHART_BOX, DemoCard, Facts, SampleNote, usePageVisible, type DemoChart } from "./parts";

const PACKS: Pack[] = ["widgets"];

/** Readings on the chart at once. */
const WINDOW = 20;

/** A real-time chart with nothing on it yet and an address to ask: the chart does the rest. */
function pollingSource(mode: ChartMode, address: string) {
  return {
    chart: {
      ...demoLook(mode),
      caption: POLL_CAPTION,
      dataStreamURL: address,
      refreshInterval: String(POLL_SECONDS),
      numDisplaySets: String(WINDOW),
      showRealTimeValue: "0",
      labelDisplay: "rotate",
      slantLabel: "1",
      labelStep: "2",
      lineThickness: "2.5",
      anchorRadius: "3",
      yAxisMinValue: "20",
      yAxisMaxValue: "80",
      showLegend: "1",
    },
    categories: [{ category: [] }],
    dataset: FEED_SERIES.map((seriesname) => ({ seriesname, data: [] })),
  };
}

/**
 * The "Polling an address" page's demo: a real-time chart that asks the site's sample feed for a reading on a timer.
 * The page shows the last answer and counts the asks. The chart stops asking while the reader pauses it or the tab is
 * hidden, and by itself after two minutes, until the reader carries on.
 */
export function PollingDemo() {
  const { mode } = useChartTheme();
  const address = withBase(FEED_PATH);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  // The reader's own choice, once made. Until then the chart plays, unless the system asks for less motion.
  const [choice, setChoice] = useState<boolean | null>(null);
  const paused = choice ?? reduced;
  const [seconds, setSeconds] = useState(0);
  const expired = seconds >= POLL_LIMIT_SECONDS;
  const [asked, setAsked] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [drawn, setDrawn] = useState(0);

  const chart = useRef<DemoChart | null>(null);
  const onReady = useCallback((instance: DemoChart) => {
    chart.current = instance;
    setDrawn((n) => n + 1);
  }, []);

  const polling = drawn > 0 && visible && !paused && !expired;
  // The chart polls from its first draw. This turns that off and on again as the page asks.
  useEffect(() => {
    const instance = chart.current;
    if (!alive(instance)) return;
    if (polling) instance.restartUpdate?.();
    else instance.stopUpdate?.();
  }, [polling, drawn]);

  useTick(() => setSeconds((s) => s + 1), 1000, polling);

  const events = useMemo<FusionRenderProps["events"]>(
    () => ({
      realTimeUpdateComplete: (_event, args) => {
        const data = (args as { data?: unknown } | undefined)?.data;
        setAsked((n) => n + 1);
        setFailed(false);
        if (typeof data === "string") setAnswer(data.trim());
      },
      realTimeUpdateError: () => {
        setAsked((n) => n + 1);
        setFailed(true);
      },
    }),
    [],
  );

  const state = expired ? "Stopped after two minutes" : paused ? "Paused" : !visible ? "Waiting for the tab" : `Asking every ${POLL_SECONDS} seconds`;

  return (
    <DemoCard>
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <div className="flex flex-wrap items-center gap-3">
          {expired ? (
            <button type="button" className={CONTROL} onClick={() => setSeconds(0)}>
              Carry on
            </button>
          ) : (
            <PlayPause running={!paused} onToggle={() => setChoice(!paused)} />
          )}
          <p role="status" className="text-sm text-muted">
            {state}
          </p>
        </div>
        <Facts
          items={[
            { label: "Address", value: address, code: true },
            { label: "Last answer", value: failed ? "The address did not answer" : (answer ?? "None yet"), code: !failed && answer !== null },
            { label: "Asked", value: `${asked.toLocaleString("en-US")} ${asked === 1 ? "time" : "times"}` },
          ]}
        />
      </div>
      <div className="p-3">
        <LiveChart
          packs={PACKS}
          type="realtimeline"
          label="Real-time line chart of the readings the address answers with"
          className={CHART_BOX}
          build={() => pollingSource(mode, address)}
          onReady={onReady}
          events={events}
          version={mode}
        />
        <div className="px-1 pt-2">
          <SampleNote>The chart stops asking after two minutes.</SampleNote>
        </div>
      </div>
    </DemoCard>
  );
}
