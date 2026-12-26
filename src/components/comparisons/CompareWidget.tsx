import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CodeBlock } from "@/components/CodeBlock";
import { loadDrawer, type DrawerId, type Drawing } from "@/components/comparisons/drawings";
import { framePanel, framePanelId, frameTabId, TabButton } from "@/components/charts/FrameParts";
import { LoadFailed } from "@/components/ErrorBoundary";
import { CodeIcon, EyeIcon } from "@/components/Icon";
import { useSiteTheme } from "@/components/theme";
import { arrowKeys } from "@/lib/arrow-keys";
import { cn } from "@/lib/cn";
import type { Half } from "@/lib/comparisons/widgets";

type View = "preview" | "code";
const VIEWS: readonly View[] = ["preview", "code"];

/**
 * The same chart from two libraries, side by side, or one above the other on a phone. One pair of tabs turns both
 * halves from the charts to their code. The two views share one place, so nothing moves when they change, and the
 * charts stay drawn behind the code.
 */
export function CompareWidget({ halves, data, source }: { halves: readonly [Half, Half]; data: string; source: string }) {
  const [view, setView] = useState<View>("preview");
  const id = useId();
  const panel = (own: View, content: (half: Half) => ReactNode) => (
    <div {...framePanel(id, own)} className={cn("col-start-1 row-start-1 grid min-w-0 md:grid-cols-2", own === "code" && "bg-surface2", view !== own && "invisible")}>
      {halves.map((half) => (
        <figure key={half.name} data-half={half.name} className="flex h-[22.5rem] min-w-0 flex-col not-first:border-t not-first:border-line md:not-first:border-l md:not-first:border-t-0">
          <figcaption className="px-4 pb-1 pt-3 text-sm font-semibold text-ink">{half.name}</figcaption>
          {content(half)}
        </figure>
      ))}
    </div>
  );
  return (
    <div data-compare-widget className="pop-card overflow-hidden">
      <div className="flex border-b border-line px-3 py-2.5">
        <div
          role="tablist"
          aria-label="What both halves show"
          onKeyDown={arrowKeys({ kind: "tabs", ids: VIEWS, chosen: view, choose: setView })}
          className="pop-tabs flex"
        >
          <TabButton id={frameTabId(id, "preview")} controls={framePanelId(id, "preview")} active={view === "preview"} onClick={() => setView("preview")} label="Preview">
            <EyeIcon size={15} /> Preview
          </TabButton>
          <TabButton id={frameTabId(id, "code")} controls={framePanelId(id, "code")} active={view === "code"} onClick={() => setView("code")} label="Code">
            <CodeIcon size={15} /> Code
          </TabButton>
        </div>
      </div>
      <div className="grid">
        {panel("preview", (half) => (
          <div className="min-h-0 flex-1 px-1 py-3 sm:px-3">
            <Chart half={half} label={`${data}: a column chart by ${half.name}`} />
          </div>
        ))}
        {panel("code", (half) => (
          <pre tabIndex={0} aria-label={`${half.name} code`} className="min-h-0 flex-1 overflow-auto px-4 pb-4 pt-2 text-note leading-[1.55]">
            <CodeBlock code={half.code} />
          </pre>
        ))}
      </div>
      <p className="border-t border-line px-4 py-3 text-note leading-5 text-dim">
        {data}. {source}.
      </p>
    </div>
  );
}

function Chart({ half: { preview }, label }: { half: Half; label: string }) {
  if (preview.kind === "live") return <LiveChart id={preview.id} label={label} />;
  if (preview.kind === "picture") {
    return (
      <>
        <img src={preview.light} alt={label} loading="lazy" className="size-full object-contain dark:hidden" />
        <img src={preview.dark} alt={label} loading="lazy" className="hidden size-full object-contain dark:block" />
      </>
    );
  }
  return <p className="grid h-full place-items-center rounded-xl bg-surface2 text-base text-muted">Preview not available</p>;
}

/** A chart its library draws here. The library loads once the widget is near the screen, as Astro starts it then. */
function LiveChart({ id, label }: { id: DrawerId; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "drawn" | "failed">("loading");
  const drawing = useRef<Drawing | null>(null);
  const { mode } = useSiteTheme();
  const dark = useRef(mode === "dark");

  useEffect(() => {
    let gone = false;
    loadDrawer(id)
      .then((drawer) => {
        if (gone || !box.current) return;
        drawing.current = drawer(box.current);
        drawing.current.show(dark.current);
        setState("drawn");
      })
      .catch(() => !gone && setState("failed"));
    return () => {
      gone = true;
      drawing.current?.dispose();
      drawing.current = null;
    };
  }, [id]);

  useEffect(() => {
    dark.current = mode === "dark";
    drawing.current?.show(dark.current);
  }, [mode]);

  if (state === "failed") return <LoadFailed />;
  return (
    <div className="relative h-full">
      {state === "loading" && <div className="absolute inset-0 animate-pulse rounded-lg bg-surface2" />}
      <div ref={box} role="group" aria-label={label} data-chart={state} className="absolute inset-0 [&_svg]:max-w-none" />
    </div>
  );
}
