import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { snippetFiles, sourceInstallSteps, type Framework, type PkgManager, type SnippetSource } from "@/lib/chart-export";
import type { ChartConfig } from "@/lib/builders/shared";
import { cn } from "@/lib/cn";
import { chartsIn } from "@/lib/fusion";
import { ThemeScope } from "@/components/theme";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { CodePanel, COVER, COVERED, framePanel, FrameToolbar, InstallPanel, useFrameTabs, useFullscreen, type FrameTab } from "@/components/charts/FrameParts";

/**
 * The code of the main map a live example draws, read from the chart on screen: its type and its data as they are now.
 * The largest map wins, so an example with an inset map prints the big one.
 */
async function mainMap(root: HTMLElement, title: string): Promise<SnippetSource | null> {
  const maps = (await chartsIn(root)).filter((c) => c.type.startsWith("maps/") && c.chart.getJSONData);
  const area = (box: DOMRect) => box.width * box.height;
  const main = maps.sort((a, b) => area(b.box) - area(a.box))[0];
  if (!main) return null;
  const config = { type: main.type, dataSource: main.chart.getJSONData?.() } as ChartConfig;
  return { title, type: main.type, packs: ["maps"], map: main.type.slice("maps/".length), config };
}

/**
 * The card around a live map example, the same as a chart page's: Preview, Code and Install tabs, the chart theme
 * menu, share and fullscreen. The preview draws in the chart theme the reader picked; the Code tab prints the main map.
 */
export function MapFrame({ title, children }: { title: string; children: ReactNode }) {
  const { choice, mode, site, choose } = useChartTheme();
  const { tab, setTab, way } = useFrameTabs();
  const [full, setFull] = useState(false);
  const [source, setSource] = useState<SnippetSource | null>(null);
  // True while the map on screen is being read for the Code and Install tabs.
  const [reading, setReading] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const exit = useCallback(() => setFull(false), []);
  const card = useRef<HTMLElement>(null);
  useFullscreen(full, exit, card);
  // Ties the toolbar's tabs to their panels.
  const cardId = useId();

  function show(next: FrameTab) {
    // The tab changes at once, so the last click always wins. The map's code follows; a read that fails keeps the
    // code the tab had, or its notice.
    setTab(next);
    if (next === "preview" || !preview.current) return;
    setReading(true);
    mainMap(preview.current, title)
      .then(setSource, () => undefined)
      .finally(() => setReading(false));
  }

  const files = useCallback((fw: Framework) => (source ? snippetFiles(source, fw) : []), [source]);
  const steps = useCallback((pm: PkgManager) => (source ? sourceInstallSteps(source, pm) : []), [source]);

  return (
    <section ref={card} className={full ? "fixed inset-0 z-50 flex flex-col bg-surface" : "pop-card overflow-hidden"}>
      <FrameToolbar id={cardId} label="Map view" tab={tab} onTab={show} way={way} title={title} full={full} onFull={() => setFull((f) => !f)} theme={{ choice, mode, choose }} />
      <div className={cn("relative", full ? "min-h-0 flex-1" : tab !== "preview" && "overflow-hidden")}>
        {/* The example stays on, out of sight, behind the code, so it keeps its state and the code its moment. */}
        <div
          ref={preview}
          {...framePanel(cardId, "preview")}
          data-chart-area
          suppressHydrationWarning
          data-theme={mode}
          style={{ colorScheme: mode }}
          aria-hidden={tab !== "preview" || undefined}
          className={cn("bg-surface p-3 text-ink sm:p-4", full && "h-full overflow-auto", tab !== "preview" && COVERED)}
        >
          <div data-dense="">
            <ThemeScope mode={mode}>{children}</ThemeScope>
          </div>
        </div>
        {tab !== "preview" && (
          <div {...framePanel(cardId, tab)} data-theme={site} style={{ colorScheme: site }} className={full ? "absolute inset-0 bg-surface2 text-ink" : COVER}>
            {source === null ? (
              // Nothing for the moment the read takes, so the notice doesn't flash before the code.
              reading ? null : <p className="p-6 text-sm text-muted">The map is still loading. Open this tab again in a moment.</p>
            ) : tab === "code" ? (
              <CodePanel files={files} />
            ) : (
              <InstallPanel steps={steps} prompt={() => files("prompt")} way={way} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
