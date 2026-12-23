import { KindTag, type AnswerKind } from "./KindTag";
import { Section } from "./Section";

/** The three kinds of figure, with the analyses that give each one; the Markdown twin of the Lens page lists them too. */
export const KINDS: { kind: AnswerKind; text: string; items: string[] }[] = [
  {
    kind: "checked",
    text: "Exact arithmetic on the values in the data. Nothing to qualify.",
    items: ["Change between two dates", "Ranking by value or by change", "Breakdown of a change by group", "Summary"],
  },
  {
    kind: "statistic",
    text: "Exact figures that rest on a choice of method. The method and the population are stated.",
    items: ["Mean and median", "Lowest and highest", "Distribution"],
  },
  {
    kind: "estimate",
    text: "Model-based figures, always given with a range and never stated as fact.",
    items: ["Trend", "Forecast", "Unusual values", "Correlation"],
  },
];

export function FigureKinds() {
  return (
    <Section
      id="kinds"
      title="What kind of figure each answer is"
      lead="Every answer carries one of three labels, in the chat and in the drawer. Exact figures are kept apart from model-based ones."
    >
      <ul className="grid gap-4 md:grid-cols-3">
        {KINDS.map(({ kind, text, items }) => (
          <li key={kind} className="rounded-xl border border-line bg-surface p-5">
            <KindTag kind={kind} className="text-[11px]" />
            <p className="mt-3 text-pretty text-sm leading-6 text-ink">{text}</p>
            <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm text-muted">
              {items.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-dim" />
                  {item}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Section>
  );
}
