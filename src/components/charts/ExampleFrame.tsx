import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { FooterLink, framePanel, FrameToolbar, useFrameTabs, useFullscreen, type InstallWay } from "@/components/charts/FrameParts";
import { ExternalIcon } from "@/components/Icon";
import { cn } from "@/lib/cn";
import type { ChartMode } from "@/lib/skins";

/**
 * The card around the demo of a data source or an integration, the same as a chart page's: Preview, Code and Install tabs, the
 * chart theme menu, share, fullscreen, and the links in its footer. The demo is an island of its own, which Astro hands
 * over as `children`. It draws in the theme the reader picked, through the `data-theme` of its box and `useChartTheme`.
 */
export function ExampleFrame({
  title,
  hint,
  inset = false,
  code,
  install,
  actions,
  links,
  children,
}: {
  title: string;
  /** What to do with the demo, in a line above it. */
  hint?: string;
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
  const { tab, setTab, way } = useFrameTabs();
  const [full, setFull] = useState(false);
  const exit = useCallback(() => setFull(false), []);
  const card = useRef<HTMLElement>(null);
  useFullscreen(full, exit, card);
  const cardId = useId();
  const preview = tab === "preview";

  return (
    <section ref={card} data-full={full || undefined} className={full ? "fixed inset-0 z-50 flex flex-col bg-surface" : "pop-card overflow-hidden"}>
      <FrameToolbar id={cardId} label="Demo view" tab={tab} onTab={setTab} way={way} title={title} full={full} onFull={() => setFull((f) => !f)} theme={{ choice, mode, choose }} />
      <div className={cn("relative", full ? "min-h-0 flex-1" : !preview && "max-h-[720px] min-h-[480px] overflow-hidden")}>
        {/* The demo stays on, out of sight, behind the code, so it keeps its state and its charts are not drawn again. */}
        <div
          {...framePanel(cardId, "preview")}
          data-chart-area
          suppressHydrationWarning
          data-theme={mode}
          style={{ colorScheme: mode }}
          aria-hidden={!preview || undefined}
          className={cn("text-ink", inset ? "bg-bg" : "bg-surface", full && "h-full overflow-auto", !preview && "invisible")}
        >
          {hint && <p className="border-b border-line bg-surface px-4 py-2.5 text-sm leading-6 text-muted">{hint}</p>}
          <div className={inset ? "p-3 sm:p-5" : undefined}>{children}</div>
        </div>
        {!preview && (
          <div {...framePanel(cardId, tab)} data-theme={site} style={{ colorScheme: site }} className="absolute inset-0 bg-surface2 text-ink">
            {tab === "code" ? code(mode) : install(mode, way)}
          </div>
        )}
      </div>
      {!full && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:justify-end">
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
          <FooterLink href={links.markdown} title="This page as Markdown, for AI agents and plain-text readers">
            Markdown
          </FooterLink>
        </div>
      )}
    </section>
  );
}

/** The addresses in a card's footer: the sample's data file, the tool's documentation and the page's Markdown twin. */
export interface ExampleLinks {
  data?: string;
  docs?: string;
  /** The same documentation for a prompt, which leaves the site, where `docs` is a page of this site. */
  docsAddress?: string;
  /** Whose documentation it is, for a screen reader. */
  docsOf?: string;
  markdown: string;
}
