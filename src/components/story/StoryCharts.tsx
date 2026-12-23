import { useMemo, type CSSProperties, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { Figure } from "@/components/story/model";
import { daySource, milestonesSource, populationSource, spaceSource, type Fit } from "@/components/story/charts";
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
}

const SIZE = { width: "100%", height: "100%", dataFormat: "json" } as const;

const boxStyle = (b: Box): CSSProperties => ({ left: b.left, top: b.top, width: b.width, height: b.height });

const fitOf = (b: Box, w: number): Fit => ({ width: b.width, height: b.height, narrow: w < NARROW_BELOW });

/**
 * A chart's place on the layer. The wheel always scrolls the story:
 * `FusionRender` keeps it for the page.
 */
function Plot({ box, children }: { box: Box; children: ReactNode }) {
  return (
    <div className="story-plot" style={boxStyle(box)}>
      {children}
    </div>
  );
}

/** A chart that fills the picture area, or a band across its middle: one FusionCharts type and its configuration. */
function AreaChart({ type, packs, stage, make, band = false }: { type: string; packs: Pack[]; stage: Stage; make: (fit: Fit) => unknown; band?: boolean }) {
  const { box, dataSource } = useMemo(() => {
    const area = areaBox(stage.w, stage.h);
    const height = band ? Math.min(area.height, stage.w < NARROW_BELOW ? 200 : 250) : area.height;
    const box = { ...area, top: area.top + (area.height - height) / 2, height };
    return { box, dataSource: make(fitOf(box, stage.w)) };
  }, [stage, make, band]);
  return (
    <Plot box={box}>
      <FusionRender packs={packs} type={type} {...SIZE} dataSource={dataSource} fallback={null} />
    </Plot>
  );
}

/** The chart for a chapter, drawn straight onto the scene. It draws in once and then holds still. */
export function StoryChart({ figure, still, stage, focus = 0 }: ChartProps & { figure: Figure }) {
  const make = useMemo(() => {
    switch (figure.kind) {
      case "day":
        return { type: "hlineargauge", packs: ["widgets"] as Pack[], band: true, make: (fit: Fit) => daySource(figure, still, fit, focus) };
      case "space":
        return { type: "bar2d", packs: ["charts"] as Pack[], make: (fit: Fit) => spaceSource(figure, still, fit) };
      case "population":
        return { type: "mscombi2d", packs: ["charts"] as Pack[], make: (fit: Fit) => populationSource(figure, still, fit) };
      case "milestones":
        return { type: "scatter", packs: ["charts"] as Pack[], make: (fit: Fit) => milestonesSource(figure, still, fit) };
      default:
        return null;
    }
  }, [figure, still, focus]);
  if (stage.w < 10 || !make) return null;
  return <AreaChart type={make.type} packs={make.packs} stage={stage} make={make.make} band={"band" in make && make.band} />;
}
