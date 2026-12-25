import { useRef, useState } from "react";
import { CONTROL, LiveChart, alive, useTick } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { demoLook } from "@/lib/data-sources/look";
import { PUSH_CAPTION, PUSH_RANGE, PUSH_START } from "@/lib/data-sources/samples";
import type { FusionChartInstance } from "@/lib/fusion";
import { novaTokens, type ChartMode } from "@/lib/skins";
import { CHART_BOX, DemoCard, Facts, RangeField, SampleNote, SwitchButton, clockLabel } from "./parts";

const PACKS: Pack[] = ["widgets"];

/** Columns on the chart at once. */
const WINDOW = 12;
/**
 * How soon the chart draws a reading it was handed, in seconds. A real-time chart draws on a timer of its own, every
 * two seconds unless told otherwise, which would leave a pressed button with nothing to show for it.
 */
const DRAW_SECONDS = "0.1";
/** How often the switch sends a reading, in ms, and how far each one strays from the slider's value. */
const AUTO_MS = 1000;
const AUTO_SWING = 12;

interface Reading {
  label: string;
  value: number;
}

/** The whole message a real-time chart reads for one reading: a label, then a value. */
const messageOf = (reading: Reading) => `&label=${reading.label}&value=${reading.value}`;

/** One series of columns takes the palette in turn, column by column. */
const colorOf = (mode: ChartMode, index: number) => {
  const { palette } = novaTokens(mode);
  return palette[index % palette.length];
};

/** A real-time column chart holding the readings so far, with no address to poll. */
function pushSource(mode: ChartMode, readings: Reading[]) {
  const shown = readings.slice(-WINDOW);
  const from = readings.length - shown.length;
  return {
    chart: {
      ...demoLook(mode),
      caption: PUSH_CAPTION,
      numDisplaySets: String(WINDOW),
      refreshInterval: DRAW_SECONDS,
      updateInterval: DRAW_SECONDS,
      showRealTimeValue: "0",
      showValues: "1",
      showLegend: "0",
      labelDisplay: "rotate",
      slantLabel: "1",
      yAxisMinValue: String(PUSH_RANGE.min),
      yAxisMaxValue: String(PUSH_RANGE.max),
    },
    categories: [{ category: shown.map((reading) => ({ label: reading.label })) }],
    dataset: [{ data: shown.map((reading, i) => ({ value: String(reading.value), color: colorOf(mode, from + i) })) }],
  };
}

/**
 * The "Push from your code" page's demo: a real-time chart that polls nothing. The reader sets a value and sends it,
 * or lets a switch send one each second, and the page hands every reading to the chart with `feedData`.
 */
export function PushDemo() {
  const { mode } = useChartTheme();
  const [value, setValue] = useState<number>(PUSH_RANGE.start);
  const [auto, setAuto] = useState(false);
  const [sent, setSent] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  // Every reading so far, so a chart drawn again in another theme starts where the last one stood, and how many of
  // them the chart on screen holds.
  const readings = useRef<Reading[]>(PUSH_START.map((start) => ({ label: "", value: start })));
  const fed = useRef(0);
  const chart = useRef<FusionChartInstance | null>(null);

  /** The chart's first picture: every reading so far, which it then holds. */
  function build() {
    fed.current = readings.current.length;
    return pushSource(mode, readings.current);
  }

  /** Hands the chart the readings it has not seen yet. A reading sent before the chart has drawn waits for it. */
  function feed() {
    const instance = chart.current;
    if (!alive(instance)) return;
    for (; fed.current < readings.current.length; fed.current++) {
      const reading = readings.current[fed.current];
      // The message the page shows, and this column's color after it.
      instance.feedData(`${messageOf(reading)}&color=${colorOf(mode, fed.current)}`);
    }
  }

  function onReady(instance: FusionChartInstance) {
    chart.current = instance;
    feed();
  }

  function send(value: number) {
    const reading = { label: clockLabel(new Date()), value };
    readings.current.push(reading);
    feed();
    setSent((n) => n + 1);
    setMessage(messageOf(reading));
  }

  useTick(
    () => {
      const strayed = value + Math.round((Math.random() - 0.5) * 2 * AUTO_SWING);
      send(Math.min(PUSH_RANGE.max, Math.max(PUSH_RANGE.min, strayed)));
    },
    AUTO_MS,
    auto,
  );

  return (
    <DemoCard>
      <div className="flex flex-col gap-4 border-b border-line p-4">
        <div className="grid items-end gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <RangeField label="Reading to send" value={value} min={PUSH_RANGE.min} max={PUSH_RANGE.max} step={PUSH_RANGE.step} onChange={setValue} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={cn(CONTROL, "border-brand bg-brand text-white hover:not-disabled:border-brand2 hover:not-disabled:bg-brand2")} onClick={() => send(value)}>
              Send a reading
            </button>
            <SwitchButton label="Send automatically" on={auto} onChange={setAuto} />
          </div>
        </div>
        <Facts
          items={[
            { label: "Last message", value: message ?? "None yet", code: message !== null },
            { label: "Sent", value: `${sent.toLocaleString("en-US")} ${sent === 1 ? "reading" : "readings"}` },
          ]}
        />
      </div>
      <div className="p-3">
        <LiveChart packs={PACKS} type="realtimecolumn" label="Real-time column chart of the readings sent from the page" className={CHART_BOX} build={build} onReady={onReady} version={mode} />
        <div className="px-1 pt-2">
          <SampleNote />
        </div>
      </div>
    </DemoCard>
  );
}
