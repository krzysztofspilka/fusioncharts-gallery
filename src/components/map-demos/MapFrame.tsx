import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { snippetFiles, sourceInstallSteps, type Framework, type PkgManager, type SnippetSource } from "@/lib/chart-export";
import type { ChartConfig } from "@/lib/builders/shared";
import { cn } from "@/lib/cn";
import { chartsIn } from "@/lib/fusion";
import { ThemeScope } from "@/components/theme";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { CardViewContext, CodePanel, COVER, COVERED, framePanel, FrameToolbar, InstallPanel, useFrameTabs, useFullscreen } from "@/components/charts/FrameParts";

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
  const { tab, setTab, way, view } = useFrameTabs();
  const [full, setFull] = useState(false);
  const [source, setSource] = useState<SnippetSource | null>(null);
  // True once the map was asked for its code before it was drawn.
  const [early, setEarly] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const exit = useCallback(() => setFull(false), []);
  const card = useRef<HTMLElement>(null);
  useFullscreen(full, exit, card);
  // Ties the toolbar's tabs to their panels.
  const cardId = useId();

  // The Code and Install tabs show the map as it is when they open. A link can open one before the map is drawn, so the
  // read is tried again until there is one.
  useEffect(() => {
    if (tab === "preview") return;
    let open = true;
    let again: ReturnType<typeof setTimeout>;
    const read = async () => {
      const found = preview.current && (await mainMap(preview.current, title).catch(() => null));
      if (!open) return;
      if (found) return setSource(found);
      setEarly(true);
      again = setTimeout(read, 500);
    };
    void read();
    return () => {
      open = false;
      clearTimeout(again);
    };
  }, [tab, title]);

  const files = useCallback((fw: Framework) => (source ? snippetFiles(source, fw) : []), [source]);
  const steps = useCallback((pm: PkgManager) => (source ? sourceInstallSteps(source, pm) : []), [source]);

  return (
    <CardViewContext value={view}>
    <section ref={card} className={full ? "fixed inset-0 z-50 flex flex-col bg-surface" : "pop-card overflow-hidden"}>
      <FrameToolbar id={cardId} label="Map view" tab={tab} onTab={setTab} way={way} title={title} full={full} onFull={() => setFull((f) => !f)} theme={{ choice, mode, choose }} />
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
              early ? <p className="p-6 text-sm text-muted">The map is still loading. Its code follows in a moment.</p> : null
            ) : tab === "code" ? (
              <CodePanel files={files} />
            ) : (
              <InstallPanel steps={steps} prompt={() => files("prompt")} way={way} />
            )}
          </div>
        )}
      </div>
    </section>
    </CardViewContext>
  );
}
