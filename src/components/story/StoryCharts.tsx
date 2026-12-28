import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { Figure } from "@/components/story/model";
import { daySource, spaceSource, type Fit } from "@/components/story/charts";
import { growDayBand } from "@/components/story/day-motion";
import { areaBox, NARROW_BELOW, type Box } from "@/components/story/layout";

/** The full-screen layer a chart is drawn on, in CSS pixels. */
interface Stage {
  w: number;
  h: number;
}

interface ChartProps {
  /** True when motion is off: charts appear without drawing in. */
  still: boolean;
  stage: Stage;
  /** The item the reader's line is about, which the chart lights. */
  focus?: number;
  /** What the chart shows, for screen readers, and the element that holds its data. */
  label: { name: string; describedBy: string };
}

const SIZE = { width: "100%", height: "100%", dataFormat: "json" } as const;

const boxStyle = (b: Box): CSSProperties => ({ left: b.left, top: b.top, width: b.width, height: b.height });

/**
 * A chart's place on the layer. The wheel always scrolls the story:
 * `FusionRender` keeps it for the page.
 */
function Plot({ box, plot, children }: { box: Box; plot?: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    <div ref={plot} className="story-plot" style={boxStyle(box)}>
      {children}
    </div>
  );
}

/** A chart in the picture area: one FusionCharts type and its configuration. */
function AreaChart(props: {
  type: string;
  packs: Pack[];
  box: Box;
  /** The screen's width. */
  screen: number;
  make: (fit: Fit) => unknown;
  label: ChartProps["label"];
  /** Called each time FusionCharts finishes drawing, with its drawing. */
  onDrawn?: (svg: SVGSVGElement) => void;
}) {
  const { type, packs, box, screen, make, label, onDrawn } = props;
  const plot = useRef<HTMLDivElement>(null);
  const drawn = useRef(onDrawn);
  useLayoutEffect(() => {
    drawn.current = onDrawn;
  });
  // One events object for the chart's life, so react-fusioncharts never rebinds it; it reads the latest callback.
  const events = useMemo(
    () => ({
      renderComplete: () => {
        const svg = plot.current?.querySelector("svg");
        if (svg) drawn.current?.(svg);
      },
    }),
    [],
  );
  // A chart that only moves on the screen isn't drawn again.
  const { width, height } = box;
  const dataSource = useMemo(() => make({ width, height, narrow: screen < NARROW_BELOW }), [make, width, height, screen]);
  return (
    <Plot box={box} plot={plot}>
      <FusionRender packs={packs} type={type} {...SIZE} dataSource={dataSource} fallback={null} label={label} events={events} />
    </Plot>
  );
}

const WIDGETS: Pack[] = ["widgets"];
const CHARTS: Pack[] = ["charts"];

/** The times under the last minute, from end to end. */
const CLOCK = ["23:59:00", "23:59:20", "23:59:40", "Midnight"];

/** Where a gauge's bar lies inside its own drawing, in pixels. */
type Bar = Record<"left" | "right" | "top" | "bottom", number>;

/** The bar can be of several parts, one for each of its colors. */
function barOf(svg: SVGSVGElement): Bar | null {
  const parts = [...svg.querySelectorAll('g[class*="colorrange"] rect')].map((part) => part.getBoundingClientRect());
  if (!parts.length) return null;
  const own = svg.getBoundingClientRect();
  return {
    left: Math.min(...parts.map(({ left }) => left)) - own.left,
    right: Math.max(...parts.map(({ right }) => right)) - own.left,
    top: Math.min(...parts.map(({ top }) => top)) - own.top,
    bottom: Math.max(...parts.map(({ bottom }) => bottom)) - own.top,
  };
}

/**
 * The Earth's history as one day of 24 hours. The day stays on the screen, and at the second line its last minute opens
 * under it, at the end of a beam that spreads from midnight.
 */
function DayChart({ figure, still, stage, focus = 0, label }: ChartProps & { figure: Extract<Figure, { kind: "day" }> }) {
  const [day, setDay] = useState<Bar | null>(null);
  const [minute, setMinute] = useState<Bar | null>(null);
  const area = areaBox(stage.w, stage.h);
  const narrow = stage.w < NARROW_BELOW;
  const open = focus > 0;
  const tall = { day: Math.min(area.height * 0.44, narrow ? 150 : 210), minute: Math.min(area.height * 0.5, narrow ? 180 : 240) };
  const between = area.height - tall.day - tall.minute;
  const top = area.top + (between - Math.min(between, narrow ? 12 : 40)) / 2;
  const boxes = {
    day: { ...area, top: open ? top : area.top + (area.height - tall.day) / 2, height: tall.day },
    minute: { ...area, top: area.top + area.height - (top - area.top) - tall.minute, height: tall.minute },
  };
  const makeDay = useCallback((fit: Fit) => daySource(figure, still, fit, 0), [figure, still]);
  const makeMinute = useCallback((fit: Fit) => daySource(figure, still, fit, 1), [figure, still]);
  const mark = figure.zooms[1].marks[0];
  // The minute grows in once each time the reader arrives at it, not when the screen resizes.
  const grown = useRef(false);
  useEffect(() => {
    if (!open) grown.current = false;
  }, [open]);

  const from = day && { x: boxes.day.left + day.right, y: boxes.day.top + day.bottom };
  const to = minute && { left: boxes.minute.left + minute.left, right: boxes.minute.left + minute.right, y: boxes.minute.top + minute.top, foot: boxes.minute.top + minute.bottom };
  return (
    <>
      <AreaChart type="hlineargauge" packs={WIDGETS} box={boxes.day} screen={stage.w} make={makeDay} label={label} onDrawn={(svg) => setDay(barOf(svg))} />
      {open && (
        <>
          {from && to && (
            <svg className="story-beam" width={stage.w} height={stage.h} aria-hidden="true">
              <path d={`M${from.x - 2} ${from.y}L${to.left} ${to.y}H${to.right}L${from.x} ${from.y}Z`} />
              {CLOCK.map((time, i) => (
                <text key={time} x={to.left + ((to.right - to.left) * i) / (CLOCK.length - 1)} y={to.foot + (narrow ? 26 : 32)}>
                  {time}
                </text>
              ))}
            </svg>
          )}
          <AreaChart
            type="hlineargauge"
            packs={WIDGETS}
            box={boxes.minute}
            screen={stage.w}
            make={makeMinute}
            label={{ ...label, name: `The last minute of that day. ${mark.label} arrives ${mark.text} before midnight.` }}
            onDrawn={(svg) => {
              setMinute(barOf(svg));
              if (still || grown.current) return;
              grown.current = true;
              growDayBand(svg, `${mark.label}, ${mark.text}`);
            }}
          />
        </>
      )}
    </>
  );
}

/** The chart for a chapter, drawn straight onto the scene. It draws in once and then holds still. */
export function StoryChart({ figure, ...props }: ChartProps & { figure: Figure }) {
  const { still, stage, label } = props;
  const makeSpace = useMemo(() => (figure.kind === "space" ? (fit: Fit) => spaceSource(figure, still, fit) : null), [figure, still]);
  if (stage.w < 10) return null;
  if (figure.kind === "day") return <DayChart figure={figure} {...props} />;
  return makeSpace && <AreaChart type="bar2d" packs={CHARTS} box={areaBox(stage.w, stage.h)} screen={stage.w} make={makeSpace} label={label} />;
}
