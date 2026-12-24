import { useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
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

const fitOf = (b: Box, w: number): Fit => ({ width: b.width, height: b.height, narrow: w < NARROW_BELOW });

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

/** A chart that fills the picture area, or a band across its middle: one FusionCharts type and its configuration. */
function AreaChart(props: {
  type: string;
  packs: Pack[];
  stage: Stage;
  make: (fit: Fit) => unknown;
  band?: boolean;
  label: ChartProps["label"];
  /** Called each time FusionCharts finishes drawing, with its drawing. */
  onDrawn?: (svg: SVGSVGElement) => void;
}) {
  const { type, packs, stage, make, band = false, label, onDrawn } = props;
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
  const { box, dataSource } = useMemo(() => {
    const area = areaBox(stage.w, stage.h);
    const height = band ? Math.min(area.height, stage.w < NARROW_BELOW ? 200 : 250) : area.height;
    const box = { ...area, top: area.top + (area.height - height) / 2, height };
    return { box, dataSource: make(fitOf(box, stage.w)) };
  }, [stage, make, band]);
  return (
    <Plot box={box} plot={plot}>
      <FusionRender packs={packs} type={type} {...SIZE} dataSource={dataSource} fallback={null} label={label} events={events} />
    </Plot>
  );
}

/** The chart for a chapter, drawn straight onto the scene. It draws in once and then holds still. */
export function StoryChart({ figure, still, stage, focus = 0, label }: ChartProps & { figure: Figure }) {
  // The day chart's last minute grows in once each time the reader arrives at it, not when the screen resizes.
  const grownFor = useRef(0);
  const onDrawn = (svg: SVGSVGElement) => {
    if (figure.kind !== "day") return;
    if (focus === 0) grownFor.current = 0;
    if (still || focus === 0 || grownFor.current === focus) return;
    grownFor.current = focus;
    const zoom = figure.zooms[Math.min(focus, figure.zooms.length - 1)];
    const mark = zoom.marks[0];
    if (mark && zoom.unit !== "h") growDayBand(svg, `${mark.label}, ${mark.text}`);
  };
  const make = useMemo(() => {
    switch (figure.kind) {
      case "day":
        return { type: "hlineargauge", packs: ["widgets"] as Pack[], band: true, make: (fit: Fit) => daySource(figure, still, fit, focus) };
      case "space":
        return { type: "bar2d", packs: ["charts"] as Pack[], make: (fit: Fit) => spaceSource(figure, still, fit) };
      default:
        return null;
    }
  }, [figure, still, focus]);
  if (stage.w < 10 || !make) return null;
  return <AreaChart type={make.type} packs={make.packs} stage={stage} make={make.make} band={"band" in make && make.band} label={label} onDrawn={onDrawn} />;
}
