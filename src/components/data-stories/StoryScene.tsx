import { useEffect, useRef, useState } from "react";
import { LoadFailed } from "@/components/ErrorBoundary";
import { FusionRender } from "@/components/FusionRender";
import { useSiteTheme } from "@/components/theme";
import type { Attrs } from "@/lib/builders/shared";
import { makeDataTable, warm } from "@/lib/fusion";
import { loadStory } from "@/lib/data-stories/load";
import type { StoryScene as Scene } from "@/lib/data-stories/types";

interface Props {
  slug: string;
  id: string;
  name: string;
  measure: string;
  steps: readonly { title: string; text: string }[];
  /** The data table on the page that describes the chart. */
  tableId: string;
}

/**
 * One scene of a data story. The chart stays in view, and the words go past it. The step that reaches the middle of the
 * screen decides what the chart shows, so reading on is all it takes. Without JavaScript, the words and the data
 * table still tell the story.
 */
export function StoryScene({ slug, id, name, measure, steps, tableId }: Props) {
  // A chart grows in once. After that a step changes it on the spot, so there is no blank moment between two steps.
  const [{ at, moved }, setStep] = useState({ at: 0, moved: false });
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    // A thin band across the middle of the screen, and on a phone below the chart, so one step is in it at a time.
    const narrow = window.matchMedia("(max-width: 63.99rem)");
    let watcher: IntersectionObserver | undefined;
    const watch = () => {
      watcher?.disconnect();
      watcher = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const now = items.indexOf(entry.target);
            if (entry.isIntersecting) setStep((was) => (was.at === now ? was : { at: now, moved: true }));
          }
        },
        { rootMargin: narrow.matches ? "-68% 0px -30% 0px" : "-52% 0px -46% 0px" },
      );
      for (const item of items) watcher.observe(item);
    };
    watch();
    narrow.addEventListener("change", watch);
    return () => {
      watcher?.disconnect();
      narrow.removeEventListener("change", watch);
    };
  }, []);

  return (
    <div className="story-scene">
      <div className="story-stage">
        <div className="pop-card story-card">
          <p className="story-measure">{measure}</p>
          <div className="story-chart">
            <StageChart slug={slug} id={id} name={name} at={at} still={moved} tableId={tableId} />
          </div>
        </div>
      </div>
      <ol ref={list} className="story-steps">
        {steps.map((step, i) => (
          <li key={step.title} className="story-step" data-on={i === at ? "" : undefined}>
            <h2 className="pop-heading">{step.title}</h2>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StageChart({ slug, id, name, at, still, tableId }: { slug: string; id: string; name: string; at: number; still: boolean; tableId: string }) {
  const { mode } = useSiteTheme();
  const [narrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 700);
  const [scene, setScene] = useState<Scene | null>(null);
  const [tables, setTables] = useState<unknown[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    loadStory(slug)
      .then(async ({ scenes }) => {
        const found = scenes.find((one) => one.id === id);
        if (!found) throw new Error(`No scene "${id}" in the data story "${slug}"`);
        warm(found.packs, found.map);
        const rows = await Promise.all(found.steps.map((step) => (step.rows ? makeDataTable(step.rows.data(), step.rows.schema) : null)));
        if (gone) return;
        setTables(rows);
        setScene(found);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
    };
  }, [slug, id]);

  if (failed) return <LoadFailed />;
  if (!scene) return <div className="h-full w-full animate-pulse rounded-lg bg-surface2" />;
  const step = scene.steps[at];
  const drawn = step.source({ mode, narrow });
  const source = still ? { ...drawn, chart: { ...(drawn.chart as Attrs), animation: "0" } } : drawn;
  return (
    <FusionRender
      // FusionTime keeps its first theme, so a new theme draws a new chart.
      key={mode}
      packs={scene.packs}
      map={scene.map}
      type={scene.type}
      width="100%"
      height="100%"
      dataFormat="json"
      dataSource={tables[at] ? { ...source, data: tables[at] } : source}
      label={{ name: `${name}. ${step.title}`, describedBy: tableId }}
    />
  );
}
