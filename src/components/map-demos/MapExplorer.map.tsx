import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { loadFusion, type FusionChartInstance } from "@/lib/fusion";
import { drillAreas } from "@/lib/map-drill";
import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { FusionRender } from "@/components/FusionRender";
import styles from "./MapExplorer.module.css";

/**
 * The fills that tell an area with a map inside from one without, in each site theme. Shaded areas are cut apart by the
 * card's own colour; plain ones by a line that still shows between two plain areas. The plain area whose profile is
 * open takes a stronger grey and a clear outline.
 */
export const TONES: Record<ChartMode, { open: string; plain: string; edge: string; cut: string; label: string; picked: string; ring: string }> = {
  dark: { open: "#5543c9", plain: "#262b38", edge: "#4a5265", cut: "#14161d", label: "#ffffff", picked: "#4a5265", ring: "#f4f6fb" },
  light: { open: "#a596ff", plain: "#e4e8ef", edge: "#aab3c4", cut: "#ffffff", label: "#14161d", picked: "#c3cad7", ring: "#14161d" },
};

/**
 * FusionCharts shows a pointer over an area only when the area has a link. The explorer's links call this function,
 * which does nothing: the click itself reaches `entityClick`, which opens the map.
 */
const POINTER = "fcMapExplorerPointer";

/** Areas get their short names on the map when there are few enough to read. */
const MAX_LABELS = 20;

/**
 * The map's data: every area with a map inside takes the open fill, and under the pointer a lighter or deeper shade of
 * it with an outline, as every map on the site does. The rest stay plain and don't react, but for the `picked` one.
 */
export function mapSource(alias: string, mode: ChartMode, { forCode = false, picked }: { forCode?: boolean; picked?: string } = {}) {
  const tone = TONES[mode];
  const areas = drillAreas(alias);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      ...mapHover(mode),
      nullEntityColor: tone.plain,
      showEntityBorder: "1",
      entityBorderColor: tone.edge,
      entityBorderThickness: "0.8",
      entityToolText: "<b>$lName</b>",
    },
    data: [
      ...areas.map((a) => ({
        id: a.id,
        color: tone.open,
        borderColor: tone.cut,
        showHoverEffect: "1",
        ...hoverFill(tone.open, mode),
        showLabel: areas.length <= MAX_LABELS ? "1" : "0",
        fontColor: tone.label,
        toolText: "<b>$lName</b><br/>Click to open its map",
        ...(forCode ? {} : { link: `j-${POINTER}-${a.alias}` }),
      })),
      ...(picked && !forCode && !areas.some((a) => a.id === picked)
        ? [{ id: picked, color: tone.picked, borderColor: tone.ring, borderThickness: "1.6", showHoverEffect: "0", toolText: "<b>$lName</b>" }]
        : []),
    ],
  };
}

export interface AreaClick {
  /** The map the area was clicked on. */
  map: string;
  id: string;
  label: string;
}

/** A map in the frame. A layer that has `left` is on its way out, kept a moment for the touch release below. */
type Layer = { key: number; alias: string; drawn: boolean; left?: number };

/**
 * On touch screens the drawing library under FusionCharts remembers the last area touched, and undoes its hover at the
 * next touch anywhere on the page, 100 ms later. If that area's map is gone by then, the undo throws. A touch-like
 * event on the page, sent as an old map starts to leave, runs the undo while the map is still there.
 */
function releaseTouch() {
  document.dispatchEvent(new Event("PointerEvent" in window ? "pointerover" : "touchstart"));
}

/** How long a map that has been replaced stays under the new one: the new one fades in over it meanwhile. */
const LINGER = 300;

let layerKeys = 0;

/** The last drawn map stays on screen while the next one loads and draws out of sight, so the frame is never empty. */
function withLayer(layers: Layer[], alias: string): Layer[] {
  const leaving = layers.filter((l) => l.left !== undefined);
  const shown = layers.filter((l) => l.drawn && l.left === undefined).at(-1);
  if (shown?.alias === alias) return [...leaving, shown];
  const next = layers.find((l) => l.alias === alias && !l.drawn) ?? { key: ++layerKeys, alias, drawn: false };
  return [...leaving, ...(shown ? [shown] : []), next];
}

/**
 * The map frame. It loads each map's definition from the CDN, draws the new map out of sight over the one on screen,
 * and fades it in once it is drawn. A note shows the map being opened in the meantime.
 */
export function MapStage({
  alias,
  name,
  mode,
  onArea,
  onShown,
  picked,
}: {
  alias: string;
  name: string;
  mode: ChartMode;
  onArea: (click: AreaClick) => void;
  /** The id of the plain area whose profile is open, which the map marks. */
  picked?: string;
  /** Called with the map and how many areas it has, once it is drawn and on screen. */
  onShown?: (alias: string, areas: number) => void;
}) {
  const [layers, setLayers] = useState<Layer[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // A failure belongs to one visit to a map. A move to another map forgets it, so the way back loads the map afresh
  // and shows it opening, not the old notice over a map that has since drawn.
  const [visited, setVisited] = useState(alias);
  if (visited !== alias) {
    setVisited(alias);
    setFailed(null);
  }

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    if (typeof w[POINTER] !== "function") w[POINTER] = () => undefined;
  }, []);

  useEffect(() => {
    let active = true;
    loadFusion(["maps"], alias).then(
      () => active && setLayers((prev) => withLayer(prev, alias)),
      () => active && setFailed(alias),
    );
    return () => {
      active = false;
    };
  }, [alias, attempt]);

  // Replaced maps go once the new one has faded in over them.
  useEffect(() => {
    const due = layers.flatMap((l) => (l.left === undefined ? [] : [l.left + LINGER]));
    if (due.length === 0) return;
    const timer = setTimeout(() => {
      const now = performance.now();
      setLayers((prev) => prev.filter((l) => l.left === undefined || l.left + LINGER > now));
    }, Math.max(0, Math.min(...due) - performance.now()));
    return () => clearTimeout(timer);
  }, [layers]);

  function drawn(key: number, areas: number) {
    const now = performance.now();
    if (layers.some((l) => l.drawn && l.left === undefined && l.key !== key)) releaseTouch();
    const layer = layers.find((l) => l.key === key);
    if (layer) onShown?.(layer.alias, areas);
    setLayers((prev) =>
      prev.some((l) => l.key === key)
        ? prev.map((l) => (l.key === key ? { ...l, drawn: true } : l.drawn && l.left === undefined ? { ...l, left: now } : l))
        : prev,
    );
  }

  const shown = layers.filter((l) => l.drawn && l.left === undefined).at(-1);
  const error = failed === alias;
  const loading = shown?.alias !== alias && !error;

  return (
    <>
      <div role="img" aria-label={`Map of ${name}`} aria-busy={loading} className="absolute inset-0">
        {layers.map((l) => (
          <div
            key={l.key}
            aria-hidden={l !== shown || undefined}
            className={cn(
              "absolute inset-0 p-2 transition-opacity duration-150 motion-reduce:transition-none sm:p-3",
              l !== shown && "pointer-events-none",
              !l.drawn ? "opacity-0" : l === shown && !loading ? "opacity-100" : "opacity-40",
            )}
          >
            <MapLayer layer={l.key} alias={l.alias} mode={mode} active={l === shown && l.alias === alias} picked={l === shown ? picked : undefined} onArea={onArea} onDrawn={drawn} />
          </div>
        ))}
      </div>
      {!shown && !error && <div className="absolute inset-3 animate-pulse rounded-lg bg-surface2 motion-reduce:animate-none" aria-hidden="true" />}
      {loading && (
        <p className={cn("pointer-events-none absolute inset-x-0 top-1/2 mx-auto flex w-max -translate-y-1/2 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink shadow-sm", styles.reveal)}>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand/30 border-t-brand motion-reduce:animate-none" aria-hidden="true" />
          Opening {name}
        </p>
      )}
      {error && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <div>
            <p className="text-sm font-medium text-ink">The map of {name} did not load</p>
            <p className="mt-1 text-sm text-muted">Check the connection, then try again.</p>
            <button
              type="button"
              onClick={() => {
                setFailed(null);
                setAttempt((n) => n + 1);
              }}
              className="mt-3 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink transition hover:border-brand/60"
            >
              Try again
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function MapLayer({
  layer,
  alias,
  mode,
  active,
  picked,
  onArea,
  onDrawn,
}: {
  layer: number;
  alias: string;
  mode: ChartMode;
  active: boolean;
  picked?: string;
  onArea: (click: AreaClick) => void;
  onDrawn: (layer: number, areas: number) => void;
}) {
  const dataSource = useMemo(() => mapSource(alias, mode, { picked }), [alias, mode, picked]);
  // The chart keeps one set of listeners; they read the latest props from here.
  const latest = useRef({ active, onArea, onDrawn });
  useLayoutEffect(() => {
    latest.current = { active, onArea, onDrawn };
  });
  const events = useMemo(
    () => ({
      rendered: (event: { sender: FusionChartInstance }) => latest.current.onDrawn(layer, event.sender.getEntityList?.().length ?? 0),
      entityClick: (_event: unknown, data?: unknown) => {
        const area = data as { originalId?: string; id?: string; label?: string } | undefined;
        const id = area?.originalId ?? area?.id;
        if (latest.current.active && id) latest.current.onArea({ map: alias, id, label: area?.label ?? id });
      },
    }),
    [layer, alias],
  );
  return <FusionRender packs={["maps"]} map={alias} type={`maps/${alias}`} width="100%" height="100%" dataFormat="json" dataSource={dataSource} events={events} />;
}
