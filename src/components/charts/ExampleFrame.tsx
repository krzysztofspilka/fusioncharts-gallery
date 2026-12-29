import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { CardViewContext, COVER, COVERED, FooterLink, framePanel, FrameToolbar, useFrameTabs, useFullscreen, type InstallWay } from "@/components/charts/FrameParts";
import { ExternalIcon } from "@/components/Icon";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";

/**
 * The card around the demo of a data source or an integration, the same as a chart page's: Preview, Code and Install tabs, the
 * chart theme menu, share, fullscreen, and the links in its footer. The demo is an island of its own, which Astro hands
 * over as `children`. It draws in the theme the reader picked, through the `data-theme` of its box and `useChartTheme`.
 */
export function ExampleFrame({
  anchor,
  title,
  hint,
  source,
  inset = false,
  code,
  install,
  actions,
  links,
  children,
}: {
  /** The id of the card's place, on a page that has other cards. A link to the card ends with it. */
  anchor?: string;
  title: string;
  /** What to do with the demo, in a line above it. */
  hint?: string;
  /** Who the figures come from, in a line under the demo, as on a chart's page. */
  source?: ReactNode;
  /** Leaves room around a demo made of cards of its own. */
  inset?: boolean;
  /** What the Code and Install tabs show, in the theme the chart is drawn in. Install gets the tab picked inside it. */
  code: (mode: ChartMode) => ReactNode;
  install: (mode: ChartMode, way: InstallWay) => ReactNode;
  /** Buttons before the footer's links, such as CodePen. */
  actions?: (mode: ChartMode) => ReactNode;
  links: ExampleLinks;
  children: ReactNode;
}) {
  const { choice, mode, site, choose } = useChartTheme();
  const { tab, setTab, way, view } = useFrameTabs(anchor);
  const [full, setFull] = useState(false);
  const exit = useCallback(() => setFull(false), []);
  const card = useRef<HTMLElement>(null);
  useFullscreen(full, exit, card);
  const cardId = useId();
  const preview = tab === "preview";

  return (
    <CardViewContext value={view}>
    <section ref={card} data-full={full || undefined} className={full ? "fixed inset-0 z-50 flex flex-col bg-surface" : "pop-card overflow-hidden"}>
      <FrameToolbar id={cardId} label="Demo view" tab={tab} onTab={setTab} way={way} title={title} full={full} onFull={() => setFull((f) => !f)} theme={{ choice, mode, choose }} />
      <div className={cn("relative", full ? "min-h-0 flex-1" : !preview && "overflow-hidden")}>
        {/* The demo stays on, out of sight, behind the code, so it keeps its state and its charts are not drawn again. */}
        <div
          {...framePanel(cardId, "preview")}
          data-chart-area
          suppressHydrationWarning
          data-theme={mode}
          style={{ colorScheme: mode }}
          aria-hidden={!preview || undefined}
          className={cn("bg-surface text-ink", full && "h-full overflow-auto", !preview && COVERED)}
        >
          {hint && <p className="border-b border-line bg-surface px-4 py-2.5 text-sm leading-6 text-muted">{hint}</p>}
          <div className={inset ? "p-3 sm:p-4" : undefined}>{children}</div>
          {source && <p className={cn("px-4 pb-3 text-center text-note text-muted", !inset && "pt-3")}>{source}</p>}
        </div>
        {!preview && (
          <div {...framePanel(cardId, tab)} data-theme={site} style={{ colorScheme: site }} className={full ? "absolute inset-0 bg-code text-ink" : COVER}>
            {tab === "code" ? code(mode) : install(mode, way)}
          </div>
        )}
      </div>
      {!full && (actions || links.data || links.docs) && (
        <div className="pop-snug flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 sm:justify-end">
          {actions?.(mode)}
          {links.data && (
            <FooterLink href={links.data}>
              Data file <ExternalIcon size={14} />
            </FooterLink>
          )}
          {links.docs && (
            <FooterLink href={links.docs}>
              <span>
                Read docs{links.docsOf && <span className="sr-only"> for {links.docsOf}</span>}
              </span>
              <ExternalIcon size={14} />
            </FooterLink>
          )}
        </div>
      )}
    </section>
    </CardViewContext>
  );
}

/** The addresses in a card's footer: the sample's data file and the tool's documentation. */
export interface ExampleLinks {
  data?: string;
  docs?: string;
  /** Whose documentation it is, for a screen reader. */
  docsOf?: string;
}
