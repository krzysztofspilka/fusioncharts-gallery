import { useMemo } from "react";
import { FusionRender } from "@/components/FusionRender";

/** The chart a model's reply describes, drawn from the very JSON the page shows beside it, which `describedBy` names. */
export function AnswerChart({ json, describedBy }: { json: string; describedBy: string }) {
  const reply = useMemo(() => JSON.parse(json) as { type: string; dataSource: { chart: { caption: string } } }, [json]);
  return (
    <div className="web-answer-chart">
      <FusionRender packs={["charts"]} type={reply.type} dataSource={reply.dataSource} width="100%" height="100%" dataFormat="json" label={{ name: reply.dataSource.chart.caption, describedBy }} />
    </div>
  );
}
