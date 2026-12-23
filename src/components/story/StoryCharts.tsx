import { useMemo, type CSSProperties, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { Figure } from "@/components/story/model";
import { deepTimeSource, milestonesSource, onlineSource, populationSource, type Fit } from "@/components/story/charts";
import { areaBox, NARROW_BELOW, orbitGlobe, type Box } from "@/components/story/layout";

type FigureOf<K extends Figure["kind"]> = Extract<Figure, { kind: K }>;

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
 * A chart's place on the layer. The ring round the globe lets a drag through to it. The wheel always scrolls the story:
 * `FusionRender` keeps it for the page.
 */
function Plot({ box, orbit = false, children }: { box: Box; orbit?: boolean; children: ReactNode }) {
  return (
    <div className="story-plot" data-orbit={orbit || undefined} style={boxStyle(box)}>
      {children}
    </div>
  );
}

/** The ring's names and values, centred under it, so nothing ever runs off the edge of the screen. */
function Key({ items, box, stage }: { items: { label: string; color: string }[]; box: Box; stage: Stage }) {
  const width = Math.min(stage.w - 16, Math.max(box.width, 320));
  const left = Math.min(Math.max(8, box.left + box.width / 2 - width / 2), stage.w - width - 8);
  return (
    <ul className="story-key" style={{ top: box.top + box.height + 10, left, width, right: "auto" }} aria-hidden="true">
      {items.map((item) => (
        <li key={item.label}>
          <span style={{ background: item.color }} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** The share of people online, as a ring round the globe at its orbit place. */
function Ring({ fig, still, stage }: ChartProps & { fig: FigureOf<"online"> }) {
  const { box, dataSource } = useMemo(() => {
    const g = orbitGlobe(stage.w, stage.h);
    const outer = Math.round(g.r * 1.28 + Math.max(22, g.r * 0.34)) + 6;
    const box = { left: g.x - outer, top: g.y - outer, width: outer * 2, height: outer * 2 };
    return { box, dataSource: onlineSource(fig, still, { ...fitOf(box, stage.w), globe: g.r }) };
  }, [fig, still, stage]);
  const rest = Math.round((100 - fig.share) * 10) / 10;
  const g = orbitGlobe(stage.w, stage.h);
  // The director moves this layer with the globe every frame, so the ring stays centred on it at every scroll position.
  return (
    <div className="story-follow" data-follow="" data-cx={g.x} data-cy={g.y} data-r={g.r} style={{ transformOrigin: `${g.x}px ${g.y}px` }}>
      <Plot box={box} orbit>
        <FusionRender packs={["charts"]} type="doughnut2d" {...SIZE} dataSource={dataSource} fallback={null} />
      </Plot>
      <Key
        items={[
          { label: `Online ${fig.share}%`, color: "#a58cff" },
          { label: `Not yet online ${rest}%`, color: "#3a3260" },
        ]}
        box={box}
        stage={stage}
      />
    </div>
  );
}

/** A chart that fills the picture area: one FusionCharts type and its configuration. */
function AreaChart({ type, packs, stage, make }: { type: string; packs: Pack[]; stage: Stage; make: (fit: Fit) => unknown }) {
  const { box, dataSource } = useMemo(() => {
    const box = areaBox(stage.w, stage.h);
    return { box, dataSource: make(fitOf(box, stage.w)) };
  }, [stage, make]);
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
      case "deeptime":
        return { type: "logmscolumn2d", packs: ["powercharts"] as Pack[], make: (fit: Fit) => deepTimeSource(figure, still, fit, focus) };
      case "population":
        return { type: "mscombi2d", packs: ["charts"] as Pack[], make: (fit: Fit) => populationSource(figure, still, fit) };
      case "milestones":
        return { type: "scatter", packs: ["charts"] as Pack[], make: (fit: Fit) => milestonesSource(figure, still, fit) };
      default:
        return null;
    }
  }, [figure, still, focus]);
  if (stage.w < 10) return null;
  if (figure.kind === "online") return <Ring fig={figure} still={still} stage={stage} />;
  if (!make) return null;
  return <AreaChart type={make.type} packs={make.packs} stage={stage} make={make.make} />;
}
