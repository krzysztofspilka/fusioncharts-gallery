import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { LoadFailed } from "@/components/ErrorBoundary";
import { FusionRender } from "@/components/FusionRender";
import { fusionCore } from "@/lib/fusion";

const MOVES = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]);

/**
 * Gives each stop of the chart its place in the page's own order. The extension numbers them from 1, and a browser
 * visits numbered stops before everything else. It writes the numbers again on every draw, so this keeps watching.
 * The docs explain it at /docs/accessibility/keyboard.
 */
function keepPageOrder(box: HTMLElement): () => void {
  const fix = () => {
    for (const part of box.querySelectorAll<SVGElement | HTMLElement>("[tabindex]")) if (part.tabIndex > 0) part.setAttribute("tabindex", "0");
  };
  const observer = new MutationObserver(fix);
  observer.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["tabindex"] });
  fix();
  return () => observer.disconnect();
}

/** The live chart on the Accessibility page, with the words a screen reader gets for the part that has the focus. */
export function KeyboardDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [dataSource, setDataSource] = useState<object | null>(null);
  const [failed, setFailed] = useState(false);
  const [heard, setHeard] = useState("");

  useEffect(() => {
    let gone = false;
    Promise.all([fusionCore(), import("fusioncharts/fusioncharts.accessibility"), import("@/lib/real-data/column-bar")])
      .then(([FusionCharts, extension, { COLUMN_BAR }]) => {
        if (gone) return;
        (extension.default as unknown as (core: unknown) => void)(FusionCharts);
        const { copy, data } = COLUMN_BAR["multi-series-column"];
        setDataSource({
          chart: {
            theme: "nova-light",
            caption: copy.caption,
            subcaption: `Source: ${copy.source.join(", ")}`,
            xAxisName: copy.xAxis,
            yAxisName: copy.yAxis,
            numberSuffix: copy.suffix,
            // Room above the tallest column for its number. On a phone the numbers would run into each other.
            yAxisMaxValue: 25,
            showValues: matchMedia("(min-width: 48rem)").matches ? 1 : 0,
            usePattern: 1,
            accessibility: 1,
          },
          categories: [{ category: data.categories.map((label) => ({ label })) }],
          dataset: data.series.map(({ name, values }, i) => ({ seriesName: name, patternType: i ? "square" : "line", data: values.map((value) => ({ value })) })),
        });
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
    };
  }, []);

  useEffect(() => (box.current ? keepPageOrder(box.current) : undefined), []);

  const listen = ({ target }: FocusEvent) => setHeard(target.getAttribute("aria-label")?.trim() ?? "");
  /** Without this, the keys that move through the chart scroll the page as well. */
  const holdPage = (event: KeyboardEvent) => {
    if (MOVES.has(event.key)) event.preventDefault();
  };

  return (
    <div className="web-keys">
      <div ref={box} className="web-keys-chart" onFocus={listen} onKeyDownCapture={holdPage}>
        {failed ? <LoadFailed /> : dataSource && <FusionRender packs={["charts"]} type="mscolumn2d" dataSource={dataSource} width="100%" height="100%" dataFormat="json" />}
      </div>
      <div className="web-heard">
        <strong>What a screen reader gets</strong>
        <p>{heard || "Press Tab to go into the chart. On a phone, tap a column."}</p>
      </div>
    </div>
  );
}
