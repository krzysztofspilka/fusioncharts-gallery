import { cn } from "@/lib/cn";

export type AnswerKind = "checked" | "statistic" | "estimate";

const WORDS: Record<AnswerKind, string> = { checked: "Checked", statistic: "Statistic", estimate: "Estimate" };

/** The word Lens puts beside every answer. As in Lens, an estimate's frame is dashed, so the kind never rests on colour. */
export function KindTag({ kind, className }: { kind: AnswerKind; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-1.5 text-[10px] font-semibold uppercase leading-4 tracking-[0.06em]",
        kind === "checked" && "border-dim text-ink",
        kind === "statistic" && "border-line-strong text-muted",
        kind === "estimate" && "border-dashed border-dim text-muted",
        className,
      )}
    >
      {WORDS[kind]}
    </span>
  );
}
