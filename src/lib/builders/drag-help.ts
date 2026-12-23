import type { Live, LiveControl } from "@/lib/builders/shared";

/**
 * The card's help for a chart users drag: a line that says what to drag, beside a Reset button. Reset calls the chart's
 * own `restoreData`, which puts dragged values back and clears selection boxes. A drag node chart's leaves its nodes
 * where they were dragged, so that chart is given its data again (`redraw`): dragging leaves the data FusionCharts was
 * given as it was, so every node goes back.
 */
export function dragHelp(hint: string, gesture: Extract<LiveControl, { kind: "hint" }>["gesture"], reset: "restore" | "redraw" = "restore"): Live {
  return {
    controls: [
      { id: "hint", kind: "hint", label: hint, gesture },
      { id: "reset", kind: "action", label: "Reset" },
    ],
    attach: (chart) => ({
      stop: () => undefined,
      set: (id) => {
        if (id !== "reset") return;
        if (reset === "restore") chart.apiInstance?.restoreData?.();
        else if (chart.getJSONData && chart.setJSONData) chart.setJSONData(chart.getJSONData());
      },
    }),
  };
}
