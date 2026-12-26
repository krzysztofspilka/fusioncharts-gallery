import { useEffect, useMemo, useRef } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { findPath, money, type RevNode } from "@/components/dashboards/RevenueDrilldown.data";
import { columnSource, linkedSource, linkLevels, sunburstSource, type Focus } from "@/components/dashboards/RevenueDrilldown.viz";

type View = FusionChartInstance & {
  args?: { dataSource?: { scope?: string } };
  dispose?: () => void;
  slicePlotItem?: (index: number, slice: boolean) => void;
};

type FcEvent = { sender: FusionChartInstance; data?: unknown };

export type DrillAction = { type: "open"; level: number; scope: string } | { type: "close"; level: number };

const PACKS: Pack[] = ["charts", "powercharts"];
const DISPOSE_AFTER_MS = 80;

const LEVELS = [
  { name: "Regions", hint: "Click a region to open its countries" },
  { name: "Countries", hint: "Click a country to open its product lines" },
  { name: "Product lines", hint: "Press Back to climb one level" },
];

interface Live {
  focus: Focus;
  path: string[];
  root: RevNode;
}

function sliceRoot(view: View | undefined, live: Live): void {
  if (!view || live.path.length) return;
  live.root.children.forEach((r, i) => view.slicePlotItem?.(i, r.id === live.focus.region));
}

interface Props {
  mode: ChartMode;
  compact: boolean;
  root: RevNode;
  chartKey: string;
  path: string[];
  focus: Focus;
  onDrill: (action: DrillAction) => void;
  onPick: (id: string) => void;
}

export function DrillPanel({ mode, compact, root, chartKey, path, focus, onDrill, onPick }: Props) {
  const views = useRef<View[]>([]);
  const opened = useRef<View[]>([]);
  const lit = useRef<string | null>(null);
  const live = useRef<Live>({ focus, path, root });

  const trail = useMemo(() => findPath(path, root), [path, root]);
  const level = Math.min(trail.length - 1, LEVELS.length - 1);
  const node = trail[trail.length - 1];
  const linkedData = useMemo(() => linkedSource(mode, compact, root), [mode, compact, root]);
  const sunData = useMemo(() => sunburstSource(mode, root, focus), [mode, root, focus]);

  useEffect(() => {
    live.current = { focus, path, root };
    if (path.length === 0) {
      sliceRoot(views.current[0], live.current);
      return;
    }
    const view = views.current[path.length];
    if (!view) return;
    if (path.length === 1) {
      const region = root.children.find((r) => r.id === path[0]);
      const want = focus.country;
      if (region && want !== lit.current) {
        view.setJSONData(columnSource(region, mode, compact, want));
        lit.current = want;
      }
      return;
    }
    const country = findPath(path, root)[2];
    country?.children.forEach((_, i) => view.slicePlotItem?.(i, i === focus.product));
  });

  const linkedEvents = useMemo(
    () => ({
      renderComplete: () => sliceRoot(views.current[0], live.current),
      linkedItemOpened: (_e: FcEvent, args?: unknown) => {
        const a = args as { level?: number; item?: View } | undefined;
        const at = a?.level ?? 0;
        const scope = a?.item?.args?.dataSource?.scope;
        if (!a?.item || !scope) return;
        opened.current.push(a.item);
        views.current = [...views.current.slice(0, at + 1), a.item];
        lit.current = null;
        onDrill({ type: "open", level: at, scope });
      },
      linkedItemClosed: (_e: FcEvent, args?: unknown) => {
        const at = (args as { level?: number } | undefined)?.level ?? 0;
        views.current = views.current.slice(0, at + 1);
        lit.current = null;
        onDrill({ type: "close", level: at });
      },
    }),
    [onDrill],
  );

  const sunEvents = useMemo(
    () => ({
      dataplotClick: (_e: FcEvent, args?: unknown) => {
        const id = (args as { nodeId?: string } | undefined)?.nodeId;
        if (id) onPick(id);
      },
    }),
    [onPick],
  );

  useEffect(() => {
    const list = opened.current;
    return () => {
      const stale = list.splice(0);
      views.current = [];
      lit.current = null;
      window.setTimeout(() => stale.forEach((c) => !c.disposed && c.dispose?.()), DISPOSE_AFTER_MS);
    };
  }, [chartKey]);

  return (
    <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="flex min-w-0 flex-col rounded-xl border border-line bg-surface" aria-labelledby="drill-title">
        <header className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0">
            <h2 id="drill-title" className="text-[0.9375rem] font-semibold text-ink">
              Drill-down
            </h2>
            <nav aria-label="Drill path" className="mt-1">
              <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
                {trail.map((n, i) => (
                  <li key={n.id} className="flex items-center gap-1.5">
                    {i > 0 && (
                      <span className="text-dim" aria-hidden>
                        /
                      </span>
                    )}
                    <span className={i === trail.length - 1 ? "font-semibold text-ink" : "text-muted"}>{n.name}</span>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
          <p className="text-note text-muted sm:text-right">{LEVELS[level].hint}</p>
        </header>
        <div
          role="img"
          aria-label={`${node.name} revenue ${money(node.value)}. ${LEVELS[level].hint}`}
          className="h-[360px] p-2 sm:h-[400px] sm:p-3 [&_.fusioncharts-container>span:last-child]:!m-2 [&_.fusioncharts-container>span:last-child]:!rounded-md"
        >
          <FusionRender
            key={chartKey}
            packs={PACKS}
            type="doughnut2d"
            width="100%"
            height="100%"
            dataFormat="json"
            dataSource={linkedData}
            onRender={(chart) => {
              views.current = [chart];
              chart.configureLink?.(linkLevels(mode));
            }}
            events={linkedEvents}
          />
        </div>
      </section>

      <section className="flex min-w-0 flex-col rounded-xl border border-line bg-surface" aria-labelledby="tree-title">
        <header className="border-b border-line p-4 sm:px-5">
          <h2 id="tree-title" className="text-[0.9375rem] font-semibold text-ink">
            Whole tree
          </h2>
          <p className="mt-0.5 text-note text-muted">Click any ring to filter the workspace</p>
        </header>
        <div role="img" aria-label="Sunburst of revenue by region, country and product line" className="h-[360px] p-2 sm:h-[400px] sm:p-3">
          <FusionRender key={`${mode}-sun`} packs={PACKS} type="sunburst" width="100%" height="100%" dataFormat="json" dataSource={sunData} events={sunEvents} />
        </div>
      </section>
    </div>
  );
}
